import { useCallback, useEffect, useState } from 'react';
import {
  Edit,
  Eye,
  EyeOff,
  Package,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import PageHeader from '../components/common/PageHeader';
import Button from '../components/common/Button';
import DataTable from '../components/common/DataTable';
import SearchInput from '../components/common/SearchInput';
import FilterDropdown from '../components/common/FilterDropdown';
import StatusBadge from '../components/common/StatusBadge';
import ConfirmDialog from '../components/common/ConfirmDialog';
import ErrorState from '../components/common/ErrorState';
import {
  deleteProduct,
  getAllProductsAdmin,
  updateProduct,
  updateProductPublishStatus,
} from '../services/productService';
import { getAllCategoriesAdmin } from '../services/categoryService';
import { getApiErrorMessage } from '../utils/errorHelpers';
import { formatCurrency } from '../utils/formatters';

function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [publishFilter, setPublishFilter] = useState('');
  const [stockFilter, setStockFilter] = useState('');
  const [page, setPage] = useState(1);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCategories = useCallback(async () => {
    try {
      const { categories: list } = await getAllCategoriesAdmin({ limit: 100 });
      setCategories(list || []);
    } catch {
      // Categories filter stays optional if unavailable
    }
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 12 };
      if (search.trim()) params.search = search.trim();
      if (categoryFilter) params.category = categoryFilter;
      if (publishFilter !== '') params.isPublished = publishFilter;
      if (stockFilter === 'low') params.lowStock = 'true';

      const res = await getAllProductsAdmin(params);
      setProducts(res.products || []);
      setMeta(res.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load products'));
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryFilter, publishFilter, stockFilter]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) fetchCategories();
    });
    return () => {
      cancelled = true;
    };
  }, [fetchCategories]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) fetchProducts();
    });
    return () => {
      cancelled = true;
    };
  }, [fetchProducts]);

  const handleTogglePublish = async (product) => {
    try {
      const updated = await updateProductPublishStatus(product._id, {
        isPublished: !product.isPublished,
      });
      setProducts((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
      toast.success(
        updated.isPublished ? 'Product published' : 'Product moved to drafts'
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update publish status'));
    }
  };

  const handleToggleFeatured = async (product) => {
    try {
      const fd = new FormData();
      fd.append('isFeatured', String(!product.isFeatured));
      const updated = await updateProduct(product._id, fd);
      setProducts((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
      toast.success(
        updated.isFeatured ? 'Marked as featured' : 'Removed from featured'
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update featured status'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProduct(deleteTarget._id);
      toast.success('Product and associated images deleted');
      setDeleteTarget(null);
      fetchProducts();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete product'));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'product',
      label: 'Product',
      render: (row) => (
        <div className="flex items-center gap-3">
          {row.images?.[0]?.url ? (
            <img
              src={row.images[0].url}
              alt={row.name}
              className="h-11 w-11 shrink-0 rounded-xl object-cover border border-sand/50"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cream text-forest">
              <Package className="h-5 w-5" />
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate font-semibold text-charcoal max-w-[200px]">
              {row.name}
            </p>
            <p className="text-xs text-charcoal/60">{row.sku}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      label: 'Category',
      render: (row) => (
        <span className="text-xs font-medium text-charcoal/80">
          {row.category?.name || 'Uncategorized'}
        </span>
      ),
    },
    {
      key: 'price',
      label: 'Price',
      render: (row) => (
        <div>
          <p className="font-semibold text-charcoal">
            {formatCurrency(
              row.discountPrice !== null && row.discountPrice !== undefined
                ? row.discountPrice
                : row.price
            )}
          </p>
          {row.discountPrice !== null && row.discountPrice !== undefined && (
            <p className="text-xs text-charcoal/50 line-through">
              {formatCurrency(row.price)}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'stock',
      label: 'Stock',
      render: (row) => {
        const label =
          row.stock === 0
            ? 'Out of Stock'
            : row.stock <= (row.lowStockThreshold ?? 5)
            ? 'Low Stock'
            : 'In Stock';
        return (
          <div className="flex items-center gap-2">
            <span className="font-semibold text-charcoal">{row.stock}</span>
            <StatusBadge status={label} />
          </div>
        );
      },
    },
    {
      key: 'featured',
      label: 'Featured',
      render: (row) => (
        <button
          type="button"
          onClick={() => handleToggleFeatured(row)}
          title="Toggle featured"
          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
            row.isFeatured
              ? 'border-amber-300 bg-amber-50 text-amber-800'
              : 'border-sand/70 bg-pure-white text-charcoal/60 hover:bg-cream'
          }`}
        >
          <Star className={`h-3.5 w-3.5 ${row.isFeatured ? 'fill-amber-500' : ''}`} />
          {row.isFeatured ? 'Featured' : 'Standard'}
        </button>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <button
          type="button"
          onClick={() => handleTogglePublish(row)}
          className="cursor-pointer"
          title="Click to toggle publish status"
        >
          <StatusBadge status={row.isPublished ? 'Published' : 'Draft'} />
        </button>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleTogglePublish(row)}
            aria-label={row.isPublished ? 'Unpublish product' : 'Publish product'}
            title={row.isPublished ? 'Unpublish' : 'Publish'}
            className="rounded-lg border border-sand/70 p-1.5 text-charcoal/70 hover:bg-cream hover:text-forest cursor-pointer"
          >
            {row.isPublished ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
          <Link
            to={`/products/edit/${row._id}`}
            aria-label={`Edit ${row.name}`}
            className="rounded-lg border border-sand/70 p-1.5 text-forest hover:bg-cream"
          >
            <Edit className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            aria-label={`Delete ${row.name}`}
            className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Product Catalog"
        description="Manage store products, pricing, stock, variations, and media."
        actions={
          <Link to="/products/add">
            <Button variant="primary" size="md">
              <Plus className="h-4 w-4" />
              Add Product
            </Button>
          </Link>
        }
      />

      {/* Search & Filters */}
      <div className="admin-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <SearchInput
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Search by name, SKU, or tag..."
        />
        <FilterDropdown
          value={categoryFilter}
          onChange={(val) => {
            setCategoryFilter(val);
            setPage(1);
          }}
          allLabel="All Categories"
          options={categories.map((c) => ({ value: c._id, label: c.name }))}
        />
        <FilterDropdown
          value={publishFilter}
          onChange={(val) => {
            setPublishFilter(val);
            setPage(1);
          }}
          allLabel="All Visibility States"
          options={[
            { value: 'true', label: 'Published Only' },
            { value: 'false', label: 'Drafts Only' },
          ]}
        />
        <FilterDropdown
          value={stockFilter}
          onChange={(val) => {
            setStockFilter(val);
            setPage(1);
          }}
          allLabel="All Stock Levels"
          options={[{ value: 'low', label: 'Low Stock & Out of Stock' }]}
        />
      </div>

      {error ? (
        <ErrorState message={error} onRetry={fetchProducts} />
      ) : (
        <DataTable
          columns={columns}
          data={products}
          loading={loading}
          emptyTitle="No products found"
          emptyDescription="Add a product or adjust your active filters."
          pagination={meta}
          onPageChange={setPage}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete Product"
        message={`Are you sure you want to permanently delete "${deleteTarget?.name}" and its Cloudinary images?`}
        confirmLabel="Delete Product"
      />
    </div>
  );
}

export default Products;
