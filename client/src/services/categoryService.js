import api from './api';

export const getActiveCategories = async () => {
  const { data } = await api.get('/categories');
  return data.data.categories;
};

export const getCategoryBySlug = async (slug) => {
  const { data } = await api.get(`/categories/${slug}`);
  return data.data.category;
};

export const getCategoryProducts = async (slug, params = {}) => {
  const { data } = await api.get(`/categories/${slug}/products`, { params });
  return {
    category: data.data.category,
    products: data.data.products,
    meta: data.meta,
  };
};
