import { useCallback, useEffect, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import Container from '../components/layout/Container';
import PageMeta from '../components/common/PageMeta';
import Button from '../components/common/Button';
import { ProductGridSkeleton } from '../components/common/Loader';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import Pagination from '../components/common/Pagination';
import ProductCard from '../components/products/ProductCard';
import { getActiveCategories } from '../services/categoryService';
import { getProducts } from '../services/productService';
import { getApiErrorMessage } from '../utils/errorHelpers';

function ShopFilterBar({
  initialSearch,
  initialMin,
  initialMax,
  category,
  sort,
  categories,
  hasActiveFilters,
  onUpdateParam,
  onClearFilters,
}) {
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [minInput, setMinInput] = useState(initialMin);
  const [maxInput, setMaxInput] = useState(initialMax);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    onUpdateParam({
      search: searchInput.trim(),
      minPrice: minInput.trim(),
      maxPrice: maxInput.trim(),
    });
  };

  return (
    <form
      onSubmit={handleFilterSubmit}
      className="luxury-card mb-8 rounded-2xl p-4 sm:p-5"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/45" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search products..."
            className="w-full rounded-xl border border-sand/80 bg-pure-white py-2.5 pl-9 pr-3 text-sm focus:border-forest focus:outline-none"
          />
        </div>

        <select
          value={category}
          onChange={(e) => onUpdateParam({ category: e.target.value })}
          aria-label="Filter by category"
          className="rounded-xl border border-sand/80 bg-pure-white px-3 py-2.5 text-sm focus:border-forest focus:outline-none"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <input
            type="number"
            min="0"
            step="1"
            value={minInput}
            onChange={(e) => setMinInput(e.target.value)}
            placeholder="Min PKR"
            aria-label="Minimum price"
            className="w-full rounded-xl border border-sand/80 bg-pure-white px-3 py-2.5 text-sm focus:border-forest focus:outline-none"
          />
          <input
            type="number"
            min="0"
            step="1"
            value={maxInput}
            onChange={(e) => setMaxInput(e.target.value)}
            placeholder="Max PKR"
            aria-label="Maximum price"
            className="w-full rounded-xl border border-sand/80 bg-pure-white px-3 py-2.5 text-sm focus:border-forest focus:outline-none"
          />
        </div>

        <select
          value={sort}
          onChange={(e) => onUpdateParam({ sort: e.target.value })}
          aria-label="Sort products"
          className="rounded-xl border border-sand/80 bg-pure-white px-3 py-2.5 text-sm focus:border-forest focus:outline-none"
        >
          <option value="newest">Sort: Newest</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="popularity">Sort: Popularity</option>
        </select>

        <div className="flex items-center gap-2">
          <Button type="submit" size="md" fullWidth>
            <SlidersHorizontal className="h-4 w-4" />
            Apply
          </Button>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              title="Clear all filters"
              aria-label="Clear all filters"
              className="rounded-xl border border-sand p-2.5 text-charcoal/70 hover:bg-cream cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </form>
  );
}

function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sort = searchParams.get('sort') || 'newest';
  const featured = searchParams.get('featured') === 'true';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(async () => {
      try {
        const list = await getActiveCategories();
        if (!cancelled) setCategories(list || []);
      } catch {
        // Optional category filter
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 12, sort };
      if (search.trim()) params.search = search.trim();
      if (category) params.category = category;
      if (minPrice !== '' && !Number.isNaN(Number(minPrice))) {
        params.minPrice = Number(minPrice);
      }
      if (maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
        params.maxPrice = Number(maxPrice);
      }
      if (featured) params.featured = true;

      const res = await getProducts(params);
      setProducts(res.products || []);
      setMeta(res.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load products'));
    } finally {
      setLoading(false);
    }
  }, [page, sort, search, category, minPrice, maxPrice, featured]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) fetchProducts();
    });
    return () => {
      cancelled = true;
    };
  }, [fetchProducts]);

  const updateParam = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, val]) => {
      if (val === '' || val === null || val === undefined || val === false) {
        next.delete(key);
      } else {
        next.set(key, String(val));
      }
    });
    if (!('page' in updates)) {
      next.delete('page');
    }
    setSearchParams(next);
  };

  const handleClearFilters = () => {
    setSearchParams({});
  };

  const hasActiveFilters =
    Boolean(search || category || minPrice || maxPrice || featured) ||
    sort !== 'newest';

  return (
    <>
      <PageMeta
        title="Shop All Products"
        description="Browse the complete VAYEN STORE catalog with category, price, and popularity filters."
      />

      <section className="border-b border-sand/50 bg-cream-light py-10">
        <Container>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-sage">
            Curated Catalog
          </p>
          <h1 className="mt-1 text-3xl font-bold text-forest sm:text-4xl">
            {featured ? 'Featured Collection' : 'Shop All Essentials'}
          </h1>
          <p className="mt-2 text-sm text-charcoal/70">
            {meta.total > 0
              ? `Showing ${products.length} of ${meta.total} products`
              : 'Explore timeless designs in our collection.'}
          </p>
        </Container>
      </section>

      <Container className="py-10">
        <ShopFilterBar
          key={`${search}|${minPrice}|${maxPrice}`}
          initialSearch={search}
          initialMin={minPrice}
          initialMax={maxPrice}
          category={category}
          sort={sort}
          categories={categories}
          hasActiveFilters={hasActiveFilters}
          onUpdateParam={updateParam}
          onClearFilters={handleClearFilters}
        />

        {loading ? (
          <ProductGridSkeleton count={8} />
        ) : error ? (
          <ErrorState message={error} onRetry={fetchProducts} />
        ) : products.length === 0 ? (
          <EmptyState
            title="No products matched your criteria"
            description="Try clearing your search or widening your price range."
            actionLabel="Reset Filters"
            onAction={handleClearFilters}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>

            <Pagination
              page={meta.page}
              totalPages={meta.totalPages}
              onPageChange={(nextPage) => updateParam({ page: nextPage })}
            />
          </>
        )}
      </Container>
    </>
  );
}

export default Shop;
