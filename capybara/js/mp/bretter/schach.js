// Capy-Schach: das Brett aus Holz und die 32 verkleideten Capybaras.
//
// Alle Figuren sind in Feldeinheiten gemalt: Ein Feld ist 100 breit, der Nullpunkt liegt in der Feldmitte.
// Helles Fell ist Weiß, dunkles Fell ist Schwarz. Sockel und Stoff haben die Farbe des Spielers und tragen sein Zeichen.

import { Brett as Basis, ease } from './basis.js';
import { INK, TAU, P, E, R, ink, line, flat, inside, at, cel, starPath, clamp, lerp, rand } from '../../pen.js';
import { drawCapy } from '../../capy.js';
import { sprite } from '../../games/kit.js';
import { play } from '../../sound.js';
import { buzz } from '../../haptic.js';
import { SEATS, mark } from '../art.js';

const L = 3.4;

/* ---------- Kopf ---------- */

const SKULL = 'M-62 -96 C-24 -105 24 -105 62 -96 C96 -87 106 -54 111 -12 C114 16 120 37 116 59 C110 91 62 98 0 98 C-62 98 -110 91 -116 59 C-120 37 -114 16 -111 -12 C-106 -54 -96 -87 -62 -96 Z';
let mask = null;
/** Nur der Kopf eines Capybaras, Nullpunkt am Kinn. `fat` macht den Umriss außen dicker, damit er auch klein kräftig bleibt. */
export function kopf(c, look, s, pose = {}, fat = 12) {
  c.save(); c.scale(s, s); c.translate(0, 122);
  if (fat) at(c, 0, -227, () => { line(c, SKULL, 5.5 + fat * 2); if (!pose.topper?.noEars) for (const q of [-1, 1]) line(c, E(q * 82, -96, 22, 24), 5.5 + fat * 2); }, 0, 1.07);
  if (!mask) { mask = new Path2D(); mask.rect(-500, -1300, 1000, 1110); const m = new DOMMatrix([1.115, 0, 0, 1.115, 0, -227]); mask.addPath(new Path2D(SKULL), m); }
  c.clip(mask); drawCapy(c, look, pose); c.restore();
}

/* ---------- Kopfbedeckungen: Nullpunkt oben auf dem Scheitel, Maße wie bei der Kleidung ---------- */

const GOLD = '#ffd23f', DEEP = '#eda91b';
const HATS = {
  koenig: { draw(c) {
    ink(c, P('M-66 0 C-74 -74 74 -74 66 0Z'), '#e8505b', 9); const k = P('M-78 18 L-92 -58 L-48 -26 L0 -92 L48 -26 L92 -58 L78 18 Q0 40 -78 18Z'); cel(c, k, GOLD, DEEP, -8, -7, 13);
    for (const [x, y] of [[-92, -62], [0, -98], [92, -62]]) ink(c, E(x, y, 14), '#fff1a6', 9); ink(c, E(0, -10, 14, 15), '#e8505b', 8); for (const s of [-1, 1]) ink(c, E(s * 42, -8, 9), '#5cc8f2', 7);
  } },
  dame: { draw(c) {
    // Lange Wimpern, dann das Diadem mit fünf Perlen
    for (const s of [-1, 1]) line(c, `M${s * 92} 58 L${s * 110} 48 M${s * 95} 68 L${s * 116} 64`, 8);
    for (const [x, y] of [[-74, -44], [-40, -74], [40, -74], [74, -44]]) { line(c, `M${x * 0.86} 4 L${x} ${y}`, 15); line(c, `M${x * 0.86} 4 L${x} ${y}`, 5, '#fff1a6'); }
    const k = P('M-96 40 C-78 -6 -34 -20 0 -20 C34 -20 78 -6 96 40 C70 16 34 10 0 10 C-34 10 -70 16 -96 40Z'); cel(c, k, '#fff1a6', '#f2c14a', -4, -5, 11);
    for (const [x, y] of [[-74, -48], [-40, -78], [40, -78], [74, -48]]) ink(c, E(x, y, 12), '#fff', 8);
    ink(c, P('M0 -112 C22 -80 26 -58 18 -40 C10 -24 -10 -24 -18 -40 C-26 -58 -22 -80 0 -112Z'), '#ff6f91', 10); flat(c, E(-7, -58, 5, 10, 0.2), '#ffd6e0');
  } },
  laeufer: S => ({ noEars: false, draw(c) {
    const k = P('M-68 20 C-98 -34 -56 -92 0 -130 C56 -92 98 -34 68 20 Q0 42 -68 20Z'); cel(c, k, S.col, S.dark, -10, -6, 0);
    inside(c, k, () => { flat(c, P('M-110 -8 Q0 16 110 -8 V60 H-110Z'), '#fff6e5'); line(c, 'M-110 -8 Q0 16 110 -8', 8); }); line(c, k, 13);
    ink(c, P('M20 -104 L52 -76 L8 -28 L-12 -46Z'), '#fff6e5', 10); ink(c, E(0, -138, 15), GOLD, 9);
  } }),
  bauer: { draw(c) {
    ink(c, E(0, 10, 134, 30), '#f5d67f', 12); line(c, 'M-112 12 Q0 40 112 12', 5, '#d8ae4b'); const k = P('M-66 8 C-68 -58 -40 -74 0 -74 C40 -74 68 -58 66 8 C36 20 -36 20 -66 8Z'); cel(c, k, '#f5d67f', '#d8ae4b', -9, -5, 0);
    inside(c, k, () => line(c, 'M-66 -44 Q0 -30 66 -44', 5, '#d8ae4b')); line(c, k, 12);
  } },
};

/* ---------- Körper ---------- */

/** Runder Sockel mit dem Zeichen des Spielers. */
function sockel(c, seat, r = 36) {
  const S = SEATS[seat]; flat(c, E(3, 42, r + 4, 10), INK, 0.2); ink(c, P(`M${-r} 32 V38 A${r} 10 0 0 0 ${r} 38 V32Z`), S.dark, L); ink(c, E(0, 32, r, 9.5), S.col, L);
}
const marke = (c, seat, x = 23, y = 38) => at(c, x, y, () => mark(c, seat, 1), 0, 0.72);

