/**
 * Thari & Co. — Admin Banner Management Controller (js/admin/banners.js)
 */
(function () {
  'use strict';

  const esc = (v) => window.ThariValidation.escapeHtml(v);
  let editingId = null;

  function renderPage() {
    window.ThariAdmin.renderAdminShell('banners', 'Banner Management');
    const content = document.getElementById('admin-page-content');
    const banners = window.ThariStorage.getBanners();

    content.innerHTML = `
      <div class="admin-page-header">
        <div>
          <span class="section-eyebrow">Homepage Merchandising</span>
          <h1>Promotional Banners</h1>
          <p class="section-subtitle">Manage homepage hero carousel slides and mid-page spotlight banners.</p>
        </div>
        <button type="button" class="btn btn-primary" id="new-ban-btn">+ Add Banner</button>
      </div>

      <section class="panel-card" id="ban-editor" style="margin-bottom:1.5rem;display:none;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
          <h2 id="ban-editor-title" style="margin:0;">Add Banner</h2>
          <button type="button" class="btn btn-ghost btn-sm" id="ban-cancel-btn">Cancel</button>
        </div>
        <form id="ban-form" novalidate>
          <div class="form-grid">
            <div class="form-field form-field--full">
              <label for="bf-title">Headline *</label>
              <input id="bf-title" name="title" type="text" class="form-control" required maxlength="120">
            </div>
            <div class="form-field form-field--full">
              <label for="bf-sub">Subtitle</label>
              <textarea id="bf-sub" name="subtitle" rows="2" class="form-control" maxlength="280"></textarea>
            </div>
            <div class="form-field">
              <label for="bf-cta">Button Label</label>
              <input id="bf-cta" name="ctaLabel" type="text" class="form-control" maxlength="40" value="Explore Collection">
            </div>
            <div class="form-field">
              <label for="bf-href">Button Link</label>
              <input id="bf-href" name="ctaHref" type="text" class="form-control" value="shop.html">
            </div>
            <div class="form-field">
              <label for="bf-placement">Placement</label>
              <select id="bf-placement" name="placement" class="form-control">
                <option value="hero">Hero Carousel</option>
                <option value="promo">Mid-Page Spotlight Promo</option>
              </select>
            </div>
            <div class="form-field">
              <label for="bf-order">Sort Order</label>
              <input id="bf-order" name="sortOrder" type="number" min="0" step="1" class="form-control" value="1">
            </div>
            <div class="form-field form-field--full">
              <label for="bf-image">Banner Image (URL, asset path, or upload) *</label>
              <div style="display:flex;gap:0.5rem;">
                <input id="bf-image" name="image" type="text" class="form-control" required placeholder="https://... or upload">
                <input id="bf-file" type="file" accept=".jpg,.jpeg,.png,.webp" hidden>
                <button type="button" class="btn btn-outline btn-sm" id="bf-upload-btn">Upload</button>
              </div>
            </div>
          </div>
          <div class="checkbox-row">
            <label><input type="checkbox" name="active" id="bf-active" checked> Active on Homepage</label>
          </div>
          <button type="submit" class="btn btn-primary">Save Banner</button>
        </form>
      </section>

      <div style="display:grid;gap:1rem;">
        ${banners.map((b) => `
          <article class="panel-card" style="display:grid;grid-template-columns:220px 1fr auto;gap:1.25rem;align-items:center;">
            <div style="aspect-ratio:16/9;border-radius:var(--radius-sm);overflow:hidden;background:var(--color-ivory-100);border:1px solid var(--color-border);">
              ${window.ThariUI.buildImageHtml(b.image, b.title)}
            </div>
            <div>
              <div style="display:flex;gap:0.4rem;margin-bottom:0.35rem;flex-wrap:wrap;">
                <span class="badge badge-featured">${b.placement === 'promo' ? 'Spotlight Promo' : 'Hero Slide'}</span>
                <span class="badge ${b.active !== false ? 'badge-in-stock' : 'badge-out-stock'}">${b.active !== false ? 'Active' : 'Hidden'}</span>
              </div>
              <h3 style="margin:0 0 0.25rem;">${esc(b.title)}</h3>
              <p style="margin:0 0 0.35rem;font-size:0.88rem;">${esc(b.subtitle)}</p>
              <small style="color:var(--color-ink-600);">CTA: <strong>${esc(b.ctaLabel)}</strong> to <code>${esc(b.ctaHref)}</code> · Order: ${b.sortOrder ?? 1}</small>
            </div>
            <div style="display:flex;flex-direction:column;gap:0.4rem;">
              <button type="button" class="btn btn-outline btn-sm" data-edit-ban="${esc(b.id)}">Edit</button>
              <button type="button" class="btn btn-danger btn-sm" data-del-ban="${esc(b.id)}">Delete</button>
            </div>
          </article>
        `).join('') || '<p>No banners configured yet.</p>'}
      </div>
    `;

    const editor = document.getElementById('ban-editor');
    const form = document.getElementById('ban-form');

    const open = (banId) => {
      window.ThariUI.clearFormErrors(form);
      if (banId) {
        const b = window.ThariStorage.getBanners().find((x) => x.id === banId);
        if (!b) return;
        editingId = b.id;
        document.getElementById('ban-editor-title').textContent = `Edit Banner: ${b.title}`;
        form.elements.title.value = b.title;
        form.elements.subtitle.value = b.subtitle || '';
        form.elements.ctaLabel.value = b.ctaLabel || '';
        form.elements.ctaHref.value = b.ctaHref || 'shop.html';
        form.elements.placement.value = b.placement || 'hero';
        form.elements.sortOrder.value = b.sortOrder ?? 1;
        form.elements.image.value = b.image || '';
        form.elements.active.checked = b.active !== false;
      } else {
        editingId = null;
        document.getElementById('ban-editor-title').textContent = 'Add Banner';
        form.reset();
        form.elements.ctaHref.value = 'shop.html';
        form.elements.active.checked = true;
      }
      editor.style.display = 'block';
      form.elements.title.focus();
    };

    document.getElementById('new-ban-btn').addEventListener('click', () => open(null));
    document.getElementById('ban-cancel-btn').addEventListener('click', () => { editor.style.display = 'none'; editingId = null; });
    document.getElementById('bf-upload-btn').addEventListener('click', () => document.getElementById('bf-file').click());
    document.getElementById('bf-file').addEventListener('change', async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        form.elements.image.value = await window.ThariDB.saveImage(f);
        window.ThariUI.showToast('Banner photograph uploaded to IndexedDB.', 'success');
      } catch (err) {
        window.ThariUI.showToast(err.message, 'error');
      }
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = {
        id: editingId || '',
        title: form.elements.title.value,
        subtitle: form.elements.subtitle.value,
        ctaLabel: form.elements.ctaLabel.value,
        ctaHref: form.elements.ctaHref.value,
        placement: form.elements.placement.value,
        sortOrder: form.elements.sortOrder.value,
        image: form.elements.image.value,
        active: form.elements.active.checked,
      };
      const check = window.ThariValidation.validateBanner(raw);
      if (!check.valid) {
        window.ThariUI.showFormErrors(form, check.errors);
        return;
      }
      const all = window.ThariStorage.getBanners();
      if (editingId) {
        const idx = all.findIndex((b) => b.id === editingId);
        if (idx >= 0) all[idx] = { ...check.banner, id: editingId };
      } else {
        all.push({ ...check.banner, id: window.ThariStorage.generateUniqueId('BAN', all) });
      }
      const res = window.ThariStorage.saveBanners(all);
      if (!res.ok) {
        window.ThariUI.showToast(res.error, 'error');
        return;
      }
      window.ThariUI.showToast(editingId ? 'Banner updated.' : 'Banner added.', 'success');
      editingId = null;
      renderPage();
    });

    content.querySelectorAll('[data-edit-ban]').forEach((btn) => {
      btn.addEventListener('click', () => open(btn.dataset.editBan));
    });
    content.querySelectorAll('[data-del-ban]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const ok = await window.ThariUI.confirmModal({
          title: 'Delete Banner?',
          message: 'Remove this banner from the homepage?',
          confirmText: 'Delete Banner',
          danger: true,
        });
        if (!ok) return;
        const next = window.ThariStorage.getBanners().filter((b) => b.id !== btn.dataset.delBan);
        window.ThariStorage.saveBanners(next);
        window.ThariStorage.runMediaGarbageCollection();
        window.ThariUI.showToast('Banner deleted.', 'info');
        renderPage();
      });
    });

    window.ThariUI.hydrateImages(content);
  }

  document.addEventListener('DOMContentLoaded', async () => {
    await window.ThariStorage.init();
    renderPage();
    window.ThariStorage.onSync(() => window.ThariAdmin.showExternalSyncBanner());
  });
})();
