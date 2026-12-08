import { body, param } from 'express-validator';
import User from '../models/User.js';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Order from '../models/Order.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  clearAuthCookie,
  generateToken,
  setAuthCookie,
} from '../utils/generateToken.js';

const ADMIN_COOKIE_NAME = 'adminToken';

const sanitizeAdminPayload = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  isActive: user.isActive,
  isVerified: user.isVerified,
  lastLoginAt: user.lastLoginAt,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

export const createAdminValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be between 2 and 80 characters'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password')
    .isString()
    .isLength({ min: 10, max: 128 })
    .withMessage('Admin password must be between 10 and 128 characters')
    .matches(/^(?=.*[A-Za-z])(?=.*\d).+$/)
    .withMessage('Admin password must contain at least one letter and one number'),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 20 })
    .withMessage('Phone number cannot exceed 20 characters'),
];

export const toggleStatusValidator = [
  param('id').isMongoId().withMessage('Invalid user ID'),
  body('isActive').isBoolean().withMessage('isActive must be a boolean'),
];

/**
 * POST /api/v1/admin/login
 * Authenticate an admin or superadmin and set the `adminToken` HttpOnly cookie.
 */
export const loginAdmin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const admin = await User.findOne({ email }).select('+password');
  if (!admin || !(await admin.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!['admin', 'superadmin'].includes(admin.role)) {
    throw new ApiError(403, 'Access denied. Administrator privileges required.');
  }

  if (!admin.isActive) {
    throw new ApiError(403, 'Administrator account is deactivated');
  }

  admin.lastLoginAt = new Date();
  await admin.save({ validateBeforeSave: false });

  const expiresIn = process.env.ADMIN_JWT_EXPIRES_IN || '1d';
  const token = generateToken(
    { id: admin._id.toString(), role: admin.role },
    expiresIn
  );
  setAuthCookie(res, ADMIN_COOKIE_NAME, token, { expiresIn });

  sendSuccess(res, {
    message: 'Admin logged in successfully',
    data: {
      admin: sanitizeAdminPayload(admin),
    },
  });
});

/**
 * POST /api/v1/admin/logout
 * Clear the admin authentication cookie.
 */
export const logoutAdmin = asyncHandler(async (req, res) => {
  clearAuthCookie(res, ADMIN_COOKIE_NAME);

  sendSuccess(res, {
    message: 'Admin logged out successfully',
    data: {},
  });
});

/**
 * GET /api/v1/admin/profile
 * Return the currently authenticated admin's profile.
 */
export const getAdminProfile = asyncHandler(async (req, res) => {
  sendSuccess(res, {
    message: 'Admin profile fetched successfully',
    data: {
      admin: sanitizeAdminPayload(req.user),
    },
  });
});

/**
 * POST /api/v1/admin/admins
 * Superadmin-only: create an additional `admin` user (never promotes via public registration).
 */
export const createAdminAccount = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;

  const existing = await User.exists({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  // Always force role to 'admin' — superadmin is seeded exclusively via CLI script
  const newAdmin = await User.create({
    name,
    email,
    password,
    phone: phone || '',
    role: 'admin',
    isActive: true,
    isVerified: true,
  });

  sendSuccess(res, {
    statusCode: 201,
    message: 'Admin account created successfully',
    data: {
      admin: sanitizeAdminPayload(newAdmin),
    },
  });
});

/**
 * GET /api/v1/admin/admins
 * Superadmin-only: list all admin and superadmin accounts.
 */
export const listAdminAccounts = asyncHandler(async (req, res) => {
  const admins = await User.find({ role: { $in: ['admin', 'superadmin'] } })
    .sort({ createdAt: -1 })
    .lean();

  sendSuccess(res, {
    message: 'Admin accounts fetched successfully',
    data: {
      admins: admins.map((a) => ({
        id: a._id,
        name: a.name,
        email: a.email,
        phone: a.phone,
        role: a.role,
        isActive: a.isActive,
        lastLoginAt: a.lastLoginAt,
        createdAt: a.createdAt,
      })),
    },
  });
});

/**
 * PATCH /api/v1/admin/admins/:id/status
 * Superadmin-only: activate or deactivate an admin account (cannot deactivate self).
 */
export const updateAdminStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { isActive } = req.body;

  if (id === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot change your own active status');
  }

  const targetAdmin = await User.findOne({
    _id: id,
    role: { $in: ['admin', 'superadmin'] },
  });

  if (!targetAdmin) {
    throw new ApiError(404, 'Admin account not found');
  }

  if (targetAdmin.role === 'superadmin') {
    throw new ApiError(403, 'Superadmin status cannot be modified via API');
  }

  targetAdmin.isActive = isActive;
  await targetAdmin.save({ validateBeforeSave: false });

  sendSuccess(res, {
    message: `Admin account ${isActive ? 'activated' : 'deactivated'} successfully`,
    data: {
      admin: sanitizeAdminPayload(targetAdmin),
    },
  });
});

/**
 * GET /api/v1/admin/customers
 * Admin/Superadmin: paginated list of customer accounts.
 */
