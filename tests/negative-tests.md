# Negative Test Cases & Execution Log — Thari & Co.

Executed against live `http://127.0.0.1:8000/` using headless Google Chrome (CDP) and Node.js v22.14.0 unit tests.

| ID | Negative Scenario | Actual Result | Method | Status |
|---|---|---|---|---|
| NEG-01 | Empty / whitespace product name | Rejected with `errors.name` | Node Unit Test | **PASS** |
| NEG-02 | Invalid product price (`abc`, `Infinity`) | Rejected with `errors.price` | Node Unit Test | **PASS** |
| NEG-03 | Negative or zero price (`-500`, `0`) | Rejected with `errors.price` | Node Unit Test | **PASS** |
| NEG-04 | Negative stock / invalid quantity | Rejected with `errors.stock` | Node Unit Test | **PASS** |
| NEG-05 | Unsafe / invalid image URLs (`javascript:`, `data:`, `ftp:`) | Blocked by `isSafeImageSrc()` | Node Unit Test | **PASS** |
| NEG-06 | Unsupported file format (`.svg`) | Rejected by `validateImageFile()` | Node Unit Test | **PASS** |
| NEG-07 | Oversized image upload (`3 MB > 2 MB`) | Rejected by `validateImageFile()` | Node Unit Test | **PASS** |
| NEG-08 | Missing required product fields | All missing fields flagged; admin submit shows 7 inline errors | Node + Chrome CDP | **PASS** |
| NEG-09 | Duplicate product ID / SKU | Rejected with `errors.id` & `errors.sku` | Node Unit Test | **PASS** |
| NEG-10 | Out-of-stock product (`stock = 0`) | Disabled Add to Cart & Buy Now buttons; JS blocks add | Node + Chrome CDP | **PASS** |
| NEG-11 | Quantity exceeding stock | Blocked with `"Only 7 units available in stock."` | Node + Chrome CDP | **PASS** |
| NEG-12 | Empty shopping cart | Renders `"Your Shopping Cart is Empty"` state | Chrome CDP | **PASS** |
| NEG-13 | Invalid product URL (`?id=DOES_NOT_EXIST`) | Renders styled `"Saree Not Found"` state with shop link | Chrome CDP | **PASS** |
| NEG-14 | Deleted / ghost product remaining in cart | Auto-purged on delete & `pruneCart()`; removes by exact `productId` | Node Unit Test | **PASS** |
| NEG-15 | Invalid category selection | Rejected by `validateProduct()` | Node Unit Test | **PASS** |
| NEG-16 | Invalid price filter range (`min > max`, negative) | Inline error `"Minimum price cannot exceed maximum price."` | Node + Chrome CDP | **PASS** |
| NEG-17 | Search query with no results | Renders `"No matching sarees found"` empty state | Chrome CDP | **PASS** |
| NEG-18 | Corrupted LocalStorage JSON (`"{bad json"`, `"null"`) | Recovers cleanly to 12 seed products & empty cart with warning | Node Unit Test | **PASS** |
| NEG-19 | Invalid JSON import bundle | Rejected atomically with validation errors | Node Unit Test | **PASS** |
| NEG-20 | `QuotaExceededError` on storage write | Caught cleanly; returns user-facing error message | Node Unit Test | **PASS** |
| NEG-23 | Mobile `375px` viewport overflow | `index.html`: `375/375`, `shop.html`: `375/375` (0 overflow) | Chrome CDP | **PASS** |
| NEG-24 | Accidental delete (Cancel in modal) | Preserves product (`rows=13`) | Chrome CDP | **PASS** |
| NEG-25 | Malicious HTML/JS input (XSS) | Escaped as inert text; `window.__xssFired === false` | Node + Chrome CDP | **PASS** |
| NEG-26 | Attempts to access unavailable payment functionality | Explicit `"Payment Processing Unavailable (Phase 1)"` notice; 0 Razorpay refs | Static + Chrome CDP | **PASS** |
| QUAL-01 | Runtime JS console / page errors across all flows | `console: []`, `page: []` | Chrome CDP | **PASS** |

## Not Executed in Automated Suite
- **NEG-21 (Live 404 image `onerror` fallback) & NEG-22 (Offline network disconnect):** Code implemented cleanly (`hydrateImages()` replaces failed `<img>` with styled `.image-fallback` card; local `assets/` + system font fallbacks work offline); manual simulation recommended.
