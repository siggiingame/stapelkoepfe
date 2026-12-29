// Legt alle Dateien auf dem Gerät ab, damit Capybande ohne Internet startet.
// Nach jeder Änderung an der App einmal `npm run stamp` ausführen, sonst bekommt niemand die neue Version.

/* stamp */
const VERSION = '7J6Filaioz';
const FILES = {
  './': 'sha256-38vOdKgoUDY1VuL5gQga495eEATkLfjH/awFwyUopPA=',
  'manifest.webmanifest': 'sha256-tMZnUUFcDOXHd61X631XnNqm7HFJXKP5A6/hJ9ZzhsI=',
  'css/app.css': 'sha256-zAyjipA1/XthAi1gDfu8r1gEeSqpuKF7JD1jfRS3qYE=',
  'fonts/lilita-one.woff2': 'sha256-JQ/75na8jPWqdfd/f9KIVP1YxJWaG+bwZQK2ToqswCA=',
  'fonts/nunito-700.woff2': 'sha256-rw3xy6l5LVMF0BGwVZ8MIrD6HvOwOUG3CzKpRrmwRx8=',
  'fonts/nunito-900.woff2': 'sha256-b/5590aBovsu6iAeP76/rHAcPg9ik6Z6HPzZcXEVQ7g=',
  'icons/icon-180.png': 'sha256-MSpFJ2AZGFl2UQ6vLWFNBnxykggGLdmHZ+TLSTpd+iU=',
  'icons/icon-192.png': 'sha256-Q1FjC2R8jXpvg+G0x7jbZi6XpKZZy7C4RWyfN8y2eUc=',
  'icons/icon-512.png': 'sha256-jZ5F8GW4VM2+hmA60EhYp49jXOZpBSKZ2OiGz6PtnyQ=',
  'icons/icon-maskable.png': 'sha256-Z7fPvt+RQlsQmwOueSKU/lNmlCLw7iUGGUMQCrerna4=',
  'js/actor.js': 'sha256-446zsmm2EOD1pHFGQt89v208BwL/rEG0BsAoB/ItYRY=',
  'js/app.js': 'sha256-6P7nwvosKl4QxkD3wjcIaoHSB5/gpPhK2NhxNfa56Zk=',
  'js/capy.js': 'sha256-vOOBvUhnReFGUorwnm2RP5kQ8RKkc09aaWcDp+aE6As=',
  'js/cloud.js': 'sha256-jmdfmMaYC84iazvA61ptF0e+cbrfC0X0lJx3Yfa7+L8=',
  'js/coat.js': 'sha256-uy5mMBk0e8CDM/aNZLdpudwp7Xd11cHTeh2in0e8e4Q=',
  'js/costumes/classics.js': 'sha256-XXmcfssKQmlBTqkfzcJHRAjNggi/YT57BhOSkxp7sSo=',
  'js/costumes/heroes.js': 'sha256-clSC1mEUMfORH1dbSB6sv+GrfvkLFj6h3yH0o6y8fxo=',
  'js/costumes/herokit.js': 'sha256-J/Xspv0Ytxr9TJSDfEp/s8cGm4XC4t4T2n5PhCwUzeY=',
  'js/costumes/kit.js': 'sha256-BTIOK9/0SnYhmixuX4KTSY7KLPxCdfjUr5FXBdgZaXw=',
  'js/costumes/wonders.js': 'sha256-RNB5ax89dVWUAkuQsvJnDp5fG2O8F+Z6cfduNoDgOhY=',
  'js/econ.js': 'sha256-02FQ4MfUjJjhyPES2RHbg5FjcIzAOTgMyZOJsLldzgE=',
  'js/family.js': 'sha256-SzuSvpp3fKWsKp2nj/swS2NyCxCY5J51m11ZS7aGMkI=',
  'js/familyview.js': 'sha256-vCeKVpi1xNaKDuA6Q3XHMajsua+W6lWkfuX7v31VJcE=',
  'js/food.js': 'sha256-zl1fu/Mz+eQR+FAbw4VKnBCBDS7+dZ+1RBPzQNpWK3M=',
  'js/friends/book.js': 'sha256-w+5sDEx9Tbc2g1GDLBh4rcfexfwNn6ORS2i2HS36KEM=',
  'js/friends/crypt.js': 'sha256-tpjV07jrdS157DxT5aQjdER4hkqXFSNE8hpnEYSdmys=',
  'js/friends/main.js': 'sha256-gGZre9riwbma+j9novPzIE70sDfOJIARtJXHLUauFC0=',
  'js/friends/net.js': 'sha256-9mwJaadhz+ay0OGqIvWhJRN23wX/AXnyaU0pr0uI1Bo=',
  'js/friends/view.js': 'sha256-bxKC3lA3VsbHHecDnLVSM56KelgOcd9pgvpuRK8tZbQ=',
  'js/friends/visit.js': 'sha256-FcD5WBVGF1Wxg3Ujtm35CWlhRtjM22YotCqBazGgbTI=',
  'js/fx.js': 'sha256-Snd2H5u6qYzY6MykxNTF2lXAO2w5lKvdWu7sU235b+c=',
  'js/games.js': 'sha256-8oX2ySqaUXiELTfiE4Gx4RMcQEFWJKgqj9E3ki+6OlQ=',
  'js/games/huepfer.js': 'sha256-uLb7B0sLuG5IMOoP4KM09r5VHK8v03dbURyPYvTbJeY=',
  'js/games/kit.js': 'sha256-mC1U/NDuU7zRPIoWH8sE8pULVemBuiUnjc6N2/JXe3s=',
  'js/games/memo.js': 'sha256-GlXUEaUuwIIABEHgb6Ko07bKVEaG9Pm11RPlTSUTszs=',
  'js/games/regen.js': 'sha256-Xf4AeIhHLYD97ZVI/QsirvOI7n4JrF4W84wY4+AOH+E=',
  'js/games/turm.js': 'sha256-en5CleRfF/L3diQl902PISbc93x9frxtasnH+pVEhcQ=',
  'js/genes.js': 'sha256-D/fkR4Js82jYDYhdzT+2G8jKG+0E53qM7lT6GJPB/wI=',
  'js/icons.js': 'sha256-636SoitMofnrW4tVLSuqhdC+HdzF2Pl2IoBrz8g4glc=',
  'js/install.js': 'sha256-xGjg061kKkSUEDJ18hItgJIhkTFyzi7d/29Xmtq3wbI=',
  'js/lib/secp256k1.js': 'sha256-PGNPEqzxCMaxG5UBCDu529Dur92YVcmhEG1I4366M3I=',
  'js/market.js': 'sha256-xDfFgnvvScjbGJtnoKpbYD4+xjPEJ+Fhf/4iBkKTq6o=',
  'js/pace.js': 'sha256-HX3Q1+tMs0guEji4SB2WOjkfFO2oETuBc/gDTwHmHSw=',
  'js/pen.js': 'sha256-jmk9bUPxGq/qRQVRuq6QH5lGm9+CVt5wVDx427kVHJU=',
  'js/props.js': 'sha256-3094cBxEpQy1qYkrGXa5Mwf3Rn78fEd1fXk6NLJnjKQ=',
  'js/rooms.js': 'sha256-8785thSt8XzJ+A1/1mYJveSMjZiBjNRYw6GIkpoM/CM=',
  'js/save.js': 'sha256-JbZ2aBeAy1dtysL/KYysQ2JP7YDaArgeBYSC1Yj+iwE=',
  'js/sets.js': 'sha256-W6gAk2cxbbHgGlQuPiPIKNk1FOeAZ/H7caSCjRX8o+w=',
  'js/sound.js': 'sha256-8nGIseRk+W9khFGowG8CGxtKakY7QQSqqu24iSP+4Mk=',
  'js/stage.js': 'sha256-uZeK8O+3qvi7ssri9gNOmhpf58e+RkyK/YarhYFTvvc=',
  'js/state.js': 'sha256-Q10YS8fSBi3lUT7wvGcZ6C0xygHbHZO4RBECkE59ioQ=',
  'js/thumbs.js': 'sha256-DVlVFLtDbY1SQVjxgWsi3mxy/eu9U34g2rs/JvYjwYc=',
  'js/ui.js': 'sha256-3EBWZPQPyke7oKm7+vwmU9QZGn08xpNP6+nb3tL5koU=',
  'js/wear.js': 'sha256-BG32kD99wSuQZfP92yIrFSKzaqv7r83Dr/8NXO+LasY=',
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
