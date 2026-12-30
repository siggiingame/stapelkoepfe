// Mit Freunden spielen: Freunde einladen, Anfragen beantworten, Partie, Ergebnis.

import { h, ico, sheet, pop, close, toast, bump } from '../ui.js';
import * as T from '../thumbs.js';
import * as S from '../state.js';
import { play, musicMode } from '../sound.js';
import { buzz } from '../haptic.js';
import { write } from '../save.js';
import { gameOpen, holdGame, stopGame } from '../games.js';
import { guestState } from '../friends/book.js';
import { Arena, TIMES } from './arena.js';
import { RULES } from './rules.js';
import { MP_PAY } from '../rewards.js';
import { Field } from './board.js';
import { SEATS, THUMB } from './art.js';

const KEY = 'capybande-partie', SPOT = ['Erster', 'Zweiter', 'Dritter', 'Vierter'], $ = id => document.getElementById(id);
const SAY = { spielt: 'Du spielst gerade schon.', abgelaufen: 'Die Einladung ist schon abgelaufen.', vollertisch: 'Mehr Mitspieler passen nicht dazu.', fremd: 'Dafür müsst ihr erst Freunde sein.' };
export const MODES = {
  aergern: { name: RULES.aergern.name, who: '2 bis 4 Freunde', how: 'Bring deine vier Capys einmal um den Teich und ab ins warme Bad. Mit einer Sechs geht es aus dem Haus. Triffst du ein anderes Capy, muss es zurück nach Hause.', pay: 'Platz 1 bis 4: 300, 150, 100 und 50 Münzen. Zu zweit: 300 und 100.' },
  ttt: { name: RULES.ttt.name, who: '2 Freunde', how: 'Drei gleiche Capys in einer Reihe gewinnen. Eins trägt eine Orange, das andere eine Quietscheente.', pay: 'Gewonnen 50, unentschieden 25, verloren 10 Münzen.' },
};

export class Party {
  constructor(app, friends) {
    Object.assign(this, { app, friends, book: friends.book, net: friends.net }); this.at = null; this.field = null; this.match = null; this.card = null;
    const disk = { load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, save(m) { try { if (m) localStorage.setItem(KEY, JSON.stringify(m)); else localStorage.removeItem(KEY); } catch { /* kein Platz */ } } };
    this.arena = new Arena({ net: this.net, crypt: friends.crypt, book: this.book, disk, look: () => friends.look(), tell: (...news) => this.news(...news) });
  }
  get busy() { return !!this.match; }

  /* ---------- Auswählen und Einladen ---------- */

