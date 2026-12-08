const CURRENCY = import.meta.env.VITE_CURRENCY || 'PKR';

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: CURRENCY,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Format numeric price into localized currency string.
 *
 * @param {number} amount
 * @returns {string}
 */
export const formatCurrency = (amount) => {
  const num = Number(amount);
  if (!Number.isFinite(num)) {
    return currencyFormatter.format(0);
  }
  return currencyFormatter.format(num);
};

/**
 * Format ISO date string into readable date.
 *
 * @param {string|Date} value
 * @returns {string}
 */
export const formatDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
};

/**
 * Format ISO date string with time.
 *
 * @param {string|Date} value
 * @returns {string}
 */
export const formatDateTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
};

/**
 * Compute discount percentage when discountPrice < price.
 *
 * @param {number} price
 * @param {number|null|undefined} discountPrice
 * @returns {number|null}
 */
export const getDiscountPercentage = (price, discountPrice) => {
  if (
    discountPrice === null ||
    discountPrice === undefined ||
    Number(discountPrice) >= Number(price) ||
    Number(price) <= 0
  ) {
    return null;
  }
  return Math.round(((price - discountPrice) / price) * 100);
};

/**
 * Extract the effective unit price of a product.
 *
 * @param {object} product
 * @returns {number}
 */
export const getEffectivePrice = (product) => {
  if (!product) return 0;
  if (
    product.discountPrice !== null &&
    product.discountPrice !== undefined &&
    Number(product.discountPrice) < Number(product.price)
  ) {
    return Number(product.discountPrice);
  }
  return Number(product.price) || 0;
};
