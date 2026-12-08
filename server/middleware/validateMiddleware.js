import { validationResult } from 'express-validator';
import ApiError from '../utils/ApiError.js';

/**
 * Inspect express-validator results and abort with a 400 ApiError if validation fails.
 */
export const validateRequest = (req, res, next) => {
  const result = validationResult(req);

  if (!result.isEmpty()) {
    const formattedErrors = result.array({ onlyFirstError: true }).map((err) => ({
      field: err.type === 'field' ? err.path : err.type,
      message: err.msg,
    }));

    return next(new ApiError(400, 'Validation failed', formattedErrors));
  }

  return next();
};

export default validateRequest;
