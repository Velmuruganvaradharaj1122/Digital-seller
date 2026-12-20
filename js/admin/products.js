/**
 * Thari & Co. — Admin Product Management Controller (js/admin/products.js)
 * Features: Full CRUD, IndexedDB image upload, URL image validation,
 * live customer-card preview before saving, safe delete modal, non-clobbering sync.
 */
(function () {
  'use strict';

  const esc = (v) => window.ThariValidation.escapeHtml(v);

  let editingId = null;
  let draftImages = [];
  let draftVariants = [];
  let formDirty = false;
  let listSearch = '';
  let listCategory = '';
  let listStock = '';

  function renderPage() {
    window.ThariAdmin.renderAdminShell('products', 'Product Management');

    const content = document.getElementById('admin-page-content');
    const categories = window.ThariStorage.getCategories();

    content.innerHTML = `
      <div class="admin-page-header">
        <div>
          <span class="section-eyebrow">Catalogue Control</span>
          <h1>Products</h1>
          <p class="section-subtitle">Add, edit, preview, upload real saree photographs (saved to IndexedDB), and manage stock &amp; discounts.</p>
        </div>
        <button type="button" class="btn btn-primary" id="new-product-btn">+ Add New Saree</button>
      </div>

      <section class="panel-card" id="product-editor-section" style="margin-bottom:1.5rem;display:none;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;flex-wrap:wrap;gap:0.5rem;">
          <h2 id="editor-heading" style="margin:0;">Add New Saree</h2>
          <button type="button" class="btn btn-ghost btn-sm" id="cancel-editor-btn">Cancel</button>
        </div>

        <div class="admin-editor-grid">
          <form id="product-form" novalidate>
            <div class="form-grid">
              <div class="form-field form-field--full">
                <label for="pf-name">Product Name *</label>
                <input id="pf-name" name="name" type="text" class="form-control" required maxlength="140" placeholder="e.g. Royal Burgundy Kanchipuram Silk Saree">
              </div>
              <div class="form-field">
                <label for="pf-id">Product ID (Optional — auto-generated)</label>
                <input id="pf-id" name="id" type="text" class="form-control" maxlength="60" placeholder="e.g. TH-KS-013">
              </div>
              <div class="form-field">
                <label for="pf-sku">SKU</label>
                <input id="pf-sku" name="sku" type="text" class="form-control" maxlength="40" placeholder="e.g. KANCHI-013">
              </div>
              <div class="form-field">
                <label for="pf-category">Category *</label>
                <select id="pf-category" name="categoryId" class="form-control" required>
                  <option value="">Select category…</option>
                  ${categories.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}
                </select>
              </div>
              <div class="form-field">
                <label for="pf-fabric">Fabric *</label>
                <input id="pf-fabric" name="fabric" type="text" class="form-control" required maxlength="60" placeholder="e.g. Pure Mulberry Silk">
              </div>
              <div class="form-field">
                <label for="pf-color">Color Name *</label>
                <input id="pf-color" name="color" type="text" class="form-control" required maxlength="50" placeholder="e.g. Burgundy Gold">
              </div>
              <div class="form-field">
                <label for="pf-color-hex">Color Swatch</label>
                <input id="pf-color-hex" name="colorHex" type="color" class="form-control" value="#641E32" style="height:40px;padding:4px;">
              </div>
              <div class="form-field">
                <label for="pf-price">Price (MRP in ₹) *</label>
                <input id="pf-price" name="price" type="number" min="1" step="1" class="form-control" required placeholder="8990">
              </div>
              <div class="form-field">
                <label for="pf-discount">Discount (%)</label>
                <input id="pf-discount" name="discountPercent" type="number" min="0" max="90" step="1" class="form-control" value="0">
              </div>
              <div class="form-field">
                <label for="pf-stock">Stock Quantity *</label>
                <input id="pf-stock" name="stock" type="number" min="0" step="1" class="form-control" required value="5">
              </div>
              <div class="form-field">
                <label for="pf-origin">Weave Origin</label>
                <input id="pf-origin" name="origin" type="text" class="form-control" maxlength="100" placeholder="e.g. Kanchipuram, Tamil Nadu">
              </div>
              <div class="form-field form-field--full">
                <label for="pf-collection">Collection Label (Optional — shown above card title)</label>
                <input id="pf-collection" name="collection" type="text" class="form-control" maxlength="80" placeholder="e.g. The Heritage Edit (defaults to category name)">
              </div>
              <div class="form-field form-field--full">
                <label for="pf-dimensions">Dimensions</label>
                <input id="pf-dimensions" name="dimensions" type="text" class="form-control" maxlength="120" value="6.2 m (incl. 0.8 m unstitched blouse piece)">
              </div>
              <div class="form-field form-field--full">
                <label for="pf-desc">Description *</label>
                <textarea id="pf-desc" name="description" rows="3" class="form-control" required maxlength="2000" placeholder="Describe weave motifs, pallu details, zari work, and ideal occasions…"></textarea>
              </div>
              <div class="form-field form-field--full">
                <label for="pf-care">Care Instructions</label>
                <input id="pf-care" name="careInstructions" type="text" class="form-control" maxlength="500" value="Dry clean only. Store folded in soft muslin cloth away from direct sunlight.">
              </div>

              <div class="form-field form-field--full">
                <label>Product Photographs (JPG, PNG, or WebP · Max 2 MB each)</label>
                <div class="upload-dropzone" id="upload-dropzone" tabindex="0" role="button" aria-label="Upload saree photograph">
                  <input id="pf-file-input" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" multiple hidden>
                  <strong>Click to upload real photographs</strong> or drag &amp; drop here<br>
                  <span class="form-hint">Saved locally in IndexedDB so large photos never exhaust LocalStorage.</span>
                </div>
                <div style="display:flex;gap:0.5rem;margin-top:0.65rem;">
                  <input id="pf-url-input" type="url" class="form-control" placeholder="Or paste verified https:// image URL">
                  <button type="button" class="btn btn-outline btn-sm" id="add-url-img-btn">Add URL</button>
                </div>
                <div id="img-upload-error" data-error-for="images" data-static-error="1" class="form-error" style="display:none;"></div>
                <div class="image-preview-list" id="image-preview-list"></div>
              </div>

              <div class="form-field form-field--full">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">
                  <label style="margin:0;">Real Color Variants (Optional — swatches show when 2+ exist)</label>
                  <button type="button" class="btn btn-outline btn-sm" id="add-variant-btn">+ Add Color Variant</button>
                </div>
                <div id="variants-list" style="display:grid;gap:0.5rem;margin-top:0.4rem;"></div>
              </div>
            </div>

            <div class="checkbox-row">
              <label><input type="checkbox" name="featured" id="pf-featured"> Featured Collection</label>
              <label><input type="checkbox" name="newArrival" id="pf-new"> New Arrival</label>
              <label><input type="checkbox" name="bestSeller" id="pf-best"> Best Seller</label>
              <label><input type="checkbox" name="active" id="pf-active" checked> Visible on Storefront</label>
            </div>

            <div style="display:flex;gap:0.75rem;flex-wrap:wrap;margin-top:0.75rem;">
              <button type="submit" class="btn btn-primary" id="save-product-btn">Save Product</button>
              <button type="button" class="btn btn-ghost" id="reset-form-btn">Clear Form</button>
            </div>
          </form>

          <aside style="position:sticky;top:1rem;">
            <h3 style="margin-bottom:0.65rem;">Live Storefront Preview</h3>
            <div id="live-product-preview"></div>
          </aside>
        </div>
      </section>

      <section class="panel-card">
        <div class="admin-toolbar">
          <input id="prod-search" type="search" class="form-control" style="max-width:260px;" placeholder="Search name, SKU, fabric…">
          <select id="prod-cat-filter" class="form-control" style="max-width:200px;">
            <option value="">All Categories</option>
            ${categories.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}
          </select>
          <select id="prod-stock-filter" class="form-control" style="max-width:170px;">
            <option value="">All Stock Status</option>
            <option value="in">In Stock (> 3)</option>
            <option value="low">Low Stock (1–3)</option>
            <option value="out">Out of Stock (0)</option>
          </select>
          <span id="prod-table-count" style="margin-left:auto;font-size:0.85rem;color:var(--color-ink-600);"></span>
        </div>

        <div class="table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Photo</th>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Badges</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="products-tbody"></tbody>
          </table>
        </div>
      </section>
    `;

    bindEditorEvents();
    bindListEvents();
    renderTable();

    // Support URL params (?new=1 or ?edit=<id>)
    const params = new URLSearchParams(window.location.search);
    if (params.get('new') === '1') openEditor(null);
    else if (params.get('edit')) openEditor(params.get('edit'));
  }

  function readFormDraft() {
    const form = document.getElementById('product-form');
    return {
      id: form.elements.id.value,
      sku: form.elements.sku.value,
      name: form.elements.name.value,
      categoryId: form.elements.categoryId.value,
      fabric: form.elements.fabric.value,
      color: form.elements.color.value,
      colorHex: form.elements.colorHex.value,
      price: form.elements.price.value,
      discountPercent: form.elements.discountPercent.value,
      stock: form.elements.stock.value,
      origin: form.elements.origin.value,
      collection: form.elements.collection.value,
      dimensions: form.elements.dimensions.value,
      description: form.elements.description.value,
      careInstructions: form.elements.careInstructions.value,
      images: [...draftImages],
      variants: draftVariants.filter((v) => v && v.name.trim()).map((v) => ({ name: v.name.trim(), hex: v.hex || '#641E32', image: (v.image || '').trim() })),
      featured: form.elements.featured.checked,
      newArrival: form.elements.newArrival.checked,
      bestSeller: form.elements.bestSeller.checked,
      active: form.elements.active.checked,
    };
  }

  function renderPreview() {
    const previewHost = document.getElementById('live-product-preview');
    if (!previewHost) return;
    const d = readFormDraft();
    const catMap = window.ThariUI.renderCategoryMap();
    const mock = {
      id: d.id || 'PREVIEW',
      name: d.name.trim() || 'Saree Title Preview',
      categoryId: d.categoryId,
      fabric: d.fabric.trim() || 'Fabric',
      color: d.color.trim() || 'Color',
      price: Math.max(0, Number(d.price) || 0),
      discountPercent: Math.min(90, Math.max(0, Number(d.discountPercent) || 0)),
      stock: Math.max(0, parseInt(d.stock, 10) || 0),
      collection: d.collection.trim(),
      variants: d.variants,
      images: draftImages,
      featured: d.featured,
      bestSeller: d.bestSeller,
      newArrival: d.newArrival,
    };
    previewHost.innerHTML = window.ThariUI.renderProductCard(mock, catMap);
    // Disable navigation/cart inside admin preview
    previewHost.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', (e) => e.preventDefault());
    });
    const btn = previewHost.querySelector('[data-add-cart]');
    if (btn) {
      btn.removeAttribute('data-add-cart');
      btn.disabled = true;
    }
    window.ThariUI.hydrateImages(previewHost);
  }

  function renderImageThumbs() {
    const host = document.getElementById('image-preview-list');
    if (!host) return;
    host.innerHTML = draftImages.map((src, i) => `
      <div class="image-preview-item">
        ${window.ThariUI.buildImageHtml(src, `Preview ${i + 1}`)}
        <button type="button" data-rm-img="${i}" aria-label="Remove image ${i + 1}">×</button>
      </div>
    `).join('');
    host.querySelectorAll('[data-rm-img]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.rmImg);
        draftImages.splice(idx, 1);
        formDirty = true;
        renderImageThumbs();
        renderPreview();
      });
    });
    window.ThariUI.hydrateImages(host);
  }

  function openEditor(prodId) {
    const section = document.getElementById('product-editor-section');
    const heading = document.getElementById('editor-heading');
    const form = document.getElementById('product-form');
    const idInput = document.getElementById('pf-id');
    window.ThariUI.clearFormErrors(form);
    const imgErr = document.getElementById('img-upload-error');
    if (imgErr) { imgErr.textContent = ''; imgErr.style.display = 'none'; }

    if (prodId) {
      const p = window.ThariStorage.getProductById(prodId);
      if (!p) {
        window.ThariUI.showToast('Product not found.', 'error');
        return;
      }
      editingId = p.id;
      heading.textContent = `Edit: ${p.name}`;
      form.elements.id.value = p.id;
      idInput.readOnly = true;
      form.elements.sku.value = p.sku || '';
      form.elements.name.value = p.name || '';
      form.elements.categoryId.value = p.categoryId || '';
      form.elements.fabric.value = p.fabric || '';
      form.elements.color.value = p.color || '';
      form.elements.colorHex.value = p.colorHex || '#641E32';
      form.elements.price.value = p.price ?? '';
      form.elements.discountPercent.value = p.discountPercent ?? 0;
      form.elements.stock.value = p.stock ?? 0;
      form.elements.origin.value = p.origin || '';
      form.elements.collection.value = p.collection || '';
      form.elements.dimensions.value = p.dimensions || '';
      form.elements.description.value = p.description || '';
      form.elements.careInstructions.value = p.careInstructions || '';
      form.elements.featured.checked = Boolean(p.featured);
      form.elements.newArrival.checked = Boolean(p.newArrival);
      form.elements.bestSeller.checked = Boolean(p.bestSeller);
      form.elements.active.checked = p.active !== false;
      draftImages = Array.isArray(p.images) ? [...p.images] : [];
      draftVariants = Array.isArray(p.variants) ? p.variants.map((v) => ({ ...v })) : [];
    } else {
      editingId = null;
      heading.textContent = 'Add New Saree';
      form.reset();
      idInput.readOnly = false;
      form.elements.active.checked = true;
      form.elements.colorHex.value = '#641E32';
      form.elements.discountPercent.value = 0;
      form.elements.stock.value = 5;
      draftImages = [];
      draftVariants = [];
    }

    formDirty = false;
    section.style.display = 'block';
    renderImageThumbs();
    renderVariantRows();
    renderPreview();
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    form.elements.name.focus();
  }

  function renderVariantRows() {
    const host = document.getElementById('variants-list');
    if (!host) return;
    if (draftVariants.length === 0) {
      host.innerHTML = '<span class="form-hint">No color variants added. Product cards hide swatches automatically when none exist.</span>';
      return;
    }
    host.innerHTML = draftVariants.map((v, i) => `
      <div style="display:grid;grid-template-columns:1fr 56px 1fr auto;gap:0.45rem;align-items:center;">
        <input type="text" class="form-control" data-var-name="${i}" maxlength="40" placeholder="Color name" value="${esc(v.name || '')}">
        <input type="color" class="form-control" data-var-hex="${i}" style="height:36px;padding:2px;" value="${esc(/^#[0-9a-fA-F]{6}$/.test(v.hex || '') ? v.hex : '#641E32')}">
        <input type="text" class="form-control" data-var-img="${i}" maxlength="500" placeholder="Optional image path / URL" value="${esc(v.image || '')}">
        <button type="button" class="btn btn-ghost btn-sm" data-rm-var="${i}" aria-label="Remove variant ${i + 1}">Remove</button>
      </div>
    `).join('');

    host.querySelectorAll('[data-var-name]').forEach((el) => {
      el.addEventListener('input', () => { draftVariants[Number(el.dataset.varName)].name = el.value; formDirty = true; renderPreview(); });
    });
    host.querySelectorAll('[data-var-hex]').forEach((el) => {
      el.addEventListener('input', () => { draftVariants[Number(el.dataset.varHex)].hex = el.value; formDirty = true; renderPreview(); });
    });
    host.querySelectorAll('[data-var-img]').forEach((el) => {
      el.addEventListener('input', () => { draftVariants[Number(el.dataset.varImg)].image = el.value; formDirty = true; renderPreview(); });
    });
    host.querySelectorAll('[data-rm-var]').forEach((btn) => {
      btn.addEventListener('click', () => { draftVariants.splice(Number(btn.dataset.rmVar), 1); formDirty = true; renderVariantRows(); renderPreview(); });
    });
  }

  function closeEditor() {
    document.getElementById('product-editor-section').style.display = 'none';
    editingId = null;
    draftImages = [];
    draftVariants = [];
    formDirty = false;
  }

  async function handleFiles(fileList) {
    const errBox = document.getElementById('img-upload-error');
    errBox.style.display = 'none';
    const errors = [];
    for (const file of Array.from(fileList || [])) {
      try {
        const ref = await window.ThariDB.saveImage(file);
        draftImages.push(ref);
        formDirty = true;
      } catch (err) {
        errors.push(`${file.name}: ${err.message}`);
      }
    }
    if (errors.length > 0) {
      errBox.textContent = errors.join(' | ');
      errBox.style.display = 'block';
      window.ThariUI.showToast(errors[0], 'error');
    } else if (fileList.length > 0) {
      window.ThariUI.showToast(`Uploaded ${fileList.length} photograph${fileList.length === 1 ? '' : 's'} to IndexedDB.`, 'success');
    }
    renderImageThumbs();
    renderPreview();
  }

  function bindEditorEvents() {
    const form = document.getElementById('product-form');
    document.getElementById('new-product-btn').addEventListener('click', () => openEditor(null));
    document.getElementById('cancel-editor-btn').addEventListener('click', closeEditor);
    document.getElementById('reset-form-btn').addEventListener('click', () => openEditor(editingId));
    document.getElementById('add-variant-btn').addEventListener('click', () => {
      draftVariants.push({ name: '', hex: '#641E32', image: draftImages[0] || '' });
      formDirty = true;
      renderVariantRows();
    });

    form.addEventListener('input', () => {
      formDirty = true;
      renderPreview();
    });
    form.addEventListener('change', () => {
      formDirty = true;
      renderPreview();
    });

    const dropzone = document.getElementById('upload-dropzone');
    const fileInput = document.getElementById('pf-file-input');
    dropzone.addEventListener('click', () => fileInput.click());
    dropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        fileInput.click();
      }
    });
    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('is-dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('is-dragover');
      handleFiles(e.dataTransfer.files);
    });
    fileInput.addEventListener('change', (e) => {
      handleFiles(e.target.files);
      fileInput.value = '';
    });

    document.getElementById('add-url-img-btn').addEventListener('click', () => {
      const urlInput = document.getElementById('pf-url-input');
      const errBox = document.getElementById('img-upload-error');
      const val = urlInput.value.trim();
      if (!val || !window.ThariValidation.isExternalImageUrl(val)) {
        errBox.textContent = 'Please enter a valid http:// or https:// image URL.';
        errBox.style.display = 'block';
        return;
      }
      errBox.style.display = 'none';
      if (!draftImages.includes(val)) draftImages.push(val);
      urlInput.value = '';
      formDirty = true;
      renderImageThumbs();
      renderPreview();
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const draft = readFormDraft();
      const check = window.ThariValidation.validateProduct(draft, {
        existingProducts: window.ThariStorage.getProducts(),
        categories: window.ThariStorage.getCategories(),
        editingId,
      });

      if (!check.valid) {
        window.ThariUI.showFormErrors(form, check.errors);
        window.ThariUI.showToast('Please fix the highlighted product fields.', 'error');
        return;
      }

      window.ThariUI.clearFormErrors(form);
      const saveRes = window.ThariStorage.upsertProduct(check.product, editingId);
      if (!saveRes.ok) {
        window.ThariUI.showToast(saveRes.error, 'error');
        return;
      }
      window.ThariUI.showToast(editingId ? 'Product updated successfully.' : 'New saree added to catalogue.', 'success');
      closeEditor();
      renderTable();
    });
  }

  function bindListEvents() {
    document.getElementById('prod-search').addEventListener('input', (e) => {
      listSearch = e.target.value;
      renderTable();
    });
    document.getElementById('prod-cat-filter').addEventListener('change', (e) => {
      listCategory = e.target.value;
      renderTable();
    });
    document.getElementById('prod-stock-filter').addEventListener('change', (e) => {
      listStock = e.target.value;
      renderTable();
    });
  }

  function renderTable() {
    const tbody = document.getElementById('products-tbody');
    const countEl = document.getElementById('prod-table-count');
    const catMap = window.ThariUI.renderCategoryMap();
    const all = window.ThariStorage.getProducts();

    let rows = all;
    const q = listSearch.trim().toLowerCase();
    if (q) {
      rows = rows.filter((p) =>
        p.name.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.fabric || '').toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)
      );
    }
    if (listCategory) rows = rows.filter((p) => p.categoryId === listCategory);
    if (listStock === 'in') rows = rows.filter((p) => p.stock > 3);
    else if (listStock === 'low') rows = rows.filter((p) => p.stock > 0 && p.stock <= 3);
    else if (listStock === 'out') rows = rows.filter((p) => p.stock <= 0);

    countEl.textContent = `Showing ${rows.length} of ${all.length} product${all.length === 1 ? '' : 's'}`;

    if (rows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:2rem;color:var(--color-ink-600);">No products match the current filter.</td></tr>`;
      return;
    }

    tbody.innerHTML = rows.map((p) => {
      const pr = window.ThariUI.getPricing(p);
      const st = window.ThariUI.getStockInfo(p.stock);
      return `
        <tr>
          <td><div class="table-thumb">${window.ThariUI.buildImageHtml((p.images && p.images[0]) || '', p.name)}</div></td>
          <td>
            <strong>${esc(p.name)}</strong><br>
            <small style="color:var(--color-ink-600);">${esc(p.sku || p.id)} · ${esc(p.fabric)} · ${esc(p.color)}</small>
          </td>
          <td>${esc(catMap[p.categoryId]?.name || p.categoryId)}</td>
          <td>
            <strong>${window.ThariUI.formatINR(pr.finalPrice)}</strong>
            ${pr.discount > 0 ? `<br><small style="color:var(--color-ink-600);text-decoration:line-through;">${window.ThariUI.formatINR(pr.mrp)}</small> <small style="color:var(--color-success);">(${pr.discount}% off)</small>` : ''}
          </td>
          <td><span class="badge ${st.cls}">${esc(st.label)}</span></td>
          <td>
            <div style="display:flex;gap:0.25rem;flex-wrap:wrap;">
              ${p.featured ? '<span class="badge badge-featured">Featured</span>' : ''}
              ${p.newArrival ? '<span class="badge badge-new">New</span>' : ''}
              ${p.active === false ? '<span class="badge badge-out-stock">Hidden</span>' : ''}
            </div>
          </td>
          <td>
            <div style="display:flex;gap:0.4rem;flex-wrap:wrap;">
              <button type="button" class="btn btn-outline btn-sm" data-edit-pid="${esc(p.id)}">Edit</button>
              <a href="../product.html?id=${encodeURIComponent(p.id)}" target="_blank" rel="noopener" class="btn btn-ghost btn-sm" title="Preview on storefront">View</a>
              <button type="button" class="btn btn-danger btn-sm" data-del-pid="${esc(p.id)}">Delete</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('[data-edit-pid]').forEach((btn) => {
      btn.addEventListener('click', () => openEditor(btn.dataset.editPid));
    });
    tbody.querySelectorAll('[data-del-pid]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const p = window.ThariStorage.getProductById(btn.dataset.delPid);
        if (!p) return;
        const ok = await window.ThariUI.confirmModal({
          title: 'Delete Saree?',
          message: `Permanently delete "${p.name}" (${p.sku || p.id})? Any references to it in the local cart will also be removed.`,
          confirmText: 'Delete Product',
          cancelText: 'Cancel',
          danger: true,
        });
        if (!ok) return;
        const res = window.ThariStorage.deleteProduct(p.id);
        if (res.ok) {
          if (editingId === p.id) closeEditor();
          window.ThariUI.showToast(`Deleted "${p.name}".`, 'info');
          renderTable();
        } else {
          window.ThariUI.showToast(res.error, 'error');
        }
      });
    });

    window.ThariUI.hydrateImages(tbody);
  }

  document.addEventListener('DOMContentLoaded', async () => {
    await window.ThariStorage.init();
    renderPage();
    window.ThariStorage.onSync(() => {
      if (formDirty) {
        window.ThariAdmin.showExternalSyncBanner();
      } else {
        renderTable();
      }
    });
  });
})();
