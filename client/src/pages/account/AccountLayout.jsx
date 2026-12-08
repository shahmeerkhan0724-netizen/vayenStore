import { useState } from 'react';
import { LogOut, MailCheck, Package, ShieldAlert, User } from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Container from '../../components/layout/Container';
import { useAuth } from '../../hooks/useAuth';
import { resendVerification } from '../../services/authService';
import { getApiErrorMessage } from '../../utils/errorHelpers';

function AccountLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [resending, setResending] = useState(false);

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out');
    navigate('/', { replace: true });
  };

  const handleResendVerification = async () => {
    setResending(true);
    try {
      const res = await resendVerification();
      toast.success('Verification token issued');
      if (res.data?.verificationToken) {
        navigate(`/verify-email/${res.data.verificationToken}`);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to issue verification token'));
    } finally {
      setResending(false);
    }
  };

  const linkClass = ({ isActive }) =>
    `flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
      isActive
        ? 'bg-forest text-pure-white'
        : 'text-charcoal/80 hover:bg-cream hover:text-forest'
    }`;

  return (
    <Container className="py-10 sm:py-14">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-sage">
            Customer Account
          </p>
          <h1 className="mt-1 text-3xl font-bold text-forest">
            Hello, {user?.name || 'Customer'}
          </h1>
        </div>

        {user?.isVerified ? (
          <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            <MailCheck className="h-3.5 w-3.5" />
            Verified Account
          </span>
        ) : (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
            <ShieldAlert className="h-4 w-4 text-amber-700" />
            <span>Email not verified yet.</span>
            <button
              type="button"
              disabled={resending}
              onClick={handleResendVerification}
              className="font-bold text-forest underline cursor-pointer disabled:opacity-50"
            >
              {resending ? 'Sending...' : 'Verify Now'}
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <nav className="luxury-card space-y-1 rounded-2xl p-3">
            <NavLink to="/account/profile" className={linkClass}>
              <User className="h-4 w-4" />
              Profile & Security
            </NavLink>
            <NavLink to="/account/orders" className={linkClass}>
              <Package className="h-4 w-4" />
              Order History
            </NavLink>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </nav>
        </aside>

        <div className="lg:col-span-9">
          <Outlet />
        </div>
      </div>
    </Container>
  );
}

export default AccountLayout;
