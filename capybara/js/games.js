// Rahmen für die Minispiele: Leinwand, Punkte, Pause, Ergebnis.

import { h, ico, pop, close, bump } from './ui.js';
import { Effects } from './fx.js';
import { play } from './sound.js';
import { pace } from './pace.js';
import { isIOS, tapPad, buzzOn } from './haptic.js';
import { regen } from './games/regen.js';
import { huepfer } from './games/huepfer.js';
import { turm } from './games/turm.js';
import { memo } from './games/memo.js';
import { plumps } from './games/plumps.js';
import { kroko } from './games/kroko.js';
import { modenschau } from './games/modenschau.js';
import { socke } from './games/socke.js';
import { kiste } from './games/kiste.js';
import { perlen } from './games/perlen.js';
import { werkstatt } from './games/werkstatt.js';
import { pfeile } from './games/pfeile.js';
import { aufraeumen } from './games/aufraeumen.js';
import { paare } from './games/paare.js';
import { eierklau } from './games/eierklau.js';
import { therme } from './games/therme.js';
import { posen } from './games/posen.js';
import { wald } from './games/wald.js';
import { daySeed } from './games/kit.js';

export const GAMES = { regen, huepfer, turm, memo, plumps, kiste, kroko, perlen, pfeile, werkstatt, modenschau, aufraeumen, paare, socke, eierklau, therme, posen, wald };
/** Ab dieser Stufe kann man das Spiel spielen. So kommen die neuen Spiele nach und nach dazu. */
export const GAME_LEVEL = { regen: 0, huepfer: 0, turm: 0, memo: 0, plumps: 2, kiste: 3, kroko: 4, perlen: 5, pfeile: 6, werkstatt: 7, modenschau: 8, aufraeumen: 9, paare: 10, socke: 12, eierklau: 13, therme: 14, posen: 15, wald: 16 };
/** Die Fächer der Spieleauswahl. */
export const GROUPS = [
  { id: 'action', name: 'Flink', games: ['regen', 'huepfer', 'turm', 'kroko', 'plumps', 'eierklau', 'therme', 'wald'] },
  { id: 'knobeln', name: 'Knobeln', games: ['memo', 'kiste', 'perlen', 'pfeile', 'aufraeumen', 'paare', 'werkstatt'] },
  { id: 'bande', name: 'Mit der Bande', games: ['modenschau', 'socke', 'posen'] },
];

let run = null, held = false;
export const gameOpen = () => !!run || held;
/** Eine Partie mit Freunden belegt den Bildschirm genau wie ein Minispiel. */
export function holdGame(on) { held = on; }
/** Beendet ein laufendes Minispiel, weil eine Partie mit Freunden anfängt. Die Punkte bis dahin zählen. */
export function stopGame() { if (!run) return; if (run.going && run.score > 0 && !run.spec.puzzle) run.results.push(run.ctx.finish(run.score, run.bonus, run.extra || {})); close(true); run.quit(); }
/** Die App verschwindet in den Hintergrund: laufende Spiele warten. */
export function pauseGame(hidden) { if (hidden) run?.pause(); }
export function startGame(id, root, ctx) { run = window.__run = new Run(id, root, ctx); }

