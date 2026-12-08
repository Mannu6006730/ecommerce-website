import { useState } from 'react';
import { CheckCircle2, CreditCard, Lock, ShieldCheck, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/initialCatalog';
import { api } from '../services/api';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutModal() {
  const {
    isCheckoutOpen,
    setIsCheckoutOpen,
    cart,
    cartTotal,
    user,
    placeOrder,
    showToast,
  } = useStore();

  const [form, setForm] = useState({
    fullName: user?.name || '',
    phone: '',
    address: '',
    city: '',
    pincode: '',
    paymentMethod: 'Razorpay (UPI / Card / NetBanking)',
  });
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [simStep, setSimStep] = useState(null); // { orderId, amount }
  const [processing, setProcessing] = useState(false);

  if (!isCheckoutOpen) return null;

  const handleClose = () => {
    setConfirmedOrder(null);
    setSimStep(null);
    setIsCheckoutOpen(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setProcessing(true);

    try {
      if (form.paymentMethod === 'Cash on Delivery') {
        const order = await placeOrder(form);
        setConfirmedOrder(order);
        return;
      }

      // Create Razorpay Order on Express backend
      const rzpRes = await api.createRazorpayOrder(cartTotal);

      if (rzpRes.simulated) {
        // Show clean Razorpay Test Simulator modal step when keys aren't in .env yet
        setSimStep({
          orderId: rzpRes.order.id,
          amount: cartTotal,
        });
        return;
      }

      // Real Razorpay Checkout flow when RAZORPAY_KEY_ID is configured
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        throw new Error('Could not load Razorpay checkout script');
      }

      const options = {
        key: rzpRes.keyId,
        amount: rzpRes.order.amount,
        currency: rzpRes.order.currency,
        name: 'S.A Shraddha Enterprises',
        description: `Order for ${cart.length} item(s)`,
        order_id: rzpRes.order.id,
        prefill: {
          name: form.fullName,
          contact: form.phone,
          email: user?.email || '',
        },
        theme: { color: '#9a3412' },
        handler: async (response) => {
          try {
            const verified = await api.verifyRazorpayPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            const order = await placeOrder(form, verified);
            setConfirmedOrder(order);
          } catch (err) {
            showToast(err.message || 'Payment verification failed');
          }
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (err) {
      showToast(err.message || 'Checkout failed');
    } finally {
      setProcessing(false);
    }
  };

  const handleSimulateRazorpaySuccess = async () => {
    if (!simStep) return;
    setProcessing(true);
    try {
      const verified = await api.verifyRazorpayPayment({
        simulated: true,
        razorpay_order_id: simStep.orderId,
        razorpay_payment_id: `pay_sim_${Date.now()}`,
      });
      const order = await placeOrder(form, verified);
      setSimStep(null);
      setConfirmedOrder(order);
    } catch (err) {
      showToast(err.message || 'Simulated verification failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div
      className="overlay center"
      role="dialog"
      aria-modal="true"
      aria-label="Checkout"
      onClick={handleClose}
    >
      <div className="modal narrow" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <h3 className="panel-title">
            <Lock size={17} />
            <span>
              {confirmedOrder
                ? 'Order Confirmed'
                : simStep
                ? 'Razorpay Checkout (Test Mode)'
                : 'Express Checkout'}
            </span>
          </h3>
          <button type="button" className="icon-btn" onClick={handleClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="panel-body">
          {confirmedOrder ? (
            <div style={{ textAlign: 'center', padding: '18px 8px' }}>
              <CheckCircle2
                size={52}
                color="var(--teal)"
                style={{ margin: '0 auto 12px' }}
              />
              <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', margin: '0 0 6px' }}>
                Thank you, {confirmedOrder.customer.fullName}!
              </h2>
              <p style={{ margin: '0 0 18px', color: 'var(--ink-muted)' }}>
                Order <strong>{confirmedOrder.orderNumber || confirmedOrder.id}</strong> is{' '}
                {confirmedOrder.status} ({confirmedOrder.paymentStatus}).
              </p>

              <div
                style={{
                  background: 'var(--bg-soft)',
                  padding: 16,
                  borderRadius: 12,
                  textAlign: 'left',
                  marginBottom: 20,
                  fontSize: '0.88rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span>Items ordered:</span>
                  <strong>{confirmedOrder.items.reduce((s, i) => s + i.quantity, 0)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span>Delivering to:</span>
                  <strong>
                    {confirmedOrder.customer.city} – {confirmedOrder.customer.pincode}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Total Amount:</span>
                  <strong>{formatINR(confirmedOrder.total)}</strong>
                </div>
              </div>

              <button type="button" className="btn btn-primary" onClick={handleClose}>
                Continue Shopping
              </button>
            </div>
          ) : simStep ? (
            <div style={{ display: 'grid', gap: 16, padding: '8px 0' }}>
              <div
                style={{
                  background: '#181614',
                  color: '#fff',
                  padding: 18,
                  borderRadius: 14,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.75rem', opacity: 0.75 }}>
                    S.A Shraddha Enterprises
                  </div>
                  <strong style={{ fontSize: '1.35rem' }}>{formatINR(simStep.amount)}</strong>
                </div>
                <ShieldCheck size={28} color="#fde68a" />
              </div>

              <div style={{ fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
                <strong>Razorpay Test Simulator:</strong> Backend created Razorpay order{' '}
                <code>{simStep.orderId}</code>. Add your live <code>RAZORPAY_KEY_ID</code> &amp;{' '}
                <code>RAZORPAY_KEY_SECRET</code> in <code>server/.env</code> anytime to launch the
                live Razorpay popup.
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-accent"
                  style={{ flex: 1 }}
                  disabled={processing}
                  onClick={handleSimulateRazorpaySuccess}
                >
                  {processing ? 'Verifying...' : 'Authorize Test Payment'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setSimStep(null)}
                >
                  Back
                </button>
              </div>
            </div>
          ) : (
            <form className="form-grid" onSubmit={handleSubmit}>
              <div className="form-row-2">
                <div className="field">
                  <label htmlFor="chk-name">Full Name</label>
                  <input
                    id="chk-name"
                    required
                    placeholder="e.g., Priya Sharma"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="chk-phone">Phone Number</label>
                  <input
                    id="chk-phone"
                    required
                    type="tel"
                    placeholder="10-digit mobile"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="chk-address">Delivery Address</label>
                <textarea
                  id="chk-address"
                  rows={2}
                  required
                  placeholder="House/Flat No., Street, Landmark"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>

              <div className="form-row-2">
                <div className="field">
                  <label htmlFor="chk-city">City</label>
                  <input
                    id="chk-city"
                    required
                    placeholder="e.g., Jaipur"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="chk-pin">PIN Code</label>
                  <input
                    id="chk-pin"
                    required
                    placeholder="6-digit PIN"
                    value={form.pincode}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="chk-pay">Payment Method</label>
                <select
                  id="chk-pay"
                  value={form.paymentMethod}
                  onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                >
                  <option value="Razorpay (UPI / Card / NetBanking)">
                    Razorpay (UPI / Card / NetBanking)
                  </option>
                  <option value="Cash on Delivery">Cash on Delivery (COD)</option>
                </select>
              </div>

              <div
                style={{
                  background: 'var(--bg-soft)',
                  padding: '12px 14px',
                  borderRadius: 10,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.92rem',
                }}
              >
                <span>
                  {cart.reduce((s, i) => s + i.quantity, 0)} item(s) • Total Payable
                </span>
                <strong style={{ fontSize: '1.1rem' }}>{formatINR(cartTotal)}</strong>
              </div>

              <button
                type="submit"
                disabled={processing}
                className="btn btn-accent"
                style={{ width: '100%', padding: '12px 18px' }}
              >
                <CreditCard size={17} />
                <span>
                  {processing
                    ? 'Processing...'
                    : form.paymentMethod === 'Cash on Delivery'
                    ? `Place COD Order (${formatINR(cartTotal)})`
                    : `Pay via Razorpay (${formatINR(cartTotal)})`}
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