  show(title, body, opts, at) { sheet(title, body, { ...opts, onclose: () => { if (this.at === at) this.at = null; clearInterval(at.timer); } }); this.at = at; at.draw(); }
  /** Freunde für ein Spiel. Wer online ist, steht oben. */
  open(t) {
    const { arena, book } = this; if (this.match) return; if (!book.name) { this.friends.view.open(); return toast('Such dir zuerst einen Freundesnamen aus.', 'friends', 3000); }
    arena.start(); const box = h('div', { class: 'pets' }), foot = h('div', { class: 'lobby' }), mode = MODES[t], { max } = RULES[t]; let last = '';
    const row = m => {
      const st = arena.state(m.pk), g = arena.lobby?.t === t ? arena.lobby.guests.get(m.pk) : null, left = g?.st === 'offen' ? Math.max(0, Math.ceil((g.ex - Date.now()) / 1000)) : 0, full = arena.lobby?.t === t && [...arena.lobby.guests.values()].filter(q => q.st === 'offen' || q.st === 'ja').length >= max - 1;
      const text = g?.st === 'ja' ? 'ist dabei!' : g?.st === 'offen' ? `Eingeladen, noch ${left} Sekunden` : g?.st === 'nein' ? 'möchte gerade nicht' : g?.st === 'besetzt' ? 'spielt gerade schon' : g?.st === 'weg' ? 'hat nicht geantwortet' : { da: 'Online', spielt: 'Spielt gerade', weg: 'Nicht online' }[st];
      const btn = g?.st === 'ja' ? h('span', { class: 'sent' }, ico('check'), 'Dabei') : g?.st === 'offen' ? h('button', { class: 'btn small pale', onclick: () => { play('tap'); arena.withdraw(m.pk); toast('Einladung zurückgezogen.'); } }, 'Zurückziehen') : h('button', { class: 'btn small green', disabled: full || st === 'spielt', 'aria-label': `${m.name} einladen`, onclick: () => this.ask(m.pk, t) }, ico('send'), 'Einladen');
      return h('div', { class: `petrow mate ${g?.st === 'ja' ? 'on' : ''}` }, face(m.prof, 58), h('div', {}, h('h3', { text: m.name }), h('p', { class: `last state ${g ? '' : st}`, text })), btn);
    };
    const draw = () => {
      const list = [...arena.friends].sort((a, b) => ORDER[arena.state(a.pk)] - ORDER[arena.state(b.pk)] || a.name.localeCompare(b.name, 'de')), lobby = arena.lobby?.t === t ? arena.lobby : null, yes = lobby ? arena.table.length : 0;
      const key = JSON.stringify([list.map(m => [m.pk, m.name, m.profAt, arena.state(m.pk), lobby?.guests.get(m.pk)?.st, lobby?.guests.get(m.pk)?.st === 'offen' ? Math.ceil((lobby.guests.get(m.pk).ex - Date.now()) / 1000) : 0]), yes, this.net.live > 0]); if (key === last) return; last = key;
      box.replaceChildren(...(list.length ? list.map(row) : [h('p', { class: 'note', text: 'Du hast noch keine Freunde. Füg zuerst welche hinzu, dann könnt ihr zusammen spielen.' }), h('button', { class: 'btn', onclick: () => { play('tap'); this.friends.view.open(); } }, ico('friends'), 'Freunde finden')]));
      foot.replaceChildren(...[this.net.live ? null : h('p', { class: 'note offline', text: 'Verbindung wird aufgebaut …' }), max > 2 && yes ? h('button', { class: 'btn green wide', onclick: () => { play('yay'); arena.go(); } }, ico('spiele'), `Los geht’s zu ${['', 'zweit', 'dritt', 'viert'][yes]}!`) : null, max > 2 && yes ? h('p', { class: 'note', text: yes < 3 ? 'Du kannst noch mehr Freunde einladen oder gleich anfangen.' : '' }) : null].filter(Boolean));
    };
    this.show(mode.name, h('div', { class: 'friends mp' }, h('div', { class: 'modehead' }, T.canvas(150, 87, THUMB[t]), h('p', { text: mode.how })), h('p', { class: 'note payline' }, ico('coin'), h('span', { text: mode.pay })), h('h3', { text: 'Wen möchtest du einladen?' }), foot, box), {}, { id: 'lobby', t, draw, timer: setInterval(draw, 1000) });
  }
  ask(pk, t) {
    play('tap'); const m = this.book.mate(pk);
    try { if (this.arena.invite(pk, t)) { toast(`${m.name} ist eingeladen.`, 'send'); this.app.poke?.(m, 'einladung', t); if (this.arena.state(pk) === 'weg') toast(`${m.name} ist gerade nicht online. Die Anfrage gilt eine Minute.`, 'send', 3200); } } catch (e) { play('no'); toast(SAY[e.code] || 'Das hat nicht geklappt.', 'no'); } this.at?.draw();
  }

  /* ---------- Anfragen ---------- */

