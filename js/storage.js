/**
 * Thari & Co. — Browser-Local Storage, Seed Init & Cross-Tab Sync (js/storage.js)
 * LocalStorage + IndexedDB references are origin- and browser-scoped only.
 * Cross-device synchronization requires a future shared backend/data service.
 */
(function (global) {
  'use strict';

  const KEYS = {
    products: 'thari_v2_products',
    categories: 'thari_v2_categories',
    banners: 'thari_v2_banners',
    settings: 'thari_v2_settings',
    cart: 'thari_v2_cart',
    wishlist: 'thari_v2_wishlist',
    meta: 'thari_v2_meta',
    orders: 'thari_v2_demo_orders',
  };

  const DEFAULT_SETTINGS = {
    storeName: 'Thari & Co.',
    tagline: 'Handwoven Heritage Sarees',
    email: 'care@thariandco.example',
    phone: '+91 44 2815 0000',
    address: '42 Weaver Street, Mylapore, Chennai, Tamil Nadu 600004',
    hours: 'Mon – Sat: 10:00 AM – 8:00 PM IST',
    currency: 'INR',
    freeShippingThreshold: 4999,
    flatShippingFee: 199,
    gstPercent: 5,
    announcementText: 'Complimentary insured shipping across India on orders above ₹4,999 · Phase 1 Static Storefront Demo',
  };

  const listeners = new Set();
  const warnings = [];
  let channel = null;

  function getBasePath() {
    // Detect pages inside /admin/ so relative paths work locally & on GitHub Pages
    return /\/admin(\/|$)/.test(window.location.pathname) ? '../' : './';
  }

  function initSyncChannel() {
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel('thari_store_sync');
        channel.onmessage = (event) => {
          const payload = event.data || {};
          listeners.forEach((cb) => cb(payload));
        };
      } catch {
        channel = null;
      }
    }
    window.addEventListener('storage', (event) => {
      if (!event.key || !Object.values(KEYS).includes(event.key)) return;
      listeners.forEach((cb) => cb({ type: 'STORAGE_CHANGED', key: event.key, timestamp: Date.now() }));
    });
  }

  function broadcast(type) {
    const payload = { type, timestamp: Date.now() };
    if (channel) {
      try {
        channel.postMessage(payload);
      } catch {
        // Ignore broadcast errors
      }
    }
  }

  function onSync(callback) {
    listeners.add(callback);
    return () => listeners.delete(callback);
  }

  function safeRead(key, validator) {
    let raw = null;
    try {
      raw = localStorage.getItem(key);
    } catch {
      return { ok: false, corrupted: true, value: null, reason: 'LocalStorage is unavailable or blocked.' };
    }
    if (raw === null) return { ok: true, missing: true, value: null };
    try {
      const parsed = JSON.parse(raw);
      if (validator && !validator(parsed)) {
        return { ok: false, corrupted: true, value: null, reason: `Stored data for "${key}" has an invalid format.` };
      }
      return { ok: true, missing: false, value: parsed };
    } catch {
      return { ok: false, corrupted: true, value: null, reason: `Stored JSON for "${key}" was corrupted.` };
    }
  }

  function safeWrite(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return { ok: true };
    } catch (err) {
      const msg =
        err && err.name === 'QuotaExceededError'
          ? 'Browser LocalStorage limit exceeded. Please export a backup and free up space.'
          : 'Unable to save data to LocalStorage (storage may be disabled in private mode).';
      return { ok: false, error: msg };
    }
  }

  async function fetchSeedJson(file) {
    const url = `${getBasePath()}data/${file}`;
    const resp = await fetch(url, { cache: 'no-store' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status} loading ${file}`);
    return resp.json();
  }

  let initPromise = null;

  async function init(force = false) {
    if (initPromise && !force) return initPromise;
    initPromise = (async () => {
      warnings.length = 0;

      const prodCheck = safeRead(KEYS.products, (v) => Array.isArray(v));
      const catCheck = safeRead(KEYS.categories, (v) => Array.isArray(v));
      const banCheck = safeRead(KEYS.banners, (v) => Array.isArray(v));
      const setCheck = safeRead(KEYS.settings, (v) => v && typeof v === 'object' && !Array.isArray(v));
      const cartCheck = safeRead(KEYS.cart, (v) => Array.isArray(v));

      const anyCorrupted = [prodCheck, catCheck, banCheck, setCheck, cartCheck].some((c) => c.corrupted);
      if (anyCorrupted) {
        warnings.push('Corrupted browser-local data was detected and safely reset to healthy defaults where needed.');
      }

      const needsSeed =
        prodCheck.missing || prodCheck.corrupted ||
        catCheck.missing || catCheck.corrupted ||
        banCheck.missing || banCheck.corrupted ||
        setCheck.missing || setCheck.corrupted;

      if (needsSeed) {
        if (window.location.protocol === 'file:') {
          warnings.push('Opened directly via file:// — browsers block loading data/*.json. Please run "python -m http.server 8000" and open http://localhost:8000/.');
        }
        try {
          const [cats, prods, bans, sets] = await Promise.all([
            catCheck.missing || catCheck.corrupted ? fetchSeedJson('categories.json') : null,
            prodCheck.missing || prodCheck.corrupted ? fetchSeedJson('products.json') : null,
            banCheck.missing || banCheck.corrupted ? fetchSeedJson('banners.json') : null,
            setCheck.missing || setCheck.corrupted ? fetchSeedJson('settings.json') : null,
          ]);
          if (cats) safeWrite(KEYS.categories, cats);
          if (prods) safeWrite(KEYS.products, prods);
          if (bans) safeWrite(KEYS.banners, bans);
          if (sets) safeWrite(KEYS.settings, sets);
          safeWrite(KEYS.meta, { schemaVersion: 2, seededAt: new Date().toISOString(), lastUpdated: new Date().toISOString() });
        } catch (err) {
          if (window.location.protocol !== 'file:') {
            warnings.push(`Could not load initial seed data (${err.message}).`);
          }
        }
      }

      if (cartCheck.missing || cartCheck.corrupted) {
        safeWrite(KEYS.cart, []);
      } else {
        // Normalize & filter corrupted cart lines
        const cleanCart = cartCheck.value
          .filter((item) => item && typeof item.productId === 'string' && Number.isInteger(item.qty) && item.qty > 0);
        if (cleanCart.length !== cartCheck.value.length) {
          safeWrite(KEYS.cart, cleanCart);
          warnings.push('Invalid entries in your shopping cart were cleaned up automatically.');
        }
      }

      // Check for invalid product entries
      const liveProducts = getProducts();
      const validProducts = liveProducts.filter((p) => global.ThariValidation.isProductSchemaValid(p));
      if (validProducts.length !== liveProducts.length) {
        safeWrite(KEYS.products, validProducts);
        warnings.push('One or more malformed product records were removed during recovery.');
      }

      return { warnings: [...warnings] };
    })();
    return initPromise;
  }

  function getWarnings() {
    return [...warnings];
  }

  function getCategories() {
    const r = safeRead(KEYS.categories, Array.isArray);
    return r.ok && r.value ? r.value.sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)) : [];
  }

  function getProducts() {
    const r = safeRead(KEYS.products, Array.isArray);
    return r.ok && r.value ? r.value : [];
  }

  function getProductById(id) {
    if (!id) return null;
    return getProducts().find((p) => p.id === id) || null;
  }

  function getBanners() {
    const r = safeRead(KEYS.banners, Array.isArray);
    return r.ok && r.value ? r.value.sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)) : [];
  }

  function getSettings() {
    const r = safeRead(KEYS.settings, (v) => v && typeof v === 'object' && !Array.isArray(v));
    return r.ok && r.value ? { ...DEFAULT_SETTINGS, ...r.value } : { ...DEFAULT_SETTINGS };
  }

  function getCart() {
    const r = safeRead(KEYS.cart, Array.isArray);
    if (!r.ok || !r.value) return [];
    return r.value.filter((i) => i && typeof i.productId === 'string' && Number.isInteger(i.qty) && i.qty > 0);
  }

  function touchMeta() {
    const existing = safeRead(KEYS.meta, (v) => v && typeof v === 'object').value || { schemaVersion: 2 };
    safeWrite(KEYS.meta, { ...existing, lastUpdated: new Date().toISOString() });
  }

  function saveProducts(products) {
    const res = safeWrite(KEYS.products, products);
    if (res.ok) {
      touchMeta();
      broadcast('PRODUCTS_UPDATED');
    }
    return res;
  }

  function saveCategories(categories) {
    const res = safeWrite(KEYS.categories, categories);
    if (res.ok) {
      touchMeta();
      broadcast('CATEGORIES_UPDATED');
    }
    return res;
  }

  function saveBanners(banners) {
    const res = safeWrite(KEYS.banners, banners);
    if (res.ok) {
      touchMeta();
      broadcast('BANNERS_UPDATED');
    }
    return res;
  }

  function saveSettings(settings) {
    const res = safeWrite(KEYS.settings, settings);
    if (res.ok) {
      touchMeta();
      broadcast('SETTINGS_UPDATED');
    }
    return res;
  }

  function saveCart(cart) {
    const res = safeWrite(KEYS.cart, cart);
    if (res.ok) {
      broadcast('CART_UPDATED');
    }
    return res;
  }

  function generateUniqueId(prefix, existingList) {
    const existing = new Set(existingList.map((item) => item.id));
    let candidate = '';
    let tries = 0;
    do {
      const stamp = Date.now().toString(36).toUpperCase().slice(-5);
      const rand = Math.random().toString(36).toUpperCase().slice(2, 5);
      candidate = `${prefix}-${stamp}${rand}`;
      tries += 1;
    } while (existing.has(candidate) && tries < 20);
    return candidate;
  }

  function upsertProduct(productInput, editingId = null) {
    const products = getProducts();
    const now = new Date().toISOString();

    if (editingId) {
      const idx = products.findIndex((p) => p.id === editingId);
      if (idx === -1) return { ok: false, error: 'Product not found for editing.' };
      // Update in place to preserve catalogue ordering!
      products[idx] = {
        ...products[idx],
        ...productInput,
        id: editingId,
        createdAt: products[idx].createdAt || now,
        updatedAt: now,
      };
    } else {
      const newId = productInput.id || generateUniqueId('TH', products);
      if (products.some((p) => p.id === newId)) {
        return { ok: false, error: `Duplicate product ID "${newId}".` };
      }
      products.unshift({
        ...productInput,
        id: newId,
        sku: productInput.sku || newId,
        createdAt: now,
        updatedAt: now,
      });
    }

    const res = saveProducts(products);
    if (!res.ok) return res;
    runMediaGarbageCollection();
    return { ok: true, id: editingId || products[0].id };
  }

  function deleteProduct(id) {
    const products = getProducts();
    const next = products.filter((p) => p.id !== id);
    if (next.length === products.length) return { ok: false, error: 'Product not found.' };

    const res = saveProducts(next);
    if (!res.ok) return res;

    // Clean orphaned product references from cart and wishlist immediately
    const cart = getCart();
    const nextCart = cart.filter((item) => item.productId !== id);
    if (nextCart.length !== cart.length) {
      saveCart(nextCart);
    }
    const wl = getWishlist();
    const nextWl = wl.filter((pid) => pid !== id);
    if (nextWl.length !== wl.length) {
      saveWishlist(nextWl);
    }

    runMediaGarbageCollection();
    return { ok: true };
  }

  // Cart operations with strict stock validation
  function addToCart(productId, qty = 1) {
    const product = getProductById(productId);
    if (!product || product.active === false) {
      return { ok: false, error: 'This saree is no longer available.' };
    }
    if (product.stock <= 0) {
      return { ok: false, error: 'This saree is currently out of stock.' };
    }
    const addQty = Number(qty);
    if (!Number.isInteger(addQty) || addQty < 1) {
      return { ok: false, error: 'Please select a valid quantity (1 or more).' };
    }

    const cart = getCart();
    const existing = cart.find((i) => i.productId === productId);
    const currentQty = existing ? existing.qty : 0;
    const nextQty = currentQty + addQty;

    if (nextQty > product.stock) {
      return {
        ok: false,
        error: `Only ${product.stock} unit${product.stock === 1 ? '' : 's'} available in stock (${currentQty} already in your cart).`,
      };
    }

    if (existing) {
      existing.qty = nextQty;
    } else {
      cart.push({ productId, qty: addQty, addedAt: new Date().toISOString() });
    }
    const res = saveCart(cart);
    return res.ok ? { ok: true, qty: nextQty } : res;
  }

  function updateCartQty(productId, newQty) {
    const product = getProductById(productId);
    if (!product) {
      removeFromCart(productId);
      return { ok: false, error: 'This saree was removed from the catalogue.' };
    }
    const qty = Number(newQty);
    if (!Number.isInteger(qty) || qty < 1) {
      return { ok: false, error: 'Quantity must be at least 1.' };
    }
    if (product.stock <= 0) {
      return { ok: false, error: 'This saree is out of stock.' };
    }
    if (qty > product.stock) {
      return { ok: false, error: `Only ${product.stock} unit${product.stock === 1 ? '' : 's'} available in stock.` };
    }

    const cart = getCart();
    const item = cart.find((i) => i.productId === productId);
    if (!item) return { ok: false, error: 'Cart item not found.' };
    item.qty = qty;
    const res = saveCart(cart);
    return res.ok ? { ok: true, qty } : res;
  }

  function removeFromCart(productId) {
    // Always remove by exact productId, never by filtered DOM index!
    const cart = getCart();
    const next = cart.filter((i) => i.productId !== productId);
    return saveCart(next);
  }

  function clearCart() {
    return saveCart([]);
  }

  function pruneCart() {
    const cart = getCart();
    const products = getProducts();
    const notices = [];
    const next = [];

    for (const item of cart) {
      const p = products.find((prod) => prod.id === item.productId && prod.active !== false);
      if (!p) {
        notices.push('A saree previously in your cart is no longer available and was removed.');
        continue;
      }
      if (p.stock <= 0) {
        notices.push(`"${p.name}" is now out of stock and was kept aside from checkout.`);
        next.push({ ...item, qty: item.qty });
        continue;
      }
      if (item.qty > p.stock) {
        notices.push(`Quantity for "${p.name}" was adjusted to ${p.stock} (current stock limit).`);
        next.push({ ...item, qty: p.stock });
      } else {
        next.push(item);
      }
    }

    if (notices.length > 0 && next.length !== cart.length || notices.some((n) => n.includes('adjusted'))) {
      saveCart(next);
    }
    return { cart: next, notices };
  }

  function getCartCount() {
    return getCart().reduce((sum, item) => sum + item.qty, 0);
  }

  // Persistent Wishlist (same-browser LocalStorage)
  function getWishlist() {
    const r = safeRead(KEYS.wishlist, Array.isArray);
    if (!r.ok || !r.value) return [];
    const liveIds = new Set(getProducts().filter((p) => p.active !== false).map((p) => p.id));
    return [...new Set(r.value.filter((id) => typeof id === 'string' && (liveIds.size === 0 || liveIds.has(id))))];
  }

  function saveWishlist(list) {
    const res = safeWrite(KEYS.wishlist, [...new Set(list)]);
    if (res.ok) broadcast('WISHLIST_UPDATED');
    return res;
  }

  function isWishlisted(productId) {
    return getWishlist().includes(productId);
  }

  function toggleWishlist(productId) {
    const prod = getProductById(productId);
    if (!prod || prod.active === false) {
      return { ok: false, error: 'This saree is no longer available.' };
    }
    const list = getWishlist();
    const idx = list.indexOf(productId);
    let added = false;
    if (idx >= 0) {
      list.splice(idx, 1);
    } else {
      list.unshift(productId);
      added = true;
    }
    const res = saveWishlist(list);
    return res.ok ? { ok: true, added, count: list.length } : res;
  }

  function getWishlistCount() {
    return getWishlist().length;
  }

  function saveDemoOrder(order) {
    const existing = safeRead(KEYS.orders, Array.isArray).value || [];
    existing.unshift(order);
    return safeWrite(KEYS.orders, existing.slice(0, 25));
  }

  function runMediaGarbageCollection() {
    if (!global.ThariDB) return;
    const refs = new Set();
    getProducts().forEach((p) => (p.images || []).forEach((img) => refs.add(img)));
    getCategories().forEach((c) => { if (c.image) refs.add(c.image); });
    getBanners().forEach((b) => { if (b.image) refs.add(b.image); });
    global.ThariDB.garbageCollect(refs);
  }

  function exportBundle() {
    const bundle = {
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      source: 'Thari & Co. Static Storefront (Phase 1)',
      categories: getCategories(),
      products: getProducts(),
      banners: getBanners(),
      settings: getSettings(),
    };
    const json = JSON.stringify(bundle, null, 2);
    const hasIdbImages =
      bundle.products.some((p) => (p.images || []).some((img) => String(img).startsWith('idb://'))) ||
      bundle.banners.some((b) => String(b.image || '').startsWith('idb://')) ||
      bundle.categories.some((c) => String(c.image || '').startsWith('idb://'));
    return { json, hasIdbImages, bundle };
  }

  function applyImportBundle(validatedBundle) {
    const r1 = saveCategories(validatedBundle.categories);
    if (!r1.ok) return r1;
    const r2 = saveProducts(validatedBundle.products);
    if (!r2.ok) return r2;
    if (validatedBundle.banners) {
      const r3 = saveBanners(validatedBundle.banners);
      if (!r3.ok) return r3;
    }
    if (validatedBundle.settings) {
      const r4 = saveSettings(validatedBundle.settings);
      if (!r4.ok) return r4;
    }
    pruneCart();
    return { ok: true };
  }

  async function resetToDefaults() {
    try {
      const [cats, prods, bans, sets] = await Promise.all([
        fetchSeedJson('categories.json'),
        fetchSeedJson('products.json'),
        fetchSeedJson('banners.json'),
        fetchSeedJson('settings.json'),
      ]);
      saveCategories(cats);
      saveProducts(prods);
      saveBanners(bans);
      saveSettings(sets);
      saveCart([]);
      runMediaGarbageCollection();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: `Could not reset to default seed data: ${err.message}` };
    }
  }

  function getStorageBytes() {
    let bytes = 0;
    try {
      Object.values(KEYS).forEach((k) => {
        const v = localStorage.getItem(k);
        if (v) bytes += new Blob([k + v]).size;
      });
    } catch {
      return 0;
    }
    return bytes;
  }

  function getMeta() {
    return safeRead(KEYS.meta, (v) => v && typeof v === 'object').value || null;
  }

  initSyncChannel();

  global.ThariStorage = {
    KEYS,
    getBasePath,
    init,
    getWarnings,
    onSync,
    getCategories,
    getProducts,
    getProductById,
    getBanners,
    getSettings,
    getCart,
    getCartCount,
    getWishlist,
    isWishlisted,
    toggleWishlist,
    getWishlistCount,
    saveProducts,
    saveCategories,
    saveBanners,
    saveSettings,
    upsertProduct,
    deleteProduct,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    pruneCart,
    saveDemoOrder,
    exportBundle,
    applyImportBundle,
    resetToDefaults,
    getStorageBytes,
    getMeta,
    generateUniqueId,
    runMediaGarbageCollection,
  };
})(window);
