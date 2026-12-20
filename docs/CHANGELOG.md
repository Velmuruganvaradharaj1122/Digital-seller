# Changelog — Thari & Co. (Digital Seller)

## v2.0.0 — 2026-12-20 (Phase 1 Static Storefront & Admin Complete)
- Rebuilt single-line prototype into modular multi-page static storefront (`index.html`, `shop.html`, `product.html`, `cart.html`, `checkout.html`, `about.html`, `contact.html`) and dedicated Admin Console (`admin/*.html`).
- Preserved `admin.html` as a lightweight redirect to `admin/index.html` for backward compatibility.
- Retired legacy root `app.js` and `styles.css`.
- Added 29 verified real, licensed saree and handloom photographs from Wikimedia Commons with full attribution in `assets/images/IMAGE_CREDITS.md`.
- Implemented custom burgundy/ivory/gold design system (`css/main.css`, `components.css`, `responsive.css`, `admin.css`) with SVG brand emblem.
- Fixed critical defects from original demo:
  - Cart deletion index mismatch after deleting products (now deletes by exact `productId`).
  - Unvalidated LocalStorage JSON parsing and uncaught `QuotaExceededError` writes.
  - Product edit reordering (now updates in place).
  - Unconditional cross-tab `storage` re-renders overwriting unsaved admin drafts.
  - Missing image `onerror` fallback and lack of relative/IndexedDB image support.
  - Missing price filter range validation (`min > max`, negative values, `0` handling).
- Added IndexedDB media store (`js/db.js`) with MIME + magic-byte validation, 2 MB upload limit, and orphan garbage collection.
- Added versioned JSON import/export backup with strict schema validation and preview confirmation.
- Removed Razorpay alert reference; `checkout.html` provides a clear Phase 1 order summary preview without payment processing.
- Added full documentation suite (`docs/`) and test suite logs (`tests/`).
