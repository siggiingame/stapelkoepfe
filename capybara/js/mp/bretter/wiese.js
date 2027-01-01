// Capy-Wiesenklau: eine Blumenwiese mit 49 Pfosten. Zäune haben die Farbe dessen, der sie baut, und auf jeder eroberten
// Wiese zieht das eigene Capybara ein.

import { Brett as Basis, ease } from './basis.js';
import { dice, flower, spring, tuft } from './schach.js';
import { INK, E, P, R, ink, line, flat, inside, at, cel, clamp, lerp } from '../../pen.js';
import { sprite } from '../../games/kit.js';
import { drawCapy } from '../../capy.js';
import { play } from '../../sound.js';
import { buzz } from '../../haptic.js';
import { SEATS } from '../art.js';
import { DOTS, SIDE, FENCES, FIELDS, UP } from '../regeln/wiese.js';

const PETALS = ['#fff', '#ff9fbd', '#ffd23f', '#c9b2ff'];
/** Ein Zaun von Pfosten zu Pfosten, waagerecht, Nullpunkt in der Mitte. Latten aus Holz, das Brett dazwischen in der Spielerfarbe. */
function fence(c, seat, z) {
  const S = SEATS[seat], lw = clamp(z * 0.045, 1.8, 3.4), l = z * 0.42; flat(c, R(-l, z * 0.06, 2 * l, z * 0.1, z * 0.04), INK, 0.2); cel(c, R(-l, -z * 0.095, 2 * l, z * 0.19, z * 0.05), S.col, S.dark, 0, -z * 0.05, lw);
  for (const i of [-1, 1]) { const x = i * z * 0.17, a = z * 0.05; ink(c, P(`M${x - a} ${z * 0.13} V${-z * 0.12} L${x} ${-z * 0.19} L${x + a} ${-z * 0.12} V${z * 0.13}Z`), '#fbe0b4', lw * 0.85); }
}
function post(c, z) { const lw = clamp(z * 0.055, 2, 3.6); flat(c, E(0, z * 0.07, z * 0.13, z * 0.07), INK, 0.22); ink(c, R(-z * 0.085, -z * 0.06, z * 0.17, z * 0.14, z * 0.05), '#b87a42', lw); ink(c, E(0, -z * 0.06, z * 0.1, z * 0.085), '#e6b57a', lw); line(c, E(0, -z * 0.06, z * 0.04, z * 0.032), lw * 0.5, '#b87a42'); }
/** Eroberte Wiese: in der hellen Spielerfarbe, mit Gras und Blümchen in den Ecken. */
function field(c, seat, z, n) {
  const S = SEATS[seat], a = z * 0.46; cel(c, R(-a, -a, 2 * a, 2 * a, z * 0.12), S.pale, S.col, 0, -z * 0.07, 0); const s = clamp(z / 62, 0.45, 1.3);
  tuft(c, (dice(n) - 0.5) * z * 0.6, -z * 0.24, s * 0.8); for (const [x, y] of [[-0.35, 0.36], [0.35, 0.33]]) flower(c, x * z, y * z, PETALS[Math.floor(dice(n + x * 9) * 4)], s * 0.75);
}

