import { Heart, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/initialCatalog';

export default function WishlistDrawer() {
  const {
    isWishlistOpen,
    setIsWishlistOpen,
    wishlist,
    products,
    toggleWishlist,
    addToCart,
  } = useStore();

  if (!isWishlistOpen) return null;

  const savedItems = products.filter((p) => wishlist.includes(p.id));

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Wishlist"
      onClick={() => setIsWishlistOpen(false)}
    >
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <h3 className="panel-title">
            <Heart size={19} />
            <span>Saved Wishlist ({savedItems.length})</span>
          </h3>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setIsWishlistOpen(false)}
            aria-label="Close wishlist"
          >
            <X size={18} />
          </button>
        </div>

        <div className="panel-body">
          {savedItems.length === 0 ? (
            <div className="empty-state" style={{ marginTop: 24 }}>
              <Heart size={32} color="var(--ink-subtle)" style={{ margin: '0 auto 10px' }} />
              <h4 style={{ margin: '0 0 6px' }}>No saved items yet</h4>
              <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
                Tap the heart icon on any saree, sneaker, or gadget to save it for later.
              </p>
            </div>
          ) : (
            savedItems.map((product) => (
              <div className="cart-item" key={product.id}>
                <img src={product.image} alt={product.title} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <strong style={{ fontSize: '0.9rem' }}>{product.title}</strong>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      style={{ background: 'none', border: 'none', color: 'var(--ink-subtle)' }}
                      aria-label="Remove from wishlist"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                  <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                    {formatINR(product.price)}
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ padding: '6px 12px', fontSize: '0.78rem', alignSelf: 'flex-start' }}
                    onClick={() => {
                      addToCart(product, product.variants?.[0], 1);
                      toggleWishlist(product.id);
                    }}
                  >
                    <ShoppingBag size={13} />
                    <span>Move to Bag</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}