  /** Die Karte mit der Anfrage liegt über allem, auch über einem laufenden Spiel. */
  ring(q) {
    this.unring(); const m = this.book.mate(q.pk), bar = h('i', {}), box = h('div', { class: 'callcard', role: 'alertdialog', 'aria-label': `Spielanfrage von ${q.name}` }, face(m?.prof, 58), h('p', {}, h('b', { text: q.name }), ` möchte mit dir ${MODES[q.t].name} spielen!`), h('div', { class: 'left' }, bar),
      h('div', { class: 'row' }, h('button', { class: 'btn small pale', onclick: () => this.refuse(q.pk) }, 'Ablehnen'), h('button', { class: 'btn small green', onclick: () => this.join(q.pk) }, 'Annehmen'))), all = Math.max(1000, q.ex - Date.now());
    bar.animate?.([{ width: `${Math.min(100, all / TIMES.invite * 100)}%` }, { width: '0%' }], { duration: all, fill: 'forwards' }); $('toasts').prepend(box); this.card = { box, pk: q.pk };
  }
  unring(pk) { if (this.card && (!pk || this.card.pk === pk)) { this.card.box.remove(); this.card = null; } const [q] = this.arena.asked.values(); if (pk && q && !this.card) this.ring(q); }
  refuse(pk) { play('tap'); this.arena.decline(pk); this.unring(pk); this.app.center.settle(pk); }
  /** Anfrage annehmen. Das Wartefenster ersetzt die Fenster des Minispiels. Ein laufendes eigenes Spiel wird beendet, Punkte bis dahin zählen. */
  async join(pk) {
    play('yay'); const name = this.book.mate(pk)?.name || ''; try { await this.arena.accept(pk); } catch (e) { play('no'); toast(SAY[e.code] || 'Das hat nicht geklappt.'); this.unring(pk); this.app.center.settle(pk); return; }
    const m = this.book.mate(pk); if (m) this.app.poke?.(m, 'zusage'); this.unring(pk); this.app.center.settle(pk); if (this.match || !this.arena.waiting) return; stopGame();
    pop('Gleich geht es los', [h('h2', { text: 'Gleich geht es los!' }), h('div', { class: 'faces' }, T.portrait(h('canvas', {}), S.active(this.app.s), 84, { eyes: 'happy', open: 0.5 }), face(m?.prof, 84)), h('p', { text: `Warte auf ${name} …` }), h('button', { class: 'btn pale', onclick: () => { this.holding = false; this.arena.fell(true); close(); } }, 'Abbrechen')], { locked: true }); this.holding = true;
  }

  /* ---------- Neuigkeiten ---------- */

  news(kind, a, b, c) {
    const { app } = this;
    if (kind === 'lage' || kind === 'gast') { this.at?.draw(); if (kind === 'lage') app.chips?.(); }
    if (kind === 'einladung') { play('star'); buzz('combo'); this.ring(a); app.center.notice({ id: `spiel:${a.pk}`, kind: 'einladung', title: 'Spielanfrage', text: `${a.name} möchte mit dir ${MODES[a.t].name} spielen!`, emoji: '🎲', go: 'spiele', pk: a.pk, ex: a.ex }, { quiet: true }); }
    if (kind === 'einladungweg') { this.unring(a.pk); app.center.settle(a.pk, b === 'abgelaufen' ? 'Verpasste Spielanfrage' : ''); if (b === 'zurückgezogen') toast(`${a.name} hat die Einladung zurückgezogen.`); }
    if (kind === 'zusage') { play('yay'); this.at?.draw(); app.center.notice({ id: `zusage:${a.pk}`, kind: 'zusage', title: `${a.name} ist dabei!`, text: 'Euer Spiel geht los.', emoji: '🎉', go: 'spiele', pk: a.pk }, { quiet: true }); if (RULES[this.arena.lobby.t].max > 2) { toast(`${a.name} ist dabei!`, 'star'); if (this.at?.id !== 'lobby' && !gameOpen()) this.open(this.arena.lobby.t); } }
    if (kind === 'absage') { play('no'); this.at?.draw(); toast(a.st === 'besetzt' ? `${a.name} spielt gerade schon.` : `${a.name} möchte gerade nicht spielen.`); }
    if (kind === 'geplatzt') { if (this.holding) close(); this.holding = false; toast('Die Runde ist leider nicht zustande gekommen.', 'spiele', 3200); }
    if (kind === 'partie') this.begin(a);
    if (a !== this.match) return;
    if (kind === 'los') this.start(a); if (kind === 'zug') this.field?.show(c, b); if (kind === 'puls') this.bar(); if (kind === 'ende') this.over(b); if (kind === 'revanche') this.wishes();
  }

  /* ---------- Die Partie ---------- */

