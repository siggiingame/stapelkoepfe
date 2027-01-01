// Capy-Schiffe versenken: erst die eigene Flotte aufstellen, dann abwechselnd Wasserbomben auf das Meer des anderen werfen.
// Verletzt wird niemand: Wer getroffen ist, wird nass, und nach dem Untergang paddeln alle mit Schwimmring weiter.
//
// Jedes Meer ist ein Planschbecken in der Farbe seines Besitzers. Die eigene Aufstellung steht nur in match.priv.ships. Von den
// Schiffen des anderen kennt dieses Brett bloß die versenkten, und nach dem Ende das, was das andere Gerät aufgedeckt hat.

import { INK, TAU, P, E, R, ink, line, flat, inside, at, cel, starPath, clamp, lerp } from '../../pen.js';
import { drawCapy } from '../../capy.js';
import { play } from '../../sound.js';
import { buzz } from '../../haptic.js';
import { sprite, mix } from '../../games/kit.js';
import { SEATS, mark } from '../art.js';
import { WIDE, CELLS, FLEET, NONE, WATER, HIT, SUNK, SURE, cellsOf, fits, near, scatter } from '../regeln/schiffe.js';
import { Brett as Basis, ease } from './basis.js';

/* ---------- Schiffe ---------- */

// Ein Feld ist beim Malen 40 Einheiten groß. Der Rumpf liegt flach auf dem Wasser und dreht sich mit,
// Capybaras, Schornstein und Segel stehen immer aufrecht. Der Bug zeigt nach rechts, bei senkrechten Schiffen nach oben.
const U = 40, SEA = '#7fdce6', FOAM = '#e6fbff', UNDER = '#58bfd1', DARK = '#2b8aa3';
const CUP = { draw(c) {
  cel(c, P('M-60 4 C-92 -30 -62 -64 0 -66 C62 -64 92 -30 60 4 Q0 -14 -60 4Z'), '#fffdf6', '#ddd4c2', -6, -5, 5.5); ink(c, P('M-62 2 Q0 -18 62 2 L58 22 Q0 4 -58 22Z'), '#3f74b8', 5);
  ink(c, P('M-60 20 Q0 2 60 20 Q44 42 0 40 Q-44 42 -60 20Z'), '#4a3a55', 5); ink(c, E(0, -24, 15, 14), '#ffd23f', 4.5); line(c, 'M0 -32 V-17 M-7 -21 Q0 -13 7 -21', 4);
} };
const CREW = {
  chef: { fur: 'klassisch', outfit: { neck: 'tuch' }, cup: true }, bader: { fur: 'erdbeer', outfit: { hat: 'yuzu' } }, pirat: { fur: 'zimt', outfit: { hat: 'pirat' } }, maat: { fur: 'nebel', outfit: { hat: 'schweissband', body: 'ringel' } },
  angler: { fur: 'karamell', outfit: { hat: 'fischerhut' } }, segler: { fur: 'vanille', outfit: { hat: 'stroh', body: 'ringel' } }, paddler: { fur: 'honig', outfit: { hat: 'blatt' } },
};
/** Stimmungen: 0 gut gelaunt, 1 nass und erstaunt, 2 gesunken, 3 Jubel. */
const MOOD = [{ eyes: 'open', open: 0.4 }, { eyes: 'wide', mouth: 'o', brow: -1 }, { eyes: 'happy', open: 0.7 }, { eyes: 'happy', open: 0.9, armL: 2, armR: 2 }], capy = (c, who, pose) => { const q = CREW[who]; drawCapy(c, q, q.cup ? { ...pose, topper: CUP } : pose); };
/** Ein Capybara schaut aus seiner Luke. */
function sailor(c, who, mood) {
  ink(c, E(0, 9, 15.5, 8.6), '#7a4a2a', 2.6); c.save(); c.beginPath(); c.rect(-50, -90, 100, 98.6); c.ellipse(0, 8.6, 14.4, 7.6, 0, 0, Math.PI); c.clip(); c.translate(0, 23.5); c.scale(0.152, 0.152); capy(c, who, MOOD[mood]); c.restore(); line(c, 'M-15.5 9 A15.5 8.6 0 0 0 15.5 9', 2.6);
  if (mood === 1) for (const [x, y, s] of [[-19, -20, 0.62], [20, -12, 0.55], [15, -33, 0.45]]) at(c, x, y, () => ink(c, P('M0 -9 C5 -1 6 3 0 7 C-6 3 -5 -1 0 -9Z'), '#8fe3ff', 3, DARK), 0, s);
}
/** Dasselbe Capybara nach dem Untergang: Es winkt aus dem Schwimmring. */
function swimmer(c, who, i) {
  flat(c, E(0, 13, 25, 7), DARK, 0.35); c.save(); c.beginPath(); c.rect(-60, -90, 120, 104); c.clip(); c.translate(0, 15); c.scale(0.146, 0.146); drawCapy(c, { fur: CREW[who].fur, outfit: { hat: CREW[who].outfit.hat, body: 'ring' } }, { ...MOOD[2], ...(CREW[who].cup ? { topper: CUP } : {}), [i % 2 ? 'armL' : 'armR']: 2, tilt: i % 2 ? -0.09 : 0.09 }); c.restore();
  line(c, 'M-27 14 Q-20 9 -13 14 T0 14 T13 14 T27 14', 3, FOAM);
}
const buoy = c => { ink(c, E(0, 0, 8), '#ff6b5e', 2.6); for (let i = 0; i < 4; i++) at(c, 0, 0, () => flat(c, R(-2.1, -7, 4.2, 4.8, 1), '#fff'), i * TAU / 4 + TAU / 8); ink(c, E(0, 0, 3.2), UNDER, 2.4); };
function tub(c, mood) {
  ink(c, E(0, 2, 24, 14), '#c98f5a', 3); ink(c, E(0, 0, 20, 11), '#8fe3ee', 2.4); c.save(); c.beginPath(); c.rect(-50, -90, 100, 97); c.clip(); c.translate(0, 18); c.scale(0.148, 0.148); capy(c, 'bader', mood ? MOOD[mood] : { eyes: 'happy', open: 0.3 }); c.restore();
  for (const [x, y, r] of [[-14, 5, 4.6], [-6, 8, 5], [4, 8.6, 4.6], [13, 6, 5]]) ink(c, E(x, y, r), '#fff', 1.8);
}
function chimney(c, wet) {
  const p = P('M-10 8 V-22 Q0 -26 10 -22 V8 Q0 14 -10 8Z'); if (!wet) ink(c, E(0, 9, 13, 7), '#b5402f', 2.6); cel(c, p, '#ff6b5e', '#cf4438', -4, 0, 0); inside(c, p, () => line(c, 'M-12 -9 Q0 -4 12 -9', 7, '#fff6e5')); line(c, p, 3); ink(c, E(0, -22, 10, 4), '#5a2a22', 2.6);
  if (!wet) for (const [x, y, r] of [[-5, -32, 5], [3, -37, 6.4], [9, -33, 4.6]]) flat(c, E(x, y, r), '#fff');
}
function pirateSail(c, wet) {
  if (!wet) flat(c, E(0, 9, 8, 4), INK, 0.25); line(c, 'M0 8 V-34', 6.5); line(c, 'M0 8 V-34', 2.4, '#b87d47'); cel(c, P('M-21 -29 Q0 -35 21 -29 Q16 -14 21 -1 Q0 6 -21 -1 Q-16 -14 -21 -29Z'), '#4a3a55', '#352940', -4, -2, 3);
  at(c, 0, -13, () => { flat(c, E(0, 3.4, 6.4, 5.2), '#fff6e5'); for (const [x, y] of [[-7, -3], [-2.6, -6.4], [2.6, -6.4], [7, -3]]) flat(c, E(x, y, 2.3, 2.9), '#fff6e5'); });
}
function sail(c, wet) {
  if (!wet) flat(c, E(4, 9, 14, 4), INK, 0.2); line(c, 'M0 8 V-38', 6); line(c, 'M0 8 V-38', 2.2, '#b87d47'); const s = P('M4 -35 Q26 -20 27 2 Q14 6 4 3Z'); cel(c, s, '#fffdf6', '#e3d8c4', -4, -2, 0); inside(c, s, () => line(c, 'M0 -18 H30 M0 -7 H32', 5.5, '#ffd23f')); line(c, s, 2.8);
  cel(c, P('M-4 -31 Q-16 -16 -17 0 Q-10 3 -4 2Z'), '#ffd23f', '#eeb013', -3, -2, 2.8); ink(c, P('M0 -38 L12 -42 L0 -46Z'), '#ff6b5e', 2.2);
}
function rod(c, wet) { if (!wet) line(c, 'M-6 6 L10 -26 Q14 -30 17 -25', 3); line(c, 'M17 -25 V-8', 1.4, '#fff'); ink(c, E(17, -5, 3.6), '#ff6b5e', 2); flat(c, P('M13.4 -5 A3.6 3.6 0 0 1 20.6 -5Z'), '#fff'); }
function fish(c, wet) {
  const box = R(-13, -9, 26, 19, 4); if (!wet) { ink(c, box, '#c98f5a', 2.6); inside(c, box, () => flat(c, R(-13, -9, 26, 9, 2), '#7a4a2a')); }
  for (const [x, y, r, col] of [[-6, -6, -0.5, '#8fd3f5'], [5, -8, 0.4, '#ffb26b'], [0, -3, -0.1, '#b8e986']]) at(c, x * (wet ? 1.7 : 1), y + (wet ? 6 : 0), () => { ink(c, P('M-7 0 C-4 -5 4 -5 7 0 C4 5 -4 5 -7 0Z M7 0 L12 -4 V4Z'), col, 2); flat(c, E(-3.4, -0.8, 1.1), INK); }, r); if (!wet) line(c, 'M-13 0 H13 M-13 5 H13', 2);
}
function duck(c) {
  cel(c, P('M-15 6 C-20 -16 -10 -30 4 -29 C17 -28 20 -16 15 -6 C13 0 13 4 12 8 Q-2 14 -15 6Z'), '#ffd93b', '#eeb013', -3, -3, 3); ink(c, P('M13 -18 C22 -22 28 -17 25 -12 C22 -8 16 -8 11 -10Z'), '#ff8a2b', 2.6);
  flat(c, E(5, -18, 2.6, 3.4), INK); flat(c, E(4.2, -19.4, 1, 1.2), '#fff'); flat(c, E(-1, -11, 3.4, 2.2), '#ff8b8b', 0.8);
}
/** Was auf dem Schiff steht: [Stelle längs, malen oder Capybara, sinkt mit]. `up` heißt senkrecht. */
const SHIPS = [
  { name: 'Badedampfer', base: '#fff6e5', shade: '#e2cfae', deck: '#f3c98b', dark: '#d9a463', trim: '#ff9d3c', H: 17.5, on: up => up ? [[-62, tub], [2, 'chef'], [54, chimney, 1], [-90, buoy]] : [[-62, tub], [-13, chimney, 1], [32, 'chef'], [70, buoy]] },
  { name: 'Piratenschiff', base: '#a8683c', shade: '#7d4a28', deck: '#d9a066', dark: '#b87d47', guns: true, H: 17, on: () => [[-44, 'maat'], [0, pirateSail, 1], [42, 'pirat']] },
  { name: 'Fischerboot', base: '#4fb3a5', shade: '#328476', deck: '#f3c98b', dark: '#d9a463', H: 16.5, on: () => [[-36, fish], [4, 'angler'], [40, rod]] },
  { name: 'Segelboot', base: '#ff8fab', shade: '#d9627f', deck: '#fff0d6', dark: '#ecd2a6', H: 15.5, on: () => [[-30, 'segler'], [16, sail, 1]] },
  { name: 'Quietscheente', base: '#ffd93b', shade: '#eeb013', deck: null, H: 17.5, on: () => [[-13, 'paddler'], [21, duck]] },
];
const DUCK = 'M-34 0 C-40 -8 -38 -15 -28 -15 C-20 -18 4 -19 18 -16 C30 -13 35 -7 35 0 C35 7 30 13 18 16 C4 19 -20 18 -28 15 C-38 15 -40 8 -34 0Z';
const hull = (a, H, nose = 26, r = 11) => P(`M${-a + r} ${-H} H${a - nose} C${a - nose * 0.4} ${-H} ${a} ${-H * 0.45} ${a} 0 C${a} ${H * 0.45} ${a - nose * 0.4} ${H} ${a - nose} ${H} H${-a + r} Q${-a} ${H} ${-a} ${H - r} V${-H + r} Q${-a} ${-H} ${-a + r} ${-H}Z`), shape = nr => SHIPS[nr].deck ? hull(FLEET[nr] * U / 2 - 3.5, SHIPS[nr].H) : P(DUCK);

