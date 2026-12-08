import { RefreshCw, ShieldCheck, Sparkles, Truck } from 'lucide-react';

const TRUST_ITEMS = [
  {
    icon: Truck,
    title: 'Free Express Delivery',
    desc: 'On all orders above ₹1,999 pan-India',
  },
  {
    icon: RefreshCw,
    title: '7-Day Easy Returns',
    desc: 'Hassle-free size & style exchanges',
  },
  {
    icon: ShieldCheck,
    title: '100% Secure Checkout',
    desc: 'UPI, Cards, NetBanking & COD ready',
  },
  {
    icon: Sparkles,
    title: 'Dynamic Catalog Ready',
    desc: 'Add any category or product in seconds',
  },
];

export default function TrustStrip() {
  return (
    <section className="trust-strip" aria-label="Store highlights">
      <div className="container">
        <div className="trust-grid">
          {TRUST_ITEMS.map(({ icon: Icon, title, desc }) => (
            <div className="trust-item" key={title}>
              <div className="trust-icon">
                <Icon size={18} />
              </div>
              <div>
                <strong>{title}</strong>
                <span>{desc}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

