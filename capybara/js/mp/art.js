// Bilder für die Spiele mit Freunden: Spielbrett, Spielsteine, Würfel und Vorschaubilder.

import { INK, TAU, P, E, R, ink, line, flat, at } from '../pen.js';
import { drawCapy } from '../capy.js';
import { WEAR } from '../wear.js';
import { TRACK, SIDES } from './rules.js';

/** Farben der vier Seiten. Jede hat zusätzlich ein eigenes Zeichen, damit man sie auch ohne Farbe erkennt. */
export const SEATS = [
  { name: 'Orange', col: '#ffb02e', dark: '#e07f12', pale: '#ffe2a8' }, { name: 'Blau', col: '#5cc8f2', dark: '#2b8fc0', pale: '#c9ecfb' },
  { name: 'Rosa', col: '#ff8fab', dark: '#dd5b80', pale: '#ffd6e0' }, { name: 'Lila', col: '#b99af5', dark: '#8a63d6', pale: '#e5d9ff' },
];
/** Zeichen auf den Feldern: Yuzu, Tropfen, Blüte, Stern. */
export function mark(c, seat, s) {
  c.save(); c.scale(s, s);
  if (seat === 0) { ink(c, E(0, 1, 9), '#ffa62b', 2.4); line(c, 'M0 -8 V-12', 2.4); ink(c, P('M0 -10 C3 -15 9 -14 10 -11 C7 -8 3 -8 0 -10Z'), '#7ccf5f', 2); }
  else if (seat === 1) ink(c, P('M0 -12 C7 -2 9 3 5 8 C2 11 -2 11 -5 8 C-9 3 -7 -2 0 -12Z'), '#bfeaff', 2.4);
  else if (seat === 2) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - TAU / 4; ink(c, E(Math.cos(a) * 6.5, Math.sin(a) * 6.5, 4.8), '#fff', 2); } flat(c, E(0, 0, 4), '#ffd23f'); }
  else ink(c, P('M0 -11 L3.2 -3.6 L11 -3 L5 2.2 L7 10 L0 5.8 L-7 10 L-5 2.2 L-11 -3 L-3.2 -3.6Z'), '#ffd23f', 2.2);
  c.restore();
}

/* ---------- Feldplan ---------- */

const PATH = (() => {
  const p = [], go = (x, y, dx, dy, n) => { for (let i = 0; i < n; i++) p.push([x + dx * i, y + dy * i]); };
  go(0, 4, 1, 0, 5); go(4, 3, 0, -1, 4); go(5, 0, 1, 0, 1); go(6, 0, 0, 1, 5); go(7, 4, 1, 0, 4); go(10, 5, 0, 1, 1); go(10, 6, -1, 0, 5); go(6, 7, 0, 1, 4); go(5, 10, -1, 0, 1); go(4, 10, 0, -1, 5); go(3, 6, -1, 0, 4); go(0, 5, 0, 1, 1); return p;
})();
const HOME = [[1.5, 1.5], [8.5, 1.5], [8.5, 8.5], [1.5, 8.5]], NOOK = [[-0.85, -0.75], [0.85, -0.75], [-0.85, 0.75], [0.85, 0.75]];
/** Die eigene Seite liegt immer unten links. */
export const turnFor = (n, seat) => (3 - SIDES[n][seat] + 4) % 4;
export const sideOf = (n, seat, turn) => (SIDES[n][seat] + turn) % 4;
export const field = i => PATH[((i % TRACK) + TRACK) % TRACK];
/** Wo steht eine Figur? In Kästchen, Mitte des Bretts ist (5, 5). */
export function placeOf(n, seat, turn, pos, i) {
  const side = sideOf(n, seat, turn); if (pos < 0) return [HOME[side][0] + NOOK[i][0], HOME[side][1] + NOOK[i][1] + 0.35]; if (pos < TRACK) return field(side * 10 + pos);
  const k = pos - TRACK + 1; return [[k, 5], [5, k], [10 - k, 5], [5, 10 - k]][side];
}

/* ---------- Brett ---------- */

