/**
 * Thari & Co. — Homepage Controller (js/main.js)
 */
(function () {
  'use strict';

  const esc = (v) => window.ThariValidation.escapeHtml(v);
  let heroTimer = null;
  let activeSlide = 0;

  function renderHero(heroBanners) {
    const host = document.getElementById('hero-root');
    if (!host) return;
    if (!heroBanners.length) {
      host.innerHTML = `
        <section class="hero">
          <div class="hero-scrim"></div>
          <div class="container hero-content">
            <span class="section-eyebrow">Thari &amp; Co.</span>
            <h1>Timeless Indian Handloom Sarees</h1>
            <p>Discover heirloom Kanchipuram silks, breathable cottons, linens, and bridal weaves crafted for enduring grace.</p>
            <div class="hero-actions">
              <a href="shop.html" class="btn btn-gold">Shop Collection</a>
            </div>
          </div>
        </section>
      `;
      return;
    }

    const slide = heroBanners[activeSlide % heroBanners.length];
    const safeHref = window.ThariValidation.isSafeHref(slide.ctaHref) ? slide.ctaHref : 'shop.html';

    host.innerHTML = `
      <section class="hero" aria-label="Featured showcase">
        ${window.ThariUI.buildImageHtml(slide.image, slide.title, { loading: 'eager', cls: 'hero-media' })}
        <div class="hero-scrim"></div>
        <div class="container hero-content">
          <span class="section-eyebrow">Heritage Collection</span>
          <h1>${esc(slide.title)}</h1>
          <p>${esc(slide.subtitle)}</p>
          <div class="hero-actions">
            <a href="${esc(safeHref)}" class="btn btn-gold">${esc(slide.ctaLabel || 'Explore Collection')}</a>
            <a href="about.html" class="btn btn-outline" style="color:#fff;border-color:rgba(255,255,255,0.6);">Our Weaving Story</a>
          </div>
        </div>
        ${heroBanners.length > 1 ? `
          <div class="hero-dots" role="tablist" aria-label="Hero banners">
            ${heroBanners.map((b, i) => `
              <button type="button" class="hero-dot ${i === activeSlide ? 'is-active' : ''}" data-slide-idx="${i}" aria-label="Show banner ${i + 1}: ${esc(b.title)}" aria-selected="${i === activeSlide}"></button>
            `).join('')}
          </div>
        ` : ''}
      </section>
    `;

    host.querySelectorAll('[data-slide-idx]').forEach((dot) => {
      dot.addEventListener('click', () => {
        activeSlide = Number(dot.dataset.slideIdx) || 0;
        renderHero(heroBanners);
        window.ThariUI.hydrateImages(host);
        restartHeroAuto(heroBanners);
      });
    });
  }

  function restartHeroAuto(heroBanners) {
    if (heroTimer) window.clearInterval(heroTimer);
    if (heroBanners.length <= 1) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    heroTimer = window.setInterval(() => {
      activeSlide = (activeSlide + 1) % heroBanners.length;
      const host = document.getElementById('hero-root');
      if (!host) return;
      renderHero(heroBanners);
      window.ThariUI.hydrateImages(host);
    }, 6500);
  }

  function renderHome() {
    window.ThariUI.renderCustomerShell('home');

    const categories = window.ThariStorage.getCategories().filter((c) => c.active !== false);
    const products = window.ThariStorage.getProducts().filter((p) => p.active !== false);
    const banners = window.ThariStorage.getBanners().filter((b) => b.active !== false);
    const catMap = window.ThariUI.renderCategoryMap();

    const heroBanners = banners.filter((b) => b.placement === 'hero');
    renderHero(heroBanners);
    restartHeroAuto(heroBanners);

    // Categories
    const catHost = document.getElementById('home-categories');
    if (catHost) {
      catHost.innerHTML = categories.map((c) => {
        const count = products.filter((p) => p.categoryId === c.id).length;
        return `
          <a href="shop.html?category=${encodeURIComponent(c.id)}" class="category-card">
            <div class="category-card__media">
              ${window.ThariUI.buildImageHtml(c.image, c.name)}
            </div>
            <div class="category-card__body">
              <div class="category-card__title">${esc(c.name)}</div>
              <div class="category-card__count">${count} Saree${count === 1 ? '' : 's'}</div>
            </div>
          </a>
        `;
      }).join('') || '<p>No categories available.</p>';
    }

    // Featured Collections (6 on wide desktop to align seamlessly with V3 compact grid)
    const featured = products.filter((p) => p.featured).slice(0, 6);
    const featuredHost = document.getElementById('home-featured');
    if (featuredHost) {
      featuredHost.innerHTML = (featured.length ? featured : products.slice(0, 6))
        .map((p) => window.ThariUI.renderProductCard(p, catMap)).join('');
    }

    // New Arrivals
    const arrivals = products.filter((p) => p.newArrival).slice(0, 6);
    const arrivalsHost = document.getElementById('home-arrivals');
    if (arrivalsHost) {
      arrivalsHost.innerHTML = (arrivals.length ? arrivals : products.slice(0, 6))
        .map((p) => window.ThariUI.renderProductCard(p, catMap)).join('');
    }

    // Promo Banner
    const promo = banners.find((b) => b.placement === 'promo');
    const promoHost = document.getElementById('home-promo');
    if (promoHost) {
      if (promo) {
        const safeHref = window.ThariValidation.isSafeHref(promo.ctaHref) ? promo.ctaHref : 'shop.html';
        promoHost.innerHTML = `
          <section class="promo-banner">
            <div class="promo-banner__body">
              <span class="section-eyebrow" style="color:var(--color-gold-400);">Curated Spotlight</span>
              <h2>${esc(promo.title)}</h2>
              <p>${esc(promo.subtitle)}</p>
              <a href="${esc(safeHref)}" class="btn btn-gold">${esc(promo.ctaLabel || 'Discover More')}</a>
            </div>
            <div class="promo-banner__media">
              ${window.ThariUI.buildImageHtml(promo.image, promo.title)}
            </div>
          </section>
        `;
      } else {
        promoHost.innerHTML = '';
      }
    }

    // Best Sellers
    const best = products.filter((p) => p.bestSeller).slice(0, 6);
    const bestHost = document.getElementById('home-bestsellers');
    if (bestHost) {
      bestHost.innerHTML = (best.length ? best : products.slice(0, 6))
        .map((p) => window.ThariUI.renderProductCard(p, catMap)).join('');
    }

    window.ThariUI.hydrateImages(document);
  }

  document.addEventListener('DOMContentLoaded', async () => {
    await window.ThariStorage.init();
    renderHome();
    window.ThariStorage.onSync((evt) => {
      if (evt.type === 'CART_UPDATED') {
        window.ThariUI.updateCartBadge();
      } else if (evt.type === 'WISHLIST_UPDATED') {
        window.ThariUI.updateWishlistBadge();
      } else {
        renderHome();
      }
    });
  });
})();
