import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { generateUniqueSlug } from '../utils/slugify.js';
import {
  deleteManyFromCloudinary,
  uploadBufferToCloudinary,
} from '../config/cloudinary.js';

const MAX_IMAGES_PER_PRODUCT = 8;

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizePreUploadedImages = (images) => {
  if (!Array.isArray(images)) {
    return [];
  }
  return images
    .filter((img) => img && typeof img.publicId === 'string' && typeof img.url === 'string')
    .map((img) => ({
      publicId: img.publicId.trim(),
      url: img.url.trim(),
      alt: typeof img.alt === 'string' ? img.alt.trim() : '',
    }))
    .filter((img) => img.publicId && img.url);
};

/**
 * POST /api/v1/products
 * Admin: create a new product with optional multipart image uploads.
 */
export const createProduct = asyncHandler(async (req, res) => {
  const {
    name,
    sku,
    shortDescription,
    description,
    price,
    discountPrice,
    stock,
    lowStockThreshold,
    category,
    specifications,
    variations,
    tags,
    isFeatured,
    isPublished,
    isAvailable,
  } = req.body;

  const categoryDoc = await Category.findById(category);
  if (!categoryDoc) {
    throw new ApiError(404, 'Assigned category does not exist');
  }

  const normalizedSku = String(sku).trim().toUpperCase();
  const skuExists = await Product.exists({ sku: normalizedSku });
  if (skuExists) {
    throw new ApiError(409, `A product with SKU "${normalizedSku}" already exists`);
  }

  const preUploaded = normalizePreUploadedImages(req.body.images);
  const uploadedFiles = Array.isArray(req.files) ? req.files : [];

  if (preUploaded.length + uploadedFiles.length > MAX_IMAGES_PER_PRODUCT) {
    throw new ApiError(
      400,
      `A product cannot have more than ${MAX_IMAGES_PER_PRODUCT} images`
    );
  }

  const slug = await generateUniqueSlug(Product, name);
  const newlyUploaded = [];

  try {
    for (const file of uploadedFiles) {
      const uploaded = await uploadBufferToCloudinary(file.buffer, {
        folder: 'ecommerce/products',
        prefix: `prod-${slug}`,
      });
      newlyUploaded.push({
        publicId: uploaded.publicId,
        url: uploaded.url,
        alt: name,
      });
    }

    const product = await Product.create({
      name,
      slug,
      sku: normalizedSku,
      shortDescription: shortDescription ?? '',
      description,
      price: Number(price),
      discountPrice:
        discountPrice !== undefined && discountPrice !== null && discountPrice !== ''
          ? Number(discountPrice)
          : null,
      stock: Number(stock),
      lowStockThreshold:
        lowStockThreshold !== undefined ? Number(lowStockThreshold) : 5,
      category: categoryDoc._id,
      images: [...preUploaded, ...newlyUploaded],
      specifications: Array.isArray(specifications) ? specifications : [],
      variations: {
        sizes: Array.isArray(variations?.sizes) ? variations.sizes : [],
        colors: Array.isArray(variations?.colors) ? variations.colors : [],
      },
      tags: Array.isArray(tags) ? tags : [],
      isFeatured: Boolean(isFeatured),
      isPublished: isPublished !== undefined ? Boolean(isPublished) : true,
      isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : true,
      createdBy: req.user._id,
    });

    await product.populate('category', 'name slug isActive');

    sendSuccess(res, {
      statusCode: 201,
      message: 'Product created successfully',
      data: { product },
    });
  } catch (error) {
    // Clean up newly uploaded Cloudinary images if product creation fails
    if (newlyUploaded.length > 0) {
      await deleteManyFromCloudinary(newlyUploaded.map((img) => img.publicId)).catch(
        () => {}
      );
    }
    throw error;
  }
});

/**
 * GET /api/v1/products/admin/all
 * Admin: list all products (including unpublished and out-of-stock) with filters.
 */
export const getAllProductsAdmin = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.category && mongoose.isValidObjectId(req.query.category)) {
    filter.category = req.query.category;
  }
  if (req.query.isPublished === 'true') filter.isPublished = true;
  if (req.query.isPublished === 'false') filter.isPublished = false;
  if (req.query.isAvailable === 'true') filter.isAvailable = true;
  if (req.query.isAvailable === 'false') filter.isAvailable = false;
  if (req.query.lowStock === 'true') {
    filter.$expr = { $lte: ['$stock', '$lowStockThreshold'] };
  }

  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [{ name: regex }, { sku: regex }, { tags: regex }];
  }

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug isActive')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  sendSuccess(res, {
    message: 'Admin products fetched successfully',
    data: { products },
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

