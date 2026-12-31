/* Con internet manda siempre la versión nueva (para correr con un amigo hay que tener la misma); sin internet, la guardada. */
const CAJA = 'rally-9e2de6db';
const LISTA = ['./', 'portada.jpg', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CAJA).then((c) => c.addAll(LISTA)));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((l) => Promise.all(l.filter((k) => k.startsWith('rally-') && k !== CAJA).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const clave = r.mode === 'navigate' ? './' : r;
  e.respondWith(
    fetch(r)
      .then((x) => {
        if (x.ok) {
          const y = x.clone();
          e.waitUntil(caches.open(CAJA).then((c) => c.put(clave, y)));
        }
        return x;
      })
      .catch(() => caches.match(clave).then((x) => x || Response.error())),
  );
});