export class Brett extends Basis {
  pick = -1; grown = new Map(); homes = new Map(); again = false;
  get times() { return { zaun: 0.34, wiese: 0.62, weg: 0.3 }; }
  get rest() { return 2200; }
  layout() {
    const { w, h, d } = this, z = this.z = Math.min(104, (Math.min(w, h) - 8) / (SIDE + 0.62)); this.x0 = (w - SIDE * z) / 2; this.y0 = (h - SIDE * z) / 2 + z * 0.03; const { x0, y0 } = this;
    this.far = sprite(w, h, d, c => this.meadow(c), 0, 0); this.pile = sprite(z * 0.6, z * 0.6, d, c => post(c, z)); this.woods = [0, 1].map(s => sprite(z * 1.1, z * 0.7, d, c => fence(c, s, z)));
    const look = i => this.match.roster?.[i]?.capy || { fur: i ? 'himmel' : 'klassisch', outfit: {} }, k = z * 0.00205, pose = { '': { open: 0.3 }, zu: { eyes: 'closed' }, froh: { eyes: 'happy', open: 0.7 }, traurig: { mouth: 'sad', brow: -1.2, lid: 0.25 } };
    this.folk = [0, 1].map(s => Object.fromEntries(Object.entries(pose).map(([n, q]) => [n, sprite(z, z * 1.24, d, c => { c.scale(k, k); flat(c, E(0, 2, 118, 18), INK, 0.16); drawCapy(c, { ...look(s), asleep: false }, q); }, z / 2, z * 1.18)]))); this.lawns = [0, 1].map(s => [0, 1, 2].map(n => sprite(z, z, d, c => field(c, s, z, n * 7 + s * 31)))); this.ends = [x0, y0];
  }
  meadow(c) {
    const { w, h, z, x0, y0 } = this, B = SIDE * z, p = R(2.5, 2.5, w - 5, h - 5, 22); flat(c, p, '#a5dd7f'); inside(c, p, () => {
      for (let i = 0; i < 16; i++) flat(c, E(dice(i) * w, dice(i + 50) * h, z * (0.5 + dice(i + 9)), z * (0.2 + dice(i + 7) * 0.3)), '#b6e892'); const out = (x, y) => x < x0 - z * 0.3 || x > x0 + B + z * 0.3 || y < y0 - z * 0.34 || y > y0 + B + z * 0.3, s = clamp(z / 56, 0.6, 1.5);
      for (let i = 0; i < 90; i++) { const x = dice(i + 100) * w, y = dice(i + 300) * h; if (out(x, y) && x > 12 && x < w - 12 && y > 16 && y < h - 8) { if (i % 3) tuft(c, x, y, s); else flower(c, x, y, PETALS[i % 4], s); } }
      for (let i = 0; i < FIELDS; i++) { const [x, y] = this.mid(i); flat(c, R(x - z * 0.44, y - z * 0.44, z * 0.88, z * 0.88, z * 0.14), (i + Math.floor(i / SIDE)) % 2 ? '#93d16c' : '#9bd874'); if (dice(i + 5) < 0.55) tuft(c, x + (dice(i) - 0.5) * z * 0.4, y + z * 0.1, s * 0.8, '#6dbb50'); else flat(c, E(x + (dice(i) - 0.5) * z * 0.4, y + z * 0.1, z * 0.05), '#fff', 0.9); }
      for (let e = 0; e < FENCES; e++) { const [x, y, up] = this.slot(e); line(c, up ? `M${x} ${y - z * 0.3} V${y + z * 0.3}` : `M${x - z * 0.3} ${y} H${x + z * 0.3}`, Math.max(2.5, z * 0.06), '#7fc15c'); } }); line(c, p, 5);
  }
  mid(i) { return [this.x0 + (i % SIDE + 0.5) * this.z, this.y0 + (Math.floor(i / SIDE) + 0.5) * this.z]; }
  /** Mitte eines Zauns und ob er senkrecht steht. */
  slot(e) { const up = e >= UP, k = up ? e - UP : e, w = up ? DOTS : SIDE, c = k % w, r = Math.floor(k / w); return [this.x0 + (c + (up ? 0 : 0.5)) * this.z, this.y0 + (r + (up ? 0.5 : 0)) * this.z, up]; }

  /* ---------- Tippen: Der nächste freie Platz zählt, losgelassen wird gebaut ---------- */

