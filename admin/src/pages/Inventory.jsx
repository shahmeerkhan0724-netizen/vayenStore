import { useCallback, useEffect, useState } from 'react';
import { Edit, Package } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import DataTable from '../components/common/DataTable';
import SearchInput from '../components/common/SearchInput';
import FilterDropdown from '../components/common/FilterDropdown';
import StatusBadge from '../components/common/StatusBadge';
import ErrorState from '../components/common/ErrorState';
import { getAllProductsAdmin } from '../services/productService';
import { getApiErrorMessage } from '../utils/errorHelpers';

function Inventory() {
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('');
  const [page, setPage] = useState(1);

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 20 };
      if (search.trim()) params.search = search.trim();
      if (stockFilter === 'low' || stockFilter === 'out') {
        params.lowStock = 'true';
      }

      const res = await getAllProductsAdmin(params);
      setProducts(res.products || []);
      setMeta(res.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load inventory'));
    } finally {
      setLoading(false);
    }
  }, [page, search, stockFilter]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) fetchInventory();
    });
    return () => {
      cancelled = true;
    };
  }, [fetchInventory]);

  const filteredRows = products.filter((item) => {
    const threshold = item.lowStockThreshold ?? 5;
    if (stockFilter === 'in') return item.stock > threshold;
    if (stockFilter === 'low') return item.stock > 0 && item.stock <= threshold;
    if (stockFilter === 'out') return item.stock === 0;
    return true;
  });

  const getStockLabel = (item) => {
    if (item.stock === 0) return 'Out of Stock';
    if (item.stock <= (item.lowStockThreshold ?? 5)) return 'Low Stock';
    return 'In Stock';
  };

  const columns = [
    {
      key: 'name',
      label: 'Product',
      render: (row) => (
        <div className="flex items-center gap-3">
          {row.images?.[0]?.url ? (
            <img
              src={row.images[0].url}
              alt={row.name}
              className="h-10 w-10 shrink-0 rounded-xl object-cover border border-sand/50"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream text-forest">
              <Package className="h-4.5 w-4.5" />
            </div>
          )}
          <span className="font-semibold text-charcoal">{row.name}</span>
        </div>
      ),
    },
    {
      key: 'sku',
      label: 'SKU',
      render: (row) => (
        <span className="font-mono text-xs text-charcoal/75">{row.sku}</span>
      ),
    },
    {
      key: 'category',
      label: 'Category',
      render: (row) => (
        <span className="text-xs text-charcoal/75">
          {row.category?.name || 'Uncategorized'}
        </span>
      ),
    },
    {
      key: 'stock',
      label: 'Available Stock',
      render: (row) => (
        <span className="font-bold text-charcoal">
          {row.stock}{' '}
          <span className="text-xs font-normal text-charcoal/55">
            (alert ≤ {row.lowStockThreshold ?? 5})
          </span>
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Stock Status',
      render: (row) => <StatusBadge status={getStockLabel(row)} />,
    },
    {
      key: 'actions',
      label: 'Manage',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <Link
          to={`/products/edit/${row._id}`}
          className="inline-flex items-center gap-1 rounded-lg border border-sand px-2.5 py-1.5 text-xs font-semibold text-forest hover:bg-cream"
        >
          <Edit className="h-3.5 w-3.5" />
          Update in Product
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory Overview"
        description="Monitor product stock levels using live catalog inventory data."
      />

      <div className="admin-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
        <SearchInput
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Search inventory by name or SKU..."
        />
        <FilterDropdown
          value={stockFilter}
          onChange={(val) => {
            setStockFilter(val);
            setPage(1);
          }}
          allLabel="All Stock Statuses"
          options={[
            { value: 'in', label: 'In Stock' },
            { value: 'low', label: 'Low Stock' },
            { value: 'out', label: 'Out of Stock' },
          ]}
        />
      </div>

      {error ? (
        <ErrorState message={error} onRetry={fetchInventory} />
      ) : (
        <DataTable
          columns={columns}
          data={filteredRows}
          loading={loading}
          emptyTitle="No matching inventory items"
          emptyDescription="Adjust your search or stock filter."
          pagination={meta}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}

export default Inventory;
