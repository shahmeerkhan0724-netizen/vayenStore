import axios from 'axios';

const configuredApiUrl = "https://vayenstore.onrender.com/api/v1";

if (
  import.meta.env.PROD &&
  (!configuredApiUrl ||
    /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(configuredApiUrl))
) {
  throw new Error(
    'Invalid production API configuration: VITE_API_URL must point to the deployed backend API.'
  );
}

export const API_BASE_URL = (
  configuredApiUrl || 'https://vayenstore.onrender.com/api/v1'
).replace(/\/+$/, '');

export const ADMIN_UNAUTHORIZED_EVENT = 'vayen:admin:unauthorized';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 45000,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

api.interceptors.request.use((config) => {
  if (config.data instanceof FormData && config.headers) {
    // Let Axios/browser set multipart/form-data with the exact boundary
    delete config.headers['Content-Type'];
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';

    const isLoginOrProbe =
      requestUrl.includes('/admin/login') || requestUrl.includes('/admin/profile');

    if (status === 401 && !isLoginOrProbe && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(ADMIN_UNAUTHORIZED_EVENT));
    }

    return Promise.reject(error);
  }
);

export default api;
