import api from './api';

export const getProducts = async (params = {}) => {
  const { data } = await api.get('/products', { params });
  return {
    products: data.data.products,
    meta: data.meta,
  };
};

export const getFeaturedProducts = async (limit = 8) => {
  const { data } = await api.get('/products/featured', { params: { limit } });
  return data.data.products;
};

export const getProductDetails = async (idOrSlug) => {
  const { data } = await api.get(`/products/${idOrSlug}`);
  return data.data.product;
};

export const getRelatedProducts = async (idOrSlug, limit = 4) => {
  const { data } = await api.get(`/products/${idOrSlug}/related`, {
    params: { limit },
  });
  return data.data.products;
};
