import ApiError from '../utils/ApiError.js';

/**
 * Handle unmatched routes with a standardized 404 ApiError.
 */
export const notFoundHandler = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

/**
 * Centralized Express error-handling middleware.
 * Normalizes Mongoose, MongoDB, JWT, Multer, JSON syntax, and custom ApiErrors.
 */
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = Array.isArray(err.errors) ? err.errors : [];

  // Malformed JSON body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Invalid JSON payload';
    errors = [];
  }

  // Mongoose invalid ObjectId / type cast error
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for ${err.path}`;
    errors = [{ field: err.path, message: `Invalid ${err.path}` }];
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors || {}).map((item) => ({
      field: item.path,
      message: item.message,
    }));
  }

  // MongoDB duplicate key error (e.g. unique email, slug, SKU)
  if (err.code === 11000) {
    statusCode = 409;
    const duplicateFields = Object.keys(err.keyValue || err.keyPattern || {});
    const fieldLabel = duplicateFields.length > 0 ? duplicateFields.join(', ') : 'resource';
    message = `Duplicate value for ${fieldLabel}`;
    errors = duplicateFields.map((field) => ({
      field,
      message: `${field} already exists`,
    }));
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token';
    errors = [];
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired';
    errors = [];
  }

  // Multer upload errors
  if (err.name === 'MulterError') {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Uploaded file exceeds the maximum allowed size';
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      message = 'Too many files uploaded';
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      message = `Unexpected file field: ${err.field || 'unknown'}`;
    } else {
      message = err.message || 'File upload error';
    }
    errors = [];
  }

  if (statusCode >= 500) {
    console.error(`[Error] ${req.method} ${req.originalUrl} ->`, err);
  }

  const isProduction = process.env.NODE_ENV === 'production';
  const responseBody = {
    success: false,
    message:
      statusCode >= 500 && !err.isOperational && isProduction
        ? 'Internal server error'
        : message,
    errors,
  };

  if (process.env.NODE_ENV === 'development' && err.stack) {
    responseBody.stack = err.stack;
  }

  res.status(statusCode).json(responseBody);
};
