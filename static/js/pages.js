// ════════════════════════════════════════════════════════════
//  HOME PAGE
// ════════════════════════════════════════════════════════════
register('home', async () => {
  const main = document.getElementById('main');
  main.innerHTML = `
    <div class="hero">
      <div class="container">
        <h1>India's Own <span>Marketplace</span></h1>
        <p>Discover amazing products at unbeatable prices</p>
        <div class="hero-btns">
          <button class="btn btn-primary" onclick="navigate('products')">Shop Now →</button>
          <button class="btn btn-outline" onclick="navigate('products',{is_featured:true})">Featured Deals</button>
        </div>
      </div>
    </div>
    <div class="container page">
      <h2 class="section-title">Featured Products</h2>
      <div id="featured-grid" class="products-grid"><div class="loader"><div class="spinner"></div></div></div>
      <div class="mt-24">
        <h2 class="section-title">Best Sellers</h2>
        <div id="bestseller-grid" class="products-grid"><div class="loader"><div class="spinner"></div></div></div>
      </div>
    </div>`;

  try {
    const [feat, best] = await Promise.all([
      ShopAPI.getProducts({ is_featured: true, limit: 4 }),
      ShopAPI.getProducts({ sort: 'popular', limit: 8 }),
    ]);
    document.getElementById('featured-grid').innerHTML = feat.products.map(productCard).join('');
    document.getElementById('bestseller-grid').innerHTML = best.products.map(productCard).join('');
  } catch (e) {
    document.getElementById('featured-grid').innerHTML = `<p style="color:var(--danger)">${e.message}</p>`;
  }
});

// ════════════════════════════════════════════════════════════
//  PRODUCTS PAGE
// ════════════════════════════════════════════════════════════
register('products', async (params = {}) => {
  const main = document.getElementById('main');
  main.innerHTML = `
    <div class="container page">
      <div class="products-layout">
        <aside class="filters-panel">
          <div class="filter-title">🔧 Filters</div>
          <div class="filter-group">
            <label>Category</label>
            <select id="f-cat" onchange="applyFilters()">
              <option value="">All Categories</option>
              <option>Electronics</option><option>Fashion</option>
              <option>Home &amp; Kitchen</option><option>Sports</option>
              <option>Books</option><option>Beauty</option><option>Toys</option>
            </select>
          </div>
          <div class="filter-group">
            <label>Sort By</label>
            <select id="f-sort" onchange="applyFilters()">
              <option value="popular">Most Popular</option>
              <option value="newest">Newest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
              <option value="discount">Best Discount</option>
            </select>
          </div>
          <div class="filter-group">
            <label>Price Range (₹)</label>
            <div class="price-row">
              <input type="number" id="f-min" placeholder="Min" onchange="applyFilters()">
              <input type="number" id="f-max" placeholder="Max" onchange="applyFilters()">
            </div>
          </div>
          <div class="filter-group">
            <label><input type="checkbox" id="f-stock" onchange="applyFilters()"> In Stock Only</label>
          </div>
          <div class="filter-group">
            <label>Search</label>
            <input type="text" id="f-search" placeholder="Search..." value="${params.search || ''}" onkeydown="if(event.key==='Enter')applyFilters()">
          </div>
          <button class="btn btn-primary btn-full" onclick="applyFilters()">Apply</button>
          <button class="btn btn-outline btn-full mt-8" onclick="clearFilters()">Clear All</button>
        </aside>
        <div>
          <div id="products-result"></div>
          <div id="pagination" class="mt-16 text-center"></div>
        </div>
      </div>
    </div>`;

  if (params.category) { document.getElementById('f-cat').value = params.category; }
  if (params.search)   { document.getElementById('f-search').value = params.search; }
  if (params.is_featured) {}

  loadProducts(params);
});

window.currentFilters = {};
window.currentPage = 1;

