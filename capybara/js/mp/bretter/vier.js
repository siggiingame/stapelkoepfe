// Das Brett für die Capy-Viererreihe: ein Holzgestell mit Bambuspfosten auf der Wiese, 7 Spalten und 6 Reihen.
//
// Gemalt wird in Schichten: Rückwand, Steine, Vorderwand mit Löchern. So fallen die Steine wirklich hinter dem Gestell herunter.

import { Brett as Basis, ease } from './basis.js';
import { INK, TAU, P, E, R, ink, line, flat, inside, at, cel, starPath, clamp, lerp } from '../../pen.js';
import { sprite } from '../../games/kit.js';
import { drawCapy } from '../../capy.js';
import { WEAR } from '../../wear.js';
import { play } from '../../sound.js';
import { buzz } from '../../haptic.js';
import { SEATS } from '../art.js';
import { COLS, ROWS } from '../regeln/vier.js';

/* ---------- Spielsteine ---------- */

// Jeder Stein trägt sein Zeichen auf dem Kopf: Orange eine Yuzu, Blau einen Wassertropfen. So erkennt man sie auch ohne Farbe.
const YUZU = { slot: 'hat', draw(c, t) { c.save(); c.translate(0, 10); c.scale(1.3, 1.3); WEAR.yuzu.draw(c, t); c.restore(); } };
const DROP = { slot: 'hat', draw(c) { cel(c, P('M0 -112 C14 -86 44 -62 44 -28 C44 4 24 18 0 18 C-24 18 -44 4 -44 -28 C-44 -62 -14 -86 0 -112Z'), '#d9f5ff', '#8fd3f2', -8, -6, 7); line(c, 'M-24 -30 Q-24 -8 -8 -2', 8, '#fff'); } };
const FACES = [{ look: { fur: 'aprikose', outfit: {} }, topper: YUZU }, { look: { fur: 'himmel', outfit: {} }, topper: DROP }];
/** Spielstein von Platz `who`, s ist der Durchmesser, der Nullpunkt die Mitte. */
export function disc(c, who, s, pose = {}) {
  const S = SEATS[who], F = FACES[who]; c.save(); c.scale(s / 100, s / 100); cel(c, E(0, 0, 47.5), S.col, S.dark, -4, -5, 0);
  // Rand: Orange hat Kerben wie eine Yuzu-Scheibe, Blau kleine Tropfen
  for (let i = 0; i < 12; i++) at(c, 0, 0, () => who ? flat(c, E(0, -40.5, 2.7), '#fff', 0.85) : line(c, 'M0 -44 V-37', 3.2, '#fff3cf'), i / 12 * TAU + TAU / 24);
  line(c, E(0, 0, 47.5), 4.5); ink(c, E(0, 0, 34), S.pale, 3.4);
  c.save(); c.beginPath(); c.rect(-60, -80, 120, 82); c.arc(0, 0, 33.6, 0, Math.PI); c.clip(); c.translate(0, 65); c.scale(0.258, 0.258); drawCapy(c, F.look, { eyes: 'open', open: 0.35, topper: F.topper, ...pose }); c.restore(); c.restore();
}

/* ---------- Kulisse ---------- */

const tuft = (c, x, y, s = 1, col = '#5da847') => at(c, x, y, () => line(c, 'M-6 0 Q-7 -8 -10 -10 M0 0 V-13 M6 0 Q7 -8 10 -10', 3, col), 0, s);
const bloom = (c, x, y, r, col) => at(c, x, y, () => { for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - 1.57; ink(c, E(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.44), col, 1.8); } flat(c, E(0, 0, r * 0.36), '#ffd23f'); });
/** Himmel, Hügel und Wiese. ground ist die Höhe, auf der das Gestell steht. */
function scene(c, w, h, ground, z) {
  const p = R(2.5, 2.5, w - 5, h - 5, 22); c.save(); c.clip(p); flat(c, R(0, 0, w, h, 0), '#c9eefa');
  for (const [x, y, s] of [[0.1, 0.09, 1], [0.86, 0.06, 0.8], [0.97, 0.36, 0.9], [0.02, 0.42, 0.8]]) at(c, x * w, y * h, () => { for (const [a, b, r] of [[-20, 2, 13], [0, -5, 18], [20, 2, 13]]) flat(c, E(a, b, r, r * 0.8), '#fff', 0.85); }, 0, s * clamp(z / 46, 0.7, 1.5));
  flat(c, P(`M0 ${ground - z * 1.5} Q${w * 0.2} ${ground - z * 2.7} ${w * 0.46} ${ground - z * 1.1} T${w} ${ground - z * 1.9} V${h} H0Z`), '#bfe8a0'); const g = P(`M0 ${ground - z * 0.3} Q${w * 0.3} ${ground - z * 0.62} ${w * 0.55} ${ground - z * 0.32} T${w} ${ground - z * 0.4} V${h} H0Z`); flat(c, g, '#93d86c'); line(c, `M0 ${ground - z * 0.3} Q${w * 0.3} ${ground - z * 0.62} ${w * 0.55} ${ground - z * 0.32} T${w} ${ground - z * 0.4}`, 3, '#6fbf50');
  for (let i = 0; i < 7; i++) flat(c, E((0.08 + i * 0.29 % 1) * w, ground + z * 0.3 + (i * 0.43 % 1) * Math.max(0, h - ground), z * 1.1, z * 0.3), '#a3e27d'); c.restore(); line(c, p, 5);
}

