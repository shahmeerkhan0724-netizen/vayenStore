import {
  BarChart3,
  Boxes,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import BrandLogo from '../common/BrandLogo';
import { useAuth } from '../../hooks/useAuth';

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Products', to: '/products', icon: Package },
  { label: 'Categories', to: '/categories', icon: FolderTree },
  { label: 'Orders', to: '/orders', icon: ShoppingBag },
  { label: 'Customers', to: '/customers', icon: Users },
  { label: 'Inventory', to: '/inventory', icon: Boxes },
  { label: 'Analytics', to: '/analytics', icon: BarChart3 },
  {
    label: 'Admin Staff',
    to: '/admins',
    icon: ShieldCheck,
    roles: ['superadmin'],
  },
  { label: 'Settings', to: '/settings', icon: Settings },
];

function Sidebar({ collapsed, mobileOpen, onCloseMobile, onLogout }) {
  const { admin } = useAuth();

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.roles || item.roles.includes(admin?.role)
  );

  const navContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-forest text-pure-white">
      <div className="flex h-16 items-center justify-between border-b border-pure-white/10 px-4">
        <BrandLogo
          size="sm"
          variant="light"
          collapsed={!isMobile && collapsed}
        />
        {isMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-pure-white/80 hover:bg-pure-white/10 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Admin Navigation">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={isMobile ? onCloseMobile : undefined}
              title={!isMobile && collapsed ? item.label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-sand text-charcoal shadow-xs font-semibold'
                    : 'text-pure-white/80 hover:bg-pure-white/10 hover:text-pure-white'
                } ${!isMobile && collapsed ? 'justify-center px-2' : ''}`
              }
            >
              <Icon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
              {(isMobile || !collapsed) && (
                <span className="truncate">{item.label}</span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-pure-white/10 p-3">
        <button
          type="button"
          onClick={onLogout}
          title={!isMobile && collapsed ? 'Logout' : undefined}
          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-pure-white/80 hover:bg-red-500/20 hover:text-pure-white cursor-pointer ${
            !isMobile && collapsed ? 'justify-center px-2' : ''
          }`}
        >
          <LogOut className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
          {(isMobile || !collapsed) && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden shrink-0 transition-all duration-200 lg:block ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{navContent(false)}</div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-charcoal/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-68 max-w-[82vw] shadow-2xl">
            {navContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}

export default Sidebar;
