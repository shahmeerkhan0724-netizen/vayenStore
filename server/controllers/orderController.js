import mongoose from 'mongoose';
import Order, { generateOrderNumber } from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';

const roundMoney = (amount) => Math.round((Number(amount) + Number.EPSILON) * 100) / 100;

const CANCELLABLE_BY_CUSTOMER = new Set(['Pending', 'Confirmed']);

const VALID_ADMIN_TRANSITIONS = {
  Pending: ['Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
  Confirmed: ['Processing', 'Shipped', 'Delivered', 'Cancelled'],
  Processing: ['Shipped', 'Delivered', 'Cancelled'],
  Shipped: ['Delivered', 'Cancelled'],
  Delivered: [],
  Cancelled: [],
};

const isTransactionUnsupportedError = (err) => {
  const msg = String(err?.message || '').toLowerCase();
  return (
    err?.code === 20 ||
    msg.includes('transaction numbers are only allowed on a replica set') ||
    msg.includes('does not support retryable writes')
  );
};

/**
 * Run a database operation inside a MongoDB transaction when supported (Atlas / replica set),
 * falling back cleanly to `runWithoutTransaction` on standalone MongoDB instances.
 */
const runWithOptionalTransaction = async (
  runWithSession,
  runWithoutSession
) => {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await runWithSession(session);
    });
    return result;
  } catch (error) {
    if (isTransactionUnsupportedError(error)) {
      return runWithoutSession();
    }
    throw error;
  } finally {
    await session.endSession();
  }
};

/**
 * Calculate server-side shipping fee from order subtotal after product discounts.
 */
const calculateShippingCost = (discountedSubtotal) => {
  const freeThreshold = Number(process.env.FREE_SHIPPING_THRESHOLD ?? 100);
  const flatFee = Number(process.env.FLAT_SHIPPING_FEE ?? 10);

  if (discountedSubtotal <= 0 || discountedSubtotal >= freeThreshold) {
    return 0;
  }
  return roundMoney(Math.max(0, flatFee));
};

/**
 * Restore product stock and reverse soldCount for cancelled orders.
 */
const restoreOrderStock = async (order, session = null) => {
  if (order.stockRestored) {
    return;
  }

  // Group quantities by product ID in case an order has multiple variation rows for the same product
  const qtyByProduct = new Map();
  for (const item of order.items) {
    const key = item.product.toString();
    qtyByProduct.set(key, (qtyByProduct.get(key) || 0) + item.quantity);
  }

  for (const [productId, totalQty] of qtyByProduct.entries()) {
    await Product.updateOne(
      { _id: productId },
      {
        $inc: {
          stock: totalQty,
          soldCount: -totalQty,
        },
      },
      session ? { session } : {}
    );
  }

  order.stockRestored = true;
};

/**
 * POST /api/v1/orders
 * Customer: place an order with server-authoritative pricing and atomic stock reservation.
 */
