import { body, param, query } from 'express-validator';
import {
  ORDER_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
} from '../models/Order.js';

export const createOrderValidator = [
  body('items')
    .isArray({ min: 1, max: 50 })
    .withMessage('Order must include between 1 and 50 items'),
  body('items.*.productId')
    .trim()
    .notEmpty()
    .withMessage('productId is required for each order item')
    .isMongoId()
    .withMessage('Invalid productId'),
  body('items.*.quantity')
    .exists({ values: 'null' })
    .withMessage('quantity is required for each order item')
    .isInt({ min: 1, max: 100 })
    .withMessage('quantity must be an integer between 1 and 100')
    .toInt(),
  body('items.*.selectedSize')
    .optional({ nullable: true })
    .isString()
    .trim()
    .isLength({ max: 40 }),
  body('items.*.selectedColor')
    .optional({ nullable: true })
    .isString()
    .trim()
    .isLength({ max: 40 }),

  body('shippingAddress')
    .isObject()
    .withMessage('shippingAddress is required'),
  body('shippingAddress.fullName')
    .trim()
    .notEmpty()
    .withMessage('Recipient fullName is required')
    .isLength({ max: 80 }),
  body('shippingAddress.phone')
    .trim()
    .notEmpty()
    .withMessage('Recipient phone is required')
    .isLength({ max: 20 }),
  body('shippingAddress.street')
    .trim()
    .notEmpty()
    .withMessage('Street address is required')
    .isLength({ max: 200 }),
  body('shippingAddress.city')
    .trim()
    .notEmpty()
    .withMessage('City is required')
    .isLength({ max: 80 }),
  body('shippingAddress.state')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 80 }),
  body('shippingAddress.postalCode')
    .trim()
    .notEmpty()
    .withMessage('Postal code is required')
    .isLength({ max: 20 }),
  body('shippingAddress.country')
    .trim()
    .notEmpty()
    .withMessage('Country is required')
    .isLength({ max: 80 }),

  body('paymentMethod')
    .trim()
    .notEmpty()
    .withMessage('paymentMethod is required')
    .isIn(PAYMENT_METHODS)
    .withMessage(`paymentMethod must be one of: ${PAYMENT_METHODS.join(', ')}`),

  body('customerNotes')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('customerNotes cannot exceed 500 characters'),

  body('idempotencyKey')
    .optional({ values: 'falsy' })
    .isString()
    .trim()
    .isLength({ min: 8, max: 128 })
    .withMessage('idempotencyKey must be between 8 and 128 characters'),
];

export const orderIdValidator = [
  param('id').isMongoId().withMessage('Invalid order ID'),
];

export const cancelOrderValidator = [
  param('id').isMongoId().withMessage('Invalid order ID'),
  body('reason')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 300 })
    .withMessage('Cancellation reason cannot exceed 300 characters'),
];

export const updateOrderStatusValidator = [
  param('id').isMongoId().withMessage('Invalid order ID'),
  body('status')
    .trim()
    .notEmpty()
    .withMessage('Order status is required')
    .isIn(ORDER_STATUSES)
    .withMessage(`Status must be one of: ${ORDER_STATUSES.join(', ')}`),
  body('note')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 300 })
    .withMessage('Note cannot exceed 300 characters'),
];

export const updatePaymentStatusValidator = [
  param('id').isMongoId().withMessage('Invalid order ID'),
  body('paymentStatus')
    .trim()
    .notEmpty()
    .withMessage('paymentStatus is required')
    .isIn(PAYMENT_STATUSES)
    .withMessage(`paymentStatus must be one of: ${PAYMENT_STATUSES.join(', ')}`),
  body('transactionId')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 120 }),
  body('gateway')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 60 }),
];

export const adminOrdersQueryValidator = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  query('status').optional().isIn(ORDER_STATUSES),
  query('paymentStatus').optional().isIn(PAYMENT_STATUSES),
  query('paymentMethod').optional().isIn(PAYMENT_METHODS),
];
