# Positive Test Cases & Execution Log — Thari & Co.

Executed against live local server `http://127.0.0.1:8000/` using headless Google Chrome (CDP), Node.js v22.14.0 unit tests, and Python static integrity checks. **Only actually executed tests are marked PASS.**

| ID | Feature | Expected Result | Actual Result | Method | Status |
|---|---|---|---|---|---|
| POS-01 | Homepage load & sections | Hero, 6 categories, featured, arrivals, promo, best sellers, 0 broken images | `cats=6, featured=4, arrivals=4, best=4, brokenImgs=[]` | Chrome CDP | **PASS** |
| POS-02 | Catalogue load | 12 curated sarees render with left filters | `count=12` | Chrome CDP | **PASS** |
| POS-03 | Product search | Searching `"Kanchipuram"` returns matching sarees | `matches=3` | Chrome CDP | **PASS** |
| POS-05 | Clear & reset filters | Restores full catalogue of 12 sarees | `count=12` | Chrome CDP | **PASS** |
| POS-07 | Dedicated product page | Clicking saree photo navigates to `product.html?id=...` (no popup) | Navigated to `product.html?id=TH-KS-001` | Chrome CDP | **PASS** |
| POS-08 | Gallery, zoom & related | Thumbnails, zoom toggle, 3 related sarees, left filters work | `zoomed=true, related=3, thumbs=3, leftCats=8` | Chrome CDP | **PASS** |
| POS-10 | Add to Cart | Adding qty 2 updates cart badge to `2` | `badge=2` | Chrome CDP | **PASS** |
| POS-11 | Cart persistence | Cart survives hard refresh | `before=1, after=1` | Chrome CDP | **PASS** |
| POS-13 | Order summary (Buy Now) | Valid form generates demo reference ID with no payment taken | `TH-ORD-*` & `"No payment was processed"` shown | Chrome CDP | **PASS** |
| POS-14 | Admin overview KPIs | KPIs match live data (`12, 6, 75, 1`) | `["12","6","75","1"]` | Chrome CDP | **PASS** |
| POS-16 | Admin in-place edit | Editing price preserves product index order | Index unchanged; price updated | Node Unit Test | **PASS** |
| POS-17 | Admin delete (confirm) | Confirming deletion removes product from table | `rows=12` after delete | Chrome CDP | **PASS** |
| POS-20 | JSON export/import roundtrip | Exporting and re-importing restores full catalogue | 12 → delete 1 (11) → import (12) | Node Unit Test | **PASS** |
| POS-VAL-01 | Seed JSON bundle schema | Full `data/*.json` passes `validateImportBundle` | Passed with 0 errors | Node Unit Test | **PASS** |
| POS-VAL-02 | Checkout form validation | Valid Indian mobile/pincode pass; malformed fail | Valid accepted, invalid rejected | Node Unit Test | **PASS** |
| POS-VAL-03 | Image magic-byte validation | Valid JPEG header passes; fake SVG/oversized rejected | Verified via mocked File slices | Node Unit Test | **PASS** |

## Not Executed in This Session (Requires Manual Browser Verification)
- **POS-19 (Cross-tab live sync in two visible tabs):** Code implemented via `BroadcastChannel('thari_store_sync')` + `storage` fallback; not tested simultaneously across two interactive tabs because remote debugging in the user's open Chrome instance was not enabled.
- **Real drag-and-drop binary file upload via OS dialog into IndexedDB:** Upload handler and magic-byte validation were unit-tested; interactive OS file chooser should be verified manually once opened in browser.
- **Cross-browser checks (Firefox / Safari):** Only Chromium (Google Chrome) was tested in this environment.