async function loadProducts(extra = {}) {
  document.getElementById('products-result').innerHTML = '<div class="loader"><div class="spinner"></div></div>';
  const p = {
    sort:     document.getElementById('f-sort')?.value  || 'popular',
    page:     window.currentPage,
    limit:    12,
    ...extra,
  };
  const cat    = document.getElementById('f-cat')?.value;
  const min    = document.getElementById('f-min')?.value;
  const max    = document.getElementById('f-max')?.value;
  const stock  = document.getElementById('f-stock')?.checked;
  const search = document.getElementById('f-search')?.value?.trim();
  if (cat)    p.category  = cat;
  if (min)    p.min_price = min;
  if (max)    p.max_price = max;
  if (stock)  p.in_stock  = true;
  if (search) p.search    = search;

  try {
    const data = await ShopAPI.getProducts(p);
    if (!data.products.length) {
      document.getElementById('products-result').innerHTML = `<div class="empty-state"><div class="icon">📦</div><h3>No products found</h3><p>Try different filters</p></div>`;
      return;
    }
    document.getElementById('products-result').innerHTML = `
      <p style="font-size:13px;color:var(--muted);margin-bottom:16px">${data.total} products found</p>
      <div class="products-grid">${data.products.map(productCard).join('')}</div>`;
    renderPagination(data.page, data.pages);
  } catch (e) {
    document.getElementById('products-result').innerHTML = `<div class="alert alert-error">${e.message}</div>`;
  }
}

function applyFilters() { window.currentPage = 1; loadProducts(); }
function clearFilters() {
  ['f-cat','f-sort','f-min','f-max','f-search'].forEach(id => { const el = document.getElementById(id); if (el) el.value = el.tagName === 'SELECT' ? el.options[0].value : ''; });
  document.getElementById('f-stock').checked = false;
  window.currentPage = 1; loadProducts();
}

function renderPagination(page, pages) {
  if (pages <= 1) { document.getElementById('pagination').innerHTML = ''; return; }
  let html = '';
  if (page > 1) html += `<button class="btn btn-outline btn-sm" onclick="changePage(${page-1})">← Prev</button> `;
  html += `<span style="margin:0 12px;font-size:14px;color:var(--muted)">Page ${page} of ${pages}</span>`;
  if (page < pages) html += ` <button class="btn btn-outline btn-sm" onclick="changePage(${page+1})">Next →</button>`;
  document.getElementById('pagination').innerHTML = html;
}

function changePage(p) { window.currentPage = p; loadProducts(); window.scrollTo(0,0); }

// ════════════════════════════════════════════════════════════
//  PRODUCT CARD (reusable)
// ════════════════════════════════════════════════════════════
function productCard(p) {
  const img = p.images?.[0]?.url || 'https://via.placeholder.com/300x300?text=No+Image';
  const outOfStock = p.count_in_stock === 0;
  return `
    <div class="product-card" onclick="navigate('product',{slug:'${p.slug}'})">
      <img class="product-img" src="${img}" alt="${p.name}" loading="lazy" onerror="this.src='https://via.placeholder.com/300x300?text=No+Image'">
      <div class="product-body">
        ${p.badge ? `<div class="product-badge">${p.badge}</div>` : ''}
        <div class="product-name">${p.name}</div>
        <div class="product-brand">${p.brand}</div>
        <div class="product-rating">
          <span class="stars">${stars(p.rating || 0)}</span>
          <span class="rating-count">(${p.num_reviews || 0})</span>
        </div>
        <div class="product-price">
          <span class="price-current">${formatPrice(p.price)}</span>
          ${p.original_price ? `<span class="price-original">${formatPrice(p.original_price)}</span>` : ''}
          ${p.discount > 0 ? `<span class="price-discount">${Math.round(p.discount)}% off</span>` : ''}
        </div>
      </div>
      <div class="product-actions" onclick="event.stopPropagation()">
        <button class="btn-cart" ${outOfStock ? 'disabled' : ''} onclick="addToCart('${p.id || p._id}','${p.name}')">
          ${outOfStock ? 'Out of Stock' : '🛒 Add to Cart'}
        </button>
        <button class="btn-wish" onclick="wishlistToggle('${p.id || p._id}')">♡</button>
      </div>
    </div>`;
}

async function addToCart(productId, name) {
  if (!getToken()) { toast('Please login first', 'error'); navigate('login'); return; }
  try {
    await ShopAPI.addToCart(productId, 1);
    toast(`${name} added to cart!`, 'success');
    updateCartBadge();
  } catch (e) { toast(e.message, 'error'); }
}

async function wishlistToggle(productId) {
  if (!getToken()) { toast('Please login first', 'error'); navigate('login'); return; }
  try {
    await ShopAPI.toggleWishlist(productId);
    toast('Wishlist updated', 'success');
  } catch (e) { toast(e.message, 'error'); }
}

