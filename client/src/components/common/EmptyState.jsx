import { PackageOpen } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from './Button';

function EmptyState({
  icon: Icon = PackageOpen,
  title = 'Nothing found',
  description = 'Try adjusting your filters or explore our full collection.',
  actionLabel,
  actionTo,
  onAction,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-sand/50 bg-pure-white px-6 py-16 text-center shadow-sm">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-cream text-forest">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-lg font-semibold text-charcoal">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-charcoal/70">{description}</p>
      {actionLabel && actionTo && (
        <Link to={actionTo} className="mt-6">
          <Button variant="primary">{actionLabel}</Button>
        </Link>
      )}
      {actionLabel && !actionTo && onAction && (
        <div className="mt-6">
          <Button variant="outline" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}

export default EmptyState;
