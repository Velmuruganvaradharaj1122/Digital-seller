# System Architecture — Thari & Co. (Phase 1 Static)

## Overview
All pages are static HTML5 documents styled with modular CSS3 and powered by vanilla ES6+ IIFE modules using relative paths (`./` at root, `../` inside `admin/`). This ensures seamless operation both locally (`python -m http.server 8000`) and on GitHub Pages (`/Digital-seller/`).

## Module Boundaries
- `js/validation.js` — HTML escaping, safe URL/image validation, magic-byte file verification (JPG/PNG/WebP ≤ 2 MB), schema validation for products, categories, banners, settings, checkout, contact, and JSON import bundles.
- `js/db.js` — IndexedDB (`thari_media_db` v1) object store for uploaded image Blobs (`idb://<id>` references), cached object URLs, storage stats, and orphan garbage collection.
- `js/storage.js` — Versioned LocalStorage keys (`thari_v2_products`, `thari_v2_categories`, `thari_v2_banners`, `thari_v2_settings`, `thari_v2_cart`, `thari_v2_meta`, `thari_v2_demo_orders`), safe parsing & recovery, seed hydration from `data/*.json`, stock-checked cart operations, JSON export/import, and cross-tab sync via `BroadcastChannel('thari_store_sync')` with `storage` event fallback.
- `js/ui.js` — Shared storefront header/footer/mobile drawer renderer, cart badge, toast notifications, accessible confirm modal, INR pricing & discount calculator, product card generator, and image hydrator (`onerror` fallback + `idb://` resolver).
- `js/admin/common.js` — Shared admin sidebar shell, demo notice pill, JSON backup exporter, and non-clobbering cross-tab sync alert banner.

## Key Safety Decisions
1. **No XSS:** All user/catalogue strings pass through `ThariValidation.escapeHtml()` or `textContent`. No inline JS `onclick` handlers.
2. **Cart integrity:** Line items store `{ productId, qty, addedAt }` and deletions always match exact `productId`. Orphaned IDs are pruned automatically when products are deleted.
3. **In-place edits:** Updating a product preserves its array position instead of moving it to the end.
4. **Non-clobbering sync:** Admin forms show a refresh banner instead of overwriting unsaved edits when another tab modifies storage.
5. **No fake auth or payment:** Clear banners communicate Demo Mode and unavailable payment processing in Phase 1.

## Future Phase 2 Migration Path
Replace `js/storage.js` persistence calls with REST/GraphQL API calls and replace `js/db.js` with object storage uploads, plus real authentication and a payment gateway — keeping all UI rendering and validation modules cleanly decoupled.