const BODY = {
  /** König: Umhang mit weißem Kragen */
  6(c, S, fur, pose) {
    ink(c, P('M-17 6 C-36 10 -41 24 -39 35 Q0 45 39 35 C41 24 36 10 17 6Z'), S.dark, L); ink(c, P('M-15 8 C-22 16 -22 28 -20 38 Q0 42 20 38 C22 28 22 16 15 8Z'), S.col, L);
    ink(c, P('M-30 13 Q0 34 30 13 L31 22 Q0 42 -31 22Z'), '#fffaf0', L); for (const [x, y] of [[-21, 22], [-10, 27.5], [10, 27.5], [21, 22]]) flat(c, E(x, y, 1.6, 2.2), INK); ink(c, E(0, 28, 4.4), GOLD, 2.4); at(c, 0, 14, () => kopf(c, fur, 0.236, { topper: HATS.koenig, ...pose }));
  },
  /** Dame: Kleid mit Puffärmeln und Perlenkette */
  5(c, S, fur, pose) {
    ink(c, P('M-14 6 C-20 18 -30 26 -32 36 Q0 45 32 36 C30 26 20 18 14 6Z'), S.pale, L); line(c, 'M-26 32 Q-20 38 -13 34 Q-6 41 0 36 Q6 41 13 34 Q20 38 26 32', 2.6, S.dark); for (const s of [-1, 1]) ink(c, E(s * 21, 18, 8.5, 7.5), S.col, L);
    for (let i = -3; i <= 3; i++) ink(c, E(i * 6.4, 24 - Math.abs(i) * 2.2, 3.4), '#fff', 1.8); at(c, 0, 13, () => kopf(c, fur, 0.232, { topper: HATS.dame, ...pose }));
  },
  /** Läufer: Gewand mit Schärpe */
  3(c, S, fur, pose) {
    ink(c, P('M-15 6 C-26 14 -29 26 -28 36 Q0 44 28 36 C29 26 26 14 15 6Z'), '#fff6e5', L); for (const s of [-1, 1]) ink(c, P(`M${s * 5} 14 L${s * 13} 12 L${s * 15} 38 L${s * 6} 40Z`), S.col, 2.6); at(c, 0, 14, () => kopf(c, fur, 0.22, { topper: HATS.laeufer(S), ...pose }));
  },
  /** Turm: Das Capybara schaut über die Zinnen */
  4(c, S, fur, pose, white) {
    const [a, b] = white ? ['#f7e6c6', '#dcc094'] : ['#a58468', '#7e6049'];
    at(c, 0, 2, () => kopf(c, fur, 0.2, pose)); ink(c, P('M-27 8 L-30 36 Q0 45 30 36 L27 8Z'), b, L); inside(c, P('M-27 8 L-30 36 Q0 45 30 36 L27 8Z'), () => flat(c, R(-34, 0, 48, 50, 2), a)); line(c, P('M-27 8 L-30 36 Q0 45 30 36 L27 8Z'), L);
    ink(c, P('M-9 41 V30 Q0 19 9 30 V41 Q0 42.5 -9 41Z'), '#8a5a3c', 2.8); line(c, 'M-24 24 H-17 M17 22 H24 M-23 32 H-18 M18 31 H25', 2.2, b);
    const z = P('M-34 -8 H-21 V-1 H-7 V-8 H7 V-1 H21 V-8 H34 V11 Q0 19 -34 11Z'); ink(c, z, a, L); line(c, 'M-30 8 Q0 15 30 8', 2.2, b);
  },
  /** Springer: Das Capybara reitet auf einem kleinen Pferd */
  2(c, S, fur, pose, white) {
    const [a, b, m] = white ? ['#fffaf0', '#e6d3b4', '#e8a85c'] : ['#b58a66', '#8f6848', '#4a3024'];
    line(c, 'M27 12 C40 8 42 22 36 32', 11); line(c, 'M27 12 C40 8 42 22 36 32', 5.5, m); for (const x of [-14, -4, 14, 23]) { ink(c, R(x - 4.5, 20, 9, 17, 3), a, L); flat(c, R(x - 3, 32.5, 6, 3.6, 1), m); }
    cel(c, R(-22, 2, 52, 25, 12), a, b, -2, -3, L); ink(c, P('M-6 1 Q9 -3 23 1 L25 17 Q9 22 -8 17Z'), S.col, L); line(c, 'M-6 13 Q9 18 23 13', 2.4, S.dark);
    at(c, 10, 5, () => kopf(c, fur, 0.158, pose, 14));
    const n = P('M-6 14 C-12 22 -26 20 -25 6 C-34 9 -47 5 -46 -5 C-45 -14 -35 -20 -31 -28 C-27 -36 -14 -37 -8 -27 C-2 -16 -2 4 -6 14Z'); cel(c, n, a, b, -2, -2, L); ink(c, P('M-27 -30 L-25 -42 L-17 -34Z'), a, L);
    ink(c, P('M-19 -37 C-8 -40 -1 -30 -1 -18 C3 -8 2 4 -3 13 C-5 5 -8 0 -7 -8 C-12 -14 -12 -22 -16 -27Z'), m, 2.8); flat(c, E(-26, -17, 3, 3.8), '#2a1610'); flat(c, E(-27, -18.4, 1.1, 1.3), '#fff'); flat(c, E(-41, -6, 1.7, 2.2), INK); line(c, 'M-43 1.5 Q-38 4 -34 1', 2); flat(c, E(-31, -5, 3.6, 2.6), '#ff8b8b', 0.8);
  },
  /** Bauer: klein, mit Strohhut, Halm und Halstuch */
  1(c, S, fur, pose) {
    ink(c, P('M-13 10 C-21 18 -23 28 -21 36 Q0 42 21 36 C23 28 21 18 13 10Z'), fur.fur === 'vanille' ? '#fff6e6' : '#b98863', L); ink(c, P('M-19 15 Q0 29 19 15 L16 24 L4 26 L0 34 L-4 26 L-16 24Z'), S.col, L); at(c, 0, 19, () => kopf(c, fur, 0.19, { topper: HATS.bauer, ...pose }));
    line(c, 'M9 5 Q18 6 25 -1', 5.6); line(c, 'M9 5 Q18 6 25 -1', 2.6, '#f5d67f'); ink(c, E(27, -4, 4.4, 2.6, -0.7), GOLD, 2);
  },
};

/** Eine Schachfigur: art 1 bis 6, weiß oder schwarz, size ist die Feldbreite. Nullpunkt ist die Feldmitte. Ohne Platz bekommt Weiß Orange. */
export function figur(c, art, white, size, pose = {}, seat = white ? 0 : 1) {
  c.save(); c.scale(size / 100, size / 100); sockel(c, seat, art === 2 ? 38 : art === 1 ? 31 : 36); BODY[art](c, SEATS[seat], { fur: white ? 'vanille' : 'schoko' }, { eyes: 'open', ...pose }, white); marke(c, seat, art === 2 ? 26 : 23); c.restore();
}

/* ---------- Brett mit 8 mal 8 Feldern, auch für Capy-Dame ---------- */

