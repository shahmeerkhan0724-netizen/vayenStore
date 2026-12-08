import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Package, XCircle } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import PageMeta from '../../components/common/PageMeta';
import Button from '../../components/common/Button';
import { PageLoader } from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import { cancelMyOrder, getMyOrderById } from '../../services/orderService';
import { getApiErrorMessage } from '../../utils/errorHelpers';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

function OrderDetails() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const doc = await getMyOrderById(id);
      setOrder(doc);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load order details'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadOrder();
    });
    return () => {
      cancelled = true;
    };
  }, [loadOrder]);

  const handleCancelOrder = async () => {
    if (!window.confirm('Are you sure you want to cancel this order?')) {
      return;
    }
    setCancelling(true);
    try {
      const updated = await cancelMyOrder(id, 'Cancelled by customer');
      setOrder(updated);
      toast.success('Order cancelled successfully');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to cancel order'));
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <PageLoader message="Loading order details..." />;
  if (error || !order) {
    return (
      <ErrorState
        message={error || 'Order not found'}
        onRetry={loadOrder}
      />
    );
  }

  const canCancel = ['Pending', 'Confirmed'].includes(order.status);

  return (
    <>
      <PageMeta title={`Order ${order.orderNumber}`} />
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/account/orders"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Orders
            </Link>
            <h2 className="mt-2 text-2xl font-bold text-forest">
              Order {order.orderNumber}
            </h2>
            <p className="text-xs text-charcoal/65">
              Placed on {formatDateTime(order.createdAt)}
            </p>
          </div>

          {canCancel && (
            <Button
              variant="danger"
              size="sm"
              loading={cancelling}
              onClick={handleCancelOrder}
            >
              <XCircle className="h-4 w-4" />
              Cancel Order
            </Button>
          )}
        </div>

        {/* Status Summary */}
        <div className="luxury-card grid grid-cols-1 gap-4 rounded-2xl p-5 sm:grid-cols-3 text-sm">
          <div>
            <p className="text-xs font-semibold uppercase text-charcoal/55">
              Order Status
            </p>
            <p className="mt-1 font-bold text-forest">{order.status}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-charcoal/55">
              Payment Method
            </p>
            <p className="mt-1 font-semibold text-charcoal">
              {order.paymentMethod} ({order.paymentStatus})
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-charcoal/55">
              Total Amount
            </p>
            <p className="mt-1 font-bold text-forest">
              {formatCurrency(order.totalAmount)}
            </p>
          </div>
        </div>

        {/* Items */}
        <div className="luxury-card overflow-hidden rounded-2xl">
          <div className="border-b border-sand/40 px-5 py-4">
            <h3 className="text-base font-bold text-forest">Items</h3>
          </div>
          <div className="divide-y divide-sand/35 px-5">
            {order.items?.map((item, idx) => (
              <div
                key={idx}
                className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3.5">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-14 w-14 rounded-xl object-cover border border-sand/50"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-cream text-forest">
                      <Package className="h-5 w-5" />
                    </div>
                  )}
                  <div>
                    <p className="font-semibold text-charcoal">{item.name}</p>
                    <p className="text-xs text-charcoal/60">
                      Qty: {item.quantity} × {formatCurrency(item.finalUnitPrice)}
                      {item.selectedSize ? ` • Size ${item.selectedSize}` : ''}
                      {item.selectedColor ? ` • ${item.selectedColor}` : ''}
                    </p>
                  </div>
                </div>
                <span className="font-bold text-charcoal">
                  {formatCurrency(item.lineTotal)}
                </span>
              </div>
            ))}
          </div>
          <div className="space-y-1.5 border-t border-sand/40 bg-cream-light px-5 py-4 text-sm">
            <div className="flex justify-between text-charcoal/75">
              <span>Subtotal</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            {order.discountTotal > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Product Discounts</span>
                <span>-{formatCurrency(order.discountTotal)}</span>
              </div>
            )}
            <div className="flex justify-between text-charcoal/75">
              <span>Shipping</span>
              <span>{formatCurrency(order.shippingCost)}</span>
            </div>
            <div className="flex justify-between border-t border-sand/50 pt-2 font-bold text-forest">
              <span>Total</span>
              <span>{formatCurrency(order.totalAmount)}</span>
            </div>
          </div>
        </div>

        {/* Shipping & Tracking Timeline */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="luxury-card rounded-2xl p-5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-forest">
              Shipping Address
            </h3>
            <div className="mt-3 text-sm leading-relaxed text-charcoal/80">
              <p className="font-semibold text-charcoal">
                {order.shippingAddress?.fullName}
              </p>
              <p>{order.shippingAddress?.phone}</p>
              <p>{order.shippingAddress?.street}</p>
              <p>
                {order.shippingAddress?.city}
                {order.shippingAddress?.state
                  ? `, ${order.shippingAddress.state}`
                  : ''}{' '}
                {order.shippingAddress?.postalCode}
              </p>
              <p>{order.shippingAddress?.country}</p>
            </div>
          </div>

          <div className="luxury-card rounded-2xl p-5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-forest">
              Order Tracking
            </h3>
            <div className="mt-3 space-y-3">
              {(order.statusHistory || []).map((entry, idx) => (
                <div
                  key={idx}
                  className="border-l-2 border-forest/35 pl-3 text-xs"
                >
                  <p className="font-bold text-forest">{entry.status}</p>
                  {entry.note && (
                    <p className="text-charcoal/75">{entry.note}</p>
                  )}
                  <p className="text-charcoal/50">
                    {formatDateTime(entry.updatedAt)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default OrderDetails;