const tuft = (c, x, y, s = 1) => at(c, x, y, () => line(c, 'M-6 0 Q-7 -8 -10 -10 M0 0 V-12 M6 0 Q7 -8 10 -10', 3, '#5da847'), 0, s);
const flower = (c, x, y, col, s = 1) => at(c, x, y, () => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; ink(c, E(Math.cos(a) * 6, Math.sin(a) * 6, 4.6), col, 1.8); } flat(c, E(0, 0, 3.6), '#ffd23f'); }, 0, s);
function lily(c, x, y, s = 1) { at(c, x, y, () => { ink(c, P('M0 0 L13 -5 A14 10 0 1 1 13 5Z'), '#7ccf5f', 2.4); ink(c, P('M-3 -2 C-9 -8 -7 -13 -3 -14 C0 -11 1 -7 -3 -2Z M-3 -2 C3 -6 7 -8 6 -12 C2 -13 -2 -9 -3 -2Z'), '#ffb3cd', 2); }, 0, s); }
function house(c, col, dark, mirror) {
  c.save(); if (mirror) c.scale(-1, 1);
  ink(c, R(-20, -12, 40, 28, 5), '#fff6e5', 3); ink(c, P('M-28 -8 L0 -34 L28 -8 Q30 -3 24 -4 H-24 Q-30 -3 -28 -8Z'), col, 3); line(c, 'M-15 -14 Q0 -22 15 -14', 2.4, dark); ink(c, P('M-7 16 V3 Q0 -6 7 3 V16Z'), '#c98f5a', 2.6); flat(c, E(3.6, 8, 1.4), INK); ink(c, E(-13, 2, 3.6), '#bfeaff', 2); ink(c, E(13, 2, 3.6), '#bfeaff', 2); c.restore();
}
/** Malt das ganze Brett in einen Kasten von 0 bis 11 Kästchen mit Größe z. Der Nullpunkt ist die Mitte von Kästchen (0, 0). */
export function board(c, z, n, turn) {
  const at2 = (x, y, f, s = 1) => { c.save(); c.translate(x * z, y * z); c.scale(s * z / 33, s * z / 33); f(); c.restore(); }, seatAt = side => SIDES[n].findIndex((_, seat) => sideOf(n, seat, turn) === side);
  ink(c, R(-0.72 * z, -0.72 * z, 11.44 * z, 11.44 * z, z * 0.9), '#93d86c', 5); c.save(); c.clip(R(-0.72 * z, -0.72 * z, 11.44 * z, 11.44 * z, z * 0.9));
  for (let i = 0; i < 9; i++) flat(c, E((i * 3.7 % 11) * z, (i * 5.3 % 11) * z, z * 1.1, z * 0.6), '#a3e27d'); c.restore();
  // Häuser und Ecken. Freie Ecken bekommen einen Teich mit Seerosen.
  for (let side = 0; side < 4; side++) {
    const [x, y] = HOME[side], seat = seatAt(side), S = SEATS[seat];
    if (seat < 0) { at2(x, y, () => { ink(c, E(0, 0, 54, 46), '#7fdce6', 3.6); line(c, 'M-30 -14 Q-20 -20 -10 -14 M10 18 Q20 12 30 18', 3, '#e6fbff'); lily(c, -16, 8, 1.2); lily(c, 22, -10, 1); }); continue; }
    ink(c, R((x - 1.75) * z, (y - 1.72) * z, 3.5 * z, 3.45 * z, z * 0.7), S.pale, 3.6);
    at2(x, y - 1.05, () => house(c, S.col, S.dark), 0.92); at2(x - 1.25, y - 1.2, () => tuft(c, 0, 0)); at2(x + 1.25, y - 1.2, () => flower(c, 0, 0, '#fff'));
    for (const [dx, dy] of NOOK) { c.save(); c.translate((x + dx) * z, (y + dy + 0.35) * z); ink(c, E(0, 0, z * 0.4, z * 0.34), S.col, 2.6); c.restore(); }
  }
  // Wege
  PATH.forEach(([x, y], i) => { const start = i % 10 === 0 ? seatAt(i / 10) : -1; c.save(); c.translate(x * z, y * z); ink(c, E(0, 0, z * 0.43), start < 0 ? '#fff6e5' : SEATS[start].col, 3); if (start >= 0) mark(c, start, z / 40); else flat(c, E(0, z * 0.1, z * 0.28, z * 0.2), '#ffe9c4', 0.7); c.restore(); });
  // Ziele: kleine Wannen mit Schaum
  for (let side = 0; side < 4; side++) { const seat = seatAt(side); for (let k = 1; k <= 4; k++) { const [x, y] = [[k, 5], [5, k], [10 - k, 5], [5, 10 - k]][side]; c.save(); c.translate(x * z, y * z); if (seat < 0) { flat(c, E(0, 0, z * 0.3), '#7fc95c'); c.restore(); continue; }
    ink(c, R(-z * 0.42, -z * 0.42, z * 0.84, z * 0.84, z * 0.26), SEATS[seat].col, 3); flat(c, R(-z * 0.3, -z * 0.3, z * 0.6, z * 0.6, z * 0.2), '#c9f3f8'); for (const [bx, by, r] of [[-0.14, 0.1, 0.09], [0.1, 0.14, 0.07], [0.06, -0.12, 0.1]]) flat(c, E(bx * z, by * z, r * z), '#fff'); c.restore(); } }
  // Heiße Quelle in der Mitte
  at2(5, 5, () => { ink(c, E(0, 0, 18, 16), '#7fdce6', 3); flat(c, E(-4, -4, 6, 3), '#e6fbff'); line(c, 'M-5 -8 Q-9 -14 -5 -19 M4 -9 Q0 -15 4 -21', 3, '#fff'); });
  for (const [x, y, col] of [[3.35, 0.2, '#ff8fab'], [7, 1, '#fff'], [3, 9.6, '#ffd23f'], [7.1, 9.2, '#ff8fab'], [0.2, 3.35, '#fff']]) at2(x, y, () => flower(c, 0, 0, col), 0.85); for (const [x, y] of [[3.3, 2.6], [7, 3.1], [3.2, 7.4], [6.9, 7.3], [9.6, 3.4], [0.6, 7.1]]) at2(x, y, () => tuft(c, 0, 6), 0.9);
}