  near(x, y) { const { z, options } = this; let best = -1, far = 0.72; for (const e of options) { const [a, b, up] = this.slot(e), dx = Math.abs(x - a) / z, dy = Math.abs(y - b) / z, d = up ? Math.hypot(dx, Math.max(0, dy - 0.28)) : Math.hypot(Math.max(0, dx - 0.28), dy); if (d < far) { far = d; best = e; } } return best; }
  aim(x, y) { const e = this.near(x, y); if (e !== this.pick && e >= 0 && this.hold) buzz('tap'); this.pick = e; }
  press(x, y) { if (!this.mine) return; this.hold = true; this.pick = -1; this.aim(x, y); }
  drag(x, y) { if (this.hold) this.aim(x, y); }
  drop(x, y, lost) { const e = this.pick, held = this.hold; this.hold = false; this.pick = -1; if (held && !lost && e >= 0 && this.options.includes(e)) this.move(e); }
  hover(x, y) { this.pick = this.mine && x >= 0 ? this.near(x, y) : -1; this.k.style.cursor = this.pick >= 0 ? 'pointer' : ''; }

  /* ---------- Bewegungen ---------- */

  begin(e) { this.pick = -1; if (e.k === 'zaun') { this.again = false; play('zaun'); if (e.seat === this.seat) buzz('place'); } if (e.k === 'wiese') { play('wiese'); buzz(e.seat === this.seat ? 'clear' : 'tap'); for (const i of e.list) this.homes.set(i, this.t); } this.news(); }
  apply(e) {
    const { st } = this; if (e.k === 'zaun') { const f = st.fence.slice(); f[e.i] = e.seat; this.st = { ...st, fence: f, last: e.i }; } if (e.k !== 'wiese') return;
    const f = st.field.slice(), score = [...st.score]; for (const i of e.list) { f[i] = e.seat; score[e.seat]++; const [x, y] = this.mid(i); this.fx.stars(x, y, 6, this.z * 1.3); } this.st = { ...st, field: f, score }; this.again = e.seat === this.seat;
    if (this.again && score[0] + score[1] < FIELDS) { const [x, y] = this.mid(e.list[0]), size = clamp(this.z * 0.5, 20, 40); this.fx.word(e.list.length > 1 ? 'Zwei auf einmal!' : 'Noch einmal!', clamp(x, size * 3.4, this.w - size * 3.4), Math.max(size, y - this.z * 0.7), { size, life: 1, rot: -0.04 }); }
  }
  after(st) { if (!st.over) this.ended = null; else if (!this.ended) this.ended = { t: this.t }; if (st.turn !== this.seat) this.again = false; this.k.setAttribute('aria-label', `Wiese. ${SEATS[0].name}: ${st.score[0]}, ${SEATS[1].name}: ${st.score[1]}.`); this.news(); }

  /* ---------- Malen ---------- */