// ════════════════════════════════════════════════════════════
//  PRODUCT DETAIL PAGE
// ════════════════════════════════════════════════════════════
register('product', async ({ slug }) => {
  const main = document.getElementById('main');
  main.innerHTML = '<div class="container page"><div class="loader"><div class="spinner"></div></div></div>';
  try {
    const p = await ShopAPI.getProduct(slug);
    const img = p.images?.[0]?.url || 'https://via.placeholder.com/500?text=No+Image';
    const outOfStock = p.count_in_stock === 0;
    const specs = Object.entries(p.specs || {}).map(([k,v]) => `<div class="spec-row"><span class="spec-key">${k}</span><span class="spec-val">${v}</span></div>`).join('');

    main.innerHTML = `
      <div class="container page">
        <div class="breadcrumb">
          <a href="/" onclick="navigate('home');return false;">Home</a> /
          <a href="/" onclick="navigate('products',{category:'${p.category}'});return false;">${p.category}</a> /
          <span>${p.name}</span>
        </div>
        <div class="detail-grid">
          <div class="detail-img-wrap">
            <img class="detail-img" src="${img}" alt="${p.name}" onerror="this.src='https://via.placeholder.com/500?text=No+Image'">
          </div>
          <div>
            <div class="detail-badge">${p.category}</div>
            <h1 class="detail-name">${p.name}</h1>
            <div class="detail-brand">by ${p.brand}</div>
            <div class="product-rating mb-8">
              <span class="stars" style="font-size:16px">${stars(p.rating || 0)}</span>
              <span class="rating-count">${p.rating?.toFixed(1)} (${p.num_reviews} reviews)</span>
            </div>
            <div class="detail-price-row">
              <span class="detail-price">${formatPrice(p.price)}</span>
              ${p.original_price ? `<span class="detail-original">${formatPrice(p.original_price)}</span>` : ''}
              ${p.discount > 0 ? `<span class="detail-discount">${Math.round(p.discount)}% OFF</span>` : ''}
            </div>
            <p class="detail-desc">${p.description}</p>
            ${specs ? `<div class="detail-specs"><h4>Specifications</h4>${specs}</div>` : ''}
            <div class="qty-row">
              <div class="qty-control">
                <button class="qty-btn" onclick="changeQty(-1)">−</button>
                <input class="qty-val" id="qty" type="number" value="1" min="1" max="${p.count_in_stock}">
                <button class="qty-btn" onclick="changeQty(1)">+</button>
              </div>
              <span class="stock-badge ${outOfStock ? 'out-stock' : 'in-stock'}">
                ${outOfStock ? '❌ Out of Stock' : `✅ ${p.count_in_stock} in stock`}
              </span>
            </div>
            <div class="flex gap-8">
              <button class="btn btn-primary" style="flex:1" ${outOfStock ? 'disabled' : ''} onclick="addToCart('${p.id}',${JSON.stringify(p.name)})">
                🛒 Add to Cart
              </button>
              <button class="btn btn-accent" ${outOfStock ? 'disabled' : ''} onclick="buyNow('${p.id}',${JSON.stringify(p.name)})">
                ⚡ Buy Now
              </button>
            </div>
          </div>
        </div>

        <h2 class="section-title">Customer Reviews (${p.num_reviews})</h2>
        ${getToken() ? `
          <div style="background:var(--white);border-radius:var(--radius);box-shadow:var(--shadow);padding:20px;margin-bottom:20px">
            <h4 style="margin-bottom:12px">Write a Review</h4>
            <div class="form-group">
              <label>Rating</label>
              <select id="rev-rating" style="padding:8px;border:1.5px solid var(--border);border-radius:8px">
                <option value="5">⭐⭐⭐⭐⭐ Excellent</option>
                <option value="4">⭐⭐⭐⭐ Good</option>
                <option value="3">⭐⭐⭐ Average</option>
                <option value="2">⭐⭐ Poor</option>
                <option value="1">⭐ Terrible</option>
              </select>
            </div>
            <div class="form-group">
              <label>Comment</label>
              <textarea id="rev-comment" rows="3" style="width:100%;padding:10px;border:1.5px solid var(--border);border-radius:8px;resize:vertical" placeholder="Share your experience..."></textarea>
            </div>
            <button class="btn btn-primary" onclick="submitReview('${p.id}')">Submit Review</button>
          </div>` : `<p style="color:var(--muted);font-size:14px;margin-bottom:16px"><a href="/" onclick="navigate('login');return false;" style="color:var(--primary)">Login</a> to write a review</p>`}
        ${p.reviews?.length ? p.reviews.map(r => `
          <div style="background:var(--white);border-radius:var(--radius);box-shadow:var(--shadow);padding:16px;margin-bottom:12px">
            <div class="flex" style="justify-content:space-between;margin-bottom:6px">
              <strong>${r.name}</strong>
              <span class="stars">${stars(r.rating)}</span>
            </div>
            <p style="font-size:14px;color:var(--muted)">${r.comment}</p>
          </div>`).join('') : '<p style="color:var(--muted)">No reviews yet. Be the first!</p>'}
      </div>`;
  } catch(e) {
    main.innerHTML = `<div class="container page"><div class="alert alert-error">${e.message}</div></div>`;
  }
});

