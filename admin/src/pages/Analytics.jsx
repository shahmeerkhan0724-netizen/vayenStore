import { useCallback, useEffect, useState } from 'react';
import { DollarSign, Package, RefreshCw, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import StatCard from '../components/common/StatCard';
import Button from '../components/common/Button';
import FilterDropdown from '../components/common/FilterDropdown';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorState from '../components/common/ErrorState';
import StatusBadge from '../components/common/StatusBadge';
import {
  BestSellersBarChart,
  MonthlyOrdersChart,
  MonthlyRevenueChart,
  OrderStatusPieChart,
} from '../components/dashboard/SalesCharts';
import {
  getBestSellers,
  getDashboardOverview,
  getLowStockProducts,
  getMonthlySales,
} from '../services/dashboardService';
import { getApiErrorMessage } from '../utils/errorHelpers';
import { formatCurrency } from '../utils/formatters';

function Analytics() {
  const [months, setMonths] = useState('12');
  const [overview, setOverview] = useState(null);
  const [monthlySales, setMonthlySales] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ov, sales, best, low] = await Promise.all([
        getDashboardOverview(),
        getMonthlySales(Number(months)),
        getBestSellers(10),
        getLowStockProducts(),
      ]);
      setOverview(ov);
      setMonthlySales(sales || []);
      setBestSellers(best || []);
      setLowStock(low || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load store analytics'));
    } finally {
      setLoading(false);
    }
  }, [months]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) fetchAnalytics();
    });
    return () => {
      cancelled = true;
    };
  }, [fetchAnalytics]);

  if (loading) return <LoadingSpinner message="Loading store analytics..." />;
  if (error) return <ErrorState message={error} onRetry={fetchAnalytics} />;

  const summary = overview?.summary || {};

  return (
    <div className="space-y-6">
      <PageHeader
        title="Store Analytics"
        description="Revenue, order volume, and product performance backed by live order aggregations."
        actions={
          <div className="flex items-center gap-2.5">
            <FilterDropdown
              value={months}
              onChange={(val) => setMonths(val || '12')}
              allLabel="Last 12 Months"
              options={[
                { value: '3', label: 'Last 3 Months' },
                { value: '6', label: 'Last 6 Months' },
                { value: '12', label: 'Last 12 Months' },
                { value: '24', label: 'Last 24 Months' },
              ]}
            />
            <Button variant="outline" size="sm" onClick={fetchAnalytics}>
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
          subtitle={`${summary.deliveredOrders ?? 0} delivered • ${summary.pendingOrders ?? 0} pending`}
          icon={ShoppingBag}
        />
        <StatCard
          title="Low-Stock Items"
          value={lowStock.length}
          subtitle="Products at or below threshold"
          icon={Package}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="admin-card p-5">
          <h2 className="mb-1 text-base font-bold text-forest">
            Monthly Revenue ({months}M)
          </h2>
          <p className="mb-4 text-xs text-charcoal/65">
            Aggregated revenue from eligible orders
          </p>
          <MonthlyRevenueChart monthlySales={monthlySales} />
        </div>

        <div className="admin-card p-5">
          <h2 className="mb-1 text-base font-bold text-forest">
            Monthly Order Volume ({months}M)
          </h2>
          <p className="mb-4 text-xs text-charcoal/65">
            Eligible orders placed per month
          </p>
          <MonthlyOrdersChart monthlySales={monthlySales} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="admin-card p-5">
          <h2 className="mb-1 text-base font-bold text-forest">
            Order Status Breakdown
          </h2>
          <p className="mb-4 text-xs text-charcoal/65">All-time order states</p>
          <OrderStatusPieChart summary={summary} />
        </div>

        <div className="admin-card p-5">
          <h2 className="mb-1 text-base font-bold text-forest">
            Top Best-Selling Products
          </h2>
          <p className="mb-4 text-xs text-charcoal/65">Units sold per product</p>
          <BestSellersBarChart products={bestSellers} />
        </div>
      </div>

      <div className="admin-card overflow-hidden">
        <div className="border-b border-sand/40 px-5 py-4">
          <h2 className="text-base font-bold text-forest">Low-Stock Watchlist</h2>
        </div>
        {lowStock.length === 0 ? (
          <p className="p-6 text-sm text-charcoal/65">
            No products currently require restocking.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-sand/40 bg-cream-light text-xs font-semibold uppercase text-charcoal/65">
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/35">
                {lowStock.map((item) => (
                  <tr key={item._id}>
                    <td className="px-4 py-3 font-semibold text-charcoal">
                      {item.name}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-charcoal/70">
                      {item.sku}
                    </td>
                    <td className="px-4 py-3 font-semibold">{item.stock}</td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        status={item.stock === 0 ? 'Out of Stock' : 'Low Stock'}
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/products/edit/${item._id}`}
                        className="rounded-lg border border-sand px-3 py-1 text-xs font-semibold text-forest hover:bg-cream"
                      >
                        Manage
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

export default Analytics;
