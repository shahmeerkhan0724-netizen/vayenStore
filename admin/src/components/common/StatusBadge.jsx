const BADGE_STYLES = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Confirmed: 'bg-sky-50 text-sky-800 border-sky-200',
  Processing: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Shipped: 'bg-purple-50 text-purple-800 border-purple-200',
  Delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Cancelled: 'bg-red-50 text-red-700 border-red-200',
  Paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Failed: 'bg-red-50 text-red-700 border-red-200',
  Refunded: 'bg-slate-100 text-slate-700 border-slate-200',
  Active: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Inactive: 'bg-slate-100 text-slate-600 border-slate-200',
  Published: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Draft: 'bg-amber-50 text-amber-800 border-amber-200',
  'In Stock': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'Low Stock': 'bg-amber-50 text-amber-800 border-amber-200',
  'Out of Stock': 'bg-red-50 text-red-700 border-red-200',
  superadmin: 'bg-forest text-pure-white border-forest',
  admin: 'bg-sage/25 text-forest border-sage/50',
  COD: 'bg-cream text-charcoal border-sand',
  ONLINE: 'bg-sky-50 text-sky-800 border-sky-200',
};

function StatusBadge({ status, label }) {
  const display = label || status || 'Unknown';
  const style =
    BADGE_STYLES[status] ||
    BADGE_STYLES[display] ||
    'bg-cream text-charcoal border-sand';

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${style}`}
    >
      {display}
    </span>
  );
}

export default StatusBadge;