/* ---------- Das Brett ---------- */

// Alle Maße in Feldgrößen: über dem Gestell eine freie Reihe für den schwebenden Stein, unten Platz für die Füße.
const SIDE = 0.3, HOVER = 1.02, TOP = 0.14, BASE = 0.2, FEET = 0.4, WIDE = COLS + SIDE * 2, HIGH = HOVER + TOP + ROWS + BASE + FEET;
const G = 34, LEAD = 0.5, HOLE = 0.41, STONE = 0.93;

export class Brett extends Basis {
  /** Fallzeit für d Felder: erst frei nach unten, dann ein kleiner und ein winziger Hüpfer. */
  fall(d) { const a = Math.sqrt(2 * d / G), h1 = 0.05 + d * 0.045, b = 2 * Math.sqrt(2 * h1 / G), h2 = h1 * 0.18, e = 2 * Math.sqrt(2 * h2 / G); return { a, b, e, h1, h2, all: a + b + e }; }
  /** Höhe über dem Ziel nach t Sekunden. */
  above(d, t) { const f = this.fall(d); if (t < 0) return d; if (t < f.a) return d - G * t * t / 2; t -= f.a; if (t < f.b) return G * t * (f.b - t) / 2; t -= f.b; return t < f.e ? G * t * (f.e - t) / 2 : 0; }
  drop0(r) { return ROWS - r + TOP + HOVER / 2 - 0.5; }
  get times() { return { fall: e => (e.seat === this.seat ? 0.02 : LEAD) + this.fall(this.drop0(e.r)).all + 0.06, weg: 0.3 }; }

