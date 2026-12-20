/**
 * Thari & Co. — Product Catalogue & Filtering Controller (js/shop.js)
 */
(function () {
  'use strict';

  const esc = (v) => window.ThariValidation.escapeHtml(v);

  const state = {
    q: '',
    categories: new Set(),
    minPrice: '',
    maxPrice: '',
    color: '',
    fabric: '',
    inStockOnly: false,
    sort: 'featured',
  };

  function readQueryParams() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('q')) state.q = params.get('q').trim();
    if (params.get('category')) state.categories.add(params.get('category').trim());
    if (params.get('fabric')) state.fabric = params.get('fabric').trim();
    if (params.get('color')) state.color = params.get('color').trim();
    if (params.get('min')) state.minPrice = params.get('min').trim();
    if (params.get('max')) state.maxPrice = params.get('max').trim();
    if (params.get('sort')) state.sort = params.get('sort').trim();
    if (params.get('inStock') === '1') state.inStockOnly = true;
  }

  function renderFilterSidebar() {
    const host = document.getElementById('filter-sidebar-body');
    if (!host) return;

    const categories = window.ThariStorage.getCategories().filter((c) => c.active !== false);
    const products = window.ThariStorage.getProducts().filter((p) => p.active !== false);
    const fabrics = [...new Set(products.map((p) => p.fabric).filter(Boolean))].sort();
    const colorEntries = [];
    const seenColor = new Set();
    products.forEach((p) => {
      if (p.color && !seenColor.has(p.color.toLowerCase())) {
        seenColor.add(p.color.toLowerCase());
        colorEntries.push({ name: p.color, hex: p.colorHex || '#641E32' });
      }
    });

    host.innerHTML = `
      <div class="filter-group">
        <label class="filter-title" for="filter-search">Search</label>
        <input id="filter-search" type="search" class="form-control" placeholder="Name, weave, color..." value="${esc(state.q)}">
      </div>

      <div class="filter-group">
        <span class="filter-title">Categories</span>
        ${categories.map((c) => `
          <label class="filter-option">
            <input type="checkbox" name="cat" value="${esc(c.id)}" ${state.categories.has(c.id) ? 'checked' : ''}>
            <span>${esc(c.name)}</span>
          </label>
        `).join('')}
      </div>

      <div class="filter-group">
        <span class="filter-title">Price Range (₹)</span>
        <div class="price-range-inputs">
          <div>
            <label for="filter-min" class="sr-only">Minimum price</label>
            <input id="filter-min" type="number" min="0" step="100" class="form-control" placeholder="Min" value="${esc(state.minPrice)}">
          </div>
          <div>
            <label for="filter-max" class="sr-only">Maximum price</label>
            <input id="filter-max" type="number" min="0" step="100" class="form-control" placeholder="Max" value="${esc(state.maxPrice)}">
          </div>
        </div>
        <div id="price-filter-error" class="form-error" role="alert" style="display:none;"></div>
      </div>

      <div class="filter-group">
        <label class="filter-title" for="filter-fabric">Fabric</label>
        <select id="filter-fabric" class="form-control">
          <option value="">All Fabrics</option>
          ${fabrics.map((f) => `<option value="${esc(f)}" ${state.fabric === f ? 'selected' : ''}>${esc(f)}</option>`).join('')}
        </select>
      </div>

      <div class="filter-group">
        <span class="filter-title">Color ${state.color ? `— ${esc(state.color)}` : ''}</span>
        <div class="swatch-list">
          ${colorEntries.map((c) => `
            <button type="button" class="swatch-btn ${state.color.toLowerCase() === c.name.toLowerCase() ? 'is-active' : ''}" data-color="${esc(c.name)}" title="${esc(c.name)}" aria-label="Filter by color ${esc(c.name)}" style="background:${esc(c.hex)};"></button>
          `).join('')}
        </div>
        ${state.color ? `<button type="button" class="btn btn-ghost btn-sm" id="clear-color-btn" style="margin-top:0.5rem;">All Colors</button>` : ''}
      </div>

      <div class="filter-group">
        <span class="filter-title">Availability</span>
        <label class="filter-option">
          <input id="filter-stock" type="checkbox" ${state.inStockOnly ? 'checked' : ''}>
          <span>In Stock Only</span>
        </label>
      </div>

      <button type="button" class="btn btn-outline btn-sm btn-block" id="reset-filters-btn">Clear &amp; Reset Filters</button>
    `;

    // Bind events
    document.getElementById('filter-search').addEventListener('input', (e) => {
      state.q = e.target.value;
      applyFiltersAndRender();
    });

    host.querySelectorAll('input[name="cat"]').forEach((cb) => {
      cb.addEventListener('change', () => {
        if (cb.checked) state.categories.add(cb.value);
        else state.categories.delete(cb.value);
        applyFiltersAndRender();
      });
    });

    document.getElementById('filter-min').addEventListener('input', (e) => {
      state.minPrice = e.target.value;
      applyFiltersAndRender();
    });
    document.getElementById('filter-max').addEventListener('input', (e) => {
      state.maxPrice = e.target.value;
      applyFiltersAndRender();
    });
    document.getElementById('filter-fabric').addEventListener('change', (e) => {
      state.fabric = e.target.value;
      applyFiltersAndRender();
    });
    document.getElementById('filter-stock').addEventListener('change', (e) => {
      state.inStockOnly = e.target.checked;
      applyFiltersAndRender();
    });

    host.querySelectorAll('[data-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = btn.dataset.color;
        state.color = state.color.toLowerCase() === chosen.toLowerCase() ? '' : chosen;
        renderFilterSidebar();
        applyFiltersAndRender();
      });
    });

    const clearColor = document.getElementById('clear-color-btn');
    if (clearColor) {
      clearColor.addEventListener('click', () => {
        state.color = '';
        renderFilterSidebar();
        applyFiltersAndRender();
      });
    }

    document.getElementById('reset-filters-btn').addEventListener('click', resetAllFilters);
  }

  function resetAllFilters() {
    state.q = '';
    state.categories.clear();
    state.minPrice = '';
    state.maxPrice = '';
    state.color = '';
    state.fabric = '';
    state.inStockOnly = false;
    state.sort = 'featured';
    const sortSel = document.getElementById('catalog-sort');
    if (sortSel) sortSel.value = 'featured';
    if (window.history.replaceState) {
      window.history.replaceState({}, '', 'shop.html');
    }
    renderFilterSidebar();
    applyFiltersAndRender();
  }

  function renderChips(catMap) {
    const host = document.getElementById('active-chips');
    if (!host) return;
    const chips = [];
    if (state.q.trim()) chips.push({ label: `Search: "${state.q.trim()}"`, clear: () => { state.q = ''; } });
    state.categories.forEach((cid) => {
      chips.push({ label: catMap[cid]?.name || cid, clear: () => { state.categories.delete(cid); } });
    });
    if (state.minPrice !== '') chips.push({ label: `Min: ₹${state.minPrice}`, clear: () => { state.minPrice = ''; } });
    if (state.maxPrice !== '') chips.push({ label: `Max: ₹${state.maxPrice}`, clear: () => { state.maxPrice = ''; } });
    if (state.fabric) chips.push({ label: `Fabric: ${state.fabric}`, clear: () => { state.fabric = ''; } });
    if (state.color) chips.push({ label: `Color: ${state.color}`, clear: () => { state.color = ''; } });
    if (state.inStockOnly) chips.push({ label: 'In Stock Only', clear: () => { state.inStockOnly = false; } });

    host.innerHTML = chips.map((ch, i) => `
      <span class="chip">${esc(ch.label)} <button type="button" data-chip-idx="${i}" aria-label="Remove filter ${esc(ch.label)}">×</button></span>
    `).join('');

    host.querySelectorAll('[data-chip-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        chips[Number(btn.dataset.chipIdx)].clear();
        renderFilterSidebar();
        applyFiltersAndRender();
      });
    });
  }

  function applyFiltersAndRender() {
    const grid = document.getElementById('catalog-grid');
    const countEl = document.getElementById('catalog-count');
    const errEl = document.getElementById('price-filter-error');
    const minEl = document.getElementById('filter-min');
    const maxEl = document.getElementById('filter-max');

    const catMap = window.ThariUI.renderCategoryMap();
    const allProducts = window.ThariStorage.getProducts().filter((p) => p.active !== false);

    // Validate price range explicitly
    const priceCheck = window.ThariValidation.validatePriceFilter(state.minPrice, state.maxPrice);
    if (minEl) minEl.classList.toggle('is-invalid', Boolean(priceCheck.errors.min || priceCheck.errors.range));
    if (maxEl) maxEl.classList.toggle('is-invalid', Boolean(priceCheck.errors.max || priceCheck.errors.range));
    if (errEl) {
      const msg = priceCheck.errors.min || priceCheck.errors.max || priceCheck.errors.range || '';
      errEl.textContent = msg;
      errEl.style.display = msg ? 'block' : 'none';
    }

    renderChips(catMap);

    let filtered = allProducts;
    if (!priceCheck.valid) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1 / -1;">
          <h3>Invalid Price Range</h3>
          <p>${esc(priceCheck.errors.min || priceCheck.errors.max || priceCheck.errors.range)}</p>
          <button type="button" class="btn btn-outline" id="empty-reset-btn">Reset Filters</button>
        </div>
      `;
      if (countEl) countEl.textContent = '0 sarees';
      const btn = document.getElementById('empty-reset-btn');
      if (btn) btn.addEventListener('click', resetAllFilters);
      return;
    }

    const q = state.q.trim().toLowerCase();
    if (q) {
      filtered = filtered.filter((p) => {
        const catName = catMap[p.categoryId]?.name || '';
        return (
          p.name.toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q) ||
          (p.fabric || '').toLowerCase().includes(q) ||
          (p.color || '').toLowerCase().includes(q) ||
          catName.toLowerCase().includes(q) ||
          (p.sku || '').toLowerCase().includes(q)
        );
      });
    }
    if (state.categories.size > 0) {
      filtered = filtered.filter((p) => state.categories.has(p.categoryId));
    }
    if (priceCheck.min !== null) {
      filtered = filtered.filter((p) => window.ThariUI.getPricing(p).finalPrice >= priceCheck.min);
    }
    if (priceCheck.max !== null) {
      filtered = filtered.filter((p) => window.ThariUI.getPricing(p).finalPrice <= priceCheck.max);
    }
    if (state.fabric) {
      filtered = filtered.filter((p) => p.fabric === state.fabric);
    }
    if (state.color) {
      filtered = filtered.filter((p) => (p.color || '').toLowerCase() === state.color.toLowerCase());
    }
    if (state.inStockOnly) {
      filtered = filtered.filter((p) => p.stock > 0);
    }

    // Sort
    filtered = [...filtered].sort((a, b) => {
      const pa = window.ThariUI.getPricing(a).finalPrice;
      const pb = window.ThariUI.getPricing(b).finalPrice;
      switch (state.sort) {
        case 'price-asc': return pa - pb;
        case 'price-desc': return pb - pa;
        case 'name-asc': return a.name.localeCompare(b.name);
        case 'newest': return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
        case 'featured':
        default:
          return (Number(b.featured) - Number(a.featured)) || (Number(b.bestSeller) - Number(a.bestSeller));
      }
    });

    if (countEl) {
      countEl.textContent = `Showing ${filtered.length} of ${allProducts.length} saree${allProducts.length === 1 ? '' : 's'}`;
    }

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1 / -1;">
          <h3>No matching sarees found</h3>
          <p>Try widening your price range, clearing a filter, or searching another weave such as Kanchipuram, Cotton, Linen, or Bridal.</p>
          <button type="button" class="btn btn-primary" id="empty-reset-btn">Clear &amp; Reset Filters</button>
        </div>
      `;
      document.getElementById('empty-reset-btn').addEventListener('click', resetAllFilters);
      return;
    }

    grid.innerHTML = filtered.map((p) => window.ThariUI.renderProductCard(p, catMap)).join('');
    window.ThariUI.hydrateImages(grid);
  }

  document.addEventListener('DOMContentLoaded', async () => {
    await window.ThariStorage.init();
    readQueryParams();
    const activeTab = state.categories.size === 1
      ? (state.categories.has('kanchipuram-silk') ? 'kanchipuram' : state.categories.has('bridal') ? 'bridal' : 'shop')
      : 'shop';
    window.ThariUI.renderCustomerShell(activeTab);

    const sortSel = document.getElementById('catalog-sort');
    if (sortSel) {
      sortSel.value = state.sort;
      sortSel.addEventListener('change', (e) => {
        state.sort = e.target.value;
        applyFiltersAndRender();
      });
    }

    // Mobile filter drawer controls
    const sidebar = document.getElementById('filter-sidebar');
    const openBtn = document.getElementById('mobile-filter-open');
    const closeBtn = document.getElementById('mobile-filter-close');
    if (openBtn && sidebar) openBtn.addEventListener('click', () => sidebar.classList.add('is-open'));
    if (closeBtn && sidebar) closeBtn.addEventListener('click', () => sidebar.classList.remove('is-open'));

    renderFilterSidebar();
    applyFiltersAndRender();

    window.ThariStorage.onSync((evt) => {
      if (evt.type === 'CART_UPDATED') {
        window.ThariUI.updateCartBadge();
      } else if (evt.type === 'WISHLIST_UPDATED') {
        window.ThariUI.updateWishlistBadge();
      } else {
        renderFilterSidebar();
        applyFiltersAndRender();
      }
    });
  });
})();