/**
 * GET /api/v1/products/admin/:id
 * Admin: view single product by ID regardless of publish state.
 */
export const getProductByIdAdmin = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).populate(
    'category',
    'name slug isActive'
  );

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  sendSuccess(res, {
    message: 'Product fetched successfully',
    data: { product },
  });
});

/**
 * PATCH /api/v1/products/:id
 * Admin: update product details, add new images, and optionally remove specified images.
 */
export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  if (req.body.category !== undefined) {
    const categoryExists = await Category.exists({ _id: req.body.category });
    if (!categoryExists) {
      throw new ApiError(404, 'Assigned category does not exist');
    }
    product.category = req.body.category;
  }

  if (req.body.sku !== undefined) {
    const normalizedSku = String(req.body.sku).trim().toUpperCase();
    const duplicateSku = await Product.exists({
      sku: normalizedSku,
      _id: { $ne: product._id },
    });
    if (duplicateSku) {
      throw new ApiError(409, `A product with SKU "${normalizedSku}" already exists`);
    }
    product.sku = normalizedSku;
  }

  if (req.body.name !== undefined && req.body.name !== product.name) {
    product.name = req.body.name;
    product.slug = await generateUniqueSlug(Product, req.body.name, product._id);
  }

  if (req.body.shortDescription !== undefined) {
    product.shortDescription = req.body.shortDescription;
  }
  if (req.body.description !== undefined) {
    product.description = req.body.description;
  }
  if (req.body.price !== undefined) {
    product.price = Number(req.body.price);
  }
  if (req.body.discountPrice !== undefined) {
    product.discountPrice =
      req.body.discountPrice === null || req.body.discountPrice === ''
        ? null
        : Number(req.body.discountPrice);
  }
  if (
    product.discountPrice !== null &&
    product.discountPrice !== undefined &&
    product.discountPrice >= product.price
  ) {
    throw new ApiError(400, 'Discount price must be strictly less than regular price');
  }

  if (req.body.stock !== undefined) {
    product.stock = Number(req.body.stock);
  }
  if (req.body.lowStockThreshold !== undefined) {
    product.lowStockThreshold = Number(req.body.lowStockThreshold);
  }
  if (req.body.specifications !== undefined) {
    product.specifications = req.body.specifications;
  }
  if (req.body.variations !== undefined) {
    product.variations = {
      sizes: Array.isArray(req.body.variations.sizes)
        ? req.body.variations.sizes
        : product.variations.sizes,
      colors: Array.isArray(req.body.variations.colors)
        ? req.body.variations.colors
        : product.variations.colors,
    };
  }
  if (req.body.tags !== undefined) {
    product.tags = req.body.tags;
  }
  if (req.body.isFeatured !== undefined) {
    product.isFeatured = Boolean(req.body.isFeatured);
  }
  if (req.body.isPublished !== undefined) {
    product.isPublished = Boolean(req.body.isPublished);
  }
  if (req.body.isAvailable !== undefined) {
    product.isAvailable = Boolean(req.body.isAvailable);
  }

  // Handle image removals and additions cleanly
  const removeIds = Array.isArray(req.body.removeImageIds)
    ? req.body.removeImageIds.filter((id) => typeof id === 'string')
    : [];
  const removeSet = new Set(removeIds);
  const removedPublicIds = product.images
    .filter((img) => removeSet.has(img.publicId))
    .map((img) => img.publicId);

  let nextImages = product.images.filter((img) => !removeSet.has(img.publicId));

  if (Array.isArray(req.body.images)) {
    const existingIds = new Set(nextImages.map((img) => img.publicId));
    for (const img of normalizePreUploadedImages(req.body.images)) {
      if (!existingIds.has(img.publicId) && !removeSet.has(img.publicId)) {
        nextImages.push(img);
        existingIds.add(img.publicId);
      }
    }
  }

  const uploadedFiles = Array.isArray(req.files) ? req.files : [];
  if (nextImages.length + uploadedFiles.length > MAX_IMAGES_PER_PRODUCT) {
    throw new ApiError(
      400,
      `A product cannot have more than ${MAX_IMAGES_PER_PRODUCT} images`
    );
  }

  const newlyUploaded = [];
  try {
    for (const file of uploadedFiles) {
      const uploaded = await uploadBufferToCloudinary(file.buffer, {
        folder: 'ecommerce/products',
        prefix: `prod-${product.slug}`,
      });
      const imgObj = {
        publicId: uploaded.publicId,
        url: uploaded.url,
        alt: product.name,
      };
      newlyUploaded.push(imgObj);
      nextImages.push(imgObj);
    }

    product.images = nextImages;
    await product.save();
  } catch (error) {
    if (newlyUploaded.length > 0) {
      await deleteManyFromCloudinary(newlyUploaded.map((img) => img.publicId)).catch(
        () => {}
      );
    }
    throw error;
  }

  // Delete removed images from Cloudinary only after MongoDB save succeeds
  if (removedPublicIds.length > 0) {
    await deleteManyFromCloudinary(removedPublicIds).catch(() => {});
  }

  await product.populate('category', 'name slug isActive');

  sendSuccess(res, {
    message: 'Product updated successfully',
    data: { product },
  });
});

