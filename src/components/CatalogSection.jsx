import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductCard from './ProductCard';

const PRICE_FILTERS = [
  { value: 'all', label: 'All Prices' },
  { value: 'under3000', label: 'Under ₹3,000' },
  { value: '3000to5000', label: '₹3,000 – ₹5,000' },
  { value: 'above5000', label: 'Above ₹5,000' },
];

export default function CatalogSection() {
  const {
    products,
    categories,
    filteredProducts,
    activeCategory,
    setActiveCategory,
    searchQuery,
    sortBy,
    setSortBy,
    maxPrice,
    setMaxPrice,
    minRating,
    setMinRating,
    resetAllFilters,
  } = useStore();

  const getCategoryCount = (cat) => {
    if (cat === 'All') return products.length;
    return products.filter((p) => p.category === cat).length;
  };

  const hasActiveFilters =
    activeCategory !== 'All' ||
    Boolean(searchQuery) ||
    maxPrice !== 'all' ||
    minRating !== 'all' ||
    sortBy !== 'featured';

  return (
    <section className="catalog-section" id="catalog-section">
      <div className="container">
        <div className="section-header">
          <div>
            <div className="section-kicker">Explore Storefront</div>
            <h2 className="section-title">Curated Product Catalog</h2>
            <p className="section-subtitle">
              Filter by department, budget, or rating — or publish custom listings live.
            </p>
          </div>
          {hasActiveFilters && (
            <button type="button" className="btn btn-outline" onClick={resetAllFilters}>
              <RotateCcw size={15} />
              <span>Reset All Filters</span>
            </button>
          )}
        </div>

        <div className="catalog-layout">
          {/* Left Filter Sidebar */}
          <aside className="filter-sidebar" aria-label="Catalog filters">
            <div>
              <h3 className="filter-group-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <SlidersHorizontal size={13} />
                <span>Department</span>
              </h3>
              <div className="filter-radio-list">
                {['All', ...categories].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`filter-opt-btn ${activeCategory === cat ? 'active' : ''}`}
                    onClick={() => setActiveCategory(cat)}
                  >
                    <span>{cat}</span>
                    <span className="filter-opt-count">{getCategoryCount(cat)}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-divider" />

            <div>
              <h3 className="filter-group-title">Price Range</h3>
              <div className="filter-radio-list">
                {PRICE_FILTERS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`filter-opt-btn ${maxPrice === opt.value ? 'active' : ''}`}
                    onClick={() => setMaxPrice(opt.value)}
                  >
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-divider" />

            <div>
              <h3 className="filter-group-title">Customer Rating</h3>
              <div className="filter-radio-list">
                <button
                  type="button"
                  className={`filter-opt-btn ${minRating === 'all' ? 'active' : ''}`}
                  onClick={() => setMinRating('all')}
                >
                  <span>All Ratings</span>
                </button>
                <button
                  type="button"
                  className={`filter-opt-btn ${minRating === '4.8' ? 'active' : ''}`}
                  onClick={() => setMinRating('4.8')}
                >
                  <span>4.8★ &amp; Above</span>
                </button>
              </div>
            </div>
          </aside>

          {/* Main Product Area */}
          <div>
            <div className="catalog-toolbar">
              <div className="filter-meta">
                Showing <strong>{filteredProducts.length}</strong> of {products.length} products
                {activeCategory !== 'All' ? ` • ${activeCategory}` : ''}
                {searchQuery ? ` • "${searchQuery}"` : ''}
              </div>

              <select
                className="select-input"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort products"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Customer Rating</option>
              </select>
            </div>

            {filteredProducts.length > 0 ? (
              <div className="product-grid">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <h3 style={{ margin: '0 0 8px' }}>No matching products found</h3>
                <p style={{ margin: '0 0 18px', color: 'var(--ink-muted)' }}>
                  Try clearing your active filters or searching another keyword.
                </p>
                <button type="button" className="btn btn-outline" onClick={resetAllFilters}>
                  Reset Filters
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
