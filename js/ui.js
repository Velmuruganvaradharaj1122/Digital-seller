/**
 * Thari & Co. — Shared UI Helpers & Layout Renderer (js/ui.js)
 * Zero duplicate header/footer/card/modal/toast code across pages.
 */
(function (global) {
  'use strict';

  const esc = (v) => global.ThariValidation.escapeHtml(v);

  function formatINR(amount) {
    const n = Number(amount);
    if (!Number.isFinite(n)) return '₹0';
    return '₹' + Math.round(n).toLocaleString('en-IN');
  }

  function getPricing(product) {
    const mrp = Math.max(0, Number(product.price) || 0);
    const discount = Math.min(90, Math.max(0, Number(product.discountPercent) || 0));
    const finalPrice = discount > 0 ? Math.round(mrp * (1 - discount / 100)) : mrp;
    const savings = mrp - finalPrice;
    return { mrp, discount, finalPrice, savings };
  }

  function resolveRelativeAsset(src) {
    const raw = String(src || '').trim();
    if (!raw) return '';
    if (/^https?:\/\//i.test(raw) || raw.startsWith('idb://')) return raw;
    const base = global.ThariStorage.getBasePath();
    if (base === '../' && raw.startsWith('assets/')) return '../' + raw;
    if (base === './' && raw.startsWith('../assets/')) return raw.slice(3);
    return raw;
  }

  function getStockInfo(stock) {
    const qty = Number(stock) || 0;
    if (qty <= 0) return { key: 'out', label: 'Out of Stock', cls: 'badge-out-stock' };
    if (qty <= 3) return { key: 'low', label: `Only ${qty} Left`, cls: 'badge-low-stock' };
    return { key: 'in', label: `In Stock (${qty})`, cls: 'badge-in-stock' };
  }

  const ICONS = {
    imageFallback: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="3" y="3" width="18" height="18"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>',
    close: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    whatsapp: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"/></svg>',
  };

  function getWhatsAppUrl(phone, message = '') {
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.length < 10) return null;
    const normalized = digits.length === 10 ? `91${digits}` : digits;
    const base = `https://wa.me/${normalized}`;
    return message ? `${base}?text=${encodeURIComponent(message)}` : base;
  }

  function buildImageHtml(src, alt, options = {}) {
    const { loading = 'lazy', cls = '', extra = '' } = options;
    const safeSrc = String(src || '').trim();
    if (!safeSrc || !global.ThariValidation.isSafeImageSrc(safeSrc)) {
      return `<div class="image-fallback" role="img" aria-label="${esc(alt || 'Saree image unavailable')}">
        ${ICONS.imageFallback}
        <span>Photograph unavailable</span>
      </div>`;
    }
    if (safeSrc.startsWith('idb://')) {
      return `<img class="${esc(cls)}" data-idb-src="${esc(safeSrc)}" alt="${esc(alt)}" loading="${esc(loading)}" ${extra}>`;
    }
    const resolved = resolveRelativeAsset(safeSrc);
    return `<img class="${esc(cls)}" src="${esc(resolved)}" data-fallback-alt="${esc(alt)}" alt="${esc(alt)}" loading="${esc(loading)}" ${extra}>`;
  }

  async function hydrateImages(root = document) {
    // Attach safe onerror fallback for standard images (no inline JS handlers!)
    root.querySelectorAll('img[data-fallback-alt]').forEach((img) => {
      if (img.dataset.boundErr) return;
      img.dataset.boundErr = '1';
      img.addEventListener('error', () => {
        const parent = img.parentElement;
        if (!parent || parent.dataset.errReplaced) return;
        parent.dataset.errReplaced = '1';
        const fallback = document.createElement('div');
        fallback.className = 'image-fallback';
        fallback.setAttribute('role', 'img');
        fallback.setAttribute('aria-label', img.alt || 'Image failed to load');
        fallback.innerHTML = `${ICONS.imageFallback}<span>Image unavailable</span>`;
        img.replaceWith(fallback);
      });
    });

    // Hydrate IndexedDB blob URLs
    const idbImgs = root.querySelectorAll('img[data-idb-src]');
    for (const img of idbImgs) {
      const ref = img.dataset.idbSrc;
      const url = await global.ThariDB.getImageUrl(ref);
      if (url) {
        img.src = url;
        img.removeAttribute('data-idb-src');
        img.addEventListener('error', () => {
          const fallback = document.createElement('div');
          fallback.className = 'image-fallback';
          fallback.innerHTML = `${ICONS.imageFallback}<span>Image unavailable</span>`;
          img.replaceWith(fallback);
        });
      } else {
        const fallback = document.createElement('div');
        fallback.className = 'image-fallback';
        fallback.innerHTML = `${ICONS.imageFallback}<span>Uploaded image missing</span>`;
        img.replaceWith(fallback);
      }
    }
  }

  function renderProductCard(product, categoryMap = {}) {
    const pricing = getPricing(product);
    const stock = getStockInfo(product.stock);
    const catName = categoryMap[product.categoryId]?.name || product.fabric;
    const primaryImg = (product.images && product.images[0]) || '';
    const detailHref = `product.html?id=${encodeURIComponent(product.id)}`;

    return `
      <article class="product-card" data-product-id="${esc(product.id)}">
        <a href="${esc(detailHref)}" class="product-card__media" aria-label="View ${esc(product.name)}">
          <div class="product-card__badges">
            ${pricing.discount > 0 ? `<span class="badge badge-discount">${pricing.discount}% Off</span>` : ''}
            ${product.newArrival ? `<span class="badge badge-new">New</span>` : ''}
            ${product.featured ? `<span class="badge badge-featured">Featured</span>` : ''}
          </div>
          ${buildImageHtml(primaryImg, product.name)}
        </a>
        <div class="product-card__body">
          <div class="product-card__meta">${esc(catName)} · ${esc(product.fabric)}</div>
          <a href="${esc(detailHref)}" class="product-card__title">${esc(product.name)}</a>
          <div class="price-row">
            <span class="price-current">${formatINR(pricing.finalPrice)}</span>
            ${pricing.discount > 0 ? `<span class="price-mrp">${formatINR(pricing.mrp)}</span>` : ''}
          </div>
          <div>
            <span class="badge ${stock.cls}">${esc(stock.label)}</span>
          </div>
          <div class="product-card__footer">
            <button type="button" class="btn btn-primary btn-sm btn-block" data-add-cart="${esc(product.id)}" ${stock.key === 'out' ? 'disabled aria-disabled="true"' : ''}>
              ${stock.key === 'out' ? 'Out of Stock' : 'Add to Cart'}
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function ensureToastContainer() {
    let el = document.getElementById('toast-container');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast-container';
      el.className = 'toast-container';
      el.setAttribute('aria-live', 'polite');
      el.setAttribute('aria-atomic', 'false');
      document.body.appendChild(el);
    }
    return el;
  }

  function showToast(message, type = 'info', duration = 3600) {
    const container = ensureToastContainer();
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.setAttribute('role', 'status');

    const span = document.createElement('span');
    span.textContent = message;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Dismiss notification');
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', () => toast.remove());

    toast.append(span, closeBtn);
    container.appendChild(toast);

    window.setTimeout(() => {
      if (toast.isConnected) toast.remove();
    }, duration);
  }

  function confirmModal({ title = 'Please Confirm', message = '', confirmText = 'Confirm', cancelText = 'Cancel', danger = false }) {
    return new Promise((resolve) => {
      const backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop';
      backdrop.innerHTML = `
        <div class="modal-dialog" role="alertdialog" aria-modal="true" aria-labelledby="modal-title" aria-describedby="modal-desc">
          <h3 id="modal-title">${esc(title)}</h3>
          <p id="modal-desc">${esc(message)}</p>
          <div class="modal-actions">
            <button type="button" class="btn btn-ghost" data-modal="cancel">${esc(cancelText)}</button>
            <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-modal="confirm">${esc(confirmText)}</button>
          </div>
        </div>
      `;

      const prevFocus = document.activeElement;
      const cleanup = (result) => {
        document.removeEventListener('keydown', onKey);
        backdrop.remove();
        if (prevFocus && typeof prevFocus.focus === 'function') prevFocus.focus();
        resolve(result);
      };
      const onKey = (e) => {
        if (e.key === 'Escape') cleanup(false);
      };

      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) cleanup(false);
      });
      backdrop.querySelector('[data-modal="cancel"]').addEventListener('click', () => cleanup(false));
      backdrop.querySelector('[data-modal="confirm"]').addEventListener('click', () => cleanup(true));

      document.addEventListener('keydown', onKey);
      document.body.appendChild(backdrop);
      backdrop.querySelector('[data-modal="cancel"]').focus();
    });
  }

  function updateCartBadge() {
    const count = global.ThariStorage.getCartCount();
    document.querySelectorAll('[data-cart-badge]').forEach((el) => {
      el.textContent = String(count);
      el.setAttribute('aria-label', `${count} item${count === 1 ? '' : 's'} in cart`);
    });
  }

  function bindGlobalAddToCart() {
    if (document.body.dataset.cartDelegated) return;
    document.body.dataset.cartDelegated = '1';
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-add-cart]');
      if (!btn || btn.disabled) return;
      const productId = btn.dataset.addCart;
      const res = global.ThariStorage.addToCart(productId, 1);
      if (res.ok) {
        updateCartBadge();
        const prod = global.ThariStorage.getProductById(productId);
        showToast(`Added "${prod ? prod.name : 'Saree'}" to your cart.`, 'success');
      } else {
        showToast(res.error || 'Could not add item to cart.', 'error');
      }
    });
  }

  function renderCustomerShell(activePage = 'home') {
    const settings = global.ThariStorage.getSettings();
    const headerHost = document.getElementById('site-header-root');
    const footerHost = document.getElementById('site-footer-root');
    const currentQ = new URLSearchParams(window.location.search).get('q') || '';

    const navItems = [
      { id: 'home', label: 'Home', href: 'index.html' },
      { id: 'shop', label: 'Shop All', href: 'shop.html' },
      { id: 'kanchipuram', label: 'Kanchipuram', href: 'shop.html?category=kanchipuram-silk' },
      { id: 'bridal', label: 'Bridal', href: 'shop.html?category=bridal' },
      { id: 'about', label: 'Heritage', href: 'about.html' },
      { id: 'contact', label: 'Contact', href: 'contact.html' },
    ];

    if (headerHost) {
      headerHost.innerHTML = `
        <a href="#main-content" class="skip-link">Skip to main content</a>
        ${settings.announcementText ? `<div class="announcement-bar">${esc(settings.announcementText)}</div>` : ''}
        <header class="site-header">
          <div class="container header-inner">
            <a href="index.html" class="brand" aria-label="${esc(settings.storeName)} Home">
              <img src="assets/images/branding/logo-mark.svg" alt="" class="brand-mark" width="42" height="42">
              <span class="brand-text">
                <span class="brand-name">${esc(settings.storeName)}</span>
                <span class="brand-tagline">${esc(settings.tagline)}</span>
              </span>
            </a>

            <nav class="primary-nav" aria-label="Primary navigation">
              ${navItems.map((n) => `<a href="${esc(n.href)}" class="nav-link ${activePage === n.id ? 'is-active' : ''}">${esc(n.label)}</a>`).join('')}
            </nav>

            <div class="header-actions">
              <form class="header-search" action="shop.html" method="get" role="search">
                <label for="header-search-input" class="sr-only">Search sarees</label>
                <input id="header-search-input" name="q" type="search" placeholder="Search weaves..." value="${esc(currentQ)}">
                <button type="submit" aria-label="Search">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
                </button>
              </form>
              <a href="admin/index.html" class="icon-btn" title="Open Demo Admin Dashboard (No Auth)">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.41 1.1H21a2 2 0 1 1 0 4h-.09c-.64.08-1.15.5-1.51 1.1Z"/></svg>
                <span class="btn-label-desktop">Admin</span>
              </a>
              <a href="cart.html" class="icon-btn cart-btn" aria-label="Shopping cart">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
                <span class="btn-label-desktop">Cart</span>
                <span class="cart-badge" data-cart-badge>0</span>
              </a>
              <button type="button" class="mobile-menu-btn" id="mobile-menu-open" aria-label="Open menu" aria-expanded="false" aria-controls="mobile-nav-drawer">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
              </button>
            </div>
          </div>
        </header>

        <div class="nav-drawer-backdrop" id="mobile-nav-backdrop"></div>
        <aside class="nav-drawer" id="mobile-nav-drawer" aria-label="Mobile navigation">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-family:var(--font-display);font-size:1.35rem;color:var(--color-burgundy-900);">${esc(settings.storeName)}</strong>
            <button type="button" class="btn btn-ghost btn-sm" id="mobile-menu-close" aria-label="Close menu">${ICONS.close}</button>
          </div>
          <form action="shop.html" method="get" role="search">
            <label for="mobile-search-input" class="sr-only">Search sarees</label>
            <input id="mobile-search-input" name="q" type="search" class="form-control" placeholder="Search sarees..." value="${esc(currentQ)}">
          </form>
          ${navItems.map((n) => `<a href="${esc(n.href)}">${esc(n.label)}</a>`).join('')}
          <a href="cart.html">Shopping Cart (<span data-cart-badge>0</span>)</a>
          <a href="admin/index.html">Admin Dashboard (Demo)</a>
        </aside>
      `;

      const openBtn = document.getElementById('mobile-menu-open');
      const closeBtn = document.getElementById('mobile-menu-close');
      const drawer = document.getElementById('mobile-nav-drawer');
      const backdrop = document.getElementById('mobile-nav-backdrop');
      const setOpen = (open) => {
        drawer.classList.toggle('is-open', open);
        backdrop.classList.toggle('is-open', open);
        openBtn.setAttribute('aria-expanded', String(open));
      };
      openBtn.addEventListener('click', () => setOpen(true));
      closeBtn.addEventListener('click', () => setOpen(false));
      backdrop.addEventListener('click', () => setOpen(false));
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && drawer.classList.contains('is-open')) setOpen(false);
      });

      // Keep body padding-top and sticky offsets synced with exact fixed header height
      const syncHeaderOffset = () => {
        const h = headerHost.getBoundingClientRect().height;
        if (h > 0) {
          document.documentElement.style.setProperty('--header-offset', `${Math.ceil(h)}px`);
        }
      };
      syncHeaderOffset();
      window.requestAnimationFrame(syncHeaderOffset);
      if (!window.__thariHeaderResizeBound) {
        window.__thariHeaderResizeBound = true;
        window.addEventListener('resize', syncHeaderOffset);
      }
      if (typeof ResizeObserver !== 'undefined' && !headerHost.dataset.roBound) {
        headerHost.dataset.roBound = '1';
        new ResizeObserver(syncHeaderOffset).observe(headerHost);
      }
    }

    if (footerHost) {
      const categories = global.ThariStorage.getCategories().filter((c) => c.active !== false).slice(0, 6);
      footerHost.innerHTML = `
        <footer class="site-footer">
          <div class="container">
            <div class="footer-grid">
              <div>
                <h3>${esc(settings.storeName)}</h3>
                <p>Celebrated Indian handloom sarees curated for heirloom elegance — from temple-bordered Kanchipuram silks to breathable handwoven cottons and linens.</p>
                <p style="font-size:0.8rem;color:var(--color-gold-400);">Phase 1 Static Storefront: Data edits persist in this browser only. No payment gateway or backend is connected.</p>
              </div>
              <div>
                <h3>Collections</h3>
                <ul class="footer-links">
                  ${categories.map((c) => `<li><a href="shop.html?category=${encodeURIComponent(c.id)}">${esc(c.name)}</a></li>`).join('')}
                </ul>
              </div>
              <div>
                <h3>Explore</h3>
                <ul class="footer-links">
                  <li><a href="shop.html">All Sarees</a></li>
                  <li><a href="cart.html">Shopping Cart</a></li>
                  <li><a href="about.html">Weaving Heritage</a></li>
                  <li><a href="contact.html">Contact Us</a></li>
                  <li><a href="admin/index.html">Admin Demo Console</a></li>
                </ul>
              </div>
              <div>
                <h3>Boutique</h3>
                <ul class="footer-links">
                  <li>${esc(settings.address)}</li>
                  <li>${esc(settings.phone)}</li>
                  <li><a href="mailto:${esc(settings.email)}">${esc(settings.email)}</a></li>
                  ${getWhatsAppUrl(settings.phone, `Hello ${settings.storeName}, I would like to enquire about your saree collection.`)
                    ? `<li><a href="${esc(getWhatsAppUrl(settings.phone, `Hello ${settings.storeName}, I would like to enquire about your saree collection.`))}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:0.35rem;color:var(--color-gold-400);">${ICONS.whatsapp}<span>WhatsApp Enquiry</span></a></li>`
                    : ''}
                  <li>${esc(settings.hours)}</li>
                </ul>
              </div>
            </div>
            <div class="footer-bottom">
              <span>© ${new Date().getFullYear()} ${esc(settings.storeName)}. Static Demo Build.</span>
              <span>Photography licensed via Wikimedia Commons · See <code>assets/images/IMAGE_CREDITS.md</code></span>
            </div>
          </div>
        </footer>
      `;
    }

    updateCartBadge();
    bindGlobalAddToCart();

    // Render any storage recovery warnings neatly
    const warnList = global.ThariStorage.getWarnings();
    const warnHost = document.getElementById('storage-warnings-root');
    if (warnHost && warnList.length > 0) {
      warnHost.innerHTML = warnList
        .map((w) => `<div class="container" style="margin-top:1rem;"><div class="notice-banner notice-banner--warning" role="alert"><span>${esc(w)}</span></div></div>`)
        .join('');
    }
  }

  function renderCategoryMap() {
    const map = {};
    global.ThariStorage.getCategories().forEach((c) => { map[c.id] = c; });
    return map;
  }

  function clearFormErrors(form) {
    form.querySelectorAll('.form-error:not([data-static-error])').forEach((el) => el.remove());
    form.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
  }

  function showFormErrors(form, errors) {
    clearFormErrors(form);
    let firstEl = null;
    Object.entries(errors || {}).forEach(([field, msg]) => {
      const input = form.querySelector(`[name="${field}"]`) || form.querySelector(`[data-error-for="${field}"]`);
      if (!input) return;
      if (input.classList) input.classList.add('is-invalid');
      const err = document.createElement('span');
      err.className = 'form-error';
      err.setAttribute('role', 'alert');
      err.textContent = msg;
      input.insertAdjacentElement('afterend', err);
      if (!firstEl && typeof input.focus === 'function') firstEl = input;
    });
    if (firstEl) firstEl.focus();
  }

  global.ThariUI = {
    ICONS,
    getWhatsAppUrl,
    formatINR,
    getPricing,
    getStockInfo,
    resolveRelativeAsset,
    buildImageHtml,
    hydrateImages,
    renderProductCard,
    renderCategoryMap,
    renderCustomerShell,
    updateCartBadge,
    showToast,
    confirmModal,
    clearFormErrors,
    showFormErrors,
  };
})(window);
