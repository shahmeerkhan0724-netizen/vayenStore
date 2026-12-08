import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { generateToken, setAuthCookie } from '../utils/generateToken.js';
import User from '../models/User.js';

/**
 * GET /api/v1/users/profile
 * Get the logged-in customer's profile.
 */
export const getProfile = asyncHandler(async (req, res) => {
  sendSuccess(res, {
    message: 'Profile fetched successfully',
    data: { user: req.user },
  });
});

/**
 * PATCH /api/v1/users/profile
 * Update allowed profile fields only (protects against mass assignment).
 */
export const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = {};

  if (req.body.name !== undefined) {
    allowedFields.name = req.body.name;
  }
  if (req.body.phone !== undefined) {
    allowedFields.phone = req.body.phone;
  }
  if (req.body.addresses !== undefined) {
    allowedFields.addresses = req.body.addresses;
  }

  if (Object.keys(allowedFields).length === 0) {
    throw new ApiError(400, 'No valid profile fields provided for update');
  }

  const updatedUser = await User.findByIdAndUpdate(
    req.user._id,
    { $set: allowedFields },
    { returnDocument: 'after', runValidators: true }
  );

  sendSuccess(res, {
    message: 'Profile updated successfully',
    data: { user: updatedUser },
  });
});

/**
 * PATCH /api/v1/users/change-password
 * Change the authenticated customer's password and refresh their auth cookie.
 */
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!user || !(await user.comparePassword(currentPassword))) {
    throw new ApiError(401, 'Current password is incorrect');
  }

  if (currentPassword === newPassword) {
    throw new ApiError(400, 'New password must be different from the current password');
  }

  user.password = newPassword;
  await user.save();

  const newToken = generateToken(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_EXPIRES_IN || '7d'
  );
  setAuthCookie(res, 'token', newToken, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

  sendSuccess(res, {
    message: 'Password changed successfully',
    data: {},
  });
});
