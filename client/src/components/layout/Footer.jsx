import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from '../common/BrandLogo';
import Container from './Container';
import { getActiveCategories } from '../../services/categoryService';

function Footer() {
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(async () => {
      try {
        const list = await getActiveCategories();
        if (!cancelled) setCategories((list || []).slice(0, 6));
      } catch {
        // Omit category links if unavailable
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <footer className="border-t border-sand/40 bg-forest text-pure-white">
      <Container className="py-14">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <BrandLogo size="md" variant="light" />
            <p className="max-w-xs text-sm leading-relaxed text-pure-white/75">
              VAYEN STORE brings together considered design, enduring materials,
              and effortless everyday essentials.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-sand">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-pure-white/80">
              <li>
                <Link to="/" className="hover:text-sand">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/shop" className="hover:text-sand">
                  Shop All
                </Link>
              </li>
              <li>
                <Link to="/shop?featured=true" className="hover:text-sand">
                  Featured Collection
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-sand">
                  Shopping Bag
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-sand">
              Categories
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-pure-white/80">
              {categories.length === 0 ? (
                <li>
                  <Link to="/shop" className="hover:text-sand">
                    All Collections
                  </Link>
                </li>
              ) : (
                categories.map((cat) => (
                  <li key={cat._id}>
                    <Link
                      to={`/category/${cat.slug}`}
                      className="hover:text-sand"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-sand">
              Customer Care
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-pure-white/80">
              <li>
                <Link to="/account" className="hover:text-sand">
                  My Account
                </Link>
              </li>
              <li>
                <Link to="/account/orders" className="hover:text-sand">
                  Order History & Tracking
                </Link>
              </li>
              <li>
                <Link to="/checkout" className="hover:text-sand">
                  Checkout
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-sand">
                  Customer Sign In
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-pure-white/12 pt-8 text-xs text-pure-white/60 sm:flex-row">
          <p>© {new Date().getFullYear()} VAYEN STORE. All rights reserved.</p>
          <p>Curated Modern Essentials</p>
        </div>
      </Container>
    </footer>
  );
}

export default Footer;
