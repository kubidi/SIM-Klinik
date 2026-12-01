/* Service worker: cache-first untuk berkas statis, stale-while-revalidate untuk CDN.
   Permintaan ke Google Apps Script TIDAK PERNAH di-cache. */
<<<<<<< HEAD
const V = 'simklinik-v1';
const STATIC = ['./', './index.html', './css/style.css', './js/api.js', './js/ui.js', './js/struk.js', './js/pages1.js', './js/pages2.js', './js/pages3.js', './js/app.js', './manifest.json', './icons/icon-192.png', './icons/icon-512.png'];
=======
const V = 'simklinik-v2.2';
const STATIC = ['./', './index.html', './css/style.css', './js/api.js', './js/ui.js', './js/struk.js', './js/icd10.js', './js/pages1.js', './js/pages2.js', './js/pages3.js', './js/app.js', './manifest.json', './icons/icon-192.png', './icons/icon-512.png'];
>>>>>>> e530d8a (SIM Klinik v2.2.0)
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(STATIC)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || /script\.google(usercontent)?\.com$/.test(u.hostname)) return; // GAS: langsung ke jaringan
  if (u.pathname.endsWith('/js/config.js')) { e.respondWith(fetch(r).catch(() => caches.match(r))); return; } // selalu terbaru
  if (u.origin === location.origin) {
    e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => { const net = fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; }).catch(() => hit); return hit || net; }));
    return;
  }
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; })));
});
