/**
 * Thari & Co. — Order Summary / Checkout Controller (js/checkout.js)
 * Phase 1: Order summary preview ONLY. No payment gateway or external transmission.
 */
(function () {
  'use strict';

  const esc = (v) => window.ThariValidation.escapeHtml(v);

  function resolveLines() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'buynow') {
      const id = (params.get('id') || '').trim();
      const qty = Math.max(1, parseInt(params.get('qty'), 10) || 1);
      const p = window.ThariStorage.getProductById(id);
      if (!p || p.active === false || p.stock <= 0) {
        return { mode: 'buynow', lines: [], error: 'The selected saree is unavailable or out of stock.' };
      }
      if (qty > p.stock) {
        return { mode: 'buynow', lines: [{ product: p, qty: p.stock }], notice: `Quantity was adjusted to ${p.stock} (available stock limit).` };
      }
      return { mode: 'buynow', lines: [{ product: p, qty }] };
    }

    const { cart, notices } = window.ThariStorage.pruneCart();
    const lines = cart
      .map((item) => {
        const p = window.ThariStorage.getProductById(item.productId);
        return p && p.active !== false && p.stock > 0 ? { product: p, qty: Math.min(item.qty, p.stock) } : null;
      })
      .filter(Boolean);
    return { mode: 'cart', lines, notice: notices.join(' ') };
  }

  function renderCheckout() {
    const host = document.getElementById('checkout-root');
    if (!host) return;

    const { mode, lines, error, notice } = resolveLines();
    if (lines.length === 0) {
      host.innerHTML = `
        <div class="empty-state">
          <h2>No Items Ready for Order Summary</h2>
          <p>${esc(error || 'Your shopping cart is empty. Add an in-stock saree to preview an order summary.')}</p>
          <a href="shop.html" class="btn btn-primary">Browse Catalogue</a>
        </div>
      `;
      return;
    }

    const settings = window.ThariStorage.getSettings();
    let mrpSubtotal = 0;
    let netSubtotal = 0;
    lines.forEach(({ product, qty }) => {
      const pr = window.ThariUI.getPricing(product);
      mrpSubtotal += pr.mrp * qty;
      netSubtotal += pr.finalPrice * qty;
    });
    const discountSavings = mrpSubtotal - netSubtotal;
    const shipping = netSubtotal >= settings.freeShippingThreshold ? 0 : settings.flatShippingFee;
    const gstEstimate = Math.round(netSubtotal * ((settings.gstPercent || 5) / 100));
    const grandTotal = netSubtotal + shipping;

    host.innerHTML = `
      <div class="notice-banner notice-banner--info" role="note">
        <span><strong>Payment Processing Unavailable (Phase 1):</strong> This page prepares a local order summary preview only. No payment gateway is connected and no card/UPI details are collected.</span>
      </div>
      ${notice ? `<div class="notice-banner notice-banner--warning"><span>${esc(notice)}</span></div>` : ''}

      <div class="checkout-layout">
        <section class="panel-card">
          <h2 style="margin-bottom:0.25rem;">Customer &amp; Delivery Details</h2>
          <p class="form-hint" style="margin-bottom:1.25rem;">Details are validated locally to generate your preview order summary and are not sent to any server.</p>

          <form id="checkout-form" novalidate>
            <div class="form-grid">
              <div class="form-field form-field--full">
                <label for="co-name">Full Name *</label>
                <input id="co-name" name="fullName" type="text" class="form-control" required maxlength="100" placeholder="e.g. Meenakshi Sundaram">
              </div>
              <div class="form-field">
                <label for="co-email">Email Address *</label>
                <input id="co-email" name="email" type="email" class="form-control" required maxlength="120" placeholder="name@example.com">
              </div>
              <div class="form-field">
                <label for="co-phone">Mobile Number (10 digits) *</label>
                <input id="co-phone" name="phone" type="tel" class="form-control" required maxlength="15" placeholder="9876543210">
              </div>
              <div class="form-field form-field--full">
                <label for="co-address">Street Address *</label>
                <textarea id="co-address" name="address" rows="2" class="form-control" required maxlength="300" placeholder="House / flat no., street, landmark"></textarea>
              </div>
              <div class="form-field">
                <label for="co-city">City *</label>
                <input id="co-city" name="city" type="text" class="form-control" required maxlength="80" placeholder="Chennai">
              </div>
              <div class="form-field">
                <label for="co-state">State *</label>
                <input id="co-state" name="state" type="text" class="form-control" required maxlength="80" placeholder="Tamil Nadu">
              </div>
              <div class="form-field">
                <label for="co-pincode">Pincode (6 digits) *</label>
                <input id="co-pincode" name="pincode" type="text" class="form-control" required maxlength="6" placeholder="600004">
              </div>
              <div class="form-field form-field--full">
                <label for="co-notes">Draping / Gift Notes (Optional)</label>
                <textarea id="co-notes" name="notes" rows="2" class="form-control" maxlength="400" placeholder="Blouse fall/pico preference or gift message"></textarea>
              </div>
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:0.75rem;margin-top:1.5rem;">
              <button type="submit" class="btn btn-primary">Generate Order Summary</button>
              <a href="${mode === 'cart' ? 'cart.html' : `product.html?id=${encodeURIComponent(lines[0].product.id)}`}" class="btn btn-ghost">Back</a>
            </div>
          </form>
        </section>

        <aside class="summary-card">
          <h2 style="font-size:1.5rem;margin-bottom:1rem;">${mode === 'buynow' ? 'Buy Now Summary' : 'Cart Summary'}</h2>
          <div style="display:grid;gap:0.85rem;margin-bottom:1rem;">
            ${lines.map(({ product, qty }) => {
              const pr = window.ThariUI.getPricing(product);
              return `
                <div style="display:flex;gap:0.75rem;align-items:center;">
                  <div style="width:54px;height:70px;border-radius:4px;overflow:hidden;background:var(--color-ivory-100);flex-shrink:0;">
                    ${window.ThariUI.buildImageHtml((product.images && product.images[0]) || '', product.name)}
                  </div>
                  <div style="flex:1;min-width:0;">
                    <div style="font-weight:600;font-size:0.88rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(product.name)}</div>
                    <div style="font-size:0.78rem;color:var(--color-ink-600);">Qty: ${qty} × ${window.ThariUI.formatINR(pr.finalPrice)}</div>
                  </div>
                  <div style="font-weight:700;font-size:0.9rem;">${window.ThariUI.formatINR(pr.finalPrice * qty)}</div>
                </div>
              `;
            }).join('')}
          </div>

          <div class="summary-row"><span>MRP Subtotal</span><span>${window.ThariUI.formatINR(mrpSubtotal)}</span></div>
          ${discountSavings > 0 ? `<div class="summary-row" style="color:var(--color-success);"><span>Discount Savings</span><span>−${window.ThariUI.formatINR(discountSavings)}</span></div>` : ''}
          <div class="summary-row"><span>Shipping</span><span>${shipping === 0 ? '<strong style="color:var(--color-success);">Free</strong>' : window.ThariUI.formatINR(shipping)}</span></div>
          <div class="summary-row" style="font-size:0.82rem;color:var(--color-ink-600);"><span>Incl. est. GST (${settings.gstPercent}%)</span><span>${window.ThariUI.formatINR(gstEstimate)}</span></div>
          <div class="summary-row summary-row--total"><span>Estimated Total</span><span>${window.ThariUI.formatINR(grandTotal)}</span></div>
        </aside>
      </div>
    `;

    window.ThariUI.hydrateImages(host);

    const form = document.getElementById('checkout-form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = Object.fromEntries(new FormData(form));
      const check = window.ThariValidation.validateCheckoutForm(raw);
      if (!check.valid) {
        window.ThariUI.showFormErrors(form, check.errors);
        window.ThariUI.showToast('Please correct the highlighted delivery fields.', 'error');
        return;
      }

      window.ThariUI.clearFormErrors(form);
      const refId = `TH-ORD-${Date.now().toString(36).toUpperCase().slice(-6)}`;
      const record = {
        refId,
        createdAt: new Date().toISOString(),
        mode,
        customer: check.values,
        items: lines.map(({ product, qty }) => ({
          id: product.id,
          name: product.name,
          qty,
          unitPrice: window.ThariUI.getPricing(product).finalPrice,
        })),
        totals: { mrpSubtotal, discountSavings, shipping, gstEstimate, grandTotal },
        paymentStatus: 'UNAVAILABLE_PHASE_1_DEMO',
      };
      window.ThariStorage.saveDemoOrder(record);
      if (mode === 'cart') {
        window.ThariStorage.clearCart();
        window.ThariUI.updateCartBadge();
      }

      host.innerHTML = `
        <section class="panel-card" style="max-width:740px;margin:0 auto;">
          <div class="notice-banner notice-banner--success">
            <span><strong>Order Summary Created (Demo Preview)</strong> · Reference: <code>${esc(refId)}</code></span>
          </div>
          <h2>Thank you, ${esc(check.values.fullName)}</h2>
          <p>Your local order summary has been prepared. <strong>No payment was processed</strong> and no order has been transmitted to a live backend or payment gateway.</p>
          <div style="background:var(--color-ivory-50);border:1px solid var(--color-border);border-radius:var(--radius-md);padding:1rem;margin:1rem 0;">
            <p style="margin:0 0 0.35rem;"><strong>Delivery To:</strong> ${esc(check.values.address)}, ${esc(check.values.city)}, ${esc(check.values.state)} – ${esc(check.values.pincode)}</p>
            <p style="margin:0 0 0.35rem;"><strong>Contact:</strong> ${esc(check.values.phone)} · ${esc(check.values.email)}</p>
            <p style="margin:0;"><strong>Estimated Total:</strong> ${window.ThariUI.formatINR(grandTotal)} (Payment unavailable in Phase 1)</p>
          </div>
          <ul style="padding-left:1.25rem;margin:0 0 1.5rem;">
            ${record.items.map((it) => `<li>${esc(it.name)} — Qty ${it.qty} (${window.ThariUI.formatINR(it.unitPrice * it.qty)})</li>`).join('')}
          </ul>
          <div style="display:flex;flex-wrap:wrap;gap:0.75rem;">
            <button type="button" class="btn btn-outline" id="print-summary-btn">Print Summary</button>
            <a href="shop.html" class="btn btn-primary">Continue Browsing</a>
          </div>
        </section>
      `;
      document.getElementById('print-summary-btn').addEventListener('click', () => window.print());
      window.ThariUI.showToast(`Order summary ${refId} generated (no payment taken).`, 'success');
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    await window.ThariStorage.init();
    window.ThariUI.renderCustomerShell('');
    renderCheckout();
  });
})();
