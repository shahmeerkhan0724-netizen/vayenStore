import ApiError from '../utils/ApiError.js';
import { authenticateUser } from './authMiddleware.js';

/**
 * Authenticate an active admin or superadmin using the dedicated `adminToken` cookie
 * (or Bearer token). Customers are strictly rejected with 403.
 */
export const protectAdmin = authenticateUser({
  cookieName: 'adminToken',
  allowedRoles: ['admin', 'superadmin'],
});

/**
 * Role-based authorization middleware.
 *
 * @param {...string} roles
 * @returns {import('express').RequestHandler}
 */
export const authorizeRoles = (...roles) => (req, res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required'));
  }

  if (!roles.includes(req.user.role)) {
    return next(
      new ApiError(403, `Access denied. Required role: ${roles.join(' or ')}`)
    );
  }

  return next();
};
