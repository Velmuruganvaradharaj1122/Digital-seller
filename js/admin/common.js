/**
 * Thari & Co. — Shared Admin Shell (js/admin/common.js)
 */
(function (global) {
  'use strict';

  const esc = (v) => global.ThariValidation.escapeHtml(v);

  function renderAdminShell(activeId, pageTitle) {
    const shell = document.getElementById('admin-shell-root');
    if (!shell) return;

    const nav = [
      { id: 'dashboard', label: 'Overview', href: 'index.html', icon: 'M3 13h8V3H3v10Zm0 8h8v-6H3v6Zm10 0h8V11h-8v10Zm0-18v6h8V3h-8Z' },
      { id: 'products', label: 'Products', href: 'products.html', icon: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4' },
      { id: 'categories', label: 'Categories', href: 'categories.html', icon: 'M4 6h16M4 12h10M4 18h16' },
      { id: 'banners', label: 'Banners', href: 'banners.html', icon: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm3 9 3-3 3 3 4-4 2 2' },
      { id: 'settings', label: 'Settings & Backup', href: 'settings.html', icon: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z' },
    ];

    const existingMain = document.getElementById('admin-page-content');
    const innerHtml = existingMain ? existingMain.innerHTML : '';

    shell.innerHTML = `
      <div class="admin-shell">
        <aside class="admin-sidebar" id="admin-sidebar" aria-label="Admin navigation">
          <a href="index.html" class="admin-brand">
            <img src="../assets/images/branding/logo-mark.svg" alt="" width="36" height="36">
            <div>
              <strong>Thari &amp; Co.</strong>
              <span>Admin Demo</span>
            </div>
          </a>
          <nav class="admin-nav">
            ${nav.map((item) => `
              <a href="${esc(item.href)}" class="${activeId === item.id ? 'is-active' : ''}">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="${item.icon}"/></svg>
                <span>${esc(item.label)}</span>
              </a>
            `).join('')}
          </nav>
          <div class="admin-sidebar__footer">
            <a href="../index.html" class="btn btn-gold btn-sm btn-block">View Storefront</a>
            <button type="button" class="btn btn-ghost btn-sm btn-block" style="color:#fff;border-color:rgba(255,255,255,0.3);" id="admin-quick-export">Export JSON Backup</button>
          </div>
        </aside>

        <div class="admin-main">
          <header class="admin-topbar">
            <div style="display:flex;align-items:center;gap:0.75rem;">
              <button type="button" class="admin-menu-btn" id="admin-menu-toggle" aria-label="Toggle admin menu">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
                <span>Menu</span>
              </button>
              <strong style="font-family:var(--font-display);font-size:1.25rem;color:var(--color-burgundy-900);">${esc(pageTitle)}</strong>
            </div>
            <div style="display:flex;align-items:center;gap:0.65rem;flex-wrap:wrap;">
              <span class="admin-demo-pill" title="Changes persist only in this browser and origin.">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/></svg>
                <span>Demo Mode · Local Browser Only · No Auth</span>
              </span>
              <a href="../index.html" class="btn btn-outline btn-sm">Open Store</a>
            </div>
          </header>
          <div id="admin-sync-alert" style="padding:0 1.5rem;"></div>
          <main class="admin-content" id="admin-page-content">${innerHtml}</main>
        </div>
      </div>
    `;

    // Mobile sidebar toggle
    const toggleBtn = document.getElementById('admin-menu-toggle');
    const sidebar = document.getElementById('admin-sidebar');
    if (toggleBtn && sidebar) {
      toggleBtn.addEventListener('click', () => sidebar.classList.toggle('is-open'));
      document.addEventListener('click', (e) => {
        if (window.innerWidth <= 860 && sidebar.classList.contains('is-open') && !sidebar.contains(e.target) && !toggleBtn.contains(e.target)) {
          sidebar.classList.remove('is-open');
        }
      });
    }

    // Quick export button
    const exportBtn = document.getElementById('admin-quick-export');
    if (exportBtn) {
      exportBtn.addEventListener('click', downloadBackupJson);
    }

    // Storage warnings
    const warnList = global.ThariStorage.getWarnings();
    if (warnList.length > 0) {
      const alertBox = document.getElementById('admin-sync-alert');
      alertBox.innerHTML = warnList
        .map((w) => `<div class="notice-banner notice-banner--warning" style="margin-top:1rem;"><span>${esc(w)}</span></div>`)
        .join('');
    }
  }

  function showExternalSyncBanner(message = 'Catalogue data was updated in another browser tab.') {
    const alertBox = document.getElementById('admin-sync-alert');
    if (!alertBox) return;
    alertBox.innerHTML = `
      <div class="notice-banner notice-banner--info" style="margin-top:1rem;" role="status">
        <span>${esc(message)} Your current form edits have not been overwritten.</span>
        <button type="button" class="btn btn-primary btn-sm" id="sync-reload-btn">Refresh View</button>
      </div>
    `;
    const btn = document.getElementById('sync-reload-btn');
    if (btn) btn.addEventListener('click', () => window.location.reload());
  }

  function downloadBackupJson() {
    const { json, hasIdbImages } = global.ThariStorage.exportBundle();
    const dateStr = new Date().toISOString().slice(0, 10);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thari-catalogue-backup-${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);

    if (hasIdbImages) {
      global.ThariUI.showToast('JSON exported. Note: Uploaded IndexedDB photos are referenced by ID and stay in this browser.', 'warning', 5200);
    } else {
      global.ThariUI.showToast('Catalogue backup JSON downloaded.', 'success');
    }
  }

  global.ThariAdmin = {
    renderAdminShell,
    showExternalSyncBanner,
    downloadBackupJson,
  };
})(window);
