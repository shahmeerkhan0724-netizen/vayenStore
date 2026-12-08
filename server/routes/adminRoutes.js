import { Router } from 'express';
import {
  createAdminAccount,
  createAdminValidator,
  getAdminProfile,
  getBestSellingProducts,
  getDashboardStats,
  getLowStockProducts,
  getMonthlySalesStats,
  listAdminAccounts,
  listCustomers,
  loginAdmin,
  logoutAdmin,
  toggleStatusValidator,
  updateAdminStatus,
  updateCustomerStatus,
} from '../controllers/adminController.js';
import { authorizeRoles, protectAdmin } from '../middleware/adminMiddleware.js';
import { adminAuthLimiter } from '../middleware/rateLimitMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { loginValidator } from '../validators/authValidator.js';

const router = Router();

// Admin authentication (no public registration endpoint)
router.post('/login', adminAuthLimiter, loginValidator, validateRequest, loginAdmin);
router.post('/logout', logoutAdmin);
router.get('/profile', protectAdmin, getAdminProfile);

// Superadmin-only staff management
router.get('/admins', protectAdmin, authorizeRoles('superadmin'), listAdminAccounts);
router.post(
  '/admins',
  protectAdmin,
  authorizeRoles('superadmin'),
  createAdminValidator,
  validateRequest,
  createAdminAccount
);
router.patch(
  '/admins/:id/status',
  protectAdmin,
  authorizeRoles('superadmin'),
  toggleStatusValidator,
  validateRequest,
  updateAdminStatus
);

// Customer management (admin & superadmin)
router.get('/customers', protectAdmin, listCustomers);
router.patch(
  '/customers/:id/status',
  protectAdmin,
  toggleStatusValidator,
  validateRequest,
  updateCustomerStatus
);

// Admin Dashboard Analytics
router.get('/dashboard', protectAdmin, getDashboardStats);
router.get('/dashboard/sales-monthly', protectAdmin, getMonthlySalesStats);
router.get('/dashboard/low-stock', protectAdmin, getLowStockProducts);
router.get('/dashboard/best-sellers', protectAdmin, getBestSellingProducts);

export default router;