  layout() {
    const { w, h, d } = this, z = Math.min((w - 8) / WIDE, (h - 6) / HIGH), restX = w - WIDE * z, restY = h - HIGH * z, low = restY > 0 ? restY * 0.68 : 0;
    const x0 = (w - COLS * z) / 2, y0 = restY - low + 3 + (HOVER + TOP) * z, ground = y0 + (ROWS + BASE + FEET * 0.55) * z; Object.assign(this, { z, x0, y0, ground });
    this.far = sprite(w, h, d, c => scene(c, w, h, ground, z), 0, 0); const wide = COLS * z, high = ROWS * z, m = SIDE * z, pad = 12, box = [wide + m * 2 + pad * 2, high + (TOP + BASE + FEET) * z + z * 0.6 + pad * 2], ox = m + pad, oy = TOP * z + z * 0.4 + pad;
    this.wall = sprite(...box, d, c => this.rear(c, z), ox, oy); this.front = sprite(...box, d, c => this.panel(c, z), ox, oy);
    // Steine in drei Mienen. Die großen für die Gewinnreihe sind dieselben, nur etwas größer gemalt.
    const s = z * STONE; this.stones = [0, 1].map(who => Object.fromEntries([['open', {}], ['happy', { eyes: 'happy', open: 0.6 }], ['blink', { eyes: 'closed', open: 0 }], ['wide', { eyes: 'wide', mouth: 'o' }]].map(([k, pose]) => [k, sprite(s + 6, s * 1.16 + 6, d * 1.05, c => disc(c, who, s, pose), s / 2 + 3, s * 0.64 + 3)])));
    this.pals(w, h, restX, low);
  }
  /** Bleibt neben oder unter dem Gestell Platz, schauen die beiden Capybaras zu. Jedes hat einen Vorrat seiner Steine. */
  pals(w, h, restX, low) {
    const { z, d, match } = this, side = restX / 2, room = Math.max(side - 8, 0); this.crowd = null; let k, y, xs;
    if (room > 58) { k = Math.min(room / 262, h / 640, 0.42); y = this.ground + z * 0.18; xs = [side * 0.46, w - side * 0.46]; } else if (low > 62) { k = Math.min(low * 1.12 / 400, w * 0.24 / 262, 0.42); y = h - Math.max(14, low * 0.16); xs = [w * 0.17, w * 0.83]; } else return;
    // Mein Capybara sitzt links, das andere rechts
    const who = [this.seat, 1 - this.seat], look = i => match.roster?.[i]?.capy || FACES[i].look, pose = { calm: { open: 0.3 }, happy: { eyes: 'happy', open: 0.8, armL: 0.9, armR: 0.9 }, sad: { mouth: 'sad', lid: 0.35, brow: 0.8 } };
    this.crowd = who.map((seat, i) => ({ seat, x: xs[i], y, k, face: Object.fromEntries(Object.entries(pose).map(([n, q]) => [n, null])), pose, make: n => sprite(360 * k, 500 * k, d, c => { c.scale(k, k); flat(c, E(0, 0, 128, 20), INK, 0.2); drawCapy(c, look(seat), { lookX: i ? -0.5 : 0.5, lookY: -0.35, ...pose[n] }); }, 180 * k, 470 * k) }));
    const r = clamp(k * 118, 20, z * 0.8); this.heap = { r, dx: 176 * k }; this.pile = [0, 1].map(s => sprite(r * 2.5, r * 1.7, d, c => { for (const [x, y] of [[-0.56, 0], [0.56, 0.04]]) at(c, x * r, y * r + r * 0.3, () => disc(c, s, r)); }, r * 1.25, r));
  }

