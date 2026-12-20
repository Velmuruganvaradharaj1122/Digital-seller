# Standard Operating Procedure (SOP) — Thari & Co.

## 1. Running Locally
Do **not** open HTML files via `file://` (browsers block `fetch('data/*.json')`). Start a local static server from the repository root:
```bash
python -m http.server 8000
```
- **Customer Storefront:** `http://localhost:8000/index.html`
- **Admin Dashboard (Demo):** `http://localhost:8000/admin/index.html` (or legacy bookmark `http://localhost:8000/admin.html`)

## 2. Managing Products (Admin)
1. Open **Admin → Products** and click **+ Add New Saree**.
2. Fill required fields (Name, Category, Fabric, Color, Price ₹, Stock, Description).
3. Upload real photographs (`.jpg`, `.png`, `.webp`, max **2 MB** each) or paste a verified `https://` URL.
4. Review the **Live Storefront Preview** card on the right before saving.
5. Click **Save Product**. Changes synchronize instantly to open storefront tabs in the **same browser & origin**.
6. To delete a product safely, click **Delete** and confirm inside the modal (or click **Cancel** / press `Escape` to abort).

## 3. Categories, Banners & Settings
- **Categories:** Delete is blocked while products remain assigned to that category; reassign products first.
- **Banners:** Manage homepage Hero Carousel slides and the Mid-Page Spotlight Promo.
- **Settings & Backup:** Update store name, announcement text, contact details, shipping threshold/fee, and display-only GST estimate.

## 4. Backup & Restore (JSON)
1. Click **Export JSON Backup** in the Admin sidebar or **Settings & Backup**.
2. To restore or move text catalogue data to another browser, click **Choose JSON File to Import**.
3. Review the validation preview summary and click **Apply Import**.
4. *Note:* Uploaded IndexedDB binary photos remain in the browser where they were uploaded; re-attach them after transferring JSON to another device.

## 5. Resetting Demo Data
Open **Admin → Settings & Backup → Reset to Default Seed Data** and confirm to restore the original `data/*.json` seed files.
