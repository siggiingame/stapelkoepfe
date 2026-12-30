// Fenster des Freunde-Bereichs: Name aussuchen, Freunde finden, schreiben, schenken.

import { h, ico, money, sheet, pop, close, toast, banner, hush } from '../ui.js';
import * as T from '../thumbs.js';
import * as S from '../state.js';
import { FOOD } from '../food.js';
import { WEAR } from '../wear.js';
import { drawGift } from '../props.js';
import { play } from '../sound.js';
import { write } from '../save.js';
import { gameOpen } from '../games.js';
import { installHint, standalone } from '../install.js';
import { guestState, tidy, LIMIT } from './book.js';
import { visit } from './visit.js';
import { push } from '../push.js';

const PHRASES = ['Hallo!', 'Danke!', 'So süß!', 'Komm mich besuchen!', 'Bis bald!'];
const WAY = ['wird verschickt …', 'abgeschickt', 'angekommen'];
const SAY = {
  netz: () => 'Die Verbindung klappt gerade nicht. Schau nach, ob du Internet hast, und versuch es noch einmal.',
  ich: () => 'Das bist du selbst!',
  fehlt: name => `„${name}“ habe ich nicht gefunden. Ist alles richtig geschrieben?`,
  voll: () => `Mehr als ${LIMIT.mates} Freunde passen nicht auf die Liste.`,
  stau: () => 'Warte kurz, bis deine letzten Nachrichten angekommen sind.',
  genug: () => `Du hast heute schon ${LIMIT.gifts} Geschenke gemacht. Morgen geht es weiter.`,
  fremd: () => 'Dafür müsst ihr erst Freunde sein.',
};
function explain(e, name) { if (e.code === 'name') return e.message; if (SAY[e.code]) return SAY[e.code](name); console.error(e); return 'Das hat gerade nicht geklappt. Versuch es noch einmal.'; }

const rnd = n => Math.floor(Math.random() * n);
/** Vorschlag für einen Freundesnamen, der wahrscheinlich noch frei ist. */
const idea = name => `${tidy(name).replace(/[^a-z0-9äöüß._-]/gi, '').replace(/^[._-]+/, '').slice(0, 12) || 'Capy'}_${10 + rnd(990)}`;
const about = p => `Stufe ${p.l} · ${p.c.length === 1 ? '1 Capybara' : `${p.c.length} Capybaras`}`;
const clock = t => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
function dayName(t) { const d = S.today(t), now = Date.now(); return d === S.today(now) ? 'Heute' : d === S.today(now - 864e5) ? 'Gestern' : new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }); }

/** Was in einem Geschenk steckt. null, wenn diese Version es noch nicht kennt. */
export function thing({ g, w }) { const list = g ? FOOD : WEAR, id = g || w; return Object.prototype.hasOwnProperty.call(list, id) ? { name: list[id].name, art: n => g ? T.foodThumb(id, n) : T.wearThumb(id, n) } : null; }
const parcel = w => T.canvas(w, w, c => { c.translate(w / 2, w * 0.94); c.scale(w / 104, w / 104); drawGift(c, 0, true); });
const face = (p, w) => { const s = guestState(p, Date.now()), k = h('canvas', { 'aria-hidden': 'true' }); if (s) T.portrait(k, S.active(s), w, { open: 0.3 }); return k; };
const field = props => h('input', { class: 'field', type: 'text', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'none', spellcheck: 'false', ...props });
/** Sperrt einen Knopf, solange etwas aus dem Internet geholt wird. */
async function busy(btn, job) { const kids = [...btn.childNodes]; btn.disabled = true; btn.replaceChildren('Einen Moment …'); try { return await job(); } finally { btn.disabled = false; btn.replaceChildren(...kids); } }

export class View {
  constructor(app, book, net) { Object.assign(this, { app, book, net }); this.at = null; this.guest = null; this.wanted = ''; this.turn = 0; this.fresh = new Map(); }

  /** Öffnet ein Fenster, das sich bei Neuigkeiten über `at.draw` selbst auffrischt. */
  show(title, body, opts, at) { sheet(title, body, { ...opts, onclose: () => { if (this.at === at) this.at = null; clearInterval(at.timer); } }); this.at = at; at.draw?.(); }
  refresh() { this.at?.draw?.(); this.guest?.foot(); }

  /** Der Einstieg. `invite` ist ein geteilter Link oder ein Freundesname. */
  open(invite) { if (invite) this.wanted = tidy(invite); if (this.book.name) this.list(); else this.setup(); }

  /* ---------- Freundesname ---------- */

