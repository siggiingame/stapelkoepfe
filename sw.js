// Legt alle Dateien auf dem Gerät ab, damit die App ohne Internet startet.
// Nach jeder Änderung an der App einmal `npm run stamp` ausführen, sonst bekommt niemand die neue Version.

/* stamp */
const VERSION = 'wbMHhTh3SG';
const FILES = {
  './': 'sha256-Kd4RA/OwZlzD2eqWfgqirrmMmwDRa35JYLekrxOmC28=',
  'manifest.webmanifest': 'sha256-p74k2phfBRUGITUPCBvaMI52nuMnw+0Q/3ZkxKvpbPU=',
  'css/style.css': 'sha256-PgXEdwZeEXPvpgfRTCJXuTIyKAWxZkmdDwJRW8ZKlmo=',
  'fonts/LilitaOne-Regular.ttf': 'sha256-9bZBxFxp13LuTtpoe8n9pBHVytawtFNxSR2kWAy8jVk=',
  'icons/icon-180.png': 'sha256-Yfo28yuuEUPdlu+gzyEz7odk8/pfMoMC/woAgaNltA0=',
  'icons/icon-192.png': 'sha256-aePJZexQ3Su4btJBYG/Hzbgs1ADhKRxtllrR+98nMUU=',
  'icons/icon-512.png': 'sha256-4bvDyZo3goavJBYvpYf8yK6Xxb468y+c7rfZaNW9fsU=',
  'js/app.js': 'sha256-ZvUmBvUauSDEGzLh3tMW2a3W1/IGfTkmwR1P4ERU1G8=',
  'js/draw.js': 'sha256-02mhrpfx9XJycSACyQoDyB+MvV8hFIgMQPXcuyx0IDw=',
  'js/game.js': 'sha256-5aOg3sJNhLciI23CQmPbVK8WQHqBRhjpIk7RPSp4l/w=',
  'js/layout.js': 'sha256-/THhx45/2MyWnG8FCGUg2yIG0n6shpCc4lomCltPa+U=',
  'js/offline.js': 'sha256-GywbliTDm2q/MtZ5xBJxb7xFpOxcVmIBX66hLSToFh4=',
  'js/sound.js': 'sha256-73Kw/oY0MHJlyswpVlAoBzHXKjMT2atOW9w5kX5e034=',
  'js/swipe.js': 'sha256-iShBSm+Vzbx3oB5lukP2P21MjCKOc9XOcGatPChj2WU=',
};

const PREFIX = 'stapelkoepfe-', CACHE = PREFIX + VERSION;
/** In diesen Ordnern liegen andere Apps mit eigenem Offline-Speicher: Capybande und Dartblick. */
const NEIGHBOURS = ['capybara', 'dart'].map((folder) => new URL(folder, self.registration.scope).href);

self.addEventListener('install', (event) => event.waitUntil(download()));
self.addEventListener('activate', (event) => event.waitUntil(removeOldVersions()));
self.addEventListener('message', (event) => { if (event.data === 'activate') self.skipWaiting(); });
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method === 'GET' && request.url.startsWith(self.registration.scope) && !NEIGHBOURS.some((url) => request.url.startsWith(url))) event.respondWith(answer(request));
});

/** Alles oder nichts: Passt eine Prüfsumme nicht, bleibt die alte Version in Betrieb. */
async function download() {
  const cache = await caches.open(CACHE);
  await cache.addAll(Object.entries(FILES).map(([url, integrity]) => new Request(url, { cache: 'no-cache', integrity })));
}

async function removeOldVersions() {
  for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
}

async function answer(request) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(request.mode === 'navigate' ? './' : request, { ignoreSearch: true, ignoreVary: true });
  return saved ?? fetch(request);
}