class Run {
  constructor(id, root, ctx) {
    Object.assign(this, { root, ctx, spec: GAMES[id], capy: ctx.capy, band: ctx.band, place: ctx.place, best: ctx.best, results: [], playing: false, going: false, live: true, steer: 0, last: 0 });
    this.back = h('canvas', { 'aria-hidden': 'true' }); this.k = h('canvas', { role: 'img', 'aria-label': this.spec.name }); this.scoreEl = h('div', { class: 'score', text: '0' });
    this.side = this.spec.timed ? h('div', { class: 'time', role: 'img', 'aria-label': 'Zeit' }, h('i', {})) : h('div', { class: 'lives' });
    this.hud = h('div', { class: 'hud' }, h('button', { class: 'round', 'aria-label': 'Pause', icon: 'close', onclick: () => this.pause() }), this.scoreEl, this.side);
    // Auf dem iPhone fängt ein unsichtbarer Schalter die Finger, damit jedes Tippen vibriert.
    this.pad = isIOS ? tapPad('tickpad') : null; const touch = this.pad || this.k;
    root.replaceChildren(this.back, this.k, ...(this.pad ? [this.pad] : []), this.hud); root.hidden = false; this.c = this.k.getContext('2d'); this.fx = new Effects();
    touch.addEventListener('pointerdown', e => { if (this.pad) this.pad.firstChild.disabled = !buzzOn() || !this.playing || !!this.g?.over || !!this.g?.done; if (this.pid !== undefined) return; this.pid = e.pointerId; try { touch.setPointerCapture(e.pointerId); } catch { /* egal */ } if (this.playing) this.g.down(...this.point(e)); });
    touch.addEventListener('pointermove', e => { if (e.pointerId === this.pid || e.pointerType === 'mouse') { if (this.playing) this.g.move(...this.point(e)); } });
    for (const n of ['pointerup', 'pointercancel']) touch.addEventListener(n, e => { if (e.pointerId === this.pid) { this.pid = undefined; if (this.playing && n === 'pointerup') this.g.up?.(...this.point(e)); } });
    this.keys = e => { const on = e.type === 'keydown', d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) this.steer = on ? d : this.steer === d ? 0 : this.steer; else if (on && (e.key === ' ' || e.key === 'ArrowDown') && this.playing && !e.repeat && this.spec === turm) { e.preventDefault(); this.g.down(0, 0); } }; addEventListener('keydown', this.keys); addEventListener('keyup', this.keys);
    this.size(); this.reset(); this.ro = new ResizeObserver(() => { const b = root.getBoundingClientRect(); if (Math.abs(b.width - this.W) > 1 || Math.abs(b.height - this.H) > 1) this.turned(); }); this.ro.observe(root);
    this.intro(); requestAnimationFrame(t => this.frame(t));
  }

  /** Maße: 400 Einheiten breit auf dem Telefon, Nullpunkt unten in der Mitte. */
  size() {
    const b = this.root.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, pace.quality), css = getComputedStyle(this.hud); this.W = b.width; this.H = b.height; this.d = d;
    this.u = Math.min(b.width / 400, b.height / 620); this.w = b.width / this.u; this.h = b.height / this.u; this.fw = Math.min(this.w, 480); this.top = (parseFloat(css.top) + 52) / this.u; this.bot = Math.max(0, parseFloat(css.top) - 8 > 30 ? 22 : 0) / this.u;
    for (const k of [this.back, this.k]) { k.width = Math.round(b.width * d); k.height = Math.round(b.height * d); }
  }
  frameOf(c) { c.setTransform(this.d * this.u, 0, 0, this.d * this.u, this.W * this.d / 2, this.H * this.d); }
  point(e) { const b = this.k.getBoundingClientRect(); return [(e.clientX - b.left - this.W / 2) / this.u, (e.clientY - b.top - this.H) / this.u]; }

  /** Der Bildschirm hat eine andere Größe. Eine laufende Runde geht nach dem Drehen weiter, Punkte und Herzen bleiben. */
  turned() {
    const wide = this.W > this.H; this.size(); if (!this.going) return this.reset();
    this.g.resize?.(); this.paint(); if (wide !== this.W > this.H) this.pause();
  }
  go() { this.playing = this.going = true; }
  reset() {
    // Rätsel: jede Stufe ist ein fester, lösbarer Aufbau. Das Tagesrätsel ist für alle am selben Tag gleich.
    if (this.spec.puzzle) { this.level = this.daily ? Math.min(16, 5 + Math.floor((this.best || 0) / 2)) : (this.best || 0) + 1; this.seed = this.daily ? daySeed(Date.now(), this.spec.name) : this.level * 7919 + this.spec.name.length; this.solved = false; }
    this.score = 0; this.bonus = 0; this.extra = {}; this.lives = this.spec.lives; this.over = false; this.quake = 0; this.fx.clear(); this.g = new this.spec.Play(this); this.paint(); this.show(); if (this.spec.timed) this.time(1);
  }
  paint() { const c = this.back.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.back.width, this.back.height); this.frameOf(c); this.g.paint(c); }
  show() { this.scoreEl.textContent = this.spec.puzzle ? (this.daily ? 'Tagesrätsel' : `Stufe ${this.level}`) : this.score + (this.spec.suffix || ''); if (!this.spec.timed && this.spec.lives) this.side.replaceChildren(...Array.from({ length: this.spec.lives }, (_, i) => ico(i < this.lives ? 'heart' : 'heart0'))); }

  /* Von den Spielen gerufen */
  add(n) { this.score += n; this.scoreEl.textContent = this.score; bump(this.scoreEl); }
  set(n) { if (n === this.score) return; this.score = n; this.scoreEl.textContent = n + (this.spec.suffix || ''); }
  time(k) { this.side.firstChild.style.width = `${Math.max(0, Math.min(1, k)) * 100}%`; this.side.classList.toggle('low', k < 0.25); }
  hurt() { this.lives--; this.show(); if (this.lives <= 0) { play('over'); this.end(); } }
  heal() { this.lives = Math.min(this.spec.lives, this.lives + 1); this.show(); }
  shake(n) { this.quake = n; }
  /** Ein Rätsel ist gelöst. */
  solve() { if (this.over) return; this.solved = true; if (!this.daily) this.score = this.level; play('yay'); this.fx.confetti(-this.w / 2, this.w / 2, -this.h + 60, 50); this.end(); }
  end() { if (this.over) return; this.over = true; setTimeout(() => { this.playing = false; if (this.live) this.result(); }, 1000); }

  frame(ms) {
    if (!this.live) return; const raw = this.last ? (ms - this.last) / 1000 : 0.016, dt = Math.min(0.034, raw); this.last = ms; const c = this.c;
    if (this.playing) { if (!this.over || this.spec !== huepfer) { if (!this.over) this.g.update(dt); } } this.fx.update(dt); this.quake *= Math.pow(0.002, dt);
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.k.width, this.k.height); this.frameOf(c); if (this.quake > 0.3) c.translate(Math.sin(ms * 0.09) * this.quake, Math.cos(ms * 0.11) * this.quake * 0.6); this.g.draw(c); this.fx.draw(c);
    requestAnimationFrame(t => this.frame(t));
  }

  /** Rangliste unter Freunden: die besten fünf und, falls weiter unten, man selbst. Ohne Freunde mit Rekord nichts. */
  board() {
    const list = this.ctx.top?.() || []; if (!list.some(x => !x.me)) return null;
    const me = list.findIndex(x => x.me), rows = list.slice(0, 5).map((x, i) => [i, x]); if (me >= 5) rows.push([me, list[me]]);
    const val = x => this.spec.puzzle ? `Stufe ${x.score}` : `${x.score}`;
    return h('div', { class: 'ranks' }, h('h3', { text: 'Rangliste mit Freunden' }), h('ol', {}, rows.map(([i, x]) => h('li', { class: x.me ? 'me' : null }, h('span', { class: 'rank', text: `${i + 1}.` }), h('span', { class: 'who', text: x.me ? `${x.name} (du)` : x.name }), h('b', { text: val(x) })))));
  }
  intro() {
    if (this.spec.puzzle) return this.puzzleIntro();
    const go = () => { close(); play('yay'); this.go(); }; pop(this.spec.name, [h('h2', { text: this.spec.name }), h('p', { text: this.spec.how }), this.best ? h('p', { class: 'note', text: `Dein Rekord: ${this.best} ${this.spec.unit}` }) : null, this.board(), h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: () => { close(); this.quit(); } }, 'Zurück'), h('button', { class: 'btn green', onclick: go }, 'Los!'))], { locked: true }); }
  puzzleIntro() {
    const go = daily => { close(); play('yay'); this.daily = daily; this.reset(); this.go(); }, next = (this.best || 0) + 1;
    pop(this.spec.name, [h('h2', { text: this.spec.name }), h('p', { text: this.spec.how }), h('p', { class: 'note', text: this.best ? `Geschafft bis Stufe ${this.best}` : 'Die Stufen werden nach und nach schwerer.' }), this.board(),
      h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: () => { close(); this.quit(); } }, 'Zurück'), this.ctx.dailyOpen?.() ? h('button', { class: 'btn', onclick: () => go(true) }, 'Tagesrätsel') : null, h('button', { class: 'btn green', onclick: () => go(false) }, `Stufe ${next}`))], { locked: true });
  }
  pause() { if (!this.playing || this.over) return; this.playing = false; pop('Pause', [h('h2', { text: 'Pause' }), h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: () => { close(); if (this.score > 0) this.result(); else this.quit(); } }, 'Beenden'), h('button', { class: 'btn green', onclick: () => { close(); this.playing = true; } }, 'Weiter'))], { locked: true }); }
  result() {
    this.going = false; if (this.spec.puzzle) return this.puzzleResult();
    const r = this.ctx.finish(this.score, this.bonus, this.extra || {}); this.results.push(r); if (r.record) this.best = this.score; play(r.record ? 'level' : 'yay'); if (r.record) this.fx.confetti(-this.w / 2, this.w / 2, -this.h + 40, 70);
    const n = this.score, u = this.spec.unit === 'Nächte' && n === 1 ? 'Nacht' : this.spec.unit === 'Runden' && n === 1 ? 'Runde' : this.spec.unit === 'Capys' && n === 1 ? 'Capy' : this.spec.unit === 'Paare' && n === 1 ? 'Paar' : this.spec.unit === 'Punkte' && n === 1 ? 'Punkt' : this.spec.unit;
    pop('Ergebnis', [h('h2', { text: r.record ? 'Super gemacht!' : n ? 'Gut gespielt!' : 'Beim nächsten Mal!' }), h('div', { class: 'big', text: n + (this.spec.suffix || '') }), this.spec.suffix ? null : h('p', { text: u }), r.record ? h('div', { class: 'record', text: 'Neuer Rekord!' }) : this.best ? h('p', { class: 'note', text: `Rekord: ${this.best}` }) : null, h('div', { class: 'reward' }, ico('coin'), `+${r.coins}`), r.less ? h('p', { class: 'note', text: 'Heute gab es schon viele Münzen aus Spielen. Morgen gibt es wieder mehr.' }) : null, r.eggs?.length ? h('p', { class: 'note', text: r.eggs.length > 1 ? `${r.eggs.length} neue bemalte Eier im Album!` : 'Ein neues bemaltes Ei im Album!' }) : null, this.spec === wald && n >= 10 ? h('p', { class: 'note', text: 'Zehn Nächte geschafft! Die ganze Bande ist stolz.' }) : null,
      this.board(), h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: () => { close(); this.quit(); } }, 'Fertig'), this.ctx.again() ? h('button', { class: 'btn green', onclick: () => { close(); this.reset(); this.go(); play('tap'); } }, 'Nochmal') : null)], { locked: true });
  }
  puzzleResult() {
    const r = this.ctx.finish(this.score, this.bonus, { daily: this.daily && this.solved }); this.results.push(r); if (r.record) this.best = this.score; play(this.solved ? 'level' : 'no');
    const title = this.solved ? (this.daily ? 'Tagesrätsel gelöst!' : `Stufe ${this.level} geschafft!`) : 'Fast geschafft!';
    pop('Ergebnis', [h('h2', { text: title }), r.tip ? h('p', { class: 'note', text: `Neuer Tipp! Du hast jetzt ${this.ctx.tips?.().n} Tipps.` }) : null, this.solved ? h('div', { class: 'reward' }, ico('coin'), `+${r.coins}`) : h('p', { text: 'Versuch es gleich nochmal. Die Stufe bleibt gleich.' }), r.less ? h('p', { class: 'note', text: 'Heute gab es schon viele Münzen aus Spielen. Morgen gibt es wieder mehr.' }) : null,
      this.board(), h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: () => { close(); this.quit(); } }, 'Fertig'), this.ctx.again() ? h('button', { class: 'btn green', onclick: () => { close(); this.daily = false; this.reset(); this.go(); play('tap'); } }, this.solved ? `Stufe ${(this.best || 0) + 1}` : 'Nochmal') : null)], { locked: true });
  }
  quit() { this.live = false; this.playing = false; this.ro.disconnect(); removeEventListener('keydown', this.keys); removeEventListener('keyup', this.keys); this.root.hidden = true; this.root.replaceChildren(); run = null; this.ctx.quit(this.results); }
}
