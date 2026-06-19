const API = window.location.origin || 'http://localhost:8000';

function getToken() { return localStorage.getItem('siq_token'); }
function getUser()  { try { return JSON.parse(localStorage.getItem('siq_user')); } catch { return null; } }
function setAuth(user, token) { localStorage.setItem('siq_user', JSON.stringify(user)); localStorage.setItem('siq_token', token); }
function clearAuth() { localStorage.removeItem('siq_user'); localStorage.removeItem('siq_token'); }

async function request(method, path, body = null, auth = false) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) { const t = getToken(); if (t) headers['Authorization'] = `Bearer ${t}`; }
  const res = await fetch(`${API}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Something went wrong');
  return data;
}

const ShopAPI = {
  // Auth
  login:    (email, password)  => request('POST', '/api/auth/login',    { email, password }),
  register: (name, email, password) => request('POST', '/api/auth/register', { name, email, password }),
  getMe:    ()                 => request('GET',  '/api/auth/me',        null, true),
  updateMe: (data)             => request('PUT',  '/api/auth/me',        data, true),
  toggleWishlist: (pid)        => request('PUT',  `/api/auth/wishlist/${pid}`, null, true),

  // Products
  getProducts: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request('GET', `/api/products${q ? '?' + q : ''}`);
  },
  getProduct:    (slug)        => request('GET',  `/api/products/${slug}`),
  getCategories: ()            => request('GET',  '/api/products/categories'),
  addReview: (id, rating, comment) => request('POST', `/api/products/${id}/reviews`, { rating, comment }, true),

  // Cart
  getCart:    ()               => request('GET',  '/api/cart/mine',      null, true),
  addToCart:  (product_id, quantity = 1) => request('POST', '/api/cart/add', { product_id, quantity }, true),
  updateCart: (product_id, quantity)     => request('PUT',  `/api/cart/${product_id}`, { quantity }, true),
  removeFromCart: (product_id)           => request('DELETE', `/api/cart/${product_id}`, null, true),
  clearCart:  ()               => request('DELETE', '/api/cart',         null, true),

  // Coupons
  applyCoupon: (code, cart_total) => request('POST', '/api/coupons/apply', { code, cart_total }, true),

  // Orders
  createOrder: (data)          => request('POST', '/api/orders',         data, true),
  getMyOrders: ()              => request('GET',  '/api/orders/mine',    null, true),
  getOrder:    (id)            => request('GET',  `/api/orders/${id}`,   null, true),

  // Admin
  getDashboard: ()             => request('GET',  '/api/admin/dashboard', null, true),
  getUsers:     ()             => request('GET',  '/api/admin/users',     null, true),
  getAllOrders: ()             => request('GET',  '/api/orders',          null, true),
};
