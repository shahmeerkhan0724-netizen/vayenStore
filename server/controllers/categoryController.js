import Category from '../models/Category.js';
import Product from '../models/Product.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { generateUniqueSlug } from '../utils/slugify.js';
import {
  deleteFromCloudinary,
  uploadBufferToCloudinary,
} from '../config/cloudinary.js';

/**
 * POST /api/v1/categories
 * Admin: create a new category (supports multipart `image` upload or pre-uploaded `image` object).
 */
export const createCategory = asyncHandler(async (req, res) => {
  const { name, description, isActive, sortOrder } = req.body;

  const slug = await generateUniqueSlug(Category, name);
  let imagePayload = { publicId: '', url: '' };
  let newlyUploadedPublicId = null;

  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, {
      folder: 'ecommerce/categories',
      prefix: `cat-${slug}`,
    });
    imagePayload = { publicId: uploaded.publicId, url: uploaded.url };
    newlyUploadedPublicId = uploaded.publicId;
  } else if (req.body.image?.publicId && req.body.image?.url) {
    imagePayload = {
      publicId: String(req.body.image.publicId),
      url: String(req.body.image.url),
    };
  }

  try {
    const category = await Category.create({
      name,
      slug,
      description: description ?? '',
      image: imagePayload,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      sortOrder: sortOrder !== undefined ? Number(sortOrder) : 0,
      createdBy: req.user._id,
    });

    sendSuccess(res, {
      statusCode: 201,
      message: 'Category created successfully',
      data: { category },
    });
  } catch (error) {
    if (newlyUploadedPublicId) {
      await deleteFromCloudinary(newlyUploadedPublicId).catch(() => {});
    }
    throw error;
  }
});

/**
 * GET /api/v1/categories/admin/all
 * Admin: list all categories (active & inactive) with pagination and optional search.
 */
export const getAllCategoriesAdmin = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.isActive === 'true') filter.isActive = true;
  if (req.query.isActive === 'false') filter.isActive = false;

  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const escaped = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.name = new RegExp(escaped, 'i');
  }

  const [categories, total] = await Promise.all([
    Category.find(filter).sort({ sortOrder: 1, createdAt: -1 }).skip(skip).limit(limit),
    Category.countDocuments(filter),
  ]);

  sendSuccess(res, {
    message: 'Categories fetched successfully',
    data: { categories },
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

/**
 * GET /api/v1/categories/admin/:id
 * Admin: fetch single category details by ID.
 */
export const getCategoryByIdAdmin = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new ApiError(404, 'Category not found');
  }

  sendSuccess(res, {
    message: 'Category fetched successfully',
    data: { category },
  });
});

/**
 * PATCH /api/v1/categories/:id
 * Admin: update category details and optionally replace its Cloudinary image.
 */
export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new ApiError(404, 'Category not found');
  }

  const oldPublicId = category.image?.publicId || '';
  let newlyUploadedPublicId = null;

  if (req.body.name !== undefined && req.body.name !== category.name) {
    category.name = req.body.name;
    category.slug = await generateUniqueSlug(Category, req.body.name, category._id);
  }

  if (req.body.description !== undefined) {
    category.description = req.body.description;
  }
  if (req.body.isActive !== undefined) {
    category.isActive = Boolean(req.body.isActive);
  }
  if (req.body.sortOrder !== undefined) {
    category.sortOrder = Number(req.body.sortOrder);
  }

  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, {
      folder: 'ecommerce/categories',
      prefix: `cat-${category.slug}`,
    });
    category.image = { publicId: uploaded.publicId, url: uploaded.url };
    newlyUploadedPublicId = uploaded.publicId;
  } else if (req.body.removeImage === true || req.body.removeImage === 'true') {
    category.image = { publicId: '', url: '' };
  } else if (req.body.image?.publicId && req.body.image?.url) {
    category.image = {
      publicId: String(req.body.image.publicId),
      url: String(req.body.image.url),
    };
  }

  try {
    await category.save();
  } catch (error) {
    if (newlyUploadedPublicId) {
      await deleteFromCloudinary(newlyUploadedPublicId).catch(() => {});
    }
    throw error;
  }

  // Delete superseded image from Cloudinary after DB save succeeds
  if (
    oldPublicId &&
    oldPublicId !== category.image?.publicId &&
    (newlyUploadedPublicId ||
      req.body.removeImage === true ||
      req.body.removeImage === 'true' ||
      req.body.image?.publicId)
  ) {
    await deleteFromCloudinary(oldPublicId).catch(() => {});
  }

  sendSuccess(res, {
    message: 'Category updated successfully',
    data: { category },
  });
});

/**
 * PATCH /api/v1/categories/:id/status
 * Admin: activate or deactivate a category.
 */
export const toggleCategoryStatus = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndUpdate(
    req.params.id,
    { $set: { isActive: Boolean(req.body.isActive) } },
    { returnDocument: 'after', runValidators: true }
  );

  if (!category) {
    throw new ApiError(404, 'Category not found');
  }

  sendSuccess(res, {
    message: `Category ${category.isActive ? 'activated' : 'deactivated'} successfully`,
    data: { category },
  });
});

/**
 * DELETE /api/v1/categories/:id
 * Admin: delete a category only if no products reference it.
 */
export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new ApiError(404, 'Category not found');
  }

  const productInUse = await Product.exists({ category: category._id });
  if (productInUse) {
    throw new ApiError(
      409,
      'Cannot delete a category that is assigned to existing products. Reassign or remove those products first.'
    );
  }

  const publicId = category.image?.publicId;
  await category.deleteOne();

  if (publicId) {
    await deleteFromCloudinary(publicId).catch(() => {});
  }

  sendSuccess(res, {
    message: 'Category deleted successfully',
    data: {},
  });
});

/**
 * GET /api/v1/categories
 * Public: list all active categories ordered by sortOrder and name.
 */
export const getActiveCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true })
    .sort({ sortOrder: 1, name: 1 })
    .select('name slug description image sortOrder createdAt');

  sendSuccess(res, {
    message: 'Active categories fetched successfully',
    data: { categories },
  });
});

/**
 * GET /api/v1/categories/:slug
 * Public: get a single active category by slug.
 */
export const getCategoryBySlug = asyncHandler(async (req, res) => {
  const category = await Category.findOne({
    slug: req.params.slug.toLowerCase(),
    isActive: true,
  }).select('name slug description image sortOrder createdAt');

  if (!category) {
    throw new ApiError(404, 'Category not found');
  }

  sendSuccess(res, {
    message: 'Category fetched successfully',
    data: { category },
  });
});

/**
 * GET /api/v1/categories/:slug/products
 * Public: get published products belonging to an active category.
 */
export const getProductsByCategorySlug = asyncHandler(async (req, res) => {
  const category = await Category.findOne({
    slug: req.params.slug.toLowerCase(),
    isActive: true,
  }).select('name slug description image');

  if (!category) {
    throw new ApiError(404, 'Category not found');
  }

  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
  const skip = (page - 1) * limit;

  const filter = {
    category: category._id,
    isPublished: true,
    isAvailable: true,
  };

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Category products fetched successfully',
    data: { category, products },
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});