/**
 * DELETE /api/v1/products/:id/images
 * Admin: remove one or more images from a product and delete from Cloudinary.
 */
export const removeProductImages = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const targets = new Set([
    ...(Array.isArray(req.body.publicIds) ? req.body.publicIds : []),
    ...(typeof req.body.publicId === 'string' ? [req.body.publicId] : []),
  ]);

  if (targets.size === 0) {
    throw new ApiError(400, 'Provide publicId or publicIds to remove');
  }

  const matchedPublicIds = product.images
    .filter((img) => targets.has(img.publicId))
    .map((img) => img.publicId);

  if (matchedPublicIds.length === 0) {
    throw new ApiError(404, 'No matching images found on this product');
  }

  product.images = product.images.filter((img) => !targets.has(img.publicId));
  await product.save();

  await deleteManyFromCloudinary(matchedPublicIds).catch(() => {});

  sendSuccess(res, {
    message: 'Product images removed successfully',
    data: { product },
  });
});

/**
 * PATCH /api/v1/products/:id/publish
 * Admin: publish/unpublish or toggle availability of a product.
 */
export const updateProductPublishStatus = asyncHandler(async (req, res) => {
  const updates = {};
  if (req.body.isPublished !== undefined) {
    updates.isPublished = Boolean(req.body.isPublished);
  }
  if (req.body.isAvailable !== undefined) {
    updates.isAvailable = Boolean(req.body.isAvailable);
  }

  if (Object.keys(updates).length === 0) {
    throw new ApiError(400, 'Provide isPublished and/or isAvailable');
  }

  const product = await Product.findByIdAndUpdate(
    req.params.id,
    { $set: updates },
    { returnDocument: 'after', runValidators: true }
  ).populate('category', 'name slug isActive');

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  sendSuccess(res, {
    message: 'Product visibility updated successfully',
    data: { product },
  });
});

/**
 * DELETE /api/v1/products/:id
 * Admin: delete a product and purge all associated Cloudinary images.
 */
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const imageIds = product.images.map((img) => img.publicId);
  await product.deleteOne();

  if (imageIds.length > 0) {
    await deleteManyFromCloudinary(imageIds).catch(() => {});
  }

  sendSuccess(res, {
    message: 'Product deleted successfully',
    data: {},
  });
});

/**
 * GET /api/v1/products
 * Public: list published products with search, category filter, price range, sorting, and pagination.
 */