export const RIM = 0.34, SPAN = 8 + 2 * RIM, MAT = 0.8, GAP = 0.17, PEEK = 0.48, MINI = 0.6, FOOT = 0.42;
export const FONT = n => `400 ${n}px "Lilita One", "Nunito", sans-serif`;
/** Fester Zufall je Zahl, damit Maserung, Gras und Blinzeln nicht springen. */
export const dice = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const tuft = (c, x, y, s = 1, col = '#5da847') => at(c, x, y, () => line(c, 'M-6 0 Q-7 -8 -10 -10 M0 0 V-12 M6 0 Q7 -8 10 -10', 3, col), 0, s);
export const flower = (c, x, y, col = '#fff', s = 1) => at(c, x, y, () => { const p = new Path2D(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - 1.57; p.addPath(E(Math.cos(a) * 6, Math.sin(a) * 6, 4.8)); } ink(c, p, null, 4.4); flat(c, p, col); ink(c, E(0, 0, 3.6), '#ffd23f', 1.6); }, 0, s);
/** Von 0 nach 1 mit kleinem Überschwung. */
export const spring = t => t >= 1 ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

export class Feldbrett extends Basis {
  constructor(...a) {
    super(...a); Object.assign(this, { z: 0, sel: -1, selAt: 0, over: -1, down: -1, grab: null, hand: null, back: null, touch: false, ready: false, born: -9, ended: null, bumps: new Map(), lost: [], clouds: [], pics: new Map(), seen: 0 });
    this.k.style.touchAction = 'none'; this.k.addEventListener('pointerdown', e => { this.touch = e.pointerType !== 'mouse'; }, true);
  }
  /* Das füllt das Spiel: ein Stein als Zeichnung, der Boden, geschlagene Steine eines Stands und ihr Wert, Farben der Markierungen. */
  paint(c, p, z, pose) {} floor(c) {} gone(st) { return []; } worth(p) { return Math.abs(p); } get tint() { return { last: '#ffd84d', sel: '#8fdc6a', goal: '#74c255' }; }

  /* ---------- Maße ---------- */

  /** Die eigene Farbe steht immer unten. */
  get flip() { return this.st.white !== this.seat; }
  owner(p) { return p > 0 ? this.st.white : 1 - this.st.white; }
  pos(i) { const { z, X, Y, flip } = this, f = i & 7, r = i >> 3; return [X + ((flip ? 7 - f : f) + 0.5) * z, Y + ((flip ? r : 7 - r) + 0.5) * z]; }
  at(x, y) { const f = Math.floor((x - this.X) / this.z), r = Math.floor((y - this.Y) / this.z); return f < 0 || f > 7 || r < 0 || r > 7 ? -1 : this.flip ? 7 - f + r * 8 : f + (7 - r) * 8; }
  /** Ist hochkant Platz, liegen die Decken für geschlagene Figuren über und unter dem Brett, quer daneben. Im Quadrat schauen sie oben über den Rand. */
  layout() {
    const { w, h, d } = this, m = 5, W = w - 2 * m, H = h - 2 * m - 2, size = { tall: Math.min(W / SPAN, H / (SPAN + 2 * (MAT + GAP))), wide: Math.min(W / (SPAN + 2 * (1.5 + GAP)), H / SPAN), flat: Math.min(W / SPAN, H / (SPAN + PEEK)) }, best = Math.max(...Object.values(size));
    const mode = this.mode = Object.keys(size).find(k => size[k] > best * 0.955), snap = v => Math.round(v * d) / d, z = this.z = Math.floor(Math.min(96, size[mode]) * d) / d, B = 8 * z, r = RIM * z;
    this.X = snap((w - B) / 2); this.Y = snap((h - 2 - B + (mode === 'flat' ? PEEK * z : 0)) / 2); const { X, Y } = this, side = Math.min(2, (w - SPAN * z) / 2 / z - GAP - 0.1) * z;
    this.mats = mode === 'tall' ? [[X - r + 0.2 * z, Y - r - (GAP + MAT) * z, B + 2 * r - 0.4 * z, MAT * z], [X - r + 0.2 * z, Y + B + r + (GAP + 0.03) * z, B + 2 * r - 0.4 * z, MAT * z]] : mode === 'wide' ? [[X - r - GAP * z - side, Y - r + 0.2 * z, side, 6.6 * z], [X + B + r + GAP * z, Y + B + r - 6.8 * z, side, 6.6 * z]] : null;
    // Die Schrift kommt manchmal erst nach dem ersten Bild an. Dann noch einmal malen.
    if (!document.fonts.check(FONT(20))) document.fonts.load(FONT(20)).then(() => { if (this.live && document.fonts.check(FONT(20))) this.layout(); }, () => {});
    this.pics.clear(); this.ground = sprite(w, h, d, c => { this.meadow(c); this.floor(c); }, 0, 0); for (const q of this.lost) q.set = false;
  }
  /** Gras und Blumen rund um das Brett und die Decken für geschlagene Figuren. */
  meadow(c) {
    const { X, Y, z, w, h, mats } = this, r = RIM * z, a = X - r, b = X + 8 * z + r, t = Y - r, u = Y + 8 * z + r, s = clamp(z / 42, 0.7, 1.5), cols = ['#fff', '#ff9fbd', '#ffd23f', '#c9b2ff']; let n = 0;
    const plant = (x, y, k = 1) => { n++; if (x < 9 * s || x > w - 9 * s || y < 14 * s || y > h - 4) return; if (dice(n) < 0.45) flower(c, x, y - 5 * s, cols[Math.floor(dice(n + 40) * 4)], s * k); else tuft(c, x, y, s * k); };
    if (mats) mats.forEach(([x, y, mw, mh], i) => { const S = SEATS[i ? this.seat : 1 - this.seat], p = R(x, y, mw, mh, 0.24 * z), q = z * 0.4; flat(c, R(x, y + 0.07 * z, mw, mh, 0.24 * z), INK, 0.18); flat(c, p, '#fffaf0'); inside(c, p, () => { c.fillStyle = S.pale; for (let k = 0; k * q < mw; k += 2) c.fillRect(x + k * q, y, q, mh); c.globalAlpha = 0.6; for (let k = 0; k * q < mh; k += 2) c.fillRect(x, y + k * q, mw, q); c.globalAlpha = 1; }); line(c, p, clamp(z * 0.07, 2.4, 4)); });
    if (this.mode === 'tall') { const lo = mats[0][1], hi = mats[1][1] + mats[1][3]; for (let k = 0; k < 9; k++) { const x = a + (k + 0.2 + dice(k + 9) * 0.6) * (b - a) / 9; plant(x, lo - (6 + dice(k + 3) * 16) * s); plant(x + 9 * s, hi + (17 + dice(k + 5) * 14) * s); } }
    else if (this.mode === 'wide') for (let k = 0; k < 7; k++) { const y = t + (k + 0.5) * (u - t) / 7; plant(mats[0][0] - (12 + dice(k) * 26) * s, y); plant(mats[1][0] + mats[1][2] + (12 + dice(k + 7) * 26) * s, y); if (k > 5) plant(mats[0][0] + mats[0][2] * 0.4, y + 8 * s); if (k < 1) plant(mats[1][0] + mats[1][2] * 0.6, y); }
    for (const [x, y] of [[a - 4, t + 30 * s], [a - 5, u - 24 * s], [b + 4, t + 60 * s], [b + 5, u - 6 * s]]) if (this.mode !== 'wide') plant(x, y, 0.9);
  }

