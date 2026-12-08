import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  clearAuthCookie,
  generateToken,
  hashToken,
  setAuthCookie,
} from '../utils/generateToken.js';

const CUSTOMER_COOKIE_NAME = 'token';

const sanitizeUserPayload = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  avatar: user.avatar,
  addresses: user.addresses,
  role: user.role,
  isActive: user.isActive,
  isVerified: user.isVerified,
  lastLoginAt: user.lastLoginAt,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

/**
 * POST /api/v1/auth/register
 * Register a new customer account (role is always forced to 'customer').
 */
export const registerCustomer = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;

  const existingUser = await User.exists({ email });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  // Explicitly pick fields to prevent mass assignment (never accept role/isVerified/isActive)
  const user = new User({
    name,
    email,
    password,
    phone: phone || '',
    role: 'customer',
    isVerified: false,
    isActive: true,
  });

  const verificationToken = user.createEmailVerificationToken();
  await user.save();

  const authToken = generateToken(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_EXPIRES_IN || '7d'
  );
  setAuthCookie(res, CUSTOMER_COOKIE_NAME, authToken, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

  const data = {
    user: sanitizeUserPayload(user),
  };

  // Expose raw verification token only outside production when no mailer service is wired
  if (process.env.NODE_ENV !== 'production') {
    data.verificationToken = verificationToken;
  }

  sendSuccess(res, {
    statusCode: 201,
    message: 'Registration successful. Please verify your email address.',
    data,
  });
});

/**
 * POST /api/v1/auth/login
 * Authenticate an existing customer and issue an HttpOnly JWT cookie.
 */
export const loginCustomer = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (user.role !== 'customer') {
    throw new ApiError(403, 'Please use the administrator portal to sign in');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact support.');
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const authToken = generateToken(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_EXPIRES_IN || '7d'
  );
  setAuthCookie(res, CUSTOMER_COOKIE_NAME, authToken, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

  sendSuccess(res, {
    message: 'Logged in successfully',
    data: {
      user: sanitizeUserPayload(user),
    },
  });
});

/**
 * POST /api/v1/auth/logout
 * Clear the customer authentication cookie.
 */
export const logoutCustomer = asyncHandler(async (req, res) => {
  clearAuthCookie(res, CUSTOMER_COOKIE_NAME);

  sendSuccess(res, {
    message: 'Logged out successfully',
    data: {},
  });
});

/**
 * GET /api/v1/auth/me
 * Return the currently authenticated customer.
 */
export const getCurrentUser = asyncHandler(async (req, res) => {
  sendSuccess(res, {
    message: 'Current user fetched successfully',
    data: {
      user: sanitizeUserPayload(req.user),
    },
  });
});

/**
 * POST /api/v1/auth/verify-email/:token (and GET support for link clicks)
 * Verify a customer's email address using the one-time token.
 */
export const verifyEmail = asyncHandler(async (req, res) => {
  const hashedToken = hashToken(req.params.token);

  const user = await User.findOne({
    emailVerificationToken: hashedToken,
    emailVerificationExpires: { $gt: new Date() },
  }).select('+emailVerificationToken +emailVerificationExpires');

  if (!user) {
    throw new ApiError(400, 'Email verification token is invalid or has expired');
  }

  user.isVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save({ validateBeforeSave: false });

  sendSuccess(res, {
    message: 'Email address verified successfully',
    data: {
      user: sanitizeUserPayload(user),
    },
  });
});

/**
 * POST /api/v1/auth/resend-verification
 * Generate a fresh email verification token for an unverified logged-in customer.
 */
export const resendVerificationEmail = asyncHandler(async (req, res) => {
  if (req.user.isVerified) {
    throw new ApiError(400, 'Your email address is already verified');
  }

  const verificationToken = req.user.createEmailVerificationToken();
  await req.user.save({ validateBeforeSave: false });

  const data = {};
  if (process.env.NODE_ENV !== 'production') {
    data.verificationToken = verificationToken;
  }

  sendSuccess(res, {
    message: 'Verification token generated successfully',
    data,
  });
});

/**
 * POST /api/v1/auth/forgot-password
 * Generate a time-limited password reset token without revealing account existence.
 */
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email, role: 'customer', isActive: true });

  const data = {};
  if (user) {
    const resetToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    // In production, dispatch resetToken via transactional email service rather than HTTP response
    if (process.env.NODE_ENV !== 'production') {
      data.resetToken = resetToken;
    }
  }

  sendSuccess(res, {
    message: 'If an account with that email exists, password reset instructions have been issued.',
    data,
  });
});

/**
 * POST /api/v1/auth/reset-password/:token
 * Reset customer password using a valid one-time reset token.
 */
export const resetPassword = asyncHandler(async (req, res) => {
  const hashedToken = hashToken(req.params.token);

  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: new Date() },
    role: 'customer',
    isActive: true,
  }).select('+passwordResetToken +passwordResetExpires');

  if (!user) {
    throw new ApiError(400, 'Password reset token is invalid or has expired');
  }

  user.password = req.body.password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  clearAuthCookie(res, CUSTOMER_COOKIE_NAME);

  sendSuccess(res, {
    message: 'Password reset successful. Please log in with your new password.',
    data: {},
  });
});
