import api from './api';

export const registerCustomer = async (payload) => {
  const { data } = await api.post('/auth/register', payload);
  return data.data;
};

export const loginCustomer = async (payload) => {
  const { data } = await api.post('/auth/login', payload);
  return data.data.user;
};

export const logoutCustomer = async () => {
  const { data } = await api.post('/auth/logout');
  return data;
};

export const getCurrentCustomer = async () => {
  const { data } = await api.get('/auth/me');
  return data.data.user;
};

export const forgotPassword = async (email) => {
  const { data } = await api.post('/auth/forgot-password', { email });
  return data;
};

export const resetPassword = async (token, password) => {
  const { data } = await api.post(`/auth/reset-password/${token}`, { password });
  return data;
};

export const verifyEmail = async (token) => {
  const { data } = await api.post(`/auth/verify-email/${token}`);
  return data.data.user;
};

export const resendVerification = async () => {
  const { data } = await api.post('/auth/resend-verification');
  return data;
};

export const getProfile = async () => {
  const { data } = await api.get('/users/profile');
  return data.data.user;
};

export const updateProfile = async (payload) => {
  const { data } = await api.patch('/users/profile', payload);
  return data.data.user;
};

export const changePassword = async (payload) => {
  const { data } = await api.patch('/users/change-password', payload);
  return data;
};
