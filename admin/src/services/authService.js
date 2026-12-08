import api from './api';

export const loginAdmin = async (credentials) => {
  const { data } = await api.post('/admin/login', credentials);
  return data.data.admin;
};

export const logoutAdmin = async () => {
  const { data } = await api.post('/admin/logout');
  return data;
};

export const getAdminProfile = async () => {
  const { data } = await api.get('/admin/profile');
  return data.data.admin;
};

export const listAdmins = async () => {
  const { data } = await api.get('/admin/admins');
  return data.data.admins;
};

export const createAdmin = async (payload) => {
  const { data } = await api.post('/admin/admins', payload);
  return data.data.admin;
};

export const updateAdminStatus = async (id, isActive) => {
  const { data } = await api.patch(`/admin/admins/${id}/status`, { isActive });
  return data.data.admin;
};
