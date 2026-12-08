import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  DollarSign,
  FolderTree,
  Package,
  RefreshCw,
  ShoppingBag,
  Truck,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import StatCard from '../components/common/StatCard';
import Button from '../components/common/Button';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorState from '../components/common/ErrorState';
import EmptyState from '../components/common/EmptyState';
import StatusBadge from '../components/common/StatusBadge';
import {
  BestSellersBarChart,
  MonthlyRevenueChart,
  OrderStatusPieChart,
} from '../components/dashboard/SalesCharts';
import { getDashboardOverview } from '../services/dashboardService';
import { getApiErrorMessage } from '../utils/errorHelpers';
import { formatCurrency, formatDate } from '../utils/formatters';

function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const overview = await getDashboardOverview();
      setData(overview);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard overview'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) fetchDashboard();
    });
    return () => {
      cancelled = true;
    };
  }, [fetchDashboard]);

  if (loading) {
    return <LoadingSpinner message="Loading store overview..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={fetchDashboard} />;
  }

  const summary = data?.summary || {};
  const recentOrders = data?.recentOrders || [];
  const lowStockProducts = data?.lowStockProducts || [];
  const bestSellingProducts = data?.bestSellingProducts || [];
  const monthlySales = data?.monthlySales || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Business Overview"
        description="Real-time metrics, sales performance, and inventory alerts for VAYEN STORE."
        actions={
          <Button variant="outline" size="sm" onClick={fetchDashboard}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        }
      />

      {/* Primary KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Revenue"
          value={formatCurrency(summary.totalRevenue || 0)}
          subtitle="Eligible paid & delivered orders"
          icon={DollarSign}
          tone="accent"
        />
        <StatCard
          title="Total Orders"
          value={summary.totalOrders ?? 0}
          subtitle={`${summary.cancelledOrders ?? 0} cancelled`}
          icon={ShoppingBag}
        />
        <StatCard
          title="Total Products"
          value={summary.totalProducts ?? 0}
          subtitle={`${lowStockProducts.length} low-stock alert(s)`}
          icon={Package}
        />
        <StatCard
          title="Total Customers"
          value={summary.totalCustomers ?? 0}
          subtitle={`${summary.totalCategories ?? 0} categories`}
          icon={Users}
        />
      </div>

      {/* Secondary order-pipeline KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Categories"
          value={summary.totalCategories ?? 0}
          icon={FolderTree}
        />
        <StatCard
          title="Pending Orders"
          value={summary.pendingOrders ?? 0}
          icon={Clock}
          tone="warning"
        />
        <StatCard
          title="Processing Orders"
          value={summary.processingOrders ?? 0}
          icon={Truck}
        />
        <StatCard
          title="Delivered Orders"
          value={summary.deliveredOrders ?? 0}
          icon={CheckCircle2}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="admin-card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-forest">Monthly Revenue</h2>
              <p className="text-xs text-charcoal/65">
                Last 12 months from eligible paid/delivered orders
              </p>
            </div>
            <Link
              to="/analytics"
              className="text-xs font-semibold text-forest hover:underline"
            >
              Full Analytics →
            </Link>
          </div>
          <MonthlyRevenueChart monthlySales={monthlySales} />
        </div>

        <div className="admin-card p-5">
          <div className="mb-4">
            <h2 className="text-base font-bold text-forest">
              Order Status Distribution
            </h2>
            <p className="text-xs text-charcoal/65">Current pipeline breakdown</p>
          </div>
          <OrderStatusPieChart summary={summary} />
        </div>
      </div>

      {/* Best sellers chart + Low stock alerts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="admin-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-forest">
                Best-Selling Products
              </h2>
              <p className="text-xs text-charcoal/65">Ranked by units sold</p>
            </div>
          </div>
          <BestSellersBarChart products={bestSellingProducts} />
        </div>

        <div className="admin-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-forest">
                Low-Stock Products
              </h2>
              <p className="text-xs text-charcoal/65">
                Items at or below their restock threshold
              </p>
            </div>
            <Link
              to="/inventory"
              className="text-xs font-semibold text-forest hover:underline"
            >
              View Inventory →
            </Link>
          </div>

          {lowStockProducts.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="All inventory healthy"
              description="No products are currently below their low-stock threshold."
            />
          ) : (
            <div className="divide-y divide-sand/35">
              {lowStockProducts.slice(0, 6).map((item) => (
                <div
                  key={item._id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                      <AlertTriangle className="h-4.5 w-4.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-charcoal">
                        {item.name}
                      </p>
                      <p className="text-xs text-charcoal/60">
                        SKU: {item.sku} • Stock: {item.stock} (min {item.lowStockThreshold})
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <StatusBadge
                      status={item.stock === 0 ? 'Out of Stock' : 'Low Stock'}
                    />
                    <Link
                      to={`/products/edit/${item._id}`}
                      className="rounded-lg border border-sand px-2.5 py-1 text-xs font-semibold text-forest hover:bg-cream"
                    >
                      Manage
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders table */}
      <div className="admin-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-sand/40 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-forest">Recent Orders</h2>
            <p className="text-xs text-charcoal/65">Latest 10 customer orders</p>
          </div>
          <Link
            to="/orders"
            className="text-xs font-semibold text-forest hover:underline"
          >
            All Orders →
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No recent orders"
              description="Customer orders will appear here as soon as checkout completes."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-sand/40 bg-cream-light text-xs font-semibold uppercase tracking-wider text-charcoal/65">
                  <th className="px-4 py-3">Order ID</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Order Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/35">
                {recentOrders.map((order) => (
                  <tr key={order._id} className="hover:bg-cream-light/60">
                    <td className="px-4 py-3 font-semibold text-forest">
                      {order.orderNumber}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-charcoal">
                        {order.user?.name || 'Customer'}
                      </p>
                      <p className="text-xs text-charcoal/60">{order.user?.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-charcoal/75">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-charcoal">
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <StatusBadge status={order.paymentMethod} />
                        <StatusBadge status={order.paymentStatus} />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/orders/${order._id}`}
                        className="inline-flex rounded-lg border border-sand px-3 py-1.5 text-xs font-semibold text-forest hover:bg-cream"
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