/** Malt Schiff nr (0 bis 4) um den Nullpunkt. `size` ist die Feldgröße, `up` heißt senkrecht, `mood` siehe MOOD. */
export function schiff(c, nr, size, up = false, mood = 0) {
  const q = SHIPS[nr], a = FLEET[nr] * U / 2 - 3.5, sunk = mood === 2, body = shape(nr), off = (x, y) => up ? [-y, x] : [x, y], tone = k => sunk ? mix(k, UNDER, 0.6) : k, pen = sunk ? DARK : INK;
  c.save(); c.scale(size / U, size / U); c.save(); if (up) c.rotate(-Math.PI / 2);
  if (sunk) { c.save(); c.scale(1.03, 1.16); flat(c, body, FOAM, 0.8); c.restore(); } else { c.save(); c.translate(...off(1.5, 5)); flat(c, body, DARK, 0.45); c.restore(); }
  cel(c, body, tone(q.base), tone(q.shade), ...off(-1.5, -4), 0);
  if (q.deck) {
    if (q.trim) for (const y of [-1, 1]) line(c, `M${-a + 13} ${y * 13.6} H${a - 30}`, 3.4, tone(q.trim)); const deck = hull(a - 6.5, q.H - 6, 22, 7); flat(c, deck, tone(q.deck)); inside(c, deck, () => { for (let x = -a + 13; x < a; x += 13) line(c, `M${x} -20 V20`, 1.6, tone(q.dark)); }); line(c, deck, 2, pen);
  } else for (const y of [-1, 1]) line(c, `M-22 ${y * 11} Q-10 ${y * 16} 2 ${y * 11}`, 2.4, tone('#d99a10'));
  if (q.guns) for (const y of [-1, 1]) for (const x of [-46, -8, 30]) ink(c, R(x - 5, y * 16.5 - 3.6, 10, 7.2, 2), tone('#4a3a55'), 2.2, pen); line(c, body, 3.4, pen); c.restore();
  if (sunk) for (const [x, y, r] of [[-a * 0.52, 15, 0.3], [a * 0.93, -11, -0.6]]) { const [m, n] = off(x, y); at(c, m, up ? -n : n, () => { ink(c, R(-9, -2.6, 18, 5.2, 1.6), '#c98f5a', 2.2); line(c, 'M-4 0 H3', 1.3, '#a8683c'); }, r); }
  const on = q.on(up).map(([u, f, sinks], i) => { const [x, y] = up ? [0, -u] : [u, 0]; return { x, y, f, sinks, i }; }).sort((m, n) => m.y - n.y);
  for (const { x, y, f, sinks, i } of on) at(c, x, y, () => {
    if (typeof f === 'string') return sunk ? swimmer(c, f, i) : sailor(c, f, mood); if (!sunk) return f(c, f === tub ? mood : 0); if (!sinks) { flat(c, E(0, 5, 21, 8), DARK, 0.3); f(c, f === tub ? 2 : 1); return; }
    c.save(); c.beginPath(); c.rect(-60, -90, 120, 95); c.clip(); c.translate(0, 15); c.rotate(0.2); f(c, 1); c.restore(); line(c, 'M-19 5 Q-14 1 -9.5 5 T0 5 T9.5 5 T19 5', 3, FOAM);
  });
  c.restore();
}


/* ---------- Meer, Hafen und Zeichen ---------- */

