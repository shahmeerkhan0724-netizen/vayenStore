import rateLimit from 'express-rate-limit';

const createLimitHandler = (message) => (req, res) => {
  res.status(429).json({
    success: false,
    message,
    errors: [],
  });
};

/**
 * General API rate limiter across all `/api` routes.
 */
export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  handler: createLimitHandler('Too many requests from this IP. Please try again later.'),
});

/**
 * Strict rate limiter for customer authentication, registration, and password reset endpoints.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  handler: createLimitHandler(
    'Too many authentication attempts. Please wait 15 minutes before trying again.'
  ),
});

/**
 * Extra-strict rate limiter for admin login endpoints.
 */
export const adminAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: createLimitHandler(
    'Too many admin login attempts. Please wait 15 minutes before trying again.'
  ),
});

/**
 * Rate limiter for file upload endpoints.
 */
export const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  handler: createLimitHandler('Too many upload requests. Please try again later.'),
});
