import { Info, Shield, Store, User } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import StatusBadge from '../components/common/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import { formatDateTime } from '../utils/formatters';

function Settings() {
  const { admin } = useAuth();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Account & Store Settings"
        description="View your administrator profile and review backend-supported configuration boundaries."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Admin Profile Card */}
        <div className="admin-card p-6 space-y-5">
          <div className="flex items-center gap-2.5 border-b border-sand/40 pb-3">
            <User className="h-5 w-5 text-forest" />
            <h2 className="text-base font-bold text-forest">
              Administrator Profile
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
            <div>
              <p className="text-xs font-semibold uppercase text-charcoal/55">
                Full Name
              </p>
              <p className="mt-1 font-semibold text-charcoal">
                {admin?.name || '—'}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-charcoal/55">
                Email Address
              </p>
              <p className="mt-1 font-semibold text-charcoal">
                {admin?.email || '—'}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-charcoal/55">
                Role
              </p>
              <div className="mt-1">
                <StatusBadge status={admin?.role} />
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-charcoal/55">
                Account Status
              </p>
              <div className="mt-1">
                <StatusBadge status={admin?.isActive ? 'Active' : 'Inactive'} />
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-charcoal/55">
                Last Login
              </p>
              <p className="mt-1 text-xs text-charcoal/80">
                {formatDateTime(admin?.lastLoginAt)}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-charcoal/55">
                Created On
              </p>
              <p className="mt-1 text-xs text-charcoal/80">
                {formatDateTime(admin?.createdAt)}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-sand/70 bg-cream-light p-3.5 text-xs text-charcoal/80">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
            <p>
              Profile editing and password changes for administrators require
              dedicated <code className="font-mono">PATCH /api/v1/admin/profile</code>{' '}
              and <code className="font-mono">PATCH /api/v1/admin/change-password</code>{' '}
              backend endpoints before they can be persisted securely.
            </p>
          </div>
        </div>

        {/* Store & Shipping Configuration Notice */}
        <div className="admin-card p-6 space-y-5">
          <div className="flex items-center gap-2.5 border-b border-sand/40 pb-3">
            <Store className="h-5 w-5 text-forest" />
            <h2 className="text-base font-bold text-forest">
              Store & Shipping Configuration
            </h2>
          </div>

          <div className="space-y-3 text-sm text-charcoal/80">
            <div className="flex items-center justify-between rounded-xl bg-cream-light px-4 py-3">
              <span className="font-medium">Brand Name</span>
              <span className="font-bold text-forest">VAYEN STORE</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-cream-light px-4 py-3">
              <span className="font-medium">API Endpoint</span>
              <span className="font-mono text-xs text-charcoal/75">
                {import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1'}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-sand/70 bg-cream-light p-3.5 text-xs text-charcoal/80">
            <Shield className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
            <p>
              Shipping thresholds (<code className="font-mono">FREE_SHIPPING_THRESHOLD</code>,{' '}
              <code className="font-mono">FLAT_SHIPPING_FEE</code>), store contact
              information, and tax preferences are currently controlled server-side.
              A dedicated <code className="font-mono">/api/v1/admin/settings</code>{' '}
              API is required before modifying these values from the dashboard.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Settings;
