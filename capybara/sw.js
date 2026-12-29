// Legt alle Dateien auf dem Gerät ab, damit Capybande ohne Internet startet.
// Nach jeder Änderung an der App einmal `npm run stamp` ausführen, sonst bekommt niemand die neue Version.

/* stamp */
const VERSION = '8XzAYGfa9z';
const FILES = {
  './': 'sha256-38vOdKgoUDY1VuL5gQga495eEATkLfjH/awFwyUopPA=',
  'manifest.webmanifest': 'sha256-tMZnUUFcDOXHd61X631XnNqm7HFJXKP5A6/hJ9ZzhsI=',
  'audio/chirp.mp3': 'sha256-EyW8ykNAfgixs8ew8Xcgo6n8agBbhxl/QC9bUOuUBic=',
  'audio/happy1.mp3': 'sha256-wV+c0h7rHfxis3FADWmgqqncnPuWFar3i3Mr9vAWL2Q=',
  'audio/happy2.mp3': 'sha256-Vf+uT6QPMxoEQVJwioHN3fqFMy4Eo1EJZ2L6rbfXoMc=',
  'css/app.css': 'sha256-yNX1kppw/BvX7G5YC/AkRlULNochgJKIdD74GhqmaME=',
  'fonts/lilita-one.woff2': 'sha256-JQ/75na8jPWqdfd/f9KIVP1YxJWaG+bwZQK2ToqswCA=',
  'fonts/nunito-700.woff2': 'sha256-rw3xy6l5LVMF0BGwVZ8MIrD6HvOwOUG3CzKpRrmwRx8=',
  'fonts/nunito-900.woff2': 'sha256-b/5590aBovsu6iAeP76/rHAcPg9ik6Z6HPzZcXEVQ7g=',
  'icons/icon-180.png': 'sha256-MSpFJ2AZGFl2UQ6vLWFNBnxykggGLdmHZ+TLSTpd+iU=',
  'icons/icon-192.png': 'sha256-Q1FjC2R8jXpvg+G0x7jbZi6XpKZZy7C4RWyfN8y2eUc=',
  'icons/icon-512.png': 'sha256-jZ5F8GW4VM2+hmA60EhYp49jXOZpBSKZ2OiGz6PtnyQ=',
  'icons/icon-maskable.png': 'sha256-Z7fPvt+RQlsQmwOueSKU/lNmlCLw7iUGGUMQCrerna4=',
  'js/actor.js': 'sha256-9qahGOeGUuu2thlbYfKjvfTEY08xA+wyhGYwx92Sc00=',
  'js/app.js': 'sha256-EZAQJv1wgqKB8/tZ5wF8Hm+YkUDWhYX+l70yvDPSigw=',
  'js/boxart.js': 'sha256-iIFBpGS0nmco34W9tOjNSMdw/l76+rZBkvKam7EU7ns=',
  'js/boxes.js': 'sha256-vXcdZ1buz3j9pgTYx5sFomG81vuRLqzwHltP7nlfRE8=',
  'js/boxview.js': 'sha256-ekPK+oMGUwwkwoRsgROLvTTFmT4Vgd/yjnQv4aOp0oE=',
  'js/capy.js': 'sha256-OmL35NGjApO2xjoN9HcU7yzAn6DaXSV3Ksi0fOT1pec=',
  'js/cloud.js': 'sha256-jmdfmMaYC84iazvA61ptF0e+cbrfC0X0lJx3Yfa7+L8=',
  'js/coat.js': 'sha256-Dy0oquvyCb1GMjlfmubEFGQqwG7KniyR6FlF/ajlDc8=',
  'js/costumes/classics.js': 'sha256-XXmcfssKQmlBTqkfzcJHRAjNggi/YT57BhOSkxp7sSo=',
  'js/costumes/heroes.js': 'sha256-clSC1mEUMfORH1dbSB6sv+GrfvkLFj6h3yH0o6y8fxo=',
  'js/costumes/herokit.js': 'sha256-J/Xspv0Ytxr9TJSDfEp/s8cGm4XC4t4T2n5PhCwUzeY=',
  'js/costumes/kit.js': 'sha256-BTIOK9/0SnYhmixuX4KTSY7KLPxCdfjUr5FXBdgZaXw=',
  'js/costumes/popepisch.js': 'sha256-Kje6nhXOHjMFpN7YYer3yOpkfzDnOf+07Rxi6AiU5ts=',
  'js/costumes/popkit.js': 'sha256-cwOZI0CJj+fQoktuUmUDMdRR1Fl65vq9gS2dnEU5I7E=',
  'js/costumes/popnormal.js': 'sha256-RjSINScLPcgeNUdUiJk+RZtd73ehapwcCa93ud9uDU8=',
  'js/costumes/popselten.js': 'sha256-I8TUAfs/jM9uYK0K3rMTu9POaYMcQObCLNG0j+2qj9k=',
  'js/costumes/wonders.js': 'sha256-RNB5ax89dVWUAkuQsvJnDp5fG2O8F+Z6cfduNoDgOhY=',
  'js/econ.js': 'sha256-FIODeAKCT+cY42wN7sjJlH+D5sXqQbzB24Jo12lSdtU=',
  'js/eggs.js': 'sha256-mUKcQYw4f1mQ2lQ5m4tumtoc4/mdc+/ytXIRPoZtaHA=',
  'js/family.js': 'sha256-3opzKB5k3MQTcORsdlsLu11sK8YAUuARxBMJlPXOxoQ=',
  'js/familyview.js': 'sha256-p70y/ovKXHLYwgWzEdVwL6HS4qqj28zybgT/ZuGr0cw=',
  'js/food.js': 'sha256-v04JXH+cahYle+VZBU8ijeoisSQ+tU+MjkNyE5OhxxE=',
  'js/forms.js': 'sha256-lchQVf3yrwYvC7OhT2vg6Cjtt3pj1iViToBVwxYtXMM=',
  'js/friends/book.js': 'sha256-RNSEtrHefnMNBQ591BwbvbmRG7zkZ79tOx6CtYb19oo=',
  'js/friends/crypt.js': 'sha256-tpjV07jrdS157DxT5aQjdER4hkqXFSNE8hpnEYSdmys=',
  'js/friends/main.js': 'sha256-n3RcB3xfNyl1hajVrxW0Ja3Fvx51yOx6jpJ33Yamwy0=',
  'js/friends/net.js': 'sha256-9mwJaadhz+ay0OGqIvWhJRN23wX/AXnyaU0pr0uI1Bo=',
  'js/friends/view.js': 'sha256-Yh3LLjaU7P7WHuUTCqeNMO46zf5U1G/TLQ46L1JD9aU=',
  'js/friends/visit.js': 'sha256-FcD5WBVGF1Wxg3Ujtm35CWlhRtjM22YotCqBazGgbTI=',
  'js/fx.js': 'sha256-El/FqOByUzORF74bhA5PnC+S5v5oCZnus7rFM4fm1Xs=',
  'js/games.js': 'sha256-koc8pEUk4KyRDIdTUAdVxQgr6PJIcOpkiGe/U+Lr0Ig=',
  'js/games/aufraeumen.js': 'sha256-jlOHwHiO0Q2ZzlTZ6kFAKCFiaCuS55nKXWgoWfrcQeU=',
  'js/games/eierklau.js': 'sha256-f9Ox6GRFTYMZmR/pBiJKFMxmTfi2V6uUa1nTLWCBcdg=',
  'js/games/huepfer.js': 'sha256-NU7IPYXJAuomSx3o1cdePO8Ir4u+DxjUyDPdYhftzuk=',
  'js/games/kiste.js': 'sha256-s1pk6uIhCgB21jX5DQCabX/04Zz3QOuAnncFovRMYAU=',
  'js/games/kit.js': 'sha256-ZlJ0R79/0HrL4ay4LDy79xfDoLFLrfua8dw64VuSgJE=',
  'js/games/kroko.js': 'sha256-uMJC7v6eiXwSYPvDcxOcF2HI3fjIFo/Cz3SZXaymT3I=',
  'js/games/levels.js': 'sha256-dyZLVtQ2oi1MTpISdIMDSFdvuFu9c7Mfe87fIxQI+tA=',
  'js/games/memo.js': 'sha256-Rsy1eFJ2V0uIb5RBDDfdaYMtpMye6bzSym6f2BIfJNw=',
  'js/games/modenschau.js': 'sha256-FGNXC66/xgDEuE8MgrYoO6iEDEILQJr/CYLW0aGWWco=',
  'js/games/paare.js': 'sha256-QawwvdtqLtaVLnGaqtmztP3sR/BKflCFOjbd9/CgaYw=',
  'js/games/perlen.js': 'sha256-DkgEhKtOUHaqeWUmyn5cAEtsK9OvUbC6LxTKd2m0A7M=',
  'js/games/pfeile.js': 'sha256-02OWbVtMU0GdxgWtq1WJnrkskMsQyh74rD2vyM6iRh4=',
  'js/games/plumps.js': 'sha256-Jcpi0Gn/dZ/T1IfiAHpmcabmc2+E9T6BNBwU9Zbt4Jg=',
  'js/games/posen.js': 'sha256-4lUeOnO97SpexAWLmzAQ7UyT8B5ahbKU9oBLyqIVgJg=',
  'js/games/regen.js': 'sha256-jX9BzPztZfCG6ySQQ/OMUCDFeYEtfdsAH30wjWtTrZ4=',
  'js/games/socke.js': 'sha256-jBhKGcYJbRMMErv8OmQRuTMZW8wt7X4LEp7R6tpmqxw=',
  'js/games/stack.js': 'sha256-SxizAOee09y6KiUtIcfJm5XcvSgxEJ6sFhePW7kAdfs=',
  'js/games/therme.js': 'sha256-bf8HWHGF+oE+GDG+N2Gfe2QijFYTSBHiyoQkX9ddofU=',
  'js/games/turm.js': 'sha256-xW5p2OvHxcLF61ESpTS+RrGSZlxt0Qm9+7N8Noe2PmY=',
  'js/games/wald.js': 'sha256-Oc7ei3e8+gujYuDnHA/1+raRoTKjoCVRqRE1q7W5HJA=',
  'js/games/werkstatt.js': 'sha256-siS8BfJkRo+jNmnnKtVogMHqcw1wKWqaJyzie66sDUU=',
  'js/genes.js': 'sha256-cfU/EfzzXLNSF88Kt9DR8n/t2tKpW+KVHyPC8W7UtIo=',
  'js/haptic.js': 'sha256-hbC3zz6anInh5NfMhK2Xv71N519424BPLf9Fc7bwTlc=',
  'js/icons.js': 'sha256-gH2ikkw7Jl3A47Z88QY1XWFJpGUvnzjXIIOI3Qk/Z5E=',
  'js/install.js': 'sha256-cAk+6Iegfm2D6+wul830ced+Tc8wm0vlOxuiWTVB1h4=',
  'js/lib/secp256k1.js': 'sha256-PGNPEqzxCMaxG5UBCDu529Dur92YVcmhEG1I4366M3I=',
  'js/market.js': 'sha256-PT3vtonpDtlkUxSp8wM3HW+eFP7GW99WRyaTddutpa0=',
  'js/notify.js': 'sha256-PdF6ctiMh466tTqbA+f2qQ5xpdzqJGv1YQ5B1Ols0tM=',
  'js/pace.js': 'sha256-HX3Q1+tMs0guEji4SB2WOjkfFO2oETuBc/gDTwHmHSw=',
  'js/pen.js': 'sha256-jmk9bUPxGq/qRQVRuq6QH5lGm9+CVt5wVDx427kVHJU=',
  'js/personality.js': 'sha256-cI+ma6KFC75y6xjyXQmSX2Jk5lh99T1iAG5MMB3vcWA=',
  'js/photo.js': 'sha256-+E0fscDHvP4xhCpM3Fp7K9zcroyROckzQYvQeZAhiTA=',
  'js/props.js': 'sha256-3094cBxEpQy1qYkrGXa5Mwf3Rn78fEd1fXk6NLJnjKQ=',
  'js/quatsch.js': 'sha256-YY3tcVRGeTKozthwssOPVFEfJ3olnJjDgS9+2l1t5j8=',
  'js/rooms.js': 'sha256-rbXaqPsnw6w6lYZJv+2g27RAiGwqYqa6WNDsGDuQekc=',
  'js/save.js': 'sha256-JbZ2aBeAy1dtysL/KYysQ2JP7YDaArgeBYSC1Yj+iwE=',
  'js/sets.js': 'sha256-2cR/uVAMPmHprvTlFc+nUe8kyse8GULgEBqz9bJPrUM=',
  'js/share.js': 'sha256-otXP39jy1DMOoSOvXbevEHID47gGRYshiGP7wZSVNhQ=',
  'js/sound.js': 'sha256-tdd8SD5HYgpy2fnrn8Qoqzlj6WtP+ZJeRmIjrBMOyRo=',
  'js/stage.js': 'sha256-F0/gHRa3u1zjrTOsh/HH75AO7meVyKW7EMiFrHbHngs=',
  'js/state.js': 'sha256-wwU3TKXmS5B9dPnt6GjaQL8dCl/yqYkTGGfZoflyxbI=',
  'js/thumbs.js': 'sha256-DVlVFLtDbY1SQVjxgWsi3mxy/eu9U34g2rs/JvYjwYc=',
  'js/transfer.js': 'sha256-sjFTsE+cG0HgOlOxdZ7w33PVmYecmh5OPIP0WOEMXiM=',
  'js/travel.js': 'sha256-/l9W4Q20i8ifV+xMWdPzHw/RNiLrNZo62c0ro00cjsw=',
  'js/trends.js': 'sha256-08C6yagNf9LYkXmrrEhAa8Vb7WrpmUqlShxAedCX5l0=',
  'js/tripdata.js': 'sha256-o+fEL26P1xuihOo+nzao/8FFXA+TAan3aTC9bX1jDEw=',
  'js/tripview.js': 'sha256-QaH3bXNne2Zrckl6kJf1F+2W9h5quOtZeJbWPE1gavo=',
  'js/ui.js': 'sha256-3EBWZPQPyke7oKm7+vwmU9QZGn08xpNP6+nb3tL5koU=',
  'js/wear.js': 'sha256-rrOCCHnX7Aw9eDSS+CAEiAheGmdDiKARg2jvAyd7NpA=',
};

const PREFIX = 'capybande-', CACHE = PREFIX + VERSION;

self.addEventListener('install', event => event.waitUntil(download()));
self.addEventListener('activate', event => event.waitUntil(tidy()));
self.addEventListener('message', event => { if (event.data === 'activate') self.skipWaiting(); });
// Tipp auf eine Mitteilung: die offene App nach vorne holen, sonst neu öffnen.
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => { const open = list.find(c => c.url.startsWith(self.registration.scope)); return open ? open.focus() : self.clients.openWindow(self.registration.scope); }));
});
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
