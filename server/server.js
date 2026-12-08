import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import { getDbMode, initDatabase, store } from './storage/storeAdapter.js';
import { registerSseClient } from './events.js';
import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import uploadRoutes from './routes/upload.js';
import orderRoutes from './routes/orders.js';
import paymentRoutes from './routes/payment.js';
import settingsRoutes from './routes/settings.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/images', express.static(path.join(__dirname, '..', 'public', 'images')));

app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  res.write(`data: ${JSON.stringify({ type: 'connected', ts: Date.now() })}\n\n`);

  const cleanup = registerSseClient(res);
  req.on('close', cleanup);
});

app.get('/api/health', async (_req, res) => {
  const products = await store.getAllProducts();
  res.json({
    ok: true,
    service: 'S.A Shraddha Enterprises API',
    dbMode: getDbMode(),
    razorpayConfigured: Boolean(
      process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
    ),
    productCount: products.length,
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/settings', settingsRoutes);

app.use((err, _req, res, _next) => {
  res.status(500).json({ error: err.message || 'Server error' });
});

initDatabase().then((mode) => {
  app.listen(PORT, () => {
    console.log(
      `S.A Shraddha Enterprises API running on http://localhost:${PORT} [DB: ${mode}]`
    );
  });
});