  /** Rückwand: durch die Löcher zu sehen. */
  rear(c, z) {
    const a = COLS * z, b = ROWS * z; flat(c, R(-z * 0.04, -z * 0.05, a + z * 0.08, b + z * 0.1, z * 0.3), '#f3d9a8'); for (let i = 0; i < COLS; i++) flat(c, R(i * z + z * 0.06, 0, z * 0.88, b, 0), i % 2 ? '#fff0cf' : '#fdeac2');
    // Schatten, den die dicke Vorderwand in jedes Loch wirft
    for (let i = 0; i < COLS * ROWS; i++) { const x = (i % COLS + 0.5) * z, y = (Math.floor(i / COLS) + 0.5) * z; inside(c, E(x, y, z * HOLE + 1), () => { const p = new Path2D(); p.rect(x - z, y - z, z * 2, z * 2); p.addPath(E(x + z * 0.05, y + z * 0.08, z * HOLE)); c.fillStyle = '#d9b67c'; c.fill(p, 'evenodd'); }); }
  }
  /** Vorderwand mit Löchern, dazu Pfosten und Füße. */
  panel(c, z) {
    const a = COLS * z, b = ROWS * z, lw = clamp(z * 0.085, 3, 6), k = document.createElement('canvas'), d = this.d, m = z * 0.5, W = a + m * 2, H = b + m * 2; k.width = Math.ceil(W * d); k.height = Math.ceil(H * d); const q = k.getContext('2d'); q.scale(d, d); q.translate(m, m);
    // Bambuspfosten und Füße stehen hinter der Wand
    const pole = (x, y, l, r = 0) => at(c, x, y, () => { const p = R(-z * 0.13, 0, z * 0.26, l, z * 0.12); cel(c, p, '#a6d96b', '#79b548', -z * 0.05, -z * 0.03, lw); inside(c, p, () => { for (let i = z * 0.62; i < l; i += z * 1.24) { line(c, `M${-z * 0.2} ${i} H${z * 0.2}`, lw * 1.4, '#5f9a38'); line(c, `M${-z * 0.2} ${i - lw * 0.9} H${z * 0.2}`, lw * 0.6, '#cfee9b'); } }); }, r);
    for (const s of [0, 1]) { const x = s ? a + z * 0.1 : -z * 0.1, o = s ? 1 : -1; at(c, x + o * z * 0.02, b + z * 0.06, () => { cel(c, P(`M${-z * 0.34} ${z * 0.5} L${-z * 0.12} ${z * 0.1} H${z * 0.12} L${z * 0.34} ${z * 0.5} Q0 ${z * 0.62} ${-z * 0.34} ${z * 0.5}Z`), '#c98a4f', '#a0672f', -z * 0.05, -z * 0.04, lw); }); pole(x, -z * 0.34, b + z * 0.72); }
    const p = R(-z * 0.1, -z * TOP, a + z * 0.2, b + z * (TOP + BASE * 0.8), z * 0.34); cel(q, p, '#dca267', '#b87a42', -z * 0.07, -z * 0.09, 0);
    inside(q, p, () => { for (let i = 0; i < 11; i++) { const y = -z * 0.06 + i * b / 10.4; line(q, `M${(i * 0.37 % 0.5) * a} ${y} q${z * 0.9} ${z * (i % 2 ? 0.07 : -0.07)} ${z * 1.9} 0`, Math.max(1.6, z * 0.035), '#cb8f54'); } flat(q, R(-z * 0.1, -z * TOP, a + z * 0.2, z * 0.07, z * 0.03), '#f0c08a'); });
    for (let i = 0; i < COLS * ROWS; i++) { const x = (i % COLS + 0.5) * z, y = (Math.floor(i / COLS) + 0.5) * z; flat(q, E(x - z * 0.012, y - z * 0.02, z * (HOLE + 0.045)), '#c1834a'); flat(q, E(x + z * 0.015, y + z * 0.03, z * (HOLE + 0.035)), '#f0c08a'); }
    q.globalCompositeOperation = 'destination-out'; for (let i = 0; i < COLS * ROWS; i++) flat(q, E((i % COLS + 0.5) * z, (Math.floor(i / COLS) + 0.5) * z, z * HOLE), '#000'); q.globalCompositeOperation = 'source-over';
    for (let i = 0; i < COLS * ROWS; i++) line(q, E((i % COLS + 0.5) * z, (Math.floor(i / COLS) + 0.5) * z, z * HOLE), Math.max(2, lw * 0.72)); line(q, p, lw); for (const x of [z * 0.02, a - z * 0.02]) for (const y of [z * 0.02, b + z * 0.03]) flat(q, E(x, y, z * 0.04), '#8a5a2f');
    c.drawImage(k, -m, -m, W, H); k.width = k.height = 0; for (const [x, y, s] of [[-0.42, 0.62, 1], [0.24, 0.66, 0.8], [COLS - 0.2, 0.66, 0.85], [COLS + 0.4, 0.6, 1]]) tuft(c, x * z, b + y * z, s * clamp(z / 42, 0.7, 2));
  }

  /* ---------- Bewegungen ---------- */

  begin(e) { if (e.k !== 'fall') return; if (e.seat === this.seat) { this.falling(); } else this.from = this.aim ?? 3; this.sel = -1; this.news(); }
  falling() { play('fallen'); }
  apply(e) { if (e.k === 'fall') { const st = this.st = { ...this.st, cells: [...this.st.cells], turn: 1 - e.seat }; st.cells[st.last = e.r * COLS + e.c] = e.seat; if (e.seat === this.seat) this.mineAt = e.c; } }
  after(st) {
    if (!st.over) { this.won = undefined; } else if (this.won === undefined) {
      this.won = this.t; this.band = this.bands(st); this.stars = 0; if (st.line && this.w && !this.quiet) { const size = clamp(Math.min(this.w, this.h) * 0.115, 32, 66); this.fx.word('Viererreihe!', this.w / 2, Math.max(size, this.y0 - this.z * 0.55), { size, life: 1.9, rot: -0.04 }); play(st.winner === this.seat ? 'yay' : 'star'); buzz(st.winner === this.seat ? 'combo' : 'over'); }
    } this.news();
  }
  jump(st) { this.quiet = true; this.sel = -1; super.jump(st); this.quiet = false; }
  get rest() { return this.st.line ? 2700 : 1500; }
  /** Anfang und Ende jeder Linie, die durch den letzten Stein geht. */
  bands(st) { if (!st.line) return []; const on = new Set(st.line), c = st.last % COLS, r = Math.floor(st.last / COLS), out = []; for (const [x, y] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const has = i => { const a = c + x * i, b = r + y * i; return a >= 0 && a < COLS && b >= 0 && b < ROWS && on.has(b * COLS + a); }; let i = 0, j = 0; while (has(i - 1)) i--; while (has(j + 1)) j++; if (j - i >= 3) out.push({ a: [c + x * i, r + y * i], b: [c + x * j, r + y * j] }); } return out; }

