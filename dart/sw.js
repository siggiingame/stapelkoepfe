// Legt alle Dateien auf dem Gerät ab, damit Dartblick ohne Internet startet.
// Nach jeder Änderung an der App einmal `npm run stamp` ausführen, sonst bekommt niemand die neue Version.

/* stamp */
const VERSION = 'o7zp93rRXb';
const FILES = {
  './': 'sha256-zKS+cgVUPlo5ym9izWf3MAStZpiC5mCevZQ916ZKwoM=',
  'manifest.webmanifest': 'sha256-8lq2Q8jo4d7toa7lVNYLaedU3A+pXu7rNN9Nyc5s960=',
  'css/app.css': 'sha256-17BwB5oQu3w5hgj79LN3DRpWqLtt1JyQXn9BAWtriBI=',
  'css/tv.css': 'sha256-wpSKfgUdigj89qW69G9BjKhPxr14nHDGJsvgF6hn1o0=',
  'fonts/barlow-latin-500.woff2': 'sha256-K7UvtPwG9yu0IH0O85YVMK4n+5zdvaVYHXCxS6ROPU4=',
  'fonts/barlow-latin-700.woff2': 'sha256-mI8ziEQY9b9YsWQphmuKpT4TJ8LN+sQ6CaAMhuGjoTM=',
  'fonts/big-shoulders-display-latin-900.woff2': 'sha256-GHYjAcc1vBRwlmrivCrQTuuRbo9AkU0rsgMKcbJIvj8=',
  'icons/icon-180.png': 'sha256-ACPddEZyo0MsvS4Of46pl7yFbkV3eG8PFXPE6aNeOa4=',
  'icons/icon-192.png': 'sha256-+4uqfXksbT/1NLIdB6hwK0HztCPWiMig1a6eLG6hzzk=',
  'icons/icon-512.png': 'sha256-uVa+kh9sTx12W/uBJwM1B2cbbBEjnRvtqDdPJJUao5M=',
  'icons/icon-maskable.png': 'sha256-x3BqlhFtuZ6r5QSm77QfK/sxnVzqU+nGhguwg/rjcbM=',
  'js/app.js': 'sha256-qtMVXQwVwZT4zBf90HVIHyniCmhC+s4MPSum0+jRcxc=',
  'js/camera.js': 'sha256-CyWu1gogENxjRBURHX2WYlctF8rWr3LiZxvmWq95UM4=',
  'js/dartboard.js': 'sha256-Whg8P0CbRp0mttmHMG4gCR9k45fAVDfIZJ3MB7XJJII=',
  'js/dom.js': 'sha256-X0Seg15O0Mg1M5c7Kw1BvCfFGqGGHYc8iQk5IqSAZuU=',
  'js/games.js': 'sha256-uSHln81Fc34m+LXBFWX3Z4BYsNrFgFvURKaKd/Ox/1M=',
  'js/install.js': 'sha256-02zQih/72s9D/JBtTT8s2GAf897JzePnOz5jVRzEYlw=',
  'js/lib/qrcode.js': 'sha256-6pHXEYpTlSiRcNqEi3xnWLmWFjv7zPMSWRq2WkkRt8A=',
  'js/lib/secp256k1.js': 'sha256-PGNPEqzxCMaxG5UBCDu529Dur92YVcmhEG1I4366M3I=',
  'js/link.js': 'sha256-V04mYhQpTt8u9I98yjJ6DGW3wPnhf7EVnL16IpGOeto=',
  'js/playview.js': 'sha256-kLwTOgGektbxA40c9k4VsQRFmY9VjP4BE/RwUp0IlVQ=',
  'js/store.js': 'sha256-jH5ERU9vvokCHWDIbGc1s79lpH7SYQHrKdm2Fq/4+do=',
  'js/tv.js': 'sha256-cCmIpdGWMrHspykvqSz+bsxzKr+bhzfHfkn8X+TCf+I=',
  'js/vision/board.js': 'sha256-n1ugy0rc3edBMFKxG51SagETajNGsxkabjcJX/wsoqQ=',
  'js/vision/calibrate.js': 'sha256-tFA12EYZveF9DGHW28tXF8d8HJQtUazIgLtVp/FgN4o=',
  'js/vision/detect.js': 'sha256-SEDAJrFi/LK38lSxuUUZNM9xHuIUzE3miPTpB3h+LE8=',
  'js/vision/worker.js': 'sha256-diV7Ew4bDsavrOMVKkNJuviqiJFu0eplANFYQZcsZy0=',
  'js/voice.js': 'sha256-yEUfaredczODH8mfAn7O3If1K8rvqP6DKTH5JmoaKVg=',
};

const PREFIX = 'dartblick-', CACHE = PREFIX + VERSION;

self.addEventListener('install', event => event.waitUntil(download()));
self.addEventListener('activate', event => event.waitUntil(tidy()));
self.addEventListener('message', event => { if (event.data === 'activate') self.skipWaiting(); });
self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method === 'GET' && request.url.startsWith(self.registration.scope)) event.respondWith(answer(request));
});

/** Alles oder nichts: Passt eine Prüfsumme nicht, bleibt die alte Version in Betrieb. */
async function download() {
  const cache = await caches.open(CACHE);
  await cache.addAll(Object.entries(FILES).map(([url, integrity]) => new Request(url, { cache: 'no-cache', integrity })));
}

/** Räumt nur die eigenen alten Versionen weg. Unter derselben Adresse liegen noch andere Apps. */
async function tidy() {
  for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
}

async function answer(request) {
  const path = request.url.slice(self.registration.scope.length).replace(/[?#].*/, '');
  const cache = await caches.open(CACHE);
  const saved = await cache.match(path === '' || path === 'index.html' ? './' : request, { ignoreSearch: true, ignoreVary: true });
  return saved ?? fetch(request);
}
