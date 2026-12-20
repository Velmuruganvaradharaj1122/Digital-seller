/**
 * Thari & Co. — Dedicated Product Detail Page Controller (js/product.js)
 */
(function () {
  'use strict';

  const esc = (v) => window.ThariValidation.escapeHtml(v);

  function renderLeftFilters(currentCategoryId) {
    const host = document.getElementById('pdp-filter-sidebar');
    if (!host) return;
    const categories = window.ThariStorage.getCategories().filter((c) => c.active !== false);

    host.innerHTML = `
      <div class="filter-sidebar__head">
        <h2>Browse</h2>
        <a href="shop.html" class="btn btn-ghost btn-sm">All</a>
      </div>
      <div class="filter-group">
        <span class="filter-title">Categories</span>
        <div style="display:grid;gap:0.35rem;">
          ${categories.map((c) => `
            <a href="shop.html?category=${encodeURIComponent(c.id)}" style="font-size:0.9rem;padding:0.2rem 0;font-weight:${c.id === currentCategoryId ? '700' : '400'};color:${c.id === currentCategoryId ? 'var(--color-burgundy-700)' : 'var(--color-ink-700)'};">
              ${esc(c.name)}
            </a>
          `).join('')}
        </div>
      </div>
      <form id="pdp-price-form" class="filter-group" novalidate>
        <span class="filter-title">Price Range (₹)</span>
        <div class="price-range-inputs" style="margin-bottom:0.65rem;">
          <div>
            <label for="pdp-min" class="sr-only">Minimum price</label>
            <input id="pdp-min" name="min" type="number" min="0" step="100" class="form-control" placeholder="Min">
          </div>
          <div>
            <label for="pdp-max" class="sr-only">Maximum price</label>
            <input id="pdp-max" name="max" type="number" min="0" step="100" class="form-control" placeholder="Max">
          </div>
        </div>
        <span id="pdp-price-err" class="form-error" style="display:none;margin-bottom:0.5rem;"></span>
        <button type="submit" class="btn btn-outline btn-sm btn-block">Apply Price Filter</button>
      </form>
      <a href="shop.html" class="btn btn-ghost btn-sm btn-block">Reset to Full Catalogue</a>
    `;

    document.getElementById('pdp-price-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const min = document.getElementById('pdp-min').value;
      const max = document.getElementById('pdp-max').value;
      const errEl = document.getElementById('pdp-price-err');
      const check = window.ThariValidation.validatePriceFilter(min, max);
      if (!check.valid) {
        errEl.textContent = check.errors.min || check.errors.max || check.errors.range;
        errEl.style.display = 'block';
        return;
      }
      errEl.style.display = 'none';
      const qs = new URLSearchParams();
      if (min !== '') qs.set('min', min);
      if (max !== '') qs.set('max', max);
      window.location.href = `shop.html?${qs.toString()}`;
    });
  }

  function renderNotFound(productId) {
    const main = document.getElementById('pdp-main');
    const crumbs = document.getElementById('pdp-breadcrumbs');
    const rel = document.getElementById('pdp-related');
    if (crumbs) crumbs.innerHTML = `<a href="index.html">Home</a> <span class="sep">/</span> <a href="shop.html">Shop</a> <span class="sep">/</span> <span>Not Found</span>`;
    if (rel) rel.innerHTML = '';
    if (main) {
      main.innerHTML = `
        <div class="empty-state">
          <h1>Saree Not Found</h1>
          <p>${productId ? `We couldn't find a saree matching ID "${esc(productId)}". It may have been removed or the link may be invalid.` : 'No product ID was specified in the link.'}</p>
          <div style="display:flex;gap:0.75rem;justify-content:center;flex-wrap:wrap;">
            <a href="shop.html" class="btn btn-primary">Browse All Sarees</a>
            <a href="index.html" class="btn btn-ghost">Return Home</a>
          </div>
        </div>
      `;
    }
    document.title = 'Product Not Found | Thari & Co.';
  }

  const ZOOM_ICON = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M11 8v6M8 11h6"/></svg>';
  const CLOSE_ICON = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';

  function renderProduct() {
    const params = new URLSearchParams(window.location.search);
    const productId = (params.get('id') || '').trim();
    const product = productId ? window.ThariStorage.getProductById(productId) : null;

    renderLeftFilters(product ? product.categoryId : '');

    if (!product || product.active === false) {
      renderNotFound(productId);
      return;
    }

    const catMap = window.ThariUI.renderCategoryMap();
    const category = catMap[product.categoryId];
    const pricing = window.ThariUI.getPricing(product);
    const stock = window.ThariUI.getStockInfo(product.stock);
    const images = (Array.isArray(product.images) && product.images.length > 0) ? product.images : [''];
    let activeImgIdx = 0;

    document.title = `${product.name} | Thari & Co.`;

    const crumbs = document.getElementById('pdp-breadcrumbs');
    if (crumbs) {
      crumbs.innerHTML = `
        <a href="index.html">Home</a>
        <span class="sep">/</span>
        <a href="shop.html">Shop</a>
        ${category ? `<span class="sep">/</span><a href="shop.html?category=${encodeURIComponent(category.id)}">${esc(category.name)}</a>` : ''}
        <span class="sep">/</span>
        <span>${esc(product.name)}</span>
      `;
    }

    const main = document.getElementById('pdp-main');
    main.innerHTML = `
      <section class="pdp-grid">
        <div>
          <div class="gallery-main" id="gallery-main" role="region" aria-label="Product photograph gallery">
            <div id="gallery-main-inner" style="width:100%;height:100%;">
              ${window.ThariUI.buildImageHtml(images[0], product.name, { loading: 'eager' })}
            </div>
            <button type="button" class="gallery-zoom-btn" id="gallery-zoom-toggle" aria-pressed="false">${ZOOM_ICON}<span>Zoom</span></button>
          </div>
          ${images.length > 1 ? `
            <div class="gallery-thumbs" role="tablist" aria-label="Product thumbnails">
              ${images.map((src, i) => `
                <button type="button" class="gallery-thumb ${i === 0 ? 'is-active' : ''}" data-thumb-idx="${i}" role="tab" aria-selected="${i === 0}" aria-label="View image ${i + 1}">
                  ${window.ThariUI.buildImageHtml(src, `${product.name} view ${i + 1}`)}
                </button>
              `).join('')}
            </div>
          ` : ''}
        </div>

        <div class="pdp-info">
          <div style="display:flex;flex-wrap:wrap;gap:0.45rem;align-items:center;">
            ${category ? `<span class="badge badge-new">${esc(category.name)}</span>` : ''}
            ${pricing.discount > 0 ? `<span class="badge badge-discount">${pricing.discount}% Off</span>` : ''}
            ${product.featured ? `<span class="badge badge-featured">Featured</span>` : ''}
            <span class="badge ${stock.cls}">${esc(stock.label)}</span>
          </div>

          <h1 style="margin:0;font-size:clamp(1.75rem,3vw,2.4rem);">${esc(product.name)}</h1>
          <div style="font-size:0.82rem;color:var(--color-ink-600);">SKU: <strong>${esc(product.sku || product.id)}</strong></div>

          <div class="price-row" style="margin:0.25rem 0;">
            <span class="price-current" style="font-size:1.75rem;color:var(--color-burgundy-900);">${window.ThariUI.formatINR(pricing.finalPrice)}</span>
            ${pricing.discount > 0 ? `
              <span class="price-mrp" style="font-size:1.05rem;">${window.ThariUI.formatINR(pricing.mrp)}</span>
              <span class="price-save">You save ${window.ThariUI.formatINR(pricing.savings)}</span>
            ` : ''}
          </div>
          <p style="margin:0;font-size:0.82rem;color:var(--color-ink-600);">Inclusive of display pricing · Demo order summary only (no payment collected in Phase 1).</p>

          <p style="margin:0.25rem 0;">${esc(product.description)}</p>

          <dl class="pdp-specs">
            <dt>Fabric</dt><dd>${esc(product.fabric)}</dd>
            <dt>Color</dt><dd><span class="color-dot" style="background:${esc(product.colorHex || '#641E32')};"></span>${esc(product.color)}</dd>
            <dt>Origin</dt><dd>${esc(product.origin || 'Handwoven in India')}</dd>
            <dt>Dimensions</dt><dd>${esc(product.dimensions || '6.2 m incl. blouse piece')}</dd>
            <dt>Care</dt><dd>${esc(product.careInstructions || 'Dry clean only.')}</dd>
          </dl>

          <div style="display:grid;gap:0.65rem;padding-top:0.25rem;">
            <label for="pdp-qty" style="font-size:0.85rem;font-weight:600;">Quantity</label>
            <div class="pdp-cta-row">
              <div class="qty-stepper" aria-label="Quantity selector">
                <button type="button" id="qty-dec" aria-label="Decrease quantity" ${stock.key === 'out' ? 'disabled' : ''}>−</button>
                <input id="pdp-qty" type="number" min="1" max="${Math.max(1, product.stock)}" value="1" ${stock.key === 'out' ? 'disabled' : ''}>
                <button type="button" id="qty-inc" aria-label="Increase quantity" ${stock.key === 'out' ? 'disabled' : ''}>+</button>
              </div>
              <button type="button" class="btn btn-primary" id="pdp-add-btn" ${stock.key === 'out' ? 'disabled aria-disabled="true"' : ''}>
                ${stock.key === 'out' ? 'Out of Stock' : 'Add to Cart'}
              </button>
              <button type="button" class="btn btn-gold" id="pdp-buy-btn" ${stock.key === 'out' ? 'disabled aria-disabled="true"' : ''}>
                Buy Now
              </button>
              ${(() => {
                const s = window.ThariStorage.getSettings();
                const msg = `Hello ${s.storeName}, I would like to enquire about "${product.name}" (SKU: ${product.sku || product.id}, Price: ${window.ThariUI.formatINR(pricing.finalPrice)}).`;
                const wa = window.ThariUI.getWhatsAppUrl(s.phone, msg);
                return wa ? `<a href="${esc(wa)}" target="_blank" rel="noopener" class="btn btn-whatsapp">${window.ThariUI.ICONS.whatsapp}<span>WhatsApp Enquiry</span></a>` : '';
              })()}
            </div>
            <div id="pdp-qty-error" class="form-error" role="alert" style="display:none;"></div>
          </div>
        </div>
      </section>
    `;

    // Gallery thumbnail switching & zoom
    const galleryMain = document.getElementById('gallery-main');
    const galleryInner = document.getElementById('gallery-main-inner');
    const zoomBtn = document.getElementById('gallery-zoom-toggle');
    let zoomed = false;

    const setZoom = (on) => {
      zoomed = on;
      galleryMain.classList.toggle('is-zoomed', on);
      zoomBtn.setAttribute('aria-pressed', String(on));
      zoomBtn.innerHTML = on ? `${CLOSE_ICON}<span>Exit Zoom</span>` : `${ZOOM_ICON}<span>Zoom</span>`;
      const img = galleryInner.querySelector('img');
      if (img && !on) img.style.transformOrigin = 'center center';
    };

    zoomBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setZoom(!zoomed);
    });
    galleryMain.addEventListener('click', () => setZoom(!zoomed));
    galleryMain.addEventListener('mousemove', (e) => {
      if (!zoomed) return;
      const img = galleryInner.querySelector('img');
      if (!img) return;
      const rect = galleryMain.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      img.style.transformOrigin = `${x}% ${y}%`;
    });

    main.querySelectorAll('[data-thumb-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeImgIdx = Number(btn.dataset.thumbIdx) || 0;
        setZoom(false);
        galleryInner.innerHTML = window.ThariUI.buildImageHtml(images[activeImgIdx], product.name, { loading: 'eager' });
        window.ThariUI.hydrateImages(galleryInner);
        main.querySelectorAll('[data-thumb-idx]').forEach((t, i) => {
          t.classList.toggle('is-active', i === activeImgIdx);
          t.setAttribute('aria-selected', String(i === activeImgIdx));
        });
      });
    });

    // Quantity validation
    const qtyInput = document.getElementById('pdp-qty');
    const qtyErr = document.getElementById('pdp-qty-error');
    const readValidQty = () => {
      const raw = Number(qtyInput.value);
      if (product.stock <= 0) {
        return { ok: false, msg: 'This saree is currently out of stock.' };
      }
      if (!Number.isInteger(raw) || raw < 1) {
        return { ok: false, msg: 'Please enter a valid quantity of 1 or more.' };
      }
      if (raw > product.stock) {
        return { ok: false, msg: `Only ${product.stock} unit${product.stock === 1 ? '' : 's'} available in stock.` };
      }
      return { ok: true, qty: raw };
    };

    const showQtyErr = (msg) => {
      qtyErr.textContent = msg || '';
      qtyErr.style.display = msg ? 'block' : 'none';
    };

    document.getElementById('qty-dec').addEventListener('click', () => {
      const cur = Math.max(1, parseInt(qtyInput.value, 10) || 1);
      qtyInput.value = String(Math.max(1, cur - 1));
      showQtyErr('');
    });
    document.getElementById('qty-inc').addEventListener('click', () => {
      const cur = Math.max(1, parseInt(qtyInput.value, 10) || 1);
      if (cur >= product.stock) {
        showQtyErr(`Only ${product.stock} unit${product.stock === 1 ? '' : 's'} available in stock.`);
        return;
      }
      qtyInput.value = String(cur + 1);
      showQtyErr('');
    });
    qtyInput.addEventListener('input', () => {
      const check = readValidQty();
      showQtyErr(check.ok ? '' : check.msg);
    });

    document.getElementById('pdp-add-btn').addEventListener('click', () => {
      const check = readValidQty();
      if (!check.ok) {
        showQtyErr(check.msg);
        return;
      }
      const res = window.ThariStorage.addToCart(product.id, check.qty);
      if (res.ok) {
        showQtyErr('');
        window.ThariUI.updateCartBadge();
        window.ThariUI.showToast(`Added ${check.qty} × "${product.name}" to your cart.`, 'success');
      } else {
        showQtyErr(res.error);
        window.ThariUI.showToast(res.error, 'error');
      }
    });

    document.getElementById('pdp-buy-btn').addEventListener('click', () => {
      const check = readValidQty();
      if (!check.ok) {
        showQtyErr(check.msg);
        return;
      }
      // Dedicated Buy Now order summary mode (does not alter existing cart)
      window.location.href = `checkout.html?mode=buynow&id=${encodeURIComponent(product.id)}&qty=${encodeURIComponent(check.qty)}`;
    });

    // Related Products
    const relHost = document.getElementById('pdp-related');
    if (relHost) {
      const others = window.ThariStorage.getProducts().filter((p) => p.active !== false && p.id !== product.id);
      const sameCat = others.filter((p) => p.categoryId === product.categoryId);
      const rest = others.filter((p) => p.categoryId !== product.categoryId);
      const related = [...sameCat, ...rest].slice(0, 4);
      if (related.length > 0) {
        relHost.innerHTML = `
          <div style="margin-top:3rem;">
            <span class="section-eyebrow">You May Also Admire</span>
            <h2>Related Sarees</h2>
            <div class="v3-grid">
              ${related.map((p) => window.ThariUI.renderProductCard(p, catMap)).join('')}
            </div>
          </div>
        `;
      }
    }

    window.ThariUI.hydrateImages(document);
  }

  document.addEventListener('DOMContentLoaded', async () => {
    await window.ThariStorage.init();
    window.ThariUI.renderCustomerShell('shop');
    renderProduct();
    window.ThariStorage.onSync((evt) => {
      if (evt.type === 'CART_UPDATED') window.ThariUI.updateCartBadge();
      else if (evt.type === 'WISHLIST_UPDATED') window.ThariUI.updateWishlistBadge();
      else renderProduct();
    });
  });
})();