/** Eine Spielfigur: das eigene Capybara auf einem Kissen in der Farbe der Seite. Nullpunkt sind die Füße. */
export function pawn(c, seat, look, s, pose) {
  c.save(); c.scale(s, s); flat(c, E(0, 8, 23, 9), INK, 0.22); ink(c, E(0, 2, 22, 10), SEATS[seat].dark, 3); ink(c, E(0, -2, 22, 10), SEATS[seat].col, 3);
  c.save(); c.translate(0, -3); c.scale(0.158, 0.158); drawCapy(c, look, { eyes: 'open', ...pose }); c.restore(); c.save(); c.translate(17, -4); mark(c, seat, 0.62); c.restore(); c.restore();
}

/* ---------- Tic-Tac-Toe ---------- */

const DUCK = { ...WEAR.ente, slot: 'hat', under: undefined, worn: undefined, draw(c) { c.save(); c.translate(0, 4); c.scale(0.95, 0.95); WEAR.ente.draw(c, 0.6); c.restore(); } };
const STONES = [{ tile: '#ffd58a', look: { fur: 'klassisch', outfit: { hat: 'yuzu' } } }, { tile: '#a9e2fb', look: { fur: 'honig', outfit: {} }, topper: DUCK }];
/** Spielstein: 0 ist das Capybara mit Orange, 1 das mit Quietscheente. Mitte ist der Nullpunkt, s die Kachelbreite. */
export function stone(c, who, s, pose = {}) {
  const q = STONES[who]; c.save(); c.scale(s / 100, s / 100); ink(c, E(0, 0, 45), q.tile, 4); c.save(); c.beginPath(); c.rect(-60, -80, 120, 121.5); c.arc(0, 0, 43, 0, Math.PI); c.clip();
  c.translate(0, 73); c.scale(0.27, 0.27); drawCapy(c, q.look, { eyes: 'open', open: 0.35, ...(q.topper ? { topper: q.topper } : {}), ...pose }); c.restore(); c.restore();
}
/** Das Feld mit neun Seerosen-Kacheln, von (-150, -150) bis (150, 150). */
export function grid(c) {
  ink(c, R(-160, -160, 320, 320, 34), '#7fdce6', 5); for (const [x, y] of [[-140, -146], [138, 60], [-60, 146], [146, -130]]) flat(c, E(x * 0.95, y * 0.95, 22, 6), '#b9eef3');
  for (let i = 0; i < 9; i++) ink(c, R(-146 + i % 3 * 100, -146 + Math.floor(i / 3) * 100, 92, 92, 22), (i + Math.floor(i / 3)) % 2 ? '#fff6e5' : '#ffefcf', 4);
}

/* ---------- Würfel ---------- */

const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
export function die(c, n, s, rot = 0) {
  c.save(); c.rotate(rot); c.scale(s / 60, s / 60); ink(c, R(-30, -26, 60, 60, 15), '#e9cd9c', 4); ink(c, R(-30, -30, 60, 60, 15), '#fffaf0', 4); for (const [x, y] of PIPS[n] || []) flat(c, E(x * 15, y * 15, 5.6), n === 6 ? '#e0506f' : INK); c.restore();
}

/* ---------- Vorschaubilder ---------- */

export const THUMB = {
  aergern(c, w, h) {
    const z = w / 5.2; c.save(); c.translate(-z * 0.55, -z * 1.75); board(c, z, 4, 0); c.restore(); pawn(c, 0, { fur: 'klassisch', outfit: {} }, w / 100, { eyes: 'happy', open: 0.6 }, c.translate(w * 0.3, h * 0.9)); c.translate(w * 0.36, 0); pawn(c, 2, { fur: 'erdbeer', outfit: {} }, w / 100, { eyes: 'happy' }); c.translate(-w * 0.05, -h * 0.68); die(c, 6, w * 0.17, 0.2);
  },
  ttt(c, w, h) { c.fillStyle = '#93d86c'; c.fillRect(0, 0, w, h); c.translate(w / 2, h * 0.52); const s = h / 215; c.scale(s, s); c.save(); c.scale(1.18, 1.18); grid(c); c.restore(); for (const [x, y, who] of [[-118, 0, 1], [0, 0, 0], [118, 0, 0], [0, -118, 1], [0, 118, 0]]) { c.save(); c.translate(x, y); stone(c, who, 106); c.restore(); } },
};
