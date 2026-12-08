import api from './api';

export const getAllOrdersAdmin = async (params = {}) => {
  const { data } = await api.get('/orders/admin/all', { params });
  return {
    orders: data.data.orders,
    meta: data.meta,
  };
};

export const getOrderByIdAdmin = async (id) => {
  const { data } = await api.get(`/orders/admin/${id}`);
  return data.data.order;
};

export const updateOrderStatusAdmin = async (id, payload) => {
  const { data } = await api.patch(`/orders/admin/${id}/status`, payload);
  return data.data.order;
};

export const updatePaymentStatusAdmin = async (id, payload) => {
  const { data } = await api.patch(`/orders/admin/${id}/payment`, payload);
  return data.data.order;
};
