import { Router } from 'express';
import { store } from '../storage/storeAdapter.js';
import { protect, requireAdmin } from '../middleware/auth.js';
import { emitStoreUpdate } from '../events.js';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    const products = await store.getAllProducts();
    const categories = Array.from(new Set(products.map((p) => p.category))).filter(Boolean);
    res.json({ products, categories });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const product = await store.getProductById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    return res.json({ product });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/', protect, requireAdmin, async (req, res) => {
  try {
    const body = req.body;
    if (!body.title?.trim() || !body.category?.trim() || !body.price) {
      return res.status(400).json({ error: 'Title, category, and price are required' });
    }

    const price = Math.max(1, Number(body.price));
    const originalPrice = Math.max(price, Number(body.originalPrice) || price);
    const images =
      Array.isArray(body.images) && body.images.length > 0
        ? body.images.filter(Boolean)
        : [body.image || '/images/saree-banarasi.jpg'];

    const created = await store.createProduct({
      sku: body.sku?.trim() || `SA-CUS-${Math.floor(100 + Math.random() * 900)}`,
      brand: body.brand?.trim() || 'S.A Shraddha Enterprises',
      title: body.title.trim(),
      category: body.category.trim(),
      price,
      originalPrice,
      rating: Number(body.rating) || 4.8,
      reviewsCount: Number(body.reviewsCount) || 1,
      badge: body.badge?.trim() || '',
      image: images[0],
      images,
      swatches: Array.isArray(body.swatches) ? body.swatches : [],
      variantLabel: body.variantLabel?.trim() || 'Option',
      variants:
        Array.isArray(body.variants) && body.variants.length > 0
          ? body.variants
          : ['Standard'],
      description:
        body.description?.trim() ||
        'Listed via S.A Shraddha Enterprises Admin Studio.',
      specs:
        Array.isArray(body.specs) && body.specs.length > 0
          ? body.specs
          : ['Verified listing', 'Pan-India express delivery eligible'],
      inStock: body.inStock !== false,
      featured: Boolean(body.featured ?? true),
    });

    emitStoreUpdate('product-created');
    return res.status(201).json({ product: created });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.put('/:id', protect, requireAdmin, async (req, res) => {
  try {
    const updates = { ...req.body };
    if (updates.price !== undefined) {
      updates.price = Math.max(1, Number(updates.price));
    }
    if (updates.originalPrice !== undefined && updates.price !== undefined) {
      updates.originalPrice = Math.max(updates.price, Number(updates.originalPrice));
    }
    if (Array.isArray(updates.images) && updates.images.length > 0) {
      updates.image = updates.images[0];
    }

    const updated = await store.updateProduct(req.params.id, updates);
    if (!updated) return res.status(404).json({ error: 'Product not found' });
    emitStoreUpdate('product-updated');
    return res.json({ product: updated });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', protect, requireAdmin, async (req, res) => {
  try {
    const deleted = await store.deleteProduct(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Product not found' });
    emitStoreUpdate('product-deleted');
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/reset', protect, requireAdmin, async (_req, res) => {
  try {
    const products = await store.resetProducts();
    const categories = Array.from(new Set(products.map((p) => p.category))).filter(Boolean);
    emitStoreUpdate('catalog-reset');
    return res.json({ products, categories });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
