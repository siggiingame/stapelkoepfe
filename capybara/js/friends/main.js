// Verbindet den Freunde-Bereich mit dem Spiel. Wird erst geladen, wenn er gebraucht wird.
// Solange kein Freundesname gewählt ist, geht nichts ins Internet.

import * as crypt from './crypt.js';
import { Net } from './net.js';
import { Book, profileOf } from './book.js';
import { View, thing } from './view.js';

const KEY = 'capybande-freunde';

export function start(app) {
  const disk = { load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, save(b) { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* kein Platz */ } } };
  let first = '', leaving = 0; const upd = () => { first = book.gifts.find(g => thing(g.q))?.m.name || ''; };
  const net = new Net(), book = new Book({ net, crypt, disk, snapshot: name => profileOf(app.s, name), tell: (...news) => { upd(); view.news(...news); } }), view = new View(app, book, net);
  const on = () => { clearTimeout(leaving); if (book.name && app.s.capys.length && !document.hidden) book.start(); };
  addEventListener('online', on);
  // Ist das Spiel zweimal offen, übernimmt das andere Fenster, was hier gespeichert wurde.
  addEventListener('storage', e => { if (e.key === KEY) { book.reload(); upd(); view.refresh(); app.news(); } });
  upd(); on();
  return {
    get name() { return book.name; }, get count() { return book.count; }, get visiting() { return !!view.guest; }, book, net, view,
    open: invite => view.open(invite), openGift: () => view.unpack(),
    /** Von wem das nächste Päckchen auf der Wiese ist. */
    parcel: () => first,
    peek() { if (app.s.capys.length) book.peek(); },
    show: on,
    /** Die App ist nicht mehr zu sehen. Was noch raus muss, bekommt ein paar Sekunden. */
    hide() { if (!book.name) return; if (app.s.capys.length) book.peek(true); clearTimeout(leaving); leaving = setTimeout(() => { if (document.hidden) book.stop(); }, 120000); },
  };
}