const LINES = Array.from({ length: WIDE - 1 }, (_, i) => i + 1), col = i => i % WIDE, row = i => Math.floor(i / WIDE), say = (c, text, x, y, size, max, fill = INK, align = 'center') => { c.font = `400 ${size}px "Lilita One", sans-serif`; c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = fill; c.fillText(text, x, y, max); };
/** Rand eines Beckens und ganze Größe, je Feldgröße. */
const rim = z => clamp(z * 0.3, 5, 12), whole = z => WIDE * z + 2 * rim(z), inner = s => (s - 2 * clamp(s / 35.4, 5, 12)) / WIDE;
/** Kopf eines Spielers im Kreis. */
function face(c, look, r, pose = {}) { ink(c, E(0, 0, r), '#fff6e5', Math.max(1.6, r * 0.16)); c.save(); c.beginPath(); c.rect(-r * 2, -r * 2.4, r * 4, r * 2.4); c.arc(0, 0, r * 0.93, 0, Math.PI); c.clip(); const s = r / 128; c.translate(0, r * 1.78); c.scale(s, s); drawCapy(c, look, { eyes: 'open', open: 0.4, ...pose }); c.restore(); }
/** Ein Meer: Planschbecken in der Farbe des Besitzers mit 10 mal 10 Feldern und Namensschild. Nullpunkt ist die Ecke von Feld 0. */
function pool(c, z, seat, look, name) {
  const S = SEATS[seat], n = WIDE * z, f = rim(z), w = clamp(z / 9, 2, 4), out = R(-f, -f, n + 2 * f, n + 2 * f, z * 0.45 + f), water = R(0, 0, n, n, z * 0.42);
  at(c, 0, w * 1.1, () => flat(c, out, INK, 0.25)); cel(c, out, S.col, S.dark, 0, -f * 0.5, 0);
  inside(c, out, () => { for (const k of [1.4, 3.8, 6.2, 8.6]) for (const [x, y, a, b] of [[k * z, -f, z * 0.55, f], [k * z, n, z * 0.55, f], [-f, k * z, f, z * 0.55], [n, k * z, f, z * 0.55]]) { c.fillStyle = '#fff6e5'; c.fillRect(x - (a > f ? a / 2 : 0), y - (b > f ? b / 2 : 0), a, b); } line(c, R(-f * 0.62, -f * 0.68, n + f * 1.24, n + f * 1.3, z * 0.45 + f * 0.6), Math.max(1.2, f * 0.16), 'rgba(255,255,255,.65)'); });
  flat(c, water, SEA); inside(c, water, () => {
    c.fillStyle = '#8fe4ed'; for (let i = 0; i < CELLS; i++) if ((col(i) + row(i)) % 2) c.fillRect(col(i) * z, row(i) * z, z, z); c.fillStyle = 'rgba(43,138,163,.3)'; c.fillRect(0, 0, n, z * 0.16);
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = Math.max(1, z / 28); c.beginPath(); for (const i of LINES) { c.moveTo(i * z, 0); c.lineTo(i * z, n); c.moveTo(0, i * z); c.lineTo(n, i * z); } c.stroke();
  }); line(c, water, w * 0.72); line(c, out, w);
  const h = clamp(z * 0.62, 15, 23), r = h * 0.72, x = -f + z * 0.7; c.font = `400 ${h * 0.68}px "Lilita One", sans-serif`; const b = Math.min(c.measureText(name).width, n * 0.7); at(c, x, -f * 0.6 - h * 0.12, () => { ink(c, R(-h * 0.2, -h / 2, b + r * 2.1 + h * 0.4, h, h / 2), S.pale, w * 0.75); say(c, name, r * 1.5, h * 0.04, h * 0.68, b, INK, 'left'); at(c, r * 0.35, 0, () => face(c, look, r)); });
}
/** Bewegte Wellen, alle in einem Strich. */
function waves(c, p, t, k = 0) {
  const { x, y, z } = p; c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = Math.max(1.2, z * 0.06); c.lineCap = 'round'; c.beginPath();
  for (let i = 0; i < 10; i++) { const n = (i * 37 + k * 23 + 14) % CELLS, a = x + (clamp(col(n), 0.4, 8.6) + 0.5 + Math.sin(t * 0.7 + i * 1.7) * 0.3) * z, b = y + (row(n) + 0.62 + Math.sin(t * 1.3 + i) * 0.07) * z, s = z * (0.17 + 0.05 * Math.sin(t + i)); c.moveTo(a - s, b); c.quadraticCurveTo(a - s / 2, b - s * 0.8, a, b); c.quadraticCurveTo(a + s / 2, b - s * 0.8, a + s, b); } c.stroke();
}
/** Zeichen auf einem Feld, für Feldgröße z: Wasser, sicher leer, Treffer. */
const SIGN = {
  water(c, z) { flat(c, R(-z / 2, -z / 2, z, z, z * 0.12), '#45aec4', 0.5); line(c, E(0, z * 0.04, z * 0.31, z * 0.22), Math.max(1.3, z * 0.075), '#fff'); flat(c, E(0, z * 0.03, z * 0.12, z * 0.085), '#fff'); },
  sure(c, z) { flat(c, R(-z / 2, -z / 2, z, z, z * 0.12), '#dff8fb', 0.62); flat(c, E(0, 0, z * 0.075), DARK, 0.4); },
  hit(c, z) { ink(c, starPath(z * 0.5, 0.64, 9), '#ff8a2b', Math.max(1.5, z * 0.075)); flat(c, starPath(z * 0.33, 0.62, 9), '#ffd23f'); flat(c, E(0, 0, z * 0.12), '#fff8d6'); },
};
/** Wasserbombe in der Farbe des Werfers, Radius 20. */
function bomb(c, seat) { const S = SEATS[seat], p = P('M0 22 C-15 22 -21 11 -20 0 C-19 -13 -9 -19 -2.6 -22 H2.6 C9 -19 19 -13 20 0 C21 11 15 22 0 22Z'); ink(c, P('M-6 -29 Q0 -26 6 -29 L3 -21 H-3Z'), S.dark, 3); cel(c, p, S.col, S.dark, -4, -4, 3.6); flat(c, E(-8, -7, 4, 6.5, 0.45), '#fff', 0.85); }
/** Hafenbecken aus Holz. */
function harbour(c, w, h) {
  const out = R(0, 0, w, h, 16), b = 9; at(c, 0, 4, () => flat(c, out, INK, 0.25)); cel(c, out, '#c98f5a', '#a8683c', 0, -3, 0); inside(c, out, () => { for (let x = 22; x < w - 8; x += 24) line(c, `M${x} 0 V${b} M${x} ${h - b} V${h}`, 2, '#a8683c'); for (let y = 24; y < h - 8; y += 24) line(c, `M0 ${y} H${b} M${w - b} ${y} H${w}`, 2, '#a8683c'); });
  const water = R(b, b, w - 2 * b, h - 2 * b, 9); flat(c, water, '#a9e9f0'); inside(c, water, () => { c.fillStyle = 'rgba(43,138,163,.26)'; c.fillRect(0, b, w, 5); }); line(c, water, 2.6); line(c, out, 3.8);
}
/** Teilt fünf Schiffe so auf Reihen auf, dass sie möglichst groß werden. Liefert Feldgröße und Mitten der Rümpfe. */
const ROWS = [[[0, 1], [2, 3, 4]], [[0], [1, 4], [2, 3]], [[0], [1], [2, 3], [4]], [[0], [1], [2], [3], [4]], [[0, 1, 4], [2, 3]], [[0, 1, 2, 3, 4]]];
function pack(w, h, max = 60) {
  let best; for (const rows of ROWS) { const z = Math.min(max, w / Math.max(...rows.map(r => r.reduce((a, i) => a + FLEET[i] + 0.5, 0.5))), h / (rows.length * 1.95 + 0.2)); if (!best || z > best.z + 0.01) best = { z, rows }; }
  const { z, rows } = best, step = Math.min(h / rows.length, z * 2.7), top = (h - step * rows.length) / 2, slots = []; rows.forEach((r, j) => { const gap = Math.min(z * 1.6, (w - r.reduce((a, i) => a + FLEET[i] * z, 0)) / (r.length + 1)); let x = (w - r.reduce((a, i) => a + FLEET[i] * z + gap, -gap)) / 2; for (const i of r) { slots[i] = [x + FLEET[i] * z / 2, top + (j + 0.5) * step + z * 0.42]; x += FLEET[i] * z + gap; } }); return { z, slots, step };
}

/* ---------- Das Brett ---------- */

const FREE = FLEET.map(() => null), FALL = 0.14, middle = (ship, nr) => { const n = FLEET[nr] / 2, up = ship & 1, k = ship >> 1; return [col(k) + (up ? 0.5 : n), row(k) + (up ? n : 0.5)]; };
export class Brett extends Basis {
  constructor(...a) {
    super(...a); const { k } = this; k.style.touchAction = 'none'; Object.assign(this, { views: [], turned: FLEET.map(() => 0), sel: -1, hold: null, aim: -1, aiming: false, tip: null, morph: 0, hot: [0, 0], pics: new Map(), found: [], rest0: 0, touch: false, was: 0, over: -1 });
    k.addEventListener('pointerdown', e => { this.touch = e.pointerType !== 'mouse'; }, { capture: true }); k.addEventListener('contextmenu', e => { e.preventDefault(); if (!this.touch) this.twist(); });
    k.addEventListener('wheel', e => { if (this.hold) { e.preventDefault(); if (this.t - (this.spun || 0) > 0.2) { this.spun = this.t; this.twist(); } } }, { passive: false }); this.key = e => { if (e.key === 'r' && this.setting && (this.hold || this.sel >= 0) && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) this.twist(); }; addEventListener('keydown', this.key);
  }
  end() { removeEventListener('keydown', this.key); this.pics.clear(); super.end(); }

  get name() { return this.match.roster[1 - this.seat].n; }
  /** Meine Aufstellung, null heißt: liegt noch im Hafen. */
  get ships() { return this.match.priv.ships || FREE; }
  put(list) { this.match.priv.ships = list; this.save?.(); this.news(); }
  ready(seat) { return !!this.st.locks[seat] || this.match.table.sheets[seat].m.length > 0; }
  /** Darf ich gerade noch umstellen? */
  get setting() { return this.st.phase === 'setzen' && !this.st.over && !this.ready(this.seat); }
  hint(text) { this.tip = { text, end: this.t + 2.6 }; this.news(); }

  /* ---------- Maße ---------- */

