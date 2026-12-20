/**
 * Thari & Co. — Admin Overview Dashboard (js/admin/dashboard.js)
 */
(function () {
  'use strict';

  const esc = (v) => window.ThariValidation.escapeHtml(v);

  function renderDashboard() {
    window.ThariAdmin.renderAdminShell('dashboard', 'Dashboard Overview');

    const products = window.ThariStorage.getProducts();
    const categories = window.ThariStorage.getCategories();
    const banners = window.ThariStorage.getBanners();
    const catMap = window.ThariUI.renderCategoryMap();

    const totalProducts = products.length;
    const totalCategories = categories.length;
    const availableStock = products.reduce((sum, p) => sum + Math.max(0, Number(p.stock) || 0), 0);
    const outOfStock = products.filter((p) => (Number(p.stock) || 0) <= 0);
    const lowStock = products.filter((p) => {
      const s = Number(p.stock) || 0;
      return s > 0 && s <= 3;
    });

    const lsBytes = window.ThariStorage.getStorageBytes();
    const meta = window.ThariStorage.getMeta();

    const content = document.getElementById('admin-page-content');
    content.innerHTML = `
      <div class="admin-page-header">
        <div>
          <span class="section-eyebrow">Thari &amp; Co. Management</span>
          <h1>Overview</h1>
          <p class="section-subtitle">Real-time snapshot of your browser-local saree catalogue, inventory health, and storage usage.</p>
        </div>
        <div style="display:flex;gap:0.65rem;flex-wrap:wrap;">
          <a href="products.html?new=1" class="btn btn-primary">+ Add New Saree</a>
          <a href="banners.html" class="btn btn-outline">Manage Banners</a>
        </div>
      </div>

      <div class="kpi-grid">
        <article class="kpi-card">
          <div class="kpi-label">Total Products</div>
          <div class="kpi-value">${totalProducts}</div>
          <div class="kpi-note">${products.filter((p) => p.featured).length} featured · ${banners.filter((b) => b.active !== false).length} active banners</div>
        </article>
        <article class="kpi-card kpi-card--gold">
          <div class="kpi-label">Total Categories</div>
          <div class="kpi-value">${totalCategories}</div>
          <div class="kpi-note">${categories.filter((c) => c.active !== false).length} visible in storefront</div>
        </article>
        <article class="kpi-card kpi-card--success">
          <div class="kpi-label">Available Stock Units</div>
          <div class="kpi-value">${availableStock}</div>
          <div class="kpi-note">${lowStock.length} saree${lowStock.length === 1 ? '' : 's'} running low (≤ 3)</div>
        </article>
        <article class="kpi-card kpi-card--danger">
          <div class="kpi-label">Out-of-Stock Products</div>
          <div class="kpi-value">${outOfStock.length}</div>
          <div class="kpi-note">${outOfStock.length === 0 ? 'All items available' : 'Restock recommended'}</div>
        </article>
      </div>

      <div class="dashboard-split">
        <section class="panel-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;flex-wrap:wrap;gap:0.5rem;">
            <h2 style="font-size:1.45rem;margin:0;">Stock Alerts</h2>
            <a href="products.html" class="btn btn-ghost btn-sm">Manage All</a>
          </div>
          ${outOfStock.length === 0 && lowStock.length === 0 ? `
            <p style="color:var(--color-success);font-weight:500;">All sarees are comfortably stocked.</p>
          ` : `
            <div class="table-wrap" style="border:0;">
              <table class="admin-table" style="min-width:480px;">
                <thead>
                  <tr><th>Saree</th><th>Category</th><th>Status</th><th>Action</th></tr>
                </thead>
                <tbody>
                  ${[...outOfStock, ...lowStock].map((p) => {
                    const st = window.ThariUI.getStockInfo(p.stock);
                    return `
                      <tr>
                        <td><strong>${esc(p.name)}</strong><br><small style="color:var(--color-ink-600);">${esc(p.sku || p.id)}</small></td>
                        <td>${esc(catMap[p.categoryId]?.name || p.categoryId)}</td>
                        <td><span class="badge ${st.cls}">${esc(st.label)}</span></td>
                        <td><a href="products.html?edit=${encodeURIComponent(p.id)}" class="btn btn-outline btn-sm">Restock</a></td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `}
        </section>

        <div style="display:grid;gap:1.25rem;">
          <section class="panel-card">
            <h2 style="font-size:1.45rem;margin-bottom:1rem;">Category Distribution</h2>
            ${categories.map((c) => {
              const count = products.filter((p) => p.categoryId === c.id).length;
              const pct = totalProducts > 0 ? Math.round((count / totalProducts) * 100) : 0;
              return `
                <div class="bar-row">
                  <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(c.name)}</span>
                  <div class="bar-track"><div class="bar-fill" style="width:${pct}%;"></div></div>
                  <strong style="text-align:right;">${count}</strong>
                </div>
              `;
            }).join('')}
          </section>

          <section class="panel-card">
            <h2 style="font-size:1.35rem;margin-bottom:0.75rem;">Browser-Local Storage</h2>
            <p style="font-size:0.86rem;margin-bottom:0.5rem;">LocalStorage catalogue data: <strong>${(lsBytes / 1024).toFixed(1)} KB</strong></p>
            <p style="font-size:0.86rem;margin-bottom:0.5rem;" id="idb-stats-line">IndexedDB uploaded images: <strong>Checking…</strong></p>
            <p style="font-size:0.82rem;color:var(--color-ink-600);margin-bottom:0.75rem;">Last updated: ${meta && meta.lastUpdated ? esc(new Date(meta.lastUpdated).toLocaleString('en-IN')) : 'Initial seed'}</p>
            <div class="notice-banner notice-banner--warning" style="margin-bottom:0;font-size:0.8rem;">
              <span><strong>Cross-Device Limitation:</strong> Changes sync across open tabs in <em>this browser &amp; origin only</em>. Cross-device synchronization requires a future shared backend data service. Use <strong>Settings &amp; Backup</strong> for JSON export/import.</span>
            </div>
          </section>
        </div>
      </div>
    `;

    // Populate IndexedDB stats asynchronously without blocking initial paint
    window.ThariDB.getStats().then((idbStats) => {
      const el = document.getElementById('idb-stats-line');
      if (el) {
        el.innerHTML = `IndexedDB uploaded images: <strong>${idbStats.count} file${idbStats.count === 1 ? '' : 's'} (${(idbStats.totalBytes / 1024).toFixed(1)} KB)</strong>`;
      }
    }).catch(() => {
      const el = document.getElementById('idb-stats-line');
      if (el) el.innerHTML = `IndexedDB uploaded images: <strong>Unavailable</strong>`;
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    await window.ThariStorage.init();
    renderDashboard();
    window.ThariStorage.onSync(() => {
      window.ThariAdmin.showExternalSyncBanner();
    });
  });
})();