  /* ---------- Tippen und Ziehen ---------- */

  col(x) { return clamp(Math.floor((x - this.x0) / this.z), 0, COLS - 1); }
  near(x, y) { return x > this.x0 - this.z && x < this.x0 + (COLS + 1) * this.z && y > -this.z && y < this.h + this.z; }
  press(x, y) { if (!this.mine || !this.near(x, y)) return; this.hold = true; this.choose(this.col(x)); }
  drag(x, y) { if (!this.hold) return; if (this.near(x, y)) this.choose(this.col(x)); else this.sel = -1; }
  choose(c) { if (c !== this.sel) { this.sel = c; buzz('tap'); } }
  drop(x, y, lost) {
    const c = this.sel, held = this.hold; this.hold = false; if (!held || lost || c < 0 || !this.near(x, y)) { if (held) this.sel = -1; return; }
    if (this.options.includes(c)) { this.mineAt = c; this.move(c); } else if (this.mine) { this.full = { c, t: this.t }; play('no'); this.fx.word('Voll!', this.x0 + (c + 0.5) * this.z, this.y0 - this.z * 0.1, { size: clamp(this.z * 0.62, 24, 44), life: 0.8, col: '#fff3b0' }); this.sel = -1; }
  }
  hover(x, y) { const on = this.mine && x >= 0 && this.near(x, y); this.sel = on ? this.col(x) : -1; this.k.style.cursor = on ? 'pointer' : ''; }

  /* ---------- Malen ---------- */

