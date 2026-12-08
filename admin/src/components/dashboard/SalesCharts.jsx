import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import EmptyState from '../common/EmptyState';
import { formatCurrency, formatMonthYear } from '../../utils/formatters';

const STATUS_COLORS = [
  '#D97706', // Pending
  '#0284C7', // Confirmed
  '#4F46E5', // Processing
  '#7C3AED', // Shipped
  '#173F35', // Delivered
  '#B91C1C', // Cancelled
];

export function MonthlyRevenueChart({ monthlySales = [] }) {
  const chartData = monthlySales.map((row) => ({
    label: formatMonthYear(row.year, row.month),
    revenue: row.revenue || 0,
    orders: row.orderCount || 0,
  }));

  if (chartData.length === 0) {
    return (
      <EmptyState
        title="No revenue history yet"
        description="Eligible paid or delivered orders will appear here."
      />
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="vayenRevenueGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#173F35" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#173F35" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#D6C6A5" strokeOpacity={0.45} />
          <XAxis dataKey="label" tick={{ fill: '#242B28', fontSize: 12 }} />
          <YAxis
            tick={{ fill: '#242B28', fontSize: 12 }}
            tickFormatter={(v) => `PKR ${v}`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#FFFFFF',
              borderColor: '#D6C6A5',
              borderRadius: '12px',
              fontSize: '12px',
            }}
            formatter={(val, name) =>
              name === 'revenue' ? [formatCurrency(val), 'Revenue'] : [val, 'Orders']
            }
          />
          <Area
            type="monotone"
            dataKey="revenue"
            stroke="#173F35"
            strokeWidth={2.5}
            fill="url(#vayenRevenueGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MonthlyOrdersChart({ monthlySales = [] }) {
  const chartData = monthlySales.map((row) => ({
    label: formatMonthYear(row.year, row.month),
    orders: row.orderCount || 0,
  }));

  if (chartData.length === 0) {
    return (
      <EmptyState
        title="No monthly order data"
        description="Order volume by month will render once orders are completed."
      />
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#D6C6A5" strokeOpacity={0.45} />
          <XAxis dataKey="label" tick={{ fill: '#242B28', fontSize: 12 }} />
          <YAxis allowDecimals={false} tick={{ fill: '#242B28', fontSize: 12 }} />
          <Tooltip
            contentStyle={{
              backgroundColor: '#FFFFFF',
              borderColor: '#D6C6A5',
              borderRadius: '12px',
              fontSize: '12px',
            }}
          />
          <Bar dataKey="orders" name="Orders" fill="#8FA995" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function OrderStatusPieChart({ summary = {} }) {
  const statusData = [
    { name: 'Pending', value: summary.pendingOrders || 0 },
    { name: 'Confirmed', value: summary.confirmedOrders || 0 },
    { name: 'Processing', value: summary.processingOrders || 0 },
    { name: 'Shipped', value: summary.shippedOrders || 0 },
    { name: 'Delivered', value: summary.deliveredOrders || 0 },
    { name: 'Cancelled', value: summary.cancelledOrders || 0 },
  ].filter((item) => item.value > 0);

  if (statusData.length === 0) {
    return (
      <EmptyState
        title="No order breakdown yet"
        description="Order statuses will appear once customers place orders."
      />
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={statusData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={90}
            paddingAngle={3}
          >
            {statusData.map((entry, idx) => (
              <Cell
                key={entry.name}
                fill={STATUS_COLORS[idx % STATUS_COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: '#FFFFFF',
              borderColor: '#D6C6A5',
              borderRadius: '12px',
              fontSize: '12px',
            }}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="mt-2 flex flex-wrap justify-center gap-3 text-xs">
        {statusData.map((entry, idx) => (
          <span key={entry.name} className="inline-flex items-center gap-1.5 text-charcoal/80">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: STATUS_COLORS[idx % STATUS_COLORS.length] }}
            />
            {entry.name} ({entry.value})
          </span>
        ))}
      </div>
    </div>
  );
}

export function BestSellersBarChart({ products = [] }) {
  const chartData = products.slice(0, 6).map((p) => ({
    name: p.name.length > 16 ? `${p.name.slice(0, 16)}…` : p.name,
    sold: p.soldCount || 0,
  }));

  if (chartData.length === 0) {
    return (
      <EmptyState
        title="No sales recorded yet"
        description="Top-selling products will display once orders are placed."
      />
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#D6C6A5" strokeOpacity={0.45} />
          <XAxis type="number" allowDecimals={false} tick={{ fill: '#242B28', fontSize: 12 }} />
          <YAxis
            dataKey="name"
            type="category"
            width={110}
            tick={{ fill: '#242B28', fontSize: 11 }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#FFFFFF',
              borderColor: '#D6C6A5',
              borderRadius: '12px',
              fontSize: '12px',
            }}
          />
          <Bar dataKey="sold" name="Units Sold" fill="#173F35" radius={[0, 8, 8, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
