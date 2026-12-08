const TOKEN_KEY = 'sa_shraddha_token_v1';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(url, options = {}) {
  const token = getStoredToken();
  const headers = {
    ...(options.headers || {}),
  };

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  health: () => request('/api/health'),

  // Auth
  login: (payload) =>
    request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  register: (payload) =>
    request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/api/auth/me'),
  getUsers: () => request('/api/auth/users'),

  // Store Settings & Coupons
  getSettings: () => request('/api/settings'),
  updateSettings: (payload) =>
    request('/api/settings', { method: 'PUT', body: JSON.stringify(payload) }),

  // Products
  getProducts: () => request('/api/products'),
  createProduct: (payload) =>
    request('/api/products', { method: 'POST', body: JSON.stringify(payload) }),
  updateProduct: (id, payload) =>
    request(`/api/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteProduct: (id) =>
    request(`/api/products/${id}`, { method: 'DELETE' }),
  resetProducts: () => request('/api/products/reset', { method: 'POST' }),

  // Image Upload
  uploadImages: (files) => {
    const formData = new FormData();
    files.forEach((f) => formData.append('images', f));
    return request('/api/upload', { method: 'POST', body: formData });
  },

  // Orders
  createOrder: (payload) =>
    request('/api/orders', { method: 'POST', body: JSON.stringify(payload) }),
  getOrders: () => request('/api/orders'),
  updateOrderStatus: (id, status) =>
    request(`/api/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  // Razorpay Payment
  getPaymentConfig: () => request('/api/payment/config'),
  createRazorpayOrder: (amount) =>
    request('/api/payment/razorpay/order', {
      method: 'POST',
      body: JSON.stringify({ amount }),
    }),
  verifyRazorpayPayment: (payload) =>
    request('/api/payment/razorpay/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