export const createOrder = asyncHandler(async (req, res) => {
  const { items, shippingAddress, paymentMethod, customerNotes } = req.body;
  const idempotencyKey =
    req.body.idempotencyKey || req.get('Idempotency-Key')?.trim() || undefined;

  if (idempotencyKey) {
    const existingOrder = await Order.findOne({
      user: req.user._id,
      idempotencyKey,
    });
    if (existingOrder) {
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Order already processed for this idempotency key',
        data: { order: existingOrder },
      });
    }
  }

  // Aggregate requested quantities per productId (prevents bypassing stock via split rows)
  const totalRequestedByProduct = new Map();
  for (const rawItem of items) {
    const key = String(rawItem.productId);
    totalRequestedByProduct.set(
      key,
      (totalRequestedByProduct.get(key) || 0) + Number(rawItem.quantity)
    );
  }

  const productIds = [...totalRequestedByProduct.keys()];
  const products = await Product.find({ _id: { $in: productIds } }).populate(
    'category',
    'name isActive'
  );

  const productMap = new Map(products.map((p) => [p._id.toString(), p]));

  // Validate availability, active category, variations, and compute authoritative totals
  let subtotal = 0;
  let discountTotal = 0;
  const orderItems = [];

  for (const rawItem of items) {
    const product = productMap.get(String(rawItem.productId));
    if (!product) {
      throw new ApiError(404, `Product not found: ${rawItem.productId}`);
    }

    if (!product.isPublished || !product.isAvailable) {
      throw new ApiError(400, `Product "${product.name}" is currently unavailable`);
    }

    if (!product.category || !product.category.isActive) {
      throw new ApiError(
        400,
        `Product "${product.name}" belongs to an inactive category`
      );
    }

    const selectedSize = rawItem.selectedSize?.trim() || '';
    const selectedColor = rawItem.selectedColor?.trim() || '';

    if (
      Array.isArray(product.variations?.sizes) &&
      product.variations.sizes.length > 0 &&
      selectedSize &&
      !product.variations.sizes.includes(selectedSize)
    ) {
      throw new ApiError(
        400,
        `Invalid size "${selectedSize}" for product "${product.name}"`
      );
    }

    if (
      Array.isArray(product.variations?.colors) &&
      product.variations.colors.length > 0 &&
      selectedColor &&
      !product.variations.colors.includes(selectedColor)
    ) {
      throw new ApiError(
        400,
        `Invalid color "${selectedColor}" for product "${product.name}"`
      );
    }

    const totalForProduct = totalRequestedByProduct.get(product._id.toString());
    if (product.stock < totalForProduct) {
      throw new ApiError(
        400,
        `Insufficient stock for "${product.name}". Available: ${product.stock}`
      );
    }

    const quantity = Number(rawItem.quantity);
    const unitPrice = roundMoney(product.price);
    const hasDiscount =
      product.discountPrice !== null &&
      product.discountPrice !== undefined &&
      product.discountPrice < product.price;
    const finalUnitPrice = hasDiscount
      ? roundMoney(product.discountPrice)
      : unitPrice;
    const lineTotal = roundMoney(finalUnitPrice * quantity);

    subtotal = roundMoney(subtotal + unitPrice * quantity);
    if (hasDiscount) {
      discountTotal = roundMoney(
        discountTotal + (unitPrice - finalUnitPrice) * quantity
      );
    }

    orderItems.push({
      product: product._id,
      name: product.name,
      sku: product.sku,
      image: product.images?.[0]?.url || '',
      selectedSize,
      selectedColor,
      unitPrice,
      discountPrice: hasDiscount ? finalUnitPrice : null,
      finalUnitPrice,
      quantity,
      lineTotal,
    });
  }

  const discountedSubtotal = roundMoney(subtotal - discountTotal);
  const shippingCost = calculateShippingCost(discountedSubtotal);
  const totalAmount = roundMoney(discountedSubtotal + shippingCost);

  const buildOrderDoc = () => ({
    orderNumber: generateOrderNumber(),
    user: req.user._id,
    items: orderItems,
    shippingAddress: {
      fullName: shippingAddress.fullName,
      phone: shippingAddress.phone,
      street: shippingAddress.street,
      city: shippingAddress.city,
      state: shippingAddress.state || '',
      postalCode: shippingAddress.postalCode,
      country: shippingAddress.country,
    },
    paymentMethod,
    paymentStatus: 'Pending',
    paymentInfo: {
      gateway: paymentMethod === 'ONLINE' ? 'pending_integration' : 'cash_on_delivery',
      transactionId: '',
      gatewayStatus: paymentMethod === 'ONLINE' ? 'awaiting_payment' : 'cod_pending',
      paidAt: null,
    },
    status: 'Pending',
    subtotal,
    discountTotal,
    shippingCost,
    totalAmount,
    customerNotes: customerNotes || '',
    idempotencyKey,
    statusHistory: [
      {
        status: 'Pending',
        note: 'Order placed by customer',
        updatedBy: req.user._id,
        updatedAt: new Date(),
      },
    ],
  });

  const createdOrder = await runWithOptionalTransaction(
    async (session) => {
      for (const [productId, qty] of totalRequestedByProduct.entries()) {
        const decremented = await Product.findOneAndUpdate(
          {
            _id: productId,
            isPublished: true,
            isAvailable: true,
            stock: { $gte: qty },
          },
          {
            $inc: { stock: -qty, soldCount: qty },
          },
          { returnDocument: 'after', session }
        );

        if (!decremented) {
          throw new ApiError(
            409,
            'One or more products went out of stock during checkout. Please review your cart.'
          );
        }
      }

      const [order] = await Order.create([buildOrderDoc()], { session });
      return order;
    },
    async () => {
      // Standalone MongoDB fallback: atomic conditional updates with manual rollback
      const decrementedList = [];
      try {
        for (const [productId, qty] of totalRequestedByProduct.entries()) {
          const decremented = await Product.findOneAndUpdate(
            {
              _id: productId,
              isPublished: true,
              isAvailable: true,
              stock: { $gte: qty },
            },
            {
              $inc: { stock: -qty, soldCount: qty },
            },
            { returnDocument: 'after' }
          );

          if (!decremented) {
            throw new ApiError(
              409,
              'One or more products went out of stock during checkout. Please review your cart.'
            );
          }

          decrementedList.push({ productId, qty });
        }

        return await Order.create(buildOrderDoc());
      } catch (err) {
        for (const entry of decrementedList) {
          await Product.updateOne(
            { _id: entry.productId },
            { $inc: { stock: entry.qty, soldCount: -entry.qty } }
          ).catch(() => {});
        }
        throw err;
      }
    }
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Order placed successfully',
    data: { order: createdOrder },
  });
});

