import multer from 'multer';
import ApiError from '../utils/ApiError.js';

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_PRODUCT_IMAGES = 8;

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

/**
 * Detect actual image type from file buffer magic bytes (never trust extension or Content-Type alone).
 * SVG is intentionally excluded to prevent stored XSS payloads.
 *
 * @param {Buffer} buffer
 * @returns {'image/jpeg'|'image/png'|'image/webp'|'image/gif'|null}
 */
export const detectImageMimeFromBuffer = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // GIF: GIF87a or GIF89a
  const header6 = buffer.subarray(0, 6).toString('ascii');
  if (header6 === 'GIF87a' || header6 === 'GIF89a') {
    return 'image/gif';
  }

  // WebP: RIFF....WEBP
  const riff = buffer.subarray(0, 4).toString('ascii');
  const webp = buffer.subarray(8, 12).toString('ascii');
  if (riff === 'RIFF' && webp === 'WEBP') {
    return 'image/webp';
  }

  return null;
};

const storage = multer.memoryStorage();

const imageFileFilter = (req, file, cb) => {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    return cb(
      new ApiError(
        400,
        'Unsupported image type. Allowed formats: JPEG, PNG, WebP, and GIF.'
      )
    );
  }
  return cb(null, true);
};

const multerImageUpload = multer({
  storage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: MAX_PRODUCT_IMAGES,
  },
});

/**
 * Middleware verifying actual binary signatures of all uploaded files in `req.file` / `req.files`.
 */
export const validateUploadedImages = (req, res, next) => {
  const files = [];

  if (req.file) {
    files.push(req.file);
  }

  if (Array.isArray(req.files)) {
    files.push(...req.files);
  } else if (req.files && typeof req.files === 'object') {
    Object.values(req.files).forEach((group) => {
      if (Array.isArray(group)) {
        files.push(...group);
      }
    });
  }

  for (const file of files) {
    const detectedMime = detectImageMimeFromBuffer(file.buffer);
    if (!detectedMime) {
      return next(
        new ApiError(
          400,
          `File "${file.originalname}" is not a valid JPEG, PNG, WebP, or GIF image`
        )
      );
    }
    file.detectedMimeType = detectedMime;
  }

  return next();
};

/**
 * Single image upload middleware chain (e.g., category image).
 *
 * @param {string} [fieldName='image']
 */
export const uploadSingleImage = (fieldName = 'image') => [
  multerImageUpload.single(fieldName),
  validateUploadedImages,
];

/**
 * Multiple image upload middleware chain (e.g., product images).
 *
 * @param {string} [fieldName='images']
 * @param {number} [maxCount=MAX_PRODUCT_IMAGES]
 */
export const uploadMultipleImages = (
  fieldName = 'images',
  maxCount = MAX_PRODUCT_IMAGES
) => [multerImageUpload.array(fieldName, maxCount), validateUploadedImages];
