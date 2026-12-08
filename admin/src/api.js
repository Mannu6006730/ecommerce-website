const ADMIN_TOKEN_KEY = 'sa_shraddha_admin_token_v1';

export function getAdminToken() {
  return localStorage.getItem(ADMIN_TOKEN_KEY) || '';
}

export function setAdminToken(token) {
  if (token) {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
  }
}

async function request(url, options = {}) {
  const token = getAdminToken();
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const adminApi = {
  health: () => request('/api/health'),
  login: (payload) =>
    request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/api/auth/me'),
  getUsers: () => request('/api/auth/users'),

  getProducts: () => request('/api/products'),
  createProduct: (payload) =>
    request('/api/products', { method: 'POST', body: JSON.stringify(payload) }),
  updateProduct: (id, payload) =>
    request(`/api/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteProduct: (id) => request(`/api/products/${id}`, { method: 'DELETE' }),
  resetProducts: () => request('/api/products/reset', { method: 'POST' }),

  uploadImages: (files) => {
    const formData = new FormData();
    files.forEach((f) => formData.append('images', f));
    return request('/api/upload', { method: 'POST', body: formData });
  },

  getOrders: () => request('/api/orders'),
  updateOrderStatus: (id, status) =>
    request(`/api/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  getSettings: () => request('/api/settings'),
  updateSettings: (payload) =>
    request('/api/settings', { method: 'PUT', body: JSON.stringify(payload) }),
};

export function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export const PRESET_IMAGES = [
  { label: 'Banarasi Saree', url: '/images/saree-banarasi.jpg' },
  { label: 'Kanjeevaram Saree', url: '/images/saree-kanjeevaram.jpg' },
  { label: 'Organza Saree', url: '/images/saree-organza.jpg' },
  { label: 'Kundan Jhumka', url: '/images/acc-jhumka.jpg' },
  { label: 'Meenakari Bangles', url: '/images/acc-bangles.jpg' },
  { label: 'Court Sneakers', url: '/images/shoes-sneakers.jpg' },
  { label: 'Chelsea Boots', url: '/images/shoes-chelsea.jpg' },
  { label: 'Running Shoes', url: '/images/shoes-running.jpg' },
  { label: 'Classic Watch', url: '/images/watch-classic.jpg' },
  { label: 'Leather Tote', url: '/images/bag-tote.jpg' },
  { label: 'ANC Headphones', url: '/images/tech-headphones.jpg' },
  { label: 'Smartwatch', url: '/images/tech-smartwatch.jpg' },
  { label: 'Ceramic Lamp', url: '/images/home-lamp.jpg' },
];
