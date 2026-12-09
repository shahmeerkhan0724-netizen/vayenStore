import crypto from 'crypto';
import jwt from 'jsonwebtoken';

const DURATION_UNITS_MS = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error('JWT_SECRET environment variable is not configured');
  }
  return secret;
};

/**
 * Convert short duration strings (e.g. "7d", "24h", "15m") to milliseconds.
 *
 * @param {string|number} duration
 * @param {number} fallbackMs
 * @returns {number}
 */
export const parseDurationMs = (duration, fallbackMs = 7 * 24 * 60 * 60 * 1000) => {
  if (typeof duration === 'number' && Number.isFinite(duration)) {
    return duration;
  }

  if (typeof duration === 'string') {
    const match = duration.trim().match(/^(\d+)([smhd])$/i);
    if (match) {
      const value = Number(match[1]);
      const unit = match[2].toLowerCase();
      return value * DURATION_UNITS_MS[unit];
    }
  }

  return fallbackMs;
};

/**
 * Sign a JSON Web Token.
 *
 * @param {object} payload
 * @param {string|number} [expiresIn]
 * @returns {string}
 */
export const generateToken = (payload, expiresIn = process.env.JWT_EXPIRES_IN || '7d') => {
  return jwt.sign(payload, getJwtSecret(), { expiresIn });
};

/**
 * Verify and decode a JSON Web Token.
 *
 * @param {string} token
 * @returns {object}
 */
export const verifyToken = (token) => {
  return jwt.verify(token, getJwtSecret());
};

/**
 * Build secure HttpOnly cookie options from environment configuration.
 *
 * @param {object} [options]
 * @param {number} [options.maxAge]
 * @param {string} [options.path='/']
 * @returns {import('express').CookieOptions}
 */
export const getCookieOptions = ({ maxAge, path = '/' } = {}) => {
  const isProduction = process.env.NODE_ENV === 'production';
  const isDeployedHttps = isProduction || process.env.RENDER === 'true';
  const sameSiteRaw = (
    process.env.COOKIE_SAME_SITE || (isDeployedHttps ? 'none' : 'lax')
  ).toLowerCase();
  const sameSite = ['strict', 'lax', 'none'].includes(sameSiteRaw) ? sameSiteRaw : 'lax';
  const secure =
    isDeployedHttps || process.env.COOKIE_SECURE === 'true' || sameSite === 'none';

  const cookieOptions = {
    httpOnly: true,
    secure,
    sameSite,
    path,
  };

  if (process.env.COOKIE_DOMAIN && process.env.COOKIE_DOMAIN.trim()) {
    cookieOptions.domain = process.env.COOKIE_DOMAIN.trim();
  }

  if (typeof maxAge === 'number') {
    cookieOptions.maxAge = maxAge;
  }

  return cookieOptions;
};

/**
 * Attach an authentication JWT to an HttpOnly cookie.
 *
 * @param {import('express').Response} res
 * @param {string} cookieName
 * @param {string} token
 * @param {object} [options]
 */
export const setAuthCookie = (res, cookieName, token, options = {}) => {
  const maxAge =
    options.maxAge ??
    parseDurationMs(options.expiresIn || process.env.JWT_EXPIRES_IN || '7d');
  res.cookie(cookieName, token, getCookieOptions({ maxAge, path: options.path || '/' }));
};

/**
 * Clear an authentication cookie using matching path/domain/security flags.
 *
 * @param {import('express').Response} res
 * @param {string} cookieName
 * @param {object} [options]
 */
export const clearAuthCookie = (res, cookieName, options = {}) => {
  const cookieOptions = getCookieOptions({ path: options.path || '/' });
  delete cookieOptions.maxAge;
  res.clearCookie(cookieName, cookieOptions);
};

/**
 * Generate a cryptographically random raw token and its SHA-256 hash for safe DB storage.
 *
 * @param {number} [bytes=32]
 * @returns {{ rawToken: string, hashedToken: string }}
 */
export const createHashedToken = (bytes = 32) => {
  const rawToken = crypto.randomBytes(bytes).toString('hex');
  const hashedToken = hashToken(rawToken);
  return { rawToken, hashedToken };
};

/**
 * Hash a raw token using SHA-256.
 *
 * @param {string} rawToken
 * @returns {string}
 */
export const hashToken = (rawToken) => {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
};

export default generateToken;
