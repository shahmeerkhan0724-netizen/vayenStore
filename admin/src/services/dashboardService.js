import api from './api';

export const getDashboardOverview = async () => {
  const { data } = await api.get('/admin/dashboard');
  return data.data;
};

export const getMonthlySales = async (months = 12) => {
  const { data } = await api.get('/admin/dashboard/sales-monthly', {
    params: { months },
  });
  return data.data.monthlySales;
};

export const getLowStockProducts = async (threshold) => {
  const params = threshold !== undefined ? { threshold } : {};
  const { data } = await api.get('/admin/dashboard/low-stock', { params });
  return data.data.products;
};

export const getBestSellers = async (limit = 10) => {
  const { data } = await api.get('/admin/dashboard/best-sellers', {
    params: { limit },
  });
  return data.data.products;
};