export const getPublishedProducts = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
  const skip = (page - 1) * limit;

  // Only show products belonging to active categories
  const activeCategories = await Category.find({ isActive: true }).select('_id').lean();
  const activeCategoryIds = activeCategories.map((c) => c._id);

  const filter = {
    isPublished: true,
    isAvailable: true,
    category: { $in: activeCategoryIds },
  };

  // Optional category filter (supports either ObjectId or category slug)
  if (typeof req.query.category === 'string' && req.query.category.trim()) {
    const catParam = req.query.category.trim();
    if (mongoose.isValidObjectId(catParam)) {
      const isAllowed = activeCategoryIds.some((id) => id.toString() === catParam);
      if (!isAllowed) {
        return sendSuccess(res, {
          message: 'Products fetched successfully',
          data: { products: [] },
          meta: { page, limit, total: 0, totalPages: 1 },
        });
      }
      filter.category = catParam;
    } else {
      const catDoc = await Category.findOne({
        slug: catParam.toLowerCase(),
        isActive: true,
      }).select('_id');
      if (!catDoc) {
        return sendSuccess(res, {
          message: 'Products fetched successfully',
          data: { products: [] },
          meta: { page, limit, total: 0, totalPages: 1 },
        });
      }
      filter.category = catDoc._id;
    }
  }

  // Optional search across name, shortDescription, description, tags, and SKU
  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [
      { name: regex },
      { shortDescription: regex },
      { description: regex },
      { tags: regex },
      { sku: regex },
    ];
  }

  // Optional price range filter
  const minPrice =
    req.query.minPrice !== undefined ? Number(req.query.minPrice) : null;
  const maxPrice =
    req.query.maxPrice !== undefined ? Number(req.query.maxPrice) : null;

  if (minPrice !== null || maxPrice !== null) {
    const priceConditions = [];
    const effectiveRange = {};
    if (minPrice !== null && !Number.isNaN(minPrice)) {
      effectiveRange.$gte = minPrice;
    }
    if (maxPrice !== null && !Number.isNaN(maxPrice)) {
      effectiveRange.$lte = maxPrice;
    }

    // Match products whose effective price (discountPrice if present, else price) falls in range
    priceConditions.push({
      discountPrice: { $ne: null, ...effectiveRange },
    });
    priceConditions.push({
      discountPrice: null,
      price: effectiveRange,
    });

    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: priceConditions }];
      delete filter.$or;
    } else {
      filter.$or = priceConditions;
    }
  }

  if (req.query.featured === true || req.query.featured === 'true') {
    filter.isFeatured = true;
  }

  if (req.query.inStock === true || req.query.inStock === 'true') {
    filter.stock = { $gt: 0 };
  }

  const sortMap = {
    newest: { createdAt: -1 },
    price_asc: { price: 1, createdAt: -1 },
    price_desc: { price: -1, createdAt: -1 },
    popularity: { soldCount: -1, createdAt: -1 },
  };
  const sortOrder = sortMap[req.query.sort] || sortMap.newest;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .sort(sortOrder)
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Products fetched successfully',
    data: { products },
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

/**
 * GET /api/v1/products/featured
 * Public: fetch featured published products.
 */
export const getFeaturedProducts = asyncHandler(async (req, res) => {
  const limit = Math.min(24, Math.max(1, Number(req.query.limit) || 8));

  const activeCategories = await Category.find({ isActive: true }).select('_id').lean();
  const activeCategoryIds = activeCategories.map((c) => c._id);

  const products = await Product.find({
    isPublished: true,
    isAvailable: true,
    isFeatured: true,
    category: { $in: activeCategoryIds },
  })
    .populate('category', 'name slug')
    .sort({ soldCount: -1, createdAt: -1 })
    .limit(limit);

  sendSuccess(res, {
    message: 'Featured products fetched successfully',
    data: { products },
  });
});

/**
 * GET /api/v1/products/:idOrSlug
 * Public: get details of a single published product by ObjectId or slug.
 */
export const getProductDetails = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const queryFilter = mongoose.isValidObjectId(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: idOrSlug.toLowerCase() };

  const product = await Product.findOne({
    ...queryFilter,
    isPublished: true,
  }).populate('category', 'name slug isActive');

  if (!product || !product.category || !product.category.isActive) {
    throw new ApiError(404, 'Product not found');
  }

  sendSuccess(res, {
    message: 'Product details fetched successfully',
    data: { product },
  });
});

/**
 * GET /api/v1/products/:idOrSlug/related
 * Public: get related published products from the same category.
 */
export const getRelatedProducts = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const limit = Math.min(12, Math.max(1, Number(req.query.limit) || 4));

  const queryFilter = mongoose.isValidObjectId(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: idOrSlug.toLowerCase() };

  const product = await Product.findOne({
    ...queryFilter,
    isPublished: true,
  }).select('_id category');

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const relatedProducts = await Product.find({
    _id: { $ne: product._id },
    category: product.category,
    isPublished: true,
    isAvailable: true,
  })
    .populate('category', 'name slug')
    .sort({ soldCount: -1, createdAt: -1 })
    .limit(limit);

  sendSuccess(res, {
    message: 'Related products fetched successfully',
    data: { products: relatedProducts },
  });
});
