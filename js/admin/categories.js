/**
 * Thari & Co. — Admin Category Management Controller (js/admin/categories.js)
 */
(function () {
  'use strict';

  const esc = (v) => window.ThariValidation.escapeHtml(v);
  let editingId = null;

  function renderPage() {
    window.ThariAdmin.renderAdminShell('categories', 'Category Management');
    const content = document.getElementById('admin-page-content');
    const categories = window.ThariStorage.getCategories();
    const products = window.ThariStorage.getProducts();

    content.innerHTML = `
      <div class="admin-page-header">
        <div>
          <span class="section-eyebrow">Catalogue Taxonomy</span>
          <h1>Categories</h1>
          <p class="section-subtitle">Create, reorder, and edit storefront saree categories. Categories with active products are protected from accidental deletion.</p>
        </div>
        <button type="button" class="btn btn-primary" id="new-cat-btn">+ Add Category</button>
      </div>

      <section class="panel-card" id="cat-editor" style="margin-bottom:1.5rem;display:none;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
          <h2 id="cat-editor-title" style="margin:0;">Add Category</h2>
          <button type="button" class="btn btn-ghost btn-sm" id="cat-cancel-btn">Cancel</button>
        </div>
        <form id="cat-form" novalidate>
          <div class="form-grid">
            <div class="form-field">
              <label for="cf-name">Category Name *</label>
              <input id="cf-name" name="name" type="text" class="form-control" required maxlength="80" placeholder="e.g. Organza Silk">
            </div>
            <div class="form-field">
              <label for="cf-id">Category ID (slug)</label>
              <input id="cf-id" name="id" type="text" class="form-control" maxlength="60" placeholder="auto-generated from name">
            </div>
            <div class="form-field">
              <label for="cf-order">Sort Order</label>
              <input id="cf-order" name="sortOrder" type="number" min="0" step="1" class="form-control" value="10">
            </div>
            <div class="form-field">
              <label for="cf-image">Image URL or Uploaded Ref</label>
              <div style="display:flex;gap:0.4rem;">
                <input id="cf-image" name="image" type="text" class="form-control" placeholder="https://... or upload">
                <input id="cf-file" type="file" accept=".jpg,.jpeg,.png,.webp" hidden>
                <button type="button" class="btn btn-outline btn-sm" id="cf-upload-btn">Upload</button>
              </div>
            </div>
            <div class="form-field form-field--full">
              <label for="cf-desc">Description</label>
              <textarea id="cf-desc" name="description" rows="2" class="form-control" maxlength="400"></textarea>
            </div>
          </div>
          <div class="checkbox-row">
            <label><input type="checkbox" name="active" id="cf-active" checked> Visible in storefront</label>
          </div>
          <button type="submit" class="btn btn-primary">Save Category</button>
        </form>
      </section>

      <section class="panel-card">
        <div class="table-wrap" style="border:0;">
          <table class="admin-table">
            <thead>
              <tr><th>Photo</th><th>Category</th><th>ID</th><th>Products</th><th>Order</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody id="cat-tbody">
              ${categories.map((c) => {
                const count = products.filter((p) => p.categoryId === c.id).length;
                return `
                  <tr>
                    <td><div class="table-thumb">${window.ThariUI.buildImageHtml(c.image, c.name)}</div></td>
                    <td><strong>${esc(c.name)}</strong><br><small style="color:var(--color-ink-600);">${esc(c.description || '')}</small></td>
                    <td><code>${esc(c.id)}</code></td>
                    <td>${count}</td>
                    <td>${c.sortOrder ?? 10}</td>
                    <td><span class="badge ${c.active !== false ? 'badge-in-stock' : 'badge-out-stock'}">${c.active !== false ? 'Visible' : 'Hidden'}</span></td>
                    <td>
                      <div style="display:flex;gap:0.4rem;">
                        <button type="button" class="btn btn-outline btn-sm" data-edit-cat="${esc(c.id)}">Edit</button>
                        <button type="button" class="btn btn-danger btn-sm" data-del-cat="${esc(c.id)}">Delete</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;

    const editor = document.getElementById('cat-editor');
    const form = document.getElementById('cat-form');

    const open = (catId) => {
      window.ThariUI.clearFormErrors(form);
      if (catId) {
        const c = window.ThariStorage.getCategories().find((x) => x.id === catId);
        if (!c) return;
        editingId = c.id;
        document.getElementById('cat-editor-title').textContent = `Edit Category: ${c.name}`;
        form.elements.name.value = c.name;
        form.elements.id.value = c.id;
        form.elements.id.readOnly = true;
        form.elements.sortOrder.value = c.sortOrder ?? 10;
        form.elements.image.value = c.image || '';
        form.elements.description.value = c.description || '';
        form.elements.active.checked = c.active !== false;
      } else {
        editingId = null;
        document.getElementById('cat-editor-title').textContent = 'Add Category';
        form.reset();
        form.elements.id.readOnly = false;
        form.elements.active.checked = true;
      }
      editor.style.display = 'block';
      form.elements.name.focus();
    };

    document.getElementById('new-cat-btn').addEventListener('click', () => open(null));
    document.getElementById('cat-cancel-btn').addEventListener('click', () => { editor.style.display = 'none'; editingId = null; });
    document.getElementById('cf-upload-btn').addEventListener('click', () => document.getElementById('cf-file').click());
    document.getElementById('cf-file').addEventListener('change', async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        form.elements.image.value = await window.ThariDB.saveImage(f);
        window.ThariUI.showToast('Category image uploaded to IndexedDB.', 'success');
      } catch (err) {
        window.ThariUI.showToast(err.message, 'error');
      }
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = {
        name: form.elements.name.value,
        id: form.elements.id.value,
        sortOrder: form.elements.sortOrder.value,
        image: form.elements.image.value,
        description: form.elements.description.value,
        active: form.elements.active.checked,
      };
      const all = window.ThariStorage.getCategories();
      const check = window.ThariValidation.validateCategory(raw, { existingCategories: all, editingId });
      if (!check.valid) {
        window.ThariUI.showFormErrors(form, check.errors);
        return;
      }
      if (editingId) {
        const idx = all.findIndex((c) => c.id === editingId);
        if (idx >= 0) all[idx] = check.category;
      } else {
        all.push(check.category);
      }
      const res = window.ThariStorage.saveCategories(all);
      if (!res.ok) {
        window.ThariUI.showToast(res.error, 'error');
        return;
      }
      window.ThariUI.showToast(editingId ? 'Category updated.' : 'Category created.', 'success');
      editingId = null;
      renderPage();
    });

    content.querySelectorAll('[data-edit-cat]').forEach((btn) => {
      btn.addEventListener('click', () => open(btn.dataset.editCat));
    });

    content.querySelectorAll('[data-del-cat]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const cid = btn.dataset.delCat;
        const usedCount = window.ThariStorage.getProducts().filter((p) => p.categoryId === cid).length;
        if (usedCount > 0) {
          window.ThariUI.showToast(`Cannot delete: ${usedCount} product(s) still use this category. Reassign them first.`, 'warning', 4500);
          return;
        }
        const ok = await window.ThariUI.confirmModal({
          title: 'Delete Category?',
          message: `Remove category "${cid}" from the storefront?`,
          confirmText: 'Delete Category',
          danger: true,
        });
        if (!ok) return;
        const next = window.ThariStorage.getCategories().filter((c) => c.id !== cid);
        window.ThariStorage.saveCategories(next);
        window.ThariUI.showToast('Category deleted.', 'info');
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
