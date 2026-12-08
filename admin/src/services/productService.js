import api from './api';

export const getAllProductsAdmin = async (params = {}) => {
  const { data } = await api.get('/products/admin/all', { params });
  return {
    products: data.data.products,
    meta: data.meta,
  };
};

export const getProductByIdAdmin = async (id) => {
  const { data } = await api.get(`/products/admin/${id}`);
  return data.data.product;
};

export const createProduct = async (formData, onUploadProgress) => {
  const { data } = await api.post('/products', formData, {
    onUploadProgress,
  });
  return data.data.product;
};

export const updateProduct = async (id, formData, onUploadProgress) => {
  const { data } = await api.patch(`/products/${id}`, formData, {
    onUploadProgress,
  });
  return data.data.product;
};

export const updateProductPublishStatus = async (id, payload) => {
  const { data } = await api.patch(`/products/${id}/publish`, payload);
  return data.data.product;
};

export const removeProductImages = async (id, publicIds) => {
  const { data } = await api.delete(`/products/${id}/images`, {
    data: { publicIds },
  });
  return data.data.product;
};

export const deleteProduct = async (id) => {
  const { data } = await api.delete(`/products/${id}`);
  return data;
};
