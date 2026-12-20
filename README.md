# Thari & Co. — Digital Seller (Phase 1 Static Storefront)

A responsive, heritage Indian saree e-commerce storefront and dedicated browser-local Admin Dashboard built with **HTML5, CSS3, Vanilla JavaScript (ES6+), JSON, LocalStorage, and IndexedDB** — with zero backend, database, or payment gateway.

## Live Storefront

**[Open the Digital Seller storefront](https://velmuruganvaradharaj1122.github.io/Digital-seller/)**

The screenshots below are captured from the published GitHub Pages site at desktop and mobile viewport sizes.

<p align="center">
  <img src="docs/screenshots/storefront-desktop.png" width="100%" alt="Digital Seller storefront homepage on desktop, showing its navigation and handloom saree collections." />
</p>

<p align="center">
  <img src="docs/screenshots/storefront-mobile.png" width="48%" alt="Digital Seller storefront homepage in a mobile viewport." />
</p>

## Quick Start

To run the storefront locally, use a static HTTP server from the repository root. This is required because browsers restrict `fetch('data/*.json')` over `file://`.

```bash
python -m http.server 8000
```

- **Customer Storefront:** http://localhost:8000/index.html
- **Product Catalogue:** http://localhost:8000/shop.html
- **Admin Dashboard (Demo):** http://localhost:8000/admin/index.html *(also accessible from `http://localhost:8000/admin.html`)*

## Key Features

### Customer Website
- Heritage burgundy, ivory, and zari-gold editorial design with responsive desktop, tablet, and mobile layouts.
- Homepage with hero banner carousel, 6 curated categories, featured collections, new arrivals, spotlight promo banner, and best sellers.
- Catalogue page with left-side category, min/max price (validated), color swatch, fabric, search, availability, sorting, and reset filters.
- Dedicated **Product Detail Page** (`product.html?id=...`) with multi-image gallery, hover/click zoom, fabric/care specifications, stock badges, quantity stepper, Add to Cart, Buy Now (`checkout.html?mode=buynow`), related products, and left-side filters.
- Persistent shopping cart with stock caps, automatic orphan cleanup, live totals, empty state, and Phase 1 order summary preview without payment processing.

### Admin Dashboard (Demo Mode)
- Overview KPIs (Total Products, Categories, Available Units, Out-of-Stock Products), stock alerts, category distribution bars, and browser storage meter.
- Full Product CRUD with in-place editing, live storefront preview, delete confirmation modal, and real image uploads stored in **IndexedDB** (JPG/PNG/WebP ≤ 2 MB, magic-byte checked).
- Category management (with in-use product protection), Banner management, Store Settings, JSON Backup Import/Export, and Reset to Seed Defaults.
- Cross-tab synchronization via `BroadcastChannel` + `storage` fallback (non-clobbering alert banner when editing forms).

## Image Licensing
All 29 saree and handloom weaving photographs in `assets/images/` are real photographs sourced from Wikimedia Commons under CC0, Public Domain, CC BY, or CC BY-SA licenses. See [`assets/images/IMAGE_CREDITS.md`](assets/images/IMAGE_CREDITS.md) for complete source URLs and attributions.

## Documentation & Tests
- [`docs/PROJECT_PLAN.md`](docs/PROJECT_PLAN.md)
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- [`docs/FILE_STRUCTURE.md`](docs/FILE_STRUCTURE.md)
- [`docs/SOP.md`](docs/SOP.md)
- [`docs/CHANGELOG.md`](docs/CHANGELOG.md)
- [`tests/test-report.md`](tests/test-report.md)

## Phase 1 Limitations
- **Same-browser storage only:** Changes made in Admin sync across tabs in the same browser and origin, *not* across separate devices or browsers.
- **No authentication:** The Admin Dashboard is an unauthenticated demo interface.
- **No payment processing:** Order Summary generates a local reference preview only; no payment gateway (such as Razorpay) is integrated.
- **GitHub Pages compatible:** All asset and navigation links use relative paths.
