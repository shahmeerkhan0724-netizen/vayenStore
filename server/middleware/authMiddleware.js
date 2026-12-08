import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { verifyToken } from '../utils/generateToken.js';

/**
 * Extract JWT from a named HttpOnly cookie or fallback Bearer Authorization header.
 *
 * @param {import('express').Request} req
 * @param {string} cookieName
 * @returns {string|null}
 */
const extractToken = (req, cookieName) => {
  if (req.cookies && req.cookies[cookieName]) {
    return req.cookies[cookieName];
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearerToken = authHeader.slice(7).trim();
    return bearerToken || null;
  }

  return null;
};

/**
 * Authenticate an active user using the given cookie name and optional allowed roles.
 *
 * @param {object} [options]
 * @param {string} [options.cookieName='token']
 * @param {string[]} [options.allowedRoles]
 * @returns {import('express').RequestHandler}
 */
export const authenticateUser = ({ cookieName = 'token', allowedRoles } = {}) =>
  asyncHandler(async (req, res, next) => {
    const token = extractToken(req, cookieName);

    if (!token) {
      throw new ApiError(401, 'Authentication required. Please log in.');
    }

    const decoded = verifyToken(token);
    if (!decoded?.id) {
      throw new ApiError(401, 'Invalid authentication token');
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      throw new ApiError(401, 'User account no longer exists');
    }

    if (!user.isActive) {
      throw new ApiError(403, 'Your account has been deactivated');
    }

    if (typeof decoded.iat === 'number' && user.changedPasswordAfter(decoded.iat)) {
      throw new ApiError(401, 'Password was recently changed. Please log in again.');
    }

    if (Array.isArray(allowedRoles) && !allowedRoles.includes(user.role)) {
      throw new ApiError(403, 'You do not have permission to access this resource');
    }

    req.user = user;
    next();
  });

/**
 * Customer authentication middleware (uses customer `token` cookie / Bearer token).
 */
export const protectCustomer = authenticateUser({
  cookieName: 'token',
  allowedRoles: ['customer'],
});

/**
 * Optional customer authentication (populates `req.user` if valid token is present).
 */
export const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = extractToken(req, 'token');
  if (!token) {
    return next();
  }

  try {
    const decoded = verifyToken(token);
    if (decoded?.id) {
      const user = await User.findById(decoded.id);
      if (user && user.isActive && !user.changedPasswordAfter(decoded.iat)) {
        req.user = user;
      }
    }
  } catch {
    // Ignore invalid optional tokens on public endpoints
  }

  return next();
});
