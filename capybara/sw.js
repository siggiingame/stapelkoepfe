// Legt alle Dateien auf dem Gerät ab, damit Capybande ohne Internet startet.
// Nach jeder Änderung an der App einmal `npm run stamp` ausführen, sonst bekommt niemand die neue Version.

/* stamp */
const VERSION = 'F7fIdeYkOj';
const FILES = {
  './': 'sha256-38vOdKgoUDY1VuL5gQga495eEATkLfjH/awFwyUopPA=',
  'manifest.webmanifest': 'sha256-tMZnUUFcDOXHd61X631XnNqm7HFJXKP5A6/hJ9ZzhsI=',
  'audio/chirp.mp3': 'sha256-EyW8ykNAfgixs8ew8Xcgo6n8agBbhxl/QC9bUOuUBic=',
  'audio/happy1.mp3': 'sha256-wV+c0h7rHfxis3FADWmgqqncnPuWFar3i3Mr9vAWL2Q=',
  'audio/happy2.mp3': 'sha256-Vf+uT6QPMxoEQVJwioHN3fqFMy4Eo1EJZ2L6rbfXoMc=',
  'css/app.css': 'sha256-u7RrQDB5DKEgnTNE6AryyWYod17WLixpfmACA19fXXg=',
  'fonts/lilita-one.woff2': 'sha256-JQ/75na8jPWqdfd/f9KIVP1YxJWaG+bwZQK2ToqswCA=',
  'fonts/nunito-700.woff2': 'sha256-rw3xy6l5LVMF0BGwVZ8MIrD6HvOwOUG3CzKpRrmwRx8=',
  'fonts/nunito-900.woff2': 'sha256-b/5590aBovsu6iAeP76/rHAcPg9ik6Z6HPzZcXEVQ7g=',
  'icons/icon-180.png': 'sha256-MSpFJ2AZGFl2UQ6vLWFNBnxykggGLdmHZ+TLSTpd+iU=',
  'icons/icon-192.png': 'sha256-Q1FjC2R8jXpvg+G0x7jbZi6XpKZZy7C4RWyfN8y2eUc=',
  'icons/icon-512.png': 'sha256-jZ5F8GW4VM2+hmA60EhYp49jXOZpBSKZ2OiGz6PtnyQ=',
  'icons/icon-maskable.png': 'sha256-Z7fPvt+RQlsQmwOueSKU/lNmlCLw7iUGGUMQCrerna4=',
  'js/actor.js': 'sha256-H83Dy7NoF8ITRsbr2NgCJ2qeBweIUUXI1Fftg4/YTnM=',
  'js/app.js': 'sha256-/2t5Lbqmrt5j6JrF9QfiPbOMXsGS+ZCxiop3l3WPupw=',
  'js/capy.js': 'sha256-ctco6wQuu2RNduW2uT550lFC/BFMHLIiUHXTS9u4Rv4=',
  'js/cloud.js': 'sha256-jmdfmMaYC84iazvA61ptF0e+cbrfC0X0lJx3Yfa7+L8=',
  'js/coat.js': 'sha256-uy5mMBk0e8CDM/aNZLdpudwp7Xd11cHTeh2in0e8e4Q=',
  'js/costumes/classics.js': 'sha256-XXmcfssKQmlBTqkfzcJHRAjNggi/YT57BhOSkxp7sSo=',
  'js/costumes/heroes.js': 'sha256-clSC1mEUMfORH1dbSB6sv+GrfvkLFj6h3yH0o6y8fxo=',
  'js/costumes/herokit.js': 'sha256-J/Xspv0Ytxr9TJSDfEp/s8cGm4XC4t4T2n5PhCwUzeY=',
  'js/costumes/kit.js': 'sha256-BTIOK9/0SnYhmixuX4KTSY7KLPxCdfjUr5FXBdgZaXw=',
  'js/costumes/wonders.js': 'sha256-RNB5ax89dVWUAkuQsvJnDp5fG2O8F+Z6cfduNoDgOhY=',
  'js/econ.js': 'sha256-02FQ4MfUjJjhyPES2RHbg5FjcIzAOTgMyZOJsLldzgE=',
  'js/family.js': 'sha256-j6mN7RQQ0Oq9wOsJY/dal06yvEZYTjslmlLfg6sJcUY=',
  'js/familyview.js': 'sha256-/F5vs2KWXr+lo7sRsElk7w/aIm2IMjy3yNQkYQO9AAQ=',
  'js/food.js': 'sha256-zl1fu/Mz+eQR+FAbw4VKnBCBDS7+dZ+1RBPzQNpWK3M=',
  'js/forms.js': 'sha256-lchQVf3yrwYvC7OhT2vg6Cjtt3pj1iViToBVwxYtXMM=',
  'js/friends/book.js': 'sha256-CkurXQq3sj8aSdpbZi8456G0J6qdRmt5waSaYQZWs7c=',
  'js/friends/crypt.js': 'sha256-tpjV07jrdS157DxT5aQjdER4hkqXFSNE8hpnEYSdmys=',
  'js/friends/main.js': 'sha256-gGZre9riwbma+j9novPzIE70sDfOJIARtJXHLUauFC0=',
  'js/friends/net.js': 'sha256-9mwJaadhz+ay0OGqIvWhJRN23wX/AXnyaU0pr0uI1Bo=',
  'js/friends/view.js': 'sha256-XaRy7jx8brr+dmCeQqkUvjEOUW8n+AhoHAeGk672fhc=',
  'js/friends/visit.js': 'sha256-FcD5WBVGF1Wxg3Ujtm35CWlhRtjM22YotCqBazGgbTI=',
  'js/fx.js': 'sha256-Snd2H5u6qYzY6MykxNTF2lXAO2w5lKvdWu7sU235b+c=',
  'js/games.js': 'sha256-n8bPOlBifHZ4mI29yj3OQQDX+qPmMm34ZZk27wRF9Cg=',
  'js/games/aufraeumen.js': 'sha256-jlOHwHiO0Q2ZzlTZ6kFAKCFiaCuS55nKXWgoWfrcQeU=',
  'js/games/huepfer.js': 'sha256-NU7IPYXJAuomSx3o1cdePO8Ir4u+DxjUyDPdYhftzuk=',
  'js/games/kiste.js': 'sha256-hFL4lqGzEoMw70VHaAO4iPY3dZ9t/lv3q0JaQ7wkXcU=',
  'js/games/kit.js': 'sha256-ZlJ0R79/0HrL4ay4LDy79xfDoLFLrfua8dw64VuSgJE=',
  'js/games/kroko.js': 'sha256-uMJC7v6eiXwSYPvDcxOcF2HI3fjIFo/Cz3SZXaymT3I=',
  'js/games/levels.js': 'sha256-dyZLVtQ2oi1MTpISdIMDSFdvuFu9c7Mfe87fIxQI+tA=',
  'js/games/memo.js': 'sha256-Rsy1eFJ2V0uIb5RBDDfdaYMtpMye6bzSym6f2BIfJNw=',
  'js/games/modenschau.js': 'sha256-FGNXC66/xgDEuE8MgrYoO6iEDEILQJr/CYLW0aGWWco=',
  'js/games/paare.js': 'sha256-QawwvdtqLtaVLnGaqtmztP3sR/BKflCFOjbd9/CgaYw=',
  'js/games/perlen.js': 'sha256-kBUScBbO2GY3ODIk/v3fizzqxUW5xqZ26QekZN6P92w=',
  'js/games/pfeile.js': 'sha256-02OWbVtMU0GdxgWtq1WJnrkskMsQyh74rD2vyM6iRh4=',
  'js/games/plumps.js': 'sha256-Jcpi0Gn/dZ/T1IfiAHpmcabmc2+E9T6BNBwU9Zbt4Jg=',
  'js/games/regen.js': 'sha256-jX9BzPztZfCG6ySQQ/OMUCDFeYEtfdsAH30wjWtTrZ4=',
  'js/games/socke.js': 'sha256-jBhKGcYJbRMMErv8OmQRuTMZW8wt7X4LEp7R6tpmqxw=',
  'js/games/stack.js': 'sha256-SxizAOee09y6KiUtIcfJm5XcvSgxEJ6sFhePW7kAdfs=',
  'js/games/turm.js': 'sha256-xW5p2OvHxcLF61ESpTS+RrGSZlxt0Qm9+7N8Noe2PmY=',
  'js/games/werkstatt.js': 'sha256-siS8BfJkRo+jNmnnKtVogMHqcw1wKWqaJyzie66sDUU=',
  'js/genes.js': 'sha256-D/fkR4Js82jYDYhdzT+2G8jKG+0E53qM7lT6GJPB/wI=',
  'js/haptic.js': 'sha256-+6a7Az+dsh397/37GdQ3PmrhGo0AtG4QnNBau6CGFbc=',
  'js/icons.js': 'sha256-k5zIK5Arnoeqfh6rRPjShL0OEkTU033gXUwbdbw5kf8=',
  'js/install.js': 'sha256-xGjg061kKkSUEDJ18hItgJIhkTFyzi7d/29Xmtq3wbI=',
  'js/lib/secp256k1.js': 'sha256-PGNPEqzxCMaxG5UBCDu529Dur92YVcmhEG1I4366M3I=',
  'js/market.js': 'sha256-xDfFgnvvScjbGJtnoKpbYD4+xjPEJ+Fhf/4iBkKTq6o=',
  'js/pace.js': 'sha256-HX3Q1+tMs0guEji4SB2WOjkfFO2oETuBc/gDTwHmHSw=',
  'js/pen.js': 'sha256-jmk9bUPxGq/qRQVRuq6QH5lGm9+CVt5wVDx427kVHJU=',
  'js/photo.js': 'sha256-PF7LRKJS1aA+XgkfA5cYroVyQMz5ZK/A93GDKrme2tE=',
  'js/props.js': 'sha256-3094cBxEpQy1qYkrGXa5Mwf3Rn78fEd1fXk6NLJnjKQ=',
  'js/rooms.js': 'sha256-8785thSt8XzJ+A1/1mYJveSMjZiBjNRYw6GIkpoM/CM=',
  'js/save.js': 'sha256-JbZ2aBeAy1dtysL/KYysQ2JP7YDaArgeBYSC1Yj+iwE=',
  'js/sets.js': 'sha256-W6gAk2cxbbHgGlQuPiPIKNk1FOeAZ/H7caSCjRX8o+w=',
  'js/sound.js': 'sha256-tdd8SD5HYgpy2fnrn8Qoqzlj6WtP+ZJeRmIjrBMOyRo=',
  'js/stage.js': 'sha256-vZ/5hU9CylH/h1HPdnQXWAHmY+VPNLpzM40Aj1Myh1Q=',
  'js/state.js': 'sha256-fOvFtTGI0uaf4o7JTlf5hbutJUc4NgQrjnbQqTaJuY8=',
  'js/thumbs.js': 'sha256-DVlVFLtDbY1SQVjxgWsi3mxy/eu9U34g2rs/JvYjwYc=',
  'js/travel.js': 'sha256-/l9W4Q20i8ifV+xMWdPzHw/RNiLrNZo62c0ro00cjsw=',
  'js/tripdata.js': 'sha256-o+fEL26P1xuihOo+nzao/8FFXA+TAan3aTC9bX1jDEw=',
  'js/tripview.js': 'sha256-QaH3bXNne2Zrckl6kJf1F+2W9h5quOtZeJbWPE1gavo=',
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
