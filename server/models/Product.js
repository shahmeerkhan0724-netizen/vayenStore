import mongoose from 'mongoose';

const productImageSchema = new mongoose.Schema(
  {
    publicId: {
      type: String,
      required: [true, 'Image publicId is required'],
      trim: true,
    },
    url: {
      type: String,
      required: [true, 'Image url is required'],
      trim: true,
    },
    alt: {
      type: String,
      trim: true,
      maxlength: [160, 'Image alt text cannot exceed 160 characters'],
      default: '',
    },
  },
  { _id: false }
);

const specificationSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: [true, 'Specification key is required'],
      trim: true,
      maxlength: [80, 'Specification key cannot exceed 80 characters'],
    },
    value: {
      type: String,
      required: [true, 'Specification value is required'],
      trim: true,
      maxlength: [300, 'Specification value cannot exceed 300 characters'],
    },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      minlength: [2, 'Product name must be at least 2 characters'],
      maxlength: [160, 'Product name cannot exceed 160 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Product slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    sku: {
      type: String,
      required: [true, 'Product SKU is required'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: [64, 'SKU cannot exceed 64 characters'],
    },
    shortDescription: {
      type: String,
      trim: true,
      maxlength: [500, 'Short description cannot exceed 500 characters'],
      default: '',
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
      maxlength: [5000, 'Product description cannot exceed 5000 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: [0, 'Price cannot be negative'],
    },
    discountPrice: {
      type: Number,
      default: null,
      min: [0, 'Discount price cannot be negative'],
      validate: {
        validator(val) {
          if (val === null || val === undefined) {
            return true;
          }
          return val < this.price;
        },
        message: 'Discount price must be strictly less than the regular price',
      },
    },
    stock: {
      type: Number,
      required: [true, 'Stock quantity is required'],
      min: [0, 'Stock cannot be negative'],
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Stock must be a whole integer',
      },
    },
    lowStockThreshold: {
      type: Number,
      min: [0, 'Low stock threshold cannot be negative'],
      default: 5,
      validate: {
        validator: Number.isInteger,
        message: 'Low stock threshold must be a whole integer',
      },
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Product category is required'],
    },
    images: {
      type: [productImageSchema],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 8,
        message: 'A product can have at most 8 images',
      },
    },
    specifications: {
      type: [specificationSchema],
      default: [],
    },
    variations: {
      sizes: {
        type: [{ type: String, trim: true, maxlength: 40 }],
        default: [],
      },
      colors: {
        type: [{ type: String, trim: true, maxlength: 40 }],
        default: [],
      },
    },
    tags: {
      type: [{ type: String, trim: true, lowercase: true, maxlength: 40 }],
      default: [],
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    soldCount: {
      type: Number,
      default: 0,
      min: [0, 'Sold count cannot be negative'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

productSchema.virtual('effectivePrice').get(function effectivePrice() {
  if (
    this.discountPrice !== null &&
    this.discountPrice !== undefined &&
    this.discountPrice < this.price
  ) {
    return this.discountPrice;
  }
  return this.price;
});

productSchema.virtual('inStock').get(function inStock() {
  return this.stock > 0 && this.isAvailable;
});

productSchema.index({ isPublished: 1, isAvailable: 1, category: 1, price: 1 });
productSchema.index({ isPublished: 1, isFeatured: 1, createdAt: -1 });
productSchema.index({ isPublished: 1, soldCount: -1 });
productSchema.index({ isPublished: 1, createdAt: -1 });
productSchema.index({ stock: 1 });
productSchema.index({
  name: 'text',
  shortDescription: 'text',
  description: 'text',
  tags: 'text',
  sku: 'text',
});

const Product = mongoose.model('Product', productSchema);

export default Product;