  begin(match) {
    const { app } = this; this.holding = false; this.unring(); stopGame(); this.friends.view.guest?.end(); close(true); this.at = null; for (const m of app.s.inbox) if (m.kind === 'zusage') m.read = true; const again = this.match; this.match = match; this.done = this.told = null; holdGame(true); app.stage.stop(); $('ui').hidden = true; musicMode('game'); this.field?.end();
    const box = h('div', { class: 'mpboard' }), root = $('game'); this.players = h('div', { class: 'mpplayers', 'data-n': match.roster.length }); this.say = h('p', { class: 'mpsay', role: 'status', 'aria-live': 'polite' }); this.act = h('div', { class: 'mpact' });
    root.replaceChildren(h('div', { class: `mpgame ${match.t}` }, h('header', {}, h('button', { class: 'round', 'aria-label': 'Partie verlassen', icon: 'close', onclick: () => this.leaving() }), h('h2', { text: MODES[match.t].name }), h('span', { class: 'pill coins' }, ico('coin'), this.cash = h('span', { text: String(app.s.coins) }))), this.players, box, h('div', { class: 'mpfoot' }, this.say, this.act))); root.hidden = false;
    this.field = new Field(box, match, { move: m => this.play(m), idle: () => this.idle() }); this.field.st = RULES[match.t].start(match.roster.length, 0); this.bar(); clearInterval(this.clock); this.clock = setInterval(() => this.bar(), 1000);
    if (match.back) toast('Willkommen zurück! Eure Partie geht weiter.', 'heart'); else if (again) toast('Neue Runde!', 'spiele');
  }
  start(match) { const st = match.table; if (!match.back) { const me = st.first === match.seat; toast(me ? 'Du fängst an!' : `${match.roster[st.first].n} fängt an.`, 'star'); play('whoosh'); } this.bar(); }
  play(m) { if (this.net.live && this.arena.play(m)) this.bar(); }
  /** Alles ist gezeigt: Jetzt darf man wieder ziehen, oder das Ergebnis kommt. */
  idle() { this.bar(); if (this.done && !this.told) { this.told = true; const { match, done } = this, r = done.r; if (r && (r.draw || r.place === 0)) { play('yay'); this.cheer(); } setTimeout(() => { if (this.match === match) this.result(r); }, match.table.st?.line || match.t === 'aergern' ? 1900 : 1100); } }
  cheer() { const f = this.field; f?.fx.confetti(0, f.w, 0, 90); setTimeout(() => f?.live && f.fx.confetti(0, f.w, 0, 60), 700); buzz('combo'); }