/**
 * GET /api/v1/orders/my-orders
 * Customer: list authenticated customer's own orders.
 */
export const getMyOrders = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const skip = (page - 1) * limit;

  const filter = { user: req.user._id };
  if (typeof req.query.status === 'string' && req.query.status.trim()) {
    filter.status = req.query.status.trim();
  }

  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);

  sendSuccess(res, {
    message: 'Orders fetched successfully',
    data: { orders },
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

/**
 * GET /api/v1/orders/:id
 * Customer: get single order belonging to the authenticated customer (ownership enforced).
 */
export const getMyOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (order.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You do not have permission to view this order');
  }

  sendSuccess(res, {
    message: 'Order fetched successfully',
    data: { order },
  });
});

/**
 * PATCH /api/v1/orders/:id/cancel
 * Customer: cancel own order if status permits (`Pending` or `Confirmed`) and restore stock.
 */
export const cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (order.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You do not have permission to cancel this order');
  }

  if (!CANCELLABLE_BY_CUSTOMER.has(order.status)) {
    throw new ApiError(
      400,
      `Orders in "${order.status}" status can no longer be cancelled by the customer`
    );
  }

  const reason = req.body.reason || 'Cancelled by customer';

  const cancelledOrder = await runWithOptionalTransaction(
    async (session) => {
      const freshOrder = await Order.findOne({
        _id: order._id,
        status: { $in: [...CANCELLABLE_BY_CUSTOMER] },
      }).session(session);

      if (!freshOrder) {
        throw new ApiError(400, 'Order can no longer be cancelled');
      }

      await restoreOrderStock(freshOrder, session);
      freshOrder.status = 'Cancelled';
      freshOrder.cancellationReason = reason;
      if (freshOrder.paymentStatus === 'Paid') {
        freshOrder.paymentStatus = 'Refunded';
      }
      freshOrder.statusHistory.push({
        status: 'Cancelled',
        note: reason,
        updatedBy: req.user._id,
        updatedAt: new Date(),
      });

      await freshOrder.save({ session });
      return freshOrder;
    },
    async () => {
      const updatedFallback = await Order.findOneAndUpdate(
        {
          _id: order._id,
          status: { $in: [...CANCELLABLE_BY_CUSTOMER] },
          stockRestored: false,
        },
        {
          $set: {
            status: 'Cancelled',
            cancellationReason: reason,
            ...(order.paymentStatus === 'Paid' ? { paymentStatus: 'Refunded' } : {}),
          },
          $push: {
            statusHistory: {
              status: 'Cancelled',
              note: reason,
              updatedBy: req.user._id,
              updatedAt: new Date(),
            },
          },
        },
        { returnDocument: 'after' }
      );

      if (!updatedFallback) {
        throw new ApiError(400, 'Order can no longer be cancelled');
      }

      await restoreOrderStock(updatedFallback);
      await updatedFallback.save();
      return updatedFallback;
    }
  );

  sendSuccess(res, {
    message: 'Order cancelled and stock restored successfully',
    data: { order: cancelledOrder },
  });
});

/**
 * GET /api/v1/orders/admin/all
 * Admin: search and filter all orders with customer details.
 */