  /* ---------- Bilder ---------- */

  /** Ein fertiges Bild einer Figur. Wird beim ersten Mal gemalt und danach nur noch gestempelt. */
  pic(p, pose = '', big = 1) {
    const key = `${p}|${pose}|${big}`; let q = this.pics.get(key); if (q) return q; const z = this.z * big, { d } = this, [ox, up, low] = [0.64, 0.82, 0.56].map(v => Math.ceil(z * v * d) / d); q = sprite(2 * ox, up + low, d, c => this.paint(c, p, z, pose), ox, up); this.pics.set(key, q); return q;
  }
  /** Stellt eine Figur hin. Gestaucht und gekippt wird um die Füße herum. */
  put(c, { p, x, y, up = 0, s = 1, sx = 1, sy = 1, rot = 0, a = 1, pose }) {
    const { z, d } = this, F = FOOT * z; if (a < 1) c.globalAlpha = a; if (up > 1) flat(c, E(x, y + F, z * 0.36 * (1 - Math.min(0.35, up / z * 0.3)), z * 0.1), INK, 0.2);
    let px = x + Math.sin(rot) * F, py = y + F - Math.cos(rot) * F * s * sy - up; if (!rot && !up && s === 1) { px = Math.round(px * d) / d; if (sy === 1) py = Math.round(py * d) / d; } this.pic(p, pose).draw(c, px, py, rot, s * sx, s * sy); if (a < 1) c.globalAlpha = 1;
  }
  tile(c, i, col, a = 1) { const [x, y] = this.pos(i), { z } = this; c.globalAlpha = a; c.fillStyle = col; c.fillRect(x - z / 2, y - z / 2, z, z); c.globalAlpha = 1; }

  /* ---------- Geschlagene Figuren ---------- */

  /** Legt die Ablage ohne Bewegung neu hin, wenn sie nicht zum Stand passt. */
  fill() { const want = this.gone(this.st), key = l => [...l].sort((a, b) => a - b).join(); if (key(want) !== key(this.lost.map(q => q.p))) this.lost = want.map(p => ({ p, t: -9, set: false })); }
  /** Eine Figur wird geschlagen: Wölkchen, und sie hüpft in die Ablage. */
  pop(i, p, pose) { const [x, y] = this.pos(i); this.clouds.push({ x, y, t: this.t }); if (this.clouds.length > 9) this.clouds.shift(); this.lost.push({ p, x, y, s: 1, t: this.t, set: true, pose }); }
  slots(dt) {
    const { z, mode, mats, t } = this, k = 1 - Math.exp(-dt * 11); for (const me of [0, 1]) {
      const list = this.lost.filter(q => (this.owner(q.p) !== this.seat ? 1 : 0) === me).sort((a, b) => this.worth(b.p) - this.worth(a.p) || a.t - b.t); let run = 0; const xs = list.map((q, i) => run += i ? Math.abs(list[i - 1].p) === Math.abs(q.p) ? 0.36 : 0.52 : 0), full = xs.at(-1) || 1;
      list.forEach((q, i) => {
        let x, y; if (mode === 'wide') { const [mx, my, mw, mh] = mats[me], rows = Math.ceil(list.length / 2), step = Math.min(0.78, (mh / z - 0.95) / Math.max(1, rows - 1)); x = mx + mw * (i % 2 ? 0.73 : 0.27); y = my + (0.44 + (i >> 1) * step) * z; }
        else if (mode === 'tall') { const [mx, my, mw, mh] = mats[me]; x = mx + (0.42 + xs[i] * Math.min(1, (mw / z - 0.84) / full)) * z; y = my + mh * 0.5 - 0.12 * z; }
        else { const o = xs[i] * Math.min(1, 3.3 / full) * z; x = me ? this.X + 8 * z - 0.2 * z - o : this.X + 0.2 * z + o; y = this.Y - (RIM + 0.17) * z; }
        if (!q.set) Object.assign(q, { x, y, s: MINI, set: true }); else if (t - q.t > 0.12) { q.x += (x - q.x) * k; q.y += (y - q.y) * k; q.s += (MINI - q.s) * k; }
      });
    }
  }
  sitters(c, flying) { const { t, z } = this; for (const q of [...this.lost].sort((a, b) => a.y - b.y || a.x - b.x)) { const g = (t - q.t) / 0.62; if (!q.set || g < 1 !== flying || g < 0.16) continue; this.put(c, { ...q, pose: '', up: flying ? Math.sin(clamp(g) * Math.PI) * 0.7 * z : 0 }); } }

  /* ---------- Malen ---------- */

