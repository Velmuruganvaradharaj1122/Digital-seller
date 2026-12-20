/**
 * Thari & Co. — Shopping Cart Controller (js/cart.js)
 */
(function () {
  'use strict';

  const esc = (v) => window.ThariValidation.escapeHtml(v);

  function renderCart() {
    window.ThariUI.updateCartBadge();
    const host = document.getElementById('cart-root');
    const noticeHost = document.getElementById('cart-notices');
    if (!host) return;

    const { cart, notices } = window.ThariStorage.pruneCart();
    if (noticeHost) {
      noticeHost.innerHTML = notices
        .map((n) => `<div class="notice-banner notice-banner--warning" role="status"><span>${esc(n)}</span></div>`)
        .join('');
    }

    if (cart.length === 0) {
      host.innerHTML = `
        <div class="empty-state">
          <h2>Your Shopping Cart is Empty</h2>
          <p>Explore our curated collection of handwoven Kanchipuram silks, breathable cottons, linens, and bridal drapes.</p>
          <a href="shop.html" class="btn btn-primary">Explore Sarees</a>
        </div>
      `;
      return;
    }

    const settings = window.ThariStorage.getSettings();
    const catMap = window.ThariUI.renderCategoryMap();
    let mrpSubtotal = 0;
    let netSubtotal = 0;
    let hasOutOfStock = false;

    const rowsHtml = cart.map((line) => {
      const p = window.ThariStorage.getProductById(line.productId);
      if (!p) return '';
      const pricing = window.ThariUI.getPricing(p);
      const stock = window.ThariUI.getStockInfo(p.stock);
      const isOut = p.stock <= 0;
      if (isOut) hasOutOfStock = true;
      const lineMrp = pricing.mrp * line.qty;
      const lineNet = pricing.finalPrice * line.qty;
      if (!isOut) {
        mrpSubtotal += lineMrp;
        netSubtotal += lineNet;
      }
      const primaryImg = (p.images && p.images[0]) || '';

      return `
        <article class="cart-item" data-cart-pid="${esc(p.id)}">
          <a href="product.html?id=${encodeURIComponent(p.id)}" class="cart-item__img">
            ${window.ThariUI.buildImageHtml(primaryImg, p.name)}
          </a>
          <div>
            <div style="font-size:0.75rem;color:var(--color-gold-600);text-transform:uppercase;letter-spacing:0.06em;font-weight:600;">
              ${esc(catMap[p.categoryId]?.name || p.fabric)} · ${esc(p.color)}
            </div>
            <a href="product.html?id=${encodeURIComponent(p.id)}" style="font-family:var(--font-display);font-size:1.3rem;font-weight:700;color:var(--color-burgundy-900);display:block;margin:2px 0;">
              ${esc(p.name)}
            </a>
            <div class="price-row" style="margin-bottom:0.45rem;">
              <span class="price-current">${window.ThariUI.formatINR(pricing.finalPrice)}</span>
              ${pricing.discount > 0 ? `<span class="price-mrp">${window.ThariUI.formatINR(pricing.mrp)}</span>` : ''}
              <span class="badge ${stock.cls}">${esc(stock.label)}</span>
            </div>
            <div style="display:flex;align-items:center;gap:0.75rem;flex-wrap:wrap;">
              <div class="qty-stepper" aria-label="Quantity for ${esc(p.name)}">
                <button type="button" data-qty-step="-1" data-pid="${esc(p.id)}" aria-label="Decrease quantity" ${isOut || line.qty <= 1 ? 'disabled' : ''}>−</button>
                <input type="number" min="1" max="${Math.max(1, p.stock)}" value="${line.qty}" data-qty-input="${esc(p.id)}" aria-label="Quantity input for ${esc(p.name)}" ${isOut ? 'disabled' : ''}>
                <button type="button" data-qty-step="1" data-pid="${esc(p.id)}" aria-label="Increase quantity" ${isOut || line.qty >= p.stock ? 'disabled' : ''}>+</button>
              </div>
              <button type="button" class="btn btn-ghost btn-sm" data-remove-pid="${esc(p.id)}" style="color:var(--color-danger);border-color:rgba(163,38,42,0.3);">Remove</button>
            </div>
          </div>
          <div class="cart-item__actions" style="text-align:right;">
            <div style="font-size:0.76rem;color:var(--color-ink-600);">Line Total</div>
            <div style="font-size:1.15rem;font-weight:700;color:var(--color-burgundy-900);">${window.ThariUI.formatINR(lineNet)}</div>
          </div>
        </article>
      `;
    }).join('');

    const discountSavings = mrpSubtotal - netSubtotal;
    const shipping = netSubtotal === 0 || netSubtotal >= settings.freeShippingThreshold ? 0 : settings.flatShippingFee;
    const gstEstimate = Math.round(netSubtotal * ((settings.gstPercent || 5) / 100));
    const grandTotal = netSubtotal + shipping;

    host.innerHTML = `
      <div class="cart-layout">
        <div class="cart-list">
          ${rowsHtml}
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.75rem;margin-top:0.5rem;">
            <a href="shop.html" class="btn btn-ghost">← Continue Shopping</a>
            <button type="button" class="btn btn-ghost" id="clear-cart-btn">Clear Cart</button>
          </div>
        </div>

        <aside class="summary-card" aria-label="Order summary">
          <h2 style="font-size:1.55rem;margin-bottom:1rem;">Order Summary</h2>
          <div class="summary-row"><span>MRP Subtotal</span><span>${window.ThariUI.formatINR(mrpSubtotal)}</span></div>
          ${discountSavings > 0 ? `<div class="summary-row" style="color:var(--color-success);"><span>Discount Savings</span><span>−${window.ThariUI.formatINR(discountSavings)}</span></div>` : ''}
          <div class="summary-row"><span>Estimated Shipping</span><span>${shipping === 0 ? '<strong style="color:var(--color-success);">Free</strong>' : window.ThariUI.formatINR(shipping)}</span></div>
          <div class="summary-row" style="font-size:0.82rem;color:var(--color-ink-600);"><span>Incl. est. GST (${settings.gstPercent}%)</span><span>${window.ThariUI.formatINR(gstEstimate)}</span></div>
          <div class="summary-row summary-row--total"><span>Total Payable</span><span>${window.ThariUI.formatINR(grandTotal)}</span></div>

          ${netSubtotal < settings.freeShippingThreshold && netSubtotal > 0 ? `
            <p class="form-hint" style="margin-top:0.5rem;">Add ${window.ThariUI.formatINR(settings.freeShippingThreshold - netSubtotal)} more for free insured shipping.</p>
          ` : ''}

          ${hasOutOfStock ? `
            <div class="notice-banner notice-banner--warning" style="margin-top:1rem;margin-bottom:0.75rem;font-size:0.8rem;">
              <span>Remove out-of-stock sarees before proceeding to the order summary.</span>
            </div>
          ` : ''}

          <a href="checkout.html" class="btn btn-primary btn-block ${hasOutOfStock ? 'is-disabled' : ''}" id="proceed-checkout-btn" style="margin-top:1rem;" ${hasOutOfStock ? 'aria-disabled="true"' : ''}>
            Proceed to Order Summary
          </a>
          <p class="form-hint" style="text-align:center;margin-top:0.65rem;">Phase 1 static demo — no payment gateway is integrated.</p>
        </aside>
      </div>
    `;

    // Bind controls using exact productId
    host.querySelectorAll('[data-qty-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.pid;
        const delta = Number(btn.dataset.qtyStep);
        const curItem = window.ThariStorage.getCart().find((i) => i.productId === pid);
        if (!curItem) return;
        const res = window.ThariStorage.updateCartQty(pid, curItem.qty + delta);
        if (!res.ok) window.ThariUI.showToast(res.error, 'error');
        renderCart();
      });
    });

    host.querySelectorAll('[data-qty-input]').forEach((input) => {
      input.addEventListener('change', () => {
        const pid = input.dataset.qtyInput;
        const res = window.ThariStorage.updateCartQty(pid, Number(input.value));
        if (!res.ok) window.ThariUI.showToast(res.error, 'error');
        renderCart();
      });
    });

    host.querySelectorAll('[data-remove-pid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.removePid;
        window.ThariStorage.removeFromCart(pid);
        window.ThariUI.showToast('Saree removed from your cart.', 'info');
        renderCart();
      });
    });

    document.getElementById('clear-cart-btn').addEventListener('click', async () => {
      const ok = await window.ThariUI.confirmModal({
        title: 'Clear Shopping Cart?',
        message: 'Remove all sarees from your shopping cart?',
        confirmText: 'Clear Cart',
        danger: true,
      });
      if (!ok) return;
      window.ThariStorage.clearCart();
      window.ThariUI.showToast('Cart cleared.', 'info');
      renderCart();
    });

    const proceedBtn = document.getElementById('proceed-checkout-btn');
    if (proceedBtn && hasOutOfStock) {
      proceedBtn.addEventListener('click', (e) => {
        e.preventDefault();
        window.ThariUI.showToast('Please remove out-of-stock sarees before proceeding.', 'warning');
      });
    }

    window.ThariUI.hydrateImages(host);
  }

  document.addEventListener('DOMContentLoaded', async () => {
    await window.ThariStorage.init();
    window.ThariUI.renderCustomerShell('');
    renderCart();
    window.ThariStorage.onSync(renderCart);
  });
})();
