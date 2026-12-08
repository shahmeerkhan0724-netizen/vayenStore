import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, MapPin, Package, User } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import PageHeader from '../components/common/PageHeader';
import Button from '../components/common/Button';
import StatusBadge from '../components/common/StatusBadge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorState from '../components/common/ErrorState';
import ConfirmDialog from '../components/common/ConfirmDialog';
import FormInput from '../components/common/FormInput';
import {
  getOrderByIdAdmin,
  updateOrderStatusAdmin,
  updatePaymentStatusAdmin,
} from '../services/orderService';
import { getApiErrorMessage } from '../utils/errorHelpers';
import { formatCurrency, formatDateTime } from '../utils/formatters';

const VALID_TRANSITIONS = {
  Pending: ['Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
  Confirmed: ['Processing', 'Shipped', 'Delivered', 'Cancelled'],
  Processing: ['Shipped', 'Delivered', 'Cancelled'],
  Shipped: ['Delivered', 'Cancelled'],
  Delivered: [],
  Cancelled: [],
};

function OrderDetails() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [nextStatus, setNextStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  const [paymentStatus, setPaymentStatus] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [updatingPayment, setUpdatingPayment] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const doc = await getOrderByIdAdmin(id);
      setOrder(doc);
      setPaymentStatus(doc.paymentStatus || 'Pending');
      setTransactionId(doc.paymentInfo?.transactionId || '');
      const allowed = VALID_TRANSITIONS[doc.status] || [];
      setNextStatus(allowed[0] || '');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load order details'));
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

  const applyStatusUpdate = async (targetStatus) => {
    setUpdatingStatus(true);
    try {
      const updated = await updateOrderStatusAdmin(id, {
        status: targetStatus,
        note: statusNote.trim() || undefined,
      });
      setOrder(updated);
      setPaymentStatus(updated.paymentStatus);
      setStatusNote('');
      const allowed = VALID_TRANSITIONS[updated.status] || [];
      setNextStatus(allowed[0] || '');
      setConfirmCancelOpen(false);
      toast.success(`Order updated to ${updated.status}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update order status'));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleStatusSubmit = (e) => {
    e.preventDefault();
    if (!nextStatus) return;
    if (nextStatus === 'Cancelled') {
      setConfirmCancelOpen(true);
      return;
    }
    applyStatusUpdate(nextStatus);
  };

  const handlePaymentUpdate = async (e) => {
    e.preventDefault();
    if (
      order?.paymentMethod === 'ONLINE' &&
      paymentStatus === 'Paid' &&
      !transactionId.trim()
    ) {
      toast.error(
        'A verified gateway transaction ID is required before marking an online payment as Paid'
      );
      return;
    }

    setUpdatingPayment(true);
    try {
      const updated = await updatePaymentStatusAdmin(id, {
        paymentStatus,
        transactionId: transactionId.trim() || undefined,
      });
      setOrder(updated);
      toast.success('Payment status updated');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update payment status'));
    } finally {
      setUpdatingPayment(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading order details..." />;
  if (error) return <ErrorState message={error} onRetry={loadOrder} />;
  if (!order) return null;

  const allowedTransitions = VALID_TRANSITIONS[order.status] || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Order ${order.orderNumber}`}
        description={`Placed on ${formatDateTime(order.createdAt)}`}
        actions={
          <Link
            to="/orders"
            className="inline-flex items-center gap-2 rounded-xl border border-sand bg-pure-white px-4 py-2 text-xs font-semibold text-forest hover:bg-cream"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Orders
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left column: line items & history */}
        <div className="space-y-6 lg:col-span-2">
          <div className="admin-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-sand/40 px-6 py-4">
              <h2 className="text-base font-bold text-forest">Ordered Items</h2>
              <div className="flex items-center gap-2">
                <StatusBadge status={order.paymentMethod} />
                <StatusBadge status={order.paymentStatus} />
                <StatusBadge status={order.status} />
              </div>
            </div>

            <div className="divide-y divide-sand/35 px-6">
              {order.items?.map((item, idx) => (
                <div
                  key={`${item.product}-${idx}`}
                  className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-3.5">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-14 w-14 shrink-0 rounded-xl object-cover border border-sand/50"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-cream text-forest">
                        <Package className="h-5 w-5" />
                      </div>
                    )}
                    <div>
                      <p className="font-semibold text-charcoal">{item.name}</p>
                      <p className="text-xs text-charcoal/60">SKU: {item.sku}</p>
                      {(item.selectedSize || item.selectedColor) && (
                        <p className="mt-0.5 text-xs text-forest">
                          {[item.selectedSize, item.selectedColor]
                            .filter(Boolean)
                            .join(' • ')}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-sm font-semibold text-charcoal">
                      {formatCurrency(item.lineTotal)}
                    </p>
                    <p className="text-xs text-charcoal/60">
                      {item.quantity} × {formatCurrency(item.finalUnitPrice)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-sand/40 bg-cream-light/70 px-6 py-4 space-y-2 text-sm">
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
                <span>Shipping Cost</span>
                <span>{formatCurrency(order.shippingCost)}</span>
              </div>
              <div className="flex justify-between border-t border-sand/50 pt-2 text-base font-bold text-forest">
                <span>Final Total</span>
                <span>{formatCurrency(order.totalAmount)}</span>
              </div>
            </div>
          </div>

          {/* Order status history */}
          <div className="admin-card p-6">
            <h2 className="text-base font-bold text-forest">Status History</h2>
            <div className="mt-4 space-y-4">
              {(order.statusHistory || []).map((entry, idx) => (
                <div
                  key={idx}
                  className="flex items-start justify-between gap-4 border-l-2 border-forest/30 pl-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={entry.status} />
                      <span className="text-xs text-charcoal/60">
                        {entry.updatedBy?.name
                          ? `by ${entry.updatedBy.name} (${entry.updatedBy.role})`
                          : ''}
                      </span>
                    </div>
                    {entry.note && (
                      <p className="mt-1 text-xs text-charcoal/80">{entry.note}</p>
                    )}
                  </div>
                  <span className="shrink-0 text-xs text-charcoal/55">
                    {formatDateTime(entry.updatedAt)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right column: customer, address & actions */}
        <div className="space-y-6">
          <div className="admin-card p-5 space-y-3">
            <div className="flex items-center gap-2 text-forest">
              <User className="h-4 w-4" />
              <h3 className="text-sm font-bold uppercase tracking-wide">
                Customer
              </h3>
            </div>
            <div className="text-sm">
              <p className="font-semibold text-charcoal">
                {order.user?.name || 'Customer'}
              </p>
              <p className="text-xs text-charcoal/70">{order.user?.email}</p>
              {order.user?.phone && (
                <p className="text-xs text-charcoal/70">{order.user.phone}</p>
              )}
            </div>

            {order.customerNotes && (
              <div className="rounded-xl bg-cream p-3 text-xs text-charcoal/80">
                <span className="font-semibold text-forest">Customer Note: </span>
                {order.customerNotes}
              </div>
            )}
          </div>

          <div className="admin-card p-5 space-y-3">
            <div className="flex items-center gap-2 text-forest">
              <MapPin className="h-4 w-4" />
              <h3 className="text-sm font-bold uppercase tracking-wide">
                Shipping Address
              </h3>
            </div>
            <div className="text-xs leading-relaxed text-charcoal/80">
              <p className="text-sm font-semibold text-charcoal">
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

          {/* Fulfillment Status Update */}
          <div className="admin-card p-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-forest">
              Update Order Status
            </h3>
            {allowedTransitions.length === 0 ? (
              <p className="mt-2 text-xs text-charcoal/65">
                This order is in a final state ({order.status}) and cannot be
                transitioned further.
              </p>
            ) : (
              <form onSubmit={handleStatusSubmit} className="mt-4 space-y-3">
                <FormInput
                  label="Next Status"
                  as="select"
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                >
                  {allowedTransitions.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </FormInput>

                <FormInput
                  label="Note (optional)"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="e.g. Dispatched via courier"
                />

                <Button
                  type="submit"
                  fullWidth
                  variant={nextStatus === 'Cancelled' ? 'danger' : 'primary'}
                  loading={updatingStatus}
                >
                  Update Status
                </Button>
              </form>
            )}
          </div>

          {/* Payment Status Update */}
          <div className="admin-card p-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-forest">
              Payment Status
            </h3>
            <form onSubmit={handlePaymentUpdate} className="mt-4 space-y-3">
              <FormInput
                label="Payment Status"
                as="select"
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value)}
              >
                <option value="Pending">Pending</option>
                <option value="Paid">Paid</option>
                <option value="Failed">Failed</option>
                <option value="Refunded">Refunded</option>
              </FormInput>

              <FormInput
                label="Transaction Reference"
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                placeholder={
                  order.paymentMethod === 'ONLINE'
                    ? 'Required for online Paid confirmation'
                    : 'Optional COD receipt ID'
                }
              />

              <Button
                type="submit"
                variant="outline"
                fullWidth
                loading={updatingPayment}
              >
                Update Payment Status
              </Button>
            </form>
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmCancelOpen}
        onClose={() => setConfirmCancelOpen(false)}
        onConfirm={() => applyStatusUpdate('Cancelled')}
        loading={updatingStatus}
        title="Cancel Order"
        message="Cancelling this order will restore reserved product stock and cannot be undone. Proceed?"
        confirmLabel="Cancel Order"
      />
    </div>
  );
}

export default OrderDetails;
