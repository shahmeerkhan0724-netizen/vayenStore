import { Router } from 'express';
import {
  forgotPassword,
  getCurrentUser,
  loginCustomer,
  logoutCustomer,
  registerCustomer,
  resendVerificationEmail,
  resetPassword,
  verifyEmail,
} from '../controllers/authController.js';
import { protectCustomer } from '../middleware/authMiddleware.js';
import { authLimiter } from '../middleware/rateLimitMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import {
  forgotPasswordValidator,
  loginValidator,
  registerValidator,
  resetPasswordValidator,
  verifyEmailValidator,
} from '../validators/authValidator.js';

const router = Router();

router.post('/register', authLimiter, registerValidator, validateRequest, registerCustomer);
router.post('/login', authLimiter, loginValidator, validateRequest, loginCustomer);
router.post('/logout', logoutCustomer);
router.get('/me', protectCustomer, getCurrentUser);

router.get('/verify-email/:token', authLimiter, verifyEmailValidator, validateRequest, verifyEmail);
router.post('/verify-email/:token', authLimiter, verifyEmailValidator, validateRequest, verifyEmail);
router.post('/resend-verification', authLimiter, protectCustomer, resendVerificationEmail);

router.post(
  '/forgot-password',
  authLimiter,
  forgotPasswordValidator,
  validateRequest,
  forgotPassword
);
router.post(
  '/reset-password/:token',
  authLimiter,
  resetPasswordValidator,
  validateRequest,
  resetPassword
);

export default router;
