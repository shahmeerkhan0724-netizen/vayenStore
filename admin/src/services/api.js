import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL?.trim() || 'http://localhost:5000/api/v1';

export const ADMIN_UNAUTHORIZED_EVENT = 'vayen:admin:unauthorized';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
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
