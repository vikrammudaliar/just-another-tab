// Rendered layers are kept as images in IndexedDB, so a new tab shows the painting at once instead of re-running the filters.

const DB = 'just-another-tab', STORE = 'layers', KEEP = 48;
let dbp = null;

function open() {
  if (!globalThis.indexedDB) return Promise.resolve(null);
  dbp ??= new Promise(resolve => {
    let req; try { req = indexedDB.open(DB, 1); } catch { resolve(null); return; }   // storage refused: paint afresh each time
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
  return dbp;
}

const tx = (db, mode, fn) => new Promise(resolve => {
  try {
    const t = db.transaction(STORE, mode), s = t.objectStore(STORE), out = fn(s);
    t.oncomplete = () => resolve(out?.result ?? null);
    t.onerror = t.onabort = () => resolve(null);
  } catch { resolve(null); }
});

export async function getLayer(key) {
  const db = await open(); if (!db) return null;
  const rec = await tx(db, 'readonly', s => s.get(key));
  return rec?.blob ?? null;
}

export async function putLayer(key, blob) {
  const db = await open(); if (!db || !blob) return;
  await tx(db, 'readwrite', s => s.put({ blob, t: Date.now() }, key));
  evict(db);
}

async function evict(db) {
  const all = await new Promise(resolve => {
    const out = [];
    try {
      const req = db.transaction(STORE).objectStore(STORE).openCursor();
      req.onsuccess = () => { const c = req.result; if (c) { out.push([c.key, c.value.t]); c.continue(); } else resolve(out); };
      req.onerror = () => resolve(out);
    } catch { resolve(out); }
  });
  if (all.length <= KEEP) return;
  all.sort((a, b) => a[1] - b[1]);
  await tx(db, 'readwrite', s => { all.slice(0, all.length - KEEP).forEach(([k]) => s.delete(k)); });
}

export async function clearLayers() {
  const db = await open(); if (db) await tx(db, 'readwrite', s => s.clear());
}
