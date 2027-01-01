// Legt alle Dateien auf dem Gerät ab, damit Capybande ohne Internet startet.
// Nach jeder Änderung an der App einmal `npm run stamp` ausführen, sonst bekommt niemand die neue Version.

/* stamp */
const VERSION = 'uHgyS3rUwk';
const FILES = {
  './': 'sha256-uze7qTIETD6KzYnSRAbYDf6xxNcNs0XyF6Gb40lzWz0=',
  'manifest.webmanifest': 'sha256-tMZnUUFcDOXHd61X631XnNqm7HFJXKP5A6/hJ9ZzhsI=',
  'audio/chirp.mp3': 'sha256-EyW8ykNAfgixs8ew8Xcgo6n8agBbhxl/QC9bUOuUBic=',
  'audio/happy1.mp3': 'sha256-wV+c0h7rHfxis3FADWmgqqncnPuWFar3i3Mr9vAWL2Q=',
  'audio/happy2.mp3': 'sha256-Vf+uT6QPMxoEQVJwioHN3fqFMy4Eo1EJZ2L6rbfXoMc=',
  'audio/wurf.mp3': 'sha256-aEec9ninOKpfARYd0kns93ossMmawFhkQbfFjAvIm0Y=',
  'css/app.css': 'sha256-krbua5j06Wei91Luy7e8wye8YzAy1Pocm7geFR6IxNM=',
  'css/insel.css': 'sha256-Jbw3QNK4J7SiE2k2gCtY5tsGJAKZRkVskuHclaxQ5gs=',
  'fonts/lilita-one.woff2': 'sha256-JQ/75na8jPWqdfd/f9KIVP1YxJWaG+bwZQK2ToqswCA=',
  'fonts/nunito-700.woff2': 'sha256-rw3xy6l5LVMF0BGwVZ8MIrD6HvOwOUG3CzKpRrmwRx8=',
  'fonts/nunito-900.woff2': 'sha256-b/5590aBovsu6iAeP76/rHAcPg9ik6Z6HPzZcXEVQ7g=',
  'icons/icon-180.png': 'sha256-MSpFJ2AZGFl2UQ6vLWFNBnxykggGLdmHZ+TLSTpd+iU=',
  'icons/icon-192.png': 'sha256-Q1FjC2R8jXpvg+G0x7jbZi6XpKZZy7C4RWyfN8y2eUc=',
  'icons/icon-512.png': 'sha256-jZ5F8GW4VM2+hmA60EhYp49jXOZpBSKZ2OiGz6PtnyQ=',
  'icons/icon-maskable.png': 'sha256-Z7fPvt+RQlsQmwOueSKU/lNmlCLw7iUGGUMQCrerna4=',
  'js/actor.js': 'sha256-9qahGOeGUuu2thlbYfKjvfTEY08xA+wyhGYwx92Sc00=',
  'js/app.js': 'sha256-/+Vy1mcvJQp3IMpkI69a8ptHg/ccPGTCF5ZgXBs0VEU=',
  'js/boxart.js': 'sha256-iIFBpGS0nmco34W9tOjNSMdw/l76+rZBkvKam7EU7ns=',
  'js/boxes.js': 'sha256-vXcdZ1buz3j9pgTYx5sFomG81vuRLqzwHltP7nlfRE8=',
  'js/boxview.js': 'sha256-ekPK+oMGUwwkwoRsgROLvTTFmT4Vgd/yjnQv4aOp0oE=',
  'js/capy.js': 'sha256-VHV+gJE6COY8GlE3esV/sZL2TZ6PpC0YQgandD/n6UA=',
  'js/center.js': 'sha256-s81/hfbt87WBdKqV/uKiw3JJQ+pRbR0rhk16wEZwW+8=',
  'js/cloud.js': 'sha256-jmdfmMaYC84iazvA61ptF0e+cbrfC0X0lJx3Yfa7+L8=',
  'js/coat.js': 'sha256-Dy0oquvyCb1GMjlfmubEFGQqwG7KniyR6FlF/ajlDc8=',
  'js/config.js': 'sha256-a3Qa6CjKNR7j1ye8L4SCCO/J5zv09o9AVMDrR9UnrgE=',
  'js/costumes/classics.js': 'sha256-XXmcfssKQmlBTqkfzcJHRAjNggi/YT57BhOSkxp7sSo=',
  'js/costumes/heroes.js': 'sha256-clSC1mEUMfORH1dbSB6sv+GrfvkLFj6h3yH0o6y8fxo=',
  'js/costumes/herokit.js': 'sha256-J/Xspv0Ytxr9TJSDfEp/s8cGm4XC4t4T2n5PhCwUzeY=',
  'js/costumes/kit.js': 'sha256-BTIOK9/0SnYhmixuX4KTSY7KLPxCdfjUr5FXBdgZaXw=',
  'js/costumes/popepisch.js': 'sha256-Kje6nhXOHjMFpN7YYer3yOpkfzDnOf+07Rxi6AiU5ts=',
  'js/costumes/popkit.js': 'sha256-cwOZI0CJj+fQoktuUmUDMdRR1Fl65vq9gS2dnEU5I7E=',
  'js/costumes/popnormal.js': 'sha256-RjSINScLPcgeNUdUiJk+RZtd73ehapwcCa93ud9uDU8=',
  'js/costumes/popselten.js': 'sha256-I8TUAfs/jM9uYK0K3rMTu9POaYMcQObCLNG0j+2qj9k=',
  'js/costumes/wonders.js': 'sha256-RNB5ax89dVWUAkuQsvJnDp5fG2O8F+Z6cfduNoDgOhY=',
  'js/econ.js': 'sha256-uqV727AcUrHN/8IXwu+D5+2DLFWOiMLNltxHj0SGav8=',
  'js/eggs.js': 'sha256-mUKcQYw4f1mQ2lQ5m4tumtoc4/mdc+/ytXIRPoZtaHA=',
  'js/family.js': 'sha256-3opzKB5k3MQTcORsdlsLu11sK8YAUuARxBMJlPXOxoQ=',
  'js/familyview.js': 'sha256-p70y/ovKXHLYwgWzEdVwL6HS4qqj28zybgT/ZuGr0cw=',
  'js/food.js': 'sha256-v04JXH+cahYle+VZBU8ijeoisSQ+tU+MjkNyE5OhxxE=',
  'js/forms.js': 'sha256-lchQVf3yrwYvC7OhT2vg6Cjtt3pj1iViToBVwxYtXMM=',
  'js/friends/book.js': 'sha256-QeiMaeXN0TB5LncgpkYqVtVX/M1rnNc+eDlwENXp248=',
  'js/friends/crypt.js': 'sha256-Kg3DUH0ZFvSmIWqNcpy+87e8vmm4jBerozFg5s9LGPw=',
  'js/friends/main.js': 'sha256-cIbCbbQXNNzz/jGFmH4U5bAaYLPNV7cNuWXxFH8YABU=',
  'js/friends/net.js': 'sha256-3uz5CLRd5xlEJ0SyXweeR4sIHGM9jgjP3xpZx9LMUBE=',
  'js/friends/view.js': 'sha256-LHazNUP0GhoFTgKsDCt6PxNCmWSbL1cGdkETY7oCCxE=',
  'js/friends/visit.js': 'sha256-FcD5WBVGF1Wxg3Ujtm35CWlhRtjM22YotCqBazGgbTI=',
  'js/fx.js': 'sha256-El/FqOByUzORF74bhA5PnC+S5v5oCZnus7rFM4fm1Xs=',
  'js/games.js': 'sha256-SqCaJsW1nTp7lNFtZGTsuzLEnhSEMKDLH3AZ4pfr4fU=',
  'js/games/aufraeumen.js': 'sha256-jlOHwHiO0Q2ZzlTZ6kFAKCFiaCuS55nKXWgoWfrcQeU=',
  'js/games/eierklau.js': 'sha256-f9Ox6GRFTYMZmR/pBiJKFMxmTfi2V6uUa1nTLWCBcdg=',
  'js/games/huepfer.js': 'sha256-nk3no75RKgoP8+L+9BS2uT8iPPPi770/LnshchHJwtI=',
  'js/games/kiste.js': 'sha256-s1pk6uIhCgB21jX5DQCabX/04Zz3QOuAnncFovRMYAU=',
  'js/games/kit.js': 'sha256-ZlJ0R79/0HrL4ay4LDy79xfDoLFLrfua8dw64VuSgJE=',
  'js/games/kroko.js': 'sha256-W6DlZJXuGgNEmeB94qPDATsDv0NK8phnKJkg1zQ7L5g=',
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
  'js/icons.js': 'sha256-MRT22mUGlBB6CMydwtgQn4XJoJZ38XD2jqa3mVkCJM0=',
  'js/insel/bilder.js': 'sha256-1mhBCwakolLI60pcoOuo+T88y3zUE2hkF6t1/J0nAVM=',
  'js/insel/fenster.js': 'sha256-gWO6T50TFYOnyXOfrfo9HfNzlQiECVD4eKmmW5MYsvI=',
  'js/insel/funk.js': 'sha256-A5cqHvzR5gmFf3FielS9w3iPdWHG9rEG1lG+2g0wxY8=',
  'js/insel/geschichte.js': 'sha256-+0SwVgq0iIoDzmFpgfMwVPNamrA+gXBMN0C5NaxcWy0=',
  'js/insel/insel.js': 'sha256-0A2mWMyEe05WJNFPEQKtoEsaae1ZYEwqoF+CUv739+I=',
  'js/insel/karten.js': 'sha256-ddoD8osPW0PBN0I63z+8lRr1LisISltvyt9K28bukPw=',
  'js/insel/leute.js': 'sha256-JdP5xhHy/YvR4IsWKxsUUAF86bdok/glus7YEfU9FZI=',
  'js/insel/mini.js': 'sha256-j4+cUR72ZOvjo2F450Tn9i4X8Y4rbFMzTMmkmmNX0Eg=',
  'js/insel/spiel.js': 'sha256-mCNvUFR/Qjr3F/GVOpa5LFtN42hcl5cK0J8urVWKTbU=',
  'js/insel/stand.js': 'sha256-mvww/1r4xmJbzAlf4pI4e3g0BUGH+7K3/6lpUpPlb4Y=',
  'js/insel/szenen.js': 'sha256-eRRkeLHZFTK9KOAMWieMsmlMr3VxxAa6XUIPr52ckko=',
  'js/insel/tiere.js': 'sha256-Am/eoj/MUPjbhyt+rpsIAJn1gsAX0Gj9IMKto8y5diE=',
  'js/insel/waren.js': 'sha256-zgXS47plb8t8v6hRB3OyB//NrNig0pzc54MSaNv5Mbg=',
  'js/insel/welt.js': 'sha256-t8UMG2sT1MlkNsnC1RlZB+/48KMOF1D02QG+aq2zR6Q=',
  'js/install.js': 'sha256-cAk+6Iegfm2D6+wul830ced+Tc8wm0vlOxuiWTVB1h4=',
  'js/lib/secp256k1.js': 'sha256-PGNPEqzxCMaxG5UBCDu529Dur92YVcmhEG1I4366M3I=',
  'js/market.js': 'sha256-PT3vtonpDtlkUxSp8wM3HW+eFP7GW99WRyaTddutpa0=',
  'js/mp/arena.js': 'sha256-dbGre7EoJvRT0hUDC0nUtkXm71w54kAoYRoW3Ivw2jw=',
  'js/mp/art.js': 'sha256-Wf6ANBRe+BotGUbDYuUv3JTuO1rdfkOop/eABTXgoIY=',
  'js/mp/board.js': 'sha256-HQt5rEuzjzj84k+c42j0vTzavE4qXZ0mzXlRA82ZuA0=',
  'js/mp/bretter/basis.js': 'sha256-prZIBKcXjUlRAkPAKbrZica47r6fx/E7vjGZ0OS9g3k=',
  'js/mp/bretter/dame.js': 'sha256-dh9TPRBIw8PeLzqRzpKFWstgaHOFL0xuCb/XvuhsbA4=',
  'js/mp/bretter/memory.js': 'sha256-LjMDpqgKbPqMi2P8ING4E/ZLoUti4WFzCqseQvwW7gI=',
  'js/mp/bretter/schach.js': 'sha256-OSpkOgENJqy9+RLjNOZTuTC8doVd6yK9JnxQPsZwsy4=',
  'js/mp/bretter/schiffe.js': 'sha256-SByr4vnP8VwsWvSLRDV1uFH5c1ejwK20VM6XtjgBjEQ=',
  'js/mp/bretter/vier.js': 'sha256-cuxgPj9lgF3sH4lld0jSX7aGXFi7o7y7i0iazpjd1B8=',
  'js/mp/bretter/wiese.js': 'sha256-JIxFBiE3UF2wLh0tAghyl1d78dAk+f9ZaLeIyB+dU2Q=',
  'js/mp/hilfe.js': 'sha256-7FjRsSdK1nKOhRrMmkG5kzta6tcRuMy6t/56DB5B44g=',
  'js/mp/regeln/basis.js': 'sha256-tZl0vc0UcvF6WRKgWdy4qYPoXjzu/jK6dHXSWqqb0so=',
  'js/mp/regeln/dame.js': 'sha256-6Ydx2hMArjo62cLWmagOrVpf2oFLc3BduyL3Jv5D8JY=',
  'js/mp/regeln/memory.js': 'sha256-MGLr8vGwpjNyW2tF41kAa8GVeaqCcQcmh/q50DVz5N4=',
  'js/mp/regeln/schach.js': 'sha256-7pTWSNtkc10ohdJoINgxUTcJ/Bwxh3+omxrvM9RNyuk=',
  'js/mp/regeln/schiffe.js': 'sha256-YSm+NLdV28d+CXxbQBLVYMJCkrFRhQYo6Cu6XfhqZ0Y=',
  'js/mp/regeln/siegel.js': 'sha256-5UITR8eJOKvcJScxq6seqzIx33XP5XTJatM4IwqVtF8=',
  'js/mp/regeln/vier.js': 'sha256-3/A/kS19NCNmI96i7iz8tU10Bj18rGLqdvsJ+FwAJ7w=',
  'js/mp/regeln/wiese.js': 'sha256-J3+6iD73dMjTBD1HxZS1AYhOe3Zs+H8nobEa7xY+lQw=',
  'js/mp/richter.js': 'sha256-G6pE86eb8FdEoFp5e+x/5Zx6e4KO/UyyeJRrcJZ+b1k=',
  'js/mp/rng.js': 'sha256-9jT2gogqCSFUibxnDsNyZhpPEmB1c8efH2tUbUIip94=',
  'js/mp/rules.js': 'sha256-yOojpxBbCKUbTTEjUCZIaLNF+JrfxcWN4p0H1VRwT1I=',
  'js/mp/sha.js': 'sha256-4r4/bNjIAQailg9G/W7NHvtixEPYjQQisdI9dXTP2ME=',
  'js/mp/table.js': 'sha256-FuvafgvWqIPz4wHa2Xn2ZMcdTwk5YgFq4N77vOtTlm0=',
  'js/mp/view.js': 'sha256-ueVK+wXbVWsLvuFBj27SYkWL/BviiC3OJMprcmux9nk=',
  'js/needs.js': 'sha256-06fOE+87OOCDyKnknlzrrNuQOcoRNWEJ4p/xO374UWw=',
  'js/notify.js': 'sha256-liLEl3ok8sAuE8sT+6b5O3a1yNUH/AH7TFRMzpQMzxE=',
  'js/pace.js': 'sha256-HX3Q1+tMs0guEji4SB2WOjkfFO2oETuBc/gDTwHmHSw=',
  'js/pen.js': 'sha256-JcpxPzO0ZQkPYUTYih4iSISuv821pCoSof23uDU78lU=',
  'js/personality.js': 'sha256-cI+ma6KFC75y6xjyXQmSX2Jk5lh99T1iAG5MMB3vcWA=',
  'js/photo.js': 'sha256-+E0fscDHvP4xhCpM3Fp7K9zcroyROckzQYvQeZAhiTA=',
  'js/props.js': 'sha256-3094cBxEpQy1qYkrGXa5Mwf3Rn78fEd1fXk6NLJnjKQ=',
  'js/push.js': 'sha256-yUIXNyBj131VaZ54CCbWCnuZc2u4/4NK2cHba+2pkoo=',
  'js/quatsch.js': 'sha256-YY3tcVRGeTKozthwssOPVFEfJ3olnJjDgS9+2l1t5j8=',
  'js/rewards.js': 'sha256-kz42IQDS+tW4TQpFFrpf9JE9MoQJSQwcctylAbC1+a0=',
  'js/rooms.js': 'sha256-rbXaqPsnw6w6lYZJv+2g27RAiGwqYqa6WNDsGDuQekc=',
  'js/save.js': 'sha256-JbZ2aBeAy1dtysL/KYysQ2JP7YDaArgeBYSC1Yj+iwE=',
  'js/sets.js': 'sha256-2cR/uVAMPmHprvTlFc+nUe8kyse8GULgEBqz9bJPrUM=',
  'js/share.js': 'sha256-otXP39jy1DMOoSOvXbevEHID47gGRYshiGP7wZSVNhQ=',
  'js/sound.js': 'sha256-r7wSziLjizhkLXkGjPISrJtfdHjrJS3X7sUe90RJhS4=',
  'js/stage.js': 'sha256-F0/gHRa3u1zjrTOsh/HH75AO7meVyKW7EMiFrHbHngs=',
  'js/state.js': 'sha256-1vTZU8dnRfhU2SNAGrjbw3xTi/2HMb5v8z5ApOUqA9o=',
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
// Tipp auf eine Mitteilung: die offene App nach vorne holen, sonst neu öffnen, und gleich zum passenden Bereich.
self.addEventListener('notificationclick', event => {
  event.notification.close(); const go = String(event.notification.data?.go || ''), { scope } = self.registration;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => { const open = list.find(c => c.url.startsWith(scope)); if (!open) return self.clients.openWindow(go ? `${scope}#geh=${encodeURIComponent(go)}` : scope); if (go) open.postMessage({ go }); return open.focus(); }));
});
// Mitteilung vom eigenen Server, auch wenn die App geschlossen ist. Das iPhone verlangt, dass jede auch gezeigt wird.
self.addEventListener('push', event => {
  let m; try { m = event.data.json(); } catch { /* leer */ } m ||= {};
  event.waitUntil(self.registration.showNotification(String(m.title || 'Capybande'), { body: wording(m), tag: String(m.tag || 'capybande'), renotify: true, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { go: String(m.go || '') } }));
});
/** Ein älterer Server kennt die neuen Spiele nicht und nennt bei einer Einladung vielleicht ein falsches. Nur mit dem Feld `game` stimmt der Text sicher, sonst steht kein Spiel da. */
function wording({ kind, body, game }) {
  if (kind !== 'einladung' || game) return String(body || 'Deine Capybaras warten auf dich.');
  return `${/^(\S{1,40}) möchte mit dir /.exec(body)?.[1] || 'Ein Freund'} möchte mit dir spielen!`;
}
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
