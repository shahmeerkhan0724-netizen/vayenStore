import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import BrandLogo from '../common/BrandLogo';
import Container from './Container';
import { getActiveCategories } from '../../services/categoryService';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { formatCurrency } from '../../utils/formatters';

function Header() {
  const { isAuthenticated, user } = useAuth();
  const { itemCount, freeThreshold } = useCart();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const catRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(async () => {
      try {
        const list = await getActiveCategories();
        if (!cancelled) setCategories(list || []);
      } catch {
        // Keep navigation functional even if categories fail to load
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (catRef.current && !catRef.current.contains(e.target)) {
        setCatMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium tracking-wide transition ${
      isActive ? 'text-forest font-semibold' : 'text-charcoal/80 hover:text-forest'
    }`;

  return (
    <div className="sticky top-0 z-40">
      {/* Announcement Bar */}
      <div className="bg-forest text-pure-white">
        <Container className="flex h-9 items-center justify-center text-center text-[11px] font-medium tracking-[0.14em] uppercase sm:text-xs">
          <span>
            VAYEN STORE • Complimentary shipping on orders over{' '}
            {formatCurrency(freeThreshold)}
          </span>
        </Container>
      </div>

      {/* Main Header */}
      <header className="border-b border-sand/55 bg-pure-white/95 backdrop-blur-md">
        <Container className="flex h-18 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-charcoal hover:bg-cream lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <BrandLogo size="md" />
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-8 lg:flex" aria-label="Main navigation">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/shop" className={navLinkClass}>
              Shop
            </NavLink>

            <div className="relative" ref={catRef}>
              <button
                type="button"
                onClick={() => setCatMenuOpen((prev) => !prev)}
                aria-expanded={catMenuOpen}
                className="inline-flex items-center gap-1 text-sm font-medium tracking-wide text-charcoal/80 hover:text-forest cursor-pointer"
              >
                Categories
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${
                    catMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {catMenuOpen && (
                <div className="absolute left-0 mt-3 w-64 rounded-2xl border border-sand/60 bg-pure-white p-2 shadow-xl">
                  {categories.length === 0 ? (
                    <Link
                      to="/shop"
                      onClick={() => setCatMenuOpen(false)}
                      className="block rounded-xl px-3.5 py-2.5 text-sm text-charcoal/75 hover:bg-cream"
                    >
                      Browse All Products
                    </Link>
                  ) : (
                    <div className="max-h-72 overflow-y-auto space-y-0.5">
                      {categories.map((cat) => (
                        <Link
                          key={cat._id}
                          to={`/category/${cat.slug}`}
                          onClick={() => setCatMenuOpen(false)}
                          className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-charcoal hover:bg-cream hover:text-forest"
                        >
                          <span>{cat.name}</span>
                          <span className="text-xs text-charcoal/40">→</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Search products"
              className="rounded-xl p-2 text-charcoal/80 hover:bg-cream hover:text-forest cursor-pointer"
            >
              <Search className="h-5 w-5" />
            </button>

            <Link
              to={isAuthenticated ? '/account' : '/login'}
              aria-label={isAuthenticated ? 'Customer account' : 'Sign in'}
              className="inline-flex items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-medium text-charcoal/85 hover:bg-cream hover:text-forest"
            >
              <User className="h-5 w-5" />
              <span className="hidden md:inline max-w-[100px] truncate">
                {isAuthenticated ? user?.name?.split(' ')[0] || 'Account' : 'Sign In'}
              </span>
            </Link>

            <Link
              to="/cart"
              aria-label={`Shopping bag with ${itemCount} items`}
              className="relative inline-flex items-center gap-1.5 rounded-xl bg-cream px-3 py-2 text-sm font-semibold text-forest hover:bg-sand/45"
            >
              <ShoppingBag className="h-4.5 w-4.5" />
              <span className="tabular-nums">{itemCount}</span>
            </Link>
          </div>
        </Container>

        {/* Expandable Desktop/Tablet Search Bar */}
        {searchOpen && (
          <div className="border-t border-sand/40 bg-cream-light py-3">
            <Container>
              <form
                onSubmit={handleSearchSubmit}
                className="mx-auto flex max-w-2xl items-center gap-2"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/45" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search VAYEN STORE essentials..."
                    autoFocus
                    className="w-full rounded-xl border border-sand bg-pure-white py-2.5 pl-10 pr-4 text-sm text-charcoal placeholder:text-charcoal/45 focus:border-forest focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-forest px-5 py-2.5 text-sm font-semibold text-pure-white hover:bg-forest-dark cursor-pointer"
                >
                  Search
                </button>
              </form>
            </Container>
          </div>
        )}
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-charcoal/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col bg-pure-white shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-sand/45 px-5">
              <BrandLogo size="sm" to="/" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-charcoal/70 hover:bg-cream cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              <form onSubmit={handleSearchSubmit} className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/45" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search products..."
                  className="w-full rounded-xl border border-sand bg-cream-light py-2.5 pl-9 pr-3 text-sm focus:border-forest focus:outline-none"
                />
              </form>

              <nav className="space-y-1">
                <Link
                  to="/"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-xl px-3.5 py-2.5 text-sm font-semibold text-charcoal hover:bg-cream"
                >
                  Home
                </Link>
                <Link
                  to="/shop"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-xl px-3.5 py-2.5 text-sm font-semibold text-charcoal hover:bg-cream"
                >
                  Shop All
                </Link>
                <Link
                  to="/cart"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-xl px-3.5 py-2.5 text-sm font-semibold text-charcoal hover:bg-cream"
                >
                  Shopping Bag ({itemCount})
                </Link>
                <Link
                  to={isAuthenticated ? '/account' : '/login'}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-xl px-3.5 py-2.5 text-sm font-semibold text-charcoal hover:bg-cream"
                >
                  {isAuthenticated ? 'My Account' : 'Sign In / Register'}
                </Link>
              </nav>

              {categories.length > 0 && (
                <div>
                  <p className="px-3.5 text-xs font-bold uppercase tracking-wider text-charcoal/50">
                    Categories
                  </p>
                  <div className="mt-2 space-y-1">
                    {categories.map((cat) => (
                      <Link
                        key={cat._id}
                        to={`/category/${cat.slug}`}
                        onClick={() => setMobileOpen(false)}
                        className="block rounded-xl px-3.5 py-2 text-sm text-charcoal/85 hover:bg-cream hover:text-forest"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Header;
