import { AlertCircle } from 'lucide-react';
import Button from './Button';

function ErrorState({
  title = 'Unable to load content',
  message = 'An unexpected error occurred while fetching data.',
  onRetry,
}) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-pure-white px-6 py-14 text-center"
      role="alert"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-700">
        <AlertCircle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-charcoal">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-charcoal/70">{message}</p>
      {onRetry && (
        <div className="mt-5">
          <Button variant="outline" size="sm" onClick={onRetry}>
            Try Again
          </Button>
        </div>
      )}
    </div>
  );
}

export default ErrorState;
