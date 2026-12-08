import { useCallback, useEffect, useState } from 'react';
import { Plus, ShieldAlert, UserCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../components/common/PageHeader';
import Button from '../components/common/Button';
import DataTable from '../components/common/DataTable';
import StatusBadge from '../components/common/StatusBadge';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import FormInput from '../components/common/FormInput';
import ErrorState from '../components/common/ErrorState';
import { useAuth } from '../hooks/useAuth';
import {
  createAdmin,
  listAdmins,
  updateAdminStatus,
} from '../services/authService';
import { getApiErrorMessage } from '../utils/errorHelpers';
import { formatDate } from '../utils/formatters';

function Admins() {
  const { admin: currentAdmin } = useAuth();
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [creating, setCreating] = useState(false);

  const [statusTarget, setStatusTarget] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const fetchAdmins = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await listAdmins();
      setAdmins(list || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load administrator accounts'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) fetchAdmins();
    });
    return () => {
      cancelled = true;
    };
  }, [fetchAdmins]);

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error('Name must be at least 2 characters');
      return;
    }
    if (password.length < 10 || !/(?=.*[A-Za-z])(?=.*\d)/.test(password)) {
      toast.error(
        'Admin password must be at least 10 characters and include letters and numbers'
      );
      return;
    }

    setCreating(true);
    try {
      await createAdmin({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        password,
      });
      toast.success('Admin account created successfully');
      setModalOpen(false);
      setName('');
      setEmail('');
      setPhone('');
      setPassword('');
      fetchAdmins();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to create admin account'));
    } finally {
      setCreating(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!statusTarget) return;
    setUpdatingStatus(true);
    try {
      const updated = await updateAdminStatus(
        statusTarget.id || statusTarget._id,
        !statusTarget.isActive
      );
      setAdmins((prev) =>
        prev.map((a) =>
          (a.id || a._id) === (updated.id || updated._id) ? updated : a
        )
      );
      toast.success(
        updated.isActive ? 'Admin account activated' : 'Admin account deactivated'
      );
      setStatusTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update admin status'));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Administrator',
      render: (row) => (
        <div>
          <p className="font-semibold text-charcoal">{row.name}</p>
          <p className="text-xs text-charcoal/60">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      label: 'Role',
      render: (row) => <StatusBadge status={row.role} />,
    },
    {
      key: 'lastLogin',
      label: 'Last Login',
      render: (row) => (
        <span className="text-xs text-charcoal/70">
          {row.lastLoginAt ? formatDate(row.lastLoginAt) : 'Never'}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <StatusBadge status={row.isActive ? 'Active' : 'Inactive'} />
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => {
        const rowId = row.id || row._id;
        const isSelf = rowId === currentAdmin?.id;
        const isSuper = row.role === 'superadmin';

        if (isSelf || isSuper) {
          return (
            <span className="text-xs text-charcoal/45">
              {isSelf ? 'Current Session' : 'Protected'}
            </span>
          );
        }

        return (
          <button
            type="button"
            onClick={() => setStatusTarget(row)}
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
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Staff Management"
        description="Superadmin-only workspace to provision and manage store administrators."
        actions={
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Administrator
          </Button>
        }
      />

      {error ? (
        <ErrorState message={error} onRetry={fetchAdmins} />
      ) : (
        <DataTable
          columns={columns}
          data={admins}
          rowKey={(row) => row.id || row._id}
          loading={loading}
          emptyTitle="No administrators found"
        />
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Admin Account"
        subtitle="New accounts are provisioned with the 'admin' role."
      >
        <form onSubmit={handleCreateAdmin} className="space-y-4">
          <FormInput
            label="Full Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Sara Ahmed"
          />
          <FormInput
            label="Email Address"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="sara@vayenstore.com"
          />
          <FormInput
            label="Phone (optional)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+1 555 0100"
          />
          <FormInput
            label="Temporary Password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hint="Minimum 10 characters with at least one letter and one number."
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
              disabled={creating}
            >
              Cancel
            </Button>
            <Button type="submit" loading={creating}>
              Create Admin
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleToggleStatus}
        loading={updatingStatus}
        variant={statusTarget?.isActive ? 'danger' : 'primary'}
        title={
          statusTarget?.isActive
            ? 'Deactivate Administrator'
            : 'Activate Administrator'
        }
        message={`Are you sure you want to ${
          statusTarget?.isActive ? 'deactivate' : 'activate'
        } ${statusTarget?.name}'s admin access?`}
        confirmLabel={statusTarget?.isActive ? 'Deactivate' : 'Activate'}
      />
    </div>
  );
}

export default Admins;