  spot(i) { return [this.x0 + (i % COLS + 0.5) * this.z, this.y0 + (ROWS - Math.floor(i / COLS) - 0.5) * this.z]; }
  draw(c) {
    if (!this.stones) return; const { st, act, t, z, x0, y0, stones } = this, over = st.over && this.won !== undefined, age = over ? t - this.won : 0; this.far.draw(c, 0, 0);
    // Wer ist dran? Der Rand leuchtet in seiner Farbe.
    const turn = act?.k === 'fall' ? act.seat : st.turn; if (!st.over) line(c, R(6.5, 6.5, this.w - 13, this.h - 13, 18), 4, SEATS[turn].col);
    let y = 0, drop = null; if (act?.k === 'fall') { const lead = act.seat === this.seat ? 0.02 : LEAD, d = this.drop0(act.r), q = act.t - lead, f = this.fall(d); if (q >= 0 && !act.go) { act.go = true; if (act.seat !== this.seat) this.falling(); } y = this.above(d, q); if (q >= f.a && !act.hit) { act.hit = true; play('klack'); this.knock = { t, c: act.c, p: clamp(d / 6.5, 0.35, 1) }; if (act.seat === this.seat) buzz('place'); } drop = { x: x0 + (act.c + 0.5) * z, y: y0 + (ROWS - act.r - 0.5) * z - y * z, inside: y < ROWS - act.r - 0.4 + TOP, lead: q < 0 ? 1 + q / lead : 1 }; }
    // Nach dem Aufkommen wackelt das Gestell ein wenig
    const k = this.knock ? t - this.knock.t : 9, sway = k < 0.6 ? Math.sin(k * 34) * Math.exp(-k * 7) * 0.011 * this.knock.p : 0; c.save(); if (sway) { c.translate(this.w / 2, this.ground); c.rotate(sway); c.translate(-this.w / 2, -this.ground); }
    this.wall.draw(c, x0, y0); const my = !act && this.mine && !st.over, sel = my ? this.sel ?? -1 : -1, free = sel >= 0 && this.options.includes(sel); let land = -1; if (free) { let r = 0; while (st.cells[r * COLS + sel] >= 0) r++; land = r * COLS + sel; c.globalAlpha = 0.5; c.fillStyle = SEATS[this.seat].pale; c.fillRect(x0 + sel * z + z * 0.05, y0, z * 0.9, ROWS * z); c.globalAlpha = 1; }
    const lit = over && st.line ? new Set(st.line) : null;
    for (let i = 0; i < st.cells.length; i++) { const who = st.cells[i]; if (who < 0 || lit?.has(i)) continue; let [x, q] = this.spot(i); if (k < 0.5 && i % COLS === this.knock.c) q -= Math.max(0, Math.sin((k - 0.03 * (ROWS - Math.floor(i / COLS))) * 20)) * Math.exp(-k * 9) * z * 0.07; stones[who][this.mien(i, who, over)].draw(c, x, q); }
    if (land >= 0) { const [x, q] = this.spot(land); c.globalAlpha = 0.42 + 0.14 * Math.sin(t * 5); stones[this.seat].open.draw(c, x, q); c.globalAlpha = 1; }
    if (drop?.inside) stones[act.seat][y > 0.2 ? 'wide' : 'open'].draw(c, drop.x, drop.y); if (lit) { c.globalAlpha = 0.5 * Math.min(1, age * 3); c.fillStyle = '#fff6e2'; c.fillRect(x0, y0, COLS * z, ROWS * z); c.globalAlpha = 1; }
    this.front.draw(c, x0, y0); if (st.last >= 0 && !over && st.cells[st.last] >= 0) { const [x, q] = this.spot(st.last), a = 0.62 + 0.3 * Math.sin(t * 4); c.globalAlpha = a; line(c, E(x, q, z * (HOLE - 0.045)), Math.max(2.4, z * 0.065), '#fff'); c.globalAlpha = 1; }
    if (this.full && t - this.full.t < 0.5) { const q = t - this.full.t, p = R(x0 + this.full.c * z + z * 0.04, y0 + z * 0.02, z * 0.92, ROWS * z - z * 0.04, z * 0.4); c.globalAlpha = 0.45 * (1 - q / 0.5); flat(c, p, '#ff7b7b', c.globalAlpha); c.globalAlpha = 1; }
    c.restore(); if (this.crowd) for (const q of this.crowd) this.pal(c, q, turn, over);
    if (lit) this.glory(c, st, age);
    // Der schwebende Stein: meiner über der gewählten Spalte, sonst der des Gegners
    const hy = y0 - (TOP + HOVER / 2) * z; if (drop && !drop.inside) { const x = act.seat === this.seat ? drop.x : lerp(x0 + ((this.from ?? 3) + 0.5) * z, drop.x, ease(clamp(drop.lead * 1.7))), bob = drop.lead < 1 ? Math.sin(t * 4) * z * 0.03 * (1 - drop.lead) : 0; stones[act.seat].wide.draw(c, x, drop.y + bob); }
    else if (!act && !st.over && !this.queue.length) {
      const own = st.turn === this.seat, target = own ? (sel >= 0 ? sel : this.mineAt ?? 3) : this.aimAt(), live = own && sel >= 0; this.aim = this.aim === undefined ? target : lerp(this.aim, target, live ? 0.35 : 0.12); const x = x0 + (this.aim + 0.5) * z, q = hy + Math.sin(t * 3.2) * z * 0.035; c.globalAlpha = own ? 1 : 0.62; stones[st.turn][this.wink(t) ? 'blink' : 'open'].draw(c, x, q); c.globalAlpha = 1;
      if (own) { const a = z * 0.13, b = Math.sin(t * 6) * z * 0.03, py = y0 - z * (TOP + 0.035) + b; if (z > 30) ink(c, P(`M${(x - a).toFixed(1)} ${(py - a * 0.55).toFixed(1)} H${(x + a).toFixed(1)} L${x.toFixed(1)} ${(py + a * 0.65).toFixed(1)}Z`), SEATS[this.seat].col, Math.max(2, z * 0.05)); }
    }
  }
  /** Der Stein des Gegners wandert beim Überlegen langsam hin und her. */
  aimAt() { return 3 + Math.sin(this.t * 0.55) * 1.6; }
  wink(t) { return t % 3.4 < 0.13; }
  mien(i, who, over) { if (over) return this.st.winner === who || this.st.winner < 0 ? 'happy' : 'blink'; return (this.t * 0.31 + i * 0.377) % 1 < 0.035 ? 'blink' : 'open'; }
  /** Zuschauer: hüpfen, wenn sie dran sind oder gewonnen haben. */
  pal(c, q, turn, over) {
    const { t, st } = this, won = over && (st.winner === q.seat || st.winner < 0), n = over ? won ? 'happy' : 'sad' : 'calm', hop = won ? Math.abs(Math.sin(t * 6)) * 26 : !over && turn === q.seat ? Math.abs(Math.sin(t * 2.6)) * 7 : 0, face = q.face[n] ??= q.make(n);
    const s = q === this.crowd[0] ? 1 : -1; this.pile[q.seat].draw(c, clamp(q.x + s * this.heap.dx, this.heap.r * 1.2, this.w - this.heap.r * 1.2), q.y - this.heap.r * 0.45); face.draw(c, q.x, q.y - hop * q.k, 0, 1, 1 + (won ? 0 : Math.sin(t * 2.2 + q.seat) * 0.012));
  }
  /** Gewonnen: Ein goldenes Band wächst durch die Reihe, dann hüpfen die Steine nacheinander. */
  glory(c, st, age) {
    const { z, stones } = this, grow = ease(clamp(age / 0.45)), lw = clamp(z * 0.085, 3, 6); for (const pass of [0, 1, 2]) for (const { a, b } of this.band) { const [x, y] = this.spot(a[1] * COLS + a[0]), [p, q] = this.spot(b[1] * COLS + b[0]), d = new Path2D(); d.moveTo(x, y); d.lineTo(lerp(x, p, grow), lerp(y, q, grow)); line(c, d, z * 0.99 + (pass ? 0 : lw * 2) - (pass === 2 ? z * 0.12 : 0), [INK, '#ffc928', '#ffe680'][pass]); }
    const list = [...st.line].sort((a, b) => a % COLS - b % COLS || a - b), n = list.length; list.forEach((i, j) => { const [x, y] = this.spot(i), q = (age - 0.35 - j * 0.13) % 1.7, on = age > 0.35 + j * 0.13 && q < 0.42, hop = on ? Math.sin(q / 0.42 * Math.PI) : 0; if (on && this.stars <= j) { this.stars = j + 1; this.fx.stars(x, y, 6, z * 1.5); play('pop'); } const s = 1.02 + hop * 0.14; stones[st.winner].happy.draw(c, x, y - hop * z * 0.26, Math.sin(age * 5 + j) * 0.05, s, s); });
    if (n && age > 0.9) for (let i = 0; i < 3; i++) { const [x, y] = this.spot(list[(i * 2 + Math.floor(age * 1.4)) % n]), q = (age * 1.4 + i / 3) % 1; at(c, x + Math.sin(i * 5 + Math.floor(age * 1.4)) * z * 0.42, y - z * 0.36, () => ink(c, starPath(z * 0.16 * Math.sin(q * Math.PI)), '#fff3b0', 2), age * 2); }
  }

