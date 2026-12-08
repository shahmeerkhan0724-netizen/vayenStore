import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Lock, ShoppingBag, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import Container from '../components/layout/Container';
import PageMeta from '../components/common/PageMeta';
import Button from '../components/common/Button';
import EmptyState from '../components/common/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { createOrder } from '../services/orderService';
import { getApiErrorMessage } from '../utils/errorHelpers';
import { formatCurrency } from '../utils/formatters';

const checkoutSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(80),
  email: z.string().trim().email('Valid email is required'),
  phone: z.string().trim().min(6, 'Phone number is required').max(20),
  street: z.string().trim().min(4, 'Street address is required').max(200),
  city: z.string().trim().min(2, 'City is required').max(80),
  state: z.string().trim().max(80).optional(),
  postalCode: z.string().trim().min(2, 'Postal code is required').max(20),
  country: z.string().trim().min(2, 'Country is required').max(80),
  customerNotes: z.string().trim().max(500).optional(),
});

const generateIdempotencyKey = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

function Checkout() {
  const { user } = useAuth();
  const {
    items,
    subtotal,
    estimatedShipping,
    estimatedTotal,
    clearCart,
  } = useCart();

  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [serverError, setServerError] = useState('');
  const [idempotencyKey] = useState(generateIdempotencyKey);

  const defaultAddr =
    user?.addresses?.find((a) => a.isDefault) || user?.addresses?.[0];

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: defaultAddr?.fullName || user?.name || '',
      email: user?.email || '',
      phone: defaultAddr?.phone || user?.phone || '',
      street: defaultAddr?.street || '',
      city: defaultAddr?.city || '',
      state: defaultAddr?.state || '',
      postalCode: defaultAddr?.postalCode || '',
      country: defaultAddr?.country || '',
      customerNotes: '',
    },
  });

  if (confirmedOrder) {
    return (
      <>
        <PageMeta title="Order Confirmed" />
        <Container className="py-14">
          <div className="luxury-card mx-auto max-w-2xl rounded-3xl p-8 text-center sm:p-12">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-forest">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-sage">
              Order Placed
            </p>
            <h1 className="mt-2 text-2xl font-bold text-forest sm:text-3xl">
              Thank You for Your Order
            </h1>
            <p className="mt-2 text-sm text-charcoal/75">
              Order reference:{' '}
              <span className="font-bold text-forest">
                {confirmedOrder.orderNumber}
              </span>
            </p>

            <div className="mt-6 rounded-2xl bg-cream-light p-5 text-left text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-charcoal/70">Payment Method</span>
                <span className="font-semibold text-charcoal">
                  Cash on Delivery (COD)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-charcoal/70">Subtotal</span>
                <span>{formatCurrency(confirmedOrder.subtotal)}</span>
              </div>
              {confirmedOrder.discountTotal > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discounts</span>
                  <span>-{formatCurrency(confirmedOrder.discountTotal)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-charcoal/70">Shipping</span>
                <span>{formatCurrency(confirmedOrder.shippingCost)}</span>
              </div>
              <div className="flex justify-between border-t border-sand/50 pt-2 text-base font-bold text-forest">
                <span>Total Payable</span>
                <span>{formatCurrency(confirmedOrder.totalAmount)}</span>
              </div>
            </div>

            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link to={`/account/orders/${confirmedOrder._id}`}>
                <Button variant="primary" size="lg">
                  Track Order Details
                </Button>
              </Link>
              <Link to="/shop">
                <Button variant="outline" size="lg">
                  Continue Shopping
                </Button>
              </Link>
            </div>
          </div>
        </Container>
      </>
    );
  }

  if (items.length === 0) {
    return (
      <>
        <PageMeta title="Checkout" />
        <Container className="py-14">
          <EmptyState
            icon={ShoppingBag}
            title="Your bag is empty"
            description="Add items to your shopping bag before proceeding to checkout."
            actionLabel="Browse Shop"
            actionTo="/shop"
          />
        </Container>
      </>
    );
  }

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const payload = {
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          ...(item.selectedSize ? { selectedSize: item.selectedSize } : {}),
          ...(item.selectedColor ? { selectedColor: item.selectedColor } : {}),
        })),
        shippingAddress: {
          fullName: values.fullName,
          phone: values.phone,
          street: values.street,
          city: values.city,
          state: values.state || '',
          postalCode: values.postalCode,
          country: values.country,
        },
        paymentMethod: 'COD',
        customerNotes: values.customerNotes || '',
      };

      const created = await createOrder(payload, idempotencyKey);
      clearCart();
      setConfirmedOrder(created);
      toast.success(`Order ${created.orderNumber} placed!`);
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to place order');
      setServerError(msg);
      toast.error(msg);
    }
  };

  const inputClass = (hasErr) =>
    `mt-1.5 w-full rounded-xl border bg-pure-white px-3.5 py-2.5 text-sm text-charcoal focus:outline-none ${
      hasErr ? 'border-red-400 focus:border-red-600' : 'border-sand/80 focus:border-forest'
    }`;

  return (
    <>
      <PageMeta
        title="Checkout"
        description="Complete your VAYEN STORE order with secure Cash on Delivery checkout."
      />

      <Container className="py-10 sm:py-14">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-sage">
            Secure Checkout
          </p>
          <h1 className="mt-1 text-3xl font-bold text-forest">
            Shipping & Confirmation
          </h1>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="grid grid-cols-1 gap-8 lg:grid-cols-12"
          noValidate
        >
          {/* Customer & Shipping Form */}
          <div className="space-y-6 lg:col-span-7">
            {serverError && (
              <div
                className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                role="alert"
              >
                {serverError}
              </div>
            )}

            <div className="luxury-card space-y-4 rounded-2xl p-6">
              <h2 className="text-lg font-bold text-forest">
                Delivery Information
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-charcoal/80">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    {...register('fullName')}
                    className={inputClass(errors.fullName)}
                  />
                  {errors.fullName && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.fullName.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-charcoal/80">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    {...register('email')}
                    className={inputClass(errors.email)}
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.email.message}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wide text-charcoal/80">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  {...register('phone')}
                  className={inputClass(errors.phone)}
                />
                {errors.phone && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.phone.message}
                  </p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wide text-charcoal/80">
                  Street Address *
                </label>
                <input
                  type="text"
                  {...register('street')}
                  className={inputClass(errors.street)}
                />
                {errors.street && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.street.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-charcoal/80">
                    City *
                  </label>
                  <input
                    type="text"
                    {...register('city')}
                    className={inputClass(errors.city)}
                  />
                  {errors.city && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.city.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-charcoal/80">
                    State / Province
                  </label>
                  <input
                    type="text"
                    {...register('state')}
                    className={inputClass(errors.state)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-charcoal/80">
                    Postal Code *
                  </label>
                  <input
                    type="text"
                    {...register('postalCode')}
                    className={inputClass(errors.postalCode)}
                  />
                  {errors.postalCode && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.postalCode.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-charcoal/80">
                    Country *
                  </label>
                  <input
                    type="text"
                    {...register('country')}
                    className={inputClass(errors.country)}
                  />
                  {errors.country && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.country.message}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wide text-charcoal/80">
                  Order Notes (optional)
                </label>
                <textarea
                  rows={3}
                  {...register('customerNotes')}
                  placeholder="Delivery instructions or preferences"
                  className={inputClass(errors.customerNotes)}
                />
              </div>
            </div>

            {/* Payment Method */}
            <div className="luxury-card space-y-3 rounded-2xl p-6">
              <h2 className="text-lg font-bold text-forest">Payment Method</h2>
              <div className="flex items-start gap-3 rounded-xl border-2 border-forest bg-cream-light p-4">
                <Truck className="mt-0.5 h-5 w-5 shrink-0 text-forest" />
                <div>
                  <p className="text-sm font-bold text-forest">
                    Cash on Delivery (COD)
                  </p>
                  <p className="mt-0.5 text-xs text-charcoal/70">
                    Pay securely in cash when your order arrives at your door.
                    (Online card payments are not enabled yet.)
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Order Summary */}
          <aside className="lg:col-span-5">
            <div className="luxury-card sticky top-28 space-y-5 rounded-2xl p-6">
              <h2 className="text-lg font-bold text-forest">
                Order Summary ({items.length})
              </h2>

              <div className="max-h-72 divide-y divide-sand/40 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-charcoal">
                        {item.name}
                      </p>
                      <p className="text-xs text-charcoal/60">
                        Qty: {item.quantity}
                        {item.selectedSize ? ` • ${item.selectedSize}` : ''}
                        {item.selectedColor ? ` • ${item.selectedColor}` : ''}
                      </p>
                    </div>
                    <span className="shrink-0 font-semibold text-charcoal">
                      {formatCurrency(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 border-t border-sand/50 pt-4 text-sm">
                <div className="flex justify-between text-charcoal/75">
                  <span>Estimated Subtotal</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-charcoal/75">
                  <span>Estimated Shipping</span>
                  <span>
                    {estimatedShipping === 0
                      ? 'Free'
                      : formatCurrency(estimatedShipping)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-sand/50 pt-2.5 text-base font-bold text-forest">
                  <span>Estimated Total</span>
                  <span>{formatCurrency(estimatedTotal)}</span>
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                loading={isSubmitting}
              >
                <Lock className="h-4 w-4" />
                Place Order
              </Button>
            </div>
          </aside>
        </form>
      </Container>
    </>
  );
}

export default Checkout;