  /** Feld mit Würfel und Fehlermeldung. `take` bekommt den Knopf, den sie sperren kann. */
  namePick(value) {
    const { book, app } = this, input = field({ 'aria-label': 'Dein Freundesname', maxlength: 16, value, enterkeyhint: 'done' }), error = h('p', { class: 'error', role: 'alert', hidden: true }), words = () => [...app.s.capys.map(c => c.name), ...S.NAMES];
    const box = h('div', { class: 'namebox' }, input, h('button', { type: 'button', class: 'round', 'aria-label': 'Anderer Vorschlag', icon: 'dice', onclick: () => { const w = words(); input.value = idea(w[rnd(w.length)]); error.hidden = true; play('tap'); } }));
    const take = async btn => {
      input.blur(); error.hidden = true; const name = tidy(input.value); input.value = name;
      try { await busy(btn, () => book.claim(name)); return true; } catch (e) {
        if (e.code === 'vergeben') { input.value = idea(name.replace(/_\d+$/, '')); error.textContent = `„${name}“ hat schon jemand. Wie wäre es mit diesem hier?`; } else error.textContent = explain(e, name);
        error.hidden = false; play('no'); return false;
      }
    };
    return { input, box, error, take };
  }
  setup() {
    const { app, book, wanted } = this, me = S.active(app.s), f = this.namePick(idea(me.name)), btn = h('button', { class: 'btn green wide' }, 'Diesen Namen nehmen');
    const pals = [{ id: 1, fur: 'honig', outfit: { hat: 'stroh' } }, { id: 0, fur: me.fur, genes: me.genes, form: me.form, outfit: me.outfit }, { id: 2, fur: 'erdbeer', outfit: { neck: 'fliege' } }], apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const show = h('input', { type: 'checkbox', checked: true }), listBox = h('label', { class: 'check' }, show, h('span', { text: 'In der Spielerliste stehen, damit andere mich finden' }));
    const go = async e => { e.preventDefault(); if (btn.disabled || !await f.take(btn)) return; book.listAnswered(); if (show.checked) book.listMe(true).catch(() => {}); play('yay'); toast(`Geschafft! Du heißt jetzt ${book.name}.`, 'friends', 3000); if (form.isConnected) this.list(); };
    const form = h('form', { class: 'setup', novalidate: true, onsubmit: go }, T.group(pals, 0, 250, 128),
      h('p', { text: wanted ? `Gleich geht es zu „${wanted}“! Such dir vorher einen eigenen Freundesnamen aus.` : 'Besucht euch, schreibt euch und macht euch Geschenke. Such dir einen Freundesnamen aus, damit dich andere finden.' }),
      f.box, f.error, h('p', { class: 'note', text: 'Nimm lieber nicht deinen echten Namen.' }), listBox, btn,
      apple && installHint() && !standalone() && h('p', { class: 'note', text: 'Tipp: Leg Capybande erst als App auf den Home-Bildschirm. Name und Freunde aus Safari sind dort sonst nicht dabei.' }),
      h('button', { type: 'button', class: 'link', onclick: () => this.privacy(() => this.setup()) }, 'Was wird dabei gespeichert?'));
    this.show('Freunde', form, {}, { id: 'setup' });
  }
  privacy(back) {
    pop('Was wird gespeichert?', [h('h2', { text: 'Was wird gespeichert?' }), h('ul', { class: 'facts' }, [
      'Dein Freundesname, deine Capybaras und deine Post liegen verschlüsselt auf mehreren freien Servern im Internet.',
      'Deine Capybaras sieht jeder, der deinen Freundesnamen kennt.',
      'Stehst du in der Spielerliste, sieht jeder deinen Freundesnamen und deine Stufe. Das kannst du unter „Alle Spieler“ abschalten.',
      'Nachrichten und Geschenke könnt nur ihr beide lesen. Schreiben können dir nur Freunde, die du angenommen hast.',
      'Die Server gehören fremden Leuten. Wie bei jeder Webseite sehen sie deine Internetadresse. Dass alles immer klappt, ist nicht sicher.',
      'Freunde sehen, ob du gerade online bist oder spielst. Spielanfragen und Spielzüge kann nur lesen, wer am Tisch sitzt.',
      'Dein Name und deine Freunde gehören zu diesem Gerät. Löschst du die App, sind sie weg.',
    ].map(text => h('li', { text }))), h('button', { class: 'btn green', onclick: back }, 'Verstanden')]);
  }
  rename() {
    const { book } = this, f = this.namePick(book.name), btn = h('button', { class: 'btn green' }, 'Ändern'), back = () => this.list();
    pop('Name ändern', [h('h2', { text: 'Neuer Freundesname' }), h('form', { class: 'setup', novalidate: true, onsubmit: async e => { e.preventDefault(); if (btn.disabled) return; if (tidy(f.input.value) === book.name) return back(); if (await f.take(btn)) { play('star'); toast(`Du heißt jetzt ${book.name}.`, 'friends'); if (btn.isConnected) back(); } } },
      f.box, f.error, h('p', { class: 'note', text: 'Deine Freunde behältst du. Der alte Name wird wieder frei.' }), h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn pale', onclick: back }, 'Zurück'), btn))]);
  }
  leave() {
    const { book } = this, btn = h('button', { class: 'btn' }, 'Abschalten'), error = h('p', { class: 'error', role: 'alert', hidden: true });
    btn.addEventListener('click', async () => { error.hidden = true; try { this.regain(await busy(btn, () => book.leave())); if (btn.isConnected) close(); toast('Freunde ist abgeschaltet.'); } catch (e) { error.textContent = explain(e); error.hidden = false; play('no'); } });
    pop('Freunde abschalten', [h('h2', { text: 'Freunde abschalten?' }), h('p', { text: 'Dein Freundesname, deine Freunde und eure Nachrichten sind dann weg. Deine Capybaras behältst du.' }), error, h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: () => this.list() }, 'Lieber nicht'), btn)]);
  }
  /** Verschickt den eigenen Namen über das Teilen-Menü des Telefons, sonst über die Zwischenablage. */
  async share() {
    const { name } = this.book, url = `${location.origin}${location.pathname}#freund=${encodeURIComponent(name)}`, text = `Besuch meine Capybaras in Capybande! Mein Freundesname ist ${name}`; play('tap');
    if (navigator.share) { try { await navigator.share({ title: 'Capybande', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); toast('Einladung kopiert. Füg sie in eine Nachricht ein.', 'share', 3200); } catch { toast(`Sag deinen Freunden einfach deinen Namen: ${name}`, 'friends', 3600); }
  }

  /* ---------- Freundeliste ---------- */

  list() {
    const { book, net } = this, input = field({ 'aria-label': 'Freundesname suchen', placeholder: 'Freundesname', maxlength: 200, enterkeyhint: 'search' }), hits = h('div', { class: 'hits', 'aria-live': 'polite' }), asks = h('div', { class: 'pets' }), list = h('div', { class: 'pets' }), born = Date.now();
    const off = h('p', { class: 'note offline', hidden: true, text: 'Keine Verbindung. Deine Post geht raus, sobald du wieder Internet hast.' }); let found = [];
    const cards = () => found.map(x => this.card(x, found.length > 1));
    const search = async text => {
      const name = tidy(text); if (!name) return input.focus(); input.blur(); const mine = ++this.turn; found = []; hits.replaceChildren(h('p', { class: 'note', text: `„${name}“ wird gesucht …` }));
      try { const x = await book.find(name); if (mine !== this.turn) return; found = x; hits.replaceChildren(...cards()); play('star'); hits.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); } catch (e) { if (mine === this.turn) { hits.replaceChildren(h('p', { class: 'error', role: 'alert', text: explain(e, name) })); play('no'); } }
    };
    const draw = () => {
      if (!book.name) return; me.textContent = book.name; if (found.length) hits.replaceChildren(...cards());
      asks.replaceChildren(...book.asks.map(x => this.askRow(x))); const { mates } = book; list.replaceChildren(...(mates.length ? mates.map(m => this.mateRow(m)) : book.asks.length ? [] : [h('p', { class: 'note', text: 'Noch keine Freunde. Sag deinen Namen weiter, oder gib oben den Namen eines Freundes ein.' })]));
    };
    const me = h('b', {}), at = { id: 'list', draw, timer: setInterval(() => { off.hidden = net.live > 0 || Date.now() - born < 5000; }, 1000) };
    this.show('Freunde', h('div', { class: 'friends' },
      h('div', { class: 'mine' }, h('span', {}, h('small', { text: 'Du heißt hier' }), me), h('button', { class: 'btn small pale', onclick: () => this.share() }, ico('share'), 'Einladen')),
      h('form', { class: 'seek', novalidate: true, onsubmit: e => { e.preventDefault(); search(input.value); } }, input, h('button', { class: 'btn small', 'aria-label': 'Suchen' }, ico('search'), h('span', { text: 'Suchen' }))),
      h('button', { class: 'btn wide blue allplayers', onclick: () => { play('tap'); this.players(); } }, ico('friends'), 'Alle Spieler'),
      hits, off, asks, list,
      h('div', { class: 'links' }, h('button', { class: 'link', onclick: () => this.rename() }, 'Name ändern'), h('button', { class: 'link', onclick: () => this.privacy(() => this.list()) }, 'Was wird gespeichert?'), h('button', { class: 'link', onclick: () => this.leave() }, 'Freunde abschalten'))), {}, at);
    if (this.wanted) { const w = this.wanted; this.wanted = ''; input.value = w; search(w); }
    else if (book.askList) this.askList();
  }
  /** Einmalige Frage an alle, die schon einen Namen hatten, bevor es die Spielerliste gab. */
  askList() {
    const { book } = this; book.listAnswered(); const back = () => this.list();
    pop('Spielerliste', [h('h2', { text: 'In die Spielerliste?' }), h('p', { text: `Unter „Alle Spieler“ sehen alle, wer mitmacht. Dort stünden nur dein Freundesname ${book.name} und deine Stufe. Du kannst es jederzeit wieder abschalten.` }),
      h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: () => { play('tap'); back(); } }, 'Lieber nicht'), h('button', { class: 'btn green', onclick: () => { play('yay'); book.listMe(true).then(() => toast('Du stehst jetzt in der Spielerliste.', 'friends', 2600)).catch(e => toast(explain(e), 'friends', 3000)); back(); } }, 'Ja, eintragen'))]);
  }
  /** Alle Spieler aus der öffentlichen Spielerliste. Antippen sucht den Namen wie von Hand. */
  players() {
    const { book } = this, rows = h('div', { class: 'players', 'aria-live': 'polite' }, h('p', { class: 'note', text: 'Die Spielerliste wird geladen …' })), mine = h('input', { type: 'checkbox', checked: book.listed });
    mine.addEventListener('change', async () => { const on = mine.checked; mine.disabled = true; try { await book.listMe(on); toast(on ? 'Du stehst jetzt in der Spielerliste.' : 'Du stehst nicht mehr in der Spielerliste.', 'friends', 2600); } catch (e) { mine.checked = !on; toast(explain(e), 'friends', 3000); } mine.disabled = false; });
    const open = name => { play('tap'); this.wanted = name; this.list(); };
    this.show('Alle Spieler', h('div', { class: 'friends' },
      h('label', { class: 'check mine' }, mine, h('span', { text: `Ich (${book.name}) stehe in der Liste` })),
      h('p', { class: 'note', text: 'Hier stehen alle, die mitmachen, die neuesten zuerst. Tipp auf einen Namen, um die Bande zu sehen und eine Anfrage zu schicken.' }),
      rows, h('button', { class: 'btn pale wide', onclick: () => { play('tap'); this.list(); } }, 'Zurück zu den Freunden')), {}, { id: 'players' });
    book.players().then(list => {
      if (!rows.isConnected) return; const mates = new Set(book.mates.map(m => m.pk));
      rows.replaceChildren(...(list.length ? list.map(x => h('button', { class: 'player', onclick: () => open(x.name) }, h('b', { text: x.name }), h('small', { text: `Stufe ${x.level}${mates.has(x.pk) ? ' · Freund' : ''}` }), ico('paw'))) : [h('p', { class: 'note', text: 'Noch steht niemand in der Liste. Sag deinen Freunden, sie sollen sich unter „Alle Spieler“ eintragen.' })]));
    }).catch(e => { if (rows.isConnected) rows.replaceChildren(h('p', { class: 'error', role: 'alert', text: explain(e) })); });
  }
  /** Gefundener Spieler als Postkarte. */
  card(x, many) {
    const { book } = this, m = book.mate(x.pk), st = m?.st === 'weg' ? '' : m?.st || (book.asks.some(a => a.pk === x.pk) ? 'fragt' : ''), s = guestState(x.prof, Date.now());
    const more = st === 'ok' ? h('button', { class: 'btn small', onclick: () => this.chat(x.pk, () => this.list()) }, ico('chat'), 'Nachricht') : st === 'ask' ? h('span', { class: 'sent' }, ico('check'), 'Angefragt') : h('button', { class: 'btn small green', onclick: () => this.add(x) }, ico('plus'), st === 'fragt' ? 'Annehmen' : 'Hinzufügen');
    return h('div', { class: 'hit' }, T.postcard(s, 330, 150), h('div', { class: 'about' }, h('h3', { text: x.name }), h('span', { text: many ? `${about(x.prof)}. Den Namen gibt es mehrmals.` : about(x.prof) })), h('div', { class: 'row' }, h('button', { class: 'btn small blue', onclick: () => this.visit(x) }, ico('paw'), 'Besuchen'), more));
  }
  add(x) {
    const asked = this.book.asks.some(a => a.pk === x.pk);
    try { this.book.add(x); push.knock(x.prof?.kn, this.book.name); } catch (e) { play('no'); toast(explain(e)); return false; }
    play('yay'); toast(asked ? `${x.name} und du seid jetzt Freunde!` : `Anfrage verschickt! Sobald ${x.name} annimmt, könnt ihr euch schreiben.`, 'friends', 3400); return true;
  }
  askRow(x) {
    return h('div', { class: 'petrow mate ask' }, face(x.prof, 58), h('button', { class: 'pick', 'aria-label': `${x.name} besuchen`, onclick: () => this.visit(x) }), h('div', {}, h('h3', { text: x.name }), h('p', { text: 'möchte mit dir befreundet sein' }), x.twin && h('p', { class: 'error', text: 'Achtung: Diesen Namen gibt es mehrmals. Frag nach, ob die Anfrage echt ist.' })),
      h('div', { class: 'row' }, h('button', { class: 'btn small pale', onclick: () => { this.book.decline(x.pk); play('pop'); } }, 'Nein'), h('button', { class: 'btn small green', onclick: () => this.add(x) }, 'Annehmen')));
  }
  mateRow(m) {
    const n = m.fresh; return h('div', { class: `petrow mate${n ? ' on' : ''}` }, face(m.prof, 58), h('button', { class: 'pick', 'aria-label': `${m.name} besuchen`, onclick: () => this.visit(m) }), h('div', {}, h('h3', { text: m.name }), h('p', { class: 'last', text: this.summary(m) })),
      h('button', { class: 'round', 'aria-label': `Nachrichten mit ${m.name}${n ? `, ${n} neu` : ''}`, onclick: () => { play('tap'); this.chat(m.pk, () => this.list()); } }, ico('chat'), n ? h('span', { class: 'badge new', text: n }) : null));
  }
  summary(m) {
    if (m.st === 'ask') return 'Anfrage verschickt'; if (m.st === 'bye') return 'Nicht mehr befreundet'; const q = m.chat[m.chat.length - 1]; if (!q) return about(m.prof);
    if (q.x) return q.me ? `Du: ${q.x}` : q.x; if (q.v) return q.me ? `Du hast ${q.v} gestreichelt` : `Hat ${q.v} gestreichelt`; return q.me ? 'Du hast etwas geschenkt' : q.open ? 'Hat dir etwas geschenkt' : 'Ein Geschenk wartet auf dich!';
  }

  /* ---------- Nachrichten ---------- */

  chat(pk, back) {
    const { book, net } = this; let m = book.mate(pk), state = '', drawing = false, first = true; if (!m) return; hush();
    const talk = h('div', { class: 'talk', role: 'log', 'aria-label': 'Nachrichten', tabindex: '0' }), foot = h('div', { class: 'foot' }), name = h('h2', {}), here = () => this.chat(pk, back);
    const send = text => { try { if (book.say(pk, text)) { play('pop'); this.app.poke(book.mate(pk), 'post'); } return true; } catch (e) { play('no'); toast(explain(e)); return false; } };
    const form = () => {
      const input = field({ 'aria-label': `Nachricht an ${m.name}`, placeholder: 'Nachricht', maxlength: LIMIT.text, enterkeyhint: 'send', autocapitalize: 'sentences', autocorrect: 'on', spellcheck: 'true' }), stay = e => e.preventDefault();
      return [h('div', { class: 'phrases' }, PHRASES.map(t => h('button', { class: 'chip', onclick: () => send(t) }, t))), h('form', { class: 'write', novalidate: true, onsubmit: e => { e.preventDefault(); if (input.value.trim() && send(input.value)) input.value = ''; } },
        h('button', { type: 'button', class: 'round', 'aria-label': 'Geschenk machen', icon: 'gift', onclick: () => { play('tap'); this.presents(pk, here); } }), input, h('button', { class: 'round go', 'aria-label': 'Abschicken', icon: 'send', onmousedown: stay }))];
    };
    const ended = (text, label) => h('div', { class: 'ended' }, h('p', { text }), h('button', { class: 'btn small pale', onclick: () => { this.regain(book.remove(pk)); play('pop'); (back || close)(); } }, label));
    const draw = () => {
      m = book.mate(pk); if (drawing) return; if (!m || m.st === 'weg') return close(); drawing = true; if (m.fresh) { if (!first) play('pop'); book.read(pk); }
      const low = first || talk.scrollHeight - talk.scrollTop - talk.clientHeight < 120, out = []; let day = ''; name.textContent = m.name;
      for (const q of m.chat) { const d = dayName(q.t); if (d !== day) out.push(h('p', { class: 'day', text: day = d })); out.push(this.bubble(m, q, here)); }
      const own = m.chat.filter(q => q.me); if (own.length && m.st === 'ok') { const q = own[own.length - 1], w = book.way(m, q); if (m.chat.indexOf(q) === m.chat.length - 1 || w < 2) out.push(h('p', { class: 'way', text: w || net.live ? WAY[w] : 'wartet auf Internet' })); }
      if (!out.length) out.push(h('p', { class: 'note', text: m.st === 'ok' ? `Schreib ${m.name} etwas Nettes!` : '' }));
      talk.replaceChildren(...out); if (state !== m.st) { state = m.st; foot.replaceChildren(...(m.st === 'ok' ? form() : [m.st === 'ask' ? ended(`Sobald ${m.name} deine Anfrage annimmt, könnt ihr euch schreiben und beschenken.`, 'Anfrage zurückziehen') : ended(`${m.name} hat die Freundschaft beendet.`, 'Aus der Liste nehmen')])); }
      if (low) talk.scrollTop = talk.scrollHeight; first = drawing = false;
    };
    const head = [back && h('button', { class: 'round', 'aria-label': 'Zurück', icon: 'back', onclick: () => { play('tap'); back(); } }), h('button', { class: 'person', 'aria-label': `Mehr zu ${m.name}`, onclick: () => { play('tap'); this.person(pk, here); } }, face(m.prof, 40), name), !this.guest && h('button', { class: 'round', 'aria-label': `${m.name} besuchen`, icon: 'paw', onclick: () => this.visit(m) }), h('button', { class: 'round', 'aria-label': 'Schließen', icon: 'close', onclick: () => close() })];
    this.show(m.name, [talk, foot], { cls: 'chat', head }, { id: 'chat', pk, draw });
  }
  bubble(m, q, here) {
    if (q.v) return h('p', { class: 'day', text: q.me ? `Du hast ${q.v} gestreichelt.` : `${m.name} hat ${q.v} gestreichelt.` });
    const cls = `bubble${q.me ? ' me' : ''}`, time = h('small', { text: clock(q.t) }); if (q.x) return h('div', { class: cls }, h('span', { text: q.x }), time);
    const t = thing(q); if (q.me || q.open) return h('div', { class: `${cls} got` }, t?.art(52), h('span', { text: q.me ? `${t?.name || 'Etwas'} verschenkt` : t?.name || 'Geschenk' }), time);
    return h('div', { class: `${cls} got` }, parcel(58), h('span', { text: 'Ein Geschenk für dich!' }), h('button', { class: 'btn small green', onclick: () => this.unpack(m.pk, q.i, here) }, 'Auspacken'));
  }
  /** Alles über einen Freund, mit Verabschieden. */
  person(pk, back) {
    const m = this.book.mate(pk); if (!m) return; const s = guestState(m.prof, Date.now());
    pop(m.name, [h('div', { class: 'hit' }, T.postcard(s, 330, 150)), h('h2', { text: m.name }), h('p', { text: about(m.prof) }), h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: back }, 'Zurück'), !this.guest && h('button', { class: 'btn blue', onclick: () => this.visit(m) }, ico('paw'), 'Besuchen')), h('button', { class: 'link', onclick: () => this.part(pk, back) }, 'Freund entfernen')]);
  }
  part(pk, back) {
    const m = this.book.mate(pk);
    pop('Freund entfernen', [h('h2', { text: `${m.name} entfernen?` }), h('p', { text: 'Ihr könnt euch dann nicht mehr schreiben, und eure Nachrichten sind weg.' }), h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: back }, 'Lieber nicht'), h('button', { class: 'btn', onclick: () => { this.regain(this.book.remove(pk)); push.renew().then(() => this.app.plan(true)); play('pop'); toast(`${m.name} ist nicht mehr auf deiner Liste.`); if (this.guest) close(); else this.list(); } }, 'Entfernen'))]);
  }

  /* ---------- Geschenke ---------- */

  presents(pk, back) {
    const { app, book } = this, m = book.mate(pk), s = app.s, food = Object.keys(FOOD).filter(id => s.pantry[id] > 0), wear = S.giftShop(Date.now());
    const cell = (kind, id, name, art, n, price) => h('button', { class: 'good', onclick: () => { play('tap'); this.wrap(pk, kind, id, () => this.presents(pk, back), back); } }, art, h('b', {}, name), n && h('span', { class: 'badge', text: n }), price && money(price));
    this.show(`Geschenk für ${m.name}`, h('div', { class: 'friends' }, h('h3', { text: 'Aus der Küche' }), food.length ? h('div', { class: 'goods' }, food.map(id => cell('food', id, FOOD[id].name, T.foodThumb(id, 62), s.pantry[id]))) : h('p', { class: 'note', text: 'Deine Küche ist leer.' }),
      h('h3', { text: 'Aus dem Tagesladen' }), h('p', { class: 'note', text: 'Normale und seltene Teile aus dem heutigen Laden, zum vollen Preis. Sie gehen direkt an deinen Freund.' }), h('div', { class: 'goods' }, wear.map(o => cell('wear', o.id, WEAR[o.id].name, T.wearThumb(o.id, 62), null, o.price)))), { back }, { id: 'presents' });
  }
  wrap(pk, kind, id, again, back) {
    const { app, book } = this, m = book.mate(pk), t = thing({ [kind === 'food' ? 'g' : 'w']: id });
    const go = () => {
      if (kind === 'food' && !(app.s.pantry[id] > 0)) return again();
      const paid = kind === 'wear' ? S.payGift(app.s, id, Date.now()) : null;
      if (paid && !paid.ok) { play('no'); return toast(paid.why === 'münzen' ? `Dir fehlen noch ${paid.missing} Münzen.` : 'Das gibt es heute nicht mehr im Laden.', 'coin', 2600); }
      try { book.give(pk, kind, id); this.app.poke(book.mate(pk), 'post'); } catch (e) { if (paid) app.s.coins += paid.price; play('no'); toast(explain(e), null, 3200); return; }
      if (kind === 'food') S.giveAway(app.s, kind, id); write(app.s); app.refresh(); play('whoosh'); toast(`${t.name} ist unterwegs zu ${m.name}!`, 'gift', 2600); (back || close)();
    };
    pop('Verschenken', [h('h2', { text: `${t.name} verschenken?` }), h('div', { class: 'row' }, t.art(104)), h('p', { text: kind === 'food' ? `${m.name} findet das Päckchen auf der eigenen Wiese.` : `Das kostet ${S.giftShop(Date.now()).find(o => o.id === id)?.price ?? ''} Münzen und geht direkt an ${m.name}.` }), h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: again }, 'Zurück'), h('button', { class: 'btn green', onclick: go }, ico('gift'), 'Schenken'))]);
  }
  /** Packt ein Geschenk aus. Ohne Angabe das älteste. */
  unpack(pk, i, back) {
    const { app, book } = this; if (!pk) { const x = book.gifts.find(g => thing(g.q)); if (!x) return; pk = x.m.pk; i = x.q.i; }
    const m = book.mate(pk), q = m?.chat.find(e => e.i === i && !e.me), t = q && thing(q); if (!q) return; let got = null;
    if (!book.unwrap(pk, i, (kind, id) => { got = S.receive(app.s, kind, id); if (got) write(app.s); return got; })) { if (!t) toast('Dieses Geschenk ist noch zu neu für deine App. Öffne sie später noch einmal mit Internet.', 'gift', 3600); return; }
    hush(); play('yay'); app.party(); const end = () => { if (back) back(); else close(); };
    pop('Geschenk', [h('h2', { text: `Von ${m.name}` }), h('div', { class: 'row' }, t.art(112)), h('p', { text: got.coins ? `${t.name}! Davon hast du schon genug, deshalb gibt es Münzen.` : `${t.name}! ${q.g ? 'Wartet in der Küche auf euch.' : 'Hängt jetzt in deinem Schrank.'}` }), got.coins ? h('div', { class: 'reward' }, ico('coin'), `+${got.coins}`) : null,
      h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: end }, 'Schön!'), m.st === 'ok' && h('button', { class: 'btn green', onclick: () => { try { book.say(pk, `Danke für dein Geschenk (${t.name})!`); this.app.poke(book.mate(pk), 'post'); toast('Dein Dankeschön ist unterwegs.', 'heart'); } catch (e) { toast(explain(e)); } end(); } }, 'Danke sagen'))], { onclose: () => { if (got.coins) { play('coin'); app.pay(); } app.refresh(); app.save(); } });
  }
  /** Geschenke, die nicht ankamen oder nicht ausgepackt wurden, landen bei mir. */
  regain(list) { const { app } = this; let n = 0; for (const q of list || []) if (S.receive(app.s, q.g ? 'food' : 'wear', q.g || q.w)) n++; if (n) { write(app.s); app.refresh(); } return n; }

  /* ---------- Besuch ---------- */

  visit(x) {
    const { app, book } = this, pk = x.pk; play('tap'); close(true); this.guest?.end(); const m = () => { const q = book.mate(pk); return q?.st === 'weg' ? null : q; };
    const foot = () => {
      const q = m(), asks = book.asks.some(a => a.pk === pk); if (q?.st === 'ok') return [h('button', { class: 'btn', onclick: () => { play('tap'); this.chat(pk); } }, ico('chat'), 'Nachricht', q.fresh ? h('span', { class: 'badge new', text: q.fresh }) : null), h('button', { class: 'btn green', onclick: () => { play('tap'); this.presents(pk); } }, ico('gift'), 'Geschenk')];
      if (q?.st === 'ask') return [h('span', { class: 'sent' }, ico('check'), 'Anfrage verschickt')]; if (q) return []; return [h('button', { class: 'btn green', onclick: () => this.add(x) }, ico('plus'), asks ? 'Anfrage annehmen' : 'Als Freund hinzufügen')];
    };
    const guest = this.guest = visit(app, m()?.prof || x.prof, x.name, { foot, petted: name => { if (book.visited(pk, name)) { app.earn(5); toast(`${name} freut sich über deinen Besuch! +5 Münzen`, 'heart', 2800); } }, quit: () => { if (this.guest === guest) this.guest = null; app.home(); } }); guest.pk = pk; guest.foot();
  }

  /* ---------- Neuigkeiten ---------- */

  news(kind, m, list = []) {
    if (kind === 'profile' && this.guest?.pk === m.pk) this.guest.update(m.prof); this.refresh(); this.app.news();
    if (kind === 'ask') this.shout(`${m.name} möchte dein Freund sein`, 'Nimm die Anfrage an, dann könnt ihr euch schreiben und zusammen spielen.', 'friends', 'star', { id: `anfrage:${m.pk}`, kind: 'freund', go: 'freunde', pk: m.pk, emoji: '💛' });
    if (kind === 'friend') this.shout(`${m.name} ist jetzt dein Freund!`, 'Ihr könnt euch schreiben, beschenken und zusammen spielen.', 'friends', 'yay', { id: `freund:${m.pk}`, kind: 'freund', go: `freunde:${m.pk}`, pk: m.pk, emoji: '💛' });
    if (kind === 'bye') { const n = this.regain(list); this.shout(`${m.name} ist nicht mehr dein Freund`, n ? 'Dein Geschenk ist wieder bei dir.' : 'Eure Nachrichten kannst du noch lesen.', 'friends', 'no'); }
    if (kind === 'clock' && !this.warned) { this.warned = true; toast('Die Uhr auf deinem Gerät geht falsch. Stell sie richtig, sonst kommt deine Post nicht an.', null, 5000); }
    if (kind === 'post' && !(this.at?.id === 'chat' && this.at.pk === m.pk)) { if (!this.fresh.size) setTimeout(() => this.deliver(), 500); this.fresh.set(m, [...(this.fresh.get(m) || []), ...list]); }
  }
  /** Meldung oben in der App. Ist die App gerade im Hintergrund, kommt sie zusätzlich als Mitteilung aufs Handy. */
  /** Meldet etwas. Mit `note` kommt es auch in die Mitteilungszentrale. */
  shout(title, text, sym, sound, note) { if (note) return this.app.center.notice({ title, text, ...note }, { sym, sound }); if (!gameOpen()) banner(title, text, sym, () => play(sound)); }
  /** Meldet Post gesammelt, damit nach einer langen Pause nicht eine Meldung nach der anderen kommt. */
  deliver() {
    const all = [...this.fresh]; this.fresh.clear(); const post = all.filter(([, l]) => l.some(q => !q.v)); for (const [m, l] of all) if (!l.some(q => !q.v) && !gameOpen()) toast(`${m.name} hat ${l[l.length - 1].v} gestreichelt.`, 'heart', 2800);
    if (!post.length) return; if (post.length > 1) { for (const [m, l] of post.slice(1)) this.app.center.notice({ id: `post:${m.pk}`, kind: 'post', title: `Post von ${m.name}`, text: l.some(q => q.g || q.w) ? 'Ein Geschenk steht auf deiner Wiese.' : [...l].reverse().find(q => q.x)?.x || '', go: `freunde:${m.pk}`, pk: m.pk, emoji: '💌' }, { quiet: true }); }
    if (post.length > 1) return this.shout('Du hast Post!', `Von ${post.slice(0, 2).map(([m]) => m.name).join(', ')}${post.length > 2 ? ' und anderen' : ''}`, 'chat', 'star', { id: `post:${post[0][0].pk}`, kind: 'post', go: `freunde:${post[0][0].pk}`, pk: post[0][0].pk, emoji: '💌' });
    const [[m, l]] = post, gift = l.some(q => q.g || q.w), text = [...l].reverse().find(q => q.x)?.x || ''; this.shout(gift ? `Geschenk von ${m.name}!` : `Post von ${m.name}`, gift ? 'Es steht auf deiner Wiese.' : [...text].length > 60 ? `${[...text].slice(0, 58).join('')} …` : text, gift ? 'gift' : 'chat', 'star', { id: `post:${m.pk}`, kind: 'post', go: `freunde:${m.pk}`, pk: m.pk, emoji: gift ? '🎁' : '💌' });
  }
}
