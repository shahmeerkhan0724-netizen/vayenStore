import { Router } from 'express';
import {
  deleteUploadedImageHandler,
  deleteUploadValidator,
  uploadFolderValidator,
  uploadMultipleImagesHandler,
  uploadSingleImageHandler,
} from '../controllers/uploadController.js';
import { protectAdmin } from '../middleware/adminMiddleware.js';
import { uploadLimiter } from '../middleware/rateLimitMiddleware.js';
import {
  MAX_PRODUCT_IMAGES,
  uploadMultipleImages,
  uploadSingleImage,
} from '../middleware/uploadMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(protectAdmin);

router.post(
  '/single',
  uploadLimiter,
  uploadFolderValidator,
  validateRequest,
  ...uploadSingleImage('image'),
  uploadSingleImageHandler
);

router.post(
  '/multiple',
  uploadLimiter,
  uploadFolderValidator,
  validateRequest,
  ...uploadMultipleImages('images', MAX_PRODUCT_IMAGES),
  uploadMultipleImagesHandler
);

router.delete(
  '/',
  deleteUploadValidator,
  validateRequest,
  deleteUploadedImageHandler
);

export default router;
