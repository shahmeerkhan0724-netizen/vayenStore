import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import Container from '../components/layout/Container';
import PageMeta from '../components/common/PageMeta';
import { ProductGridSkeleton } from '../components/common/Loader';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import Pagination from '../components/common/Pagination';
import ProductCard from '../components/products/ProductCard';
import { getCategoryProducts } from '../services/categoryService';
import { getProducts } from '../services/productService';
import { getApiErrorMessage } from '../utils/errorHelpers';

function Category() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const sort = searchParams.get('sort') || 'newest';

  const [category, setCategory] = useState(null);
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCategoryData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const catRes = await getCategoryProducts(slug, { page, limit: 12 });
      setCategory(catRes.category);

      if (sort !== 'newest') {
        const sortedRes = await getProducts({
          category: slug,
          sort,
          page,
          limit: 12,
        });
        setProducts(sortedRes.products || []);
        setMeta(sortedRes.meta || { page: 1, totalPages: 1, total: 0 });
      } else {
        setProducts(catRes.products || []);
        setMeta(catRes.meta || { page: 1, totalPages: 1, total: 0 });
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Category not found'));
    } finally {
      setLoading(false);
    }
  }, [slug, page, sort]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadCategoryData();
    });
    return () => {
      cancelled = true;
    };
  }, [loadCategoryData]);

  return (
    <>
      <PageMeta
        title={category?.name || 'Category'}
        description={
          category?.description ||
          'Browse curated products in this VAYEN STORE collection.'
        }
      />

      {error ? (
        <Container className="py-16">
          <ErrorState
            title="Category unavailable"
            message={error}
            onRetry={loadCategoryData}
          />
          <div className="mt-6 text-center">
            <Link to="/shop" className="text-sm font-semibold text-forest hover:underline">
              ← Return to Shop
            </Link>
          </div>
        </Container>
      ) : (
        <>
          <section className="border-b border-sand/50 bg-cream-light py-10">
            <Container>
              <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                <div className="max-w-2xl space-y-2">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-sage">
                    Collection
                  </p>
                  <h1 className="text-3xl font-bold text-forest sm:text-4xl">
                    {category?.name || 'Loading...'}
                  </h1>
                  {category?.description && (
                    <p className="text-sm leading-relaxed text-charcoal/75 sm:text-base">
                      {category.description}
                    </p>
                  )}
                </div>

                {category?.image?.url && (
                  <img
                    src={category.image.url}
                    alt={category.name}
                    className="h-28 w-44 rounded-2xl border border-sand/60 object-cover shadow-sm"
                  />
                )}
              </div>
            </Container>
          </section>

          <Container className="py-10">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-charcoal/70">
                {meta.total} {meta.total === 1 ? 'product' : 'products'} in this
                collection
              </p>

              <select
                value={sort}
                onChange={(e) => {
                  const next = new URLSearchParams(searchParams);
                  next.set('sort', e.target.value);
                  next.delete('page');
                  setSearchParams(next);
                }}
                aria-label="Sort category products"
                className="rounded-xl border border-sand bg-pure-white px-3.5 py-2 text-sm focus:border-forest focus:outline-none"
              >
                <option value="newest">Sort: Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="popularity">Sort: Popularity</option>
              </select>
            </div>

            {loading ? (
              <ProductGridSkeleton count={8} />
            ) : products.length === 0 ? (
              <EmptyState
                title="No products in this category yet"
                description="Explore our full shop for other curated collections."
                actionLabel="Browse All Products"
                actionTo="/shop"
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
                  onPageChange={(nextPage) => {
                    const next = new URLSearchParams(searchParams);
                    next.set('page', String(nextPage));
                    setSearchParams(next);
                  }}
                />
              </>
            )}
          </Container>
        </>
      )}
    </>
  );
}

export default Category;
