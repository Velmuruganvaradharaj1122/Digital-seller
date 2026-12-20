/**
 * Thari & Co. — IndexedDB Media Store (js/db.js)
 * Stores uploaded product, category, and banner photographs as Blobs
 * inside browser-local IndexedDB to avoid LocalStorage quota exhaustion.
 */
(function (global) {
  'use strict';

  const DB_NAME = 'thari_media_db';
  const DB_VERSION = 1;
  const STORE_NAME = 'images';

  let dbPromise = null;
  const objectUrlCache = new Map();

  function isSupported() {
    return typeof indexedDB !== 'undefined';
  }

  function openDb() {
    if (!isSupported()) {
      return Promise.reject(new Error('IndexedDB is not supported in this browser.'));
    }
    if (dbPromise) return dbPromise;

    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        reject(req.error || new Error('Failed to open IndexedDB media store.'));
      };
    });
    return dbPromise;
  }

  function generateImageId() {
    const rand = Math.random().toString(36).slice(2, 8);
    return `img_${Date.now().toString(36)}_${rand}`;
  }

  async function saveImage(file) {
    const validation = await global.ThariValidation.validateImageFile(file);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    const db = await openDb();
    const id = generateImageId();
    const record = {
      id,
      blob: file.slice(0, file.size, file.type),
      mimeType: file.type,
      fileName: String(file.name || 'upload.jpg').slice(0, 120),
      sizeBytes: file.size,
      createdAt: new Date().toISOString(),
    };

    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error || new Error('Failed to save image.'));
        tx.onabort = () => reject(tx.error || new Error('Storage quota may be exceeded.'));
      });
    } catch (err) {
      if (err && err.name === 'QuotaExceededError') {
        throw new Error('Browser storage limit reached. Delete unused images or upload a smaller photograph.');
      }
      throw err;
    }

    return `idb://${id}`;
  }

  async function getImageUrl(idbRef) {
    if (!idbRef || !idbRef.startsWith('idb://')) return null;
    const id = idbRef.slice(6);
    if (objectUrlCache.has(id)) return objectUrlCache.get(id);

    try {
      const db = await openDb();
      const record = await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
      if (!record || !record.blob) return null;
      const url = URL.createObjectURL(record.blob);
      objectUrlCache.set(id, url);
      return url;
    } catch {
      return null;
    }
  }

  async function deleteImage(idbRef) {
    if (!idbRef || !idbRef.startsWith('idb://')) return;
    const id = idbRef.slice(6);
    if (objectUrlCache.has(id)) {
      URL.revokeObjectURL(objectUrlCache.get(id));
      objectUrlCache.delete(id);
    }
    try {
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // Ignore cleanup errors gracefully
    }
  }

  async function getStats() {
    try {
      const db = await openDb();
      return await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => {
          const all = req.result || [];
          const totalBytes = all.reduce((sum, r) => sum + (r.sizeBytes || 0), 0);
          resolve({ count: all.length, totalBytes });
        };
        req.onerror = () => resolve({ count: 0, totalBytes: 0 });
      });
    } catch {
      return { count: 0, totalBytes: 0 };
    }
  }

  async function garbageCollect(referencedIdsSet) {
    try {
      const db = await openDb();
      const all = await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).getAllKeys();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
      for (const key of all) {
        if (!referencedIdsSet.has(`idb://${key}`)) {
          await deleteImage(`idb://${key}`);
        }
      }
    } catch {
      // Ignore GC failure silently
    }
  }

  global.ThariDB = {
    isSupported,
    saveImage,
    getImageUrl,
    deleteImage,
    getStats,
    garbageCollect,
  };
})(window);