  /** Wer anfängt, entscheidet sich erst, wenn beide Geräte da sind. Bis dahin liegt das Brett leer da. */
  sync() {
    const { table } = this.match, next = this.queue[0]?.st ?? table.st; if (this.act || !next || this.st.ply && this.ready) return;
    if (!this.st.ply && this.st.white !== next.white) { this.st = table.rules.start(2, next.white, this.match.opt); if (this.w) this.layout(); } if (!this.ready) { this.ready = true; this.born = this.st.ply || this.queue.length ? -9 : this.t; this.news(); }
  }
  next() { this.sync(); super.next(); }
  /** Steht diese Figur gerade woanders? */
  away(i) { const { grab, back, hand, act } = this; return grab?.on && grab.at === i || back?.at === i || hand?.at === i || act?.k === 'zieh' && act.from === i; }
  /** So steht eine Figur auf ihrem Feld. */
  stand(i, p) {
    const { t, z } = this, [x, y] = this.pos(i), q = { p, x, y, key: y, pose: '' }, born = t - this.born - 0.1 - (i & 7) * 0.03 - (3.5 - Math.abs(3.5 - (i >> 3))) * 0.07 - dice(i) * 0.06, bump = this.bumps.get(i), beat = (t * 0.8 + dice(i) * 9) % (3.4 + dice(i + 64) * 2);
    if (born < 0.34) { q.up = Math.max(0, 1 - spring(clamp(born / 0.34))) * 0.9 * z; q.a = clamp(born * 9); }
    if (bump) { const k = (t - bump.t) / 0.34; if (k >= 1) this.bumps.delete(i); else if (bump.no) q.x += Math.sin(k * 19) * (1 - k) * 0.09 * z; else { const f = Math.sin(k * Math.PI * 1.5) * (1 - k) * 0.17; q.sy = 1 - f; q.sx = 1 + f; } }
    if (this.sel === i) { q.up = Math.abs(Math.sin((t - this.selAt) * 5.4)) * 0.1 * z; q.s = 1.05; } else if (!this.touch && this.over === i && !this.grab && this.can(i)) q.up = 0.05 * z;
    if (beat < 0.13) q.pose = 'zu'; return q;
  }
  can(i) { return this.options.some(m => (m & 63) === i); }
  get goals() { return this.sel < 0 ? [] : [...new Set(this.options.filter(m => (m & 63) === this.sel).map(m => m >> 6 & 63))]; }
  /** Wird auf diesem Ziel geschlagen? */
  strikes(from, to) { return !!this.st.b[to]; }
  marks(c) {
    const { st, z, act, sel, over, tint } = this, run = act?.k === 'zieh'; if (st.last && !run) { this.tile(c, st.last.from, tint.last, 0.5); this.tile(c, st.last.to, tint.last, 0.72); } if (run) this.tile(c, act.from, tint.last, 0.5);
    if (sel < 0) return; this.tile(c, sel, tint.sel, 0.85); const k = spring(clamp((this.t - this.selAt) / 0.2)), lw = clamp(z * 0.05, 1.8, 3.4);
    for (const to of this.goals) { const [x, y] = this.pos(to), near = over === to; if (near) this.tile(c, to, tint.sel, 0.8); if (this.strikes(sel, to)) { const e = E(x, y, z * 0.44 * k); line(c, e, z * 0.13 + 2 * lw - 2); line(c, e, z * 0.13 - 2, '#ff6b57'); } else ink(c, E(x, y, z * (near ? 0.2 : 0.15) * k), tint.goal, lw); }
  }
  /** Figuren in Bewegung: unter dem Finger, auf dem Weg zurück, losgelassen und noch nicht bestätigt. */
  moving(list) {
    const { st, z, grab, back, hand, t } = this; if (grab?.on) { const [x, y] = this.held(grab); list.push({ p: st.b[grab.at], x, y, up: 0.1 * z, s: this.touch ? 1.28 : 1.14, key: 1e6, pose: '' }); }
    if (back) { const k = (t - back.t) / 0.2, [x, y] = this.pos(back.at); if (k >= 1) { this.back = null; this.bumps.set(back.at, { t }); } const m = ease(clamp(k)); list.push({ p: st.b[back.at], x: lerp(back.x, x, m), y: lerp(back.y, y, m), key: 1e6 }); }
    if (hand) { list.push({ p: st.b[hand.at], x: hand.x, y: hand.y, key: 1e6 }); if (t - hand.t > 0.35) { this.back = { ...hand, t }; this.hand = null; } }
  }
  /** Der Finger verdeckt viel. Darum hängt die Figur etwas darüber. */
  held(g) { return [g.x, g.y - (this.touch ? 0.62 : 0.12) * this.z]; }
  /** Was ganz vorne liegt. */
  tops(c) {}
  draw(c) {
    const dt = clamp(this.t - this.seen, 0, 0.1); this.seen = this.t; this.sync(); const flatMode = this.mode === 'flat'; this.slots(dt); if (flatMode) this.sitters(c, false); this.ground.draw(c, 0, 0); if (!flatMode) this.sitters(c, false); if (!this.ready) return;
    this.marks(c); const list = [], { b } = this.st; for (let i = 0; i < 64; i++) if (b[i] && !this.away(i)) list.push(this.stand(i, b[i])); this.moving(list); list.sort((p, q) => p.key - q.key); for (const q of list) this.put(c, q);
    this.puffs(c); this.sitters(c, true); this.tops(c);
  }
  puffs(c) {
    const { z, t } = this; this.clouds = this.clouds.filter(q => t - q.t < 0.42); for (const q of this.clouds) { const k = clamp((t - q.t) / 0.42), r = z * (0.12 + 0.36 * (1 - (1 - k) ** 2)), p = new Path2D(); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + q.x, s = z * 0.2 * (1 - k * k) * (0.8 + dice(i) * 0.5); p.addPath(E(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r * 0.85, s)); } if (k < 0.45) p.addPath(E(q.x, q.y, z * 0.34 * (1 - k))); line(c, p, clamp(z * 0.09, 3, 6)); flat(c, p, '#fff'); }
  }
  /** Ein Comic-Wort über einem Feld, aber immer ganz im Bild. */
  shout(text, i, { size = clamp(this.z * 0.72, 22, 46), ...o } = {}) { const [x, y] = this.pos(i), half = Math.min(this.w / 2, text.length * size * 0.29 + 8); this.fx.word(text, clamp(x, half, this.w - half), Math.max(size * 0.9, y - this.z * 0.95), { size, rot: -0.05, life: 1.15, ...o }); }

  /* ---------- Finger und Maus ---------- */

  press(x, y) {
    const i = this.at(x, y); this.down = this.over = i; if (this.sel >= 0 && this.goals.includes(i)) return;
    if (i >= 0 && this.can(i)) { this.grab = { at: i, x0: x, y0: y, x, y, on: false, again: this.sel === i }; if (this.sel !== i) { this.sel = i; this.selAt = this.t; play('tap'); buzz('tap'); } return; }
    this.sel = -1; if (i >= 0 && this.mine && this.st.b[i] && this.owner(this.st.b[i]) === this.seat) this.deny(i);
  }
  /** Diese eigene Figur kann gerade nicht ziehen. */
  deny(i) { this.bumps.set(i, { t: this.t, no: true }); play('no'); buzz('tap'); }
  drag(x, y) { this.over = this.at(x, y); const g = this.grab; if (!g) return; Object.assign(g, { x, y }); if (!g.on && Math.hypot(x - g.x0, y - g.y0) > 6) { g.on = true; this.k.style.cursor = 'grabbing'; } }
  drop(x, y, lost) {
    const i = this.at(x, y), g = this.grab, hit = !lost && i >= 0 && this.goals.includes(i); this.grab = null; this.over = this.touch ? -1 : i; this.k.style.cursor = '';
    if (g?.on) { const [hx, hy] = this.held({ x, y }), hand = { at: g.at, x: hx, y: hy, t: this.t }; if (hit && i !== g.at) this.go(g.at, i, hand); else this.back = hand; } else if (g) { if (g.again) this.sel = -1; } else if (hit && i === this.down) this.go(this.sel, i);
  }
  hover(x, y) { if (this.touch && x >= 0) this.touch = false; this.over = this.at(x, y); this.k.style.cursor = this.over >= 0 && (this.can(this.over) || this.goals.includes(this.over)) ? 'pointer' : ''; }
  go(from, to, hand = null) { const m = this.options.find(q => (q & 4095) === from + to * 64); this.send(m, hand); }
  /** Schickt den Zug ab. Wird er gleich gezeigt, übernimmt die Bewegung die Figur aus der Hand. */
  send(m, hand) { buzz('place'); this.hand = hand; this.sel = -1; this.move(m); }

  /* ---------- Züge ---------- */

  begin(e) { this.sel = this.over = -1; this.grab = this.back = null; const h = this.hand; this.hand = null; if (e.k !== 'zieh') return; e.hand = h?.at === e.from; [e.x0, e.y0] = e.hand ? [h.x, h.y] : this.pos(e.from); }
  after(st) { this.sel = this.over = -1; this.grab = this.hand = null; this.fill(); if (!st.over) this.ended = null; else if (!this.ended) { this.ended = { t: this.t, why: st.why, winner: st.winner }; this.finish(st); } this.news(); }
  finish(st) {}
}

