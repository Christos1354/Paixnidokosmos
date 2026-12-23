/* =========================================================
   voice-clips.js — οι δικές σου ηχογραφήσεις μέσα στο παιχνίδι
   Αποθηκεύονται τοπικά (IndexedDB, με εφεδρική localStorage)
   και παίζουν στη θέση της φωνής του υπολογιστή.
   ========================================================= */
(function () {
  'use strict';
  const PK = window.PK;
  if (!PK) return;

  const DB_NAME = 'paidokosmos-voice';
  const STORE = 'clips';
  const LS_KEY = 'paidokosmos.voiceclips.v1';

  const byId = new Map();      // id -> Blob
  const objectUrls = new Map(); // id -> blob URL
  let mode = '';               // 'indexeddb' | 'localstorage'
  let ready = null;
  const listeners = [];

  function emit() { listeners.forEach((fn) => { try { fn(); } catch (e) {} }); }

  function blobUrl(id) {
    if (!objectUrls.has(id)) {
      const blob = byId.get(id);
      if (!blob) return '';
      try { objectUrls.set(id, URL.createObjectURL(blob)); } catch (e) { return ''; }
    }
    return objectUrls.get(id);
  }

  function remember(id, blob) {
    const old = objectUrls.get(id);
    byId.set(id, blob);
    if (old) { try { URL.revokeObjectURL(old); } catch (e) {} objectUrls.delete(id); }
    blobUrl(id);
  }

  function forget(id) {
    byId.delete(id);
    const u = objectUrls.get(id);
    if (u) { try { URL.revokeObjectURL(u); } catch (e) {} objectUrls.delete(id); }
  }

  /* ---------- IndexedDB ---------- */
  let dbPromise = null;
  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) { reject(new Error('no-indexeddb')); return; }
      let settled = false;
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
      };
      req.onsuccess = () => { settled = true; resolve(req.result); };
      req.onerror = () => { settled = true; reject(req.error || new Error('idb-error')); };
      req.onblocked = () => { settled = true; reject(new Error('idb-blocked')); };
      setTimeout(() => { if (!settled) { settled = true; reject(new Error('idb-timeout')); } }, 2500);
    });
    return dbPromise;
  }
  function store(transactionMode) {
    return openDb().then((db) => db.transaction(STORE, transactionMode).objectStore(STORE));
  }

  /* ---------- localStorage (εφεδρικά) ---------- */
  function lsRead() {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function lsWrite(obj) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(obj)); return true; } catch (e) { return false; }
  }
  function toDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(r.error);
      r.readAsDataURL(blob);
    });
  }
  function fromDataUrl(dataUrl) {
    return fetch(dataUrl).then((r) => r.blob());
  }

  /* ---------- φόρτωση ---------- */
  ready = (async () => {
    try {
      const s = await store('readonly');
      const keys = await new Promise((resolve, reject) => {
        const r = s.getAllKeys();
        r.onsuccess = () => resolve(r.result || []);
        r.onerror = () => reject(r.error);
      });
      if (keys.length) {
        const values = await new Promise((resolve, reject) => {
          const r = s.getAll();
          r.onsuccess = () => resolve(r.result || []);
          r.onerror = () => reject(r.error);
        });
        keys.forEach((id, i) => { if (values[i]) remember(id, values[i]); });
      }
      mode = 'indexeddb';
    } catch (e) {
      mode = 'localstorage';
      const all = lsRead();
      await Promise.all(Object.keys(all).map(async (id) => {
        try {
          const blob = await fromDataUrl(all[id]);
          remember(id, blob);
        } catch (err) {}
      }));
    }
    emit();
    return true;
  })();

  /* ---------- δημόσιο API ---------- */
  PK.clips = {
    get mode() { return mode; },
    get ready() { return ready; },
    init() { return ready; },
    has(id) { return byId.has(id); },
    url(id) { return byId.get(id) ? blobUrl(id) : ''; },
    count() { return byId.size; },
    ids() { return Array.from(byId.keys()); },
    onChange(fn) { listeners.push(fn); },

    async save(id, blob) {
      if (!id || !blob) throw new Error('missing');
      remember(id, blob);
      if (mode === 'localstorage' || !mode) {
        const all = lsRead();
        all[id] = await toDataUrl(blob);
        if (!lsWrite(all)) { forget(id); throw new Error('quota'); }
      } else {
        try {
          const s = await store('readwrite');
          await new Promise((resolve, reject) => {
            const r = s.put(blob, id);
            r.onsuccess = () => resolve();
            r.onerror = () => reject(r.error || new Error('idb-put'));
          });
        } catch (e) {
          /* γύρνα σε localStorage αν γεμίσει/quota ή χαλάσει το IDB */
          const all = lsRead();
          all[id] = await toDataUrl(blob);
          if (!lsWrite(all)) { forget(id); throw new Error('quota'); }
          mode = 'localstorage';
        }
      }
      emit();
      return true;
    },

    async remove(id) {
      forget(id);
      if (mode === 'indexeddb') {
        try {
          const s = await store('readwrite');
          await new Promise((resolve) => {
            const r = s.delete(id);
            r.onsuccess = () => resolve();
            r.onerror = () => resolve();
          });
        } catch (e) {}
      }
      const all = lsRead();
      if (all[id]) { delete all[id]; lsWrite(all); }
      emit();
      return true;
    },

    async clear() {
      const ids = Array.from(byId.keys());
      for (const id of ids) await this.remove(id);
      return ids.length;
    }
  };
})();
