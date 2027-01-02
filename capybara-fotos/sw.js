// Zuerst aus dem Netz, damit Änderungen sofort ankommen. Ohne oder bei
// langsamem Internet aus dem Zwischenspeicher. Fotos gehen hier nie durch.
const CACHE = 'foto-wischen-1';
const FILES = ['./', 'manifest.webmanifest', 'fonts/figtree.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('foto-wischen-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  const key = request.mode === 'navigate' ? './' : request;
  const net = fetch(request).then(async r => {
    if (r.ok) await (await caches.open(CACHE)).put(key, r.clone());
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const hit = await (await caches.open(CACHE)).match(key);
    if (!hit) return net;
    const late = new Promise(r => setTimeout(r, 3000, hit));
    return Promise.race([net.then(r => r.ok ? r : hit, () => hit), late]);
  })());
});