/* ---------- Capy-Schach ---------- */

const NAMES = ['', 'Bauer', 'Springer', 'Läufer', 'Turm', 'Dame', 'König'], WORTH = [0, 1, 3, 3.1, 5, 9, 0], spot = i => 'abcdefgh'[i & 7] + ((i >> 3) + 1);
const POSES = { '': {}, zu: { lid: 1 }, froh: { eyes: 'happy', open: 0.5 }, schreck: { eyes: 'wide', mouth: 'o', brow: -1 }, wirr: { eyes: 'squeeze', mouth: 'o' }, traurig: { mouth: 'sad', brow: -1.2, lid: 0.25 } };
const HOLZ = { light: '#fbe7c3', dark: '#d9a268', rim: '#c4854b', shade: '#a2673a', grain: '#8f5a30', ink: '#fff0d2' };
/** Ein Feld aus Holz mit ein wenig Maserung. */
function wood(c, x, y, z, dark, n) {
  c.fillStyle = dark ? HOLZ.dark : HOLZ.light; c.fillRect(x, y, z, z); c.save(); c.beginPath(); c.rect(x, y, z, z); c.clip(); c.globalAlpha = dark ? 0.2 : 0.13; c.strokeStyle = HOLZ.grain; c.lineWidth = Math.max(1, z * 0.03); c.lineCap = 'round';
  for (let k = 0; k < 3; k++) { const v = y + z * (0.18 + 0.31 * k + dice(n * 3 + k) * 0.12), a = x + z * dice(n + k * 7) * 0.4, l = z * (0.3 + dice(n * 5 + k) * 0.35); c.beginPath(); c.moveTo(a, v); c.quadraticCurveTo(a + l / 2, v + z * 0.05 * (k % 2 ? 1 : -1), a + l, v); c.stroke(); } c.restore();
}

export class Brett extends Feldbrett {
  ask = null;
  get times() { return { frage: 0.01, nein: 0.01, einig: 0.01, weg: 0.3, zieh: e => { const kind = Math.abs(e.p), far = Math.max(Math.abs((e.from & 7) - (e.to & 7)), Math.abs((e.from >> 3) - (e.to >> 3))); return (this.hand?.at === e.from ? 0.12 : kind === 2 ? 0.46 : 0.2 + far * 0.045) + (e.rook ? 0.42 : 0) + (e.promo ? 0.5 : 0); } }; }
  get rest() { return this.st.why === 'matt' ? 2700 : 1800; }
  paint(c, p, z, pose) { figur(c, Math.abs(p), p > 0, z, POSES[pose], this.owner(p)); }
  gone(st) { return st.lost; } worth(p) { return WORTH[Math.abs(p)]; }
  strikes(from, to) { const { b } = this.st; return !!b[to] || Math.abs(b[from]) === 1 && (from & 7) !== (to & 7); }

  floor(c) {
    const { X, Y, z, flip } = this, r = RIM * z, B = 8 * z, p = R(X - r, Y - r, B + 2 * r, B + 2 * r, 0.42 * z), lw = clamp(z * 0.085, 3, 5); flat(c, R(X - r, Y - r + 3 + z * 0.04, B + 2 * r, B + 2 * r, 0.42 * z), INK, 0.24); cel(c, p, HOLZ.rim, HOLZ.shade, -z * 0.05, -z * 0.07, 0);
    inside(c, p, () => { c.globalAlpha = 0.28; for (let k = 0; k < 4; k++) for (const s of [0, 1]) { const o = (0.08 + 0.06 * k) * z, a = dice(k + s * 9) * B * 0.7, l = B * (0.12 + dice(k + 20 + s) * 0.2); line(c, `M${X + a} ${s ? Y + B + o : Y - r + o} h${l}`, Math.max(1, z * 0.025), HOLZ.grain); line(c, `M${s ? X + B + o : X - r + o} ${Y + a} v${l}`, Math.max(1, z * 0.025), HOLZ.grain); } c.globalAlpha = 1; }); line(c, p, lw);
    for (let i = 0; i < 64; i++) { const [x, y] = this.pos(i); wood(c, x - z / 2, y - z / 2, z, ((i & 7) + (i >> 3)) % 2 === 0, i); } line(c, R(X, Y, B, B, 1), Math.max(2, lw * 0.62));
    c.fillStyle = HOLZ.ink; c.font = FONT(clamp(z * 0.24, 8.5, 20)); c.textAlign = 'center'; c.textBaseline = 'middle'; for (let k = 0; k < 8; k++) { const f = flip ? 7 - k : k; c.fillText('abcdefgh'[f], X + (k + 0.5) * z, Y + B + r * 0.55); c.fillText(flip ? k + 1 : 8 - k, X - r * 0.52, Y + (k + 0.53) * z); }
    const s = clamp(z / 46, 0.62, 1.4); flower(c, X + B + r * 0.45, Y - r * 0.5, '#ff9fbd', s); flower(c, X + B + r * 0.45 - 11 * s, Y - r * 0.5 - 3 * s, '#fff', s * 0.72); flower(c, X - r * 0.5, Y + B + r * 0.5, '#fff', s * 0.9);
  }

