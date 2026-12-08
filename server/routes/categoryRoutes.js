import { Router } from 'express';
import {
  createCategory,
  deleteCategory,
  getActiveCategories,
  getAllCategoriesAdmin,
  getCategoryByIdAdmin,
  getCategoryBySlug,
  getProductsByCategorySlug,
  toggleCategoryStatus,
  updateCategory,
} from '../controllers/categoryController.js';
import { protectAdmin } from '../middleware/adminMiddleware.js';
import { uploadLimiter } from '../middleware/rateLimitMiddleware.js';
import { uploadSingleImage } from '../middleware/uploadMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import {
  categoryIdParamValidator,
  categoryProductsQueryValidator,
  categorySlugParamValidator,
  categoryStatusValidator,
  createCategoryValidator,
  updateCategoryValidator,
} from '../validators/categoryValidator.js';

const router = Router();

// Admin category routes (must precede `/:slug` so `/admin/*` isn't captured as a slug)
router.get('/admin/all', protectAdmin, getAllCategoriesAdmin);
router.get(
  '/admin/:id',
  protectAdmin,
  categoryIdParamValidator,
  validateRequest,
  getCategoryByIdAdmin
);

router.post(
  '/',
  protectAdmin,
  uploadLimiter,
  ...uploadSingleImage('image'),
  createCategoryValidator,
  validateRequest,
  createCategory
);

router.patch(
  '/:id',
  protectAdmin,
  uploadLimiter,
  ...uploadSingleImage('image'),
  updateCategoryValidator,
  validateRequest,
  updateCategory
);

router.patch(
  '/:id/status',
  protectAdmin,
  categoryStatusValidator,
  validateRequest,
  toggleCategoryStatus
);

router.delete(
  '/:id',
  protectAdmin,
  categoryIdParamValidator,
  validateRequest,
  deleteCategory
);

// Public customer category routes
router.get('/', getActiveCategories);
router.get('/:slug', categorySlugParamValidator, validateRequest, getCategoryBySlug);
router.get(
  '/:slug/products',
  categoryProductsQueryValidator,
  validateRequest,
  getProductsByCategorySlug
);

export default router;
