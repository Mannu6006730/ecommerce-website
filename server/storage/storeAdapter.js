import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import UserModel from '../models/User.js';
import ProductModel from '../models/Product.js';
import OrderModel from '../models/Order.js';
import SettingsModel from '../models/Settings.js';
import { SEED_PRODUCTS } from '../data/seedData.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_DB_PATH = path.join(__dirname, '..', 'data', 'db.json');

const DEFAULT_SETTINGS = {
  storeName: 'S.A Shraddha Enterprises',
  announcementText: 'Complimentary Express Shipping on orders ₹1,999+',
  freeShippingThreshold: 1999,
  coupons: [
    { code: 'WELCOME10', discountPercent: 10, active: true },
    { code: 'FESTIVE15', discountPercent: 15, active: true },
  ],
};

let dbMode = 'local-json'; // 'mongodb' | 'local-json'

function normalizeDoc(doc) {
  if (!doc) return null;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  return {
    ...plain,
    id: plain.id || String(plain._id),
  };
}

function readLocalDb() {
  if (!fs.existsSync(LOCAL_DB_PATH)) {
    return { users: [], products: [], orders: [], settings: DEFAULT_SETTINGS };
  }
  const raw = fs.readFileSync(LOCAL_DB_PATH, 'utf-8');
  const parsed = JSON.parse(raw);
  if (!parsed.settings) parsed.settings = DEFAULT_SETTINGS;
  return parsed;
}

function writeLocalDb(data) {
  fs.mkdirSync(path.dirname(LOCAL_DB_PATH), { recursive: true });
  fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(data, null, 2));
}

export function getDbMode() {
  return dbMode;
}

export async function initDatabase() {
  const uri = (process.env.MONGODB_URI || '').trim();
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@sashraddha.com').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
  const adminName = process.env.ADMIN_NAME || 'Shraddha Admin';

  if (uri) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
      dbMode = 'mongodb';
      console.log('Connected to MongoDB via Mongoose');

      const existingAdmin = await UserModel.findOne({ email: adminEmail });
      if (!existingAdmin) {
        await UserModel.create({
          name: adminName,
          email: adminEmail,
          passwordHash: await bcrypt.hash(adminPassword, 10),
          role: 'admin',
        });
      }

      const productCount = await ProductModel.countDocuments();
      if (productCount === 0) {
        await ProductModel.insertMany(SEED_PRODUCTS);
      }

      const existingSettings = await SettingsModel.findOne({ key: 'default' });
      if (!existingSettings) {
        await SettingsModel.create({ key: 'default', ...DEFAULT_SETTINGS });
      }
      return dbMode;
    } catch (err) {
      console.warn(
        `MongoDB connection failed (${err.message}). Falling back to local JSON store.`
      );
      dbMode = 'local-json';
    }
  }

  // Local JSON fallback initialization & seeding
  const db = readLocalDb();
  let changed = false;

  if (!db.users.some((u) => u.email === adminEmail)) {
    db.users.push({
      id: 'user-admin-1',
      name: adminName,
      email: adminEmail,
      passwordHash: await bcrypt.hash(adminPassword, 10),
      role: 'admin',
      createdAt: new Date().toISOString(),
    });
    changed = true;
  }

  if (db.products.length === 0) {
    db.products = SEED_PRODUCTS.map((p, idx) => ({
      ...p,
      id: `prod-seed-${idx + 1}`,
      createdAt: new Date().toISOString(),
    }));
    changed = true;
  }

  if (!db.settings) {
    db.settings = DEFAULT_SETTINGS;
    changed = true;
  }

  if (changed) writeLocalDb(db);
  return dbMode;
}