  /* ---------- Figuren ---------- */

  away(i) { const { ask, act: e } = this; return super.away(i) || !!ask && (ask.from === i || ask.to === i) || e?.k === 'zieh' && (e.rook?.from === i || e.cap?.at === i); }
  stand(i, p) {
    const q = super.stand(i, p), { st, t, z, ended } = this, king = Math.abs(p) === 6, seat = this.owner(p); if (!ended) { if (king && st.check && seat === st.turn) { q.pose = 'schreck'; q.x += Math.sin(t * 34) * 0.012 * z; } return q; }
    const s = t - ended.t, right = q.x < this.X + 7 * z ? 1 : -1; if (seat === ended.winner) { const k = s - 0.35 - dice(i) * 0.3; if (k > 0) { q.up = Math.abs(Math.sin(k * 5.2)) * 0.2 * z; q.pose = 'froh'; } }
    else if (king && ended.why === 'matt') { q.rot = right * 1.25 * spring(clamp((s - 0.25) / 0.55)); q.pose = s < 0.25 ? 'schreck' : 'wirr'; q.key += z * 0.3; } else if (king && ended.why === 'aufgabe') q.pose = 'traurig'; else if (king && ended.winner < 0) { q.up = Math.abs(Math.sin(s * 4)) * 0.1 * z; q.pose = 'froh'; } return q;
  }
  moving(list) {
    super.moving(list); const { act: e, ask, z, t } = this; if (ask) { const [x, y] = this.pos(ask.to); list.push({ p: this.st.b[ask.from], x, y, up: Math.abs(Math.sin((t - ask.t) * 4)) * 0.08 * z, key: y }); } if (e?.k !== 'zieh') return;
    const k = this.part, w = Math.sign(e.p), run = clamp(k / (e.rook ? 0.62 : e.promo ? 0.42 : 1)), m = ease(run), [x1, y1] = this.pos(e.to), x = lerp(e.x0, x1, m), y = lerp(e.y0, y1, m), hop = Math.abs(e.p) === 2 && !e.hand, q = { p: e.p, x, y, up: Math.sin(run * Math.PI) * (hop ? 0.8 : e.hand ? 0 : 0.07) * z, key: hop ? 1e5 : Math.max(y, e.y0 > y1 ? y : 0) };
    if (e.cap && !e.hit) { const [cx, cy] = this.pos(e.cap.at); if (Math.hypot(x - cx, y - cy) < 0.62 * z || run > 0.85) this.strike(e); else list.push({ p: e.cap.p, x: cx, y: cy, key: cy, pose: 'schreck' }); }
    if (e.promo) { const g = clamp((k - 0.42) / 0.58); if (g > 0.4) { q.p = e.promo * w; if (!e.shone) { e.shone = true; play('krone'); this.fx.stars(x1, y1 - 0.2 * z, 12, z * 1.7); for (let i = 0; i < 7; i++) this.fx.add('spark', x1 + rand(-0.6, 0.6) * z, y1 + rand(-0.8, 0.4) * z, { life: rand(0.4, 0.9), s: z / 40, vr: 2 }); } } q.sx = g < 0.4 ? 1 - g * 1.2 : 0.52 + 0.48 * spring((g - 0.4) / 0.6); q.sy = g < 0.4 ? 1 + g * 0.5 : 1 + 0.2 * (1 - spring((g - 0.4) / 0.6)); q.up += Math.sin(g * Math.PI) * 0.22 * z; }
    if (e.rook) { const g = clamp((k - 0.4) / 0.6), [ax, ay] = this.pos(e.rook.from), [bx] = this.pos(e.rook.to); list.push({ p: 4 * w, x: lerp(ax, bx, ease(g)), y: ay, up: Math.sin(g * Math.PI) * 0.75 * z, key: g > 0 && g < 1 ? 1e5 : ay }); } list.push(q);
  }
  strike(e) { e.hit = true; this.pop(e.cap.at, e.cap.p); play('schlag'); buzz('clear'); }

  /* ---------- Züge ---------- */

  begin(e) { super.begin(e); this.ask = null; }
  apply(e) {
    if (e.k !== 'zieh') return; const b = this.st.b.slice(), w = Math.sign(e.p); if (e.cap) { if (!e.hit) this.strike(e); b[e.cap.at] = 0; } b[e.from] = 0; b[e.to] = e.promo ? e.promo * w : e.p; if (e.rook) { b[e.rook.from] = 0; b[e.rook.to] = 4 * w; this.bumps.set(e.rook.to, { t: this.t }); }
    this.st = { ...this.st, b, last: { from: e.from, to: e.to }, check: e.check, turn: 1 - e.seat }; this.bumps.set(e.to, { t: this.t }); if (!e.cap) play('holz'); const mate = this.queue[0]?.st.why === 'matt'; if (e.check) { play('schach'); if (!mate) buzz('big'); this.shout(mate ? 'Schachmatt!' : 'Schach!', b.indexOf(-6 * w), { col: mate ? '#ffd23f' : '#ff8a6b', life: mate ? 1.9 : 1.15 }); }
  }
  finish(st) { const { b } = st; this.mark = null; if (st.winner < 0) for (const w of [6, -6]) { const [x, y] = this.pos(b.indexOf(w)); this.fx.hearts(x, y - this.z * 0.5, 3); } }
  after(st) { super.after(st); this.ask = null; const { last } = st; if (last) this.k.setAttribute('aria-label', `Schachbrett. Letzter Zug: ${NAMES[Math.abs(last.p)]} von ${spot(last.from)} nach ${spot(last.to)}${st.check ? ', Schach' : ''}.`); }

  /* ---------- Umwandlung ---------- */