  /** Zeile mit den Mitspielern, wer dran ist und was man tun kann. */
  bar() {
    const { match, arena, field } = this; if (!match || !field) return; const { table, seat } = match, st = field.st, live = table.st, now = !field.busy && live && !table.over, turn = field.busy ? st?.turn : live?.turn, off = !this.net.live;
    const key = JSON.stringify([turn, now, live?.die, live?.tries, live?.out, match.wins, match.roster.map((_, i) => arena.away(match, i)), off, table.ready, st?.pos, table.over]); if (key === this.barKey) return; this.barKey = key; const tiles = match.t === 'ttt';
    if (this.players.childElementCount !== match.roster.length) this.players.replaceChildren(...match.roster.map((p, i) => { const e = h('div', { class: 'seat' }, T.portrait(h('canvas', { 'aria-hidden': 'true' }), p.capy, 46, { open: 0.3 }), h('div', {}, h('b', { text: i === seat ? 'Du' : p.n }), h('small', {}))); e.style.setProperty('--seat', tiles ? ['#ffb02e', '#5cc8f2'][i] : SEATS[i].col); return e; }));
    [...this.players.children].forEach((e, i) => { const gone = live?.out.includes(i), away = arena.away(match, i); e.classList.toggle('turn', i === turn && !table.over); e.classList.toggle('gone', !!gone); e.querySelector('small').textContent = gone ? 'ist weg' : away ? 'verbindet neu …' : tiles ? `${match.wins[i]} ${match.wins[i] === 1 ? 'Sieg' : 'Siege'}` : `${st?.pos?.[i].filter(p => p >= 40).length || 0} von 4 im Bad`; });
    const mine = now && turn === seat, name = match.roster[turn]?.n, wait = now && !mine && arena.away(match, turn);
    this.say.textContent = off ? 'Keine Verbindung. Du wirst automatisch neu verbunden …' : table.over ? '' : !table.ready ? 'Gleich geht es los …' : wait ? `${name} ist gerade nicht verbunden.` : !now ? '' : mine ? (tiles ? 'Du bist dran! Tipp auf ein freies Feld.' : live.die ? `Eine ${live.die}! Tipp auf ein Capy, das hüpft.` : live.tries > 1 ? `Du bist dran! Noch ${live.tries} Versuche für eine Sechs.` : 'Du bist dran! Tipp auf den Würfel.') : `${name} ist dran.`;
    this.act.replaceChildren(...(mine && !tiles && !live.die ? [h('button', { class: 'btn green', onclick: () => this.play('w') }, ico('dice'), 'Würfeln')] : wait ? [h('button', { class: 'btn', onclick: () => { if (arena.skip()) play('tap'); } }, 'Nicht länger warten')] : []));
    if (mine && this.turned !== live.ply) { this.turned = live.ply; if (document.hidden === false && live.ply) buzz('tap'); }
  }
  leaving() {
    const { match } = this; play('tap'); if (!match) return; if (match.table.over || match.table.bad >= 0) return this.exit();
    pop('Aufgeben', [h('h2', { text: 'Wirklich aufgeben?' }), h('p', { text: match.roster.length > 2 ? 'Die anderen spielen ohne dich weiter, und du bekommst keine Münzen.' : 'Dann gewinnt dein Freund, und du bekommst keine Münzen.' }), h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => { close(); if (this.match === match) this.exit(); } }, 'Aufgeben'), h('button', { class: 'btn green', onclick: () => close() }, 'Weiterspielen'))]);
  }
  exit() {
    const { app } = this; this.gone = true; this.arena.leave(); this.gone = false; this.match = null; clearInterval(this.clock); this.field?.end(); this.field = null; this.barKey = ''; const root = $('game'); root.hidden = true; root.replaceChildren(); holdGame(false); $('ui').hidden = false; musicMode('home'); app.gameTab = 'freunde'; app.enter('spiele'); if (app.stage.room !== 'spiele') app.stage.go('spiele'); app.stage.resize(); app.stage.start(); app.refresh(); this.unring('');
  }

  /* ---------- Ergebnis ---------- */

  over(r) { if (!r && this.gone) return; const { app, match } = this; const got = r ? S.payMatch(app.s, { id: match.id, ...r }, Date.now()) : { coins: 0, why: 'nichts' }; write(app.s); this.done = { r, got }; this.cash.textContent = String(app.s.coins); this.field?.settle(); if (!r) { this.told = true; this.result(null); } }
  result(r) {
    const { app, match } = this, { got } = this.done, { table, seat } = match, n = match.roster.length; close(true); this.barKey = ''; this.bar();
    const title = !r ? (table.bad >= 0 ? 'Das passte nicht zusammen' : 'Runde abgebrochen') : r.draw ? 'Unentschieden!' : r.place === 0 ? 'Gewonnen!' : n > 2 ? `Du bist ${SPOT[r.place]}!` : 'Knapp verloren!';
    const text = !r ? (table.bad >= 0 ? 'Die Züge auf den Geräten waren nicht gleich. Diese Partie zählt nicht.' : 'Jemand ist gegangen, bevor es losging.') : r.forfeit ? (n < 3 ? `${match.roster[1 - r.order[0]].n} hat aufgegeben.` : 'Die anderen haben aufgegeben.') : '';
    const why = { schon: 'Diese Partie ist schon gutgeschrieben.', kurz: 'Die Partie war zu kurz für Münzen.', aufgegeben: 'Fürs Aufgeben gibt es keine Münzen.', genug: 'Für heute gab es schon genug Münzen aus Partien mit Freunden. Weiterspielen geht trotzdem.' }[got.why];
    const coins = h('b', { text: '+0' }), cash = h('b', { text: String(app.s.coins - got.coins) }), row = (s, i) => { const p = match.roster[s]; return h('li', { class: s === seat ? 'me' : null }, h('span', { class: 'rank', text: r.draw ? '=' : `${i + 1}.` }), T.portrait(h('canvas', { 'aria-hidden': 'true' }), p.capy, 40, i === 0 || r.draw ? { eyes: 'happy', open: 0.6 } : { open: 0.2 }), h('span', { class: 'who', text: s === seat ? `${p.n} (du)` : p.n }), h('b', {}, ico('coin'), String(r.draw ? MP_PAY[match.t].draw : MP_PAY[match.t][n][i]))); };
    this.more = h('div', { class: 'wish' }); play(r && r.place === 0 && !r.draw ? 'level' : 'yay');
    pop('Ergebnis', [h('h2', { text: title }), text ? h('p', { text }) : null, r && !r.forfeit ? h('ol', { class: 'podium' }, r.order.map(row)) : null, match.t === 'ttt' && r ? h('p', { class: 'note', text: `Heute an diesem Tisch: ${match.roster.map((p, i) => `${i === seat ? 'Du' : p.n} ${match.wins[i]}`).join(', ')}${match.draws ? `, unentschieden ${match.draws}` : ''}` }) : null,
      got.coins ? h('div', { class: 'reward flying' }, ico('coin'), coins) : why ? h('p', { class: 'note', text: why }) : null, h('p', { class: 'balance' }, 'Dein Kontostand: ', ico('coin'), cash), this.more,
      h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: () => { close(); this.exit(); } }, 'Zurück'), this.againBtn = h('button', { class: 'btn green', onclick: () => { play('tap'); this.arena.rematch(); this.wishes(); } }, 'Nochmal spielen'))], { locked: true });
    if (got.coins) this.count(coins, cash, got.coins, app.s.coins); this.wishes();
  }
  /** Zählt die Münzen hoch und lässt welche zum Kontostand fliegen. */
  count(coins, cash, n, total) {
    const t0 = performance.now(), box = coins.parentNode; let shown = 0; for (let i = 0; i < 8; i++) { const e = ico('coin'); e.classList.add('fly'); e.style.setProperty('--i', i); e.style.setProperty('--x', `${(i - 3.5) * 16}px`); box.append(e); }
    const f = t => { if (!coins.isConnected) return; const k = Math.min(1, (t - t0) / 1100), v = Math.round(n * k); if (v !== shown) { if (Math.floor(v / Math.max(1, n / 8)) !== Math.floor(shown / Math.max(1, n / 8))) play('coin'); shown = v; coins.textContent = `+${v}`; cash.textContent = String(total - n + v); } if (k < 1) requestAnimationFrame(f); else bump(coins); }; requestAnimationFrame(f);
  }
  /** Wer möchte noch einmal? */
  wishes() {
    const { match, more } = this; if (!match || !more?.isConnected) return; const list = match.table.sheets.map((x, i) => ({ re: x.re, i, n: match.roster[i].n })).filter(x => x.i !== match.seat), gone = list.filter(x => x.re < 0 || match.table.sheets[x.i].q), want = list.filter(x => x.re > 0), mine = match.table.sheets[match.seat].re > 0, bad = match.table.bad >= 0 || match.table.dead;
    more.replaceChildren(h('p', { class: 'note', text: bad ? '' : gone.length ? `${gone[0].n} ist nicht mehr am Tisch.` : mine ? `Warte auf ${list.filter(x => x.re < 1).map(x => x.n).join(' und ')} …` : want.length ? `${want.map(x => x.n).join(' und ')} möchte noch einmal!` : '' })); this.againBtn.disabled = mine || gone.length > 0 || bad;
  }
}
const ORDER = { da: 0, spielt: 1, weg: 2 };
const face = (p, w) => { const s = p && guestState(p, Date.now()), k = h('canvas', { 'aria-hidden': 'true' }); if (s) T.portrait(k, S.active(s), w, { open: 0.3 }); return k; };