function changeQty(d) {
  const el = document.getElementById('qty');
  if (!el) return;
  el.value = Math.max(1, parseInt(el.value) + d);
}

async function buyNow(productId, name) {
  if (!getToken()) { toast('Please login first', 'error'); navigate('login'); return; }
  const qty = parseInt(document.getElementById('qty')?.value || 1);
  try {
    await ShopAPI.addToCart(productId, qty);
    toast('Proceeding to cart...', 'success');
    updateCartBadge();
    navigate('cart');
  } catch(e) { toast(e.message, 'error'); }
}

async function submitReview(productId) {
  const rating  = parseInt(document.getElementById('rev-rating').value);
  const comment = document.getElementById('rev-comment').value.trim();
  if (!comment) { toast('Please write a comment', 'error'); return; }
  try {
    await ShopAPI.addReview(productId, rating, comment);
    toast('Review submitted!', 'success');
    window.location.reload();
  } catch(e) { toast(e.message, 'error'); }
}

// ════════════════════════════════════════════════════════════
//  CART PAGE
// ════════════════════════════════════════════════════════════
register('cart', async () => {
  if (!getToken()) { navigate('login'); return; }
  const main = document.getElementById('main');
  main.innerHTML = '<div class="container page"><div class="loader"><div class="spinner"></div></div></div>';

  async function renderCart() {
    try {
      const cart = await ShopAPI.getCart();
      if (!cart.items?.length) {
        main.innerHTML = `<div class="container page"><div class="empty-state"><div class="icon">🛒</div><h3>Your cart is empty</h3><p>Add some products to get started</p><button class="btn btn-primary mt-16" onclick="navigate('products')">Shop Now</button></div></div>`;
        return;
      }
      const subtotal = cart.items.reduce((s,i) => s + i.price * i.quantity, 0);
      const discount = cart.discount_amount || 0;
      const shipping = subtotal >= 499 ? 0 : 40;
      const tax      = Math.round(subtotal * 0.18);
      const total    = subtotal + shipping + tax - discount;

      main.innerHTML = `
        <div class="container page">
          <h1 class="section-title">🛒 Shopping Cart (${cart.items.length} items)</h1>
          <div class="cart-layout">
            <div id="cart-items">
              ${cart.items.map(item => `
                <div class="cart-item">
                  <img class="cart-item-img" src="${item.product.image || 'https://via.placeholder.com/80'}" alt="${item.product.name}" onerror="this.src='https://via.placeholder.com/80'">
                  <div>
                    <div class="cart-item-name" onclick="navigate('product',{slug:'${item.product.slug}'})" style="cursor:pointer">${item.product.name}</div>
                    <div class="cart-item-brand">${item.product.brand}</div>
                    <div class="cart-item-price">${formatPrice(item.price)}</div>
                    <div class="qty-control mt-8" style="display:inline-flex">
                      <button class="qty-btn" onclick="updateQty('${item.product.id}', ${item.quantity - 1})">−</button>
                      <span class="qty-val">${item.quantity}</span>
                      <button class="qty-btn" onclick="updateQty('${item.product.id}', ${item.quantity + 1})">+</button>
                    </div>
                  </div>
                  <div style="text-align:right">
                    <div style="font-weight:700;font-size:16px;margin-bottom:8px">${formatPrice(item.price * item.quantity)}</div>
                    <button class="btn btn-danger btn-sm" onclick="removeItem('${item.product.id}')">Remove</button>
                  </div>
                </div>`).join('')}
            </div>
            <div class="cart-summary">
              <h3 style="margin-bottom:16px">Order Summary</h3>
              <div class="summary-row"><span>Subtotal</span><span>${formatPrice(subtotal)}</span></div>
              <div class="summary-row"><span>Shipping</span><span>${shipping === 0 ? 'FREE' : formatPrice(shipping)}</span></div>
              <div class="summary-row"><span>Tax (18%)</span><span>${formatPrice(tax)}</span></div>
              ${discount > 0 ? `<div class="summary-row" style="color:var(--success)"><span>Coupon Discount</span><span>-${formatPrice(discount)}</span></div>` : ''}
              <div class="summary-row summary-total"><span>Total</span><span>${formatPrice(total)}</span></div>
              <div class="coupon-row">
                <input type="text" id="coupon-input" placeholder="Coupon code" style="text-transform:uppercase">
                <button class="btn btn-outline btn-sm" onclick="applyCoupon(${subtotal})">Apply</button>
              </div>
              ${shipping > 0 ? `<p style="font-size:12px;color:var(--muted)">Add ${formatPrice(499 - subtotal)} more for FREE shipping</p>` : `<p style="font-size:12px;color:var(--success)">✅ You qualify for free shipping!</p>`}
              <button class="btn btn-primary btn-full mt-16" onclick="navigate('checkout')">Proceed to Checkout →</button>
              <button class="btn btn-outline btn-full mt-8" onclick="navigate('products')">Continue Shopping</button>
            </div>
          </div>
        </div>`;
    } catch(e) {
      main.innerHTML = `<div class="container page"><div class="alert alert-error">${e.message}</div></div>`;
    }
  }

  window.updateQty = async (pid, qty) => {
    if (qty < 1) { removeItem(pid); return; }
    try { await ShopAPI.updateCart(pid, qty); await renderCart(); updateCartBadge(); }
    catch(e) { toast(e.message, 'error'); }
  };
  window.removeItem = async (pid) => {
    try { await ShopAPI.removeFromCart(pid); await renderCart(); updateCartBadge(); toast('Item removed', 'info'); }
    catch(e) { toast(e.message, 'error'); }
  };
  window.applyCoupon = async (subtotal) => {
    const code = document.getElementById('coupon-input')?.value?.trim();
    if (!code) { toast('Enter a coupon code', 'error'); return; }
    try {
      const r = await ShopAPI.applyCoupon(code, subtotal);
      toast(`Coupon applied! You save ${formatPrice(r.discount_amount)}`, 'success');
      await renderCart();
    } catch(e) { toast(e.message, 'error'); }
  };

  await renderCart();
});

