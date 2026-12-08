import api from './api';

export const createOrder = async (payload, idempotencyKey) => {
  const headers = idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {};
  const { data } = await api.post('/orders', payload, { headers });
  return data.data.order;
};

export const getMyOrders = async (params = {}) => {
  const { data } = await api.get('/orders/my-orders', { params });
  return {
    orders: data.data.orders,
    meta: data.meta,
  };
};

export const getMyOrderById = async (id) => {
  const { data } = await api.get(`/orders/${id}`);
  return data.data.order;
};

export const cancelMyOrder = async (id, reason) => {
  const { data } = await api.patch(`/orders/${id}/cancel`, { reason });
  return data.data.order;
};
