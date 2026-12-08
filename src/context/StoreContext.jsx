import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_CATEGORIES, INITIAL_PRODUCTS } from '../data/initialCatalog';
import { api, getStoredToken, setStoredToken } from '../services/api';

const StoreContext = createContext(null);

const STORAGE_KEYS = {
  CART: 'sa_shraddha_cart_v3',
  WISHLIST: 'sa_shraddha_wishlist_v3',
  ORDERS_GUEST: 'sa_shraddha_guest_orders_v1',
};

const DEFAULT_SETTINGS = {
  storeName: 'S.A Shraddha Enterprises',
  announcementText: 'Complimentary Express Shipping on orders ₹1,999+',
  freeShippingThreshold: 1999,
  coupons: [
    { code: 'WELCOME10', discountPercent: 10, active: true },
    { code: 'FESTIVE15', discountPercent: 15, active: true },
  ],
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function broadcastCatalogSync() {
  try {
    const channel = new BroadcastChannel('sa_shraddha_sync');
    channel.postMessage({ type: 'SYNC_STORE', ts: Date.now() });
    channel.close();
  } catch {
    // BroadcastChannel unsupported fallback handled by focus listener
  }
}

export function StoreProvider({ children }) {
  const [products, setProducts] = useState(INITIAL_PRODUCTS);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [storeSettings, setStoreSettings] = useState(DEFAULT_SETTINGS);
  const [cart, setCart] = useState(() => readStorage(STORAGE_KEYS.CART, []));
  const [wishlist, setWishlist] = useState(() => readStorage(STORAGE_KEYS.WISHLIST, []));
  const [orders, setOrders] = useState(() => readStorage(STORAGE_KEYS.ORDERS_GUEST, []));
  const [customers, setCustomers] = useState([]);

  // Backend & Auth state
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [backendStatus, setBackendStatus] = useState({
    online: false,
    dbMode: 'checking',
    razorpayConfigured: false,
  });
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  // Storefront filter & UI state
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [maxPrice, setMaxPrice] = useState('all');
  const [minRating, setMinRating] = useState('all');
  const [couponCode, setCouponCode] = useState('');
  const [toast, setToast] = useState(null);

  // Modals & drawers
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  const showToast = useCallback((message) => {
    setToast({ id: Date.now(), message });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Sync cart & wishlist locally
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(wishlist));
  }, [wishlist]);

  const refreshCatalog = useCallback(async () => {
    try {
      const [health, catalogData, settingsData] = await Promise.all([
        api.health(),
        api.getProducts(),
        api.getSettings(),
      ]);
      setBackendStatus({
        online: true,
        dbMode: health.dbMode,
        razorpayConfigured: health.razorpayConfigured,
      });
      if (Array.isArray(catalogData.products)) {
        const liveList = catalogData.products;
        setProducts(liveList);
        const derivedCats = Array.from(
          new Set(liveList.map((p) => p.category))
        ).filter(Boolean);
        setCategories(derivedCats.length ? derivedCats : DEFAULT_CATEGORIES);

        // Keep Cart items and open Quick View synced with live DB prices & titles
        setCart((prevCart) =>
          prevCart
            .map((entry) => {
              const fresh = liveList.find((p) => p.id === entry.productId);
              if (!fresh) return null;
              return {
                ...entry,
                title: fresh.title,
                price: fresh.price,
                image: fresh.image,
                category: fresh.category,
              };
            })
            .filter(Boolean)
        );
        setSelectedProduct((prevSel) =>
          prevSel ? liveList.find((p) => p.id === prevSel.id) || null : null
        );
      }
      if (settingsData?.settings) {
        setStoreSettings(settingsData.settings);
      }
    } catch {
      setBackendStatus({
        online: false,
        dbMode: 'offline',
        razorpayConfigured: false,
      });
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  const refreshAdminData = useCallback(async (loggedInUser) => {
    if (!loggedInUser) {
      setOrders(readStorage(STORAGE_KEYS.ORDERS_GUEST, []));
      setCustomers([]);
      return;
    }
    try {
      const data = await api.getOrders();
      setOrders(data.orders || []);
      if (loggedInUser.role === 'admin') {
        const usersData = await api.getUsers();
        setCustomers(usersData.users || []);
      }
    } catch {
      // ignore if offline
    }
  }, []);

  // Boot: restore token + load live catalog
  useEffect(() => {
    refreshCatalog();
    const token = getStoredToken();
    if (!token) {
      setAuthChecked(true);
      return;
    }
    api
      .me()
      .then((res) => {
        setUser(res.user);
        return refreshAdminData(res.user);
      })
      .catch(() => {
        setStoredToken('');
        setUser(null);
      })
      .finally(() => setAuthChecked(true));
  }, [refreshCatalog, refreshAdminData]);

  // Live Cross-Origin SSE & Focus Sync (Standalone Admin :5174 -> Storefront :5173)
  useEffect(() => {
    let channel;
    let sse;
    try {
      channel = new BroadcastChannel('sa_shraddha_sync');
      channel.onmessage = (event) => {
        if (event.data?.type === 'SYNC_STORE') {
          refreshCatalog();
        }
      };
    } catch {
      // ignore
    }

    try {
      sse = new EventSource('/api/events');
      sse.onmessage = (event) => {
        const data = JSON.parse(event.data || '{}');
        if (
          data.type &&
          data.type !== 'connected' &&
          data.type !== 'order-created'
        ) {
          refreshCatalog();
        }
      };
    } catch {
      // fallback to focus listener
    }

    const onFocus = () => {
      refreshCatalog();
    };
    window.addEventListener('focus', onFocus);

    return () => {
      if (channel) channel.close();
      if (sse) sse.close();
      window.removeEventListener('focus', onFocus);
    };
  }, [refreshCatalog]);

  // Auth actions
  const login = async (credentials) => {
    const res = await api.login(credentials);
    setStoredToken(res.token);
    setUser(res.user);
    await refreshAdminData(res.user);
    showToast(`Welcome back, ${res.user.name}!`);
    return res.user;
  };

  const register = async (payload) => {
    const res = await api.register(payload);
    setStoredToken(res.token);
    setUser(res.user);
    await refreshAdminData(res.user);
    showToast(`Account created for ${res.user.name}`);
    return res.user;
  };

  const logout = () => {
    setStoredToken('');
    setUser(null);
    setCustomers([]);
    setOrders(readStorage(STORAGE_KEYS.ORDERS_GUEST, []));
    showToast('Signed out');
  };

  // Dynamic filtering & sorting
  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const list = products.filter((item) => {
      const matchesCat = activeCategory === 'All' || item.category === activeCategory;
      const matchesQuery =
        !query ||
        item.title.toLowerCase().includes(query) ||
        (item.brand || '').toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query);

      const matchesPrice =
        maxPrice === 'all' ||
        (maxPrice === 'under3000' && item.price < 3000) ||
        (maxPrice === '3000to5000' && item.price >= 3000 && item.price <= 5000) ||
        (maxPrice === 'above5000' && item.price > 5000);

      const matchesRating =
        minRating === 'all' || (minRating === '4.8' && item.rating >= 4.8);

      return matchesCat && matchesQuery && matchesPrice && matchesRating;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sortBy === 'rating') {
      return [...list].sort((a, b) => b.rating - a.rating);
    }
    return [...list].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }, [products, activeCategory, searchQuery, sortBy, maxPrice, minRating]);

  const resetAllFilters = () => {
    setActiveCategory('All');
    setSearchQuery('');
    setSortBy('featured');
    setMaxPrice('all');
    setMinRating('all');
  };

  // Cart operations
  const addToCart = (product, variant, quantity = 1) => {
    if (product.inStock === false) {
      showToast('This product is currently out of stock');
      return;
    }
    const chosenVariant = variant || product.variants?.[0] || 'Standard';
    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (entry) => entry.productId === product.id && entry.variant === chosenVariant
      );
      if (existingIdx > -1) {
        const next = [...prev];
        next[existingIdx] = {
          ...next[existingIdx],
          quantity: next[existingIdx].quantity + quantity,
        };
        return next;
      }
      return [
        ...prev,
        {
          key: `${product.id}__${chosenVariant}`,
          productId: product.id,
          title: product.title,
          price: product.price,
          image: product.image,
          category: product.category,
          variant: chosenVariant,
          quantity,
        },
      ];
    });
    showToast(`Added "${product.title}" to your bag`);
  };

  const updateCartQuantity = (key, delta) => {
    setCart((prev) =>
      prev
        .map((item) => (item.key === key ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (key) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const toggleWishlist = (productId) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist');
      return next;
    });
  };

  // Cart totals (driven by dynamic Store Settings!)
  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );
  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const discountRate = useMemo(() => {
    const code = couponCode.trim().toUpperCase();
    if (!code) return 0;
    const match = (storeSettings.coupons || []).find(
      (c) => c.active !== false && c.code.toUpperCase() === code
    );
    return match ? match.discountPercent / 100 : 0;
  }, [couponCode, storeSettings.coupons]);

  const freeShippingThreshold = Number(storeSettings.freeShippingThreshold ?? 1999);
  const discountAmount = Math.round(cartSubtotal * discountRate);
  const shippingFee = cartSubtotal === 0 || cartSubtotal >= freeShippingThreshold ? 0 : 99;
  const cartTotal = Math.max(0, cartSubtotal - discountAmount + shippingFee);

  // Admin Catalog Operations (Connected to Express + MongoDB/Local Store)
  const addProduct = async (newProduct) => {
    const res = await api.createProduct(newProduct);
    const created = res.product;
    setProducts((prev) => [created, ...prev]);
    if (created.category && !categories.includes(created.category)) {
      setCategories((prev) => [...prev, created.category]);
    }
    broadcastCatalogSync();
    showToast(`Published "${created.title}" live to storefront!`);
    return created;
  };

  const updateProduct = async (productId, updates) => {
    const res = await api.updateProduct(productId, updates);
    const updated = res.product;
    setProducts((prev) => {
      const next = prev.map((p) => (p.id === productId ? updated : p));
      const derivedCats = Array.from(new Set(next.map((p) => p.category))).filter(Boolean);
      setCategories(derivedCats.length ? derivedCats : DEFAULT_CATEGORIES);
      return next;
    });
    broadcastCatalogSync();
    showToast(`Updated "${updated.title}"`);
    return updated;
  };

  const deleteProduct = async (productId) => {
    await api.deleteProduct(productId);
    setProducts((prev) => {
      const next = prev.filter((p) => p.id !== productId);
      const derivedCats = Array.from(new Set(next.map((p) => p.category))).filter(Boolean);
      setCategories(derivedCats.length ? derivedCats : DEFAULT_CATEGORIES);
      return next;
    });
    setCart((prev) => prev.filter((c) => c.productId !== productId));
    setWishlist((prev) => prev.filter((id) => id !== productId));
    broadcastCatalogSync();
    showToast('Product deleted from store & database');
  };

  const resetCatalog = async () => {
    const res = await api.resetProducts();
    setProducts(res.products);
    setCategories(res.categories);
    resetAllFilters();
    broadcastCatalogSync();
    showToast('Demo catalog restored');
  };

  const saveStoreSettings = async (updates) => {
    const res = await api.updateSettings(updates);
    setStoreSettings(res.settings);
    broadcastCatalogSync();
    showToast('Store settings updated live!');
    return res.settings;
  };

  // Order placement via Express API
  const placeOrder = async (customerDetails, paymentMeta = {}) => {
    const res = await api.createOrder({
      items: cart,
      customer: customerDetails,
      couponCode,
      paymentMeta,
    });
    const order = res.order;

    setOrders((prev) => {
      const next = [order, ...prev];
      if (!user) {
        localStorage.setItem(STORAGE_KEYS.ORDERS_GUEST, JSON.stringify(next));
      }
      return next;
    });
    setCart([]);
    setCouponCode('');
    broadcastCatalogSync();
    showToast(`Order ${order.orderNumber} confirmed!`);
    return order;
  };

  const updateOrderStatus = async (orderId, status) => {
    const res = await api.updateOrderStatus(orderId, status);
    setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
    showToast(`Order status updated to ${status}`);
  };

  const value = {
    products,
    categories,
    filteredProducts,
    loadingCatalog,
    backendStatus,
    storeSettings,
    freeShippingThreshold,
    refreshCatalog,
    user,
    authChecked,
    customers,
    login,
    register,
    logout,
    cart,
    wishlist,
    orders,
    refreshOrders: refreshAdminData,
    activeCategory,
    setActiveCategory,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    maxPrice,
    setMaxPrice,
    minRating,
    setMinRating,
    resetAllFilters,
    couponCode,
    setCouponCode,
    cartCount,
    cartSubtotal,
    discountRate,
    discountAmount,
    shippingFee,
    cartTotal,
    toast,
    showToast,
    selectedProduct,
    setSelectedProduct,
    isCartOpen,
    setIsCartOpen,
    isWishlistOpen,
    setIsWishlistOpen,
    isCheckoutOpen,
    setIsCheckoutOpen,
    isOrdersOpen,
    setIsOrdersOpen,
    isAuthOpen,
    setIsAuthOpen,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    toggleWishlist,
    addProduct,
    updateProduct,
    deleteProduct,
    resetCatalog,
    saveStoreSettings,
    placeOrder,
    updateOrderStatus,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
