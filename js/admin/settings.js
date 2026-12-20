/**
 * Thari & Co. — Admin Settings, JSON Import/Export & Reset Controller (js/admin/settings.js)
 */
(function () {
  'use strict';

  const esc = (v) => window.ThariValidation.escapeHtml(v);
  let pendingBundle = null;

  function renderPage() {
    window.ThariAdmin.renderAdminShell('settings', 'Store Settings & Backup');
    const s = window.ThariStorage.getSettings();
    const content = document.getElementById('admin-page-content');

    content.innerHTML = `
      <div class="admin-page-header">
        <div>
          <span class="section-eyebrow">Configuration</span>
          <h1>Settings &amp; Data Backup</h1>
          <p class="section-subtitle">Manage storefront branding, shipping/GST display estimates, JSON catalogue backups, and browser-local data reset.</p>
        </div>
      </div>

      <div class="dashboard-split">
        <section class="panel-card">
          <h2 style="font-size:1.5rem;margin-bottom:1rem;">Storefront Settings</h2>
          <form id="settings-form" novalidate>
            <div class="form-grid">
              <div class="form-field">
                <label for="sf-name">Store Name *</label>
                <input id="sf-name" name="storeName" type="text" class="form-control" required value="${esc(s.storeName)}">
              </div>
              <div class="form-field">
                <label for="sf-tagline">Tagline</label>
                <input id="sf-tagline" name="tagline" type="text" class="form-control" value="${esc(s.tagline)}">
              </div>
              <div class="form-field">
                <label for="sf-email">Contact Email</label>
                <input id="sf-email" name="email" type="email" class="form-control" value="${esc(s.email)}">
              </div>
              <div class="form-field">
                <label for="sf-phone">Contact Phone</label>
                <input id="sf-phone" name="phone" type="text" class="form-control" value="${esc(s.phone)}">
              </div>
              <div class="form-field form-field--full">
                <label for="sf-address">Boutique Address</label>
                <textarea id="sf-address" name="address" rows="2" class="form-control">${esc(s.address)}</textarea>
              </div>
              <div class="form-field form-field--full">
                <label for="sf-hours">Opening Hours</label>
                <input id="sf-hours" name="hours" type="text" class="form-control" value="${esc(s.hours)}">
              </div>
              <div class="form-field form-field--full">
                <label for="sf-announce">Top Announcement Bar Text</label>
                <input id="sf-announce" name="announcementText" type="text" class="form-control" maxlength="180" value="${esc(s.announcementText)}">
              </div>
              <div class="form-field">
                <label for="sf-free">Free Shipping Threshold (₹)</label>
                <input id="sf-free" name="freeShippingThreshold" type="number" min="0" step="1" class="form-control" value="${s.freeShippingThreshold}">
              </div>
              <div class="form-field">
                <label for="sf-fee">Flat Shipping Fee (₹)</label>
                <input id="sf-fee" name="flatShippingFee" type="number" min="0" step="1" class="form-control" value="${s.flatShippingFee}">
              </div>
              <div class="form-field">
                <label for="sf-gst">Display-Only GST Estimate (%)</label>
                <input id="sf-gst" name="gstPercent" type="number" min="0" max="28" step="0.5" class="form-control" value="${s.gstPercent}">
              </div>
            </div>
            <button type="submit" class="btn btn-primary" style="margin-top:1.25rem;">Save Settings</button>
          </form>
        </section>

        <div style="display:grid;gap:1.25rem;">
          <section class="panel-card">
            <h2 style="font-size:1.45rem;margin-bottom:0.5rem;">JSON Backup &amp; Restore</h2>
            <p style="font-size:0.88rem;">Export your catalogue for backup or manual transfer between browsers/devices. Uploaded IndexedDB images are stored locally inside this browser only.</p>
            <div style="display:flex;flex-wrap:wrap;gap:0.65rem;margin-bottom:1rem;">
              <button type="button" class="btn btn-primary" id="settings-export-btn">Export Catalogue JSON</button>
              <label for="settings-import-file" class="btn btn-outline" style="cursor:pointer;">Choose JSON File to Import</label>
              <input id="settings-import-file" type="file" accept=".json,application/json" hidden>
            </div>
            <div id="import-feedback"></div>
          </section>

          <section class="panel-card">
            <h2 style="font-size:1.4rem;margin-bottom:0.5rem;">Cross-Device Synchronization</h2>
            <div class="notice-banner notice-banner--info" style="margin-bottom:0;font-size:0.84rem;">
              <span>This Phase 1 website runs purely in the browser using LocalStorage &amp; IndexedDB (zero backend). Edits synchronize across tabs in the <strong>same browser and origin only</strong>. Sharing live inventory across multiple devices requires a future backend/shared data service.</span>
            </div>
          </section>

          <section class="panel-card" style="border-top:3px solid var(--color-danger);">
            <h2 style="font-size:1.4rem;margin-bottom:0.5rem;color:var(--color-danger);">Reset Demo Data</h2>
            <p style="font-size:0.86rem;">Restore original seed products, categories, banners, and settings from <code>data/*.json</code>. This clears local edits and cart contents.</p>
            <button type="button" class="btn btn-danger btn-sm" id="reset-seed-btn">Reset to Default Seed Data</button>
          </section>
        </div>
      </div>
    `;

    const form = document.getElementById('settings-form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = Object.fromEntries(new FormData(form));
      const check = window.ThariValidation.validateSettings(raw);
      if (!check.valid) {
        window.ThariUI.showFormErrors(form, check.errors);
        window.ThariUI.showToast('Please correct the highlighted settings fields.', 'error');
        return;
      }
      window.ThariUI.clearFormErrors(form);
      const res = window.ThariStorage.saveSettings(check.settings);
      if (!res.ok) {
        window.ThariUI.showToast(res.error, 'error');
        return;
      }
      window.ThariUI.showToast('Store settings saved.', 'success');
    });

    document.getElementById('settings-export-btn').addEventListener('click', window.ThariAdmin.downloadBackupJson);

    document.getElementById('settings-import-file').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      const fb = document.getElementById('import-feedback');
      pendingBundle = null;
      if (!file) return;
      try {
        const text = await file.text();
        let parsed;
        try {
          parsed = JSON.parse(text);
        } catch {
          throw new Error('Invalid JSON syntax. Please select a valid Thari & Co. JSON backup file.');
        }
        const check = window.ThariValidation.validateImportBundle(parsed);
        if (!check.valid) {
          fb.innerHTML = `
            <div class="notice-banner notice-banner--danger" role="alert" style="flex-direction:column;align-items:flex-start;">
              <strong>Import Rejected — Validation Failed</strong>
              <ul style="margin:0.35rem 0 0;padding-left:1.25rem;">
                ${check.errors.map((err) => `<li>${esc(err)}</li>`).join('')}
              </ul>
            </div>
          `;
          window.ThariUI.showToast('JSON import rejected due to validation errors.', 'error');
          e.target.value = '';
          return;
        }
        pendingBundle = check.bundle;
        fb.innerHTML = `
          <div class="notice-banner notice-banner--warning" style="flex-direction:column;align-items:flex-start;">
            <strong>Ready to Import Backup</strong>
            <span>Validated ${pendingBundle.products.length} products, ${pendingBundle.categories.length} categories${pendingBundle.banners ? `, and ${pendingBundle.banners.length} banners` : ''}. Applying will replace your current browser-local catalogue.</span>
            <div style="display:flex;gap:0.5rem;margin-top:0.5rem;">
              <button type="button" class="btn btn-primary btn-sm" id="apply-import-btn">Apply Import</button>
              <button type="button" class="btn btn-ghost btn-sm" id="cancel-import-btn">Cancel</button>
            </div>
          </div>
        `;
        document.getElementById('apply-import-btn').addEventListener('click', () => {
          const res = window.ThariStorage.applyImportBundle(pendingBundle);
          if (!res.ok) {
            window.ThariUI.showToast(res.error, 'error');
            return;
          }
          window.ThariUI.showToast('Catalogue backup restored successfully!', 'success');
          pendingBundle = null;
          renderPage();
        });
        document.getElementById('cancel-import-btn').addEventListener('click', () => {
          pendingBundle = null;
          fb.innerHTML = '';
        });
      } catch (err) {
        fb.innerHTML = `<div class="notice-banner notice-banner--danger" role="alert"><span>${esc(err.message)}</span></div>`;
        window.ThariUI.showToast(err.message, 'error');
      } finally {
        e.target.value = '';
      }
    });

    document.getElementById('reset-seed-btn').addEventListener('click', async () => {
      const ok = await window.ThariUI.confirmModal({
        title: 'Reset to Default Seed Data?',
        message: 'This will replace all local products, categories, banners, settings, and cart items with the original repository defaults. Export a JSON backup first if you want to keep your edits.',
        confirmText: 'Reset Everything',
        danger: true,
      });
      if (!ok) return;
      const res = await window.ThariStorage.resetToDefaults();
      if (res.ok) {
        window.ThariUI.showToast('Demo data restored to defaults.', 'success');
        renderPage();
      } else {
        window.ThariUI.showToast(res.error, 'error');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    await window.ThariStorage.init();
    renderPage();
    window.ThariStorage.onSync(() => window.ThariAdmin.showExternalSyncBanner());
  });
})();