// ════════════════════════════════════════════════════════════
//  CHECKOUT PAGE
// ════════════════════════════════════════════════════════════
register('checkout', async () => {
  if (!getToken()) { navigate('login'); return; }
  const main = document.getElementById('main');
  const user = getUser();

  main.innerHTML = `
    <div class="container page" style="max-width:600px">
      <h1 class="section-title">Checkout</h1>
      <div style="background:var(--white);border-radius:var(--radius);box-shadow:var(--shadow);padding:24px">
        <h3 style="margin-bottom:16px">Shipping Address</h3>
        <div class="form-group"><label>Street</label><input id="street" type="text" value="${user?.address?.street || ''}"></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
          <div class="form-group"><label>City</label><input id="city" type="text" value="${user?.address?.city || ''}"></div>
          <div class="form-group"><label>State</label><input id="state" type="text" value="${user?.address?.state || ''}"></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
          <div class="form-group"><label>Pincode</label><input id="pincode" type="text" value="${user?.address?.pincode || ''}"></div>
          <div class="form-group"><label>Country</label><input id="country" type="text" value="${user?.address?.country || 'India'}"></div>
        </div>
        <hr class="divider">
        <h3 style="margin-bottom:16px">Payment Method</h3>
        <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:20px">
          ${[['cod','💵 Cash on Delivery'],['upi','📱 UPI'],['card','💳 Credit / Debit Card'],['netbanking','🏦 Net Banking']].map(([v,l]) => `
            <label style="display:flex;align-items:center;gap:10px;padding:10px 14px;border:1.5px solid var(--border);border-radius:var(--radius);cursor:pointer">
              <input type="radio" name="payment" value="${v}" ${v==='cod'?'checked':''}> ${l}
            </label>`).join('')}
        </div>
        <div id="checkout-error"></div>
        <button class="btn btn-primary btn-full" onclick="placeOrder()">Place Order 🎉</button>
      </div>
    </div>`;
});

