import crypto from 'crypto';
import { Router } from 'express';
import Razorpay from 'razorpay';

const router = Router();

function getRazorpayClient() {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (!keyId || !keySecret) return null;
  return { client: new Razorpay({ key_id: keyId, key_secret: keySecret }), keyId, keySecret };
}

router.get('/config', (_req, res) => {
  const rzp = getRazorpayClient();
  res.json({
    configured: Boolean(rzp),
    keyId: rzp ? rzp.keyId : null,
    mode: rzp ? 'live-razorpay' : 'test-simulator',
  });
});

router.post('/razorpay/order', async (req, res) => {
  try {
    const amountInRupees = Math.max(1, Number(req.body.amount) || 0);
    const amountPaise = Math.round(amountInRupees * 100);
    const rzp = getRazorpayClient();

    if (!rzp) {
      // Test simulator order when Razorpay keys are not set yet
      return res.json({
        simulated: true,
        order: {
          id: `order_sim_${Date.now()}`,
          amount: amountPaise,
          currency: 'INR',
        },
        keyId: null,
      });
    }

    const order = await rzp.client.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: `rcpt_${Date.now()}`,
    });

    return res.json({
      simulated: false,
      order,
      keyId: rzp.keyId,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/razorpay/verify', (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, simulated } = req.body;
  const rzp = getRazorpayClient();

  if (simulated || !rzp) {
    return res.json({
      verified: true,
      razorpayOrderId: razorpay_order_id || `order_sim_${Date.now()}`,
      razorpayPaymentId: razorpay_payment_id || `pay_sim_${Date.now()}`,
    });
  }

  const body = `${razorpay_order_id}|${razorpay_payment_id}`;
  const expectedSignature = crypto
    .createHmac('sha256', rzp.keySecret)
    .update(body)
    .digest('hex');

  if (expectedSignature !== razorpay_signature) {
    return res.status(400).json({ verified: false, error: 'Payment signature mismatch' });
  }

  return res.json({
    verified: true,
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
  });
});

export default router;
