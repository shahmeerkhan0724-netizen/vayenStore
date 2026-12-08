function StatCard({ title, value, subtitle, icon: Icon, tone = 'default' }) {
  const iconTone =
    tone === 'accent'
      ? 'bg-forest text-pure-white'
      : tone === 'warning'
      ? 'bg-amber-100 text-amber-800'
      : 'bg-cream text-forest';

  return (
    <div className="admin-card p-5 transition hover:shadow-soft">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-charcoal/60">
            {title}
          </p>
          <p className="mt-2 truncate text-2xl font-bold text-charcoal">{value}</p>
          {subtitle && (
            <p className="mt-1 text-xs text-charcoal/65">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconTone}`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
      </div>
    </div>
  );
}

export default StatCard;
