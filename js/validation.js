/**
 * Thari & Co. — Validation & Security Helpers (js/validation.js)
 * Pure ES6+ helpers with zero external dependencies.
 */
(function (global) {
  'use strict';

  const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp'];
  const ALLOWED_IMAGE_EXT = ['.jpg', '.jpeg', '.png', '.webp'];
  const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"'`]/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
      '`': '&#96;',
    }[ch]));
  }

  function sanitizeText(value, maxLen = 500) {
    return String(value ?? '').trim().slice(0, maxLen);
  }

  function isSafeHref(url) {
    const raw = String(url ?? '').trim();
    if (!raw) return false;
    if (/^(javascript|vbscript|data):/i.test(raw)) return false;
    if (/^https?:\/\//i.test(raw)) return true;
    // Allow safe relative paths and hash anchors within the site
    if (/^(\.\.?\/)?[a-zA-Z0-9][a-zA-Z0-9/_\-.?=&%#]*$/.test(raw)) return true;
    if (raw.startsWith('#')) return true;
    return false;
  }

  function isSafeImageSrc(src) {
    const raw = String(src ?? '').trim();
    if (!raw) return false;
    if (/^(javascript|vbscript|data):/i.test(raw)) return false;
    if (/^idb:\/\/[a-zA-Z0-9_-]{4,80}$/.test(raw)) return true;
    if (/^https?:\/\//i.test(raw)) {
      try {
        const parsed = new URL(raw);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        return false;
      }
    }
    // Safe relative asset paths (e.g. assets/images/products/foo.jpg)
    if (/^(\.\.?\/)?assets\/[a-zA-Z0-9/_\-.%]+$/.test(raw) && !raw.includes('..//')) {
      return true;
    }
    return false;
  }

  function isExternalImageUrl(url) {
    const raw = String(url ?? '').trim();
    if (!raw) return false;
    if (/^(javascript|vbscript|data|ftp|file):/i.test(raw)) return false;
    try {
      const parsed = new URL(raw);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }

  function hasValidImageMagicBytes(bytes) {
    if (!bytes || bytes.length < 12) return false;
    // JPEG: FF D8 FF
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return true;
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
      bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
    ) return true;
    // WebP: RIFF....WEBP
    if (
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
    ) return true;
    return false;
  }

  async function validateImageFile(file) {
    if (!file) {
      return { valid: false, error: 'No file selected.' };
    }
    const name = String(file.name || '').toLowerCase();
    const extOk = ALLOWED_IMAGE_EXT.some((ext) => name.endsWith(ext));
    const mimeOk = ALLOWED_IMAGE_MIME.includes(file.type);
    if (!mimeOk || !extOk) {
      return {
        valid: false,
        error: 'Unsupported file format. Please upload a JPG, PNG, or WebP photograph.',
      };
    }
    if (file.size === 0) {
      return { valid: false, error: 'The selected image file is empty.' };
    }
    if (file.size > MAX_IMAGE_BYTES) {
      const mb = (file.size / (1024 * 1024)).toFixed(2);
      return {
        valid: false,
        error: `Image is too large (${mb} MB). Maximum allowed size is 2.00 MB.`,
      };
    }
    try {
      const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
      if (!hasValidImageMagicBytes(header)) {
        return {
          valid: false,
          error: 'File contents do not match a valid JPG, PNG, or WebP image.',
        };
      }
    } catch {
      return { valid: false, error: 'Could not read the selected image file.' };
    }
    return { valid: true, error: null };
  }

  function parseFiniteNumber(raw) {
    if (raw === '' || raw === null || raw === undefined) return NaN;
    const n = Number(raw);
    return Number.isFinite(n) ? n : NaN;
  }

  function validatePriceFilter(minRaw, maxRaw) {
    const errors = {};
    const hasMin = String(minRaw ?? '').trim() !== '';
    const hasMax = String(maxRaw ?? '').trim() !== '';
    const min = hasMin ? parseFiniteNumber(minRaw) : null;
    const max = hasMax ? parseFiniteNumber(maxRaw) : null;

    if (hasMin && (Number.isNaN(min) || min < 0)) {
      errors.min = 'Minimum price must be 0 or greater.';
    }
    if (hasMax && (Number.isNaN(max) || max < 0)) {
      errors.max = 'Maximum price must be 0 or greater.';
    }
    if (!errors.min && !errors.max && min !== null && max !== null && min > max) {
      errors.range = 'Minimum price cannot exceed maximum price.';
    }
    return {
      valid: Object.keys(errors).length === 0,
      errors,
      min: errors.min ? null : min,
      max: errors.max ? null : max,
    };
  }

  function slugify(text) {
    return String(text ?? '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80);
  }

  function validateProduct(data, options = {}) {
    const { existingProducts = [], categories = [], editingId = null } = options;
    const errors = {};

    const id = sanitizeText(data.id, 60);
    const sku = sanitizeText(data.sku, 40).toUpperCase();
    const name = sanitizeText(data.name, 140);
    const categoryId = sanitizeText(data.categoryId, 60);
    const fabric = sanitizeText(data.fabric, 60);
    const color = sanitizeText(data.color, 50);
    const colorHex = /^#[0-9a-fA-F]{6}$/.test(String(data.colorHex || '').trim())
      ? String(data.colorHex).trim().toUpperCase()
      : '#641E32';
    const description = sanitizeText(data.description, 2000);
    const careInstructions = sanitizeText(data.careInstructions, 500);
    const dimensions = sanitizeText(data.dimensions, 120);
    const origin = sanitizeText(data.origin, 100);
    const collection = sanitizeText(data.collection, 80);

    // Optional real color variants (strictly validated; never fabricated)
    const cleanVariants = [];
    if (Array.isArray(data.variants)) {
      for (const v of data.variants.slice(0, 12)) {
        if (!v || typeof v !== 'object') continue;
        const vName = sanitizeText(v.name, 40);
        if (!vName) continue;
        const vHex = /^#[0-9a-fA-F]{6}$/.test(String(v.hex || '').trim())
          ? String(v.hex).trim().toUpperCase()
          : colorHex;
        const vImg = sanitizeText(v.image, 500);
        if (vImg && !isSafeImageSrc(vImg)) {
          errors.variants = `Invalid image source on variant "${vName}".`;
          break;
        }
        cleanVariants.push({ name: vName, hex: vHex, image: vImg || '' });
      }
    }

    if (!name || name.length < 3) {
      errors.name = 'Product name is required (at least 3 characters).';
    }
    if (!categoryId) {
      errors.categoryId = 'Please select a category.';
    } else if (categories.length > 0 && !categories.some((c) => c.id === categoryId)) {
      errors.categoryId = 'Selected category does not exist.';
    }
    if (!fabric) {
      errors.fabric = 'Fabric type is required.';
    }
    if (!color) {
      errors.color = 'Color is required.';
    }
    if (!description || description.length < 10) {
      errors.description = 'Description is required (at least 10 characters).';
    }

    const price = parseFiniteNumber(data.price);
    if (Number.isNaN(price) || price <= 0 || !Number.isInteger(price)) {
      errors.price = 'Price must be a whole number greater than ₹0.';
    } else if (price > 5000000) {
      errors.price = 'Price cannot exceed ₹50,00,000.';
    }

    const discountRaw = String(data.discountPercent ?? '').trim() === '' ? 0 : parseFiniteNumber(data.discountPercent);
    if (Number.isNaN(discountRaw) || discountRaw < 0 || discountRaw > 90) {
      errors.discountPercent = 'Discount must be between 0% and 90%.';
    }

    const stock = parseFiniteNumber(data.stock);
    if (Number.isNaN(stock) || stock < 0 || !Number.isInteger(stock)) {
      errors.stock = 'Stock must be a whole number (0 or more).';
    } else if (stock > 100000) {
      errors.stock = 'Stock cannot exceed 100,000 units.';
    }

    if (id) {
      if (!/^[a-zA-Z0-9_-]{2,60}$/.test(id)) {
        errors.id = 'Product ID may only contain letters, numbers, hyphens, and underscores.';
      } else if (existingProducts.some((p) => p.id === id && p.id !== editingId)) {
        errors.id = `Duplicate product ID "${id}" already exists.`;
      }
    }

    if (sku) {
      if (existingProducts.some((p) => p.sku && p.sku.toUpperCase() === sku && p.id !== editingId)) {
        errors.sku = `Duplicate SKU "${sku}" already exists.`;
      }
    }

    const rawImages = Array.isArray(data.images) ? data.images : [];
    const validImages = [];
    for (const img of rawImages) {
      const cleaned = String(img ?? '').trim();
      if (!cleaned) continue;
      if (!isSafeImageSrc(cleaned)) {
        errors.images = `Invalid or unsafe image source: ${cleaned.slice(0, 60)}`;
        break;
      }
      if (!validImages.includes(cleaned)) validImages.push(cleaned);
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors,
      product: {
        id: id || editingId || '',
        sku,
        name,
        slug: slugify(name),
        categoryId,
        fabric,
        color,
        colorHex,
        price: Number.isNaN(price) ? 0 : price,
        discountPercent: Number.isNaN(discountRaw) ? 0 : Math.round(discountRaw),
        stock: Number.isNaN(stock) ? 0 : stock,
        description,
        careInstructions: careInstructions || 'Dry clean only. Store folded in soft muslin cloth away from direct sunlight.',
        dimensions: dimensions || '6.2 m (incl. 0.8 m unstitched blouse piece)',
        origin: origin || 'Handwoven in India',
        collection,
        variants: cleanVariants,
        images: validImages,
        featured: Boolean(data.featured),
        newArrival: Boolean(data.newArrival),
        bestSeller: Boolean(data.bestSeller),
        active: data.active !== false,
      },
    };
  }

  function validateCategory(data, options = {}) {
    const { existingCategories = [], editingId = null } = options;
    const errors = {};
    const name = sanitizeText(data.name, 80);
    const id = sanitizeText(data.id, 60) || slugify(name);
    const description = sanitizeText(data.description, 400);
    const image = sanitizeText(data.image, 500);
    const sortOrder = String(data.sortOrder ?? '').trim() === '' ? 10 : parseFiniteNumber(data.sortOrder);

    if (!name || name.length < 2) {
      errors.name = 'Category name must be at least 2 characters.';
    }
    if (!id || !/^[a-zA-Z0-9_-]{2,60}$/.test(id)) {
      errors.id = 'Category ID must contain only letters, numbers, hyphens, or underscores.';
    } else if (existingCategories.some((c) => c.id === id && c.id !== editingId)) {
      errors.id = `A category with ID "${id}" already exists.`;
    }
    if (existingCategories.some((c) => c.name.toLowerCase() === name.toLowerCase() && c.id !== editingId)) {
      errors.name = `Category "${name}" already exists.`;
    }
    if (image && !isSafeImageSrc(image)) {
      errors.image = 'Please provide a valid image URL (https://), uploaded photo, or local asset path.';
    }
    if (Number.isNaN(sortOrder) || !Number.isInteger(sortOrder) || sortOrder < 0) {
      errors.sortOrder = 'Sort order must be a non-negative whole number.';
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors,
      category: {
        id: editingId || id,
        name,
        slug: slugify(name),
        description,
        image,
        sortOrder: Number.isNaN(sortOrder) ? 10 : sortOrder,
        active: data.active !== false,
      },
    };
  }

  function validateBanner(data) {
    const errors = {};
    const title = sanitizeText(data.title, 120);
    const subtitle = sanitizeText(data.subtitle, 280);
    const ctaLabel = sanitizeText(data.ctaLabel, 40);
    const ctaHref = sanitizeText(data.ctaHref, 240);
    const image = sanitizeText(data.image, 500);
    const placement = data.placement === 'promo' ? 'promo' : 'hero';
    const sortOrder = String(data.sortOrder ?? '').trim() === '' ? 1 : parseFiniteNumber(data.sortOrder);

    if (!title || title.length < 3) {
      errors.title = 'Banner title must be at least 3 characters.';
    }
    if (ctaHref && !isSafeHref(ctaHref)) {
      errors.ctaHref = 'CTA link must be a valid relative page path or http(s) URL.';
    }
    if (!image) {
      errors.image = 'Please provide or upload a banner photograph.';
    } else if (!isSafeImageSrc(image)) {
      errors.image = 'Banner image source is invalid or unsafe.';
    }
    if (Number.isNaN(sortOrder) || !Number.isInteger(sortOrder) || sortOrder < 0) {
      errors.sortOrder = 'Sort order must be a non-negative whole number.';
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors,
      banner: {
        id: sanitizeText(data.id, 60),
        title,
        subtitle,
        ctaLabel: ctaLabel || 'Explore Collection',
        ctaHref: ctaHref || 'shop.html',
        image,
        placement,
        sortOrder: Number.isNaN(sortOrder) ? 1 : sortOrder,
        active: data.active !== false,
      },
    };
  }

  function validateSettings(data) {
    const errors = {};
    const storeName = sanitizeText(data.storeName, 80);
    const tagline = sanitizeText(data.tagline, 140);
    const email = sanitizeText(data.email, 120);
    const phone = sanitizeText(data.phone, 40);
    const address = sanitizeText(data.address, 300);
    const hours = sanitizeText(data.hours, 120);
    const announcementText = sanitizeText(data.announcementText, 180);
    const freeShippingThreshold = parseFiniteNumber(data.freeShippingThreshold);
    const flatShippingFee = parseFiniteNumber(data.flatShippingFee);
    const gstPercent = parseFiniteNumber(data.gstPercent);

    if (!storeName || storeName.length < 2) {
      errors.storeName = 'Store name is required.';
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Please enter a valid email address.';
    }
    if (Number.isNaN(freeShippingThreshold) || freeShippingThreshold < 0) {
      errors.freeShippingThreshold = 'Free shipping threshold must be 0 or greater.';
    }
    if (Number.isNaN(flatShippingFee) || flatShippingFee < 0) {
      errors.flatShippingFee = 'Shipping fee must be 0 or greater.';
    }
    if (Number.isNaN(gstPercent) || gstPercent < 0 || gstPercent > 28) {
      errors.gstPercent = 'Estimated GST must be between 0% and 28%.';
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors,
      settings: {
        storeName,
        tagline,
        email,
        phone,
        address,
        hours,
        currency: 'INR',
        freeShippingThreshold: Number.isNaN(freeShippingThreshold) ? 4999 : Math.round(freeShippingThreshold),
        flatShippingFee: Number.isNaN(flatShippingFee) ? 199 : Math.round(flatShippingFee),
        gstPercent: Number.isNaN(gstPercent) ? 5 : Number(gstPercent),
        announcementText,
      },
    };
  }

  function validateCheckoutForm(data) {
    const errors = {};
    const fullName = sanitizeText(data.fullName, 100);
    const email = sanitizeText(data.email, 120);
    const phone = sanitizeText(data.phone, 20);
    const address = sanitizeText(data.address, 300);
    const city = sanitizeText(data.city, 80);
    const state = sanitizeText(data.state, 80);
    const pincode = sanitizeText(data.pincode, 10);

    if (!fullName || fullName.length < 2) errors.fullName = 'Please enter your full name.';
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Please enter a valid email address.';
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\s+/g, ''))) errors.phone = 'Enter a valid 10-digit Indian mobile number.';
    if (!address || address.length < 8) errors.address = 'Please enter a complete street address.';
    if (!city || city.length < 2) errors.city = 'City is required.';
    if (!state || state.length < 2) errors.state = 'State is required.';
    if (!/^\d{6}$/.test(pincode)) errors.pincode = 'Enter a valid 6-digit pincode.';

    return {
      valid: Object.keys(errors).length === 0,
      errors,
      values: { fullName, email, phone, address, city, state, pincode, notes: sanitizeText(data.notes, 400) },
    };
  }

  function validateContactForm(data) {
    const errors = {};
    const name = sanitizeText(data.name, 100);
    const email = sanitizeText(data.email, 120);
    const subject = sanitizeText(data.subject, 120);
    const message = sanitizeText(data.message, 1500);
    if (!name || name.length < 2) errors.name = 'Name is required.';
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Valid email is required.';
    if (!subject || subject.length < 3) errors.subject = 'Subject is required.';
    if (!message || message.length < 10) errors.message = 'Please enter at least 10 characters.';
    return { valid: Object.keys(errors).length === 0, errors, values: { name, email, subject, message } };
  }

  function validateImportBundle(raw) {
    const errors = [];
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return { valid: false, errors: ['JSON root must be an object containing catalogue arrays.'] };
    }
    if (!Array.isArray(raw.categories) || raw.categories.length === 0) {
      errors.push('Missing or empty "categories" array.');
    }
    if (!Array.isArray(raw.products)) {
      errors.push('Missing or invalid "products" array.');
    }
    if (errors.length > 0) return { valid: false, errors };

    const catIds = new Set();
    const cleanedCats = [];
    raw.categories.forEach((c, idx) => {
      if (!c || typeof c !== 'object') {
        errors.push(`Category #${idx + 1} is not an object.`);
        return;
      }
      const res = validateCategory(c, { existingCategories: cleanedCats });
      if (!res.valid) {
        errors.push(`Category #${idx + 1} (${c.name || 'unnamed'}): ${Object.values(res.errors).join(' ')}`);
      } else {
        catIds.add(res.category.id);
        cleanedCats.push(res.category);
      }
    });

    const cleanedProducts = [];
    const prodIds = new Set();
    raw.products.forEach((p, idx) => {
      if (!p || typeof p !== 'object') {
        errors.push(`Product #${idx + 1} is not an object.`);
        return;
      }
      const res = validateProduct(p, { existingProducts: cleanedProducts, categories: cleanedCats });
      if (!res.valid) {
        errors.push(`Product #${idx + 1} (${p.name || 'unnamed'}): ${Object.values(res.errors).join(' ')}`);
      } else if (!res.product.id) {
        errors.push(`Product #${idx + 1} (${p.name || 'unnamed'}): missing product ID.`);
      } else if (prodIds.has(res.product.id)) {
        errors.push(`Duplicate product ID "${res.product.id}" in import file.`);
      } else {
        prodIds.add(res.product.id);
        cleanedProducts.push({
          ...res.product,
          createdAt: p.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
    });

    const cleanedBanners = [];
    if (Array.isArray(raw.banners)) {
      raw.banners.forEach((b, idx) => {
        if (!b || typeof b !== 'object') return;
        const res = validateBanner(b);
        if (!res.valid) {
          errors.push(`Banner #${idx + 1}: ${Object.values(res.errors).join(' ')}`);
        } else {
          cleanedBanners.push({
            ...res.banner,
            id: res.banner.id || `ban-imp-${idx + 1}`,
          });
        }
      });
    }

    let cleanedSettings = null;
    if (raw.settings && typeof raw.settings === 'object') {
      const sRes = validateSettings(raw.settings);
      if (!sRes.valid) {
        errors.push(`Settings: ${Object.values(sRes.errors).join(' ')}`);
      } else {
        cleanedSettings = sRes.settings;
      }
    }

    if (errors.length > 0) {
      return { valid: false, errors: errors.slice(0, 15) };
    }

    return {
      valid: true,
      errors: [],
      bundle: {
        categories: cleanedCats,
        products: cleanedProducts,
        banners: cleanedBanners.length > 0 ? cleanedBanners : null,
        settings: cleanedSettings,
      },
    };
  }

  function isProductSchemaValid(p) {
    return (
      p && typeof p === 'object' &&
      typeof p.id === 'string' && p.id.trim().length > 0 &&
      typeof p.name === 'string' && p.name.trim().length > 0 &&
      typeof p.price === 'number' && Number.isFinite(p.price) && p.price > 0 &&
      typeof p.stock === 'number' && Number.isFinite(p.stock) && p.stock >= 0
    );
  }

  global.ThariValidation = {
    ALLOWED_IMAGE_MIME,
    MAX_IMAGE_BYTES,
    escapeHtml,
    sanitizeText,
    isSafeHref,
    isSafeImageSrc,
    isExternalImageUrl,
    validateImageFile,
    validatePriceFilter,
    validateProduct,
    validateCategory,
    validateBanner,
    validateSettings,
    validateCheckoutForm,
    validateContactForm,
    validateImportBundle,
    isProductSchemaValid,
    slugify,
  };
})(window);
