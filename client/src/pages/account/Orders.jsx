import { useCallback, useEffect, useState } from 'react';
import { Package } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageMeta from '../../components/common/PageMeta';
import { PageLoader } from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import Pagination from '../../components/common/Pagination';
import { getMyOrders } from '../../services/orderService';
import { getApiErrorMessage } from '../../utils/errorHelpers';
import { formatCurrency, formatDate } from '../../utils/formatters';

const STATUS_BADGE = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Confirmed: 'bg-sky-50 text-sky-800 border-sky-200',
  Processing: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Shipped: 'bg-purple-50 text-purple-800 border-purple-200',
  Delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Cancelled: 'bg-red-50 text-red-700 border-red-200',
};

function Orders() {
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
      if (statusFilter) params.status = statusFilter;
      const res = await getMyOrders(params);
      setOrders(res.orders || []);
      setMeta(res.meta || { page: 1, totalPages: 1 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load order history'));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) fetchOrders();
    });
    return () => {
      cancelled = true;
    };
  }, [fetchOrders]);

  return (
    <>
      <PageMeta title="Order History" />
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-forest">Order History</h2>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter orders by status"
            className="rounded-xl border border-sand bg-pure-white px-3.5 py-2 text-sm focus:border-forest focus:outline-none"
          >
            <option value="">All Order Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Processing">Processing</option>
            <option value="Shipped">Shipped</option>
            <option value="Delivered">Delivered</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        {loading ? (
          <PageLoader message="Loading your orders..." />
        ) : error ? (
          <ErrorState message={error} onRetry={fetchOrders} />
        ) : orders.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No orders yet"
            description="Orders placed in VAYEN STORE will appear here for tracking."
            actionLabel="Start Shopping"
            actionTo="/shop"
          />
        ) : (
          <>
            <div className="space-y-4">
              {orders.map((order) => (
                <div
                  key={order._id}
                  className="luxury-card flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-base font-bold text-forest">
                        {order.orderNumber}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          STATUS_BADGE[order.status] || 'bg-cream text-charcoal'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>
                    <p className="text-xs text-charcoal/65">
                      Placed {formatDate(order.createdAt)} • {order.items?.length || 0}{' '}
                      item(s) • {order.paymentMethod} ({order.paymentStatus})
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <span className="text-base font-bold text-charcoal">
                      {formatCurrency(order.totalAmount)}
                    </span>
                    <Link
                      to={`/account/orders/${order._id}`}
                      className="rounded-xl border border-sand px-4 py-2 text-xs font-semibold text-forest hover:bg-cream"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            <Pagination
              page={meta.page}
              totalPages={meta.totalPages}
              onPageChange={setPage}
            />
          </>
        )}
      </div>
    </>
  );
}

export default Orders;