async function placeOrder() {
  const get = id => document.getElementById(id)?.value?.trim();
  const address = { street: get('street'), city: get('city'), state: get('state'), pincode: get('pincode'), country: get('country') };
  if (!address.street || !address.city || !address.pincode) { document.getElementById('checkout-error').innerHTML = '<div class="alert alert-error">Please fill all address fields</div>'; return; }
  const payment_method = document.querySelector('input[name="payment"]:checked')?.value || 'cod';

  try {
    const cart = await ShopAPI.getCart();
    if (!cart.items?.length) { toast('Your cart is empty', 'error'); navigate('cart'); return; }
    const items = cart.items.map(i => ({ product: i.product.id, quantity: i.quantity }));
    const order = await ShopAPI.createOrder({ items, shipping_address: address, payment_method });
    toast('Order placed successfully! 🎉', 'success');
    updateCartBadge();
    navigate('orders');
  } catch(e) {
    document.getElementById('checkout-error').innerHTML = `<div class="alert alert-error">${e.message}</div>`;
  }
}

// ════════════════════════════════════════════════════════════
//  ORDERS PAGE
// ════════════════════════════════════════════════════════════
register('orders', async () => {
  if (!getToken()) { navigate('login'); return; }
  const main = document.getElementById('main');
  main.innerHTML = '<div class="container page"><div class="loader"><div class="spinner"></div></div></div>';
  try {
    const orders = await ShopAPI.getMyOrders();
    if (!orders.length) {
      main.innerHTML = `<div class="container page"><div class="empty-state"><div class="icon">📦</div><h3>No orders yet</h3><button class="btn btn-primary mt-16" onclick="navigate('products')">Start Shopping</button></div></div>`;
      return;
    }
    main.innerHTML = `
      <div class="container page">
        <h1 class="section-title">📦 My Orders</h1>
        ${orders.map(o => `
          <div class="order-card">
            <div class="order-header">
              <div>
                <div style="font-weight:700;margin-bottom:2px">Order #${o.id?.slice(-8).toUpperCase()}</div>
                <div class="order-id">${new Date(o.created_at).toLocaleDateString('en-IN', {day:'numeric',month:'short',year:'numeric'})}</div>
              </div>
              <span class="order-status status-${o.order_status}">${o.order_status}</span>
            </div>
            <div class="order-items-mini">
              ${o.items.map(i => `<img class="order-item-img" src="${i.image || 'https://via.placeholder.com/48'}" alt="${i.name}" title="${i.name}" onerror="this.src='https://via.placeholder.com/48'">`).join('')}
            </div>
            <div class="flex" style="justify-content:space-between;align-items:center">
              <span style="font-size:13px;color:var(--muted)">${o.items.length} item(s) · ${o.payment_method.toUpperCase()}</span>
              <span style="font-weight:700;font-size:17px">${formatPrice(o.total_price)}</span>
            </div>
          </div>`).join('')}
      </div>`;
  } catch(e) {
    main.innerHTML = `<div class="container page"><div class="alert alert-error">${e.message}</div></div>`;
  }
});

// ════════════════════════════════════════════════════════════
//  LOGIN PAGE
// ════════════════════════════════════════════════════════════
register('login', () => {
  document.getElementById('main').innerHTML = `
    <div class="auth-wrap">
      <div class="auth-card">
        <div class="auth-logo">shop<span>IQ</span></div>
        <h2 class="auth-title">Welcome back</h2>
        <p class="auth-sub">Sign in to your account</p>
        <div id="auth-error"></div>
        <div class="form-group"><label>Email</label><input id="l-email" type="email" placeholder="you@example.com"></div>
        <div class="form-group"><label>Password</label><input id="l-pwd" type="password" placeholder="••••••••" onkeydown="if(event.key==='Enter')doLogin()"></div>
        <button class="btn btn-primary btn-full mt-8" onclick="doLogin()">Sign In</button>
        <div style="margin:16px 0;text-align:center;font-size:13px;color:var(--muted)">— or try demo accounts —</div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-outline btn-sm" style="flex:1" onclick="fillDemo('admin@shopiq.com','Admin@1234')">Admin Demo</button>
          <button class="btn btn-outline btn-sm" style="flex:1" onclick="fillDemo('priya@example.com','User@1234')">User Demo</button>
        </div>
        <div class="auth-link">Don't have an account? <a href="/" onclick="navigate('register');return false;">Sign up</a></div>
      </div>
    </div>`;
});

function fillDemo(email, pwd) {
  document.getElementById('l-email').value = email;
  document.getElementById('l-pwd').value = pwd;
}

