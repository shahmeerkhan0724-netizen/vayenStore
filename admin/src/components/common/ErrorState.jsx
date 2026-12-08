import { AlertTriangle } from 'lucide-react';
import Button from './Button';

function ErrorState({
  title = 'Failed to load data',
  message = 'Something went wrong while communicating with the server.',
  onRetry,
}) {
  return (
    <div
      className="admin-card flex flex-col items-center justify-center border-red-200 px-6 py-12 text-center"
      role="alert"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-700">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-charcoal">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-charcoal/70">{message}</p>
      {onRetry && (
        <div className="mt-5">
          <Button variant="outline" size="sm" onClick={onRetry}>
            Retry
          </Button>
        </div>
      )}
    </div>
  );
}

export default ErrorState;
