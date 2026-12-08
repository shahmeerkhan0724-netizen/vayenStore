import { useCallback, useEffect, useState } from 'react';
import { Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import DataTable from '../components/common/DataTable';
import SearchInput from '../components/common/SearchInput';
import FilterDropdown from '../components/common/FilterDropdown';
import StatusBadge from '../components/common/StatusBadge';
import ErrorState from '../components/common/ErrorState';
import { getAllOrdersAdmin } from '../services/orderService';
import { getApiErrorMessage } from '../utils/errorHelpers';
import { formatCurrency, formatDate } from '../utils/formatters';

const ORDER_STATUS_OPTIONS = [
  { value: 'Pending', label: 'Pending' },
  { value: 'Confirmed', label: 'Confirmed' },
  { value: 'Processing', label: 'Processing' },
  { value: 'Shipped', label: 'Shipped' },
  { value: 'Delivered', label: 'Delivered' },
  { value: 'Cancelled', label: 'Cancelled' },
];

const PAYMENT_STATUS_OPTIONS = [
  { value: 'Pending', label: 'Pending' },
  { value: 'Paid', label: 'Paid' },
  { value: 'Failed', label: 'Failed' },
  { value: 'Refunded', label: 'Refunded' },
];

function Orders() {
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 15 };
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      if (paymentStatusFilter) params.paymentStatus = paymentStatusFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = `${endDate}T23:59:59.999Z`;

      const res = await getAllOrdersAdmin(params);
      setOrders(res.orders || []);
      setMeta(res.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load orders'));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, paymentStatusFilter, startDate, endDate]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) fetchOrders();
    });
    return () => {
      cancelled = true;
    };
  }, [fetchOrders]);

  const columns = [
    {
      key: 'orderNumber',
      label: 'Order ID',
      render: (row) => (
        <Link
          to={`/orders/${row._id}`}
          className="font-bold text-forest hover:underline"
        >
          {row.orderNumber}
        </Link>
      ),
    },
    {
      key: 'customer',
      label: 'Customer',
      render: (row) => (
        <div>
          <p className="font-semibold text-charcoal">
            {row.user?.name || row.shippingAddress?.fullName || 'Customer'}
          </p>
          <p className="text-xs text-charcoal/60">{row.user?.email || '—'}</p>
        </div>
      ),
    },
    {
      key: 'date',
      label: 'Order Date',
      render: (row) => (
        <span className="text-xs text-charcoal/75">
          {formatDate(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'total',
      label: 'Total',
      render: (row) => (
        <span className="font-semibold text-charcoal">
          {formatCurrency(row.totalAmount)}
        </span>
      ),
    },
    {
      key: 'payment',
      label: 'Payment',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge status={row.paymentMethod} />
          <StatusBadge status={row.paymentStatus} />
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Order Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <Link
          to={`/orders/${row._id}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-sand px-3 py-1.5 text-xs font-semibold text-forest hover:bg-cream"
        >
          <Eye className="h-3.5 w-3.5" />
          Manage
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Order Management"
        description="Review customer orders, inspect line items, and advance fulfillment states."
      />

      <div className="admin-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <SearchInput
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Order # or customer..."
        />
        <FilterDropdown
          value={statusFilter}
          onChange={(val) => {
            setStatusFilter(val);
            setPage(1);
          }}
          allLabel="All Order Statuses"
          options={ORDER_STATUS_OPTIONS}
        />
        <FilterDropdown
          value={paymentStatusFilter}
          onChange={(val) => {
            setPaymentStatusFilter(val);
            setPage(1);
          }}
          allLabel="All Payment Statuses"
          options={PAYMENT_STATUS_OPTIONS}
        />
        <input
          type="date"
          value={startDate}
          onChange={(e) => {
            setStartDate(e.target.value);
            setPage(1);
          }}
          aria-label="Filter from date"
          className="rounded-xl border border-sand/80 bg-pure-white px-3 py-2 text-sm text-charcoal focus:border-forest focus:outline-none"
        />
        <input
          type="date"
          value={endDate}
          onChange={(e) => {
            setEndDate(e.target.value);
            setPage(1);
          }}
          aria-label="Filter to date"
          className="rounded-xl border border-sand/80 bg-pure-white px-3 py-2 text-sm text-charcoal focus:border-forest focus:outline-none"
        />
      </div>

      {error ? (
        <ErrorState message={error} onRetry={fetchOrders} />
      ) : (
        <DataTable
          columns={columns}
          data={orders}
          loading={loading}
          emptyTitle="No matching orders"
          emptyDescription="Adjust your status, payment, or date filters."
          pagination={meta}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}

export default Orders;
