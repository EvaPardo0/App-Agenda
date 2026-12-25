// Red primero para los archivos propios (así los cambios salen al abrir); sin conexión, la copia guardada.
const VERSION = 'agenda-v3';
const ARCHIVOS = ['./', './index.html', './css/style.css', './js/core.js', './js/app.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ARCHIVOS.map((a) => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && /^(orden|agenda)-/.test(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  const guarda = (r) => { if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(VERSION).then((x) => x.put(e.request, c)); } return r; };
  if (u.origin === location.origin) e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(guarda).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('./index.html'))));
  else if (/(gstatic|googleapis)\.com$/.test(u.hostname)) e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then(guarda)));
});
