import { body, param, query } from 'express-validator';
import { sanitizeValue } from '../middleware/securityMiddleware.js';
import ApiError from '../utils/ApiError.js';

const JSON_FIELDS = [
  'specifications',
  'variations',
  'tags',
  'images',
  'removeImageIds',
];

/**
 * Parse and sanitize JSON-stringified structured fields when requests arrive as `multipart/form-data`.
 */
export const parseMultipartProductFields = (req, res, next) => {
  if (!req.body || typeof req.body !== 'object') {
    return next();
  }

  req.body = sanitizeValue(req.body);

  for (const field of JSON_FIELDS) {
    if (typeof req.body[field] === 'string') {
      const trimmed = req.body[field].trim();
      if (!trimmed) {
        delete req.body[field];
        continue;
      }
      try {
        req.body[field] = sanitizeValue(JSON.parse(trimmed));
      } catch {
        return next(new ApiError(400, `Field "${field}" must be valid JSON`));
      }
    }
  }

  return next();
};

export const createProductValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Product name is required')
    .isLength({ min: 2, max: 160 })
    .withMessage('Product name must be between 2 and 160 characters'),
  body('sku')
    .trim()
    .notEmpty()
    .withMessage('SKU is required')
    .isLength({ min: 2, max: 64 })
    .withMessage('SKU must be between 2 and 64 characters'),
  body('shortDescription')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Short description cannot exceed 500 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Product description is required')
    .isLength({ max: 5000 })
    .withMessage('Description cannot exceed 5000 characters'),
  body('price')
    .exists({ values: 'null' })
    .withMessage('Price is required')
    .isFloat({ min: 0 })
    .withMessage('Price must be a non-negative number')
    .toFloat(),
  body('discountPrice')
    .optional({ nullable: true, values: 'falsy' })
    .isFloat({ min: 0 })
    .withMessage('Discount price must be a non-negative number')
    .toFloat()
    .custom((val, { req }) => val < Number(req.body.price))
    .withMessage('Discount price must be strictly less than regular price'),
  body('stock')
    .exists({ values: 'null' })
    .withMessage('Stock is required')
    .isInt({ min: 0 })
    .withMessage('Stock must be a non-negative integer')
    .toInt(),
  body('lowStockThreshold')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Low stock threshold must be a non-negative integer')
    .toInt(),
  body('category')
    .trim()
    .notEmpty()
    .withMessage('Category ID is required')
    .isMongoId()
    .withMessage('Invalid category ID'),
  body('isFeatured').optional().isBoolean().toBoolean(),
  body('isPublished').optional().isBoolean().toBoolean(),
  body('isAvailable').optional().isBoolean().toBoolean(),
  body('specifications')
    .optional()
    .isArray({ max: 50 })
    .withMessage('Specifications must be an array'),
  body('specifications.*.key')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Specification key is required'),
  body('specifications.*.value')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Specification value is required'),
  body('variations').optional().isObject().withMessage('Variations must be an object'),
  body('variations.sizes').optional().isArray().withMessage('sizes must be an array'),
  body('variations.colors').optional().isArray().withMessage('colors must be an array'),
  body('tags').optional().isArray({ max: 30 }).withMessage('Tags must be an array'),
  body('images').optional().isArray({ max: 8 }).withMessage('Images cannot exceed 8 items'),
];

export const updateProductValidator = [
  param('id').isMongoId().withMessage('Invalid product ID'),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 160 })
    .withMessage('Product name must be between 2 and 160 characters'),
  body('sku')
    .optional()
    .trim()
    .isLength({ min: 2, max: 64 })
    .withMessage('SKU must be between 2 and 64 characters'),
  body('shortDescription')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Short description cannot exceed 500 characters'),
  body('description')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Product description cannot be empty')
    .isLength({ max: 5000 })
    .withMessage('Description cannot exceed 5000 characters'),
  body('price')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Price must be a non-negative number')
    .toFloat(),
  body('discountPrice')
    .optional({ nullable: true })
    .custom((val) => val === null || val === '' || (!Number.isNaN(Number(val)) && Number(val) >= 0))
    .withMessage('Discount price must be null or a non-negative number'),
  body('stock')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Stock must be a non-negative integer')
    .toInt(),
  body('lowStockThreshold')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Low stock threshold must be a non-negative integer')
    .toInt(),
  body('category').optional().trim().isMongoId().withMessage('Invalid category ID'),
  body('isFeatured').optional().isBoolean().toBoolean(),
  body('isPublished').optional().isBoolean().toBoolean(),
  body('isAvailable').optional().isBoolean().toBoolean(),
  body('specifications').optional().isArray({ max: 50 }),
  body('variations').optional().isObject(),
  body('variations.sizes').optional().isArray(),
  body('variations.colors').optional().isArray(),
  body('tags').optional().isArray({ max: 30 }),
  body('removeImageIds').optional().isArray(),
];

export const productIdValidator = [
  param('id').isMongoId().withMessage('Invalid product ID'),
];

export const publishProductValidator = [
  param('id').isMongoId().withMessage('Invalid product ID'),
  body('isPublished').optional().isBoolean().toBoolean(),
  body('isAvailable').optional().isBoolean().toBoolean(),
];

export const removeProductImagesValidator = [
  param('id').isMongoId().withMessage('Invalid product ID'),
  body('publicIds')
    .optional()
    .isArray({ min: 1 })
    .withMessage('publicIds must be a non-empty array'),
  body('publicId').optional().isString().trim().notEmpty(),
];

export const listProductsQueryValidator = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 50 }).toInt(),
  query('minPrice').optional().isFloat({ min: 0 }).toFloat(),
  query('maxPrice').optional().isFloat({ min: 0 }).toFloat(),
  query('sort')
    .optional()
    .isIn(['newest', 'price_asc', 'price_desc', 'popularity'])
    .withMessage('Sort must be one of: newest, price_asc, price_desc, popularity'),
  query('featured').optional().isBoolean().toBoolean(),
  query('inStock').optional().isBoolean().toBoolean(),
];