export const store = {
  // Users
  async findUserByEmail(email) {
    const clean = email.toLowerCase().trim();
    if (dbMode === 'mongodb') {
      return normalizeDoc(await UserModel.findOne({ email: clean }));
    }
    const db = readLocalDb();
    return db.users.find((u) => u.email === clean) || null;
  },

  async findUserById(id) {
    if (dbMode === 'mongodb') {
      return normalizeDoc(await UserModel.findById(id));
    }
    const db = readLocalDb();
    return db.users.find((u) => u.id === id) || null;
  },

  async getAllUsers() {
    if (dbMode === 'mongodb') {
      const docs = await UserModel.find({}, '-passwordHash').sort({ createdAt: -1 });
      return docs.map(normalizeDoc);
    }
    const db = readLocalDb();
    return db.users.map(({ passwordHash: _pw, ...rest }) => rest);
  },

  async createUser({ name, email, passwordHash, role = 'customer' }) {
    if (dbMode === 'mongodb') {
      const created = await UserModel.create({ name, email, passwordHash, role });
      return normalizeDoc(created);
    }
    const db = readLocalDb();
    const user = {
      id: `user-${Date.now()}`,
      name,
      email: email.toLowerCase().trim(),
      passwordHash,
      role,
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    writeLocalDb(db);
    return user;
  },

  // Products
  async getAllProducts() {
    if (dbMode === 'mongodb') {
      const docs = await ProductModel.find().sort({ createdAt: -1 });
      return docs.map(normalizeDoc);
    }
    const db = readLocalDb();
    return [...db.products];
  },

  async getProductById(id) {
    if (dbMode === 'mongodb') {
      return normalizeDoc(await ProductModel.findById(id));
    }
    const db = readLocalDb();
    return db.products.find((p) => p.id === id) || null;
  },

  async createProduct(payload) {
    if (dbMode === 'mongodb') {
      const created = await ProductModel.create(payload);
      return normalizeDoc(created);
    }
    const db = readLocalDb();
    const created = {
      ...payload,
      id: `prod-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    db.products.unshift(created);
    writeLocalDb(db);
    return created;
  },

  async updateProduct(id, updates) {
    if (dbMode === 'mongodb') {
      const updated = await ProductModel.findByIdAndUpdate(id, updates, { new: true });
      return normalizeDoc(updated);
    }
    const db = readLocalDb();
    const idx = db.products.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    db.products[idx] = { ...db.products[idx], ...updates, updatedAt: new Date().toISOString() };
    writeLocalDb(db);
    return db.products[idx];
  },

  async deleteProduct(id) {
    if (dbMode === 'mongodb') {
      const deleted = await ProductModel.findByIdAndDelete(id);
      return Boolean(deleted);
    }
    const db = readLocalDb();
    const before = db.products.length;
    db.products = db.products.filter((p) => p.id !== id);
    if (db.products.length === before) return false;
    writeLocalDb(db);
    return true;
  },

  async resetProducts() {
    if (dbMode === 'mongodb') {
      await ProductModel.deleteMany({});
      const docs = await ProductModel.insertMany(SEED_PRODUCTS);
      return docs.map(normalizeDoc);
    }
    const db = readLocalDb();
    db.products = SEED_PRODUCTS.map((p, idx) => ({
      ...p,
      id: `prod-seed-${idx + 1}`,
      createdAt: new Date().toISOString(),
    }));
    writeLocalDb(db);
    return db.products;
  },

  // Orders
  async createOrder(orderPayload) {
    if (dbMode === 'mongodb') {
      const created = await OrderModel.create(orderPayload);
      return normalizeDoc(created);
    }
    const db = readLocalDb();
    const created = {
      ...orderPayload,
      id: `order-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    db.orders.unshift(created);
    writeLocalDb(db);
    return created;
  },

  async getOrders({ userId, isAdmin }) {
    if (dbMode === 'mongodb') {
      const filter = isAdmin ? {} : { userId };
      const docs = await OrderModel.find(filter).sort({ createdAt: -1 });
      return docs.map(normalizeDoc);
    }
    const db = readLocalDb();
    if (isAdmin) return [...db.orders];
    return db.orders.filter((o) => o.userId && o.userId === userId);
  },

  async updateOrderStatus(id, status) {
    if (dbMode === 'mongodb') {
      const updated = await OrderModel.findByIdAndUpdate(id, { status }, { new: true });
      return normalizeDoc(updated);
    }
    const db = readLocalDb();
    const idx = db.orders.findIndex((o) => o.id === id);
    if (idx === -1) return null;
    db.orders[idx] = { ...db.orders[idx], status };
    writeLocalDb(db);
    return db.orders[idx];
  },

  // Store Settings & Dynamic Coupons
  async getSettings() {
    if (dbMode === 'mongodb') {
      const doc = await SettingsModel.findOne({ key: 'default' });
      return doc ? normalizeDoc(doc) : DEFAULT_SETTINGS;
    }
    const db = readLocalDb();
    return db.settings || DEFAULT_SETTINGS;
  },

  async updateSettings(updates) {
    if (dbMode === 'mongodb') {
      const updated = await SettingsModel.findOneAndUpdate(
        { key: 'default' },
        { $set: updates },
        { new: true, upsert: true }
      );
      return normalizeDoc(updated);
    }
    const db = readLocalDb();
    db.settings = { ...(db.settings || DEFAULT_SETTINGS), ...updates };
    writeLocalDb(db);
    return db.settings;
  },
};
