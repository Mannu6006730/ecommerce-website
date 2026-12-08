import { Package, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/initialCatalog';

export default function OrdersModal() {
  const { isOrdersOpen, setIsOrdersOpen, orders } = useStore();

  if (!isOrdersOpen) return null;

  return (
    <div
      className="overlay center"
      role="dialog"
      aria-modal="true"
      aria-label="Order History"
      onClick={() => setIsOrdersOpen(false)}
    >
      <div className="modal narrow" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <h3 className="panel-title">
            <Package size={19} />
            <span>Your Orders ({orders.length})</span>
          </h3>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setIsOrdersOpen(false)}
            aria-label="Close orders"
          >
            <X size={18} />
          </button>
        </div>

        <div className="panel-body">
          {orders.length === 0 ? (
            <div className="empty-state">
              <Package size={32} color="var(--ink-subtle)" style={{ margin: '0 auto 10px' }} />
              <h4 style={{ margin: '0 0 6px' }}>No orders placed yet</h4>
              <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
                Add items to your bag and complete checkout to track orders here.
              </p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 14 }}>
              {orders.map((order) => (
                <div
                  key={order.id}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    padding: 14,
                    background: 'var(--bg)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 8,
                    }}
                  >
                    <strong>{order.orderNumber || order.id}</strong>
                    <span
                      style={{
                        background: 'var(--teal-soft)',
                        color: 'var(--teal)',
                        padding: '3px 10px',
                        borderRadius: 999,
                        fontSize: '0.75rem',
                        fontWeight: 700,
                      }}
                    >
                      {order.status}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', marginBottom: 8 }}>
                    {new Date(order.createdAt).toLocaleString('en-IN')} •{' '}
                    {order.paymentMethod || order.customer?.paymentMethod} (
                    {order.paymentStatus || 'Confirmed'})
                  </div>
                  <div style={{ display: 'grid', gap: 4, fontSize: '0.86rem' }}>
                    {order.items.map((item, idx) => (
                      <div
                        key={item.key || `${item.productId}-${idx}`}
                        style={{ display: 'flex', justifyContent: 'space-between' }}
                      >
                        <span>
                          {item.title} × {item.quantity}
                        </span>
                        <span>{formatINR(item.price * item.quantity)}</span>
                      </div>
                    ))}
                  </div>
                  <div
                    style={{
                      marginTop: 10,
                      paddingTop: 8,
                      borderTop: '1px solid var(--border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontWeight: 700,
                    }}
                  >
                    <span>Total Paid</span>
                    <span>{formatINR(order.total)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
