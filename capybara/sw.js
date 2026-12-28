// Legt alle Dateien auf dem Gerät ab, damit Capybande ohne Internet startet.
// Nach jeder Änderung an der App einmal `npm run stamp` ausführen, sonst bekommt niemand die neue Version.

/* stamp */
const VERSION = 'U6NeytVm9F';
const FILES = {
  './': 'sha256-XIMYTtZaZn1X+Jl+SquvQnWYk8VwX80xKM96/eGcLVE=',
  'manifest.webmanifest': 'sha256-tMZnUUFcDOXHd61X631XnNqm7HFJXKP5A6/hJ9ZzhsI=',
  'css/app.css': 'sha256-CxVVTqk8rKMgOzcHpEGRYe0v4cysU7/orbtuAPTRroU=',
  'fonts/lilita-one.woff2': 'sha256-JQ/75na8jPWqdfd/f9KIVP1YxJWaG+bwZQK2ToqswCA=',
  'fonts/nunito-700.woff2': 'sha256-rw3xy6l5LVMF0BGwVZ8MIrD6HvOwOUG3CzKpRrmwRx8=',
  'fonts/nunito-900.woff2': 'sha256-b/5590aBovsu6iAeP76/rHAcPg9ik6Z6HPzZcXEVQ7g=',
  'icons/icon-180.png': 'sha256-MSpFJ2AZGFl2UQ6vLWFNBnxykggGLdmHZ+TLSTpd+iU=',
  'icons/icon-192.png': 'sha256-Q1FjC2R8jXpvg+G0x7jbZi6XpKZZy7C4RWyfN8y2eUc=',
  'icons/icon-512.png': 'sha256-jZ5F8GW4VM2+hmA60EhYp49jXOZpBSKZ2OiGz6PtnyQ=',
  'icons/icon-maskable.png': 'sha256-Z7fPvt+RQlsQmwOueSKU/lNmlCLw7iUGGUMQCrerna4=',
  'js/actor.js': 'sha256-m1SFJyY2HQMBjkeuYHDBMraECxkI+6FbDPbIHGdib4U=',
  'js/app.js': 'sha256-3vqY/JeR1TYdf5OtQk5i4xK5MLR1kGkJ2Fyg2/liuJA=',
  'js/capy.js': 'sha256-NVMFAYCtOe6zL2dG47dcTKEE2XrUcn1Y93BQ6zQi/7E=',
  'js/cloud.js': 'sha256-jmdfmMaYC84iazvA61ptF0e+cbrfC0X0lJx3Yfa7+L8=',
  'js/food.js': 'sha256-zl1fu/Mz+eQR+FAbw4VKnBCBDS7+dZ+1RBPzQNpWK3M=',
  'js/fx.js': 'sha256-94rApU/fH2Y61VRKTaHoaPrF5zpxUUNmGP9AdhwMgag=',
  'js/games.js': 'sha256-5J4HDjBVq/Lqic7SHepB68bxCl+mEHc187khhgLYgqY=',
  'js/games/huepfer.js': 'sha256-nfpocX6NKeVa3zymJe9WVUVevPMVEv7xenarJLdWTr8=',
  'js/games/kit.js': 'sha256-mC1U/NDuU7zRPIoWH8sE8pULVemBuiUnjc6N2/JXe3s=',
  'js/games/memo.js': 'sha256-GlXUEaUuwIIABEHgb6Ko07bKVEaG9Pm11RPlTSUTszs=',
  'js/games/regen.js': 'sha256-0ugfdgtVT2KDUt311zKzbry3Fxtf1j4qUNuLQUkUJCg=',
  'js/games/turm.js': 'sha256-g1/dZuFN7hjbJIKJtNep0chn5rbxczOkQZWRP50uP1Y=',
  'js/icons.js': 'sha256-wq7qKvJymn8gqtktNO6I0V8v7m14Mm9LSpWNuPjCgYA=',
  'js/install.js': 'sha256-xGjg061kKkSUEDJ18hItgJIhkTFyzi7d/29Xmtq3wbI=',
  'js/pace.js': 'sha256-HX3Q1+tMs0guEji4SB2WOjkfFO2oETuBc/gDTwHmHSw=',
  'js/pen.js': 'sha256-jmk9bUPxGq/qRQVRuq6QH5lGm9+CVt5wVDx427kVHJU=',
  'js/props.js': 'sha256-zslOGDov8d89TvJnmVPoKUYrS7uHEBDMj89+29WD0dY=',
  'js/rooms.js': 'sha256-8785thSt8XzJ+A1/1mYJveSMjZiBjNRYw6GIkpoM/CM=',
  'js/save.js': 'sha256-JbZ2aBeAy1dtysL/KYysQ2JP7YDaArgeBYSC1Yj+iwE=',
  'js/sound.js': 'sha256-8nGIseRk+W9khFGowG8CGxtKakY7QQSqqu24iSP+4Mk=',
  'js/stage.js': 'sha256-lK4ntcIMRMkvccryLaIkpqTwg8mUyGuRkwOJ2o6eewA=',
  'js/state.js': 'sha256-twO6IVziXmvEbQd8uMzrtpjSaLq+Z7i9JEK/tln74cU=',
  'js/thumbs.js': 'sha256-fMS65ygmg46O4pDKtr0UgHRNJAqDuJFjjQXNGh8dPFM=',
  'js/ui.js': 'sha256-QHtYVbJR1Ub0hPFn+FjTiweUzpPl3TF5fL61fUnm53M=',
  'js/wear.js': 'sha256-iMVfeyvjTuUY2p1/edi26sqeMiRvz+6K9GtXX7dikK4=',
};

const PREFIX = 'capybande-', CACHE = PREFIX + VERSION;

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
