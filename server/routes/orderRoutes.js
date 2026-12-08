import { Router } from 'express';
import {
  cancelMyOrder,
  createOrder,
  getAllOrdersAdmin,
  getMyOrderById,
  getMyOrders,
  getOrderByIdAdmin,
  updateOrderStatusAdmin,
  updatePaymentStatusAdmin,
} from '../controllers/orderController.js';
import { protectAdmin } from '../middleware/adminMiddleware.js';
import { protectCustomer } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import {
  adminOrdersQueryValidator,
  cancelOrderValidator,
  createOrderValidator,
  orderIdValidator,
  updateOrderStatusValidator,
  updatePaymentStatusValidator,
} from '../validators/orderValidator.js';

const router = Router();

// Admin order routes (must precede `/:id`)
router.get(
  '/admin/all',
  protectAdmin,
  adminOrdersQueryValidator,
  validateRequest,
  getAllOrdersAdmin
);
router.get(
  '/admin/:id',
  protectAdmin,
  orderIdValidator,
  validateRequest,
  getOrderByIdAdmin
);
router.patch(
  '/admin/:id/status',
  protectAdmin,
  updateOrderStatusValidator,
  validateRequest,
  updateOrderStatusAdmin
);
router.patch(
  '/admin/:id/payment',
  protectAdmin,
  updatePaymentStatusValidator,
  validateRequest,
  updatePaymentStatusAdmin
);

// Customer order routes
router.post(
  '/',
  protectCustomer,
  createOrderValidator,
  validateRequest,
  createOrder
);
router.get('/my-orders', protectCustomer, getMyOrders);
router.get(
  '/:id',
  protectCustomer,
  orderIdValidator,
  validateRequest,
  getMyOrderById
);
router.patch(
  '/:id/cancel',
  protectCustomer,
  cancelOrderValidator,
  validateRequest,
  cancelMyOrder
);

export default router;
