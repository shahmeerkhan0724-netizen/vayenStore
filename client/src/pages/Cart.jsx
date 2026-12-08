import {
  ArrowRight,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Container from '../components/layout/Container';
import PageMeta from '../components/common/PageMeta';
import Button from '../components/common/Button';
import EmptyState from '../components/common/EmptyState';
import { useCart } from '../hooks/useCart';
import { formatCurrency } from '../utils/formatters';

function Cart() {
  const {
    items,
    subtotal,
    estimatedShipping,
    estimatedTotal,
    freeThreshold,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  return (
    <>
      <PageMeta
        title="Shopping Bag"
        description="Review your selected VAYEN STORE items before proceeding to checkout."
      />

      <Container className="py-10 sm:py-14">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-sage">
              Your Selection
            </p>
            <h1 className="mt-1 text-3xl font-bold text-forest">Shopping Bag</h1>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
            >
              Clear Bag
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="Your shopping bag is empty"
            description="Explore our curated collections and add your favorite pieces."
            actionLabel="Continue Shopping"
            actionTo="/shop"
          />
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Cart Items */}
            <div className="space-y-4 lg:col-span-8">
              {items.map((item) => (
                <div
                  key={item.key}
                  className="luxury-card flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-4">
                    <Link
                      to={`/product/${item.slug}`}
                      className="h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-cream"
                    >
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-sage">
                          <Package className="h-6 w-6" />
                        </div>
                      )}
                    </Link>

                    <div className="min-w-0">
                      <Link
                        to={`/product/${item.slug}`}
                        className="text-base font-semibold text-charcoal hover:text-forest"
                      >
                        {item.name}
                      </Link>
                      {(item.selectedSize || item.selectedColor) && (
                        <p className="mt-0.5 text-xs text-charcoal/65">
                          {[
                            item.selectedSize && `Size: ${item.selectedSize}`,
                            item.selectedColor && `Color: ${item.selectedColor}`,
                          ]
                            .filter(Boolean)
                            .join(' • ')}
                        </p>
                      )}
                      <p className="mt-1.5 text-sm font-bold text-forest">
                        {formatCurrency(item.unitPrice)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="inline-flex items-center rounded-xl border border-sand bg-cream-light">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.key, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                        className="p-2 text-charcoal hover:text-forest cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-9 text-center text-sm font-bold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.key, item.quantity + 1)
                        }
                        aria-label="Increase quantity"
                        className="p-2 text-charcoal hover:text-forest cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <p className="w-24 text-right text-sm font-bold text-charcoal">
                      {formatCurrency(item.unitPrice * item.quantity)}
                    </p>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.key)}
                      aria-label={`Remove ${item.name}`}
                      className="rounded-lg p-2 text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <aside className="lg:col-span-4">
              <div className="luxury-card sticky top-28 space-y-5 rounded-2xl p-6">
                <h2 className="text-lg font-bold text-forest">Order Summary</h2>

                <div className="space-y-2.5 text-sm">
                  <div className="flex justify-between text-charcoal/75">
                    <span>Estimated Subtotal</span>
                    <span className="font-semibold text-charcoal">
                      {formatCurrency(subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-charcoal/75">
                    <span>Estimated Shipping</span>
                    <span className="font-semibold text-charcoal">
                      {estimatedShipping === 0
                        ? 'Free'
                        : formatCurrency(estimatedShipping)}
                    </span>
                  </div>
                  {subtotal < freeThreshold && (
                    <p className="rounded-xl bg-cream p-3 text-xs text-forest">
                      Add {formatCurrency(freeThreshold - subtotal)} more for
                      complimentary shipping.
                    </p>
                  )}
                  <div className="flex justify-between border-t border-sand/50 pt-3 text-base font-bold text-forest">
                    <span>Estimated Total</span>
                    <span>{formatCurrency(estimatedTotal)}</span>
                  </div>
                </div>

                <p className="text-[11px] leading-relaxed text-charcoal/60">
                  Final prices, applicable product discounts, and shipping are
                  verified by the server when placing your order.
                </p>

                <div className="space-y-2.5">
                  <Link to="/checkout" className="block">
                    <Button variant="primary" size="lg" fullWidth>
                      Proceed to Checkout
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link to="/shop" className="block">
                    <Button variant="outline" size="md" fullWidth>
                      Continue Shopping
                    </Button>
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        )}
      </Container>
    </>
  );
}

export default Cart;
