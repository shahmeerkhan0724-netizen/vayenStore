import { useCallback, useEffect, useState } from 'react';
import { Eye, ShieldAlert, UserCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../components/common/PageHeader';
import DataTable from '../components/common/DataTable';
import SearchInput from '../components/common/SearchInput';
import FilterDropdown from '../components/common/FilterDropdown';
import StatusBadge from '../components/common/StatusBadge';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import ErrorState from '../components/common/ErrorState';
import LoadingSpinner from '../components/common/LoadingSpinner';
import {
  getCustomersAdmin,
  updateCustomerStatus,
} from '../services/customerService';
import { getAllOrdersAdmin } from '../services/orderService';
import { getApiErrorMessage } from '../utils/errorHelpers';
import { formatCurrency, formatDate } from '../utils/formatters';

function Customers() {
  const [customers, setCustomers] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerOrders, setCustomerOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [statusTarget, setStatusTarget] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 15 };
      if (search.trim()) params.search = search.trim();
      const res = await getCustomersAdmin(params);
      setCustomers(res.customers || []);
      setMeta(res.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load customers'));
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) fetchCustomers();
    });
    return () => {
      cancelled = true;
    };
  }, [fetchCustomers]);

  const openCustomerModal = async (customer) => {
    setSelectedCustomer(customer);
    setCustomerOrders([]);
    setOrdersLoading(true);
    try {
      const { orders } = await getAllOrdersAdmin({
        search: customer.email,
        limit: 10,
      });
      setCustomerOrders(
        (orders || []).filter(
          (o) =>
            o.user?._id === customer._id || o.user?.email === customer.email
        )
      );
    } catch {
      setCustomerOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  };

  const handleConfirmToggle = async () => {
    if (!statusTarget) return;
    setUpdatingStatus(true);
    try {
      const updated = await updateCustomerStatus(
        statusTarget._id,
        !statusTarget.isActive
      );
      setCustomers((prev) =>
        prev.map((c) => (c._id === updated._id ? updated : c))
      );
      toast.success(
        updated.isActive ? 'Customer account activated' : 'Customer deactivated'
      );
      setStatusTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update customer status'));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const filteredCustomers = customers.filter((c) => {
    if (statusFilter === 'active') return c.isActive;
    if (statusFilter === 'inactive') return !c.isActive;
    return true;
  });

  const columns = [
    {
      key: 'name',
      label: 'Customer',
      render: (row) => (
        <div>
          <p className="font-semibold text-charcoal">{row.name}</p>
          <p className="text-xs text-charcoal/60">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'phone',
      label: 'Phone',
      render: (row) => (
        <span className="text-xs text-charcoal/75">{row.phone || '—'}</span>
      ),
    },
    {
      key: 'createdAt',
      label: 'Registered',
      render: (row) => (
        <span className="text-xs text-charcoal/75">
          {formatDate(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Account Status',
      render: (row) => (
        <StatusBadge status={row.isActive ? 'Active' : 'Inactive'} />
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
            onClick={() => openCustomerModal(row)}
            className="inline-flex items-center gap-1 rounded-lg border border-sand/80 px-2.5 py-1.5 text-xs font-semibold text-forest hover:bg-cream cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" />
            Details
          </button>
          <button
            type="button"
            onClick={() => setStatusTarget(row)}
            title={row.isActive ? 'Deactivate customer' : 'Activate customer'}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
              row.isActive
                ? 'border-red-200 text-red-700 hover:bg-red-50'
                : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
            }`}
          >
            {row.isActive ? (
              <>
                <ShieldAlert className="h-3.5 w-3.5" />
                Deactivate
              </>
            ) : (
              <>
                <UserCheck className="h-3.5 w-3.5" />
                Activate
              </>
            )}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer Directory"
        description="View registered customers, inspect order history, and manage account access."
      />

      <div className="admin-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
        <SearchInput
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Search by customer name or email..."
        />
        <FilterDropdown
          value={statusFilter}
          onChange={setStatusFilter}
          allLabel="All Account Statuses"
          options={[
            { value: 'active', label: 'Active Accounts' },
            { value: 'inactive', label: 'Inactive Accounts' },
          ]}
        />
      </div>

      {error ? (
        <ErrorState message={error} onRetry={fetchCustomers} />
      ) : (
        <DataTable
          columns={columns}
          data={filteredCustomers}
          loading={loading}
          emptyTitle="No customers found"
          emptyDescription="Registered customer accounts will appear here."
          pagination={meta}
          onPageChange={setPage}
        />
      )}

      <Modal
        isOpen={Boolean(selectedCustomer)}
        onClose={() => setSelectedCustomer(null)}
        title={selectedCustomer?.name || 'Customer Details'}
        subtitle={selectedCustomer?.email}
        size="lg"
      >
        {selectedCustomer && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 rounded-2xl bg-cream-light p-4 sm:grid-cols-3 text-xs">
              <div>
                <p className="font-semibold uppercase text-charcoal/55">Phone</p>
                <p className="mt-1 text-sm font-medium text-charcoal">
                  {selectedCustomer.phone || 'Not provided'}
                </p>
              </div>
              <div>
                <p className="font-semibold uppercase text-charcoal/55">Joined</p>
                <p className="mt-1 text-sm font-medium text-charcoal">
                  {formatDate(selectedCustomer.createdAt)}
                </p>
              </div>
              <div>
                <p className="font-semibold uppercase text-charcoal/55">Status</p>
                <div className="mt-1">
                  <StatusBadge
                    status={selectedCustomer.isActive ? 'Active' : 'Inactive'}
                  />
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-forest">
                Recent Orders ({customerOrders.length})
              </h3>
              {ordersLoading ? (
                <LoadingSpinner message="Loading customer orders..." />
              ) : customerOrders.length === 0 ? (
                <p className="mt-2 text-xs text-charcoal/65">
                  No orders found for this customer.
                </p>
              ) : (
                <div className="mt-3 divide-y divide-sand/40 rounded-xl border border-sand/50">
                  {customerOrders.map((ord) => (
                    <div
                      key={ord._id}
                      className="flex items-center justify-between px-4 py-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-forest">{ord.orderNumber}</p>
                        <p className="text-charcoal/60">{formatDate(ord.createdAt)}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-charcoal">
                          {formatCurrency(ord.totalAmount)}
                        </span>
                        <StatusBadge status={ord.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleConfirmToggle}
        loading={updatingStatus}
        variant={statusTarget?.isActive ? 'danger' : 'primary'}
        title={
          statusTarget?.isActive
            ? 'Deactivate Customer Account'
            : 'Activate Customer Account'
        }
        message={`Are you sure you want to ${
          statusTarget?.isActive ? 'deactivate' : 'activate'
        } ${statusTarget?.name}'s account?`}
        confirmLabel={statusTarget?.isActive ? 'Deactivate' : 'Activate'}
      />
    </div>
  );
}

export default Customers;