async function doLogin() {
  const email = document.getElementById('l-email').value.trim();
  const pwd   = document.getElementById('l-pwd').value;
  if (!email || !pwd) { document.getElementById('auth-error').innerHTML = '<div class="alert alert-error">Fill in all fields</div>'; return; }
  try {
    const data = await ShopAPI.login(email, pwd);
    setAuth(data, data.token);
    renderNavbar();
    toast(`Welcome back, ${data.name}! 👋`, 'success');
    navigate('home');
  } catch(e) {
    document.getElementById('auth-error').innerHTML = `<div class="alert alert-error">${e.message}</div>`;
  }
}

// ════════════════════════════════════════════════════════════
//  REGISTER PAGE
// ════════════════════════════════════════════════════════════
register('register', () => {
  document.getElementById('main').innerHTML = `
    <div class="auth-wrap">
      <div class="auth-card">
        <div class="auth-logo">shop<span>IQ</span></div>
        <h2 class="auth-title">Create account</h2>
        <p class="auth-sub">Join thousands of happy shoppers</p>
        <div id="auth-error"></div>
        <div class="form-group"><label>Full Name</label><input id="r-name" type="text" placeholder="Priya Sharma"></div>
        <div class="form-group"><label>Email</label><input id="r-email" type="email" placeholder="you@example.com"></div>
        <div class="form-group"><label>Password</label><input id="r-pwd" type="password" placeholder="Min 6 characters"></div>
        <button class="btn btn-primary btn-full mt-8" onclick="doRegister()">Create Account</button>
        <div class="auth-link">Already have an account? <a href="/" onclick="navigate('login');return false;">Sign in</a></div>
      </div>
    </div>`;
});

async function doRegister() {
  const name  = document.getElementById('r-name').value.trim();
  const email = document.getElementById('r-email').value.trim();
  const pwd   = document.getElementById('r-pwd').value;
  if (!name || !email || !pwd) { document.getElementById('auth-error').innerHTML = '<div class="alert alert-error">Fill in all fields</div>'; return; }
  if (pwd.length < 6)          { document.getElementById('auth-error').innerHTML = '<div class="alert alert-error">Password must be at least 6 characters</div>'; return; }
  try {
    const data = await ShopAPI.register(name, email, pwd);
    setAuth(data, data.token);
    renderNavbar();
    toast(`Welcome to ShopIQ, ${data.name}! 🎉`, 'success');
    navigate('home');
  } catch(e) {
    document.getElementById('auth-error').innerHTML = `<div class="alert alert-error">${e.message}</div>`;
  }
}

// ════════════════════════════════════════════════════════════
//  ADMIN PAGE
// ════════════════════════════════════════════════════════════
register('admin', async () => {
  const user = getUser();
  if (!user || user.role !== 'admin') { toast('Admin access required', 'error'); navigate('home'); return; }
  const main = document.getElementById('main');
  main.innerHTML = `
    <div class="admin-layout">
      <aside class="admin-sidebar">
        <div class="admin-sidebar-logo">shop<span>IQ</span> Admin</div>
        <div class="admin-nav-link active" onclick="loadAdminTab('dashboard',this)">📊 Dashboard</div>
        <div class="admin-nav-link" onclick="loadAdminTab('products',this)">📦 Products</div>
        <div class="admin-nav-link" onclick="loadAdminTab('orders',this)">🚚 Orders</div>
        <div class="admin-nav-link" onclick="loadAdminTab('users',this)">👥 Users</div>
      </aside>
      <div class="admin-main" id="admin-content">
        <div class="loader"><div class="spinner"></div></div>
      </div>
    </div>`;
  loadAdminTab('dashboard', document.querySelector('.admin-nav-link'));
});

