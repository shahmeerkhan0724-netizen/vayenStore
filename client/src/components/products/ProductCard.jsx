import { Package, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../../hooks/useCart';
import {
  formatCurrency,
  getDiscountPercentage,
  getEffectivePrice,
} from '../../utils/formatters';

function ProductCard({ product }) {
  const { addToCart } = useCart();

  const imageUrl = product.images?.[0]?.url || '';
  const effectivePrice = getEffectivePrice(product);
  const discountPct = getDiscountPercentage(product.price, product.discountPrice);
  const hasVariations =
    (product.variations?.sizes?.length || 0) > 0 ||
    (product.variations?.colors?.length || 0) > 0;
  const outOfStock = !product.isAvailable || product.stock <= 0;

  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product, 1);
  };

  return (
    <article className="luxury-card group flex flex-col overflow-hidden rounded-2xl transition duration-300 hover:-translate-y-1">
      <Link
        to={`/product/${product.slug}`}
        className="relative block aspect-[4/5] w-full overflow-hidden bg-cream-light"
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={product.images?.[0]?.alt || product.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sage">
            <Package className="h-12 w-12" />
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {discountPct && (
            <span className="rounded-full bg-forest px-2.5 py-1 text-[11px] font-bold tracking-wide text-pure-white">
              -{discountPct}%
            </span>
          )}
          {outOfStock && (
            <span className="rounded-full bg-charcoal/85 px-2.5 py-1 text-[11px] font-semibold text-pure-white">
              Out of Stock
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          {product.category?.name && (
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sage">
              {product.category.name}
            </p>
          )}
          <Link to={`/product/${product.slug}`}>
            <h3 className="mt-1 line-clamp-2 text-sm font-semibold text-charcoal group-hover:text-forest sm:text-base">
              {product.name}
            </h3>
          </Link>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-bold text-forest">
              {formatCurrency(effectivePrice)}
            </span>
            {discountPct && (
              <span className="text-xs text-charcoal/45 line-through">
                {formatCurrency(product.price)}
              </span>
            )}
          </div>

          {!outOfStock &&
            (hasVariations ? (
              <Link
                to={`/product/${product.slug}`}
                className="rounded-xl border border-sand px-3 py-1.5 text-xs font-semibold text-forest hover:bg-cream"
              >
                Options
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleQuickAdd}
                aria-label={`Add ${product.name} to bag`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-3 py-1.5 text-xs font-semibold text-pure-white hover:bg-forest-dark cursor-pointer"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Add
              </button>
            ))}
        </div>
      </div>
    </article>
  );
}

export default ProductCard;
