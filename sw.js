/* Bitácora de la autocaravana · service worker
   Cambia CACHE en cada versión para que los dispositivos descarguen la nueva. */
const CACHE = 'bitacora-v36';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

/* Red primero para la app (siempre la última versión si hay cobertura); caché si no hay conexión o si la red
   tarda más de 3 segundos (la copia se actualiza igualmente por detrás).
   Las llamadas a Google (otro dominio) no se tocan. */
const ESPERA = 3000;
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const guardada = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : undefined));
  const red = fetch(e.request).then(async r => {
    if (r.ok) { const copy = r.clone(); await caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {}); }
    return r;
  });
  e.waitUntil(red.catch(() => {}));
  e.respondWith(new Promise(res => {
    const t = setTimeout(() => guardada().then(r => { if (r) res(r); }), ESPERA);
    red.then(async r => { clearTimeout(t); res(r.ok ? r : (await guardada()) || r); },
      async () => { clearTimeout(t); res((await guardada()) || Response.error()); });
  }));
});
