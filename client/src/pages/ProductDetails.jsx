import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  Zap,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Container from '../components/layout/Container';
import PageMeta from '../components/common/PageMeta';
import Button from '../components/common/Button';
import { PageLoader } from '../components/common/Loader';
import ErrorState from '../components/common/ErrorState';
import ProductCard from '../components/products/ProductCard';
import { useCart } from '../hooks/useCart';
import {
  getProductDetails,
  getRelatedProducts,
} from '../services/productService';
import { getApiErrorMessage } from '../utils/errorHelpers';
import {
  formatCurrency,
  getDiscountPercentage,
  getEffectivePrice,
} from '../utils/formatters';

function ProductDetails() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [doc, relatedList] = await Promise.all([
        getProductDetails(slug),
        getRelatedProducts(slug, 4).catch(() => []),
      ]);
      setProduct(doc);
      setRelated(relatedList || []);
      setActiveImageIdx(0);
      setQuantity(1);
      setSelectedSize(doc?.variations?.sizes?.[0] || '');
      setSelectedColor(doc?.variations?.colors?.[0] || '');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Product not found'));
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadProduct();
    });
    return () => {
      cancelled = true;
    };
  }, [loadProduct]);

  if (loading) return <PageLoader message="Loading product details..." />;

  if (error || !product) {
    return (
      <Container className="py-16">
        <ErrorState
          title="Product unavailable"
          message={error || 'This product could not be found.'}
          onRetry={loadProduct}
        />
      </Container>
    );
  }

  const images = product.images || [];
  const mainImage = images[activeImageIdx]?.url || '';
  const effectivePrice = getEffectivePrice(product);
  const discountPct = getDiscountPercentage(product.price, product.discountPrice);
  const outOfStock = !product.isAvailable || product.stock <= 0;
  const sizes = product.variations?.sizes || [];
  const colors = product.variations?.colors || [];

  const handleAdd = () => {
    addToCart(product, quantity, { selectedSize, selectedColor });
  };

  const handleBuyNow = () => {
    const ok = addToCart(product, quantity, { selectedSize, selectedColor });
    if (ok) {
      navigate('/checkout');
    }
  };

  return (
    <>
      <PageMeta
        title={product.name}
        description={product.shortDescription || product.description?.slice(0, 150)}
      />

      <Container className="py-10 sm:py-14">
        {/* Breadcrumb */}
        <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs text-charcoal/60">
          <Link to="/" className="hover:text-forest">
            Home
          </Link>
          <span>/</span>
          <Link to="/shop" className="hover:text-forest">
            Shop
          </Link>
          {product.category?.slug && (
            <>
              <span>/</span>
              <Link
                to={`/category/${product.category.slug}`}
                className="hover:text-forest"
              >
                {product.category.name}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="font-semibold text-charcoal">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Image Gallery */}
          <div className="space-y-4 lg:col-span-6">
            <div className="aspect-[4/5] overflow-hidden rounded-3xl border border-sand/50 bg-pure-white">
              {mainImage ? (
                <img
                  src={mainImage}
                  alt={images[activeImageIdx]?.alt || product.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-cream-light text-sage">
                  <Package className="h-16 w-16" />
                </div>
              )}
            </div>

            {images.length > 1 && (
              <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
                {images.map((img, idx) => (
                  <button
                    key={img.publicId || idx}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`aspect-square overflow-hidden rounded-xl border-2 transition cursor-pointer ${
                      activeImageIdx === idx
                        ? 'border-forest ring-2 ring-forest/20'
                        : 'border-sand/50 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={`${product.name} view ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Details */}
          <div className="space-y-6 lg:col-span-6">
            <div>
              {product.category?.name && (
                <Link
                  to={`/category/${product.category.slug}`}
                  className="text-xs font-bold uppercase tracking-[0.18em] text-sage hover:text-forest"
                >
                  {product.category.name}
                </Link>
              )}
              <h1 className="mt-2 text-2xl font-bold text-forest sm:text-4xl">
                {product.name}
              </h1>
              <p className="mt-1.5 text-xs text-charcoal/55">
                SKU: {product.sku}
              </p>
            </div>

            <div className="flex items-baseline gap-3">
              <span className="text-2xl font-bold text-forest sm:text-3xl">
                {formatCurrency(effectivePrice)}
              </span>
              {discountPct && (
                <>
                  <span className="text-base text-charcoal/45 line-through">
                    {formatCurrency(product.price)}
                  </span>
                  <span className="rounded-full bg-forest/10 px-2.5 py-0.5 text-xs font-bold text-forest">
                    Save {discountPct}%
                  </span>
                </>
              )}
            </div>

            <div>
              {outOfStock ? (
                <span className="inline-flex items-center rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
                  Currently Out of Stock
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                  <Check className="h-3.5 w-3.5" />
                  In Stock ({product.stock} available)
                </span>
              )}
            </div>

            {product.shortDescription && (
              <p className="text-sm font-medium leading-relaxed text-charcoal/85">
                {product.shortDescription}
              </p>
            )}

            {/* Size variations */}
            {sizes.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-charcoal/75">
                  Size: <span className="text-forest">{selectedSize}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {sizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`min-w-[44px] rounded-xl border px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                        selectedSize === size
                          ? 'border-forest bg-forest text-pure-white'
                          : 'border-sand bg-pure-white text-charcoal hover:border-forest'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Color variations */}
            {colors.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-charcoal/75">
                  Color: <span className="text-forest">{selectedColor}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {colors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      className={`rounded-xl border px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                        selectedColor === color
                          ? 'border-forest bg-forest text-pure-white'
                          : 'border-sand bg-pure-white text-charcoal hover:border-forest'
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity & Actions */}
            {!outOfStock && (
              <div className="space-y-4 pt-2">
                <div className="flex items-center gap-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-charcoal/75">
                    Quantity
                  </span>
                  <div className="inline-flex items-center rounded-xl border border-sand bg-pure-white">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="p-2.5 text-charcoal hover:text-forest cursor-pointer"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-10 text-center text-sm font-bold text-charcoal tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setQuantity((q) => Math.min(product.stock, q + 1))
                      }
                      aria-label="Increase quantity"
                      className="p-2.5 text-charcoal hover:text-forest cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    onClick={handleAdd}
                  >
                    <ShoppingBag className="h-4 w-4" />
                    Add to Bag
                  </Button>
                  <Button
                    variant="secondary"
                    size="lg"
                    fullWidth
                    onClick={handleBuyNow}
                  >
                    <Zap className="h-4 w-4" />
                    Buy Now
                  </Button>
                </div>
              </div>
            )}

            {/* Description & Specifications */}
            <div className="space-y-5 border-t border-sand/50 pt-6">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-forest">
                  Description
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-charcoal/80">
                  {product.description}
                </p>
              </div>

              {product.specifications?.length > 0 && (
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-forest">
                    Specifications
                  </h2>
                  <dl className="mt-3 divide-y divide-sand/40 rounded-2xl border border-sand/50 bg-pure-white">
                    {product.specifications.map((spec, idx) => (
                      <div
                        key={idx}
                        className="flex justify-between gap-4 px-4 py-2.5 text-sm"
                      >
                        <dt className="font-medium text-charcoal/70">
                          {spec.key}
                        </dt>
                        <dd className="font-semibold text-charcoal text-right">
                          {spec.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-16 border-t border-sand/50 pt-12">
            <h2 className="mb-6 text-2xl font-bold text-forest">
              You May Also Like
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item) => (
                <ProductCard key={item._id} product={item} />
              ))}
            </div>
          </section>
        )}
      </Container>
    </>
  );
}

export default ProductDetails;
