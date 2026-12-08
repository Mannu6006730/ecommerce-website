import { useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/initialCatalog';

export default function CartDrawer() {
  const {
    isCartOpen,
    setIsCartOpen,
    cart,
    updateCartQuantity,
    removeFromCart,
    cartSubtotal,
    discountAmount,
    discountRate,
    shippingFee,
    cartTotal,
    couponCode,
    setCouponCode,
    storeSettings,
    freeShippingThreshold,
    setIsCheckoutOpen,
    showToast,
  } = useStore();

  const [promoInput, setPromoInput] = useState(couponCode);

  if (!isCartOpen) return null;

  const freeShippingRemaining = Math.max(0, freeShippingThreshold - cartSubtotal);

  const handleApplyPromo = (e) => {
    e.preventDefault();
    const cleaned = promoInput.trim().toUpperCase();
    if (!cleaned) {
      setCouponCode('');
      return;
    }
    const valid = (storeSettings.coupons || []).find(
      (c) => c.active !== false && c.code.toUpperCase() === cleaned
    );
    if (valid) {
      setCouponCode(cleaned);
      showToast(`Promo code ${cleaned} (${valid.discountPercent}% OFF) applied!`);
    } else {
      const activeList = (storeSettings.coupons || []).map((c) => c.code).join(', ');
      showToast(activeList ? `Invalid code. Try ${activeList}` : 'Invalid promo code');
    }
  };

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
      onClick={() => setIsCartOpen(false)}
    >
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <h3 className="panel-title">
            <ShoppingBag size={19} />
            <span>Your Shopping Bag ({cart.reduce((s, i) => s + i.quantity, 0)})</span>
          </h3>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close shopping bag"
          >
            <X size={18} />
          </button>
        </div>

        <div className="panel-body">
          {cart.length > 0 && (
            <div
              style={{
                background: freeShippingRemaining === 0 ? 'var(--teal-soft)' : 'var(--bg-soft)',
                color: freeShippingRemaining === 0 ? 'var(--teal)' : 'var(--ink)',
                padding: '10px 14px',
                borderRadius: '10px',
                fontSize: '0.82rem',
                fontWeight: 600,
                marginBottom: 14,
              }}
            >
              {freeShippingRemaining === 0
                ? 'Unlocked Free Express Shipping!'
                : `Add ${formatINR(freeShippingRemaining)} more for Free Express Shipping`}
            </div>
          )}

          {cart.length === 0 ? (
            <div className="empty-state" style={{ marginTop: 24 }}>
              <ShoppingBag size={32} color="var(--ink-subtle)" style={{ margin: '0 auto 10px' }} />
              <h4 style={{ margin: '0 0 6px' }}>Your bag is empty</h4>
              <p style={{ margin: '0 0 16px', fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
                Explore sarees, sneakers, watches, or tech to start your order.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setIsCartOpen(false)}
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <div>
              {cart.map((item) => (
                <div className="cart-item" key={item.key}>
                  <img src={item.image} alt={item.title} />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <strong style={{ fontSize: '0.9rem', lineHeight: 1.3 }}>{item.title}</strong>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.key)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--ink-subtle)',
                          padding: 2,
                        }}
                        aria-label={`Remove ${item.title}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <span style={{ fontSize: '0.77rem', color: 'var(--ink-muted)' }}>
                      {item.variant}
                    </span>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginTop: 'auto',
                        paddingTop: 4,
                      }}
                    >
                      <div className="qty-stepper">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.key, -1)}
                          aria-label="Decrease quantity"
                        >
                          <Minus size={13} />
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.key, 1)}
                          aria-label="Increase quantity"
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                      <strong>{formatINR(item.price * item.quantity)}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div className="panel-footer">
            <form
              onSubmit={handleApplyPromo}
              style={{ display: 'flex', gap: 8, marginBottom: 14 }}
            >
              <div style={{ position: 'relative', flex: 1 }}>
                <Tag
                  size={14}
                  style={{
                    position: 'absolute',
                    left: 11,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--ink-subtle)',
                  }}
                />
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Promo code (WELCOME10)"
                  style={{
                    width: '100%',
                    padding: '8px 10px 8px 32px',
                    borderRadius: '999px',
                    border: '1px solid var(--border-strong)',
                    background: 'var(--surface)',
                    fontSize: '0.84rem',
                  }}
                />
              </div>
              <button type="submit" className="btn btn-outline" style={{ padding: '8px 14px' }}>
                Apply
              </button>
            </form>

            <div style={{ display: 'grid', gap: 6, fontSize: '0.88rem', marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>Subtotal</span>
                <span>{formatINR(cartSubtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--teal)' }}>
                  <span>Discount ({Math.round(discountRate * 100)}%)</span>
                  <span>−{formatINR(discountAmount)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>Shipping</span>
                <span>{shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  paddingTop: 8,
                  borderTop: '1px solid var(--border)',
                  fontSize: '1.05rem',
                  fontWeight: 700,
                }}
              >
                <span>Total</span>
                <span>{formatINR(cartTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-accent"
              style={{ width: '100%', padding: '12px 18px' }}
              onClick={() => {
                setIsCartOpen(false);
                setIsCheckoutOpen(true);
              }}
            >
              <span>Proceed to Checkout</span>
              <ArrowRight size={17} />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}

