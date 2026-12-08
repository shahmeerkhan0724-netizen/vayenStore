import { Router } from 'express';
import {
  createProduct,
  deleteProduct,
  getAllProductsAdmin,
  getFeaturedProducts,
  getProductByIdAdmin,
  getPublishedProducts,
  getRelatedProducts,
  removeProductImages,
  updateProduct,
  updateProductPublishStatus,
} from '../controllers/productController.js';
import { getProductDetails } from '../controllers/productController.js';
import { protectAdmin } from '../middleware/adminMiddleware.js';
import { uploadLimiter } from '../middleware/rateLimitMiddleware.js';
import {
  MAX_PRODUCT_IMAGES,
  uploadMultipleImages,
} from '../middleware/uploadMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import {
  createProductValidator,
  listProductsQueryValidator,
  parseMultipartProductFields,
  productIdValidator,
  publishProductValidator,
  removeProductImagesValidator,
  updateProductValidator,
} from '../validators/productValidator.js';

const router = Router();

// Admin product routes (must precede `/:idOrSlug`)
router.get('/admin/all', protectAdmin, getAllProductsAdmin);
router.get(
  '/admin/:id',
  protectAdmin,
  productIdValidator,
  validateRequest,
  getProductByIdAdmin
);

router.post(
  '/',
  protectAdmin,
  uploadLimiter,
  ...uploadMultipleImages('images', MAX_PRODUCT_IMAGES),
  parseMultipartProductFields,
  createProductValidator,
  validateRequest,
  createProduct
);

router.patch(
  '/:id',
  protectAdmin,
  uploadLimiter,
  ...uploadMultipleImages('images', MAX_PRODUCT_IMAGES),
  parseMultipartProductFields,
  updateProductValidator,
  validateRequest,
  updateProduct
);

router.patch(
  '/:id/publish',
  protectAdmin,
  publishProductValidator,
  validateRequest,
  updateProductPublishStatus
);

router.delete(
  '/:id/images',
  protectAdmin,
  removeProductImagesValidator,
  validateRequest,
  removeProductImages
);

router.delete(
  '/:id',
  protectAdmin,
  productIdValidator,
  validateRequest,
  deleteProduct
);

// Public customer product routes
router.get('/', listProductsQueryValidator, validateRequest, getPublishedProducts);
router.get('/featured', getFeaturedProducts);
router.get('/:idOrSlug/related', getRelatedProducts);
router.get('/:idOrSlug', getProductDetails);

export default router;