export const getAllOrdersAdmin = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.paymentStatus) filter.paymentStatus = req.query.paymentStatus;
  if (req.query.paymentMethod) filter.paymentMethod = req.query.paymentMethod;

  if (req.query.startDate || req.query.endDate) {
    filter.createdAt = {};
    if (req.query.startDate) {
      const start = new Date(req.query.startDate);
      if (!Number.isNaN(start.getTime())) filter.createdAt.$gte = start;
    }
    if (req.query.endDate) {
      const end = new Date(req.query.endDate);
      if (!Number.isNaN(end.getTime())) filter.createdAt.$lte = end;
    }
    if (Object.keys(filter.createdAt).length === 0) {
      delete filter.createdAt;
    }
  }

  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const escaped = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    const matchingUsers = await User.find({
      $or: [{ name: regex }, { email: regex }],
    })
      .select('_id')
      .lean();
    const userIds = matchingUsers.map((u) => u._id);

    filter.$or = [
      { orderNumber: regex },
      { 'shippingAddress.fullName': regex },
      ...(userIds.length > 0 ? [{ user: { $in: userIds } }] : []),
    ];
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  sendSuccess(res, {
    message: 'Orders fetched successfully',
    data: { orders },
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

/**
 * GET /api/v1/orders/admin/:id
 * Admin: view any individual order with customer and status history.
 */
export const getOrderByIdAdmin = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('user', 'name email phone')
    .populate('statusHistory.updatedBy', 'name email role');

  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  sendSuccess(res, {
    message: 'Order fetched successfully',
    data: { order },
  });
});

/**
 * PATCH /api/v1/orders/admin/:id/status
 * Admin: transition order status and restore stock if cancelled.
 */
export const updateOrderStatusAdmin = asyncHandler(async (req, res) => {
  const { status: nextStatus, note } = req.body;

  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (order.status === nextStatus) {
    return sendSuccess(res, {
      message: `Order is already in "${nextStatus}" status`,
      data: { order },
    });
  }

  const allowedNext = VALID_ADMIN_TRANSITIONS[order.status] || [];
  if (!allowedNext.includes(nextStatus)) {
    throw new ApiError(
      400,
      `Cannot transition order from "${order.status}" to "${nextStatus}"`
    );
  }

  const updatedOrder = await runWithOptionalTransaction(
    async (session) => {
      const freshOrder = await Order.findById(order._id).session(session);
      if (nextStatus === 'Cancelled') {
        await restoreOrderStock(freshOrder, session);
        freshOrder.cancellationReason = note || 'Cancelled by administrator';
      }

      if (
        nextStatus === 'Delivered' &&
        freshOrder.paymentMethod === 'COD' &&
        freshOrder.paymentStatus === 'Pending'
      ) {
        freshOrder.paymentStatus = 'Paid';
        freshOrder.paymentInfo.paidAt = new Date();
        freshOrder.paymentInfo.gatewayStatus = 'cod_collected';
      }

      freshOrder.status = nextStatus;
      freshOrder.statusHistory.push({
        status: nextStatus,
        note: note || `Order marked as ${nextStatus}`,
        updatedBy: req.user._id,
        updatedAt: new Date(),
      });

      await freshOrder.save({ session });
      return freshOrder;
    },
    async () => {
      if (nextStatus === 'Cancelled') {
        await restoreOrderStock(order);
        order.cancellationReason = note || 'Cancelled by administrator';
      }

      if (
        nextStatus === 'Delivered' &&
        order.paymentMethod === 'COD' &&
        order.paymentStatus === 'Pending'
      ) {
        order.paymentStatus = 'Paid';
        order.paymentInfo.paidAt = new Date();
        order.paymentInfo.gatewayStatus = 'cod_collected';
      }

      order.status = nextStatus;
      order.statusHistory.push({
        status: nextStatus,
        note: note || `Order marked as ${nextStatus}`,
        updatedBy: req.user._id,
        updatedAt: new Date(),
      });

      await order.save();
      return order;
    }
  );

  await updatedOrder.populate('user', 'name email phone');

  return sendSuccess(res, {
    message: 'Order status updated successfully',
    data: { order: updatedOrder },
  });
});

/**
 * PATCH /api/v1/orders/admin/:id/payment
 * Admin: update order payment status and gateway transaction metadata.
 */
export const updatePaymentStatusAdmin = asyncHandler(async (req, res) => {
  const { paymentStatus, transactionId, gateway } = req.body;

  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  order.paymentStatus = paymentStatus;
  if (transactionId !== undefined) {
    order.paymentInfo.transactionId = transactionId;
  }
  if (gateway !== undefined) {
    order.paymentInfo.gateway = gateway;
  }
  if (paymentStatus === 'Paid' && !order.paymentInfo.paidAt) {
    order.paymentInfo.paidAt = new Date();
  }
  order.paymentInfo.gatewayStatus = paymentStatus.toLowerCase();

  await order.save();
  await order.populate('user', 'name email phone');

  sendSuccess(res, {
    message: 'Payment status updated successfully',
    data: { order },
  });
});
