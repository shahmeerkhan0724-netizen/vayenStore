import { Loader2 } from 'lucide-react';

function LoadingSpinner({ message = 'Loading data...', fullScreen = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 text-center ${
        fullScreen ? 'min-h-screen bg-cream' : 'min-h-[260px] py-12'
      }`}
      role="status"
      aria-live="polite"
    >
      <Loader2 className="h-7 w-7 animate-spin text-forest" aria-hidden="true" />
      <p className="text-sm font-medium text-charcoal/70">{message}</p>
    </div>
  );
}

export default LoadingSpinner;
