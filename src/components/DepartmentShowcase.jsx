import { ArrowUpRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/initialCatalog';

const DEPT_VISUALS = {
  'Sarees & Ethnic': '/images/saree-banarasi.jpg',
  "Women's Accessories": '/images/acc-jhumka.jpg',
  'Shoes & Footwear': '/images/shoes-sneakers.jpg',
  'Watches & Bags': '/images/watch-classic.jpg',
  Electronics: '/images/tech-headphones.jpg',
  'Home & Living': '/images/home-lamp.jpg',
};

export default function DepartmentShowcase() {
  const { categories, products, activeCategory, setActiveCategory } = useStore();

  const handleSelectDept = (cat) => {
    setActiveCategory(cat);
    const el = document.getElementById('catalog-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="departments-section" aria-label="Shop by department">
      <div className="container">
        <div className="section-header">
          <div>
            <div className="section-kicker">Curated Departments</div>
            <h2 className="section-title">Shop by Category</h2>
            <p className="section-subtitle">
              Handpicked collections across ethnic weaves, footwear, accessories, and living.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => handleSelectDept('All')}
          >
            <span>View All ({products.length})</span>
            <ArrowUpRight size={15} />
          </button>
        </div>

        <div className="departments-grid">
          {categories.map((cat) => {
            const catProducts = products.filter((p) => p.category === cat);
            const prices = catProducts.map((p) => p.price);
            const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
            const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;
            const priceLabel =
              prices.length === 0
                ? 'Explore'
                : minPrice === maxPrice
                ? formatINR(minPrice)
                : `${formatINR(minPrice)} – ${formatINR(maxPrice)}`;

            const thumb =
              DEPT_VISUALS[cat] || catProducts[0]?.image || '/images/hero-banner.jpg';

            return (
              <button
                key={cat}
                type="button"
                className={`dept-card ${activeCategory === cat ? 'active' : ''}`}
                onClick={() => handleSelectDept(cat)}
              >
                <div className="dept-img">
                  <img src={thumb} alt={cat} loading="lazy" />
                </div>
                <div className="dept-meta">
                  <strong>{cat}</strong>
                  <span>
                    {catProducts.length} items • {priceLabel}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
