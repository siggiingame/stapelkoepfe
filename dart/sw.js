// Legt alle Dateien auf dem Gerät ab, damit Dartblick ohne Internet startet.
// Nach jeder Änderung an der App einmal `npm run stamp` ausführen, sonst bekommt niemand die neue Version.

/* stamp */
const VERSION = '4p6MGnarA6';
const FILES = {
  './': 'sha256-zKS+cgVUPlo5ym9izWf3MAStZpiC5mCevZQ916ZKwoM=',
  'manifest.webmanifest': 'sha256-8lq2Q8jo4d7toa7lVNYLaedU3A+pXu7rNN9Nyc5s960=',
  'audio/ansage.mp3': 'sha256-zsPH7jxkILHodIe7smco6z+u78ohYMFdkvRZvyXDvqw=',
  'css/app.css': 'sha256-0HMHVzXuD/IcMdn5ps7GsDaKfpwCLRLkVuR0efIuFUg=',
  'css/tv.css': 'sha256-a7on1C+AgbVWlnKpEk055palvySYFSnCHidaODVTEw4=',
  'fonts/barlow-latin-500.woff2': 'sha256-K7UvtPwG9yu0IH0O85YVMK4n+5zdvaVYHXCxS6ROPU4=',
  'fonts/barlow-latin-700.woff2': 'sha256-mI8ziEQY9b9YsWQphmuKpT4TJ8LN+sQ6CaAMhuGjoTM=',
  'fonts/big-shoulders-display-latin-900.woff2': 'sha256-GHYjAcc1vBRwlmrivCrQTuuRbo9AkU0rsgMKcbJIvj8=',
  'icons/icon-180.png': 'sha256-ACPddEZyo0MsvS4Of46pl7yFbkV3eG8PFXPE6aNeOa4=',
  'icons/icon-192.png': 'sha256-+4uqfXksbT/1NLIdB6hwK0HztCPWiMig1a6eLG6hzzk=',
  'icons/icon-512.png': 'sha256-uVa+kh9sTx12W/uBJwM1B2cbbBEjnRvtqDdPJJUao5M=',
  'icons/icon-maskable.png': 'sha256-x3BqlhFtuZ6r5QSm77QfK/sxnVzqU+nGhguwg/rjcbM=',
  'js/app.js': 'sha256-nxtceW66iJ3TTrvgIpFnVxALZXXnmc5zmj55K5xLdFc=',
  'js/camera.js': 'sha256-CyWu1gogENxjRBURHX2WYlctF8rWr3LiZxvmWq95UM4=',
  'js/clips.js': 'sha256-IXo3RfAaNosGiQs7DcgyhVhauVQtH9f5+MMPY6KLMPU=',
  'js/dartboard.js': 'sha256-Whg8P0CbRp0mttmHMG4gCR9k45fAVDfIZJ3MB7XJJII=',
  'js/dom.js': 'sha256-TBXDrP0OUQ/oOxz5TSNASQKMqVVYaYhv0i1f+ILa7Bs=',
  'js/games.js': 'sha256-K9epRtpJmHlwIo8IHYh1UiSxiAnror3AnCY/zy37vG4=',
  'js/install.js': 'sha256-02zQih/72s9D/JBtTT8s2GAf897JzePnOz5jVRzEYlw=',
  'js/lib/qrcode.js': 'sha256-6pHXEYpTlSiRcNqEi3xnWLmWFjv7zPMSWRq2WkkRt8A=',
  'js/lib/secp256k1.js': 'sha256-PGNPEqzxCMaxG5UBCDu529Dur92YVcmhEG1I4366M3I=',
  'js/link.js': 'sha256-V04mYhQpTt8u9I98yjJ6DGW3wPnhf7EVnL16IpGOeto=',
  'js/playview.js': 'sha256-1AQdSs5KjU/hfoXcKuhQqUZhT19a5oecOfHOjhNn6ro=',
  'js/store.js': 'sha256-Jk0CBiYJWnvSFuf9Uru+NtH9awvzS3sGNft7lIJ0/ik=',
  'js/tv.js': 'sha256-J9l6R4ygRu/gs7gfK44Wyrf3rHsiy5+VnPTRaYbEN4g=',
  'js/vision/board.js': 'sha256-n1ugy0rc3edBMFKxG51SagETajNGsxkabjcJX/wsoqQ=',
  'js/vision/calibrate.js': 'sha256-tFA12EYZveF9DGHW28tXF8d8HJQtUazIgLtVp/FgN4o=',
  'js/vision/detect.js': 'sha256-SEDAJrFi/LK38lSxuUUZNM9xHuIUzE3miPTpB3h+LE8=',
  'js/vision/worker.js': 'sha256-diV7Ew4bDsavrOMVKkNJuviqiJFu0eplANFYQZcsZy0=',
  'js/voice.js': 'sha256-FVChUwgE8FWbdiNtlZtT+WVRyIz6ZqDSgi64/MjP9Nc=',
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