  draw(c) {
    if (!this.far) return; const { st, z, t, act, pick, ended } = this; this.far.draw(c, 0, 0); const turn = act?.seat ?? st.turn; if (!st.over) line(c, R(6.5, 6.5, this.w - 13, this.h - 13, 18), 4, SEATS[turn].col);
    const fresh = act?.k === 'wiese' ? new Set(act.list) : null;
    for (let i = 0; i < FIELDS; i++) { const who = fresh?.has(i) ? act.seat : st.field[i]; if (who < 0) continue; const [x, y] = this.mid(i), k = spring(clamp((t - (this.homes.get(i) ?? -9)) / 0.4)); this.lawns[who][i % 3].draw(c, x, y, 0, k); }
    for (let i = 0; i < FIELDS; i++) {
      const who = fresh?.has(i) ? act.seat : st.field[i]; if (who < 0) continue; const [x, y] = this.mid(i), age = t - (this.homes.get(i) ?? -9), k = clamp((age - 0.12) / 0.42), s = ended ? t - ended.t - 0.2 - dice(i) * 0.3 : -1, won = ended && (st.winner === who || st.winner < 0);
      let up = k < 1 ? Math.sin(k * Math.PI) * 0.42 * z : 0, pose = k < 1 || age < 1.2 ? 'froh' : (t * 0.9 + dice(i) * 9) % (3.2 + dice(i + 40) * 2) < 0.13 ? 'zu' : ''; if (s > 0) { pose = won ? 'froh' : 'traurig'; if (won) up = Math.abs(Math.sin(s * 5.2)) * 0.16 * z; } if (k > 0) this.folk[who][pose].draw(c, x, y + z * 0.34 - up, 0, Math.min(1, k * 2.4), Math.min(1, k * 2.4) * (1 + Math.sin(t * 2 + i) * 0.014));
    }
    const wood = (e, seat, a = 1, up = 0, s = 1) => { const [x, y, v] = this.slot(e); if (a < 1) c.globalAlpha = a; this.woods[seat].draw(c, x, y - up, v ? Math.PI / 2 : 0, s); c.globalAlpha = 1; };
    for (let e = 0; e < FENCES; e++) if (st.fence[e] >= 0) { if (e === st.last && !st.over) { const [x, y, v] = this.slot(e); c.globalAlpha = 0.5 + 0.25 * Math.sin(t * 4); line(c, v ? `M${x} ${y - z * 0.36} V${y + z * 0.36}` : `M${x - z * 0.36} ${y} H${x + z * 0.36}`, z * 0.44, '#fff6a8'); c.globalAlpha = 1; } wood(e, st.fence[e]); }
    if (pick >= 0) { const [x, y, v] = this.slot(pick); c.globalAlpha = 0.5; line(c, v ? `M${x} ${y - z * 0.36} V${y + z * 0.36}` : `M${x - z * 0.36} ${y} H${x + z * 0.36}`, z * 0.42, '#fff'); c.globalAlpha = 1; wood(pick, this.seat, 0.72, Math.abs(Math.sin(t * 5)) * 0.04 * z); }
    for (let i = 0; i < DOTS * DOTS; i++) this.pile.draw(c, this.x0 + i % DOTS * z, this.y0 + Math.floor(i / DOTS) * z);
    if (act?.k === 'zaun') { const k = this.part; wood(act.i, act.seat, Math.min(1, k * 4), lerp(0.7, 0, ease(Math.min(1, k * 1.5))) * z, 1 + 0.25 * (1 - spring(k))); }
  }

  /* ---------- Texte ---------- */

  say(mine) { const { st } = this; if (st.over) return ''; if (mine && this.again) return 'Noch einmal! Du darfst gleich weiterbauen.'; return mine && !st.fence.includes(this.seat) ? 'Du bist dran! Tipp zwischen zwei Pfosten.' : ''; }
  note(seat) { const n = this.st.score[seat]; return n === 1 ? '1 Wiese' : `${n} Wiesen`; }
}

export function thumb(c, w, h) {
  const z = h * 0.5, x0 = w / 2 - z * 1.5, y0 = h * 0.07; c.fillStyle = '#a5dd7f'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const x = (0.04 + dice(i) * 0.16 + (i % 2 ? 0.76 : 0)) * w, y = (0.15 + dice(i + 20) * 0.8) * h; if (i % 3) tuft(c, x, y, h / 120); else flower(c, x, y, PETALS[i % 4], h / 110); }
  const capy = (i, r, seat) => at(c, x0 + (i + 0.5) * z, y0 + (r + 0.5) * z, () => { field(c, seat, z, i * 5 + r); c.translate(0, z * 0.35); c.scale(z * 0.0021, z * 0.0021); drawCapy(c, { fur: seat ? 'himmel' : 'klassisch', outfit: { hat: seat ? null : 'yuzu' } }, { eyes: i === 1 ? 'happy' : 'open', open: 0.5 }); });
  capy(0, 0, 1); capy(1, 1, 0); capy(1, 0, 0); const f = (x, y, v, s) => at(c, x0 + x * z, y0 + y * z, () => fence(c, s, z), v ? Math.PI / 2 : 0);
  f(0.5, 0, 0, 1); f(1.5, 0, 0, 0); f(0, 0.5, 1, 1); f(1, 0.5, 1, 1); f(2, 0.5, 1, 0); f(0.5, 1, 0, 1); f(1.5, 1, 0, 0); f(1, 1.5, 1, 0); f(2, 1.5, 1, 1); f(2.5, 1, 0, 1); for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) at(c, x0 + i * z, y0 + r * z, () => post(c, z));
}
