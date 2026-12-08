import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  FolderOpen,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Container from '../components/layout/Container';
import Button from '../components/common/Button';
import PageMeta from '../components/common/PageMeta';
import { ProductGridSkeleton } from '../components/common/Loader';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import ProductCard from '../components/products/ProductCard';
import { getActiveCategories } from '../services/categoryService';
import {
  getFeaturedProducts,
  getProducts,
} from '../services/productService';
import { getApiErrorMessage } from '../utils/errorHelpers';

const VALUE_PILLARS = [
  {
    icon: Award,
    title: 'Thoughtful Craftsmanship',
    description:
      'Every piece in our collection is selected for lasting materials and refined everyday utility.',
  },
  {
    icon: ShieldCheck,
    title: 'Transparent Checkout',
    description:
      'Server-verified pricing, live stock validation, and secure account protection on every order.',
  },
  {
    icon: Truck,
    title: 'Tracked Fulfillment',
    description:
      'Follow your order from confirmation to doorstep delivery directly inside your customer account.',
  },
];

function Home() {
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHomepageData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [catList, featList, newestRes, popRes] = await Promise.all([
        getActiveCategories(),
        getFeaturedProducts(4),
        getProducts({ sort: 'newest', limit: 8 }),
        getProducts({ sort: 'popularity', limit: 4 }),
      ]);

      setCategories(catList || []);
      setFeatured(featList || []);
      setNewArrivals(newestRes.products || []);
      setBestSellers(
        (popRes.products || []).filter((p) => (p.soldCount || 0) > 0)
      );
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load storefront catalog'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadHomepageData();
    });
    return () => {
      cancelled = true;
    };
  }, [loadHomepageData]);

  const heroShowcaseImage =
    featured[0]?.images?.[0]?.url || newArrivals[0]?.images?.[0]?.url || '';

  return (
    <>
      <PageMeta
        title="Modern Luxury Essentials"
        description="Explore VAYEN STORE — curated essentials, refined categories, and timeless pieces crafted for everyday living."
      />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-sand/50 bg-cream-light">
        <Container className="py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-sand bg-pure-white px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-forest">
                <Sparkles className="h-3.5 w-3.5 text-sage" />
                VAYEN STORE Collection
              </div>

              <h1 className="text-4xl font-bold leading-[1.1] tracking-tight text-forest sm:text-5xl lg:text-6xl">
                Quiet Luxury for Everyday Living.
              </h1>

              <p className="max-w-lg text-base leading-relaxed text-charcoal/75 sm:text-lg">
                Discover considered pieces designed in muted tones, enduring
                textures, and clean silhouettes made to anchor your daily rituals.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link to="/shop">
                  <Button variant="primary" size="lg">
                    Shop Now
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/shop?featured=true">
                  <Button variant="outline" size="lg">
                    Explore Collection
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative mx-auto max-w-lg overflow-hidden rounded-3xl border border-sand/60 bg-forest p-4 shadow-xl sm:p-6">
                <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-cream">
                  {heroShowcaseImage ? (
                    <img
                      src={heroShowcaseImage}
                      alt="VAYEN STORE featured piece"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-cream p-8 text-center">
                      <img
                        src="/logo%20icon.webp"
                        alt="VAYEN STORE emblem"
                        className="h-24 w-24 rounded-2xl object-contain"
                      />
                      <p className="text-xs font-semibold uppercase tracking-[0.26em] text-forest">
                        VAYEN STORE
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {error ? (
        <Container className="py-14">
          <ErrorState message={error} onRetry={loadHomepageData} />
        </Container>
      ) : (
        <>
          {/* Featured Categories */}
          <section className="py-16">
            <Container>
              <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-sage">
                    Collections
                  </p>
                  <h2 className="mt-1 text-2xl font-bold text-forest sm:text-3xl">
                    Shop by Category
                  </h2>
                </div>
                <Link
                  to="/shop"
                  className="text-sm font-semibold text-forest hover:underline"
                >
                  View All Products →
                </Link>
              </div>

              {loading ? (
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div
                      key={i}
                      className="aspect-[4/3] animate-pulse rounded-2xl bg-pure-white/70"
                    />
                  ))}
                </div>
              ) : categories.length === 0 ? (
                <EmptyState
                  icon={FolderOpen}
                  title="Categories coming soon"
                  description="Active store categories will appear here once published."
                  actionLabel="Browse Shop"
                  actionTo="/shop"
                />
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {categories.slice(0, 8).map((cat) => (
                    <Link
                      key={cat._id}
                      to={`/category/${cat.slug}`}
                      className="luxury-card group relative overflow-hidden rounded-2xl p-3 transition hover:-translate-y-1"
                    >
                      <div className="aspect-[4/3] overflow-hidden rounded-xl bg-cream">
                        {cat.image?.url ? (
                          <img
                            src={cat.image.url}
                            alt={cat.name}
                            loading="lazy"
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-cream-light">
                            <img
                              src="/logo%20icon.webp"
                              alt={cat.name}
                              className="h-12 w-12 rounded-xl object-contain opacity-75"
                            />
                          </div>
                        )}
                      </div>
                      <div className="mt-3 flex items-center justify-between px-1">
                        <h3 className="text-base font-semibold text-charcoal group-hover:text-forest">
                          {cat.name}
                        </h3>
                        <span className="text-xs font-semibold text-forest">
                          Explore →
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </Container>
          </section>

          {/* Featured Products */}
          <section className="border-y border-sand/40 bg-pure-white py-16">
            <Container>
              <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-sage">
                    Curated Highlights
                  </p>
                  <h2 className="mt-1 text-2xl font-bold text-forest sm:text-3xl">
                    Featured Pieces
                  </h2>
                </div>
                <Link
                  to="/shop?featured=true"
                  className="text-sm font-semibold text-forest hover:underline"
                >
                  Explore Featured →
                </Link>
              </div>

              {loading ? (
                <ProductGridSkeleton count={4} />
              ) : featured.length === 0 ? (
                <EmptyState
                  title="No featured products yet"
                  description="Browse the full catalog to discover available items."
                  actionLabel="Go to Shop"
                  actionTo="/shop"
                />
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {featured.map((product) => (
                    <ProductCard key={product._id} product={product} />
                  ))}
                </div>
              )}
            </Container>
          </section>

          {/* Promotional Editorial Banner */}
          <section className="py-16">
            <Container>
              <div className="overflow-hidden rounded-3xl bg-forest px-6 py-12 text-pure-white shadow-xl sm:px-12 sm:py-16">
                <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
                  <div className="max-w-xl space-y-3">
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-sand">
                      The VAYEN Standard
                    </p>
                    <h2 className="text-2xl font-bold text-pure-white sm:text-4xl">
                      Refined Silhouettes Built for Longevity
                    </h2>
                    <p className="text-sm leading-relaxed text-pure-white/80 sm:text-base">
                      Explore seasonal arrivals crafted in natural palettes and
                      balanced proportions across every category.
                    </p>
                  </div>
                  <Link to="/shop">
                    <Button variant="secondary" size="lg">
                      Discover All Arrivals
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </div>
            </Container>
          </section>

          {/* New Arrivals */}
          <section className="pb-16">
            <Container>
              <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-sage">
                    Just Landed
                  </p>
                  <h2 className="mt-1 text-2xl font-bold text-forest sm:text-3xl">
                    New Arrivals
                  </h2>
                </div>
                <Link
                  to="/shop?sort=newest"
                  className="text-sm font-semibold text-forest hover:underline"
                >
                  Shop Newest →
                </Link>
              </div>

              {loading ? (
                <ProductGridSkeleton count={4} />
              ) : newArrivals.length === 0 ? (
                <EmptyState
                  title="Catalog is being updated"
                  description="New arrivals will appear here as soon as products are published."
                />
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {newArrivals.map((product) => (
                    <ProductCard key={product._id} product={product} />
                  ))}
                </div>
              )}
            </Container>
          </section>

          {/* Best-Selling Products (shown when backend returns products with sales) */}
          {bestSellers.length > 0 && (
            <section className="border-t border-sand/40 bg-pure-white py-16">
              <Container>
                <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-sage">
                      Most Loved
                    </p>
                    <h2 className="mt-1 text-2xl font-bold text-forest sm:text-3xl">
                      Best Sellers
                    </h2>
                  </div>
                  <Link
                    to="/shop?sort=popularity"
                    className="text-sm font-semibold text-forest hover:underline"
                  >
                    View Popular →
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {bestSellers.map((product) => (
                    <ProductCard key={product._id} product={product} />
                  ))}
                </div>
              </Container>
            </section>
          )}

          {/* Why Shop With Us */}
          <section className="border-t border-sand/45 bg-cream-light py-16">
            <Container>
              <div className="mb-10 text-center">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-sage">
                  Why VAYEN STORE
                </p>
                <h2 className="mt-1 text-2xl font-bold text-forest sm:text-3xl">
                  Designed Around Trust & Clarity
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {VALUE_PILLARS.map((pillar) => {
                  const Icon = pillar.icon;
                  return (
                    <div
                      key={pillar.title}
                      className="luxury-card rounded-2xl p-6 text-center"
                    >
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cream text-forest">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="mt-4 text-base font-bold text-charcoal">
                        {pillar.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-charcoal/70">
                        {pillar.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </Container>
          </section>
        </>
      )}
    </>
  );
}

export default Home;
