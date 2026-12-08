import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { createHashedToken } from '../utils/generateToken.js';

const addressSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      trim: true,
      maxlength: [40, 'Address label cannot exceed 40 characters'],
      default: 'Home',
    },
    fullName: {
      type: String,
      required: [true, 'Recipient full name is required'],
      trim: true,
      maxlength: [80, 'Full name cannot exceed 80 characters'],
    },
    phone: {
      type: String,
      required: [true, 'Recipient phone number is required'],
      trim: true,
      maxlength: [20, 'Phone number cannot exceed 20 characters'],
    },
    street: {
      type: String,
      required: [true, 'Street address is required'],
      trim: true,
      maxlength: [200, 'Street address cannot exceed 200 characters'],
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      maxlength: [80, 'City cannot exceed 80 characters'],
    },
    state: {
      type: String,
      trim: true,
      maxlength: [80, 'State cannot exceed 80 characters'],
      default: '',
    },
    postalCode: {
      type: String,
      required: [true, 'Postal code is required'],
      trim: true,
      maxlength: [20, 'Postal code cannot exceed 20 characters'],
    },
    country: {
      type: String,
      required: [true, 'Country is required'],
      trim: true,
      maxlength: [80, 'Country cannot exceed 80 characters'],
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  { _id: true }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [20, 'Phone number cannot exceed 20 characters'],
      default: '',
    },
    avatar: {
      publicId: { type: String, default: '' },
      url: { type: String, default: '' },
    },
    addresses: {
      type: [addressSchema],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 10,
        message: 'Maximum of 10 saved addresses allowed',
      },
    },
    role: {
      type: String,
      enum: {
        values: ['customer', 'admin', 'superadmin'],
        message: 'Invalid user role',
      },
      default: 'customer',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationToken: {
      type: String,
      select: false,
    },
    emailVerificationExpires: {
      type: Date,
      select: false,
    },
    passwordResetToken: {
      type: String,
      select: false,
    },
    passwordResetExpires: {
      type: Date,
      select: false,
    },
    passwordChangedAt: {
      type: Date,
    },
    lastLoginAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.password;
        delete ret.passwordResetToken;
        delete ret.passwordResetExpires;
        delete ret.emailVerificationToken;
        delete ret.emailVerificationExpires;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ createdAt: -1 });

userSchema.pre('save', async function hashPasswordBeforeSave() {
  if (!this.isModified('password')) {
    return;
  }

  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);

  if (!this.isNew) {
    this.passwordChangedAt = new Date(Date.now() - 1000);
  }
});

/**
 * Compare candidate plain-text password against stored bcrypt hash.
 *
 * @param {string} candidatePassword
 * @returns {Promise<boolean>}
 */
userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  if (!this.password) {
    return false;
  }
  return bcrypt.compare(candidatePassword, this.password);
};

/**
 * Determine whether the password was changed after a JWT was issued.
 *
 * @param {number} jwtIssuedAtSeconds
 * @returns {boolean}
 */
userSchema.methods.changedPasswordAfter = function changedPasswordAfter(jwtIssuedAtSeconds) {
  if (!this.passwordChangedAt) {
    return false;
  }
  const changedTimestamp = Math.floor(this.passwordChangedAt.getTime() / 1000);
  return jwtIssuedAtSeconds < changedTimestamp;
};

/**
 * Create a SHA-256 hashed email verification token and store expiry on the document.
 *
 * @returns {string} Raw verification token
 */
userSchema.methods.createEmailVerificationToken = function createEmailVerificationToken() {
  const { rawToken, hashedToken } = createHashedToken();
  const expireHours = Number(process.env.EMAIL_VERIFICATION_EXPIRE_HOURS) || 24;

  this.emailVerificationToken = hashedToken;
  this.emailVerificationExpires = new Date(Date.now() + expireHours * 60 * 60 * 1000);

  return rawToken;
};

/**
 * Create a SHA-256 hashed password reset token and store expiry on the document.
 *
 * @returns {string} Raw reset token
 */
userSchema.methods.createPasswordResetToken = function createPasswordResetToken() {
  const { rawToken, hashedToken } = createHashedToken();
  const expireMinutes = Number(process.env.PASSWORD_RESET_EXPIRE_MINUTES) || 15;

  this.passwordResetToken = hashedToken;
  this.passwordResetExpires = new Date(Date.now() + expireMinutes * 60 * 1000);

  return rawToken;
};

const User = mongoose.model('User', userSchema);

export default User;
