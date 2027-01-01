// Mit Freunden spielen: Freunde einladen, Anfragen beantworten, Partie, Ergebnis.

import { h, ico, sheet, pop, close, toast, bump, banner, dialogOpen } from '../ui.js';
import * as T from '../thumbs.js';
import * as S from '../state.js';
import { play, musicMode } from '../sound.js';
import { buzz } from '../haptic.js';
import { write } from '../save.js';
import { gameOpen, holdGame, stopGame } from '../games.js';
import { guestState } from '../friends/book.js';
import { Arena, TIMES } from './arena.js';
import { RULES } from './rules.js';
import { ASK, YES, NO, CLAIM } from './regeln/basis.js';
import { richter } from './richter.js';
import { MP_LEAST, mpPay } from '../rewards.js';
import { BOARDS, MODES, payTable, showGuide } from './hilfe.js';
import { drawCapy } from '../capy.js';
import { E, P, ink, at } from '../pen.js';
import { Field } from './board.js';
import { SEATS } from './art.js';
export { MODES };

const KEY = 'capybande-partie', KEYS = 'capybande-partien', SPOT = ['Erster', 'Zweiter', 'Dritter', 'Vierter'], $ = id => document.getElementById(id);
const SAY = { spielt: 'Du spielst gerade schon.', abgelaufen: 'Die Einladung ist schon abgelaufen.', vollertisch: 'Mehr Mitspieler passen nicht dazu.', fremd: 'Dafür müsst ihr erst Freunde sein.', zuviele: 'Zehn Partien gleichzeitig sind genug. Spiel erst eine zu Ende.', auswahl: 'Diese Auswahl gibt es nicht.' };
const duel = t => !!RULES[t]?.parked, copy = x => JSON.parse(JSON.stringify(x)), still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Warum eine Partie zu Ende ist. `won`: habe ich gewonnen, `n`: Name des anderen. */
const WHY = {
  matt: (won, n) => won ? `Schachmatt! ${n} kann den König nicht mehr retten.` : 'Schachmatt! Dein König sitzt in der Falle.', patt: () => 'Patt: Es gibt keinen erlaubten Zug mehr.', material: () => 'Mit diesen Figuren kann niemand mehr gewinnen.',
  dreimal: () => 'Dieselbe Stellung kam dreimal vor.', fuenfmal: () => 'Dieselbe Stellung kam fünfmal vor.', fuenfzig: () => 'Fünfzig Züge lang wurde nichts geschlagen und kein Bauer gezogen.', fuenfundsiebzig: () => 'Fünfundsiebzig Züge lang wurde nichts geschlagen und kein Bauer gezogen.',
  einig: () => 'Ihr habt euch auf ein Remis geeinigt.', reihe: won => won ? 'Vier in einer Reihe!' : 'Da waren vier in einer Reihe.', voll: () => 'Das Brett ist voll, und niemand hat vier in einer Reihe.', versenkt: won => won ? 'Du hast alle Schiffe gefunden!' : 'Alle deine Schiffe wurden gefunden.',
  leer: (won, n) => won ? `${n} hat keine Steine mehr.` : 'Du hast keine Steine mehr.', fest: (won, n) => won ? `${n} kann nicht mehr ziehen.` : 'Du kannst nicht mehr ziehen.', ruhig: () => 'Lange wurde nichts geschlagen. Darum endet es unentschieden.', fertig: () => '',
};

export class Party {
  constructor(app, friends) {
    Object.assign(this, { app, friends, book: friends.book, net: friends.net }); this.at = null; this.field = null; this.match = null; this.card = null;
    const disk = { load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, save(m) { try { if (m) localStorage.setItem(KEY, JSON.stringify(m)); else localStorage.removeItem(KEY); } catch { /* kein Platz */ } },
      loadAll() { try { return JSON.parse(localStorage.getItem(KEYS)); } catch { return null; } }, saveAll(m) { try { if (m) localStorage.setItem(KEYS, JSON.stringify(m)); else localStorage.removeItem(KEYS); } catch { /* kein Platz */ } } };
    this.arena = new Arena({ net: this.net, crypt: friends.crypt, book: this.book, disk, look: () => friends.look(), free: () => !this.match && !gameOpen() && (!dialogOpen() || !!this.at) && !this.friends.visiting, tell: (...news) => this.news(...news) });
  }
  get busy() { return !!this.match; }

  /* ---------- Auswählen und Einladen ---------- */

