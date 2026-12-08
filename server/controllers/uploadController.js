import { body, query } from 'express-validator';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  deleteFromCloudinary,
  uploadBufferToCloudinary,
} from '../config/cloudinary.js';

const FOLDER_MAP = {
  products: 'ecommerce/products',
  categories: 'ecommerce/categories',
  avatars: 'ecommerce/avatars',
  general: 'ecommerce/uploads',
};

const resolveFolder = (folderKey) => {
  return FOLDER_MAP[folderKey] || FOLDER_MAP.general;
};

export const uploadFolderValidator = [
  query('folder')
    .optional()
    .isIn(Object.keys(FOLDER_MAP))
    .withMessage(`folder must be one of: ${Object.keys(FOLDER_MAP).join(', ')}`),
];

export const deleteUploadValidator = [
  body('publicId')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('publicId cannot be empty'),
  query('publicId')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('publicId cannot be empty'),
];

/**
 * POST /api/v1/uploads/single
 * Admin: upload a single verified image buffer to Cloudinary.
 */
export const uploadSingleImageHandler = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please attach an image file in the "image" field');
  }

  const folder = resolveFolder(req.query.folder);
  const uploaded = await uploadBufferToCloudinary(req.file.buffer, {
    folder,
    prefix: req.query.folder || 'img',
  });

  sendSuccess(res, {
    statusCode: 201,
    message: 'Image uploaded successfully',
    data: { image: uploaded },
  });
});

/**
 * POST /api/v1/uploads/multiple
 * Admin: upload multiple verified image buffers to Cloudinary (rolls back batch if any fails).
 */
export const uploadMultipleImagesHandler = asyncHandler(async (req, res) => {
  if (!Array.isArray(req.files) || req.files.length === 0) {
    throw new ApiError(400, 'Please attach at least one image file in the "images" field');
  }

  const folder = resolveFolder(req.query.folder);
  const uploadedImages = [];

  try {
    for (const file of req.files) {
      const uploaded = await uploadBufferToCloudinary(file.buffer, {
        folder,
        prefix: req.query.folder || 'img',
      });
      uploadedImages.push(uploaded);
    }
  } catch (error) {
    // Roll back already uploaded images if any file in the batch fails
    await Promise.allSettled(
      uploadedImages.map((img) => deleteFromCloudinary(img.publicId))
    );
    throw error;
  }

  sendSuccess(res, {
    statusCode: 201,
    message: 'Images uploaded successfully',
    data: { images: uploadedImages },
  });
});

/**
 * DELETE /api/v1/uploads
 * Admin: delete an image from Cloudinary by `publicId` (in body or query).
 */
export const deleteUploadedImageHandler = asyncHandler(async (req, res) => {
  const publicId = req.body?.publicId || req.query?.publicId;
  if (!publicId) {
    throw new ApiError(400, 'Cloudinary publicId is required');
  }

  const result = await deleteFromCloudinary(publicId);

  sendSuccess(res, {
    message: 'Image deletion processed',
    data: { result },
  });
});
