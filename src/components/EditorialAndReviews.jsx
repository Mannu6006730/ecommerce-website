import { ArrowRight, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';

const REVIEWS = [
  {
    quote:
      'The Crimson Banarasi saree drape and zari finish exceeded expectations. Delivered to Jaipur in two days with crisp festive packaging.',
    author: 'Ananya Verma',
    city: 'Jaipur',
    item: 'Banarasi Katan Silk Saree',
  },
  {
    quote:
      'Picked up the Avenue Court Sneakers for everyday office wear. Super clean leather finish and genuinely comfortable right out of the box.',
    author: 'Rohan Malhotra',
    city: 'Bengaluru',
    item: 'Avenue Low-Top Sneakers',
  },
  {
    quote:
      'Fast checkout via UPI and genuine quality across categories—ordered both headphones and ethnic wear in a single bag seamlessly.',
    author: 'Meera Nair',
    city: 'Mumbai',
    item: 'Acoustic Pro ANC Headphones',
  },
];

export default function EditorialAndReviews() {
  const { setActiveCategory } = useStore();

  const jumpToCategory = (cat) => {
    setActiveCategory(cat);
    const el = document.getElementById('catalog-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <section className="editorial-split">
        <div className="container">
          <div className="editorial-grid">
            <div className="editorial-card">
              <div className="editorial-info">
                <span className="section-kicker" style={{ marginBottom: 0 }}>
                  Wedding &amp; Festive Edit
                </span>
                <h3>Handloom Silk &amp; Organza Weaves</h3>
                <p>
                  Explore Katan Banarasi, Kanjeevaram emerald zari, and pastel floral organza
                  drapes curated for timeless celebrations.
                </p>
                <div style={{ marginTop: 6 }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => jumpToCategory('Sarees & Ethnic')}
                  >
                    <span>Shop Sarees</span>
                    <ArrowRight size={15} />
                  </button>
                </div>
              </div>
              <div className="editorial-img">
                <img src="/images/saree-organza.jpg" alt="Handloom Silk & Organza Sarees" />
              </div>
            </div>

            <div className="editorial-card dark">
              <div className="editorial-info">
                <span
                  className="section-kicker"
                  style={{ marginBottom: 0, color: '#fde68a' }}
                >
                  Urban Footwear Drop
                </span>
                <h3>Leather Sneakers &amp; Suede Boots</h3>
                <p style={{ color: '#d0c9bf' }}>
                  Discover minimalist court silhouettes, cushioned runners, and Chelsea boots crafted
                  for everyday comfort and clean tailoring.
                </p>
                <div style={{ marginTop: 6 }}>
                  <button
                    type="button"
                    className="btn btn-accent"
                    onClick={() => jumpToCategory('Shoes & Footwear')}
                  >
                    <span>Shop Footwear</span>
                    <ArrowRight size={15} />
                  </button>
                </div>
              </div>
              <div className="editorial-img">
                <img src="/images/shoes-sneakers.jpg" alt="Urban Footwear Collection" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="testimonials-section">
        <div className="container">
          <div className="section-header">
            <div>
              <div className="section-kicker">Verified Buyers</div>
              <h2 className="section-title">Loved Across India</h2>
            </div>
          </div>

          <div className="testimonials-grid">
            {REVIEWS.map((rev) => (
              <article className="review-card" key={rev.author}>
                <div style={{ display: 'flex', gap: 3 }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} size={14} fill="#d97706" color="#d97706" />
                  ))}
                </div>
                <p className="review-quote">“{rev.quote}”</p>
                <div className="review-author">
                  <div>
                    <strong>{rev.author}</strong> •{' '}
                    <span style={{ color: 'var(--ink-subtle)' }}>{rev.city}</span>
                  </div>
                  <span style={{ color: 'var(--accent)', fontWeight: 600, fontSize: '0.75rem' }}>
                    {rev.item}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