  show(title, body, opts, at) { sheet(title, body, { ...opts, onclose: () => { if (this.at === at) this.at = null; clearInterval(at.timer); } }); this.at = at; at.draw(); }
  /** Freunde für ein Spiel. Wer online ist, steht oben. */
  open(t) {
    const { arena, book } = this; if (this.match) return; if (!book.name) { this.friends.view.open(); return toast('Such dir zuerst einen Freundesnamen aus.', 'friends', 3000); }
    if (duel(t)) return this.challenge(t); arena.start(); const box = h('div', { class: 'pets' }), foot = h('div', { class: 'lobby' }), mode = MODES[t], { max } = RULES[t]; let last = '';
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
    this.show(mode.name, h('div', { class: 'friends mp' }, h('div', { class: 'modehead' }, T.canvas(150, 87, mode.thumb), h('p', { text: mode.how })), payTable(t), h('button', { class: 'btn small pale wide', onclick: () => { play('tap'); showGuide(t, { back: () => this.open(t) }); } }, ico('help'), 'So geht’s'), h('h3', { text: 'Wen möchtest du einladen?' }), foot, box), {}, { id: 'lobby', t, draw, timer: setInterval(draw, 1000) });
  }
  /** Freunde für ein Spiel zu zweit, das auch Pause machen darf. Die Einladung wartet einen Tag, der Freund muss nicht da sein. */
  challenge(t) {
    const { arena } = this, mode = MODES[t], { opts } = RULES[t], box = h('div', { class: 'pets' }), pick = h('div', { class: 'picks', role: 'group', 'aria-label': 'Wie viele Karten?' }); arena.start(); let last = ''; this.size = opts ? opts.includes(this.size) ? this.size : opts[0] : undefined;
    const row = m => {
      const st = arena.state(m.pk), s = arena.sent.get(m.pk), mine = s?.t === t && (!opts || s.opt === this.size) ? s : null, q = arena.asked.get(m.pk), his = q?.t === t ? q : null, old = arena.level(m.pk) === 1, [w, d, l] = S.mpAgainst(this.app.s, m.pk).games[t] || [0, 0, 0];
      const text = old ? 'braucht erst die neue Version der App' : his ? 'hat dich eingeladen!' : mine?.st === 'offen' ? `Eingeladen, gilt noch ${span(mine.ex - Date.now())}` : mine?.st === 'nein' ? 'möchte gerade nicht' : mine?.st === 'weg' ? 'hat nicht geantwortet' : { da: 'Online', spielt: 'Spielt gerade', weg: 'Nicht online' }[st];
      const btn = old ? null : his ? h('button', { class: 'btn small green', onclick: () => this.join(m.pk) }, 'Annehmen') : mine?.st === 'offen' ? h('button', { class: 'btn small pale', onclick: () => { play('tap'); arena.withdraw(m.pk); toast('Einladung zurückgezogen.'); } }, 'Zurückziehen') : h('button', { class: 'btn small green', 'aria-label': `${m.name} einladen`, onclick: () => this.ask(m.pk, t, this.size) }, ico('send'), 'Einladen');
      return h('div', { class: 'petrow mate' }, face(m.prof, 58), h('div', {}, h('h3', { text: m.name }), h('p', { class: `last state ${mine || his || old ? '' : st}`, text }), w + d + l ? h('p', { class: 'last', text: `Ihr beide: ${w} zu ${l}${d ? `, ${d} Remis` : ''}` }) : null), btn);
    };
    const draw = () => {
      const list = [...arena.friends].sort((a, b) => ORDER[arena.state(a.pk)] - ORDER[arena.state(b.pk)] || a.name.localeCompare(b.name, 'de')), key = JSON.stringify([this.size, this.net.live > 0, list.map(m => { const s = arena.sent.get(m.pk), q = arena.asked.get(m.pk); return [m.pk, m.name, m.profAt, arena.state(m.pk), arena.level(m.pk), s && [s.t, s.opt, s.st, span(s.ex - Date.now())], q?.t]; })]); if (key === last) return; last = key;
      if (opts) pick.replaceChildren(...opts.map(n => h('button', { class: 'chip', 'aria-pressed': String(n === this.size), onclick: () => { play('tap'); this.size = n; draw(); } }, `${n} Karten`)));
      box.replaceChildren(...[this.net.live ? null : h('p', { class: 'note offline', text: 'Verbindung wird aufgebaut …' }), ...(list.length ? list.map(row) : [h('p', { class: 'note', text: 'Du hast noch keine Freunde. Füg zuerst welche hinzu, dann könnt ihr zusammen spielen.' }), h('button', { class: 'btn', onclick: () => { play('tap'); this.friends.view.open(); } }, ico('friends'), 'Freunde finden')])].filter(Boolean));
    };
    this.show(mode.name, h('div', { class: 'friends mp' }, h('div', { class: 'modehead' }, T.canvas(150, 87, mode.thumb), h('p', { text: mode.how })), payTable(t), h('button', { class: 'btn small pale wide', onclick: () => { play('tap'); showGuide(t, { back: () => this.open(t) }); } }, ico('help'), 'So geht’s'), opts ? h('h3', { text: 'Wie viele Karten?' }) : null, opts ? pick : null, h('h3', { text: 'Wen möchtest du einladen?' }), h('p', { class: 'note', text: 'Die Einladung gilt 24 Stunden. Ihr müsst nicht gleichzeitig da sein und könnt jederzeit Pause machen.' }), box), {}, { id: 'lobby', t, draw, timer: setInterval(draw, 1000) });
  }
  ask(pk, t, opt) {
    play('tap'); const m = this.book.mate(pk);
    try { if (duel(t)) { const a = this.arena.invite(pk, t, opt); if (a === true) { toast(`${m.name} ist eingeladen.`, 'send'); this.app.poke?.(m, 'einladung', t); } this.at?.draw(); return; } if (this.arena.invite(pk, t)) { toast(`${m.name} ist eingeladen.`, 'send'); this.app.poke?.(m, 'einladung', t); if (this.arena.state(pk) === 'weg') toast(`${m.name} ist gerade nicht online. Die Anfrage gilt eine Minute.`, 'send', 3200); } } catch (e) { play('no'); toast(SAY[e.code] || 'Das hat nicht geklappt.', 'no'); } this.at?.draw();
  }

  /* ---------- Anfragen ---------- */

