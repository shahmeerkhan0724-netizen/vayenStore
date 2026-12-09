import hpp from 'hpp';
import mongoSanitize from 'express-mongo-sanitize';
import ApiError from '../utils/ApiError.js';

const DANGEROUS_PROTO_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Recursively clone a parsed query object into a safe plain object while stripping
 * prototype-pollution keys and MongoDB operator/dot keys (`$`, `.`).
 *
 * @param {*} value
 * @returns {*}
 */
export const sanitizeValue = (value) => {
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }

  if (value !== null && typeof value === 'object') {
    const cleanObj = {};
    for (const key of Object.keys(value)) {
      if (DANGEROUS_PROTO_KEYS.has(key)) {
        continue;
      }
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      cleanObj[key] = sanitizeValue(value[key]);
    }
    return cleanObj;
  }

  return value;
};

/**
 * Check if any nested key in an object contains prohibited NoSQL operators or proto keys.
 *
 * @param {*} value
 * @returns {boolean}
 */
const hasProhibitedKeys = (value) => {
  if (Array.isArray(value)) {
    return value.some(hasProhibitedKeys);
  }

  if (value !== null && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      if (DANGEROUS_PROTO_KEYS.has(key) || key.startsWith('$') || key.includes('.')) {
        return true;
      }
      if (hasProhibitedKeys(value[key])) {
        return true;
      }
    }
  }

  return false;
};

/**
 * Express 5-compatible NoSQL injection & prototype pollution protection middleware.
 *
 * In Express 5, `req.query` is a read-only getter on the prototype, so `express-mongo-sanitize`'s
 * default middleware throws `TypeError: Cannot set property query`. This middleware:
 * 1. Sanitizes `req.body` and `req.params` in-place via `express-mongo-sanitize.sanitize`.
 * 2. Materializes `req.query` safely onto the `req` instance so downstream HPP and validators
 *    read a sanitized, prototype-safe object.
 */
export const express5Sanitize = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    if (hasProhibitedKeys(req.body)) {
      mongoSanitize.sanitize(req.body);
    }
    req.body = sanitizeValue(req.body);
  }

  if (req.params && typeof req.params === 'object') {
    mongoSanitize.sanitize(req.params);
  }

  const rawQuery = req.query;
  if (rawQuery && typeof rawQuery === 'object') {
    const cleanQuery = sanitizeValue(rawQuery);
    Object.defineProperty(req, 'query', {
      value: cleanQuery,
      writable: true,
      configurable: true,
      enumerable: true,
    });
  }

  next();
};

/**
 * HTTP Parameter Pollution protection middleware configured for Express 5.
 * Must run AFTER `express5Sanitize` so `req.query` is materialized on `req`.
 */
export const hppMiddleware = hpp({
  whitelist: ['category', 'sizes', 'colors', 'status', 'tags'],
});

/**
 * Parse allowed frontend origins from `CLIENT_URL` and `ADMIN_URL`.
 *
 * @returns {Set<string>}
 */
export const getAllowedOrigins = () => {
  const rawOrigins = [process.env.CLIENT_URL, process.env.ADMIN_URL]
    .filter(Boolean)
    .flatMap((entry) => entry.split(','))
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  return new Set(rawOrigins);
};

/**
 * Build strict CORS allowlist configuration from `CLIENT_URL` and `ADMIN_URL`.
 *
 * @returns {import('cors').CorsOptions}
 */
export const buildCorsOptions = () => {
  return {
    origin(origin, callback) {
      // Allow non-browser clients (Postman, curl, server health checks) with no Origin header
      if (!origin) {
        return callback(null, true);
      }

      const allowedOrigins = getAllowedOrigins();
      const normalizedOrigin = origin.trim().replace(/\/+$/, '');
      if (allowedOrigins.has(normalizedOrigin)) {
        return callback(null, true);
      }

      return callback(new ApiError(403, `CORS policy blocked origin: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'X-CSRF-Token',
      'Idempotency-Key',
    ],
    exposedHeaders: ['RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset'],
    maxAge: 600,
  };
};

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * CSRF origin defense for cookie-authenticated state-changing requests.
 * Rejects mutating requests whose Origin or Referer is outside the allowed frontend origins,
 * and in production requires a valid Origin/Referer when cookie auth is used without a Bearer token.
 */
export const verifyCsrfOrigin = (req, res, next) => {
  if (!MUTATING_METHODS.has(req.method)) {
    return next();
  }

  const allowedOrigins = getAllowedOrigins();
  const originHeader = req.get('origin');
  const refererHeader = req.get('referer');

  if (originHeader) {
    const normalizedOrigin = originHeader.trim().replace(/\/+$/, '');
    if (!allowedOrigins.has(normalizedOrigin)) {
      return next(new ApiError(403, 'Blocked by CSRF origin policy'));
    }
    return next();
  }

  if (refererHeader) {
    try {
      const refererOrigin = new URL(refererHeader).origin.replace(/\/+$/, '');
      if (!allowedOrigins.has(refererOrigin)) {
        return next(new ApiError(403, 'Blocked by CSRF referer policy'));
      }
      return next();
    } catch {
      return next(new ApiError(403, 'Invalid Referer header'));
    }
  }

  const hasAuthCookie = Boolean(req.cookies?.token || req.cookies?.adminToken);
  const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
  const enforceStrictCsrf =
    process.env.NODE_ENV === 'production' || process.env.RENDER === 'true';

  if (enforceStrictCsrf && hasAuthCookie && !hasBearer) {
    return next(
      new ApiError(403, 'Missing Origin or Referer header on cookie-authenticated request')
    );
  }

  return next();
};