export const listCustomers = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const skip = (page - 1) * limit;

  const filter = { role: 'customer' };
  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const escaped = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const [customers, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  sendSuccess(res, {
    message: 'Customers fetched successfully',
    data: {
      customers,
    },
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

/**
 * PATCH /api/v1/admin/customers/:id/status
 * Admin/Superadmin: activate or deactivate a customer account.
 */
export const updateCustomerStatus = asyncHandler(async (req, res) => {
  const customer = await User.findOne({ _id: req.params.id, role: 'customer' });
  if (!customer) {
    throw new ApiError(404, 'Customer not found');
  }

  customer.isActive = req.body.isActive;
  await customer.save({ validateBeforeSave: false });

  sendSuccess(res, {
    message: `Customer account ${req.body.isActive ? 'activated' : 'deactivated'} successfully`,
    data: { customer },
  });
});

const ELIGIBLE_REVENUE_MATCH = {
  status: { $ne: 'Cancelled' },
  paymentStatus: { $nin: ['Failed', 'Refunded'] },
  $or: [{ paymentStatus: 'Paid' }, { status: 'Delivered' }],
};

const getMonthlySalesData = async (months = 12) => {
  const safeMonths = Math.min(24, Math.max(1, Number(months) || 12));
  const startDate = new Date();
  startDate.setMonth(startDate.getMonth() - (safeMonths - 1));
  startDate.setDate(1);
  startDate.setHours(0, 0, 0, 0);

  return Order.aggregate([
    {
      $match: {
        ...ELIGIBLE_REVENUE_MATCH,
        createdAt: { $gte: startDate },
      },
    },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
        },
        revenue: { $sum: '$totalAmount' },
        orderCount: { $sum: 1 },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
    {
      $project: {
        _id: 0,
        year: '$_id.year',
        month: '$_id.month',
        revenue: { $round: ['$revenue', 2] },
        orderCount: 1,
      },
    },
  ]);
};

/**
 * GET /api/v1/admin/dashboard
 * Admin: comprehensive dashboard metrics, revenue, monthly sales, recent orders, best sellers, and low stock.
 */
export const getDashboardStats = asyncHandler(async (req, res) => {
  const [
    totalProducts,
    totalCategories,
    totalCustomers,
    totalOrders,
    statusBreakdown,
    revenueAgg,
    recentOrders,
    bestSellingProducts,
    monthlySales,
    lowStockProducts,
  ] = await Promise.all([
    Product.countDocuments(),
    Category.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    Order.countDocuments(),
    Order.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]),
    Order.aggregate([
      { $match: ELIGIBLE_REVENUE_MATCH },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totalAmount' },
        },
      },
    ]),
    Order.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(10)
      .select('orderNumber user totalAmount status paymentStatus paymentMethod createdAt'),
    Product.find({ soldCount: { $gt: 0 } })
      .populate('category', 'name slug')
      .sort({ soldCount: -1, createdAt: -1 })
      .limit(10)
      .select('name slug sku price discountPrice stock soldCount images category'),
    getMonthlySalesData(12),
    Product.find({
      $expr: { $lte: ['$stock', '$lowStockThreshold'] },
    })
      .populate('category', 'name slug')
      .sort({ stock: 1 })
      .limit(20)
      .select('name slug sku stock lowStockThreshold isAvailable isPublished category'),
  ]);

  const countsByStatus = {
    pending: 0,
    confirmed: 0,
    processing: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
  };

  for (const row of statusBreakdown) {
    if (typeof row._id === 'string') {
      const key = row._id.toLowerCase();
      if (key in countsByStatus) {
        countsByStatus[key] = row.count;
      }
    }
  }

  const totalRevenue =
    Math.round(((revenueAgg[0]?.totalRevenue || 0) + Number.EPSILON) * 100) / 100;

  sendSuccess(res, {
    message: 'Dashboard statistics fetched successfully',
    data: {
      summary: {
        totalProducts,
        totalCategories,
        totalCustomers,
        totalOrders,
        totalRevenue,
        pendingOrders: countsByStatus.pending,
        confirmedOrders: countsByStatus.confirmed,
        processingOrders: countsByStatus.processing,
        shippedOrders: countsByStatus.shipped,
        deliveredOrders: countsByStatus.delivered,
        cancelledOrders: countsByStatus.cancelled,
      },
      recentOrders,
      bestSellingProducts,
      monthlySales,
      lowStockProducts,
    },
  });
});

/**
 * GET /api/v1/admin/dashboard/sales-monthly
 * Admin: monthly sales revenue and order count breakdown.
 */
export const getMonthlySalesStats = asyncHandler(async (req, res) => {
  const months = Number(req.query.months) || 12;
  const monthlySales = await getMonthlySalesData(months);

  sendSuccess(res, {
    message: 'Monthly sales statistics fetched successfully',
    data: { monthlySales },
  });
});

/**
 * GET /api/v1/admin/dashboard/low-stock
 * Admin: list products at or below lowStockThreshold (or explicit `?threshold=`).
 */
export const getLowStockProducts = asyncHandler(async (req, res) => {
  const threshold =
    req.query.threshold !== undefined && !Number.isNaN(Number(req.query.threshold))
      ? Math.max(0, Number(req.query.threshold))
      : null;

  const filter =
    threshold !== null
      ? { stock: { $lte: threshold } }
      : { $expr: { $lte: ['$stock', '$lowStockThreshold'] } };

  const products = await Product.find(filter)
    .populate('category', 'name slug')
    .sort({ stock: 1 })
    .limit(50)
    .select('name slug sku stock lowStockThreshold isAvailable isPublished category');

  sendSuccess(res, {
    message: 'Low-stock products fetched successfully',
    data: { products },
  });
});

/**
 * GET /api/v1/admin/dashboard/best-sellers
 * Admin: list top selling products.
 */
export const getBestSellingProducts = asyncHandler(async (req, res) => {
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

  const products = await Product.find({ soldCount: { $gt: 0 } })
    .populate('category', 'name slug')
    .sort({ soldCount: -1, createdAt: -1 })
    .limit(limit)
    .select('name slug sku price discountPrice stock soldCount images category');

  sendSuccess(res, {
    message: 'Best-selling products fetched successfully',
    data: { products },
  });
});