  /** Die Karte mit der Anfrage liegt über allem, auch über einem laufenden Spiel. */
  ring(q) {
    this.unring(); const m = this.book.mate(q.pk), bar = h('i', {}), box = h('div', { class: 'callcard', role: 'alertdialog', 'aria-label': `Spielanfrage von ${q.name}` }, face(m?.prof, 58), h('p', {}, h('b', { text: q.name }), ` möchte mit dir ${titled(q)} spielen!`), h('div', { class: 'left' }, bar),
      h('div', { class: 'row' }, h('button', { class: 'btn small pale', onclick: () => this.refuse(q.pk) }, 'Ablehnen'), h('button', { class: 'btn small green', onclick: () => this.join(q.pk) }, 'Annehmen'))), all = Math.max(1000, duel(q.t) ? TIMES.invite : q.ex - Date.now());
    bar.animate?.([{ width: `${Math.min(100, all / TIMES.invite * 100)}%` }, { width: '0%' }], { duration: all, fill: 'forwards' }); $('toasts').prepend(box); const card = this.card = { box, pk: q.pk };
    // Einladungen zu Spielen mit Pause bleiben danach in der Liste und in der Glocke.
    if (duel(q.t)) setTimeout(() => { if (this.card === card) this.unring(); }, all);
  }
  unring(pk) { if (this.card && (!pk || this.card.pk === pk)) { this.card.box.remove(); this.card = null; } const q = [...this.arena.asked.values()].find(x => !duel(x.t)); if (pk && q && !this.card) this.ring(q); }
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
    if (kind === 'laufend') { this.at?.draw(); this.collect(); app.duels?.(); }
    if (kind === 'einladung') { play('star'); buzz('combo'); this.ring(a); app.center.notice({ id: `spiel:${a.pk}`, kind: 'einladung', title: 'Spielanfrage', text: `${a.name} möchte mit dir ${titled(a)} spielen!`, emoji: '🎲', go: 'spiele', pk: a.pk, ex: a.ex }, { quiet: true }); }
    if (kind === 'einladungweg') { this.unring(a.pk); app.center.settle(a.pk, b === 'abgelaufen' ? 'Verpasste Spielanfrage' : ''); if (b === 'zurückgezogen') toast(`${a.name} hat die Einladung zurückgezogen.`); }
    if (kind === 'zusage') { play('yay'); this.at?.draw(); app.center.notice({ id: `zusage:${a.pk}`, kind: 'zusage', title: `${a.name} ist dabei!`, text: 'Euer Spiel geht los.', emoji: '🎉', go: 'spiele', pk: a.pk }, { quiet: true }); if (this.arena.lobby && RULES[this.arena.lobby.t].max > 2) { toast(`${a.name} ist dabei!`, 'star'); if (this.at?.id !== 'lobby' && !gameOpen()) this.open(this.arena.lobby.t); } }
    if (kind === 'absage') { play('no'); this.at?.draw(); toast(a.st === 'besetzt' ? `${a.name} spielt gerade schon.` : `${a.name} möchte gerade nicht spielen.`); }
    if (kind === 'geplatzt' && a.duel) { app.center.take(`zug:${a.id}`, 'zug', this.rival(a).pk); if (a === this.match) this.tidy(); if (!b) toast(`${this.rival(a).n} hat die Partie nicht angefangen.`, 'spiele', 3200); return; }
    if (kind === 'geplatzt') { if (this.holding) close(); this.holding = false; toast('Die Runde ist leider nicht zustande gekommen.', 'spiele', 3200); }
    if (kind === 'partie') this.begin(a);
    if (kind === 'dran') { play('dran'); app.center.notice({ id: `zug:${a.id}`, kind: 'zug', title: 'Du bist dran!', text: `${this.rival(a).n} wartet auf deinen Zug bei ${MODES[a.t].name}.`, emoji: '🎲', go: 'spiele', pk: this.rival(a).pk }, { sound: 'dran' }); }
    if (a !== this.match) {
      if (kind === 'los') banner(`${this.rival(a).n} spielt mit!`, `${MODES[a.t].name} wartet unter „Mit Freunden“ auf dich.`, 'spiele', () => play('star'));
      if (kind === 'ende') this.pay(a, b).then(got => toast(`${MODES[a.t].name} gegen ${this.rival(a).n}: ${!b ? 'zählt nicht' : b.draw ? 'unentschieden' : b.place ? 'verloren' : 'gewonnen'}${got.coins ? `, ${got.coins} Münzen` : ''}.`, 'spiele', 4200)); return;
    }
    if (kind === 'los') this.start(a); if (kind === 'zug') this.field?.show(c, b); if (kind === 'puls') this.bar(); if (kind === 'ende') this.over(b); if (kind === 'revanche') this.wishes();
  }

  /** Der andere Spieler in einem Spiel zu zweit. */
  rival(match) { return match.roster[1 - match.seat]; }
  /** Schreibt ein Ergebnis gut, und zwar genau einmal. Der Schiedsrichter auf dem Server rechnet vorher nach, wenn er erreichbar ist. */
  pay(match, r) {
    return match.paying ??= (async () => {
      if (match.got) return match.got; const { app } = this; app.center.take(`zug:${match.id}`, 'zug', this.rival(match)?.pk); const judged = r && match.duel ? await richter.judge(match, { sign: e => this.friends.crypt.sign(this.book.b, e) }) : null;
      const got = r ? S.payMatch(app.s, { id: match.id, ...r, rival: match.roster.length === 2 ? this.rival(match).pk : null, judged }, Date.now()) : { coins: 0, why: 'nichts' }; match.got = got; write(app.s); if (match.duel) this.arena.store(); if (!this.match) app.refresh(); return got;
    })();
  }
  /** Ging die App zu, bevor ein Ergebnis gutgeschrieben war, wird das nachgeholt. */
  collect() { for (const m of this.arena.matches.values()) if (m.done && !m.got && m !== this.match && m.back) this.pay(m, m.result); }

  /* ---------- Die Partie ---------- */

  begin(match) {
    const { app } = this; this.holding = false; this.unring(); stopGame(); this.friends.view.guest?.end(); close(true); this.at = null; for (const m of app.s.inbox) if (m.kind === 'zusage') m.read = true; const again = this.match; this.match = match; this.done = this.told = null; holdGame(true); app.stage.stop(); $('ui').hidden = true; musicMode('game'); this.field?.end();
    const box = h('div', { class: 'mpboard' }), root = $('game'); this.players = h('div', { class: 'mpplayers', 'data-n': match.roster.length }); this.say = h('p', { class: 'mpsay', role: 'status', 'aria-live': 'polite' }); this.act = h('div', { class: 'mpact' });
    root.replaceChildren(h('div', { class: `mpgame ${match.t}${match.duel ? ' duel' : ''}` }, h('header', {}, h('button', { class: 'round', 'aria-label': 'Partie verlassen', icon: 'close', onclick: () => this.leaving() }), h('h2', { text: MODES[match.t].name }), h('button', { class: 'round', 'aria-label': 'So geht’s', icon: 'help', onclick: () => { play('tap'); showGuide(match.t); } }), h('span', { class: 'pill coins' }, ico('coin'), this.cash = h('span', { text: String(app.s.coins) }))), this.players, box, h('div', { class: 'mpfoot' }, this.say, this.act))); root.hidden = false;
    this.barKey = ''; this.offering = null; const opts = { move: m => this.play(m), idle: () => this.idle(), news: () => { this.barKey = ''; this.bar(); } };
    if (match.duel) { this.field = new BOARDS[match.t].Brett(box, match, opts); this.field.save = () => this.arena.keep(match); if (match.table.st) this.field.jump(copy(match.table.st)); app.center.take(`zug:${match.id}`, 'zug', this.rival(match).pk); this.awake(true); }
    else { this.field = new Field(box, match, opts); this.field.st = RULES[match.t].start(match.roster.length, 0); } this.bar(); clearInterval(this.clock); this.clock = setInterval(() => this.bar(), 1000);
    if (match.back && !match.duel) toast('Willkommen zurück! Eure Partie geht weiter.', 'heart'); else if (again) toast('Neue Runde!', 'spiele');
  }
  /** Der Bildschirm bleibt an, solange eine Partie offen ist. Geht das nicht, ist es auch gut. */
  async awake(on) { try { if (on) { const l = await navigator.wakeLock?.request('screen'); if (this.match) this.lock = l; else l?.release(); } else { this.lock?.release(); this.lock = null; } } catch { /* nicht schlimm */ } }
  start(match) { const st = match.table; if (!match.back) { const me = st.first === match.seat; toast(me ? 'Du fängst an!' : `${match.roster[st.first].n} fängt an.`, 'star'); play('whoosh'); } this.bar(); }
  play(m) {
    const { match } = this; if (!match?.duel) { if (this.net.live && this.arena.play(m)) this.bar(); return; } if (!this.arena.play(m)) return; this.bar(); const { st, over } = match.table, mate = this.book.mate(this.rival(match).pk);
    // Jetzt ist der andere dran. Ist er nicht da, bekommt er eine Mitteilung auf sein Gerät.
    if (!over && mate && (st.phase === 'setzen' ? !st.locks[1 - match.seat] : (st.who ?? st.turn) !== match.seat)) this.app.poke?.(mate, 'zug', match.t);
  }
  /** Alles ist gezeigt: Jetzt darf man wieder ziehen, oder das Ergebnis kommt. */
  idle() { this.bar(); if (this.done && !this.told) { this.told = true; const { match, done } = this, r = done.r; if (r && (r.draw || r.place === 0)) { play('yay'); this.cheer(); } if (match.duel && r && !r.draw) play(r.place ? 'schnief' : 'jubel'); setTimeout(async () => { await done.paid; if (this.match === match) this.result(r); }, match.duel ? match.seen1 ? 300 : this.field.rest : match.table.st?.line || match.t === 'aergern' ? 1900 : 1100); } }
  cheer() { const f = this.field; f?.fx.confetti(0, f.w, 0, 90); setTimeout(() => f?.live && f.fx.confetti(0, f.w, 0, 60), 700); buzz('combo'); }

  /** Zeile mit den Mitspielern, wer dran ist und was man tun kann. */
  bar() {
    const { match, arena, field } = this; if (!match || !field) return; if (match.duel) return this.duelBar(); const { table, seat } = match, st = field.st, live = table.st, now = !field.busy && live && !table.over, turn = field.busy ? st?.turn : live?.turn, off = !this.net.live;
    const key = JSON.stringify([turn, now, live?.die, live?.tries, live?.out, match.wins, match.roster.map((_, i) => arena.away(match, i)), off, table.ready, st?.pos, table.over]); if (key === this.barKey) return; this.barKey = key; const tiles = match.t === 'ttt';
    if (this.players.childElementCount !== match.roster.length) this.players.replaceChildren(...match.roster.map((p, i) => { const e = h('div', { class: 'seat' }, T.portrait(h('canvas', { 'aria-hidden': 'true' }), p.capy, 46, { open: 0.3 }), h('div', {}, h('b', { text: i === seat ? 'Du' : p.n }), h('small', {}))); e.style.setProperty('--seat', tiles ? ['#ffb02e', '#5cc8f2'][i] : SEATS[i].col); return e; }));
    [...this.players.children].forEach((e, i) => { const gone = live?.out.includes(i), away = arena.away(match, i); e.classList.toggle('turn', i === turn && !table.over); e.classList.toggle('gone', !!gone); e.querySelector('small').textContent = gone ? 'ist weg' : away ? 'verbindet neu …' : tiles ? `${match.wins[i]} ${match.wins[i] === 1 ? 'Sieg' : 'Siege'}` : `${st?.pos?.[i].filter(p => p >= 40).length || 0} von 4 im Bad`; });
    const mine = now && turn === seat, name = match.roster[turn]?.n, wait = now && !mine && arena.away(match, turn);
    this.say.textContent = off ? 'Keine Verbindung. Du wirst automatisch neu verbunden …' : table.over ? '' : !table.ready ? 'Gleich geht es los …' : wait ? `${name} ist gerade nicht verbunden.` : !now ? '' : mine ? (tiles ? 'Du bist dran! Tipp auf ein freies Feld.' : live.die ? `Eine ${live.die}! Tipp auf ein Capy, das hüpft.` : live.tries > 1 ? `Du bist dran! Noch ${live.tries} Versuche für eine Sechs.` : 'Du bist dran! Tipp auf den Würfel.') : `${name} ist dran.`;
    this.act.replaceChildren(...(mine && !tiles && !live.die ? [h('button', { class: 'btn green', onclick: () => this.play('w') }, ico('dice'), 'Würfeln')] : wait ? [h('button', { class: 'btn', onclick: () => { if (arena.skip()) play('tap'); } }, 'Nicht länger warten')] : []));
    if (mine && this.turned !== live.ply) { this.turned = live.ply; if (document.hidden === false && live.ply) buzz('tap'); }
  }
  /** Dasselbe für die Spiele zu zweit mit eigenem Brett. */
  duelBar() {
    const { match, arena, field } = this, { table, seat } = match, live = table.st, off = !this.net.live, name = this.rival(match).n, shown = field.busy ? field.st : live, who = shown ? shown.who ?? shown.turn : -1, setting = live?.phase === 'setzen', mine = !!live && !table.over && !field.busy && (setting ? !live.locks[seat] : who === seat), away = arena.away(match, 1 - seat), offer = !field.busy && !table.over ? live?.offer ?? -1 : -1, moves = mine && offer < 0 && live.turn === seat ? table.rules.moves(live) : [], claim = arena.mayClaim(match), own = field.buttons(), text = field.say(mine, name);
    const key = JSON.stringify([who, mine, off, away, offer, table.ready, table.over, moves.includes(ASK), moves.includes(CLAIM), claim, text, field.note(0), field.note(1), own.map(b => [b.id, b.text, !!b.off])]); if (key === this.barKey) return; this.barKey = key;
    if (this.players.childElementCount !== 2) this.players.replaceChildren(...match.roster.map((p, i) => { const e = h('div', { class: 'seat' }, T.portrait(h('canvas', { 'aria-hidden': 'true' }), p.capy, 46, { open: 0.3 }), h('div', {}, h('b', { text: i === seat ? 'Du' : p.n }), h('small', {}))); e.style.setProperty('--seat', SEATS[i].col); return e; }));
    [...this.players.children].forEach((e, i) => { e.classList.toggle('turn', !!live && !table.over && (setting ? !live.locks[i] : i === who)); e.querySelector('small').textContent = [field.note(i), i !== seat && away && !table.over ? 'nicht da' : ''].filter(Boolean).join(', '); });
    this.say.textContent = table.over ? '' : off ? 'Keine Verbindung. Du wirst automatisch neu verbunden …' : !table.ready ? `Warte auf ${name} … Ihr könnt auch später spielen.` : offer === seat ? `${name} überlegt wegen des Remis …` : offer >= 0 ? `${name} bietet dir ein Remis an.` : text || (mine ? 'Du bist dran!' : `${name} ist dran.`);
    const small = (icon, text, go, cls = 'pale') => h('button', { class: `btn small ${cls}`, onclick: go }, ico(icon), text); this.act.replaceChildren(...(table.over ? [] : [
      ...own.map(b => h('button', { class: `btn small ${b.cls || ''}`, disabled: !!b.off, onclick: () => b.go() }, b.icon ? ico(b.icon) : null, b.text)),
      ...(own.length ? [] : [claim ? small('cup', 'Sieg nehmen', () => { play('tap'); this.arena.skip(); }, 'green') : null, moves.includes(CLAIM) ? small('remis', 'Remis fordern', () => { play('tap'); this.play(CLAIM); }) : null, moves.includes(ASK) ? small('remis', 'Remis', () => this.offer()) : null, small('pause', 'Pause', () => { play('tap'); this.exit(true); }), small('flag', 'Aufgeben', () => this.giving())])].filter(Boolean)));
    if (offer === 1 - seat && !this.offering) { play('dran'); this.offering = true; const say = m => { close(); this.offering = null; play('tap'); if (this.match === match) this.play(m); }; pop('Remis?', [h('h2', { text: 'Unentschieden?' }), face2(this.rival(match).capy, 84), h('p', { text: `${name} bietet dir ein Remis an. ${live.real < MP_LEAST[match.t] ? 'So früh gibt es dafür noch keine Münzen.' : `Dann bekommt ihr beide ${mpPay(match.t, 2, 0, true)} Münzen.`}` }), h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: () => say(NO) }, 'Weiterspielen'), h('button', { class: 'btn green', onclick: () => say(YES) }, 'Annehmen'))], { locked: true }); } else if (offer !== 1 - seat && this.offering && table.over) { this.offering = null; close(); }
    if (mine && this.turned !== `${match.id}${live.ply}`) { this.turned = `${match.id}${live.ply}`; if (!document.hidden && live.real) { buzz('tap'); play('dran'); } }
  }
  offer() { const { match } = this, name = this.rival(match).n; play('tap'); pop('Remis anbieten', [h('h2', { text: 'Remis anbieten?' }), h('p', { text: `${name} kann annehmen oder weiterspielen.${match.table.st.real < MP_LEAST[match.t] ? ' So früh gibt es dafür noch keine Münzen.' : ''}` }), h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: () => close() }, 'Lieber nicht'), h('button', { class: 'btn green', onclick: () => { close(); play('tap'); if (this.match === match) this.play(ASK); } }, 'Anbieten'))]); }
  giving() {
    const { match } = this; play('tap'); if (!match || match.table.over) return; const soon = (match.table.st?.real || 0) < MP_LEAST[match.t];
    pop('Aufgeben', [h('h2', { text: 'Wirklich aufgeben?' }), h('p', { text: soon ? 'Die Partie hat gerade erst angefangen. Dann bekommt noch niemand Münzen.' : `Dann gewinnt ${this.rival(match).n}. Du bekommst ${mpPay(match.t, 2, 1)} Münzen für die Niederlage.` }), h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => { close(); if (this.match === match) this.arena.giveUp(); } }, 'Aufgeben'), h('button', { class: 'btn green', onclick: () => close() }, 'Weiterspielen'))]);
  }
  leaving() {
    const { match } = this; play('tap'); if (!match) return; if (match.table.over || match.table.bad >= 0) return this.exit();
    if (match.duel) return pop('Pause', [h('h2', { text: 'Pause machen?' }), h('p', { text: 'Eure Partie wartet unter „Laufende Partien“ auf euch. Du bekommst Bescheid, wenn du dran bist.' }), h('button', { class: 'btn green wide', onclick: () => { close(); if (this.match === match) this.exit(true); } }, ico('pause'), 'Pause machen'), h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: () => { close(); this.giving(); } }, 'Aufgeben'), h('button', { class: 'btn', onclick: () => close() }, 'Weiterspielen'))]);
    pop('Aufgeben', [h('h2', { text: 'Wirklich aufgeben?' }), h('p', { text: match.roster.length > 2 ? 'Die anderen spielen ohne dich weiter, und du bekommst keine Münzen.' : 'Dann gewinnt dein Freund, und du bekommst keine Münzen.' }), h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => { close(); if (this.match === match) this.exit(); } }, 'Aufgeben'), h('button', { class: 'btn green', onclick: () => close() }, 'Weiterspielen'))]);
  }
  exit(pause = false) { const { match } = this; this.gone = true; if (pause && match.duel) this.arena.park(); else this.arena.leave(); this.gone = false; this.tidy(); if (pause) toast('Pause! Eure Partie wartet auf euch.', 'pause', 2600); }
  tidy() {
    const { app } = this; close(true); this.awake(false); this.offering = null; this.match = null; clearInterval(this.clock); this.field?.end(); this.field = null; this.barKey = ''; const root = $('game'); root.hidden = true; root.replaceChildren(); holdGame(false); $('ui').hidden = false; musicMode('home'); app.gameTab = 'freunde'; app.enter('spiele'); if (app.stage.room !== 'spiele') app.stage.go('spiele'); app.stage.resize(); app.stage.start(); app.refresh(); this.unring('');
  }

  /* ---------- Ergebnis ---------- */

  over(r) {
    if (!r && this.gone) return; const { app, match } = this, done = this.done = { r, got: null }; if (this.offering) { this.offering = null; close(); } match.seen1 = !!match.got; this.told = false;
    done.paid = this.pay(match, r).then(got => { done.got = got; if (this.match === match) this.cash.textContent = String(app.s.coins); }); this.barKey = ''; this.bar(); if (!r) { this.told = true; done.paid.then(() => { if (this.match === match) this.result(null); }); } else this.field?.settle();
  }
  result(r) {
    const { app, match } = this, { got } = this.done, { table, seat } = match, n = match.roster.length; close(true); this.barKey = ''; this.bar();
    const title = !r ? (table.bad >= 0 ? 'Das passte nicht zusammen' : 'Runde abgebrochen') : r.draw ? 'Unentschieden!' : r.place === 0 ? 'Gewonnen!' : n > 2 ? `Du bist ${SPOT[r.place]}!` : 'Knapp verloren!';
    const sad = match.duel && r && !r.draw && r.place > 0, text = r && match.duel && !r.forfeit ? WHY[r.why]?.(r.place === 0, this.rival(match).n) || '' : r?.quit ? 'Du hast aufgegeben.' : !r ? (table.bad >= 0 ? 'Die Züge auf den Geräten waren nicht gleich. Diese Partie zählt nicht.' : 'Jemand ist gegangen, bevor es losging.') : r.forfeit ? (n < 3 ? `${match.roster[1 - r.order[0]].n} hat aufgegeben.` : 'Die anderen haben aufgegeben.') : '';
    const why = { schon: 'Diese Partie ist schon gutgeschrieben.', kurz: 'Die Partie war zu kurz für Münzen.', aufgegeben: 'Fürs Aufgeben gibt es keine Münzen.', genug: 'Für heute gab es schon genug Münzen aus Partien mit Freunden. Weiterspielen geht trotzdem.', ungueltig: 'Der Schiedsrichter hat etwas gefunden, das nicht stimmt. Diese Partie zählt nicht.' }[got.why];
    const bits = match.duel && r ? S.mpAgainst(app.s, this.rival(match).pk).games[match.t] : null;
    const coins = h('b', { text: '+0' }), cash = h('b', { text: String(app.s.coins - got.coins) }), row = (s, i) => { const p = match.roster[s]; return h('li', { class: s === seat ? 'me' : null }, h('span', { class: 'rank', text: r.draw ? '=' : `${i + 1}.` }), T.portrait(h('canvas', { 'aria-hidden': 'true' }), p.capy, 40, i === 0 || r.draw ? { eyes: 'happy', open: 0.6 } : { open: 0.2 }), h('span', { class: 'who', text: s === seat ? `${p.n} (du)` : p.n }), h('b', {}, ico('coin'), String(mpPay(match.t, n, i, r.draw)))); };
    this.more = h('div', { class: 'wish' }); if (!match.duel) play(r && r.place === 0 && !r.draw ? 'level' : 'yay'); const podium = r && (!r.forfeit || match.duel && r.moves >= MP_LEAST[match.t]);
    pop('Ergebnis', [match.duel && r ? feeling(S.active(app.s), sad ? 'sad' : r.draw ? 'calm' : 'happy') : null, h('h2', { text: sad ? 'Diesmal verloren' : title }), text ? h('p', { text }) : null, podium ? h('ol', { class: 'podium' }, r.order.map(row)) : null, match.t === 'ttt' && r ? h('p', { class: 'note', text: `Heute an diesem Tisch: ${match.roster.map((p, i) => `${i === seat ? 'Du' : p.n} ${match.wins[i]}`).join(', ')}${match.draws ? `, unentschieden ${match.draws}` : ''}` }) : null,
      bits ? h('p', { class: 'note', text: `Ihr beide insgesamt: Du ${bits[0]}, ${this.rival(match).n} ${bits[2]}${bits[1] ? `, unentschieden ${bits[1]}` : ''}`.replace(/ (?=\d+(,|$))/g, '\u00a0') }) : null, sad ? h('p', { class: 'note', text: 'Kopf hoch, beim nächsten Mal klappt es!' }) : null,
      got.coins ? h('div', { class: 'reward flying' }, ico('coin'), coins) : why ? h('p', { class: 'note', text: why }) : null, h('p', { class: 'balance' }, 'Dein Kontostand: ', ico('coin'), cash), this.more,
      h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: () => { close(); this.exit(); } }, 'Zurück'), this.againBtn = h('button', { class: 'btn green', onclick: () => { play('tap'); if (this.fresh) { const { pk } = this.rival(match); close(); this.exit(); this.ask(pk, match.t, match.opt ?? undefined); return; } this.arena.rematch(); this.wishes(); } }, match.duel ? 'Revanche!' : 'Nochmal spielen'))], { locked: true });
    if (got.coins) this.count(coins, cash, got.coins, app.s.coins); this.wishes();
  }
  /** Zählt die Münzen hoch und lässt welche zum Kontostand fliegen. */
  count(coins, cash, n, total) {
    const t0 = performance.now(), box = coins.parentNode; let shown = 0; for (let i = 0; i < 8; i++) { const e = ico('coin'); e.classList.add('fly'); e.style.setProperty('--i', i); e.style.setProperty('--x', `${(i - 3.5) * 16}px`); box.append(e); }
    const f = t => { if (!coins.isConnected) return; const k = Math.min(1, (t - t0) / 1100), v = Math.round(n * k); if (v !== shown) { if (Math.floor(v / Math.max(1, n / 8)) !== Math.floor(shown / Math.max(1, n / 8))) play('coin'); shown = v; coins.textContent = `+${v}`; cash.textContent = String(total - n + v); } if (k < 1) requestAnimationFrame(f); else bump(coins); }; requestAnimationFrame(f);
  }
  /** Wer möchte noch einmal? */
  wishes() {
    const { match, more } = this; if (!match || !more?.isConnected) return; const list = match.table.sheets.map((x, i) => ({ re: x.re, i, n: match.roster[i].n })).filter(x => x.i !== match.seat), gone = list.filter(x => x.re < 0 || !match.duel && match.table.sheets[x.i].q), want = list.filter(x => x.re > 0), mine = match.table.sheets[match.seat].re > 0, bad = match.table.bad >= 0 || match.table.dead;
    more.replaceChildren(h('p', { class: 'note', text: bad ? '' : gone.length ? `${gone[0].n} ist nicht mehr am Tisch.` : mine ? `Warte auf ${list.filter(x => x.re < 1).map(x => x.n).join(' und ')} …` : want.length ? `${want.map(x => x.n).join(' und ')} möchte noch einmal!` : '' })); this.againBtn.disabled = mine || gone.length > 0 || bad; this.fresh = false;
    // Ist der andere schon weg, wird aus der Revanche eine neue Einladung.
    if (match.duel && gone.length && this.book.mate(this.rival(match).pk)?.st === 'ok') { this.fresh = true; this.againBtn.disabled = false; this.againBtn.textContent = 'Neu einladen'; }
  }

  /* ---------- Übersicht und Statistik ---------- */

  /** So viele Partien und Einladungen warten auf mich. */
  get waiting() { return [...this.arena.matches.values()].filter(m => m !== this.match && (m.due || m.done)).length + [...this.arena.asked.values()].length; }
  /** Laufende Partien und offene Einladungen. null, wenn es nichts gibt. */
  overview() {
    const { arena, app } = this, ms = [...arena.matches.values()], asked = [...arena.asked.values()].filter(q => q.ex > Date.now() && !q.still), sent = [...arena.sent.values()].filter(q => q.st === 'offen'); if (!ms.length && !asked.length && !sent.length) return null;
    const thumb = t => T.canvas(76, 44, MODES[t].thumb), line = (t, name, text, cls, ...acts) => h('div', { class: `duelrow ${cls}` }, thumb(t), h('div', {}, h('b', { text: MODES[t].name }), h('small', { text: `${name}: ${text}` })), h('div', { class: 'acts' }, ...acts));
    ms.sort((a, b) => (b.due || b.done ? 1 : 0) - (a.due || a.done ? 1 : 0) || b.used - a.used); const state = m => m.done ? 'beendet' : m.due ? 'Du bist dran!' : !m.table.ready ? 'fängt bald an' : arena.mayClaim(m) ? 'meldet sich nicht mehr' : 'ist am Zug';
    return h('div', { class: 'duels' }, ms.length ? h('h3', { text: 'Laufende Partien' }) : null, ...ms.map(m => line(m.t, `gegen ${this.rival(m).n}`, state(m), m.due || m.done ? 'due' : '', h('button', { class: `btn small ${m.due || m.done ? 'green' : 'pale'}`, onclick: () => { play('tap'); if (!arena.show(m.id)) toast(SAY.spielt); } }, m.done ? 'Ergebnis' : 'Spielen'))),
      asked.length || sent.length ? h('h3', { text: 'Offene Einladungen' }) : null, ...asked.map(q => line(q.t, q.name, `lädt dich ein, noch ${span(q.ex - Date.now())}`, 'due', h('button', { class: 'btn small pale', onclick: () => { this.refuse(q.pk); } }, 'Nein'), h('button', { class: 'btn small green', onclick: () => this.join(q.pk) }, 'Annehmen'))),
      ...sent.map(q => line(q.t, q.name, `eingeladen, noch ${span(q.ex - Date.now())}`, '', h('button', { class: 'btn small pale', onclick: () => { play('tap'); arena.withdraw(q.pk); } }, 'Zurückziehen'))));
  }
  /** Siege, Niederlagen, Serien und der Vergleich mit jedem Freund. */
  stats() {
    const { s } = this.app, all = Object.keys(MODES).map(t => [t, S.mpStats(s, t)]).filter(([, x]) => x.played), score = (w, d, l) => h('span', { class: 'score' }, h('b', { class: 'w', text: w }), h('b', { class: 'd', text: d }), h('b', { class: 'l', text: l }));
    const mates = this.arena.friends.map(m => [m, S.mpAgainst(s, m.pk)]).filter(([, x]) => x.all.some(Boolean)).sort((a, b) => b[1].all.reduce((x, y) => x + y) - a[1].all.reduce((x, y) => x + y));
    sheet('Statistik', h('div', { class: 'friends mpstats' }, all.length ? h('p', { class: 'note legend' }, 'Gewonnen, unentschieden, verloren ', score('G', 'U', 'V')) : h('p', { class: 'note', text: 'Hier stehen bald deine Siege. Lade einen Freund zu einem Spiel ein!' }),
      ...all.map(([t, x]) => h('div', { class: 'duelrow' }, T.canvas(76, 44, MODES[t].thumb), h('div', {}, h('b', { text: MODES[t].name }), h('small', { text: [`${x.played} gespielt`, x.best > 1 ? `beste Serie ${x.best}` : '', x.coins ? `${x.coins} Münzen` : ''].filter(Boolean).join(', ') })), score(x.won, x.drawn, x.lost))),
      mates.length ? h('h3', { text: 'Du gegen deine Freunde' }) : null, ...mates.map(([m, x]) => h('details', { class: 'versus' }, h('summary', {}, face(m.prof, 46), h('b', { text: m.name }), score(...x.all)), ...Object.entries(x.games).map(([t, w]) => h('p', {}, h('span', { text: MODES[t].name }), score(...w)))))));
  }
}
/** „23 Stunden“ oder „12 Minuten“. */
const span = ms => { const m = Math.max(1, Math.ceil(ms / 60e3)); return m >= 90 ? `${Math.round(m / 60)} Stunden` : m === 1 ? '1 Minute' : `${m} Minuten`; };
const titled = q => `${MODES[q.t].name}${q.opt ? ` mit ${q.opt} Karten` : ''}`;
const face2 = (capy, w, pose) => T.portrait(h('canvas', { 'aria-hidden': 'true' }), capy, w, pose);
/** Das eigene Capybara freut sich, hüpft oder weint ein bisschen. */
function feeling(capy, mood) {
  const k = h('canvas', { class: 'feeling', 'aria-hidden': 'true' }), d = Math.min(3, devicePixelRatio || 1), W = 190, H = 160, c = k.getContext('2d'); k.width = W * d; k.height = H * d; k.style.width = `${W}px`; k.style.height = `${H}px`; const calm = still(), t0 = performance.now();
  const f = now => {
    if (!calm && !k.isConnected && now - t0 > 500) return; const t = calm ? 0.4 : (now - t0) / 1000, hop = mood === 'happy' ? Math.abs(Math.sin(t * 5)) : 0; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H); c.save(); c.translate(W / 2, H - 6); c.scale(0.34, 0.34); ink(c, E(0, 6, 120 - hop * 26, 12), 'rgba(59,35,23,.16)', 0);
    c.translate(0, -hop * 46); drawCapy(c, { ...capy, asleep: false }, mood === 'sad' ? { mouth: 'sad', brow: -1.3, lid: 0.32, ear: -0.7, headY: 10 + Math.sin(t * 2.2) * 3, tilt: Math.sin(t * 1.3) * 0.03, t } : mood === 'happy' ? { eyes: 'happy', open: 0.7, armL: -2.3 - hop * 0.3, armR: -2.3 - hop * 0.3, sy: 1 + hop * 0.05, t } : { open: 0.2, tilt: Math.sin(t * 1.6) * 0.05, t });
    if (mood === 'sad') for (const [x, o] of [[-62, 0], [62, 0.55]]) { const p = (t * 0.55 + o) % 1; c.globalAlpha = p > 0.8 ? (1 - p) * 5 : 1; at(c, x, -196 + p * p * 130, () => ink(c, P('M0 -15 Q12 3 9 10 A10 10 0 0 1 -9 10 Q-12 3 0 -15Z'), '#7fd4f5', 5)); c.globalAlpha = 1; } c.restore(); if (!calm) requestAnimationFrame(f);
  }; f(t0); return k;
}
const ORDER = { da: 0, spielt: 1, weg: 2 };
const face = (p, w) => { const s = p && guestState(p, Date.now()), k = h('canvas', { 'aria-hidden': 'true' }); if (s) T.portrait(k, S.active(s), w, { open: 0.3 }); return k; };
