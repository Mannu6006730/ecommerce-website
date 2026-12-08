import { useState } from 'react';
import { useStore } from '../context/StoreContext';

export default function Footer() {
  const {
    categories,
    storeSettings,
    setActiveCategory,
    setIsCartOpen,
    setIsOrdersOpen,
    showToast,
  } = useStore();
  const [email, setEmail] = useState('');

  const jumpToCategory = (cat) => {
    setActiveCategory(cat);
    const el = document.getElementById('catalog-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    showToast(`Subscribed ${email.trim()} for early drop alerts!`);
    setEmail('');
  };

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-top-newsletter">
          <div>
            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.85rem', margin: '0 0 4px', color: '#fff' }}>
              Join the S.A Shraddha Enterprises Insider List
            </h3>
            <p style={{ margin: 0, color: '#b5aea3', fontSize: '0.88rem' }}>
              Get early access to festive saree drops, footwear releases, and exclusive promo codes.
            </p>
          </div>
          <form className="newsletter-form" onSubmit={handleSubscribe}>
            <input
              type="email"
              required
              placeholder="Enter your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-label="Email for newsletter"
            />
            <button type="submit" className="btn btn-accent">
              Subscribe
            </button>
          </form>
        </div>

        <div className="footer-grid">
          <div>
            <div className="brand" style={{ marginBottom: 12 }}>
              <span className="brand-mark" style={{ background: '#faf8f4', color: '#181614' }}>
                SA
              </span>
              <span className="brand-text">
                <span className="brand-name" style={{ color: '#fff' }}>
                  S.A Shraddha Enterprises
                </span>
                <span className="brand-sub" style={{ color: '#9e968b' }}>
                  Curated Marketplace
                </span>
              </span>
            </div>
            <p style={{ margin: 0, color: '#b5aea3', fontSize: '0.86rem', maxWidth: 320 }}>
              Full-stack MERN storefront for ethnic sarees, footwear, watches, electronics, and
              home living essentials.
            </p>
          </div>

          <div>
            <h4>Departments</h4>
            <ul>
              {categories.slice(0, 5).map((cat) => (
                <li key={cat}>
                  <button type="button" onClick={() => jumpToCategory(cat)}>
                    {cat}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4>Customer Care</h4>
            <ul>
              <li>
                <button type="button" onClick={() => setIsOrdersOpen(true)}>
                  Track Your Order
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setIsCartOpen(true)}>
                  Shopping Bag
                </button>
              </li>
              <li>
                <button type="button" onClick={() => jumpToCategory('All')}>
                  All Products
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4>Active Offers</h4>
            <ul>
              {(storeSettings.coupons || [])
                .filter((c) => c.active !== false)
                .map((cp) => (
                  <li key={cp.code}>
                    <span style={{ fontSize: '0.85rem', color: '#d9d3c9' }}>
                      <strong>{cp.code}</strong> — {cp.discountPercent}% off
                    </span>
                  </li>
                ))}
              <li>
                <span style={{ fontSize: '0.84rem', color: '#9e968b' }}>
                  Mon–Sat • 10am – 7pm IST
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} S.A Shraddha Enterprises. All rights reserved.</span>
          <div className="payment-pills">
            <span className="payment-pill">UPI</span>
            <span className="payment-pill">VISA</span>
            <span className="payment-pill">MASTERCARD</span>
            <span className="payment-pill">RUPAY</span>
            <span className="payment-pill">COD</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
