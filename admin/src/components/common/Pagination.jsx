import { ChevronLeft, ChevronRight } from 'lucide-react';

function Pagination({ page = 1, totalPages = 1, total = 0, onPageChange }) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-sand/40 px-4 py-3 sm:flex-row">
      <p className="text-xs text-charcoal/65">
        Page <span className="font-semibold text-charcoal">{page}</span> of{' '}
        <span className="font-semibold text-charcoal">{totalPages}</span>
        {total > 0 && ` (${total} total)`}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-sand/70 bg-pure-white px-3 py-1.5 text-xs font-semibold text-charcoal hover:bg-cream disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Prev
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-sand/70 bg-pure-white px-3 py-1.5 text-xs font-semibold text-charcoal hover:bg-cream disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export default Pagination;
