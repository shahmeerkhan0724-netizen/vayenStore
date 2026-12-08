import api from './api';

export const getCustomersAdmin = async (params = {}) => {
  const { data } = await api.get('/admin/customers', { params });
  return {
    customers: data.data.customers,
    meta: data.meta,
  };
};

export const updateCustomerStatus = async (id, isActive) => {
  const { data } = await api.patch(`/admin/customers/${id}/status`, { isActive });
  return data.data.customer;
};
