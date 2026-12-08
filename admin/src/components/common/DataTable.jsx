import LoadingSpinner from './LoadingSpinner';
import EmptyState from './EmptyState';
import Pagination from './Pagination';

function DataTable({
  columns = [],
  data = [],
  rowKey = (row) => row._id || row.id,
  loading = false,
  emptyTitle = 'No data available',
  emptyDescription = 'There are no matching items to display.',
  pagination,
  onPageChange,
}) {
  if (loading) {
    return (
      <div className="admin-card">
        <LoadingSpinner />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="admin-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-sand/50 bg-cream-light text-xs font-semibold uppercase tracking-wider text-charcoal/70">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-3.5 whitespace-nowrap ${col.headerClassName || ''}`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-sand/35">
            {data.map((row, rowIndex) => (
              <tr
                key={rowKey(row, rowIndex)}
                className="transition hover:bg-cream-light/65"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-4 py-3.5 align-middle ${col.cellClassName || ''}`}
                  >
                    {col.render ? col.render(row, rowIndex) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pagination && onPageChange && (
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          onPageChange={onPageChange}
        />
      )}
    </div>
  );
}

export default DataTable;
