export const getApiErrorMessage = (
  error,
  fallback = 'An unexpected error occurred. Please try again.'
) => {
  if (!error) return fallback;
  if (error.code === 'ECONNABORTED') {
    return 'Request timed out. Please check the server connection.';
  }
  if (!error.response) {
    return 'Network error: unable to reach the backend API.';
  }

  const data = error.response.data;
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors[0]?.message || data.message || fallback;
  }

  return data?.message || fallback;
};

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
