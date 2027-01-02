// Only the generic, static offline page belongs in the application cache.
const cacheName = 'vuyanh-offline-v3';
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
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const clip = /^\/offline-audio\/(\d)\.mp3$/.exec(url.pathname);
  if (clip && url.origin === self.location.origin) {
    event.respondWith(readClip(clip[1], request.headers.get('range')));
    return;
  }
  if (request.mode !== 'navigate') return;
  if (url.origin !== self.location.origin || /^\/(api|admin|_next)(\/|$)/.test(url.pathname)) return;
  event.respondWith((async () => {
    // A previously visited navigation may be in the HTTP cache, even though
    // account verification needs a live server. Prefer the public reader offline.
    if (self.navigator.onLine !== false) {
      try { return await fetch(request, {cache:'no-store'}); } catch {}
    }
    const cache = await caches.open(cacheName);
    return await cache.match(fallback) || Response.error();
  })());
});

// Some WebKit media players require a same-origin URL and byte range requests.
// Only serve the ten authored dialogue clips from explicit public downloads.
async function readClip(part,range) {
  const cache=await caches.open('jlpt-public-lessons-v1');
  const response=await cache.match('/offline-packs/listening/'+part);
  if(!response)return new Response(null,{status:404});
  const {audio}=await response.json();
  const bytes=Uint8Array.from(atob(audio.split(',')[1]),c=>c.charCodeAt(0));
  const size=bytes.length;
  const headers={'Accept-Ranges':'bytes','Content-Type':'audio/mpeg','Cache-Control':'no-store'};
  const bounds=range && /^bytes=(\d*)-(\d*)$/i.exec(range);
  if(!bounds)return new Response(bytes,{headers:{...headers,'Content-Length':String(size)}});
  const start=bounds[1]?Number(bounds[1]):Math.max(0,size-Number(bounds[2]));
  const end=bounds[1]&&bounds[2]?Math.min(size-1,Number(bounds[2])):size-1;
  if(start>end||start>=size)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
  return new Response(bytes.slice(start,end+1),{status:206,headers:{...headers,
    'Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+size}});
}
