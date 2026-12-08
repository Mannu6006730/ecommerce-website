import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Database,
  Edit3,
  ExternalLink,
  Layers,
  Lock,
  LogOut,
  Package,
  Plus,
  PlusCircle,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Tag,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { adminApi, formatINR, getAdminToken, PRESET_IMAGES, setAdminToken } from './api';

const ORDER_STATUSES = ['Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
const STOREFRONT_URL = 'http://localhost:5173/';

const EMPTY_FORM = {
  id: null,
  title: '',
  brand: '',
  sku: '',
  categoryMode: 'existing',
  category: 'Sarees & Ethnic',
  customCategory: '',
  price: '',
  originalPrice: '',
  badge: 'New Arrival',
  variantLabel: 'Size / Option',
  variantsInput: 'Standard, Medium, Large',
  swatchesInput: '#9a3412, #181614',
  specsInput: 'Verified dynamic listing\nPan-India express delivery eligible',
  description: '',
  inStock: true,
  featured: true,
  imageUrls: [
    PRESET_IMAGES[0].url,
    '/images/gallery/saree-banarasi-detail.jpg',
    '/images/gallery/hero-lifestyle-1.jpg',
  ],
};

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [adminEmail, setAdminEmail] = useState('admin@sashraddha.com');
  const [adminPassword, setAdminPassword] = useState('admin123');
  const [authError, setAuthError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [backendStatus, setBackendStatus] = useState({
    online: false,
    dbMode: 'checking',
    razorpayConfigured: false,
  });
  const [toast, setToast] = useState(null);

  // Filters
  const [prodSearch, setProdSearch] = useState('');
  const [prodCatFilter, setProdCatFilter] = useState('All');
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');

  // Product Editor Form
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  // Settings & Coupons Form
  const [announcementText, setAnnouncementText] = useState('');
  const [freeShip, setFreeShip] = useState('1999');
  const [coupons, setCoupons] = useState([]);
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponPct, setNewCouponPct] = useState('10');
  const [savingSettings, setSavingSettings] = useState(false);

  const showToast = useCallback((message) => {
    setToast({ id: Date.now(), message });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const loadAllAdminData = useCallback(async () => {
    try {
      const [health, prodData, orderData, userData, settingsData] = await Promise.all([
        adminApi.health(),
        adminApi.getProducts(),
        adminApi.getOrders(),
        adminApi.getUsers(),
        adminApi.getSettings(),
      ]);
      setBackendStatus({
        online: true,
        dbMode: health.dbMode,
        razorpayConfigured: health.razorpayConfigured,
      });
      setProducts(prodData.products || []);
      setCategories(prodData.categories || []);
      setOrders(orderData.orders || []);
      setCustomers(userData.users || []);
      if (settingsData?.settings) {
        setAnnouncementText(settingsData.settings.announcementText || '');
        setFreeShip(String(settingsData.settings.freeShippingThreshold ?? 1999));
        setCoupons(settingsData.settings.coupons || []);
      }
    } catch (err) {
      setBackendStatus((prev) => ({ ...prev, online: false }));
      showToast(err.message || 'Could not reach backend API');
    }
  }, [showToast]);

  useEffect(() => {
    const token = getAdminToken();
    if (!token) {
      setAuthChecked(true);
      return;
    }
    adminApi
      .me()
      .then((res) => {
        if (res.user?.role === 'admin') {
          setUser(res.user);
          return loadAllAdminData();
        }
        setAdminToken('');
        return null;
      })
      .catch(() => setAdminToken(''))
      .finally(() => setAuthChecked(true));
  }, [loadAllAdminData]);

  // Listen to SSE for real-time incoming orders from customer storefront
  useEffect(() => {
    if (!user) return undefined;
    const sse = new EventSource('/api/events');
    sse.onmessage = (e) => {
      const data = JSON.parse(e.data || '{}');
      if (data.type === 'order-created') {
        loadAllAdminData();
        showToast('New customer order received!');
      }
    };
    return () => sse.close();
  }, [user, loadAllAdminData, showToast]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setLoggingIn(true);
    try {
      const res = await adminApi.login({ email: adminEmail, password: adminPassword });
      if (res.user?.role !== 'admin') {
        setAuthError('Admin privileges required.');
        return;
      }
      setAdminToken(res.token);
      setUser(res.user);
      await loadAllAdminData();
      showToast(`Signed in as ${res.user.name}`);
    } catch (err) {
      setAuthError(err.message || 'Login failed');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    setAdminToken('');
    setUser(null);
  };

  const openCreateProduct = () => {
    setForm({
      ...EMPTY_FORM,
      category: categories[0] || 'Sarees & Ethnic',
    });
    setActiveTab('editor');
  };

  const openEditProduct = (product) => {
    const gallery =
      Array.isArray(product.images) && product.images.length > 0
        ? product.images
        : [product.image];

    setForm({
      id: product.id,
      title: product.title || '',
      brand: product.brand || '',
      sku: product.sku || '',
      categoryMode: categories.includes(product.category) ? 'existing' : 'custom',
      category: categories.includes(product.category)
        ? product.category
        : categories[0] || 'Sarees & Ethnic',
      customCategory: categories.includes(product.category) ? '' : product.category || '',
      price: String(product.price || ''),
      originalPrice: String(product.originalPrice || ''),
      badge: product.badge || '',
      variantLabel: product.variantLabel || 'Option',
      variantsInput: (product.variants || ['Standard']).join(', '),
      swatchesInput: (product.swatches || []).join(', '),
      specsInput: (product.specs || []).join('\n'),
      description: product.description || '',
      inStock: product.inStock !== false,
      featured: Boolean(product.featured),
      imageUrls: [gallery[0] || '', gallery[1] || '', gallery[2] || ''],
    });
    setActiveTab('editor');
  };

  const handleMultiFileUpload = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 3);
    if (files.length === 0) return;
    setUploading(true);
    try {
      const res = await adminApi.uploadImages(files);
      const urls = res.urls || [];
      setForm((prev) => ({
        ...prev,
        imageUrls: [urls[0] || prev.imageUrls[0], urls[1] || '', urls[2] || ''],
      }));
      showToast(`Uploaded ${urls.length} image(s) to server`);
    } catch (err) {
      showToast(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSelectPreset = (url) => {
    const base = url.replace('/images/', '').replace('.jpg', '');
    setForm((prev) => ({
      ...prev,
      imageUrls: [
        url,
        `/images/gallery/${base}-detail.jpg`,
        `/images/gallery/${base}-angle.jpg`,
      ],
    }));
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSavingProduct(true);
    try {
      const finalCategory =
        form.categoryMode === 'custom' && form.customCategory.trim()
          ? form.customCategory.trim()
          : form.category;

      const priceNum = Math.max(1, Number(form.price) || 999);
      const mrpNum = Number(form.originalPrice) || priceNum;
      const variants = form.variantsInput.split(',').map((v) => v.trim()).filter(Boolean);
      const swatches = form.swatchesInput.split(',').map((s) => s.trim()).filter(Boolean);
      const specs = form.specsInput.split('\n').map((s) => s.trim()).filter(Boolean);
      const cleanImgs = form.imageUrls.map((u) => u.trim()).filter(Boolean);
      const gallery = cleanImgs.length > 0 ? cleanImgs : [PRESET_IMAGES[0].url];

      const payload = {
        title: form.title.trim(),
        brand: form.brand.trim() || 'S.A Shraddha Enterprises',
        sku: form.sku.trim() || undefined,
        category: finalCategory,
        price: priceNum,
        originalPrice: mrpNum >= priceNum ? mrpNum : priceNum,
        badge: form.badge.trim(),
        variantLabel: form.variantLabel.trim() || 'Option',
        variants: variants.length > 0 ? variants : ['Standard'],
        swatches,
        specs: specs.length > 0 ? specs : ['Verified store listing'],
        description:
          form.description.trim() || 'Curated listing from S.A Shraddha Enterprises.',
        inStock: form.inStock,
        featured: form.featured,
        image: gallery[0],
        images: gallery,
      };

      if (form.id) {
        await adminApi.updateProduct(form.id, payload);
        showToast(`Updated "${payload.title}" — synced to storefront!`);
      } else {
        await adminApi.createProduct(payload);
        showToast(`Published "${payload.title}" — synced to storefront!`);
      }
      await loadAllAdminData();
      setActiveTab('products');
      setForm(EMPTY_FORM);
    } catch (err) {
      showToast(err.message || 'Save failed');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleToggleProduct = async (product, field) => {
    try {
      const value = field === 'inStock' ? product.inStock === false : !product.featured;
      await adminApi.updateProduct(product.id, { [field]: value });
      await loadAllAdminData();
      showToast('Updated & synced to storefront');
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleDeleteProduct = async (product) => {
    try {
      await adminApi.deleteProduct(product.id);
      await loadAllAdminData();
      showToast(`Deleted "${product.title}" from store & database`);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleResetCatalog = async () => {
    try {
      await adminApi.resetProducts();
      await loadAllAdminData();
      showToast('Demo catalog restored');
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleStatusChange = async (orderId, status) => {
    try {
      await adminApi.updateOrderStatus(orderId, status);
      await loadAllAdminData();
      showToast(`Order marked as ${status}`);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleAddCoupon = () => {
    const code = newCouponCode.trim().toUpperCase();
    const pct = Math.min(90, Math.max(1, Number(newCouponPct) || 10));
    if (!code) return;
    if (coupons.some((c) => c.code === code)) {
      showToast('Coupon already exists');
      return;
    }
    setCoupons((prev) => [...prev, { code, discountPercent: pct, active: true }]);
    setNewCouponCode('');
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await adminApi.updateSettings({
        announcementText,
        freeShippingThreshold: Number(freeShip) || 0,
        coupons,
      });
      await loadAllAdminData();
      showToast('Store settings saved & synced live!');
    } catch (err) {
      showToast(err.message);
    } finally {
      setSavingSettings(false);
    }
  };

  const filteredProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    return products.filter((p) => {
      const catOk = prodCatFilter === 'All' || p.category === prodCatFilter;
      const qOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [products, prodSearch, prodCatFilter]);

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === 'All') return orders;
    return orders.filter((o) => o.status === orderStatusFilter);
  }, [orders, orderStatusFilter]);

  const totalRevenue = useMemo(
    () => orders.reduce((s, o) => s + (o.total || 0), 0),
    [orders]
  );

  if (!authChecked) {
    return (
      <div className="admin-login-shell">
        <div className="admin-login-card" style={{ textAlign: 'center' }}>
          <p style={{ margin: 0, color: 'var(--ink-muted)' }}>Connecting to Admin API...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="admin-login-shell">
        <div className="admin-login-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
            <div className="brand">
              <span className="brand-mark" style={{ background: '#151412', color: '#faf8f4' }}>
                SA
              </span>
              <div>
                <span className="brand-name">S.A Shraddha Enterprises</span>
                <span className="brand-sub" style={{ color: 'var(--ink-muted)' }}>
                  Standalone Admin Portal
                </span>
              </div>
            </div>
            <a
              href={STOREFRONT_URL}
              target="_blank"
              rel="noreferrer"
              className="btn btn-ghost"
              style={{ textDecoration: 'none', fontSize: '0.8rem' }}
            >
              <ExternalLink size={14} />
              <span>Store</span>
            </a>
          </div>

          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', margin: '0 0 6px' }}>
            Admin Sign In
          </h1>
          <p style={{ margin: '0 0 18px', fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
            Separate Admin Workspace connected to the Express + MongoDB API. Changes reflect on
            the Storefront automatically.
          </p>

          {authError && <div className="admin-alert-error">{authError}</div>}

          <form className="form-grid" onSubmit={handleLogin}>
            <div className="field">
              <label htmlFor="adm-email">Admin Email</label>
              <input
                id="adm-email"
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="adm-pass">Password</label>
              <input
                id="adm-pass"
                type="password"
                required
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loggingIn}
              style={{ padding: '12px 18px', width: '100%' }}
            >
              <Lock size={16} />
              <span>{loggingIn ? 'Signing In...' : 'Open Admin Dashboard'}</span>
            </button>
          </form>

          <div className="admin-login-hint">
            <ShieldCheck size={15} color="var(--accent)" />
            <span>
              Demo Admin: <strong>admin@sashraddha.com</strong> / <strong>admin123</strong>
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="admin-shell">
        <aside className="admin-sidebar">
          <div className="brand">
            <span className="brand-mark">SA</span>
            <div>
              <span className="brand-name" style={{ color: '#fff', fontSize: '1.08rem' }}>
                S.A Shraddha
              </span>
              <span className="brand-sub">Admin Workspace</span>
            </div>
          </div>

          <nav className="admin-nav">
            <button
              type="button"
              className={`admin-nav-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => setActiveTab('dashboard')}
            >
              <BarChart3 size={17} />
              <span>Dashboard</span>
            </button>
            <button
              type="button"
              className={`admin-nav-btn ${activeTab === 'products' ? 'active' : ''}`}
              onClick={() => setActiveTab('products')}
            >
              <Layers size={17} />
              <span>Products ({products.length})</span>
            </button>
            <button
              type="button"
              className={`admin-nav-btn ${activeTab === 'editor' ? 'active' : ''}`}
              onClick={openCreateProduct}
            >
              <PlusCircle size={17} />
              <span>{form.id ? 'Edit Product' : 'Add Product'}</span>
            </button>
            <button
              type="button"
              className={`admin-nav-btn ${activeTab === 'orders' ? 'active' : ''}`}
              onClick={() => setActiveTab('orders')}
            >
              <Package size={17} />
              <span>Orders ({orders.length})</span>
            </button>
            <button
              type="button"
              className={`admin-nav-btn ${activeTab === 'customers' ? 'active' : ''}`}
              onClick={() => setActiveTab('customers')}
            >
              <Users size={17} />
              <span>Customers ({customers.length})</span>
            </button>
            <button
              type="button"
              className={`admin-nav-btn ${activeTab === 'settings' ? 'active' : ''}`}
              onClick={() => setActiveTab('settings')}
            >
              <Settings size={17} />
              <span>Store &amp; Coupons</span>
            </button>
          </nav>

          <div className="admin-sidebar-footer">
            <a
              href={STOREFRONT_URL}
              target="_blank"
              rel="noreferrer"
              className="admin-side-link"
            >
              <ExternalLink size={15} />
              <span>View Storefront (:5173)</span>
            </a>
            <button type="button" className="admin-side-link danger" onClick={handleLogout}>
              <LogOut size={15} />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        <main className="admin-main">
          <header className="admin-topbar">
            <div>
              <h1 className="admin-page-title">
                {activeTab === 'dashboard' && 'Store Overview'}
                {activeTab === 'products' && 'Catalog & Inventory'}
                {activeTab === 'editor' && (form.id ? 'Edit Product' : 'Publish New Product')}
                {activeTab === 'orders' && 'Orders & Fulfilment'}
                {activeTab === 'customers' && 'Registered Customers'}
                {activeTab === 'settings' && 'Store Settings & Promo Codes'}
              </h1>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                Connected to Express API (:5000) — live SSE updates pushed automatically to
                Storefront (:5173).
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span className={`admin-status-pill ${backendStatus.online ? 'ok' : ''}`}>
                <Database size={13} />
                <span>
                  {backendStatus.dbMode === 'mongodb' ? 'MongoDB Live' : 'Local JSON DB'}
                </span>
              </span>
              <button type="button" className="btn btn-accent" onClick={openCreateProduct}>
                <Plus size={16} />
                <span>New Product</span>
              </button>
            </div>
          </header>

          {activeTab === 'dashboard' && (
            <div style={{ display: 'grid', gap: 22 }}>
              <div className="admin-kpi-grid">
                <div className="admin-kpi-card">
                  <span>Total Revenue</span>
                  <strong>{formatINR(totalRevenue)}</strong>
                </div>
                <div className="admin-kpi-card">
                  <span>Total Orders</span>
                  <strong>{orders.length}</strong>
                </div>
                <div className="admin-kpi-card">
                  <span>Live Products</span>
                  <strong>{products.length}</strong>
                </div>
                <div className="admin-kpi-card">
                  <span>Departments</span>
                  <strong>{categories.length}</strong>
                </div>
              </div>

              <div className="admin-panel-card">
                <div className="admin-card-header">
                  <h3>API &amp; Payment Health</h3>
                </div>
                <div style={{ display: 'grid', gap: 8, fontSize: '0.88rem' }}>
                  <div>
                    API Server:{' '}
                    <strong style={{ color: backendStatus.online ? 'var(--teal)' : '#b91c1c' }}>
                      {backendStatus.online ? 'Connected (Express :5000)' : 'Offline'}
                    </strong>
                  </div>
                  <div>
                    Database:{' '}
                    <strong>
                      {backendStatus.dbMode === 'mongodb'
                        ? 'MongoDB via Mongoose'
                        : 'Local JSON Store (Add MONGODB_URI in server/.env for MongoDB Atlas)'}
                    </strong>
                  </div>
                  <div>
                    Razorpay:{' '}
                    <strong>
                      {backendStatus.razorpayConfigured
                        ? 'Live Keys Active'
                        : 'Test Simulator Mode (Add keys in server/.env)'}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="admin-panel-card">
                <div className="admin-card-header">
                  <h3>Catalog Preview</h3>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setActiveTab('products')}
                  >
                    Manage All
                  </button>
                </div>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Category</th>
                        <th>Price</th>
                        <th>Stock</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.slice(0, 5).map((p) => (
                        <tr key={p.id}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <img src={p.image} alt={p.title} className="admin-thumb" />
                              <div>
                                <strong>{p.title}</strong>
                                <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                                  {p.brand} • {p.sku}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>{p.category}</td>
                          <td>{formatINR(p.price)}</td>
                          <td>
                            <span className={`stock-pill ${p.inStock === false ? 'out' : 'in'}`}>
                              {p.inStock === false ? 'Out of Stock' : 'In Stock'}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-ghost"
                              onClick={() => openEditProduct(p)}
                            >
                              <Edit3 size={15} />
                              <span>Edit</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'products' && (
            <div className="admin-panel-card">
              <div className="admin-card-header">
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', flex: 1 }}>
                  <div className="search-box">
                    <Search size={15} />
                    <input
                      type="text"
                      placeholder="Search title, brand, SKU..."
                      value={prodSearch}
                      onChange={(e) => setProdSearch(e.target.value)}
                    />
                  </div>
                  <select
                    className="select-input"
                    value={prodCatFilter}
                    onChange={(e) => setProdCatFilter(e.target.value)}
                  >
                    <option value="All">All Categories</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <button type="button" className="btn btn-outline" onClick={handleResetCatalog}>
                  <RotateCcw size={15} />
                  <span>Restore Demo Catalog</span>
                </button>
              </div>

              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Price / MRP</th>
                      <th>Images</th>
                      <th>Stock</th>
                      <th>Featured</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <img src={p.image} alt={p.title} className="admin-thumb" />
                            <div>
                              <strong>{p.title}</strong>
                              <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                                {p.brand} • {p.sku}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>{p.category}</td>
                        <td>
                          <strong>{formatINR(p.price)}</strong>
                          {p.originalPrice > p.price && (
                            <div style={{ fontSize: '0.74rem', color: 'var(--ink-subtle)', textDecoration: 'line-through' }}>
                              {formatINR(p.originalPrice)}
                            </div>
                          )}
                        </td>
                        <td>{p.images?.length || 1} imgs</td>
                        <td>
                          <button
                            type="button"
                            className={`stock-pill ${p.inStock === false ? 'out' : 'in'}`}
                            onClick={() => handleToggleProduct(p, 'inStock')}
                          >
                            {p.inStock === false ? 'Out of Stock' : 'In Stock'}
                          </button>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-outline"
                            style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                            onClick={() => handleToggleProduct(p, 'featured')}
                          >
                            {p.featured ? 'Featured ★' : 'Standard'}
                          </button>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button
                              type="button"
                              className="btn btn-ghost"
                              onClick={() => openEditProduct(p)}
                              aria-label={`Edit ${p.title}`}
                            >
                              <Edit3 size={15} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost"
                              style={{ color: '#b91c1c' }}
                              onClick={() => handleDeleteProduct(p)}
                              aria-label={`Delete ${p.title}`}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'editor' && (
            <div className="admin-panel-card">
              <form className="form-grid" onSubmit={handleSaveProduct}>
                <div className="form-row-2">
                  <div className="field">
                    <label htmlFor="ed-title">Product Title *</label>
                    <input
                      id="ed-title"
                      required
                      placeholder="e.g., Pure Silk Banarasi Saree"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="ed-brand">Brand / Label</label>
                    <input
                      id="ed-brand"
                      placeholder="e.g., Kashi Looms"
                      value={form.brand}
                      onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="field">
                    <label>Category Mode</label>
                    <select
                      value={form.categoryMode}
                      onChange={(e) => setForm({ ...form, categoryMode: e.target.value })}
                    >
                      <option value="existing">Existing Department</option>
                      <option value="custom">+ Create New Department</option>
                    </select>
                  </div>
                  {form.categoryMode === 'existing' ? (
                    <div className="field">
                      <label htmlFor="ed-cat">Department</label>
                      <select
                        id="ed-cat"
                        value={form.category}
                        onChange={(e) => setForm({ ...form, category: e.target.value })}
                      >
                        {categories.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div className="field">
                      <label htmlFor="ed-custom-cat">New Department Name *</label>
                      <input
                        id="ed-custom-cat"
                        required
                        placeholder="e.g., Jewellery, Kurtis, Home Decor"
                        value={form.customCategory}
                        onChange={(e) => setForm({ ...form, customCategory: e.target.value })}
                      />
                    </div>
                  )}
                </div>

                <div className="form-row-2">
                  <div className="field">
                    <label htmlFor="ed-price">Selling Price (₹) *</label>
                    <input
                      id="ed-price"
                      type="number"
                      min="1"
                      required
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="ed-mrp">MRP / Original Price (₹)</label>
                    <input
                      id="ed-mrp"
                      type="number"
                      min="1"
                      value={form.originalPrice}
                      onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="field">
                    <label htmlFor="ed-sku">SKU Code</label>
                    <input
                      id="ed-sku"
                      placeholder="Auto-generated if blank"
                      value={form.sku}
                      onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="ed-badge">Highlight Badge</label>
                    <input
                      id="ed-badge"
                      placeholder="e.g., Bestseller, New Arrival"
                      value={form.badge}
                      onChange={(e) => setForm({ ...form, badge: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="field">
                    <label htmlFor="ed-vlabel">Variant Label</label>
                    <input
                      id="ed-vlabel"
                      value={form.variantLabel}
                      onChange={(e) => setForm({ ...form, variantLabel: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="ed-variants">Variant Options (comma separated)</label>
                    <input
                      id="ed-variants"
                      value={form.variantsInput}
                      onChange={(e) => setForm({ ...form, variantsInput: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="field">
                    <label htmlFor="ed-swatches">Color Swatches (hex, comma separated)</label>
                    <input
                      id="ed-swatches"
                      value={form.swatchesInput}
                      onChange={(e) => setForm({ ...form, swatchesInput: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="ed-upload">
                      <Upload size={13} style={{ display: 'inline', marginRight: 5 }} />
                      Upload up to 3 Images
                    </label>
                    <input
                      id="ed-upload"
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={uploading}
                      onChange={handleMultiFileUpload}
                    />
                  </div>
                </div>

                <div className="field">
                  <label>Product Gallery (3 Image URLs or choose Studio Preset)</label>
                  <div style={{ display: 'grid', gap: 8 }}>
                    <input
                      placeholder="Image 1 (Primary Front View)"
                      value={form.imageUrls[0]}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          imageUrls: [e.target.value, form.imageUrls[1], form.imageUrls[2]],
                        })
                      }
                    />
                    <div className="form-row-2">
                      <input
                        placeholder="Image 2 (Detail View)"
                        value={form.imageUrls[1]}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            imageUrls: [form.imageUrls[0], e.target.value, form.imageUrls[2]],
                          })
                        }
                      />
                      <input
                        placeholder="Image 3 (Alternate Angle)"
                        value={form.imageUrls[2]}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            imageUrls: [form.imageUrls[0], form.imageUrls[1], e.target.value],
                          })
                        }
                      />
                    </div>
                  </div>
                  <div className="preset-thumbs">
                    {PRESET_IMAGES.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        className={`preset-thumb ${form.imageUrls[0] === preset.url ? 'active' : ''}`}
                        onClick={() => handleSelectPreset(preset.url)}
                        title={`${preset.label} (loads 3 views)`}
                      >
                        <img src={preset.url} alt={preset.label} />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="field">
                    <label htmlFor="ed-desc">Description</label>
                    <textarea
                      id="ed-desc"
                      rows={3}
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="ed-specs">Key Highlights (one per line)</label>
                    <textarea
                      id="ed-specs"
                      rows={3}
                      value={form.specsInput}
                      onChange={(e) => setForm({ ...form, specsInput: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={form.inStock}
                      onChange={(e) => setForm({ ...form, inStock: e.target.checked })}
                    />
                    In Stock on Storefront
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={form.featured}
                      onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                    />
                    Feature at Top of Catalog
                  </label>
                </div>

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="submit"
                    className="btn btn-accent"
                    disabled={savingProduct || uploading}
                    style={{ padding: '12px 24px' }}
                  >
                    <CheckCircle2 size={17} />
                    <span>
                      {savingProduct
                        ? 'Saving...'
                        : form.id
                        ? 'Save Product Changes'
                        : 'Publish Product Live'}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setActiveTab('products')}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="admin-panel-card">
              <div className="admin-card-header">
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {['All', ...ORDER_STATUSES].map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`cat-pill ${orderStatusFilter === st ? 'active' : ''}`}
                      onClick={() => setOrderStatusFilter(st)}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="empty-state">
                  <Package size={32} color="var(--ink-subtle)" style={{ margin: '0 auto 8px' }} />
                  <h4 style={{ margin: '0 0 6px' }}>No orders found</h4>
                  <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
                    Customer orders from the storefront appear here in real time.
                  </p>
                </div>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Items</th>
                        <th>Payment</th>
                        <th>Total</th>
                        <th>Fulfilment</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.map((order) => (
                        <tr key={order.id}>
                          <td>
                            <strong>{order.orderNumber || order.id}</strong>
                            <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                              {new Date(order.createdAt).toLocaleDateString('en-IN')}
                            </div>
                          </td>
                          <td>
                            <strong>{order.customer?.fullName}</strong>
                            <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                              {order.customer?.phone} • {order.customer?.city} –{' '}
                              {order.customer?.pincode}
                            </div>
                          </td>
                          <td>
                            {order.items?.map((it, i) => (
                              <div key={i} style={{ fontSize: '0.82rem' }}>
                                {it.title} × {it.quantity}
                              </div>
                            ))}
                          </td>
                          <td>
                            <div>{order.paymentMethod || order.customer?.paymentMethod}</div>
                            <span className={`stock-pill ${order.paymentStatus === 'Paid' ? 'in' : ''}`}>
                              {order.paymentStatus || 'COD'}
                            </span>
                          </td>
                          <td>
                            <strong>{formatINR(order.total)}</strong>
                          </td>
                          <td>
                            <select
                              className="select-input"
                              value={order.status}
                              onChange={(e) => handleStatusChange(order.id, e.target.value)}
                            >
                              {ORDER_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'customers' && (
            <div className="admin-panel-card">
              <div className="admin-card-header">
                <h3>Registered Accounts ({customers.length})</h3>
              </div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customers.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <strong>{c.name}</strong>
                        </td>
                        <td>{c.email}</td>
                        <td>
                          <span className={`stock-pill ${c.role === 'admin' ? 'in' : ''}`}>
                            {c.role}
                          </span>
                        </td>
                        <td>
                          {c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="admin-panel-card">
              <form className="form-grid" onSubmit={handleSaveSettings}>
                <div className="form-row-2">
                  <div className="field">
                    <label htmlFor="set-announce">Storefront Announcement Bar Text</label>
                    <input
                      id="set-announce"
                      value={announcementText}
                      onChange={(e) => setAnnouncementText(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="set-ship">Free Shipping Threshold (₹)</label>
                    <input
                      id="set-ship"
                      type="number"
                      min="0"
                      value={freeShip}
                      onChange={(e) => setFreeShip(e.target.value)}
                    />
                  </div>
                </div>

                <div className="field">
                  <label>Active Promo Codes</label>
                  <div style={{ display: 'grid', gap: 8, marginBottom: 10 }}>
                    {coupons.map((cp) => (
                      <div
                        key={cp.code}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '10px 14px',
                          border: '1px solid var(--border)',
                          borderRadius: 10,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <Tag size={15} color="var(--accent)" />
                          <strong>{cp.code}</strong>
                          <span style={{ color: 'var(--ink-muted)', fontSize: '0.85rem' }}>
                            {cp.discountPercent}% OFF
                          </span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ color: '#b91c1c' }}
                          onClick={() =>
                            setCoupons((prev) => prev.filter((item) => item.code !== cp.code))
                          }
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <input
                      placeholder="New code (e.g. DIWALI20)"
                      value={newCouponCode}
                      onChange={(e) => setNewCouponCode(e.target.value)}
                      style={{ flex: 1, minWidth: 180 }}
                    />
                    <input
                      type="number"
                      min="1"
                      max="90"
                      value={newCouponPct}
                      onChange={(e) => setNewCouponPct(e.target.value)}
                      style={{ width: 110 }}
                    />
                    <button type="button" className="btn btn-outline" onClick={handleAddCoupon}>
                      <Plus size={15} />
                      <span>Add Code</span>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-accent"
                  disabled={savingSettings}
                  style={{ justifySelf: 'start', padding: '12px 22px' }}
                >
                  <CheckCircle2 size={16} />
                  <span>{savingSettings ? 'Saving...' : 'Save & Sync to Storefront'}</span>
                </button>
              </form>
            </div>
          )}
        </main>
      </div>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <CheckCircle2 size={17} color="#6ee7b7" />
          <span>{toast.message}</span>
        </div>
      )}
    </>
  );
}
