/**
 * Extract a clean, user-friendly message from an Axios/API error.
 *
 * @param {unknown} error
 * @param {string} [fallback='Something went wrong. Please try again.']
 * @returns {string}
 */
export const getApiErrorMessage = (
  error,
  fallback = 'Something went wrong. Please try again.'
) => {
  if (!error) return fallback;

  if (error.code === 'ECONNABORTED') {
    return 'Request timed out. Please check your connection and try again.';
  }

  if (!error.response) {
    return 'Unable to reach the server. Please check your internet connection.';
  }

  const data = error.response.data;
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors[0]?.message || data.message || fallback;
  }

  return data?.message || fallback;
};

/**
 * Extract field-level validation errors from backend `{ errors: [{ field, message }] }`.
 *
 * @param {unknown} error
 * @returns {Record<string, string>}
 */
export const getApiFieldErrors = (error) => {
  const list = error?.response?.data?.errors;
  if (!Array.isArray(list)) return {};

  return list.reduce((acc, item) => {
    if (item?.field && item?.message && !acc[item.field]) {
      acc[item.field] = item.message;
    }
    return acc;
  }, {});
};
