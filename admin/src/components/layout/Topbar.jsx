import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  User,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';
import { useAuth } from '../../hooks/useAuth';

const ROUTE_TITLES = [
  { prefix: '/dashboard', title: 'Dashboard Overview' },
  { prefix: '/products/add', title: 'Add New Product' },
  { prefix: '/products/edit', title: 'Edit Product' },
  { prefix: '/products', title: 'Product Catalog' },
  { prefix: '/categories', title: 'Category Management' },
  { prefix: '/orders/', title: 'Order Details' },
  { prefix: '/orders', title: 'Order Management' },
  { prefix: '/customers', title: 'Customer Directory' },
  { prefix: '/inventory', title: 'Inventory Overview' },
  { prefix: '/analytics', title: 'Store Analytics' },
  { prefix: '/admins', title: 'Admin Staff Management' },
  { prefix: '/settings', title: 'Store & Account Settings' },
];

function Topbar({ collapsed, onToggleCollapse, onOpenMobile, onLogout }) {
  const { admin } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  const currentPage =
    ROUTE_TITLES.find((item) => location.pathname.startsWith(item.prefix))
      ?.title || 'VAYEN Admin';

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-sand/55 bg-pure-white/95 px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open menu"
          className="rounded-lg p-2 text-charcoal hover:bg-cream lg:hidden cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden rounded-lg p-2 text-charcoal/75 hover:bg-cream hover:text-forest lg:inline-flex cursor-pointer"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4.5 w-4.5" />
          ) : (
            <PanelLeftClose className="h-4.5 w-4.5" />
          )}
        </button>

        <div className="hidden sm:block">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-charcoal/50">
            VAYEN STORE Console
          </p>
          <h2 className="text-sm font-bold text-forest">{currentPage}</h2>
        </div>
      </div>

      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="flex items-center gap-2.5 rounded-xl border border-sand/60 bg-cream-light px-3 py-1.5 text-left hover:border-forest/40 cursor-pointer"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-forest text-xs font-bold text-pure-white uppercase">
            {admin?.name?.slice(0, 2) || <User className="h-4 w-4" />}
          </div>
          <div className="hidden text-left sm:block">
            <p className="text-xs font-semibold text-charcoal leading-tight">
              {admin?.name || 'Administrator'}
            </p>
            <p className="text-[11px] text-charcoal/60 leading-tight">
              {admin?.role}
            </p>
          </div>
          <ChevronDown className="h-4 w-4 text-charcoal/60" />
        </button>

        {menuOpen && (
          <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-sand/60 bg-pure-white p-2 shadow-xl">
            <div className="border-b border-sand/40 px-3 py-2.5">
              <p className="truncate text-sm font-semibold text-charcoal">
                {admin?.name}
              </p>
              <p className="truncate text-xs text-charcoal/65">{admin?.email}</p>
              <div className="mt-2">
                <StatusBadge status={admin?.role} />
              </div>
            </div>
            <div className="mt-1 space-y-0.5">
              <Link
                to="/settings"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-charcoal hover:bg-cream"
              >
                <Settings className="h-4 w-4 text-forest" />
                Account & Settings
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onLogout();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

export default Topbar;
