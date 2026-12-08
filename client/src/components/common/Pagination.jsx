import { ChevronLeft, ChevronRight } from 'lucide-react';

function Pagination({ page = 1, totalPages = 1, onPageChange }) {
  if (totalPages <= 1) return null;

  return (
    <div className="mt-10 flex items-center justify-center gap-3">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-sand bg-pure-white px-4 py-2 text-sm font-semibold text-forest hover:bg-cream disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
      >
        <ChevronLeft className="h-4 w-4" />
        Previous
      </button>
      <span className="text-sm font-medium text-charcoal/75">
        Page <span className="font-bold text-forest">{page}</span> of{' '}
        <span className="font-bold text-forest">{totalPages}</span>
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-sand bg-pure-white px-4 py-2 text-sm font-semibold text-forest hover:bg-cream disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
      >
        Next
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

export default Pagination;
