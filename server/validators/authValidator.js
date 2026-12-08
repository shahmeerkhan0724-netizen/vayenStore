import { body, param } from 'express-validator';

const passwordComplexityRule = (fieldName = 'password') =>
  body(fieldName)
    .isString()
    .withMessage(`${fieldName} must be a string`)
    .isLength({ min: 8, max: 128 })
    .withMessage(`${fieldName} must be between 8 and 128 characters`)
    .matches(/^(?=.*[A-Za-z])(?=.*\d).+$/)
    .withMessage(`${fieldName} must contain at least one letter and one number`);

export const registerValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be between 2 and 80 characters'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  passwordComplexityRule('password'),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 20 })
    .withMessage('Phone number cannot exceed 20 characters'),
  body('role')
    .not()
    .exists()
    .withMessage('Role cannot be specified during registration'),
];

export const loginValidator = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

export const updateProfileValidator = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be between 2 and 80 characters'),
  body('phone')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 20 })
    .withMessage('Phone number cannot exceed 20 characters'),
  body('addresses')
    .optional()
    .isArray({ max: 10 })
    .withMessage('Addresses must be an array of at most 10 items'),
  body('addresses.*.fullName')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Recipient fullName is required for each address'),
  body('addresses.*.phone')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Recipient phone is required for each address'),
  body('addresses.*.street')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Street is required for each address'),
  body('addresses.*.city')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('City is required for each address'),
  body('addresses.*.postalCode')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Postal code is required for each address'),
  body('addresses.*.country')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Country is required for each address'),
];

export const changePasswordValidator = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  passwordComplexityRule('newPassword'),
  body('confirmPassword')
    .notEmpty()
    .withMessage('Password confirmation is required')
    .custom((value, { req }) => value === req.body.newPassword)
    .withMessage('Confirm password does not match new password'),
];

export const forgotPasswordValidator = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
];

export const resetPasswordValidator = [
  param('token')
    .trim()
    .notEmpty()
    .withMessage('Reset token is required')
    .isLength({ min: 32, max: 128 })
    .withMessage('Invalid reset token format'),
  passwordComplexityRule('password'),
];

export const verifyEmailValidator = [
  param('token')
    .trim()
    .notEmpty()
    .withMessage('Verification token is required')
    .isLength({ min: 32, max: 128 })
    .withMessage('Invalid verification token format'),
];
