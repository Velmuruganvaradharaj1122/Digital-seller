# File Structure Guide — Digital-seller

```text
Digital-seller/
├── index.html                    # Storefront homepage
├── shop.html                     # Catalogue with left filters, search & sorting
├── product.html                  # Dedicated product detail page (?id=...)
├── cart.html                     # Shopping cart with stock-checked quantities
├── checkout.html                 # Order summary preview (cart & buynow modes)
├── about.html                    # Weaving heritage & care guide
├── contact.html                  # Boutique details & client-side contact form
├── admin.html                    # Lightweight redirect to admin/index.html
├── admin/
│   ├── index.html                # Admin overview KPIs & stock alerts
│   ├── products.html             # Product CRUD, image upload & live preview
│   ├── categories.html           # Category CRUD with in-use protection
│   ├── banners.html              # Hero & promo banner management
│   └── settings.html             # Store settings, JSON import/export & reset
├── assets/
│   └── images/
│       ├── products/             # 20 real licensed saree photographs
│       ├── banners/              # 3 real licensed handloom/silk banner photos
│       ├── categories/           # 6 real licensed category card photos
│       ├── branding/             # Custom SVG loom emblem (logo-mark.svg)
│       └── IMAGE_CREDITS.md      # Attribution & Creative Commons / CC0 licenses
├── css/
│   ├── main.css                  # Design tokens, typography, header, footer
│   ├── components.css            # Hero, cards, filters, PDP gallery/zoom, modals, toasts
│   ├── responsive.css            # Tablet & mobile breakpoints
│   └── admin.css                 # Admin sidebar, KPI cards, tables, upload dropzone
├── js/
│   ├── validation.js             # Input, image, URL, price, schema & XSS guards
│   ├── db.js                     # IndexedDB Blob media store & GC
│   ├── storage.js                # LocalStorage CRUD, seed init, sync, JSON backup
│   ├── ui.js                     # Shared customer shell, cards, modals, toasts
│   ├── main.js                   # Homepage controller
│   ├── shop.js                   # Filter/search/sort controller
│   ├── product.js                # PDP gallery/zoom/related controller
│   ├── cart.js                   # Cart controller
│   ├── checkout.js               # Order summary controller
│   └── admin/
│       ├── common.js             # Shared admin shell & backup helper
│       ├── dashboard.js          # Overview KPIs & alerts
│       ├── products.js           # Product CRUD & live preview
│       ├── categories.js         # Category CRUD
│       ├── banners.js            # Banner CRUD
│       └── settings.js           # Settings, JSON import/export & reset
├── data/
│   ├── products.json             # 12 curated seed sarees
│   ├── categories.json           # 6 seed categories
│   ├── banners.json              # 3 seed banners
│   └── settings.json             # Default store config
├── tests/
│   ├── positive-tests.md
│   ├── negative-tests.md
│   └── test-report.md
├── docs/
│   ├── PROJECT_PLAN.md
│   ├── ARCHITECTURE.md
│   ├── FILE_STRUCTURE.md
│   ├── SOP.md
│   └── CHANGELOG.md
├── README.md
└── .gitignore
```
