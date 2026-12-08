import { Router } from 'express';
import { store } from '../storage/storeAdapter.js';
import { protect, requireAdmin } from '../middleware/auth.js';
import { emitStoreUpdate } from '../events.js';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    const settings = await store.getSettings();
    res.json({ settings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/', protect, requireAdmin, async (req, res) => {
  try {
    const { storeName, announcementText, freeShippingThreshold, coupons } = req.body;
    const updates = {};
    if (typeof storeName === 'string' && storeName.trim()) {
      updates.storeName = storeName.trim();
    }
    if (typeof announcementText === 'string') {
      updates.announcementText = announcementText.trim();
    }
    if (freeShippingThreshold !== undefined) {
      updates.freeShippingThreshold = Math.max(0, Number(freeShippingThreshold) || 0);
    }
    if (Array.isArray(coupons)) {
      updates.coupons = coupons
        .filter((c) => c.code && Number(c.discountPercent) > 0)
        .map((c) => ({
          code: String(c.code).trim().toUpperCase(),
          discountPercent: Math.min(90, Math.max(1, Number(c.discountPercent))),
          active: c.active !== false,
        }));
    }
    const settings = await store.updateSettings(updates);
    emitStoreUpdate('settings-updated');
    res.json({ settings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
