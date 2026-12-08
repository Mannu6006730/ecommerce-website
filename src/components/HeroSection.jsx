import { useMemo, useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/initialCatalog';

export default function HeroSection() {
  const { products, setActiveCategory } = useStore();
  const [activeSlide, setActiveSlide] = useState(0);

  const campaigns = useMemo(() => {
    const getCatMin = (cat, fallback) => {
      const items = products.filter((p) => p.category === cat);
      return items.length > 0 ? Math.min(...items.map((p) => p.price)) : fallback;
    };

    return [
      {
        id: 'all',
        kicker: 'Flagship Multi-Category Store',
        title: 'Crafted Sarees, Modern Footwear & Everyday Tech.',
        subtitle:
          'Shop heritage weaves, studio leather sneakers, precision watches, and living essentials curated for modern Indian homes.',
        image: '/images/hero-banner.jpg',
        spotlightTitle: 'Curated Lifestyle Edit',
        spotlightSub: `${products.length} Live Products`,
        ctaLabel: 'Explore Collection',
        categoryTarget: 'All',
      },
      {
        id: 'sarees',
        kicker: '01 • Festive Heritage Loom',
        title: 'Timeless Kanjeevaram & Banarasi Silks.',
        subtitle:
          'Luminous mulberry & Katan weaves finished with antique gold zari — tailored for weddings, festivities, and heirloom wardrobes.',
        image: '/images/saree-kanjeevaram.jpg',
        spotlightTitle: 'Sarees & Ethnic Edit',
        spotlightSub: `Starting ${formatINR(getCatMin('Sarees & Ethnic', 3299))}`,
        ctaLabel: 'Shop Sarees & Ethnic',
        categoryTarget: 'Sarees & Ethnic',
      },
      {
        id: 'shoes',
        kicker: '02 • Urban Footwear Studio',
        title: 'Court Sneakers & Suede Chelsea Boots.',
        subtitle:
          'Full-grain leather sneakers, cushioned aero runners, and water-repellent suede boots engineered for effortless daily movement.',
        image: '/images/shoes-chelsea.jpg',
        spotlightTitle: 'Footwear Collection',
        spotlightSub: `Starting ${formatINR(getCatMin('Shoes & Footwear', 2799))}`,
        ctaLabel: 'Shop Shoes & Footwear',
        categoryTarget: 'Shoes & Footwear',
      },
    ];
  }, [products]);

  const slide = campaigns[activeSlide];

  const scrollToCatalog = (cat) => {
    setActiveCategory(cat);
    const el = document.getElementById('catalog-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="hero">
      <div className="container">
        <div className="hero-frame">
          <div className="hero-content">
            <div>
              <div className="hero-eyebrow">
                <Sparkles size={14} />
                <span>{slide.kicker}</span>
              </div>

              <h1 className="hero-title">{slide.title}</h1>
              <p className="hero-subtitle">{slide.subtitle}</p>

              <div className="hero-ctas">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => scrollToCatalog(slide.categoryTarget)}
                >
                  <span>{slide.ctaLabel}</span>
                  <ArrowRight size={16} />
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => scrollToCatalog('Sarees & Ethnic')}
                >
                  <span>Shop Sarees</span>
                </button>
              </div>
            </div>

            <div className="hero-slides-nav" role="tablist" aria-label="Featured campaigns">
              {campaigns.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={activeSlide === idx}
                  className={`hero-slide-tab ${activeSlide === idx ? 'active' : ''}`}
                  onClick={() => setActiveSlide(idx)}
                >
                  <span>0{idx + 1}</span>
                  <strong>{item.id === 'all' ? 'All Essentials' : item.categoryTarget}</strong>
                </button>
              ))}
            </div>
          </div>

          <div className="hero-media">
            <img src={slide.image} alt={slide.title} />
            <div className="hero-spotlight-card">
              <div>
                <strong>{slide.spotlightTitle}</strong>
                <span>{slide.spotlightSub}</span>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                style={{ padding: '7px 14px', fontSize: '0.78rem' }}
                onClick={() => scrollToCatalog(slide.categoryTarget)}
              >
                Shop
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
