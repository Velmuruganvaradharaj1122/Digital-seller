/**
 * Thari & Co. — Shared UI Helpers, V3 Editorial Product Cards, Quick View & Cart Drawer (js/ui.js)
 * Single source of truth for header, footer, cards, modals, toasts, and shopping micro-interactions.
 */
(function (global) {
  'use strict';

  const esc = (v) => global.ThariValidation.escapeHtml(v);

  const ICONS = {
    imageFallback: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="3" y="3" width="18" height="18"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>',
    close: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    heart: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8Z"/></svg>',
    heartFilled: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8Z"/></svg>',
    eye: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
    check: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="m20 6-11 11-5-5"/></svg>',
    bag: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
    whatsapp: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"/></svg>',
  };

  function getWhatsAppUrl(phone, message = '') {
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.length < 10) return null;
    const normalized = digits.length === 10 ? `91${digits}` : digits;
    const base = `https://wa.me/${normalized}`;
    return message ? `${base}?text=${encodeURIComponent(message)}` : base;
  }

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
    if (qty <= 0) return { key: 'out', label: 'Sold out', cls: 'badge-out-stock' };
    if (qty <= 3) return { key: 'low', label: `Only ${qty} left`, cls: 'badge-low-stock' };
    return { key: 'in', label: 'In stock', cls: 'badge-in-stock' };
  }

  // Intelligent single promotional badge (strictly max 1 per card, real data only)
  function getPrimaryBadge(product, pricing) {
    if ((Number(product.stock) || 0) <= 0) {
      return { label: 'Sold Out', cls: 'pcard__badge--soldout' };
    }
    if (pricing.discount > 0) {
      return { label: `−${pricing.discount}%`, cls: 'pcard__badge--discount' };
    }
    if (product.featured) {
      return { label: 'Exclusive', cls: 'pcard__badge--exclusive' };
    }
    if (product.bestSeller) {
      return { label: 'Bestseller', cls: 'pcard__badge--bestseller' };
    }
    if (product.newArrival) {
      return { label: 'New Arrival', cls: 'pcard__badge--new' };
    }
    return null;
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
    root.querySelectorAll('img[data-fallback-alt]').forEach((img) => {
      if (img.dataset.boundErr) return;
      img.dataset.boundErr = '1';

      const markLoaded = () => {
        const frame = img.closest('.pcard__media');
        if (frame) frame.classList.add('is-loaded');
      };

      if (img.complete && img.naturalWidth > 0) {
        markLoaded();
      } else {
        img.addEventListener('load', markLoaded, { once: true });
      }

      img.addEventListener('error', () => {
        markLoaded();
        const parent = img.parentElement;
        if (!parent || parent.dataset.errReplaced) return;
        // Keep primary card layout stable on error
        if (img.classList.contains('pcard__img--secondary')) {
          img.remove();
          const frame = parent.closest('.pcard__media');
          if (frame) frame.classList.remove('has-secondary');
          return;
        }
        parent.dataset.errReplaced = '1';
        const fallback = document.createElement('div');
        fallback.className = 'image-fallback';
        fallback.setAttribute('role', 'img');
        fallback.setAttribute('aria-label', img.alt || 'Image failed to load');
        fallback.innerHTML = `${ICONS.imageFallback}<span>Image unavailable</span>`;
        img.replaceWith(fallback);
      });
    });

    const idbImgs = root.querySelectorAll('img[data-idb-src]');
    for (const img of idbImgs) {
      const ref = img.dataset.idbSrc;
      const url = await global.ThariDB.getImageUrl(ref);
      const frame = img.closest('.pcard__media');
      if (url) {
        img.addEventListener('load', () => { if (frame) frame.classList.add('is-loaded'); }, { once: true });
        img.src = url;
        img.removeAttribute('data-idb-src');
        img.addEventListener('error', () => {
          if (frame) frame.classList.add('is-loaded');
          const fallback = document.createElement('div');
          fallback.className = 'image-fallback';
          fallback.innerHTML = `${ICONS.imageFallback}<span>Image unavailable</span>`;
          img.replaceWith(fallback);
        });
      } else {
        if (frame) frame.classList.add('is-loaded');
        const fallback = document.createElement('div');
        fallback.className = 'image-fallback';
        fallback.innerHTML = `${ICONS.imageFallback}<span>Uploaded image missing</span>`;
        img.replaceWith(fallback);
      }
    }
  }

  // Reusable V3 Compact Luxury Editorial Product Card
  function renderProductCard(product, categoryMap = {}) {
    const pricing = getPricing(product);
    const stock = getStockInfo(product.stock);
    const badge = getPrimaryBadge(product, pricing);
    const collectionName = product.collection || categoryMap[product.categoryId]?.name || product.fabric;
    const images = Array.isArray(product.images) ? product.images.filter(Boolean) : [];
    const primaryImg = images[0] || '';
    const secondaryImg = images[1] || '';
    const detailHref = `product.html?id=${encodeURIComponent(product.id)}`;
    const wishlisted = global.ThariStorage && typeof global.ThariStorage.isWishlisted === 'function'
      ? global.ThariStorage.isWishlisted(product.id)
      : false;

    // Show interactive color swatches ONLY when 2+ real variants exist (zero fake variants!)
    const realVariants = Array.isArray(product.variants) ? product.variants.filter((v) => v && v.name) : [];
    const showSwatches = realVariants.length >= 2;
    const visibleSwatches = realVariants.slice(0, 4);
    const extraCount = realVariants.length - visibleSwatches.length;

    return `
      <article class="pcard" data-product-id="${esc(product.id)}">
        <div class="pcard__media ${secondaryImg ? 'has-secondary' : ''}" data-swipe-media="${esc(product.id)}">
          ${badge ? `<span class="pcard__badge ${badge.cls}">${esc(badge.label)}</span>` : ''}

          <div class="pcard__actions">
            <button type="button" class="pcard__icon-btn pcard__icon-btn--wl ${wishlisted ? 'is-wishlisted' : ''}" data-wishlist-toggle="${esc(product.id)}" aria-pressed="${wishlisted}" aria-label="${wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}" title="${wishlisted ? 'Saved to wishlist' : 'Save to wishlist'}">
              ${wishlisted ? ICONS.heartFilled : ICONS.heart}
            </button>
            <button type="button" class="pcard__icon-btn pcard__icon-btn--qv" data-quick-view="${esc(product.id)}" aria-label="Quick view ${esc(product.name)}" title="Quick View">
              ${ICONS.eye}
            </button>
          </div>

          <a href="${esc(detailHref)}" class="pcard__link" aria-label="View ${esc(product.name)}">
            ${buildImageHtml(primaryImg, product.name, { cls: 'pcard__img pcard__img--primary' })}
            ${secondaryImg ? buildImageHtml(secondaryImg, `${product.name} alternate view`, { cls: 'pcard__img pcard__img--secondary' }) : ''}
          </a>

          ${secondaryImg ? `
            <div class="pcard__dots" aria-hidden="true">
              <span class="pcard__dot is-active" data-dot="0"></span>
              <span class="pcard__dot" data-dot="1"></span>
            </div>
          ` : ''}
        </div>

        <div class="pcard__body">
          <div class="pcard__collection">${esc(collectionName)}</div>
          <a href="${esc(detailHref)}" class="pcard__title">${esc(product.name)}</a>
          <div class="pcard__pricing">
            <span class="pcard__price">${formatINR(pricing.finalPrice)}</span>
            ${pricing.discount > 0 ? `<span class="pcard__mrp">${formatINR(pricing.mrp)}</span>` : ''}
          </div>

          ${showSwatches ? `
            <div class="pcard__swatches" role="group" aria-label="Color variants">
              ${visibleSwatches.map((v, i) => `
                <button type="button" class="pcard__swatch ${i === 0 ? 'is-active' : ''}" data-variant-swatch="${esc(product.id)}" data-variant-img="${esc(v.image || '')}" data-variant-name="${esc(v.name)}" title="${esc(v.name)}" aria-label="Color ${esc(v.name)}" style="background:${esc(v.hex || '#641E32')};"></button>
              `).join('')}
              ${extraCount > 0 ? `<span class="pcard__swatch-more">+${extraCount}</span>` : ''}
            </div>
          ` : ''}

          <div class="pcard__stock ${stock.key === 'low' ? 'pcard__stock--low' : stock.key === 'out' ? 'pcard__stock--out' : ''}">
            <span class="pcard__stock-dot" aria-hidden="true"></span>
            <span>${esc(stock.label)}</span>
          </div>

          <div class="pcard__footer">
            <button type="button" class="pcard__add" data-add-cart="${esc(product.id)}" ${stock.key === 'out' ? 'disabled aria-disabled="true"' : ''}>
              ${stock.key === 'out' ? 'Sold Out' : 'Add to Bag'}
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

  function showToast(message, type = 'info', duration = 3200) {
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
      const onKey = (e) => { if (e.key === 'Escape') cleanup(false); };

      backdrop.addEventListener('click', (e) => { if (e.target === backdrop) cleanup(false); });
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
      el.setAttribute('aria-label', `${count} item${count === 1 ? '' : 's'} in bag`);
    });
  }

  function updateWishlistBadge() {
    const count = global.ThariStorage.getWishlistCount();
    document.querySelectorAll('[data-wishlist-badge]').forEach((el) => {
      el.textContent = String(count);
      el.setAttribute('data-empty', count === 0 ? '1' : '0');
    });
    // Keep all visible wishlist heart buttons synced across the page
    document.querySelectorAll('[data-wishlist-toggle]').forEach((btn) => {
      const saved = global.ThariStorage.isWishlisted(btn.dataset.wishlistToggle);
      btn.classList.toggle('is-wishlisted', saved);
      btn.setAttribute('aria-pressed', String(saved));
      btn.setAttribute('aria-label', saved ? 'Remove from wishlist' : 'Add to wishlist');
      btn.innerHTML = saved ? ICONS.heartFilled : ICONS.heart;
    });
  }

  // Quick View Accessible Modal
  function openQuickView(productId) {
    const product = global.ThariStorage.getProductById(productId);
    if (!product || product.active === false) {
      showToast('This saree is no longer available.', 'error');
      return;
    }

    const existing = document.getElementById('qv-backdrop');
    if (existing) existing.remove();

    const prevFocus = document.activeElement;
    const catMap = renderCategoryMap();
    const pricing = getPricing(product);
    const stock = getStockInfo(product.stock);
    const images = (Array.isArray(product.images) && product.images.length > 0) ? product.images : [''];
    const realVariants = Array.isArray(product.variants) ? product.variants.filter((v) => v && v.name) : [];
    const collectionName = product.collection || catMap[product.categoryId]?.name || product.fabric;
    const wishlisted = global.ThariStorage.isWishlisted(product.id);

    const backdrop = document.createElement('div');
    backdrop.id = 'qv-backdrop';
    backdrop.className = 'qv-backdrop';
    backdrop.innerHTML = `
      <div class="qv-dialog" role="dialog" aria-modal="true" aria-labelledby="qv-title">
        <button type="button" class="qv-close" id="qv-close-btn" aria-label="Close quick view">${ICONS.close}</button>
        <div class="qv-media">
          <div class="qv-main-img" id="qv-main-img">
            ${buildImageHtml(images[0], product.name, { loading: 'eager' })}
          </div>
          ${images.length > 1 ? `
            <div class="qv-thumbs" role="tablist" aria-label="Quick view images">
              ${images.map((src, i) => `
                <button type="button" class="qv-thumb ${i === 0 ? 'is-active' : ''}" data-qv-thumb="${i}" aria-label="View image ${i + 1}">
                  ${buildImageHtml(src, `${product.name} thumbnail ${i + 1}`, { loading: 'eager' })}
                </button>
              `).join('')}
            </div>
          ` : ''}
        </div>

        <div class="qv-info">
          <span class="pcard__collection">${esc(collectionName)}</span>
          <h2 class="qv-title" id="qv-title">${esc(product.name)}</h2>
          <div class="pcard__pricing">
            <span class="price-current" style="font-size:1.25rem;">${formatINR(pricing.finalPrice)}</span>
            ${pricing.discount > 0 ? `<span class="price-mrp">${formatINR(pricing.mrp)}</span><span class="price-save">−${pricing.discount}%</span>` : ''}
          </div>
          <div class="pcard__stock ${stock.key === 'low' ? 'pcard__stock--low' : stock.key === 'out' ? 'pcard__stock--out' : ''}">
            <span class="pcard__stock-dot" aria-hidden="true"></span>
            <span>${esc(stock.label)}${stock.key === 'in' ? ` (${product.stock} available)` : ''}</span>
          </div>

          <dl class="qv-meta">
            <dt>Fabric</dt><dd>${esc(product.fabric)}</dd>
            <dt>Color</dt><dd id="qv-color-label">${esc(product.color)}</dd>
            <dt>Origin</dt><dd>${esc(product.origin || 'Handwoven in India')}</dd>
            <dt>SKU</dt><dd>${esc(product.sku || product.id)}</dd>
          </dl>

          ${realVariants.length >= 2 ? `
            <div>
              <span style="display:block;font-size:0.72rem;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:var(--v3-muted);margin-bottom:5px;">Color Variants</span>
              <div class="pcard__swatches">
                ${realVariants.map((v, i) => `
                  <button type="button" class="pcard__swatch ${i === 0 ? 'is-active' : ''}" data-qv-var="${esc(v.name)}" data-qv-var-img="${esc(v.image || '')}" title="${esc(v.name)}" aria-label="Select ${esc(v.name)}" style="background:${esc(v.hex || '#641E32')};width:20px;height:20px;"></button>
                `).join('')}
              </div>
            </div>
          ` : ''}

          <div style="display:flex;align-items:center;gap:10px;margin-top:4px;flex-wrap:wrap;">
            <div class="qty-stepper" aria-label="Quantity">
              <button type="button" id="qv-dec" aria-label="Decrease quantity" ${stock.key === 'out' ? 'disabled' : ''}>−</button>
              <input id="qv-qty" type="number" min="1" max="${Math.max(1, product.stock)}" value="1" ${stock.key === 'out' ? 'disabled' : ''}>
              <button type="button" id="qv-inc" aria-label="Increase quantity" ${stock.key === 'out' ? 'disabled' : ''}>+</button>
            </div>
            <button type="button" class="btn btn-primary" id="qv-add-btn" style="flex:1;" ${stock.key === 'out' ? 'disabled' : ''}>
              ${stock.key === 'out' ? 'Sold Out' : 'Add to Bag'}
            </button>
            <button type="button" class="pcard__icon-btn ${wishlisted ? 'is-wishlisted' : ''}" data-wishlist-toggle="${esc(product.id)}" style="width:38px;height:38px;" aria-label="${wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}">
              ${wishlisted ? ICONS.heartFilled : ICONS.heart}
            </button>
          </div>
          <div id="qv-err" class="form-error" style="display:none;"></div>

          <a href="product.html?id=${encodeURIComponent(product.id)}" class="btn btn-outline btn-sm btn-block" style="margin-top:auto;">View Full Details</a>
        </div>
      </div>
    `;

    const close = () => {
      document.removeEventListener('keydown', onKey);
      backdrop.remove();
      if (prevFocus && typeof prevFocus.focus === 'function') prevFocus.focus();
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };

    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
    backdrop.querySelector('#qv-close-btn').addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    document.body.appendChild(backdrop);

    const swapMainImg = (src) => {
      if (!src) return;
      const box = backdrop.querySelector('#qv-main-img');
      box.innerHTML = buildImageHtml(src, product.name, { loading: 'eager' });
      hydrateImages(box);
    };

    backdrop.querySelectorAll('[data-qv-thumb]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.qvThumb);
        backdrop.querySelectorAll('[data-qv-thumb]').forEach((t, i) => t.classList.toggle('is-active', i === idx));
        swapMainImg(images[idx]);
      });
    });

    backdrop.querySelectorAll('[data-qv-var]').forEach((btn) => {
      btn.addEventListener('click', () => {
        backdrop.querySelectorAll('[data-qv-var]').forEach((s) => s.classList.remove('is-active'));
        btn.classList.add('is-active');
        backdrop.querySelector('#qv-color-label').textContent = btn.dataset.qvVar;
        if (btn.dataset.qvVarImg) swapMainImg(btn.dataset.qvVarImg);
      });
    });

    const qtyInput = backdrop.querySelector('#qv-qty');
    const errEl = backdrop.querySelector('#qv-err');
    backdrop.querySelector('#qv-dec').addEventListener('click', () => {
      qtyInput.value = String(Math.max(1, (parseInt(qtyInput.value, 10) || 1) - 1));
      errEl.style.display = 'none';
    });
    backdrop.querySelector('#qv-inc').addEventListener('click', () => {
      const cur = Math.max(1, parseInt(qtyInput.value, 10) || 1);
      if (cur >= product.stock) {
        errEl.textContent = `Only ${product.stock} available in stock.`;
        errEl.style.display = 'block';
        return;
      }
      qtyInput.value = String(cur + 1);
      errEl.style.display = 'none';
    });
    backdrop.querySelector('#qv-add-btn').addEventListener('click', () => {
      const qty = parseInt(qtyInput.value, 10);
      const res = global.ThariStorage.addToCart(product.id, qty);
      if (!res.ok) {
        errEl.textContent = res.error;
        errEl.style.display = 'block';
        return;
      }
      updateCartBadge();
      close();
      openCartDrawer();
      showToast(`Added "${product.name}" to your bag.`, 'success');
    });

    hydrateImages(backdrop);
    backdrop.querySelector('#qv-close-btn').focus();
  }

  // Slide-Over Cart Preview Drawer
  function ensureCartDrawer() {
    let drawer = document.getElementById('cart-preview-drawer');
    if (drawer) return drawer;
    const backdrop = document.createElement('div');
    backdrop.id = 'cart-preview-backdrop';
    backdrop.className = 'cdrawer-backdrop';
    backdrop.addEventListener('click', closeCartDrawer);

    drawer = document.createElement('aside');
    drawer.id = 'cart-preview-drawer';
    drawer.className = 'cdrawer';
    drawer.setAttribute('aria-label', 'Shopping bag preview');
    drawer.innerHTML = `
      <div class="cdrawer__head">
        <h2>Your Bag (<span data-cart-badge>0</span>)</h2>
        <button type="button" class="qv-close" style="position:static;" id="cdrawer-close-btn" aria-label="Close bag">${ICONS.close}</button>
      </div>
      <div class="cdrawer__body" id="cdrawer-body"></div>
      <div class="cdrawer__foot" id="cdrawer-foot"></div>
    `;
    document.body.append(backdrop, drawer);
    drawer.querySelector('#cdrawer-close-btn').addEventListener('click', closeCartDrawer);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) closeCartDrawer();
    });
    return drawer;
  }

  function renderCartDrawerContents() {
    ensureCartDrawer();
    const body = document.getElementById('cdrawer-body');
    const foot = document.getElementById('cdrawer-foot');
    const { cart } = global.ThariStorage.pruneCart();
    updateCartBadge();

    if (cart.length === 0) {
      body.innerHTML = `
        <div class="empty-state" style="padding:2rem 1rem;border-style:solid;">
          <h3>Your bag is empty</h3>
          <p>Discover curated Kanchipuram silks, cottons, linens, and bridal weaves.</p>
          <a href="shop.html" class="btn btn-primary btn-sm">Shop Collection</a>
        </div>
      `;
      foot.innerHTML = '';
      return;
    }

    let subtotal = 0;
    body.innerHTML = cart.map((line) => {
      const p = global.ThariStorage.getProductById(line.productId);
      if (!p) return '';
      const pr = getPricing(p);
      subtotal += pr.finalPrice * line.qty;
      return `
        <div class="cdrawer__item">
          <a href="product.html?id=${encodeURIComponent(p.id)}" class="cdrawer__thumb">
            ${buildImageHtml((p.images && p.images[0]) || '', p.name)}
          </a>
          <div style="min-width:0;">
            <a href="product.html?id=${encodeURIComponent(p.id)}" class="cdrawer__title">${esc(p.name)}</a>
            <div style="font-size:0.78rem;color:var(--v3-muted);margin-bottom:4px;">${formatINR(pr.finalPrice)}</div>
            <div class="qty-stepper" style="height:26px;">
              <button type="button" data-cd-step="-1" data-cd-pid="${esc(p.id)}" style="width:24px;height:24px;font-size:0.85rem;" ${line.qty <= 1 ? 'disabled' : ''}>−</button>
              <input type="text" readonly value="${line.qty}" style="width:28px;height:24px;font-size:0.78rem;" aria-label="Quantity">
              <button type="button" data-cd-step="1" data-cd-pid="${esc(p.id)}" style="width:24px;height:24px;font-size:0.85rem;" ${line.qty >= p.stock ? 'disabled' : ''}>+</button>
            </div>
          </div>
          <button type="button" data-cd-rm="${esc(p.id)}" style="background:none;border:0;color:var(--v3-muted);padding:2px;" aria-label="Remove ${esc(p.name)}">${ICONS.close}</button>
        </div>
      `;
    }).join('');

    foot.innerHTML = `
      <div class="summary-row" style="padding:0 0 6px;font-weight:600;">
        <span>Subtotal</span><span>${formatINR(subtotal)}</span>
      </div>
      <a href="cart.html" class="btn btn-outline btn-sm btn-block">View Full Bag</a>
      <a href="checkout.html" class="btn btn-primary btn-sm btn-block">Order Summary</a>
    `;

    body.querySelectorAll('[data-cd-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.cdPid;
        const delta = Number(btn.dataset.cdStep);
        const cur = global.ThariStorage.getCart().find((i) => i.productId === pid);
        if (!cur) return;
        const res = global.ThariStorage.updateCartQty(pid, cur.qty + delta);
        if (!res.ok) showToast(res.error, 'error');
        renderCartDrawerContents();
      });
    });
    body.querySelectorAll('[data-cd-rm]').forEach((btn) => {
      btn.addEventListener('click', () => {
        global.ThariStorage.removeFromCart(btn.dataset.cdRm);
        renderCartDrawerContents();
      });
    });
    hydrateImages(body);
  }

  function openCartDrawer() {
    ensureCartDrawer();
    renderCartDrawerContents();
    document.getElementById('cart-preview-backdrop').classList.add('is-open');
    document.getElementById('cart-preview-drawer').classList.add('is-open');
  }

  function closeCartDrawer() {
    const bd = document.getElementById('cart-preview-backdrop');
    const dr = document.getElementById('cart-preview-drawer');
    if (bd) bd.classList.remove('is-open');
    if (dr) dr.classList.remove('is-open');
  }

  // Event delegation for Add to Bag, Wishlist, Quick View, Swatches & Touch Swipe
  function bindGlobalCardInteractions() {
    if (document.body.dataset.cardsV3Bound) return;
    document.body.dataset.cardsV3Bound = '1';

    document.addEventListener('click', (e) => {
      // 1. Add to Bag with instant Added feedback + duplicate-click guard
      const addBtn = e.target.closest('[data-add-cart]');
      if (addBtn && !addBtn.disabled && !addBtn.dataset.adding) {
        addBtn.dataset.adding = '1';
        const productId = addBtn.dataset.addCart;
        const res = global.ThariStorage.addToCart(productId, 1);
        if (res.ok) {
          updateCartBadge();
          const prod = global.ThariStorage.getProductById(productId);
          addBtn.classList.add('is-added');
          addBtn.innerHTML = `${ICONS.check}<span>Added</span>`;
          showToast(`Added "${prod ? prod.name : 'Saree'}" to your bag.`, 'success');
          window.setTimeout(() => {
            if (addBtn.isConnected) {
              addBtn.classList.remove('is-added');
              addBtn.textContent = 'Add to Bag';
              delete addBtn.dataset.adding;
            }
          }, 1250);
        } else {
          delete addBtn.dataset.adding;
          showToast(res.error || 'Could not add item to bag.', 'error');
        }
        return;
      }

      // 2. Wishlist toggle with subtle pop animation
      const wlBtn = e.target.closest('[data-wishlist-toggle]');
      if (wlBtn) {
        e.preventDefault();
        const pid = wlBtn.dataset.wishlistToggle;
        const res = global.ThariStorage.toggleWishlist(pid);
        if (res.ok) {
          updateWishlistBadge();
          wlBtn.classList.remove('is-pop');
          void wlBtn.offsetWidth;
          wlBtn.classList.add('is-pop');
          showToast(res.added ? 'Saved to your wishlist.' : 'Removed from wishlist.', 'info', 2200);
          document.dispatchEvent(new CustomEvent('thari:wishlist-change', { detail: res }));
        } else {
          showToast(res.error, 'error');
        }
        return;
      }

      // 3. Quick View trigger
      const qvBtn = e.target.closest('[data-quick-view]');
      if (qvBtn) {
        e.preventDefault();
        openQuickView(qvBtn.dataset.quickView);
        return;
      }

      // 4. Interactive color swatch selection (updates card image if variant has one)
      const swBtn = e.target.closest('[data-variant-swatch]');
      if (swBtn) {
        e.preventDefault();
        const card = swBtn.closest('.pcard');
        if (!card) return;
        card.querySelectorAll('.pcard__swatch').forEach((s) => s.classList.remove('is-active'));
        swBtn.classList.add('is-active');
        const vImg = swBtn.dataset.variantImg;
        if (vImg && global.ThariValidation.isSafeImageSrc(vImg)) {
          const media = card.querySelector('.pcard__media');
          let primary = card.querySelector('.pcard__img--primary');
          const resolved = resolveRelativeAsset(vImg);
          const altText = `${card.querySelector('.pcard__title')?.textContent || 'Saree'} — ${swBtn.dataset.variantName}`;
          if (primary) {
            primary.src = resolved;
            primary.alt = altText;
          } else {
            const link = card.querySelector('.pcard__link');
            if (link) {
              link.innerHTML = buildImageHtml(vImg, altText, { cls: 'pcard__img pcard__img--primary' });
              hydrateImages(link);
            }
          }
          if (media) media.classList.remove('is-swiped');
        }
      }
    });

    // Mobile horizontal touch swipe for cards with secondary image
    let touchStartX = 0;
    document.addEventListener('touchstart', (e) => {
      const media = e.target.closest('.pcard__media.has-secondary');
      if (!media || !e.touches[0]) return;
      touchStartX = e.touches[0].clientX;
    }, { passive: true });

    document.addEventListener('touchend', (e) => {
      const media = e.target.closest('.pcard__media.has-secondary');
      if (!media || !e.changedTouches[0] || !touchStartX) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      touchStartX = 0;
      if (Math.abs(dx) < 35) return;
      const showSecondary = dx < 0;
      media.classList.toggle('is-swiped', showSecondary);
      const dots = media.querySelectorAll('.pcard__dot');
      if (dots.length >= 2) {
        dots[0].classList.toggle('is-active', !showSecondary);
        dots[1].classList.toggle('is-active', showSecondary);
      }
    }, { passive: true });
  }

  function renderCustomerShell(activePage = 'home') {
    const settings = global.ThariStorage.getSettings();
    const headerHost = document.getElementById('site-header-root');
    const footerHost = document.getElementById('site-footer-root');
    const currentQ = new URLSearchParams(window.location.search).get('q') || '';
    const isCartOrCheckout = /\/(cart|checkout)\.html$/i.test(window.location.pathname);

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
              <img src="assets/images/branding/logo-mark.svg" alt="" class="brand-mark" width="38" height="38">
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
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
                </button>
              </form>
              <a href="wishlist.html" class="icon-btn" title="Saved Wishlist" aria-label="Wishlist">
                ${ICONS.heart}
                <span class="wishlist-count" data-wishlist-badge data-empty="1">0</span>
              </a>
              <a href="admin/index.html" class="icon-btn" title="Open Demo Admin Dashboard (No Auth)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.41 1.1H21a2 2 0 1 1 0 4h-.09c-.64.08-1.15.5-1.51 1.1Z"/></svg>
                <span class="btn-label-desktop">Admin</span>
              </a>
              <a href="cart.html" class="icon-btn cart-btn" id="header-cart-trigger" aria-label="Shopping bag">
                ${ICONS.bag}
                <span class="btn-label-desktop">Bag</span>
                <span class="cart-badge" data-cart-badge>0</span>
              </a>
              <button type="button" class="mobile-menu-btn" id="mobile-menu-open" aria-label="Open menu" aria-expanded="false" aria-controls="mobile-nav-drawer">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
              </button>
            </div>
          </div>
        </header>

        <div class="nav-drawer-backdrop" id="mobile-nav-backdrop"></div>
        <aside class="nav-drawer" id="mobile-nav-drawer" aria-label="Mobile navigation">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-family:var(--font-display);font-size:1.3rem;color:var(--color-maroon-700);">${esc(settings.storeName)}</strong>
            <button type="button" class="btn btn-ghost btn-sm" id="mobile-menu-close" aria-label="Close menu">${ICONS.close}</button>
          </div>
          <form action="shop.html" method="get" role="search">
            <label for="mobile-search-input" class="sr-only">Search sarees</label>
            <input id="mobile-search-input" name="q" type="search" class="form-control" placeholder="Search sarees..." value="${esc(currentQ)}">
          </form>
          ${navItems.map((n) => `<a href="${esc(n.href)}">${esc(n.label)}</a>`).join('')}
          <a href="wishlist.html">Wishlist (<span data-wishlist-badge data-empty="0">0</span>)</a>
          <a href="cart.html">Shopping Bag (<span data-cart-badge>0</span>)</a>
          <a href="admin/index.html">Admin Dashboard (Demo)</a>
        </aside>
      `;

      // Open compact Cart Preview Drawer on browsing pages (preserve direct cart.html link otherwise)
      const cartTrigger = document.getElementById('header-cart-trigger');
      if (cartTrigger && !isCartOrCheckout) {
        cartTrigger.addEventListener('click', (e) => {
          e.preventDefault();
          openCartDrawer();
        });
      }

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
      const waFooter = getWhatsAppUrl(settings.phone, `Hello ${settings.storeName}, I would like to enquire about your saree collection.`);
      footerHost.innerHTML = `
        <footer class="site-footer">
          <div class="container">
            <div class="footer-grid">
              <div>
                <h3>${esc(settings.storeName)}</h3>
                <p>Celebrated Indian handloom sarees curated for heirloom elegance — from temple-bordered Kanchipuram silks to breathable handwoven cottons and linens.</p>
                <p style="font-size:0.78rem;color:var(--color-gold-400);">Phase 1 Static Storefront: Data edits persist in this browser only. No payment gateway or backend is connected.</p>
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
                  <li><a href="wishlist.html">Saved Wishlist</a></li>
                  <li><a href="cart.html">Shopping Bag</a></li>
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
                  ${waFooter ? `<li><a href="${esc(waFooter)}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:0.35rem;color:var(--color-gold-400);">${ICONS.whatsapp}<span>WhatsApp Enquiry</span></a></li>` : ''}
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
    updateWishlistBadge();
    bindGlobalCardInteractions();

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
    getPrimaryBadge,
    resolveRelativeAsset,
    buildImageHtml,
    hydrateImages,
    renderProductCard,
    renderCategoryMap,
    renderCustomerShell,
    updateCartBadge,
    updateWishlistBadge,
    openQuickView,
    openCartDrawer,
    closeCartDrawer,
    showToast,
    confirmModal,
    clearFormErrors,
    showFormErrors,
  };
})(window);
