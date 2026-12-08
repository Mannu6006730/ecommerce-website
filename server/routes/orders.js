import { Router } from 'express';
import { store } from '../storage/storeAdapter.js';
import { optionalAuth, protect, requireAdmin } from '../middleware/auth.js';
import { emitStoreUpdate } from '../events.js';

const router = Router();

router.post('/', optionalAuth, async (req, res) => {
  try {
    const { items, customer, couponCode = '', paymentMeta = {} } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart items are required' });
    }
    if (!customer?.fullName || !customer?.phone || !customer?.address || !customer?.pincode) {
      return res.status(400).json({ error: 'Complete shipping details are required' });
    }

    const [catalog, settings] = await Promise.all([
      store.getAllProducts(),
      store.getSettings(),
    ]);

    const verifiedItems = [];
    let subtotal = 0;

    for (const entry of items) {
      const product = catalog.find((p) => p.id === entry.productId);
      if (!product) {
        return res
          .status(400)
          .json({ error: `Product unavailable: ${entry.title || entry.productId}` });
      }
      const quantity = Math.max(1, Number(entry.quantity) || 1);
      subtotal += product.price * quantity;
      verifiedItems.push({
        productId: product.id,
        title: product.title,
        price: product.price,
        image: product.image,
        category: product.category,
        variant: entry.variant || product.variants?.[0] || 'Standard',
        quantity,
      });
    }

    const cleanCode = couponCode.trim().toUpperCase();
    const matchedCoupon = (settings.coupons || []).find(
      (c) => c.active !== false && c.code.toUpperCase() === cleanCode
    );
    const discountRate = matchedCoupon ? matchedCoupon.discountPercent / 100 : 0;
    const discount = Math.round(subtotal * discountRate);

    const threshold = Number(settings.freeShippingThreshold ?? 1999);
    const shipping = subtotal >= threshold ? 0 : 99;
    const total = Math.max(0, subtotal - discount + shipping);

    const isPaid =
      customer.paymentMethod !== 'Cash on Delivery' && Boolean(paymentMeta.razorpayPaymentId);

    const order = await store.createOrder({
      orderNumber: `SA-${Math.floor(100000 + Math.random() * 900000)}`,
      userId: req.user?.id || null,
      items: verifiedItems,
      subtotal,
      discount,
      shipping,
      total,
      couponCode: cleanCode,
      customer,
      paymentMethod: customer.paymentMethod,
      paymentStatus:
        customer.paymentMethod === 'Cash on Delivery' ? 'COD' : isPaid ? 'Paid' : 'Pending',
      razorpayOrderId: paymentMeta.razorpayOrderId || '',
      razorpayPaymentId: paymentMeta.razorpayPaymentId || '',
      status: 'Confirmed',
    });

    emitStoreUpdate('order-created');
    return res.status(201).json({ order });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.get('/', protect, async (req, res) => {
  try {
    const orders = await store.getOrders({
      userId: req.user.id,
      isAdmin: req.user.role === 'admin',
    });
    res.json({ orders });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id/status', protect, requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ['Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Invalid order status' });
    }
    const updated = await store.updateOrderStatus(req.params.id, status);
    if (!updated) return res.status(404).json({ error: 'Order not found' });
    emitStoreUpdate('order-updated');
    return res.json({ order: updated });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
