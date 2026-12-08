import { Loader2 } from 'lucide-react';

export function PageLoader({ message = 'Loading...' }) {
  return (
    <div
      className="flex min-h-[45vh] flex-col items-center justify-center gap-3 px-4 py-16 text-center"
      role="status"
      aria-live="polite"
    >
      <Loader2 className="h-8 w-8 animate-spin text-forest" aria-hidden="true" />
      <p className="text-sm font-medium text-charcoal/70">{message}</p>
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-sand/40 bg-pure-white p-3 animate-pulse">
      <div className="aspect-[4/5] w-full rounded-xl bg-cream" />
      <div className="mt-4 space-y-2.5 px-1 pb-2">
        <div className="h-3 w-1/3 rounded bg-sand/40" />
        <div className="h-4 w-4/5 rounded bg-sand/50" />
        <div className="h-4 w-1/4 rounded bg-sand/40" />
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </div>
  );
}

export default PageLoader;
