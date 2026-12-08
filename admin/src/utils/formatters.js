import { format } from 'date-fns';

const CURRENCY = import.meta.env.VITE_CURRENCY || 'PKR';

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: CURRENCY,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatCurrency = (amount) => {
  const num = Number(amount);
  if (!Number.isFinite(num)) {
    return currencyFormatter.format(0);
  }
  return currencyFormatter.format(num);
};

export const formatDate = (value, pattern = 'MMM dd, yyyy') => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return format(date, pattern);
};

export const formatDateTime = (value) => formatDate(value, 'MMM dd, yyyy • hh:mm a');

export const formatMonthYear = (year, month) => {
  if (!year || !month) return '';
  const date = new Date(year, month - 1, 1);
  return format(date, 'MMM yy');
};
