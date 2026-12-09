import axios from 'axios';

const configuredApiUrl = "https://vayenstore.onrender.com/api/v1"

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

/**
 * Custom event dispatched when an authenticated session expires or returns 401.
 */
export const AUTH_UNAUTHORIZED_EVENT = 'vayen:auth:unauthorized';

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
    delete config.headers['Content-Type'];
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';

    const isAuthProbeOrLogin =
      requestUrl.includes('/auth/me') ||
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthProbeOrLogin && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));
    }

    return Promise.reject(error);
  }
);

export default api;
