// Only the generic, static offline page belongs in the application cache.
const cacheName = 'vuyanh-offline-v1';
const fallback = '/offline.html';
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.add(fallback)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('vuyanh-offline-') && name !== cacheName) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.mode !== 'navigate' || request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || /^\/(api|admin|_next)(\/|$)/.test(url.pathname)) return;
  event.respondWith(fetch(request).catch(async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(fallback) || Response.error();
  }));
});