  go(from, to, hand) { const list = this.options.filter(m => (m & 4095) === from + to * 64); if (list.length < 2) return this.send(list[0], hand); this.choose(from, to, list); }
  /** Sprechblase mit den vier Figuren, in die sich der Bauer verwandeln kann. */
  choose(from, to, list) {
    const { z, w, h } = this, n = list.length, cw = clamp((w - 26) / n, 40, Math.max(50, z * 1.3)), ch = cw * 1.34, W = n * cw + 14, H = ch + 14, [x, y] = this.pos(to), up = y + z * 0.75 + H + 6 > h, X = clamp(x - W / 2, 5, w - W - 5), Y = up ? y - z * 0.95 - H : y + z * 0.75;
    this.ask = { from, to, t: this.t, X, Y, W, H, x, up, over: -1, cells: list.map((m, i) => ({ m, promo: m >> 12, x: X + 7 + i * cw, y: Y + 7, w: cw, h: ch })) }; this.sel = -1; play('pop'); this.news();
  }
  cell(x, y) { return this.ask.cells.findIndex(q => x >= q.x && x < q.x + q.w && y >= q.y - 4 && y < q.y + q.h + 4); }
  press(x, y) { if (!this.ask) return super.press(x, y); this.ask.down = true; this.ask.over = this.cell(x, y); }
  drag(x, y) { if (!this.ask) return super.drag(x, y); this.ask.over = this.cell(x, y); }
  hover(x, y) { if (!this.ask) return super.hover(x, y); this.ask.over = this.cell(x, y); this.k.style.cursor = 'pointer'; }
  drop(x, y, lost) {
    const a = this.ask; if (!a) return super.drop(x, y, lost); if (!a.down || lost) return; const q = a.cells[this.cell(x, y)], [px, py] = this.pos(a.to), hand = { at: a.from, x: px, y: py, t: this.t }; this.ask = null; this.k.style.cursor = '';
    if (q) this.send(q.m, hand); else { this.back = hand; this.sel = a.from; this.selAt = this.t; play('tap'); } this.news();
  }
  tops(c) {
    const { ask: a, z, t, st, ended } = this; if (ended?.why === 'matt' || ended?.why === 'aufgabe') this.fallen(c); if (!a) return; const k = spring(clamp((t - a.t) / 0.22)), w = Math.sign(st.b[a.from]); c.fillStyle = 'rgba(59,35,23,.28)'; c.fillRect(0, 0, this.w, this.h);
    const [px, py] = this.pos(a.to); this.tile(c, a.to, '#ffe27a', 1); this.put(c, { p: st.b[a.from], x: px, y: py }); c.save(); c.translate(a.x, a.up ? a.Y + a.H : a.Y); c.scale(k, k); c.translate(-a.x, -(a.up ? a.Y + a.H : a.Y));
    const s = a.up ? 1 : -1, ty = a.up ? a.Y + a.H : a.Y, tx = clamp(a.x, a.X + 24, a.X + a.W - 24), tip = P(`M${tx - 11} ${ty} L${a.x} ${ty + s * z * 0.2} L${tx + 11} ${ty}`), box = R(a.X, a.Y, a.W, a.H, 16); flat(c, R(a.X, a.Y + 5, a.W, a.H, 16), INK, 0.25); ink(c, tip, '#fff8ec', 4); ink(c, box, '#fff8ec', 4); flat(c, P(`M${tx - 9} ${ty - s * 3} L${lerp(tx, a.x, 0.6)} ${ty + s * z * 0.1} L${tx + 9} ${ty - s * 3}Z`), '#fff8ec');
    a.cells.forEach((q, i) => { const on = a.over === i, big = Math.round(q.w * 0.86) / z; flat(c, R(q.x + 2, q.y + 1, q.w - 4, q.h - 2, 12), on ? '#ffe27a' : i % 2 ? '#fdeccb' : '#fbe3b8'); this.pic(q.promo * w, on ? 'froh' : '', big).draw(c, q.x + q.w / 2, q.y + q.w * 0.6 - (on ? 3 : 0)); c.fillStyle = INK; c.font = FONT(clamp(q.w * 0.215, 10, 16)); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(NAMES[q.promo], q.x + q.w / 2, q.y + q.h - q.w * 0.15); });
    at(c, a.X + a.W - 4, a.Y + 4, () => { ink(c, E(0, 0, 13), '#ff8f8f', 3.6); line(c, 'M-4.5 -4.5 L4.5 4.5 M4.5 -4.5 L-4.5 4.5', 3.6); }); c.restore();
  }
  /** Sternchen um den umgekippten König, oder ein weißes Fähnchen, wenn jemand aufgegeben hat. */
  fallen(c) {
    const { ended, st, z, t } = this, s = t - ended.t, i = st.b.indexOf(st.winner === st.white ? -6 : 6), [x, y] = this.pos(i), u = z / 100; if (ended.why === 'aufgabe') { const k = spring(clamp((s - 0.1) / 0.35)); at(c, x + 30 * u, y + 26 * u, () => { const v = Math.sin(t * 5) * 3; line(c, 'M0 14 V-58', 9); line(c, 'M0 14 V-58', 4, '#d9a268'); ink(c, P(`M0 -58 Q14 ${-66 + v} 26 ${-58 - v} T50 ${-56 + v} V${-28 + v} Q38 ${-32 - v} 26 ${-28 - v} T0 -26Z`), '#fff', 4); }, 0.12 + Math.sin(t * 4) * 0.05, u * k); return; }
    if (s < 0.6) return; const dir = x < this.X + 7 * z ? 1 : -1; for (let k = 0; k < 4; k++) { const a = t * 2.6 + k / 4 * TAU, q = 1 - 0.25 * Math.sin(a); at(c, x + dir * 62 * u + Math.cos(a) * 34 * u, y - 14 * u + Math.sin(a) * 12 * u, () => ink(c, starPath(9), '#ffd23f', 3.4), a, u * q); }
  }

  /* ---------- Texte ---------- */

  say(mine, name) { const { st } = this; if (this.ask) return 'Such dir eine Figur aus!'; if (!this.ready || st.over || st.offer >= 0 || !st.check) return ''; return mine ? 'Schach! Rette deinen König.' : `${name} steht im Schach.`; }
  /** Farbe und Vorsprung nach dem Wert der Figuren. */
  note(seat) { if (!this.ready) return ''; const { st } = this, w = seat === st.white ? 1 : -1, more = st.b.reduce((n, p) => n + Math.sign(p) * w * Math.floor(WORTH[Math.abs(p)]), 0); return `${w > 0 ? 'Weiß' : 'Schwarz'}${more > 0 ? ` +${more}` : ''}`; }
}

/* ---------- Vorschaubild ---------- */

export function thumb(c, w, h) {
  const z = h * 0.6; c.save(); c.translate(w * 0.5, h * 0.62); c.rotate(-0.06); for (let y = -2; y < 2; y++) for (let x = -4; x < 4; x++) wood(c, x * z, y * z, z, (x + y) % 2 === 0, x + y * 8 + 40); c.restore();
  const put = (x, y, s, art, white, pose) => { c.save(); c.translate(w * x, h * y); figur(c, art, white, h * s, pose); c.restore(); };
  put(0.79, 0.44, 0.66, 5, false); put(0.24, 0.42, 0.62, 2, true); put(0.51, 0.53, 0.84, 6, true, { eyes: 'happy', open: 0.5 }); put(0.86, 0.79, 0.52, 1, false); put(0.145, 0.8, 0.5, 1, true);
}
