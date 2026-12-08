import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Heart,
  LogOut,
  Package,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/initialCatalog';

export default function Navbar() {
  const {
    products,
    categories,
    activeCategory,
    setActiveCategory,
    searchQuery,
    setSearchQuery,
    cartCount,
    wishlist,
    orders,
    user,
    logout,
    storeSettings,
    setSelectedProduct,
    setIsCartOpen,
    setIsWishlistOpen,
    setIsOrdersOpen,
    setIsAuthOpen,
    resetAllFilters,
  } = useStore();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const searchWrapRef = useRef(null);

  const firstCoupon = (storeSettings.coupons || []).find((c) => c.active !== false);

  // Instant search matches across entire catalog regardless of current category tab
  const instantMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.brand || '').toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
    );
  }, [products, searchQuery]);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const handleSelectCat = (cat) => {
    setActiveCategory(cat);
    const el = document.getElementById('catalog-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setDropdownOpen(false);
    setActiveCategory('All');
    const el = document.getElementById('catalog-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <div className="announcement-bar">
        <div className="container announcement-inner">
          <div className="announcement-left">
            <span>{storeSettings.announcementText}</span>
            {firstCoupon && (
              <span className="announcement-pill">
                CODE: {firstCoupon.code} ({firstCoupon.discountPercent}% OFF)
              </span>
            )}
          </div>
          <div className="announcement-links">
            <button type="button" onClick={() => setIsOrdersOpen(true)}>
              Track Orders
            </button>
            <button type="button" onClick={() => setIsAuthOpen(true)}>
              {user ? `Hi, ${user.name.split(' ')[0]}` : 'Customer Login'}
            </button>
          </div>
        </div>
      </div>

      <header className="navbar">
        <div className="container">
          <div className="navbar-top">
            <button
              type="button"
              className="brand"
              onClick={() => {
                resetAllFilters();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-label="Go to S.A Shraddha Enterprises Home"
            >
              <span className="brand-mark">SA</span>
              <span className="brand-text">
                <span className="brand-name">S.A Shraddha Enterprises</span>
                <span className="brand-sub">Curated Marketplace</span>
              </span>
            </button>

            <form
              className="nav-search"
              ref={searchWrapRef}
              onSubmit={handleSearchSubmit}
              role="search"
            >
              <Search size={16} className="nav-search-icon" />
              <input
                type="text"
                placeholder="Search sarees, jhumke, shoes, watches..."
                value={searchQuery}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setDropdownOpen(true);
                }}
                aria-label="Search products"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="nav-search-clear"
                  onClick={() => {
                    setSearchQuery('');
                    setDropdownOpen(false);
                  }}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
              <button type="submit" className="nav-search-btn" aria-label="Search">
                <Search size={13} />
                <span>Search</span>
              </button>

              {dropdownOpen && searchQuery.trim().length > 0 && (
                <div className="search-dropdown">
                  {instantMatches.length === 0 ? (
                    <div style={{ padding: '14px 16px', fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
                      No products matching “{searchQuery}”.
                    </div>
                  ) : (
                    <>
                      {instantMatches.slice(0, 5).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className="search-dropdown-item"
                          onClick={() => {
                            setDropdownOpen(false);
                            setSelectedProduct(item);
                          }}
                        >
                          <img src={item.image} alt={item.title} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <strong
                              style={{
                                display: 'block',
                                fontSize: '0.86rem',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {item.title}
                            </strong>
                            <span style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                              {item.category} • {item.brand}
                            </span>
                          </div>
                          <strong style={{ fontSize: '0.86rem' }}>
                            {formatINR(item.price)}
                          </strong>
                        </button>
                      ))}
                      <button
                        type="submit"
                        className="search-dropdown-footer"
                      >
                        View all {instantMatches.length} result{instantMatches.length === 1 ? '' : 's'} in Catalog →
                      </button>
                    </>
                  )}
                </div>
              )}
            </form>

            <div className="nav-actions">
              {user ? (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={logout}
                  title={`Signed in as ${user.email} (click to sign out)`}
                >
                  <User size={16} />
                  <span>{user.name.split(' ')[0]}</span>
                  <LogOut size={14} />
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setIsAuthOpen(true)}
                >
                  <User size={16} />
                  <span>Sign In</span>
                </button>
              )}

              <button
                type="button"
                className="icon-btn"
                onClick={() => setIsOrdersOpen(true)}
                aria-label="Orders"
                title="My Orders"
              >
                <Package size={18} />
                {orders.length > 0 && <span className="badge-count">{orders.length}</span>}
              </button>

              <button
                type="button"
                className="icon-btn"
                onClick={() => setIsWishlistOpen(true)}
                aria-label="Wishlist"
                title="Saved Items"
              >
                <Heart size={18} />
                {wishlist.length > 0 && <span className="badge-count">{wishlist.length}</span>}
              </button>

              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setIsCartOpen(true)}
                aria-label="Shopping Bag"
              >
                <ShoppingBag size={17} />
                <span>Bag ({cartCount})</span>
              </button>
            </div>
          </div>

          <nav className="navbar-cats" aria-label="Department links">
            <div className="nav-cat-links">
              {['All', ...categories].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`nav-cat-link ${activeCategory === cat ? 'active' : ''}`}
                  onClick={() => handleSelectCat(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
            {firstCoupon && (
              <span className="nav-promo-hint">
                Festive Edit Live • {firstCoupon.discountPercent}% off with {firstCoupon.code}
              </span>
            )}
          </nav>
        </div>
      </header>
    </>
  );
}