  /* ---------- Texte ---------- */

  say(mine, name) { const { st } = this; if (st.over) return ''; const turn = this.act?.k === 'fall' ? 1 - this.act.seat : st.turn; if (turn !== this.seat) return `${name} überlegt …`; return st.cells.some(x => x === this.seat) ? 'Du bist dran!' : 'Du bist dran! Such dir eine Spalte aus.'; }
  note(seat) { const n = this.match.wins?.[seat] || 0; return n ? `${SEATS[seat].name}, ${n} ${n === 1 ? 'Sieg' : 'Siege'}` : SEATS[seat].name; }
}

/** Vorschaubild: ein Stück vom Gestell, in dem gerade ein Stein herunterfällt. */
export function thumb(c, w, h) {
  const z = h * 0.33, x0 = w / 2 - z * 2, y0 = h * 0.29, cells = [[-1, 1, 0, -1], [0, 1, 0, 1]]; c.fillStyle = '#c9eefa'; c.fillRect(0, 0, w, h); flat(c, E(w * 0.2, h * 0.22, 15, 6), '#fff'); flat(c, E(w * 0.5, h * 1.05, w * 0.75, h * 0.36), '#93d86c');
  const p = R(x0 - z * 0.14, y0 - z * 0.1, z * 4.28, z * 2.2, z * 0.22); cel(c, p, '#dca267', '#b87a42', -2, -3, 3.6); cells.forEach((row, r) => row.forEach((who, i) => { const x = x0 + (i + 0.5) * z, y = y0 + (r + 0.5) * z; ink(c, E(x, y, z * 0.42), '#fdeac2', 2.6); if (who >= 0) at(c, x, y, () => disc(c, who, z * 0.86)); }));
  at(c, x0 + z * 3.5, y0 - z * 0.28, () => disc(c, 0, z * 0.95, { eyes: 'happy', open: 0.6 }), 0.1); for (const x of [0.07, 0.93]) tuft(c, w * x, h * 0.95, h / 110);
}