  layout() {
    const { w, h } = this, m = 4, g = 9, T = 12; let a, b; this.pics.clear(); this.views = []; this.warm = null; this.laid = false;
    // a: Aufstellen, Meer groß und der Hafen darunter oder daneben. b: Spielen, das andere Meer groß, das eigene klein, dazu die Tafel mit der Flotte
    for (const up of [true, false]) for (let z = 6; z <= 64; z += 0.5) { const s = whole(z), rest = up ? h - s - T - g - 2 * m : w - s - g - 2 * m; if (up ? s > w - 2 * m : s + T > h - 2 * m) break; if (rest < 50) break; const q = pack((up ? s : Math.min(rest, 250)) - 30, (up ? Math.min(rest, 210) : s + T) - 26, z), v = Math.min(z, 54) + Math.min(q.z, 34) * 0.55; if (!a || v > a.v) a = { v, up, z, s, rest, q }; }
    for (const up of [true, false]) for (let z = 6; z <= 64; z += 0.5) { const s = whole(z), rest = up ? h - s - 2 * T - g - 2 * m : w - s - g - 2 * m; if (up ? s > w - 2 * m : s + T > h - 2 * m) break; const ss = Math.min(rest, up ? s * 0.56 : (T + s) * 0.6), y = inner(ss); if (y < 5) continue; const v = Math.min(z, 54) + Math.min(y, 26) * 0.8 + (z >= 30 ? 2 : 0); if (!b || v > b.v) b = { v, up, z, s, rest, ss, y }; }
    if (!a || !b) return; this.laid = true;
    { const { up, z, s, rest, q } = a, W = up ? s : Math.min(rest, 250), H = up ? Math.min(rest, 210) : s + T, x = (w - (up ? s : s + g + W)) / 2, y = (h - (up ? T + s + g + H : T + s)) / 2, hx = up ? x : x + s + g, hy = up ? y + T + s + g : y; this.C = { x: x + rim(z), y: y + T + rim(z), z }; this.D = { x: hx, y: hy, w: W, h: H, z: q.z, step: q.step, slots: q.slots.map(([i, j]) => [hx + 15 + i, hy + 13 + j]) }; }
    { const { up, z, s, rest, ss, y: zs } = b, W = up ? s - ss - g : Math.max(ss, Math.min(rest, 230)), H = up ? T + ss : s - ss - g, x = (w - (up ? s : s + g + W)) / 2, y = (h - (up ? 2 * T + s + g + ss : T + s)) / 2, r = rim(zs); this.A = { x: x + rim(z), y: y + T + rim(z), z }; this.B = up ? { x: x + r, y: y + 2 * T + s + g + r, z: zs } : { x: x + s + g + (W - ss) / 2 + r, y: y + T + s - ss + r, z: zs };
      const F = up ? { x: x + ss + g, y: y + T + s + g, w: W, h: H } : { x: x + s + g, y, w: W, h: H - 2 }, cap = F.h > 74 ? Math.min(20, F.h * 0.17) : 0, q = pack(F.w - 14, F.h - 14 - cap, 30); this.F = { ...F, cap, z: q.z, slots: q.slots.map(([i, j]) => [F.x + 7 + i, F.y + 9 + cap + j]) }; }
  }
  /** Ein vorbereitetes Bild. Beim ersten Mal wird es gemalt, danach nur noch gestempelt. */
  pic(key, w, h, draw, ox, oy) { let p = this.pics.get(key); if (!p) this.pics.set(key, p = sprite(w, h, this.d, draw, ox, oy)); return p; }
  /** Schiff als Bild: Feldgröße Z zum Vorbereiten, z zum Malen. */
  ship(c, nr, up, mood, Z, x, y, z = Z, rot = 0, sy = 1) {
    const n = FLEET[nr] * Z, w = up ? Z * 2.9 : n + Z * 1.6, h = up ? n + Z * 2.4 : Z * 3.2; this.pic(`${nr}${up ? 'h' : 'q'}${mood}${Z}`, w, h, q => { if (mood !== 'x') return schiff(q, nr, Z, up, mood); schiff(q, nr, Z, up); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#3d8199'; q.fillRect(-w, -h, w * 2, h * 2); }, w / 2, up ? n / 2 + Z * 1.75 : Z * 2.3).draw(c, x, y, rot, z / Z, z / Z * sy);
  }
  sign(c, kind, z, x, y, s = 1) { this.pic(`${kind}${z}`, z * 1.3, z * 1.3, q => SIGN[kind](q, z)).draw(c, x, y, 0, s); }
  sea(c, p, Z, seat) { const pad = rim(Z) + 26, n = WIDE * Z + 2 * pad, who = this.match.roster[seat]; this.pic(`meer${seat}${Z}`, n, n, q => pool(q, Z, seat, who.capy, seat === this.seat ? 'Du' : who.n), pad, pad).draw(c, p.x, p.y, 0, p.z / Z); }
  spot(p, i) { return [p.x + (col(i) + 0.5) * p.z, p.y + (row(i) + 0.5) * p.z]; }
  cell(p, x, y, slack = 0) { const a = (x - p.x) / p.z, b = (y - p.y) / p.z; return a < -slack || b < -slack || a > WIDE + slack || b > WIDE + slack ? -1 : clamp(Math.floor(b), 0, 9) * WIDE + clamp(Math.floor(a), 0, 9); }

  /* ---------- Aufstellen ---------- */

  /** Welches Schiff liegt unter dem Finger? */
  under(x, y) {
    let best = -1, far = 0.55; const { C, D } = this; this.ships.forEach((s, i) => {
      const n = FLEET[i]; let d; if (s !== null) { const a = (x - C.x) / C.z - col(s >> 1), b = (y - C.y) / C.z - row(s >> 1), w = s & 1 ? 1 : n, h = s & 1 ? n : 1; d = Math.hypot(Math.max(-a, 0, a - w), Math.max(-b, 0, b - h)); }
      else { const [a, b] = D.slots[i], up = this.turned[i]; d = Math.max(Math.abs(x - a) - (up ? D.z : n * D.z / 2), Math.abs(y - b + D.z * 0.4) - D.step / 2) / D.z - 0.1; } if (d < far) { far = d; best = i; }
    }); return best;
  }
  grab(x, y) {
    const i = this.under(x, y), { C } = this; if (i < 0) { const k = this.cell(C, x, y); if (k >= 0 && this.sel >= 0 && this.ships[this.sel] === null) this.drop1(this.sel, k); return; }
    const old = this.ships[i], v = this.views[i] || { x, y, z: C.z }; this.hold = { i, old, up: old === null ? this.turned[i] : old & 1, x0: x, y0: y, dx: (v.x - x) / v.z * C.z, dy: (v.y - y) / v.z * C.z, x: v.x, y: v.y, moved: false, ship: old, good: true, lift: old === null && this.touch ? C.z * 1.15 : 0, cell: this.cell(C, x, y) }; if (this.sel !== i) { this.sel = i; this.news(); } play('tap'); buzz('tap');
  }
  /** Tippen auf freies Wasser setzt das gewählte Schiff aus dem Hafen dorthin. */
  drop1(i, k) { const up = this.turned[i], n = FLEET[i], base = Math.floor((n - 1) / 2), tries = [0, 1, -1, 2, -2, 3, -3].map(o => (up ? clamp(row(k) - base + o, 0, WIDE - n) * WIDE + col(k) : row(k) * WIDE + clamp(col(k) - base + o, 0, WIDE - n)) * 2 + up), good = tries.find(s => fits(this.ships, i, s)); if (good === undefined) { play('no'); this.views[i].shake = 1; return this.hint('Hier ist zu wenig Platz.'); } this.settleDown(i, good); }
  settleDown(i, ship) { const list = [...this.ships]; list[i] = ship; this.turned[i] = ship & 1; play('splash'); buzz('place'); this.put(list); const { C } = this, [a, b] = middle(ship, i); this.ringAt = { x: C.x + a * C.z, y: C.y + b * C.z, t: this.t, up: ship & 1, n: FLEET[i] }; this.fx.drops(C.x + a * C.z, C.y + (b + 0.4) * C.z, 7, 150, -150); }
  carry(x, y) {
    const q = this.hold, { C } = this; if (!q.moved && Math.hypot(x - q.x0, y - q.y0) < 7) return; if (!q.moved) { q.moved = true; q.px = x; } this.aimShip(x, y);
  }
  aimShip(x, y) {
    const q = this.hold, { C } = this, n = FLEET[q.i], w = q.up ? 1 : n, h = q.up ? n : 1, cx = x + q.dx, cy = y + q.dy - q.lift, a = (cx - C.x) / C.z - w / 2, b = (cy - C.y) / C.z - h / 2, was = q.ship; q.fx = x; q.fy = y;
    if (a > -1.1 && b > -1.1 && a + w < WIDE + 1.1 && b + h < WIDE + 1.1) { q.ship = (clamp(Math.round(b), 0, WIDE - h) * WIDE + clamp(Math.round(a), 0, WIDE - w)) * 2 + (q.up ? 1 : 0); q.good = fits(this.ships, q.i, q.ship); const [m, k] = middle(q.ship, q.i), pull = q.good ? 0.6 : 0.25; q.x = lerp(cx, C.x + m * C.z, pull); q.y = lerp(cy, C.y + k * C.z, pull); if (was !== q.ship && q.good) buzz('tap'); }
    else { q.ship = null; q.good = false; q.x = cx; q.y = cy; }
  }
  release(lost) {
    const q = this.hold; this.hold = null; if (lost) return; if (!q.moved) { if (q.old !== null) this.turn(q.i, q.cell); else if (q.i === this.last) this.twist(q.i); this.last = q.i; return; } this.last = q.i;
    if (q.ship === null) { if (q.old !== null) { const list = [...this.ships]; list[q.i] = null; this.put(list); play('whoosh'); } return; }
    if (q.good) { if (q.ship !== q.old) this.settleDown(q.i, q.ship); else play('tap'); return; } play('no'); this.views[q.i].shake = 1; this.hint(cellsOf(q.ship, FLEET[q.i]) ? 'Hier geht es nicht: Schiffe dürfen sich nicht berühren.' : 'Hier passt es nicht.');
  }
  /** Dreht das gewählte Schiff: in der Hand, im Hafen oder auf dem Wasser. */
  twist(i = this.hold?.i ?? this.sel) { if (!this.setting || i < 0) return; const q = this.hold; if (q) { q.up = q.up ? 0 : 1; this.turned[i] = q.up; [q.dx, q.dy] = [q.dy, q.dx]; q.moved = true; play('flip'); return this.aimShip(q.fx ?? q.x0, q.fy ?? q.y0); } if (this.ships[i] === null) { this.turned[i] ^= 1; play('pop'); buzz('tap'); return this.news(); } this.turn(i); }
  /** Dreht ein gesetztes Schiff an Ort und Stelle. `cell` ist das angetippte Feld, sonst die Mitte. */
  turn(i, cell = -1) {
    const old = this.ships[i], n = FLEET[i], up = old & 1 ? 0 : 1, list = cellsOf(old, n), k = list.includes(cell) ? list.indexOf(cell) : Math.floor((n - 1) / 2), hub = list[k], order = list.map((_, j) => j).sort((a, b) => Math.abs(a - k) - Math.abs(b - k));
    for (const j of order) { const x = col(hub) - (up ? 0 : j), y = row(hub) - (up ? j : 0); if (x < 0 || y < 0) continue; const ship = (y * WIDE + x) * 2 + up; if (fits(this.ships, i, ship)) return this.settleDown(i, ship); }
    play('no'); buzz('tap'); this.views[i].shake = 1; this.hint('Zum Drehen ist hier zu wenig Platz.');
  }
  shuffle() { this.hold = null; this.sel = -1; const list = scatter(); list.forEach((s, i) => { this.turned[i] = s & 1; }); play('wurf'); buzz('place'); this.put(list); }
  confirm() { const { table, priv } = this.match, m = table.rules.lay(priv); this.hold = null; this.sel = -1; if (!m || this.move(m) === false) { play('no'); return this.hint('Das hat nicht geklappt. Versuch es noch einmal.'); } play('yay'); buzz('combo'); this.done = this.t; this.news(); }
  buttons() {
    if (!this.setting) return []; const all = this.ships.every(s => s !== null); return [{ id: 'drehen', text: 'Drehen', cls: 'pale', off: this.sel < 0, go: () => this.twist() }, { id: 'zufall', text: 'Zufällig verteilen', icon: 'dice', cls: 'pale', go: () => this.shuffle() }, { id: 'fertig', text: 'Fertig!', icon: 'check', cls: 'green', off: !all || !this.match.table.st, go: () => this.confirm() }];
  }

  /* ---------- Texte ---------- */

  say(mine, name) {
    if (this.tip) return this.tip.text; const { st, seat } = this; if (st.over) return ''; if (st.phase === 'setzen') return !this.setting ? `Warte auf ${name} …` : this.ships.every(s => s !== null) ? 'Alles gut verteilt? Dann tipp auf „Fertig!“' : 'Stell deine Schiffe auf!';
    if (st.who !== seat) return `${name} zielt …`; return st.ask >= 0 || this.busy ? 'Gleich siehst du, was du getroffen hast …' : `Du bist dran! Tipp auf das Meer von ${name}.`;
  }
  note(seat) { if (this.st.phase === 'setzen') return this.ready(seat) ? 'ist bereit' : 'stellt auf'; const n = FLEET.length - this.st.sunk[1 - seat].length; return n === 1 ? 'noch 1 Schiff' : n ? `noch ${n} Schiffe` : 'alles versenkt'; }
  get rest() { return 2800; }

  /* ---------- Züge ---------- */

  get times() { return { bereit: 0.7, schuss: 0.75, platsch: 0.8, treffer: 1.05, versenkt: 2.3 }; }
  /** Das Meer, auf das dieser Platz wirft. */
  goal(seat) { return seat === this.seat ? this.A : this.own; }
  begin(e) { if (e.k === 'schuss') play('kanone'); else if (e.k === 'bereit') play('pop'); }
  /** Die Wasserbombe kommt unten an. */
  impact(e) {
    const p = this.goal(e.seat), [x, y] = this.spot(p, e.i), { z } = p, mine = e.seat === this.seat, size = clamp(z * 0.95, 21, 40), wy = Math.max(30, y - z * 1.5), wx = clamp(x, size * 2.6, this.w - size * 2.6);
    if (e.k === 'platsch') { play('splash'); this.fx.drops(x, y, z > 20 ? 9 : 5, z > 20 ? 170 : 90, z > 20 ? -230 : -150); return; }
    play('treffer'); buzz(e.k === 'versenkt' ? 'over' : 'combo'); this.fx.crumbs(x, y, ['#c98f5a', '#a8683c', '#f3c98b'], z > 20 ? 11 : 6); this.fx.word('Treffer!', wx, wy, { size, col: mine ? '#ffd23f' : '#ffb59a', life: e.k === 'versenkt' ? 0.75 : 1 });
  }
  apply(e) {
    const { st } = this; if (e.k === 'bereit') { st.locks[e.seat] = 'x'; return; } if (e.k === 'schuss') { st.ask = e.i; return; } const shots = st.shots[e.seat]; st.ask = -1;
    if (e.k === 'platsch') shots[e.i] = WATER; if (e.k === 'treffer') { shots[e.i] = HIT; st.score[e.seat]++; } if (e.k === 'versenkt') { for (const i of e.cells) shots[i] = SUNK; for (const i of e.cells) for (const q of near(i)) if (shots[q] === NONE) shots[q] = SURE; st.sunk[e.seat].push(e.cells); st.score[e.seat]++; }
  }
  jump(st) { if (st.phase === 'spiel') this.morph = 1; if (st.over) this.over = this.t - 9; super.jump(st); }
  after(st) { if (st.phase === 'spiel') { this.hold = null; this.sel = -1; } if (st.over && this.over < 0) { this.over = this.t; if (st.winner === this.seat) { play('jubel'); this.fx.confetti(0, this.w, this.h * 0.3, 60); } } this.news(); }

  press(x, y) { if (!this.laid) return; if (this.setting) return this.grab(x, y); if (this.st.phase !== 'spiel' || this.morph < 1 || this.st.over) return; if (this.cell(this.A, x, y, 0.3) < 0) return; if (!this.mine) { if (this.st.who !== this.seat && !this.busy) this.hint(`Moment, ${this.name} ist noch dran.`); return; } this.aiming = true; this.point(x, y); }
  drag(x, y) { if (this.hold) this.carry(x, y); else if (this.aiming) this.point(x, y); }
  point(x, y) { this.fx0 = [x, y]; const i = this.mine ? this.cell(this.A, x, y, 0.5) : -1; if (i !== this.aim) { this.aim = i; if (this.aiming && i >= 0) buzz('tap'); } }
  drop(x, y, lost) {
    if (this.hold) return this.release(lost); if (!this.aiming) return; const i = this.aim; this.aiming = false; this.aim = -1; if (lost || i < 0) return;
    if (!this.options.includes(i)) { play('no'); return this.hint(this.st.shots[this.seat][i] === SURE ? 'Hier liegt bestimmt keins: Schiffe berühren sich nie.' : 'Hier warst du schon.'); } this.move(i);
  }
  hover(x, y) { if (!this.laid) return; if (this.setting) { this.k.style.cursor = x >= 0 && this.under(x, y) >= 0 ? 'grab' : ''; return; } this.aim = x < 0 || this.st.phase !== 'spiel' ? -1 : this.mine ? this.cell(this.A, x, y) : -1; this.k.style.cursor = this.aim >= 0 ? 'crosshair' : ''; }

  /* ---------- Malen ---------- */

  draw(c) {
    if (!this.laid) return;
    const { t, st, act, A, B, C } = this, dt = clamp(t - this.was, 0, 0.05); this.was = t; if (this.tip && t > this.tip.end) { this.tip = null; this.news(); }
    if (st.phase === 'spiel' && this.morph < 1) { if (!this.morph) { play('whoosh'); this.fx.word('Los geht’s!', this.w / 2, this.h * 0.42, { size: 44, burst: true, life: 1.3 }); } this.morph = Math.min(1, this.morph + dt / 0.75); if (this.morph === 1) this.news(); }
    const m = ease(this.morph); this.own = m ? { x: lerp(C.x, B.x, m), y: lerp(C.y, B.y, m), z: lerp(C.z, B.z, m) } : C; if (act && act.k !== 'schuss' && act.k !== 'bereit' && act.t >= FALL && !act.hit) { act.hit = true; this.impact(act); }
    for (const s of [0, 1]) this.hot[s] = clamp(this.hot[s] + (st.phase === 'spiel' && !st.over && st.who === s ? dt : -dt) * 4);
    this.home(c, m); if (m < 1) this.port(c, dt, 1 - m); if (m > 0) { c.save(); if (m < 1) { c.globalAlpha = m; c.translate(0, (1 - m) * -40); } this.chart(c); this.fleet(c); c.restore(); } this.fly(c); if (this.aiming && this.aim >= 0 && A.z < 30) this.glass(c); this.warmUp();
  }
  /** Malt immer nur ein Bild je Durchgang im Voraus, damit es später nicht ruckelt. */
  warmUp() {
    const { A, B, C, D, F, st } = this, set = st.phase === 'setzen', key = set ? 's' : 'p'; if (this.warm?.key !== key) { const l = []; if (set) for (const i of FREE.keys()) l.push([i, 0, 0, D.z], [i, 0, 0, C.z], [i, 1, 0, C.z]); else for (const i of FREE.keys()) { l.push([i, 0, 2, A.z], [i, 1, 2, A.z], [i, 0, 'x', F.z], [i, 0, 0, F.z]); const s = this.ships[i]; if (s !== null) for (const q of [0, 1, 2]) l.push([i, s & 1, q, B.z]); } this.warm = { key, l }; }
    while (this.warm.l.length) { const [i, up, mood, Z] = this.warm.l.shift(); if (this.pics.has(`${i}${up ? 'h' : 'q'}${mood}${Z}`)) continue; this.ship(NIL, i, up, mood, Z, 0, 0); return; }
  }
  ring(c, p, k) { if (k <= 0) return; const f = rim(p.z) + 3.5, n = WIDE * p.z, a = c.globalAlpha; c.globalAlpha = a * k; line(c, R(p.x - f, p.y - f, n + 2 * f, n + 2 * f, p.z * 0.45 + f), 5 + Math.sin(this.t * 5) * 1.2, '#fff3a8'); c.globalAlpha = a; }
  shade(c, p, k) { const n = WIDE * p.z; if (k > 0) flat(c, R(p.x, p.y, n, n, p.z * 0.42), '#215f78', 0.2 * k); }
  smoke(c, x, y, z, i) { for (const o of [0, 0.5]) { const k = (this.t * 0.45 + o + i * 0.37) % 1; flat(c, E(x + Math.sin(k * 5 + i) * z * 0.1, y - z * (0.15 + k * 0.75), z * (0.1 + k * 0.13)), '#fff', 0.75 * Math.sin(k * Math.PI)); } }

  /** Mein Meer mit meinen Schiffen und allem, was der andere geworfen hat. */
  home(c, m) {
    const { own, st, act, t, seat, C, B } = this, him = 1 - seat, shots = st.shots[him], { z } = own; this.ring(c, own, this.hot[him] * m); this.sea(c, own, m < 1 ? C.z : B.z, seat); waves(c, own, t, 1); if (!m) return;
    const wet = act?.seat === him && act.k !== 'schuss' ? act : null, k = wet ? clamp((act.t - FALL) / (act.d - FALL)) : 0; shots.forEach((v, i) => { if (v === WATER) this.sign(c, 'water', B.z, ...this.spot(own, i), z / B.z); });
    const list = this.ships.map((s, i) => s === null ? null : { s, i, cells: cellsOf(s, FLEET[i]) }).filter(Boolean).sort((a, b) => middle(a.s, a.i)[1] - middle(b.s, b.i)[1]);
    for (const { s, i, cells } of list) {
      const [a, b] = middle(s, i), hit = cells.some(q => shots[q] === HIT || shots[q] === SUNK || wet && k > 0 && q === wet.i), gone = shots[cells[0]] === SUNK, sinks = wet?.k === 'versenkt' && wet.cells.includes(cells[0]), jolt = wet && k > 0 && cells.includes(wet.i) ? Math.sin(k * 30) * (1 - k) * z * 0.18 : 0, won = st.over && st.winner === seat, bob = won ? -Math.abs(Math.sin(t * 6 + i)) * z * 0.3 : Math.sin(t * 1.7 + i * 1.9) * z * 0.05, Z = m < 1 ? C.z : B.z, x = own.x + a * z + jolt, y = own.y + b * z + bob;
      const q = sinks ? clamp((k - 0.25) / 0.3) : 0; if (!gone && q < 1) this.ship(c, i, s & 1, won ? 3 : hit ? 1 : 0, Z, x, y + q * z * 0.2, z); if (gone || q > 0) { c.save(); c.globalAlpha *= gone ? 1 : q; this.ship(c, i, s & 1, 2, Z, x, y, z); c.restore(); }
    }
    shots.forEach((v, i) => { if (v === HIT) { const [x, y] = this.spot(own, i), a = wet?.k === 'versenkt' && wet.cells.includes(i) ? 1 - k : 1; this.sign(c, 'hit', B.z, x, y, z / B.z * a); this.smoke(c, x, y, z, i); } }); if (m === 1) this.shade(c, own, 1 - this.hot[him] - (st.over ? 1 : 0)); if (wet) this.splash(c, own, wet, k, B.z);
  }
  /** Das Meer des anderen mit allem, was ich schon weiß. */
  chart(c) {
    const { A, st, act, t, seat } = this, shots = st.shots[seat], { z } = A; this.ring(c, A, this.hot[seat]); this.sea(c, A, z, 1 - seat); waves(c, A, t, 0); this.content(c); this.shade(c, A, 1 - this.hot[seat] - (st.over ? 1 : 0));
    const hit = act?.seat === seat && act.k !== 'schuss' ? act : null; if (hit) this.splash(c, A, hit, clamp((act.t - FALL) / (act.d - FALL)), z);
    if (this.aim >= 0 && this.mine) { const [x, y] = this.spot(A, this.aim), free = shots[this.aim] === NONE; this.cross(c, x, y, z, free); }
  }
  content(c) {
    const { A, st, act, t, seat } = this, shots = st.shots[seat], { z } = A, e = act?.seat === seat && act.k === 'versenkt' ? act : null, k = e ? clamp((act.t - FALL) / (act.d - FALL)) : 0;
    shots.forEach((v, i) => { if (v === WATER || v === SURE) this.sign(c, v === WATER ? 'water' : 'sure', z, ...this.spot(A, i)); });
    if (e && k > 0.35) { const seen = new Set(e.cells.flatMap(near)); c.save(); c.globalAlpha *= clamp((k - 0.35) * 3); for (const i of seen) if (shots[i] === NONE) this.sign(c, 'sure', z, ...this.spot(A, i)); c.restore(); }
    this.reveal(c); const used = this.used = []; st.sunk[seat].concat(e ? [e.cells] : []).map(cells => { const nr = FLEET.findIndex((n, i) => n === cells.length && !used.includes(i)); used.push(nr); return { cells, nr, new: cells === e?.cells }; }).sort((a, b) => a.cells[0] - b.cells[0]).forEach(({ cells, nr, new: fresh }) => {
      const up = cells[1] - cells[0] > 1, [a, b] = middle(cells[0] * 2 + (up ? 1 : 0), nr), q = fresh ? clamp((k - 0.2) / 0.35) : 1; if (q <= 0) return; const back = q < 1 ? 1 + Math.sin(q * Math.PI) * 0.18 : 1; c.save(); c.globalAlpha *= q; this.ship(c, nr, up, 2, z, A.x + a * z + (fresh ? Math.sin(k * 40) * (1 - k) * z * 0.08 : 0), A.y + b * z + Math.sin(t * 1.7 + nr * 1.3) * z * 0.05 - (1 - q) * z * 0.6, z * back); c.restore();
    });
    shots.forEach((v, i) => { if (v !== HIT) return; const [x, y] = this.spot(A, i), a = e?.cells.includes(i) ? clamp(1 - k * 2.4) : 1; if (a <= 0) return; this.sign(c, 'hit', z, x, y, a); this.smoke(c, x, y, z, i); });
  }
  /** Nach dem Ende: Was ich nicht gefunden habe, taucht blass auf. */
  reveal(c) {
    const { st, seat, A, match, t } = this; if (!st.over) return; const h = match.table.sheets[1 - seat].h; if (h && this.shown?.h !== h) this.shown = { h, t, list: (match.table.rules.ships(h) || []).map((s, i) => ({ s, cells: cellsOf(s, FLEET[i]) })) }; if (!this.shown) return; const { list, t: from } = this.shown, used = st.sunk[seat].map(q => q.length), left = FLEET.map((n, i) => i).filter(i => { const k = used.indexOf(FLEET[i]); if (k < 0) return true; used.splice(k, 1); return false; });
    for (const { s, cells } of list) { if (!cells || st.shots[seat][cells[0]] === SUNK) continue; const nr = left.splice(left.findIndex(i => FLEET[i] === cells.length), 1)[0], [a, b] = middle(s, nr), k = clamp((t - from - 0.35) / 0.6); if (k <= 0 || nr === undefined) continue; c.save(); c.globalAlpha *= k * 0.72; this.ship(c, nr, s & 1, 0, A.z, A.x + a * A.z, A.y + b * A.z + Math.sin(t * 1.7 + nr) * A.z * 0.05 + (1 - ease(k)) * A.z * 0.5, A.z); c.restore(); }
  }
  /** Wassersäule oder Knall auf einem Feld. k läuft von 0 bis 1, sobald die Wasserbombe unten ist. */
  splash(c, p, e, k, Z) {
    const [x, y] = this.spot(p, e.i), z = Math.max(p.z, 17); if (k <= 0) return;
    if (e.k === 'platsch') {
      this.sign(c, 'water', Z, x, y, clamp((k - 0.3) * 2) * p.z / Z); for (const o of [0, 0.22]) { const q = clamp((k - o) / (1 - o)); if (q > 0 && q < 1) { c.save(); c.globalAlpha *= 1 - q; line(c, E(x, y + z * 0.1, z * (0.35 + q * 1.1), z * (0.24 + q * 0.75)), Math.max(1.6, z * 0.09), '#fff'); c.restore(); } }
      const h = Math.sin(clamp(k * 1.5) * Math.PI) * z / 26; if (h > 0.02) at(c, x, y + z * 0.12, () => { cel(c, P('M-15 0 C-19 -12 -25 -18 -24 -28 C-18 -26 -14 -22 -12 -17 C-12 -32 -5 -44 0 -52 C5 -44 12 -32 12 -17 C14 -22 18 -26 24 -28 C25 -18 19 -12 15 0 Q0 8 -15 0Z'), '#c9f4fa', '#8fdbe8', -4, 0, 3); }, 0, z / 34, h * 1.05); return;
    }
    const q = e.k === 'versenkt' ? k * 2.1 : k; if (q >= 1) return; const s = z * (q < 0.16 ? q / 0.16 * 1.25 : q < 0.3 ? 1.25 - (q - 0.16) * 1.8 : 1 - clamp((q - 0.55) / 0.45) * 0.5); c.save(); c.translate(x, y); c.rotate(q * 0.5); c.globalAlpha *= clamp((1 - q) * 3); ink(c, starPath(s * 1.25, 0.66, 11), '#fff', Math.max(2, z * 0.09)); ink(c, starPath(s * 0.92, 0.62, 11, 0), '#ffd23f', Math.max(1.4, z * 0.05)); flat(c, starPath(s * 0.55, 0.6, 9), '#ff8a2b'); c.restore();
    if (e.k === 'versenkt') { if (k > 0.42 && !e.word) { e.word = true; play('blubb'); const size = clamp(p.z * 1.15, 26, 46); this.fx.word('Versenkt!', clamp(p.x + 5 * p.z, size * 2.6, this.w - size * 2.6), clamp(y - z * 1.7, 34, this.h - 30), { size, col: '#bff1ff', burst: false, life: 1.35 }); } if (k > 0.3 && Math.random() < 0.22) { const n = e.cells[Math.floor(Math.random() * e.cells.length)], [a, b] = this.spot(p, n); this.fx.add('bubble', a, b, { vy: -40, life: 0.9, s: Math.max(2.5, p.z * 0.14), sway: n }); } }
  }
  /** Fadenkreuz */
  cross(c, x, y, z, free) {
    const r = z * (0.4 + Math.sin(this.t * 6) * 0.03), w = Math.max(2, z * 0.085); c.save(); c.translate(x, y); if (!free) c.globalAlpha *= 0.55; c.rotate(this.t * 0.6); const p = new Path2D(); p.arc(0, 0, r, 0, TAU); for (let i = 0; i < 4; i++) { const a = i * TAU / 4; p.moveTo(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62); p.lineTo(Math.cos(a) * r * 1.38, Math.sin(a) * r * 1.38); } line(c, p, w * 2.3); line(c, p, w, free ? '#ffd23f' : '#fff'); ink(c, E(0, 0, w * 0.9), '#ff6b5e', w * 0.55); c.restore();
  }
  /** Lupe für kleine Felder: zeigt vergrößert, was unter dem Finger liegt. */
  glass(c) {
    const { A, w } = this, [fx, fy] = this.fx0, [x, y] = this.spot(A, this.aim), r = clamp(w * 0.13, 40, 54), k = r * 0.72 / A.z, gx = clamp(fx, r + 4, w - r - 4), up = fy - r * 2.1 > 4, gy = up ? fy - r * 1.55 : fy + r * 1.7; c.save(); c.translate(gx, gy); at(c, 0, 5, () => flat(c, E(0, 0, r + 2), INK, 0.3)); flat(c, E(0, 0, r), SEA);
    c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip(); c.scale(k, k); c.translate(-x, -y); this.sea(c, A, A.z, 1 - this.seat); this.content(c); this.cross(c, x, y, A.z, this.st.shots[this.seat][this.aim] === NONE); c.restore(); line(c, E(0, 0, r), 7.5); line(c, E(0, 0, r), 3, '#fff6e5'); c.restore();
  }
  /** Die Wasserbombe: Flug im Bogen, dann hüpft sie über dem Feld, bis die Antwort da ist. */
  fly(c) {
    const { act, st, t } = this, on = act?.k === 'schuss', land = act && act.k !== 'schuss' && act.k !== 'bereit' && act.t < FALL; if (!on && !land && (act || st.ask < 0)) return; if (st.phase !== 'spiel') return;
    const seat = act ? act.seat : st.who, i = act ? act.i : st.ask, p = this.goal(seat), [x, y] = this.spot(p, i), z = p.z, r = Math.max(10, z * 0.4), high = Math.max(z, 17) * 0.95, bounce = Math.abs(Math.sin(t * 5.5)) * r * 0.45, draw = (a, b, s, rot) => this.pic(`bombe${seat}`, 56, 68, q => bomb(q, seat), 28, 38).draw(c, a, b, rot, s / 20);
    const wait = (k, spin = 1) => { c.save(); c.globalAlpha *= k; const q = Math.max(z, 17) * 0.62; flat(c, E(x, y + z * 0.08, r * 0.7, r * 0.36), INK, 0.25); c.translate(x, y); c.rotate(t * 3.2 * spin); c.lineCap = 'round'; c.setLineDash([q * 0.62, q * 0.685]); line(c, E(0, 0, q), Math.max(3.4, z * 0.17)); line(c, E(0, 0, q), Math.max(1.6, z * 0.08), SEATS[seat].col); c.restore(); };
    if (land) { const k = act.t / FALL; return draw(x, lerp(y - high, y, k * k), r * (1 - k * 0.15), 0); } if (!on) { wait(1); return draw(x, y - high - bounce, r, Math.sin(t * 5.5) * 0.14); }
    const k = this.part, q = this.goal(1 - seat), [a, b] = [q.x + 5 * q.z, q.y + 5 * q.z], far = Math.hypot(x - a, y - b), top = Math.min(b, y - high) - 34; wait(clamp(k * 2.5 - 1.2)); const px = lerp(a, x, k), arc = Math.sin(k * Math.PI) * (40 + far * 0.3), py = Math.max(r + 8, lerp(b, y - high, k) - Math.min(arc, Math.max(arc * 0.35, lerp(b, y - high, k) - Math.max(20, top - arc)))); draw(px, py, r * (0.6 + 0.4 * k) * (1 + Math.sin(k * Math.PI) * 0.75), (1 - k) * -9);
  }
  /** Tafel mit der Flotte des anderen: Umrisse schwimmen noch, bunte sind gefunden. */
  fleet(c) {
    const { F, seat, st, t } = this, left = FLEET.length - st.sunk[seat].length; this.pic('tafel', F.w + 12, F.h + 14, q => { const p = R(0, 0, F.w, F.h, 14); at(q, 0, 4, () => flat(q, p, INK, 0.25)); cel(q, p, '#fff6e5', '#ecd9b6', 0, -4, 0); line(q, p, 3.4); if (F.cap) say(q, 'Noch zu finden', F.w / 2, 8 + F.cap * 0.55, F.cap * 0.82, F.w - 16, '#7a5a3c'); }, 6, 5).draw(c, F.x, F.y);
    FLEET.forEach((n, i) => {
      const [x, y] = F.slots[i], got = !!this.used?.includes(i) && !(this.act?.k === 'versenkt' && this.act.seat === seat && this.used.at(-1) === i && this.part < 0.6); if (got && !this.found[i]) this.found[i] = this.morph < 1 || !this.act ? 1 : 0.01; if (!got) this.found[i] = 0; else if (this.found[i] < 1) this.found[i] = Math.min(1, this.found[i] + 0.05); const k = this.found[i], pop = got ? 1 + Math.sin(k * Math.PI) * 0.35 : 1, bob = got ? 0 : Math.sin(t * 2 + i * 1.4) * F.z * 0.06;
      flat(c, E(x, y + F.z * 0.42, n * F.z * 0.5, F.z * 0.2), '#a9e3ec', 0.9); this.ship(c, i, 0, got ? 0 : 'x', F.z, x, y + bob, F.z * pop); if (got) { const r = clamp(F.z * 0.42, 5.5, 9); at(c, x + n * F.z * 0.5 - r * 0.6, y + r * 0.3, () => { ink(c, E(0, 0, r), '#7ccf5f', Math.max(1.6, r * 0.24)); line(c, `M${-r * 0.42} ${r * 0.02} L${-r * 0.08} ${r * 0.36} L${r * 0.46} ${-r * 0.34}`, Math.max(1.6, r * 0.3), '#fff'); }, 0, k); }
    });
  }

  /** Hafen und Schiffe beim Aufstellen. */
  port(c, dt, k) {
    const { D, C, t, hold, own } = this, busy = this.morph > 0; c.save(); if (k < 1) { c.globalAlpha = k; c.translate(0, (1 - k) * 50); } this.pic('hafen', D.w + 12, D.h + 16, q => harbour(q, D.w, D.h), 6, 6).draw(c, D.x, D.y); if (this.ready(this.seat)) this.waiting(c); else this.berths(c); c.restore(); if (busy) return;
    if (hold?.moved && hold.ship !== null) this.goalCells(c); const r = this.ringAt; if (r && t - r.t < 0.6) { const q = (t - r.t) / 0.6, n = r.n * C.z / 2; c.save(); c.globalAlpha = 1 - q; const a = n + q * C.z * 0.7, b = C.z * (0.5 + q * 0.7); line(c, E(r.x, r.y, r.up ? b : a, r.up ? a : b), 3, '#fff'); c.restore(); }
    const list = FLEET.map((_, i) => i).sort((a, b) => (a === hold?.i) - (b === hold?.i) || (this.views[a]?.y ?? 0) - (this.views[b]?.y ?? 0));
    for (const i of list) {
      const ship = this.ships[i], n = FLEET[i], up0 = this.turned[i], held = hold?.i === i && hold.moved; let to; if (held) to = { x: hold.x, y: hold.y, z: own.z * 1.06, up: hold.up }; else if (ship !== null) { const [a, b] = middle(ship, i); to = { x: own.x + a * own.z, y: own.y + b * own.z, z: own.z, up: ship & 1 }; } else { const [a, b] = D.slots[i], z = up0 ? Math.min(D.z, D.step / (n + 0.75)) : D.z; to = { x: a, y: b - (up0 ? D.z * 0.3 : 0), z, up: up0 }; }
      let v = this.views[i]; if (!v) v = this.views[i] = { ...to, pop: 1, shake: 0 }; const f = 1 - Math.exp(-dt * (held ? 30 : 15)); if (v.up !== to.up) { v.up = to.up; v.pop = 0; } v.x += (to.x - v.x) * f; v.y += (to.y - v.y) * f; v.z += (to.z - v.z) * f; v.pop = Math.min(1, v.pop + dt * 5); v.shake = Math.max(0, v.shake - dt * 2.2);
      const big = v.z > D.z * 1.02 || D.z > C.z * 0.98, bob = held ? -4 : Math.sin(t * 1.7 + i * 1.9) * v.z * 0.045, x = v.x + Math.sin(v.shake * 26) * v.shake * 6, y = v.y + bob; if (this.sel === i && this.setting && !held) { const a = n * v.z / 2 + 4, b = v.z / 2 + 4, w = v.up ? b : a, h = v.up ? a : b; c.save(); c.setLineDash([9, 7]); c.lineDashOffset = -t * 22; line(c, R(v.x - w, v.y - h, w * 2, h * 2, v.z * 0.5), 3, '#fff'); c.restore(); }
      if (held) { c.save(); c.globalAlpha = 0.25; at(c, x + 5, y + 14, () => flat(c, shape(i), INK), v.up ? -Math.PI / 2 : 0, v.z / U); c.restore(); } const s = 1 + Math.sin(v.pop * Math.PI) * 0.12, tilt = v.pop < 1 ? (1 - v.pop) * (v.up ? 0.5 : -0.5) : v.shake ? Math.sin(v.shake * 30) * v.shake * 0.08 : 0; this.ship(c, i, v.up, 0, big ? C.z : D.z, x, y, v.z * s, tilt);
    }
  }
  /** Wohin würde das Schiff fallen? Grün passt, Rot nicht. */
  goalCells(c) {
    const { C, hold: q } = this, z = C.z; this.ships.forEach((s, i) => { if (s === null || i === q.i) return; const own = cellsOf(s, FLEET[i]); for (const k of new Set(own.flatMap(near))) if (!own.includes(k)) flat(c, R(C.x + col(k) * z + 1, C.y + row(k) * z + 1, z - 2, z - 2, z * 0.2), '#2b7f9d', 0.2); });
    for (const k of cellsOf(q.ship, FLEET[q.i])) { const x = C.x + col(k) * z + 2, y = C.y + row(k) * z + 2, p = R(x, y, z - 4, z - 4, z * 0.24); ink(c, p, q.good ? '#a5e887' : '#ff9d90', 2.6, q.good ? '#3f9a45' : '#c8402f'); if (!q.good) line(c, `M${x + z * 0.3} ${y + z * 0.3} l${z * 0.3} ${z * 0.3} m0 ${-z * 0.3} l${-z * 0.3} ${z * 0.3}`, 2.6, '#c8402f'); }
  }
  berths(c) {
    const { D, t } = this, out = this.ships.every(s => s !== null) && this.hold?.old !== null; this.ships.forEach((s, i) => { if (s === null && !(this.hold?.i === i && this.hold.moved)) return; const [x, y] = D.slots[i]; at(c, x, y, () => { flat(c, shape(i), '#fff', 0.3); c.setLineDash([7, 6]); line(c, shape(i), 2.4, 'rgba(43,138,163,.55)'); c.setLineDash([]); }, 0, D.z / U); });
    if (!out || this.hold) return; const k = Math.min(1, D.w / 250), wide = D.w > D.h; at(c, D.x + D.w / 2, D.y + D.h / 2, () => { const b = wide ? 220 : 150, h = wide ? 62 : 96; ink(c, R(-b / 2, -h / 2, b, h, 16), '#fff6e5', 3.2); const rows = wide ? ['Alle an Bord!', 'Ziehen verschiebt, Antippen dreht.'] : ['Alle an Bord!', 'Ziehen verschiebt,', 'Antippen dreht.']; rows.forEach((s, i) => say(c, s, 0, (i - (rows.length - 1) / 2) * 23 + (i ? 3 : -1), i ? 13.5 : 20, b - 18, i ? '#7a5a3c' : INK)); }, Math.sin(t * 1.5) * 0.012, wide ? k : Math.min(1, D.w / 166));
  }
  /** Der andere stellt noch auf: Sein Capybara hält auf dem Steg Ausschau. */
  waiting(c) {
    const { D, t, match, seat } = this, s = Math.min((D.h - 40) / 420, D.w / 560, 0.42), wide = D.w > D.h * 1.4, him = match.roster[1 - seat], x = wide ? D.x + D.w * 0.26 : D.x + D.w / 2, y = D.y + D.h - (wide ? 20 : D.h * 0.16), dots = '.'.repeat(1 + Math.floor(t * 2) % 3);
    ink(c, R(x - 170 * s, y - 3, 340 * s, 11, 4), '#c98f5a', 2.6); this.pic('wache', 460 * s, 430 * s, q => { q.scale(s, s); drawCapy(q, him.capy, { eyes: 'happy', open: 0.3, armR: 2.1 }); at(q, 84, -252, () => { ink(q, R(-14, -20, 62, 40, 8), '#ffd23f', 6); ink(q, R(44, -25, 74, 50, 9), '#c98f5a', 6); ink(q, R(112, -31, 18, 62, 7), '#ffd23f', 6); flat(q, R(50, -19, 60, 9, 4), '#fff', 0.35); }, -0.1); }, 200 * s, 415 * s).draw(c, x, y, Math.sin(t * 1.1) * 0.04);
    const text = `${him.n} stellt noch auf`, b = Math.min(wide ? D.w * 0.52 : D.w - 30, 220), bx = wide ? D.x + D.w * 0.7 : D.x + D.w / 2, by = wide ? D.y + D.h * 0.45 : D.y + 34; ink(c, R(bx - b / 2, by - 19, b, 38, 15), '#fff6e5', 3); if (wide) ink(c, P(`M${bx - b / 2 + 1} ${by - 5} L${bx - b / 2 - 13} ${by + 4} L${bx - b / 2 + 1} ${by + 8}`), '#fff6e5', 3); say(c, text, bx - 6, by, 15.5, b - 34); say(c, dots, bx + Math.min(b - 34, c.measureText(text).width) / 2 - 4, by, 15.5, 20, INK, 'left');
  }
}
/** Malt ins Leere, zum Vorbereiten von Bildern. */
const NIL = { save() {}, restore() {}, translate() {}, rotate() {}, scale() {}, drawImage() {} };

/* ---------- Vorschaubild ---------- */

export function thumb(c, w, h) {
  const z = h / 3.05; c.fillStyle = SEA; c.fillRect(0, 0, w, h); c.save(); c.translate(w * 0.02 - z * 0.35, -z * 0.42);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2) { c.fillStyle = '#8fe4ed'; c.fillRect(x * z, y * z, z, z); } c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = Math.max(1, z / 26); c.beginPath(); for (let i = 0; i < 9; i++) { c.moveTo(i * z, 0); c.lineTo(i * z, 5 * z); c.moveTo(0, i * z); c.lineTo(9 * z, i * z); } c.stroke();
  const p = (x, y, f) => { c.save(); c.translate(x * z, y * z); f(); c.restore(); }; p(1.55, 0.95, () => SIGN.water(c, z)); p(5.5, 2.5, () => SIGN.water(c, z)); p(2.6, 2.55, () => schiff(c, 1, z)); p(4.6, 1.62, () => schiff(c, 4, z * 0.98)); p(3.6, 2.52, () => {}); c.restore();
  c.save(); c.translate(w * 0.335, h * 0.24); c.rotate(0.45); c.scale(z / 52, z / 52); bomb(c, 0); c.restore();
}
