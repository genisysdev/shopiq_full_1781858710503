// ── Toast ──────────────────────────────────────────────────
function toast(msg, type = 'info') {
  const c = document.getElementById('toast-container');
  const t = document.createElement('div');
  t.className = `toast toast-${type}`;
  t.textContent = msg;
  c.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

// ── Cart badge ─────────────────────────────────────────────
async function updateCartBadge() {
  if (!getToken()) return;
  try {
    const cart = await ShopAPI.getCart();
    const total = (cart.items || []).reduce((s, i) => s + i.quantity, 0);
    document.querySelectorAll('.cart-count').forEach(el => {
      el.textContent = total;
      el.style.display = total > 0 ? 'inline' : 'none';
    });
  } catch {}
}

// ── Navbar ─────────────────────────────────────────────────
function renderNavbar() {
  const user = getUser();
  document.getElementById('navbar').innerHTML = `
    <nav class="navbar">
      <div class="container navbar-inner">
        <a class="navbar-brand" href="/" onclick="navigate('home');return false;">shop<span>IQ</span></a>
        <div class="navbar-search">
          <input type="text" id="search-input" placeholder="Search products..." onkeydown="if(event.key==='Enter')doSearch()">
          <button onclick="doSearch()">🔍</button>
        </div>
        <div class="navbar-actions">
          <a class="nav-btn" href="/" onclick="navigate('products');return false;">🛍️ Shop</a>
          <a class="nav-btn" href="/" onclick="navigate('cart');return false;">🛒 Cart <span class="cart-count" style="display:none">0</span></a>
          ${user
            ? `<a class="nav-btn" href="/" onclick="navigate('orders');return false;">📦 Orders</a>
               ${user.role === 'admin' ? `<a class="nav-btn" href="/" onclick="navigate('admin');return false;">⚙️ Admin</a>` : ''}
               <a class="nav-btn primary" href="/" onclick="logout();return false;">Logout</a>`
            : `<a class="nav-btn" href="/" onclick="navigate('login');return false;">Login</a>
               <a class="nav-btn primary" href="/" onclick="navigate('register');return false;">Sign Up</a>`
          }
        </div>
      </div>
    </nav>`;
  updateCartBadge();
}

function doSearch() {
  const q = document.getElementById('search-input')?.value?.trim();
  if (q) navigate('products', { search: q });
}

function logout() {
  clearAuth();
  renderNavbar();
  navigate('home');
  toast('Logged out successfully', 'info');
}

// ── Format helpers ─────────────────────────────────────────
function formatPrice(n) { return '₹' + Number(n).toLocaleString('en-IN'); }
function stars(r) { return '★'.repeat(Math.round(r)) + '☆'.repeat(5 - Math.round(r)); }
function timeAgo(dt) {
  const d = Math.floor((Date.now() - new Date(dt)) / 86400000);
  return d === 0 ? 'Today' : d === 1 ? 'Yesterday' : `${d} days ago`;
}

// ── Router ─────────────────────────────────────────────────
const routes = {};
function register(name, fn) { routes[name] = fn; }

function navigate(page, params = {}) {
  const main = document.getElementById('main');
  main.innerHTML = '<div class="loader"><div class="spinner"></div></div>';
  window.scrollTo(0, 0);
  const fn = routes[page];
  if (fn) fn(params);
  else main.innerHTML = `<div class="container page"><div class="empty-state"><div class="icon">🔍</div><h3>Page not found</h3><button class="btn btn-primary mt-16" onclick="navigate('home')">Go Home</button></div></div>`;
}

// ── Bootstrap ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  renderNavbar();
  navigate('home');
});