async function loadAdminTab(tab, el) {
  document.querySelectorAll('.admin-nav-link').forEach(l => l.classList.remove('active'));
  if (el) el.classList.add('active');
  const content = document.getElementById('admin-content');
  content.innerHTML = '<div class="loader"><div class="spinner"></div></div>';

  if (tab === 'dashboard') {
    try {
      const d = await ShopAPI.getDashboard();
      const s = d.stats;
      content.innerHTML = `
        <h2 style="margin-bottom:20px">Dashboard</h2>
        <div class="stats-grid">
          <div class="stat-card"><div class="stat-label">Total Revenue</div><div class="stat-value">${formatPrice(s.total_revenue)}</div><div class="stat-icon">💰</div></div>
          <div class="stat-card"><div class="stat-label">Total Orders</div><div class="stat-value">${s.total_orders}</div><div class="stat-icon">📦</div></div>
          <div class="stat-card"><div class="stat-label">Total Products</div><div class="stat-value">${s.total_products}</div><div class="stat-icon">🛍️</div></div>
          <div class="stat-card"><div class="stat-label">Total Users</div><div class="stat-value">${s.total_users}</div><div class="stat-icon">👥</div></div>
        </div>
        <h3 style="margin-bottom:12px">Recent Orders</h3>
        <div class="data-table">
          <table>
            <thead><tr><th>Order ID</th><th>Items</th><th>Total</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              ${d.recent_orders.map(o => `
                <tr>
                  <td style="font-family:monospace">#${o.id?.slice(-8).toUpperCase()}</td>
                  <td>${o.items?.length} items</td>
                  <td style="font-weight:700">${formatPrice(o.total_price)}</td>
                  <td><span class="order-status status-${o.order_status}">${o.order_status}</span></td>
                  <td>${new Date(o.created_at).toLocaleDateString('en-IN')}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
        ${d.low_stock_products.length ? `
          <h3 style="margin:20px 0 12px">⚠️ Low Stock Products</h3>
          <div class="data-table">
            <table>
              <thead><tr><th>Product</th><th>Brand</th><th>Stock</th></tr></thead>
              <tbody>${d.low_stock_products.map(p => `<tr><td>${p.name}</td><td>${p.brand}</td><td style="color:var(--danger);font-weight:700">${p.count_in_stock}</td></tr>`).join('')}</tbody>
            </table>
          </div>` : ''}`;
    } catch(e) { content.innerHTML = `<div class="alert alert-error">${e.message}</div>`; }

  } else if (tab === 'orders') {
    try {
      const orders = await ShopAPI.getAllOrders();
      content.innerHTML = `
        <h2 style="margin-bottom:20px">All Orders (${orders.length})</h2>
        <div class="data-table">
          <table>
            <thead><tr><th>Order ID</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>${orders.map(o => `
              <tr>
                <td style="font-family:monospace">#${o.id?.slice(-8).toUpperCase()}</td>
                <td>${o.items?.length}</td>
                <td style="font-weight:700">${formatPrice(o.total_price)}</td>
                <td style="text-transform:uppercase;font-size:12px">${o.payment_method}</td>
                <td><span class="order-status status-${o.order_status}">${o.order_status}</span></td>
                <td>${new Date(o.created_at).toLocaleDateString('en-IN')}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>`;
    } catch(e) { content.innerHTML = `<div class="alert alert-error">${e.message}</div>`; }

  } else if (tab === 'users') {
    try {
      const users = await ShopAPI.getUsers();
      content.innerHTML = `
        <h2 style="margin-bottom:20px">All Users (${users.length})</h2>
        <div class="data-table">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Joined</th></tr></thead>
            <tbody>${users.map(u => `
              <tr>
                <td style="font-weight:600">${u.name}</td>
                <td style="color:var(--muted)">${u.email}</td>
                <td><span style="padding:2px 10px;border-radius:20px;font-size:11px;font-weight:700;background:${u.role==='admin'?'#dbeafe':'#f3f4f6'};color:${u.role==='admin'?'#1d4ed8':'#374151'}">${u.role}</span></td>
                <td><span style="color:${u.is_active?'var(--success)':'var(--danger)'}">${u.is_active?'Active':'Inactive'}</span></td>
                <td>${u.id?.slice(-6)}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>`;
    } catch(e) { content.innerHTML = `<div class="alert alert-error">${e.message}</div>`; }

  } else if (tab === 'products') {
    try {
      const data = await ShopAPI.getProducts({ limit: 50 });
      content.innerHTML = `
        <h2 style="margin-bottom:20px">All Products (${data.total})</h2>
        <div class="data-table">
          <table>
            <thead><tr><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Rating</th><th>Sold</th></tr></thead>
            <tbody>${data.products.map(p => `
              <tr style="cursor:pointer" onclick="navigate('product',{slug:'${p.slug}'})">
                <td style="font-weight:600">${p.name}</td>
                <td style="font-size:12px;color:var(--muted)">${p.category}</td>
                <td style="font-weight:700">${formatPrice(p.price)}</td>
                <td style="color:${p.count_in_stock === 0 ? 'var(--danger)' : p.count_in_stock < 5 ? 'var(--warning)' : 'var(--success)'};font-weight:600">${p.count_in_stock}</td>
                <td>${(p.rating || 0).toFixed(1)} ⭐</td>
                <td>${p.num_sold}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>`;
    } catch(e) { content.innerHTML = `<div class="alert alert-error">${e.message}</div>`; }
  }
}
