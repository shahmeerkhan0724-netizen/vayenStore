import crypto from 'crypto';
import { v2 as cloudinary } from 'cloudinary';
import ApiError from '../utils/ApiError.js';

let configured = false;

/**
 * Check whether all required Cloudinary credentials are set in environment variables.
 *
 * @returns {boolean}
 */
export const isCloudinaryConfigured = () => {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
      process.env.CLOUDINARY_API_KEY?.trim() &&
      process.env.CLOUDINARY_API_SECRET?.trim()
  );
};

/**
 * Configure Cloudinary SDK from environment variables.
 * Logs a warning if credentials are absent so non-upload features can still start in dev.
 *
 * @returns {boolean}
 */
export const configureCloudinary = () => {
  if (!isCloudinaryConfigured()) {
    configured = false;
    console.warn(
      '[Cloudinary] Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET. Image uploads will be unavailable until configured.'
    );
    return false;
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
    api_key: process.env.CLOUDINARY_API_KEY.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET.trim(),
    secure: true,
  });

  configured = true;
  console.info('[Cloudinary] Configured successfully');
  return true;
};

/**
 * Ensure Cloudinary is configured before performing upload/destroy operations.
 */
export const assertCloudinaryConfigured = () => {
  if (!configured && !configureCloudinary()) {
    throw new ApiError(
      503,
      'Image upload service is not configured. Please set Cloudinary environment variables.'
    );
  }
};

/**
 * Ping Cloudinary API to verify credentials and connectivity.
 *
 * @returns {Promise<object>}
 */
export const verifyCloudinaryConnection = async () => {
  assertCloudinaryConfigured();
  return cloudinary.api.ping();
};

/**
 * Generate a unique, collision-resistant Cloudinary public ID.
 *
 * @param {string} [prefix='img']
 * @returns {string}
 */
export const createUniquePublicId = (prefix = 'img') => {
  const safePrefix = String(prefix)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 32) || 'img';
  return `${safePrefix}-${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
};

/**
 * Upload an in-memory image buffer to Cloudinary using upload_stream.
 *
 * @param {Buffer} buffer
 * @param {object} [options]
 * @param {string} [options.folder='ecommerce/uploads']
 * @param {string} [options.prefix='img']
 * @param {string} [options.publicId]
 * @returns {Promise<{ publicId: string, url: string, width: number, height: number, format: string, bytes: number }>}
 */
export const uploadBufferToCloudinary = (buffer, options = {}) => {
  assertCloudinaryConfigured();

  const folder = options.folder || 'ecommerce/uploads';
  const publicId = options.publicId || createUniquePublicId(options.prefix || 'img');

  return new Promise((resolve, reject) => {
    let settled = false;

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        resource_type: 'image',
        overwrite: false,
        unique_filename: false,
        // Disable Cloudinary SDK's internal Q promise so upload errors never emit an orphaned unhandledRejection
        disable_promises: true,
      },
      (error, result) => {
        if (settled) return;
        settled = true;

        if (error || !result) {
          const baseMessage = error?.message || 'Failed to upload image to Cloudinary';
          const detail =
            error?.http_code === 403
              ? `Cloudinary upload forbidden (403): ${baseMessage}. Ensure CLOUDINARY_API_KEY has create/upload permissions.`
              : error?.http_code
              ? `Cloudinary upload error (${error.http_code}): ${baseMessage}`
              : baseMessage;
          return reject(new ApiError(502, detail));
        }

        return resolve({
          publicId: result.public_id,
          url: result.secure_url,
          width: result.width,
          height: result.height,
          format: result.format,
          bytes: result.bytes,
        });
      }
    );

    uploadStream.on('error', (streamError) => {
      if (settled) return;
      settled = true;
      reject(new ApiError(502, streamError?.message || 'Cloudinary upload stream failed'));
    });

    uploadStream.end(buffer);
  });
};

/**
 * Delete a single image asset from Cloudinary by publicId.
 *
 * @param {string} publicId
 * @returns {Promise<object|null>}
 */
export const deleteFromCloudinary = async (publicId) => {
  if (!publicId || typeof publicId !== 'string') {
    return null;
  }

  assertCloudinaryConfigured();

  try {
    return await cloudinary.uploader.destroy(publicId, {
      resource_type: 'image',
      invalidate: true,
    });
  } catch (error) {
    const baseMessage = error?.message || 'Failed to delete image from Cloudinary';
    const detail =
      error?.http_code === 403
        ? `Cloudinary delete forbidden (403): ${baseMessage}. Ensure CLOUDINARY_API_KEY has delete permissions.`
        : error?.http_code
        ? `Cloudinary delete error (${error.http_code}): ${baseMessage}`
        : baseMessage;
    throw new ApiError(502, detail);
  }
};

/**
 * Best-effort cleanup of multiple Cloudinary images (e.g. rollback on DB failure or item deletion).
 *
 * @param {string[]} publicIds
 * @returns {Promise<PromiseSettledResult<object|null>[]>}
 */
export const deleteManyFromCloudinary = async (publicIds = []) => {
  const validIds = [...new Set(publicIds.filter((id) => typeof id === 'string' && id.trim()))];
  if (validIds.length === 0) {
    return [];
  }

  assertCloudinaryConfigured();

  return Promise.allSettled(validIds.map((id) => deleteFromCloudinary(id)));
};

export { cloudinary };
export default cloudinary;
