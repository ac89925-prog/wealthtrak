/* WealthTrak web app (Safari "Add to Home Screen") platform layer. Loaded ONLY in the web build
   (tools/build-web-app.js), never in the iOS app. It gives the shared app code what the iPhone
   app gets from native plugins:
   - window.__wtWebFS: the Backups folder, kept in this browser's IndexedDB (same API subset as
     Capacitor Filesystem: readdir, writeFile, readFile, deleteFile, getUri).
   - window.__wtWebShare(name, bytes): hands a backup file to the iPhone share sheet
     (Save to Files, AirDrop, Mail), or downloads it where sharing files isn't supported.
   - the offline service worker. */
(function () {
  'use strict';
  window.__wtWeb = true;
  document.documentElement.classList.add('m-webapp');

  const DB_NAME = 'wt_web_files', STORE = 'files';
  let dbp = null;
  function db() {
    if (!dbp) dbp = new Promise((res, rej) => {
      const r = indexedDB.open(DB_NAME, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  async function tx(mode, fn) {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction(STORE, mode), s = t.objectStore(STORE);
      let out; const r = fn(s); if (r) r.onsuccess = () => { out = r.result; };
      t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  }
  const norm = p => String(p || '').replace(/^\/+/, '');
  window.__wtWebFS = {
    async readdir({ path }) {
      const pre = norm(path).replace(/\/?$/, '/');
      const keys = await tx('readonly', s => s.getAllKeys());
      return { files: (keys || []).filter(k => k.startsWith(pre) && !k.slice(pre.length).includes('/')).map(k => ({ name: k.slice(pre.length) })) };
    },
    async writeFile({ path, data }) { await tx('readwrite', s => s.put(String(data), norm(path))); return { uri: norm(path) }; },
    async readFile({ path }) {
      const v = await tx('readonly', s => s.get(norm(path)));
      if (v == null) throw new Error('File not found.');
      return { data: v };
    },
    async deleteFile({ path }) { await tx('readwrite', s => s.delete(norm(path))); },
    async getUri({ path }) { return { uri: norm(path) }; }
  };

  const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  window.__wtWebShare = async function (name, bytes) {
    const file = new File([bytes], name, { type: XLSX_MIME });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'WealthTrak backup' }); return true; }
      catch (e) { if (e && e.name === 'AbortError') return true; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    return true;
  };

  // Ask the browser to keep this app's data (home-screen web apps are normally kept anyway).
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (_) {}

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }
})();
