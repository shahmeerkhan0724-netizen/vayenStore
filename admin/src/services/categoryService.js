import api from './api';

export const getAllCategoriesAdmin = async (params = {}) => {
  const { data } = await api.get('/categories/admin/all', { params });
  return {
    categories: data.data.categories,
    meta: data.meta,
  };
};

export const getCategoryByIdAdmin = async (id) => {
  const { data } = await api.get(`/categories/admin/${id}`);
  return data.data.category;
};

export const createCategory = async (payload) => {
  const { data } = await api.post('/categories', payload);
  return data.data.category;
};

export const updateCategory = async (id, payload) => {
  const { data } = await api.patch(`/categories/${id}`, payload);
  return data.data.category;
};

export const toggleCategoryStatus = async (id, isActive) => {
  const { data } = await api.patch(`/categories/${id}/status`, { isActive });
  return data.data.category;
};

export const deleteCategory = async (id) => {
  const { data } = await api.delete(`/categories/${id}`);
  return data;
};
