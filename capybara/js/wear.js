// Alles zum Anziehen. Jedes Teil zeichnet sich selbst.
//
// Plätze und ihre Koordinaten:
//   hat   Kopf, Nullpunkt oben auf dem Scheitel
//   face  Kopf, Nullpunkt Kopfmitte, Augen bei (±73, -26), Maul bei (0, 45)
//   neck  Körper, Nullpunkt am Boden, unter dem Kinn bei (0, -112)
//   body  Körper: cloth() malt innerhalb der Körperform, over() davor, front() vor den Füßen
//   back  Körper: hinter der Figur, straps() kommt davor

import { INK, TAU, P, E, R, ink, line, flat, inside, at, cel, starPath, HEART } from './pen.js';
import { SETS, shopPrice, indexSets } from './sets.js';
import * as A from './costumes/heroes.js';
import * as B from './costumes/classics.js';
import * as C from './costumes/wonders.js';
import * as K from './costumes/herokit.js';
import * as N from './costumes/popnormal.js';
import * as O from './costumes/popselten.js';
import * as Q from './costumes/popepisch.js';
export { LOOK } from './costumes/kit.js';

const flower = (c, x, y, r, col, mid = '#ffd23f', w = 3.5) => at(c, x, y, () => {
  const p = new Path2D();
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - 1.57; p.addPath(E(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.52)); }
  ink(c, p, null, w * 2); flat(c, p, col); ink(c, E(0, 0, r * 0.4), mid, w * 0.6);
});
const leaf = (c, x, y, s, rot, col = '#5cb85c') => at(c, x, y, () => {
  ink(c, P('M0 0 C4 -14 22 -18 34 -8 C26 6 10 10 0 0Z'), col, 4 / s); line(c, 'M4 -2 Q16 -6 26 -7', 2.4 / s, '#3b8a43');
}, rot, s);
const dots = (c, list, r, col) => { for (const [x, y] of list) flat(c, E(x, y, r), col); };
const shine = (c, x, y, rx, ry, rot = -0.5, a = 0.55) => flat(c, E(x, y, rx, ry, rot), '#fff', a);

/* ---------- Hüte ---------- */

const DOME = P('M-66 10 C-70 -56 -36 -74 0 -74 C36 -74 70 -56 66 10 C30 -2 -30 -2 -66 10Z');

const hats = {
  blatt: { name: 'Blatt', price: 15, draw(c) { leaf(c, -4, 4, 1.9, -0.75, '#7ccf5f'); } },
  yuzu: { name: 'Yuzu', price: 20, draw(c) {
    cel(c, E(0, -30, 37, 34), '#ffa62b', '#ec8213', -6, -6);
    dots(c, [[-14, -14], [4, -10], [18, -22], [-4, -26], [14, -40]], 1.9, '#d56f0c');
    shine(c, -15, -45, 9, 5); line(c, 'M0 -62 Q2 -72 8 -76', 5, '#5d7a2e'); leaf(c, 3, -66, 0.95, -0.15);
  } },
  schleife: { name: 'Schleife', price: 35, draw(c) { at(c, 44, -4, () => {
    for (const s of [-1, 1]) { c.save(); c.scale(s, 1);
      cel(c, P('M4 0 C16 -30 46 -40 54 -26 C60 -10 60 10 54 24 C44 38 16 26 4 0Z'), '#ff6f91', '#e04b72', -4, -5);
      line(c, 'M14 0 Q28 -6 38 -14 M14 3 Q28 8 38 13', 3.5, '#b8325a'); c.restore(); }
    cel(c, R(-12, -14, 24, 27, 9), '#ff8fab', '#e04b72', -3, -3); }, 0.28); } },
  kranz: { name: 'Blumenkranz', price: 45, draw(c) {
    line(c, 'M-86 24 Q0 -34 86 24', 9, '#4f9a4a');
    for (const [x, y, r] of [[-60, 2, 2.6], [-22, -10, 3.4], [24, -10, -0.3], [62, 4, 0.5]]) leaf(c, x, y, 0.7, r);
    [['#ff8fab', -84, 22, 15], ['#fff', -46, -3, 17], ['#c79bff', 0, -13, 20], ['#fff', 46, -3, 17], ['#ff8fab', 84, 22, 15]].forEach(([k, x, y, r]) => flower(c, x, y, r, k));
  } },
  muetze: { name: 'Bommelmütze', price: 50, draw(c) {
    cel(c, DOME, '#3fb6b2', '#2b9490', -9, -4);
    inside(c, DOME, () => line(c, 'M-34 -80 Q-44 -30 -38 10 M0 -80 V6 M34 -80 Q44 -30 38 10', 4, '#2b9490'));
    line(c, DOME, 5);
    cel(c, P('M-74 14 C-78 -4 -70 -14 -60 -15 C-22 -26 22 -26 60 -15 C70 -14 78 -4 74 14 C72 22 64 22 58 20 C22 10 -22 10 -58 20 C-64 22 -72 22 -74 14Z'), '#fff4e2', '#e3cfae', -4, -4);
    line(c, 'M-48 -14 V12 M-24 -19 V8 M0 -20 V7 M24 -19 V8 M48 -14 V12', 3.5, '#d3bb93');
    cel(c, E(0, -84, 21, 20), '#fff4e2', '#e3cfae', -4, -4); line(c, 'M-10 -90 l6 5 M4 -94 l-1 8 M10 -80 l-7 2', 3, '#d3bb93');
  } },
  stroh: { name: 'Strohhut', price: 60, draw(c) {
    cel(c, E(0, 8, 118, 24), '#f5d67f', '#d8ae4b', -3, -6);
    line(c, 'M-100 8 Q0 34 100 8', 2.6, '#d8ae4b');
    const k = P('M-60 6 C-62 -52 -38 -66 0 -66 C38 -66 62 -52 60 6 C34 18 -34 18 -60 6Z');
    cel(c, k, '#f5d67f', '#d8ae4b', -9, -4);
    inside(c, k, () => { line(c, 'M-60 -40 Q0 -28 60 -40 M-60 -54 Q0 -44 60 -54', 2.6, '#d8ae4b');
      flat(c, P('M-70 -26 Q0 -8 70 -26 V-2 Q0 18 -70 -2Z'), '#ff5d5d'); }); line(c, k, 5);
    flower(c, 40, -6, 15, '#fff');
  } },
  cap: { name: 'Kappe', price: 60, draw(c) {
    const k = P('M-70 8 C-72 -50 -40 -68 0 -68 C40 -68 72 -50 70 8 C34 -4 -34 -4 -70 8Z');
    cel(c, k, '#4a90e2', '#2f6fbe', -9, -4);
    line(c, 'M-26 -64 Q-40 -34 -36 2 M26 -64 Q40 -34 36 2', 3.5, '#2f6fbe');
    ink(c, E(0, -68, 7, 5), '#ffd23f', 4);
    ink(c, E(0, -32, 18, 17), '#fff', 4); at(c, 0, -30, () => { flat(c, E(0, 0, 9, 8.5), '#ff9f2e'); leaf(c, 1, -8, 0.35, -0.4); });
    cel(c, P('M-72 6 C-38 -10 38 -10 72 6 C82 16 66 30 48 28 C18 18 -18 18 -48 28 C-66 30 -82 16 -72 6Z'), '#2f6fbe', '#22548f', -3, -5);
  } },
  party: { name: 'Partyhut', price: 40, draw(c) {
    const k = P('M-42 8 L-3 -92 Q0 -97 3 -92 L42 8 Q0 20 -42 8Z');
    cel(c, k, '#ff8ac0', '#e05f9d', -7, -3, 0);
    inside(c, k, () => { line(c, 'M-44 -10 L40 -40 M-36 -44 L30 -68 M-44 24 L46 -10', 9, '#ffe066'); }); line(c, k, 5);
    cel(c, E(0, -96, 14), '#6fe0d2', '#3fb8aa', -3, -3);
    for (const x of [-34, -12, 12, 34]) ink(c, E(x, 11 - Math.abs(x) * 0.08, 9), x % 24 ? '#6fe0d2' : '#ffe066', 3.5);
  } },
  frosch: { name: 'Froschmütze', price: 90, noEars: true, draw(c) {
    const k = P('M-104 62 C-112 -34 -70 -52 0 -52 C70 -52 112 -34 104 62 C98 26 74 14 0 14 C-74 14 -98 26 -104 62Z');
    for (const s of [-1, 1]) { cel(c, E(s * 50, -52, 28, 28), '#7ed957', '#57b83a', -5, -5); }
    cel(c, k, '#7ed957', '#57b83a', -10, -4);
    for (const s of [-1, 1]) { ink(c, E(s * 50, -54, 18), '#fff', 4); flat(c, E(s * 50, -52, 10), INK); shine(c, s * 50 - 4, -57, 3.6, 3.6, 0, 1); flat(c, E(s * 74, -14, 11, 7), '#ff9aa8', 0.8); }
    line(c, 'M-22 -18 Q0 0 22 -18', 5); dots(c, [[-7, -34], [7, -34]], 2.6, '#3d8f28');
  } },
  koch: { name: 'Kochmütze', price: 80, draw(c) {
    cel(c, P('M-52 -14 C-92 -22 -88 -78 -48 -74 C-40 -104 -8 -108 4 -90 C24 -108 58 -98 56 -74 C92 -74 90 -22 52 -14Z'), '#fffdf8', '#ddd5c8', -7, -7);
    line(c, 'M-22 -36 Q-26 -52 -20 -64 M6 -34 V-66 M30 -36 Q36 -50 32 -62', 3.6, '#cfc5b4');
    cel(c, P('M-56 -20 Q0 -34 56 -20 L58 10 Q0 -4 -58 10Z'), '#fffdf8', '#ddd5c8', -5, -4);
  } },
  cowboy: { name: 'Cowboyhut', price: 110, draw(c) {
    cel(c, P('M-126 -22 C-110 6 -70 26 0 26 C70 26 110 6 126 -22 C120 -30 108 -26 100 -18 C66 2 -66 2 -100 -18 C-108 -26 -120 -30 -126 -22Z'), '#a9683a', '#834c26', -3, -6);
    const k = P('M-56 6 C-64 -30 -58 -76 -34 -78 C-20 -78 -14 -66 0 -66 C14 -66 20 -78 34 -78 C58 -76 64 -30 56 6 C30 14 -30 14 -56 6Z');
    cel(c, k, '#a9683a', '#834c26', -8, -4);
    inside(c, k, () => flat(c, P('M-70 -18 Q0 -2 70 -18 V2 Q0 18 -70 2Z'), '#3b2317')); line(c, k, 5);
    ink(c, starPath(11), '#ffd23f', 3); at(c, 0, -2, () => ink(c, starPath(11), '#ffd23f', 3));
  } },
  pilz: { name: 'Pilzhut', price: 90, draw(c) {
    const k = P('M-104 10 C-110 -52 -56 -84 0 -84 C56 -84 110 -52 104 10 C98 24 60 16 0 16 C-60 16 -98 24 -104 10Z');
    cel(c, k, '#ff5a52', '#d43a3a', -11, -6, 0);
    inside(c, k, () => { for (const [x, y, r] of [[-56, -26, 18], [2, -52, 21], [60, -22, 16], [-6, 0, 12], [-96, 6, 13], [98, 6, 11]]) flat(c, E(x, y, r, r * 0.9), '#fff6ea'); }); line(c, k, 5);
  } },
  ente: { name: 'Quietscheente', price: 100, draw(c) {
    const b = P('M-46 -14 C-52 -30 -42 -34 -32 -28 C-20 -40 -10 -38 -4 -40 C-18 -64 2 -84 24 -78 C44 -72 48 -50 36 -38 C52 -20 40 6 6 8 C-26 10 -42 2 -46 -14Z');
    cel(c, b, '#ffd93b', '#eeb013', -6, -6);
    ink(c, P('M42 -62 C54 -66 64 -60 62 -54 C58 -46 46 -46 38 -50Z'), '#ff8a2b', 4);
    flat(c, E(26, -61, 4.6, 5.4), INK); shine(c, 24.5, -63, 1.8, 1.8, 0, 1);
    ink(c, P('M-20 -14 C-12 -26 8 -26 14 -16 C10 -4 -10 -2 -20 -14Z'), '#ffe57a', 4);
  } },
  kopfhoerer: { name: 'Kopfhörer', price: 120, draw(c) {
    line(c, 'M-112 62 C-122 -20 -72 -20 0 -20 C72 -20 122 -20 112 62', 18); line(c, 'M-112 62 C-122 -20 -72 -20 0 -20 C72 -20 122 -20 112 62', 8, '#ff6f91');
    for (const s of [-1, 1]) at(c, s * 114, 72, () => { c.scale(s, 1); cel(c, R(-15, -34, 30, 68, 15), '#ff6f91', '#d9466c', -4, -5); ink(c, R(9, -22, 13, 44, 6), '#ffc2d0', 4.5); });
  } },
  santa: { name: 'Nikolausmütze', price: 80, draw(c) {
    cel(c, P('M-64 6 C-66 -58 -20 -92 34 -84 C74 -78 104 -40 108 -6 C96 -22 78 -34 62 -34 C66 -20 66 -8 64 6 C30 -6 -30 -6 -64 6Z'), '#f0443e', '#c22a2a', -8, -5);
    line(c, 'M62 -34 Q50 -52 32 -56', 4.5, '#a81f22');
    cel(c, E(110, 4, 18), '#fffaf2', '#dcd3c6', -4, -4);
    cel(c, P('M-76 14 C-80 -8 -66 -14 -58 -14 C-20 -26 20 -26 58 -14 C66 -14 80 -8 76 14 C72 24 64 22 56 20 C20 10 -20 10 -56 20 C-64 22 -72 24 -76 14Z'), '#fffaf2', '#dcd3c6', -4, -5);
  } },
  pirat: { name: 'Piratenhut', price: 150, draw(c) {
    cel(c, P('M-114 -6 C-96 -20 -78 -40 -62 -64 C-40 -92 40 -92 62 -64 C78 -40 96 -20 114 -6 C108 20 60 14 0 14 C-60 14 -108 20 -114 -6Z'), '#38323f', '#221e28', -6, -6);
    line(c, 'M-98 -2 C-50 8 50 8 98 -2', 5, '#ffd23f');
    line(c, 'M-24 -18 L24 -46 M24 -18 L-24 -46', 7, '#fff6ea');
    flat(c, P('M-19 -44 C-19 -66 19 -66 19 -44 C19 -34 14 -32 11 -30 V-20 H-11 V-30 C-14 -32 -19 -34 -19 -44Z'), '#fff6ea');
    flat(c, E(-7.5, -44, 5, 6), '#221e28'); flat(c, E(7.5, -44, 5, 6), '#221e28'); line(c, 'M-4 -26 V-21 M4 -26 V-21', 2.6, '#221e28');
  } },
  zauber: { name: 'Zauberhut', price: 180, draw(c) {
    cel(c, E(0, 6, 112, 23), '#5a55c9', '#3f3aa0', -3, -6);
    const k = P('M-58 4 C-44 -30 -36 -74 -8 -112 C2 -126 28 -120 36 -108 C24 -110 18 -104 20 -92 C28 -58 44 -28 58 4 C32 16 -32 16 -58 4Z');
    cel(c, k, '#5a55c9', '#3f3aa0', -8, -3);
    inside(c, k, () => flat(c, P('M-70 -22 Q0 -6 70 -22 V0 Q0 18 -70 0Z'), '#ffd23f')); line(c, k, 5);
    for (const [x, y, r, q] of [[-12, -46, 10, 0.2], [14, -76, 8, -0.2], [22, -36, 7, 0.4], [-76, 8, 7, 0], [84, 6, 6, 0.3]]) at(c, x, y, () => flat(c, starPath(r), '#ffe57a'), q);
  } },
  krone: { name: 'Krone', price: 300, draw(c) {
    const k = P('M-58 6 L-68 -52 L-36 -26 L0 -70 L36 -26 L68 -52 L58 6 Q0 24 -58 6Z');
    cel(c, k, '#ffd23f', '#eda91b', -6, -5);
    for (const [x, y, q] of [[-68, -55, '#ff5d8f'], [0, -73, '#4cc9f0'], [68, -55, '#ff5d8f']]) ink(c, E(x, y, 9), q, 4.5);
    line(c, 'M-60 -8 Q0 10 60 -8', 4, '#c9830f');
    ink(c, E(0, -14, 9, 10), '#ff5d5d', 4); ink(c, E(-32, -18, 6), '#6fe0a0', 3.5); ink(c, E(32, -18, 6), '#6fe0a0', 3.5);
  } },
};

/** Gibt es nur in der heißen Quelle: ein gefaltetes Handtuch. */
export const TOWEL = { draw(c) {
  cel(c, P('M-44 -26 C-46 -36 -36 -40 -26 -38 L34 -36 C46 -36 48 -26 46 -16 L46 0 C46 10 36 12 26 10 L-32 10 C-46 10 -48 2 -46 -8Z'), '#fff', '#d8e4ea', -5, -5);
  line(c, 'M-44 -12 Q0 -6 46 -14', 4); line(c, 'M-30 -34 V-14 M-20 -34 V-13', 4.5, '#6cc5e8'); line(c, 'M-30 -7 V6 M-20 -7 V6', 4.5, '#6cc5e8');
} };

/* ---------- Gesicht ---------- */

const frame = (c, make, glass, alpha, col = INK, w = 7) => {
  line(c, 'M-104 -34 L-122 -38 M104 -34 L122 -38 M-42 -32 Q0 -46 42 -32', w, col);
  for (const s of [-1, 1]) at(c, s * 71, -26, () => {
    c.scale(s, 1); const p = make(); flat(c, p, glass, alpha); line(c, p, w, col);
    inside(c, p, () => { c.globalAlpha *= 0.55; line(c, `M${-16 * s} 14 L${6 * s} -22 M${-4 * s} 20 L${17 * s} -14`, 5, '#fff'); });
  });
};

const faces = {
  pflaster: { name: 'Pflaster', price: 12, draw(c) { at(c, 88, 26, () => {
    cel(c, R(-26, -10, 52, 20, 10), '#ffd9b0', '#eab684', -2, -3, 4); ink(c, R(-9, -9, 18, 18, 3), '#ffeed8', 2.5); dots(c, [[-3, -3], [4, -3], [-3, 4], [4, 4]], 1.5, '#d99f68'); }, -0.5); } },
  nase: { name: 'Rote Nase', price: 18, move: 1.7, draw(c) { cel(c, E(0, -4, 34, 28), '#ff4b4b', '#cf2b35', -6, -6); shine(c, -12, -15, 9, 6); } },
  bart: { name: 'Schnurrbart', price: 30, move: 1.6, draw(c) {
    cel(c, P('M0 24 C10 10 34 12 46 24 C56 34 70 32 74 20 C82 40 62 54 42 48 C24 44 10 38 0 32 C-10 38 -24 44 -42 48 C-62 54 -82 40 -74 20 C-70 32 -56 34 -46 24 C-34 12 -10 10 0 24Z'), '#4a2c1c', '#2f1a10', -2, -4, 4.5); } },
  rund: { name: 'Runde Brille', price: 40, draw(c) { frame(c, () => E(0, 0, 33), '#dff5ff', 0.22); } },
  sonne: { name: 'Sonnenbrille', price: 65, draw(c) { frame(c, () => P('M-37 -22 C-14 -28 20 -28 38 -22 C42 4 30 27 2 27 C-26 27 -38 6 -37 -22Z'), '#2a2433', 0.93); } },
  herz: { name: 'Herzbrille', price: 85, draw(c) { frame(c, () => { const p = new Path2D(); p.addPath(P(HEART), new DOMMatrix([3.5, 0, 0, 3.4, 0, 4])); return p; }, '#ff7aa8', 0.55, '#d92f6b'); } },
  stern: { name: 'Sternenbrille', price: 95, draw(c) { frame(c, () => starPath(42, 0.6), '#ffe066', 0.5, '#e08a00'); } },
  monokel: { name: 'Monokel', price: 75, draw(c) {
    const p = E(72, -26, 32); flat(c, p, '#e8f8ff', 0.25); line(c, p, 11); line(c, p, 5, '#ffd23f'); line(c, 'M98 -6 Q114 30 100 66', 6.5); line(c, 'M98 -6 Q114 30 100 66', 2.6, '#ffd23f'); } },
  taucher: { name: 'Taucherbrille', price: 130, draw(c) {
    line(c, 'M-120 -22 H-106 M106 -22 H120', 16); line(c, 'M-120 -22 H-106 M106 -22 H120', 8, '#ff8a2b');
    const p = P('M-106 -34 C-106 -64 -70 -66 0 -64 C70 -66 106 -64 106 -34 C106 8 76 10 54 6 C36 2 30 -16 0 -16 C-30 -16 -36 2 -54 6 C-76 10 -106 8 -106 -34Z');
    flat(c, p, '#8fe3ff', 0.34); line(c, p, 15); line(c, p, 7, '#ff8a2b');
    inside(c, p, () => { c.globalAlpha *= 0.6; line(c, 'M-86 0 L-54 -58 M-66 6 L-36 -52 M50 0 L78 -56', 6, '#fff'); });
    line(c, 'M126 40 Q132 -20 126 -112', 19); line(c, 'M126 40 Q132 -20 126 -112', 10, '#ff8a2b'); line(c, 'M126 -96 V-112', 10, '#fff'); } },
};

/* ---------- Hals ---------- */

const BAND = P('M-90 -152 C-76 -112 -40 -94 0 -94 C40 -94 76 -112 90 -152 L74 -166 C56 -136 34 -126 0 -126 C-34 -126 -56 -136 -74 -166Z');

const necks = {
  tuch: { name: 'Halstuch', price: 25, draw(c) {
    const p = P('M-86 -150 C-60 -118 60 -118 86 -150 C74 -104 34 -84 2 -58 C-34 -84 -74 -104 -86 -150Z');
    cel(c, p, '#ff5d5d', '#d13c42', -6, -5, 0); inside(c, p, () => dots(c, [[-54, -120], [-26, -106], [2, -100], [30, -108], [56, -120], [-12, -84], [18, -84], [2, -70]], 4.6, '#fff')); line(c, p, 5); } },
  fliege: { name: 'Fliege', price: 30, draw(c) { at(c, 0, -106, () => {
    for (const s of [-1, 1]) { c.save(); c.scale(s, 1); cel(c, P('M4 0 L40 -21 Q48 -24 48 -14 V14 Q48 24 40 21Z'), '#4a90e2', '#2f6fbe', -3, -4); dots(c, [[28, -6], [38, 6], [20, 4]], 3, '#fff'); c.restore(); }
    cel(c, R(-10, -11, 20, 22, 7), '#6aa9f0', '#2f6fbe', -2, -3); }); } },
  glocke: { name: 'Glöckchen', price: 35, draw(c) {
    line(c, 'M-86 -148 C-60 -110 60 -110 86 -148', 18); line(c, 'M-86 -148 C-60 -110 60 -110 86 -148', 9, '#ff5d5d');
    cel(c, E(0, -96, 19, 19), '#ffd23f', '#e8a317', -4, -5); line(c, 'M-17 -94 H17', 4); flat(c, E(0, -87, 4.5), INK); line(c, 'M0 -84 V-78', 4); shine(c, -7, -105, 5, 3.4); } },
  schal: { name: 'Schal', price: 45, draw(c) {
    cel(c, P('M26 -112 C50 -116 62 -108 62 -96 L70 -40 L34 -34 L24 -92Z'), '#ff7043', '#d94e25', -5, -3);
    line(c, 'M36 -68 L66 -72 M38 -54 L68 -58', 6, '#fff1dc'); line(c, 'M40 -34 v10 M51 -36 v10 M62 -38 v10', 5);
    cel(c, BAND, '#ff7043', '#d94e25', -4, -7, 0); inside(c, BAND, () => line(c, 'M-62 -160 L-50 -100 M-28 -140 L-22 -84 M8 -140 L10 -84 M42 -140 L36 -84 M76 -160 L62 -100', 7, '#fff1dc')); line(c, BAND, 5); } },
  krawatte: { name: 'Krawatte', price: 40, draw(c) {
    line(c, 'M-84 -150 C-60 -114 60 -114 84 -150', 6);
    const p = P('M-9 -98 L9 -98 L20 -46 L0 -26 L-20 -46Z'); cel(c, p, '#6f5bd6', '#5040ac', -4, -3, 0); inside(c, p, () => line(c, 'M-26 -78 L20 -100 M-28 -58 L26 -84 M-26 -38 L26 -64 M-14 -22 L26 -44', 5, '#ffd23f')); line(c, p, 5);
    cel(c, P('M-13 -116 H13 L9 -97 H-9Z'), '#7f6be6', '#5040ac', -2, -3); } },
  perlen: { name: 'Perlenkette', price: 90, draw(c) {
    for (let i = 0; i < 11; i++) { const t = i / 10 * 2 - 1, x = t * 84, y = -98 - Math.pow(Math.abs(t), 2.2) * 50; cel(c, E(x, y, i === 5 ? 12 : 9.5), '#fff8f2', '#e2cfd8', -2.5, -2.5, 4); } } },
  lei: { name: 'Blumenkette', price: 70, draw(c) {
    const k = ['#ff6f91', '#ffd23f', '#fff', '#ff9f45', '#c79bff'];
    for (let i = 0; i < 9; i++) { const t = i / 8 * 2 - 1, x = t * 86, y = -92 - Math.pow(Math.abs(t), 2.1) * 56; flower(c, x, y, 17, k[i % 5], i % 5 === 1 ? '#ff8a2b' : '#ffe57a'); } } },
  medaille: { name: 'Goldmedaille', price: 160, draw(c) {
    line(c, 'M-60 -138 L0 -84 L60 -138', 17); line(c, 'M-60 -138 L0 -84 L60 -138', 9, '#4a90e2');
    cel(c, E(0, -66, 26), '#ffd23f', '#e8a317', -5, -5); line(c, E(0, -66, 17), 3, '#c9830f'); at(c, 0, -65, () => flat(c, starPath(11), '#fff6cf')); } },
};

/* ---------- Kleidung ---------- */

const HEM = 'M-150 -190 H150 V-34 Q0 -14 -150 -34Z';
/** Einfarbiges Oberteil mit Schattenkante und Saum. */
const top = (c, base, shade, hem = HEM) => {
  const p = P(hem); flat(c, p, shade); inside(c, p, () => at(c, -12, -6, () => flat(c, P('M-66 -160 C-108 -140 -134 -96 -134 -50 C-134 -12 -108 0 -70 0 L70 0 C108 0 134 -12 134 -50 C134 -96 108 -140 66 -160 Z'), base)));
  line(c, 'M-150 -34 Q0 -14 150 -34', 5);
};

const bodies = {
  ringel: { name: 'Ringelpulli', price: 60, sleeve: { base: '#fff8ec', shade: '#e0d2ba', len: 38, stripes: '#4a7fd6' }, cloth(c) {
    top(c, '#fff8ec', '#e0d2ba'); inside(c, P(HEM), () => { for (const y of [-128, -100, -72, -44]) line(c, `M-150 ${y - 16} Q0 ${y + 6} 150 ${y - 16}`, 13, '#4a7fd6'); }); line(c, 'M-150 -34 Q0 -14 150 -34', 5); } },
  trikot: { name: 'Fußballtrikot', price: 70, sleeve: { base: '#3aa76d', shade: '#2a8052', len: 20, trim: '#fff' }, cloth(c) {
    top(c, '#3aa76d', '#2a8052'); c.fillStyle = '#fff'; c.font = '400 56px "Lilita One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('10', 0, -70);
    line(c, 'M-40 -132 Q0 -96 40 -132', 8, '#fff'); } },
  hoodie: { name: 'Kapuzenpulli', price: 90, sleeve: { base: '#ffcc4d', shade: '#e0a526', len: 40, trim: '#e0a526' }, cloth(c) {
    top(c, '#ffcc4d', '#e0a526'); ink(c, P('M-46 -62 H46 L58 -30 Q0 -22 -58 -30Z'), '#ffd971', 4.5); },
  over(c) { cel(c, P('M-94 -150 C-76 -106 -34 -98 0 -98 C34 -98 76 -106 94 -150 L74 -164 C56 -138 34 -126 0 -126 C-34 -126 -56 -138 -74 -164Z'), '#ffd971', '#e0a526', -4, -5); line(c, 'M-20 -100 V-74 M20 -100 V-74', 4.5, '#fff8ec'); flat(c, E(-20, -71, 4.5), '#fff8ec'); flat(c, E(20, -71, 4.5), '#fff8ec'); } },
  latz: { name: 'Latzhose', price: 100, cloth(c) {
    const h = 'M-150 -58 H-58 L-50 -112 H50 L58 -58 H150 V20 H-150Z', p = P(h); flat(c, p, '#3a5f9e'); inside(c, p, () => at(c, -12, -5, () => flat(c, P(h), '#4f7cc4')));
    line(c, 'M-46 -108 L-74 -160 M46 -108 L74 -160', 22); line(c, 'M-46 -108 L-74 -160 M46 -108 L74 -160', 13, '#4f7cc4'); line(c, p, 5);
    ink(c, P('M-26 -92 H26 V-66 Q0 -52 -26 -66Z'), '#6a95d8', 4); line(c, 'M-19 -84 H19', 2.6, '#dce8fb');
    for (const s of [-1, 1]) ink(c, E(s * 44, -104, 7.5), '#ffd23f', 3.5); } },
  kleid: { name: 'Pünktchenkleid', price: 110, sleeve: { base: '#ff7fa5', shade: '#de5681', len: 14, puff: true }, cloth(c) { flat(c, P('M-150 -190 H150 V0 H-150Z'), '#ff7fa5'); },
  over(c) {
    const p = P('M-62 -150 C-70 -120 -88 -96 -120 -72 C-142 -52 -152 -30 -152 -14 Q-133 -2 -114 -12 Q-95 0 -76 -10 Q-57 2 -38 -8 Q-19 3 0 -8 Q19 3 38 -8 Q57 2 76 -10 Q95 0 114 -12 Q133 -2 152 -14 C152 -30 142 -52 120 -72 C88 -96 70 -120 62 -150Z');
    cel(c, p, '#ff7fa5', '#de5681', -10, -5, 0);
    inside(c, p, () => dots(c, [[-34, -112], [0, -102], [34, -112], [-62, -72], [-24, -66], [18, -68], [58, -72], [-108, -48], [-74, -34], [-34, -34], [6, -36], [44, -34], [84, -36], [118, -44], [-130, -24], [128, -20]], 6, '#fff')); line(c, p, 5);
    line(c, 'M-92 -92 Q0 -70 92 -92', 12); line(c, 'M-92 -92 Q0 -70 92 -92', 5, '#fff'); } },
  regen: { name: 'Regenmantel', price: 120, sleeve: { base: '#ffd93b', shade: '#e6ae14', len: 44, trim: '#e6ae14' }, cloth(c) {
    top(c, '#ffd93b', '#e6ae14', 'M-150 -190 H150 V-20 Q0 0 -150 -20Z'); line(c, 'M0 -130 V-8', 4.5); line(c, 'M-150 -20 Q0 0 150 -20', 5);
    for (const y of [-92, -64, -36]) ink(c, E(13, y, 7), '#fff', 3.5); line(c, 'M-86 -58 l34 5 M52 -53 l34 -5', 5); },
  over(c) { cel(c, P('M-96 -154 C-80 -110 -44 -94 -6 -94 L0 -116 L6 -94 C44 -94 80 -110 96 -154 L74 -166 C56 -138 34 -128 0 -128 C-34 -128 -56 -138 -74 -166Z'), '#ffe57a', '#e6ae14', -3, -5); } },
  norweger: { name: 'Winterpulli', price: 120, sleeve: { base: '#d9414a', shade: '#ab2b36', len: 40, trim: '#fff' }, cloth(c) {
    top(c, '#d9414a', '#ab2b36');
    line(c, 'M-140 -112 L-120 -98 L-100 -112 L-80 -98 L-60 -112 L-40 -98 L-20 -112 L0 -98 L20 -112 L40 -98 L60 -112 L80 -98 L100 -112 L120 -98 L140 -112', 5, '#fff');
    for (const x of [-84, -28, 28, 84]) at(c, x, -72, () => { for (let i = 0; i < 3; i++) { c.rotate(TAU / 6); line(c, 'M0 -13 V13', 4, '#fff'); } });
    line(c, 'M-140 -46 Q0 -30 140 -46', 5, '#fff'); } },
  kimono: { name: 'Yukata', price: 150, sleeve: { base: '#3f6fb5', shade: '#2d5490', len: 34, wide: true }, cloth(c) {
    top(c, '#3f6fb5', '#2d5490', 'M-150 -190 H150 V-6 Q0 6 -150 -6Z');
    for (const [x, y] of [[-88, -96], [-98, -42], [92, -94], [98, -38], [-44, -28], [48, -24]]) flower(c, x, y, 12, '#fff', '#ffd23f', 1.4);
    line(c, 'M-50 -150 L14 -70 L6 0 M52 -150 L-4 -92', 15); line(c, 'M-50 -150 L14 -70 L6 0 M52 -150 L-4 -92', 7, '#fff'); },
  over(c) { const p = P('M-128 -80 Q0 -58 128 -80 L132 -48 Q0 -26 -132 -48Z'); cel(c, p, '#ff8a5c', '#dd6238', -3, -6); ink(c, R(-17, -74, 34, 38, 7), '#ffb08f', 4.5); } },
  tutu: { name: 'Tutu', price: 140, cloth(c) { const h = 'M-150 -100 C-90 -120 -50 -98 0 -98 C50 -98 90 -120 150 -100 V-50 H-150Z'; flat(c, P(h), '#b79bf0'); line(c, 'M-150 -100 C-90 -120 -50 -98 0 -98 C50 -98 90 -120 150 -100', 5); line(c, 'M-60 -108 L-70 -160 M60 -108 L70 -160', 12); line(c, 'M-60 -108 L-70 -160 M60 -108 L70 -160', 5, '#b79bf0'); },
  over(c) { for (const [w, y, k, q] of [[164, -34, '#e9dcff', '#cdb6f5'], [146, -50, '#d9c5ff', '#b79bf0']]) {
    let d = `M${-w + 24} ${y - 22} Q0 ${y + 4} ${w - 24} ${y - 22} C${w - 4} ${y - 12} ${w} ${y + 2} ${w} ${y + 10}`; const n = 9; for (let i = 0; i < n; i++) { const x0 = w - i * 2 * w / n, x1 = x0 - 2 * w / n, b = 22 * (1 - Math.pow((x0 + x1) / 2 / w, 2)); d += ` Q${(x0 + x1) / 2} ${y + 26 + b} ${x1} ${y + 10 + (i === n - 1 ? 0 : 16 * (1 - Math.pow(x1 / w, 2)))}`; }
    cel(c, P(d + ` C${-w} ${y + 2} ${-w + 4} ${y - 12} ${-w + 24} ${y - 22}Z`), k, q, -4, -5); } } },
  smoking: { name: 'Smoking', price: 220, sleeve: { base: '#3a3745', shade: '#26242e', len: 38, trim: '#fff' }, cloth(c) {
    top(c, '#3a3745', '#26242e', 'M-150 -190 H150 V-22 Q0 -4 -150 -22Z');
    ink(c, P('M-44 -160 L0 -38 L44 -160Z'), '#fff', 5); for (const y of [-84, -64]) flat(c, E(0, y, 4), INK);
    ink(c, P('M-52 -164 L-66 -112 L-46 -104 L0 -34 L-30 -128Z'), '#4d4a5b', 4.5); ink(c, P('M52 -164 L66 -112 L46 -104 L0 -34 L30 -128Z'), '#4d4a5b', 4.5); line(c, 'M0 -34 V-10', 4); },
  over(c) { at(c, 0, -106, () => { for (const s of [-1, 1]) { c.save(); c.scale(s, 1); ink(c, P('M4 0 L30 -16 Q36 -18 36 -10 V10 Q36 18 30 16Z'), '#d9414a', 4.5); c.restore(); } ink(c, R(-8, -9, 16, 18, 5), '#ef5a62', 4); }); } },
  held: { name: 'Heldenanzug', price: 240, sleeve: { base: '#3d7be0', shade: '#2a5cb0', len: 44, trim: '#ffd23f' }, cloth(c) {
    top(c, '#3d7be0', '#2a5cb0', 'M-150 -190 H150 V20 H-150Z');
    at(c, 0, -78, () => { ink(c, P('M0 32 C-34 10 -38 -8 -34 -22 C-12 -20 -8 -28 0 -32 C8 -28 12 -20 34 -22 C38 -8 34 10 0 32Z'), '#ffd23f', 5); c.fillStyle = '#d9414a'; c.font = '400 38px "Lilita One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('C', 0, -1); });
    line(c, 'M-150 -44 Q0 -22 150 -44', 17); line(c, 'M-150 -44 Q0 -22 150 -44', 8, '#ffd23f'); } },
  ring: { name: 'Schwimmring', price: 130, front(c) {
    const p = P('M-150 -58 C-150 -84 -80 -92 0 -92 C80 -92 150 -84 150 -58 C150 -24 82 -14 0 -14 C-82 -14 -150 -24 -150 -58Z');
    cel(c, p, '#ffd93b', '#eeb013', -5, -8); inside(c, p, () => line(c, 'M-104 -100 L-114 -10 M-34 -100 L-36 -4 M40 -100 L40 -4 M108 -100 L116 -10', 17, '#fff8e0')); line(c, p, 5);
    at(c, -6, -76, () => { cel(c, P('M-18 6 C-22 -20 -30 -30 -28 -48 C-26 -76 24 -78 26 -48 C28 -32 18 -24 20 6Z'), '#ffd93b', '#eeb013', -5, -4); ink(c, P('M22 -52 C40 -58 50 -50 46 -42 C40 -34 28 -34 20 -38Z'), '#ff8a2b', 4.5); flat(c, E(6, -52, 5, 6), INK); shine(c, 4, -54, 2, 2, 0, 1); }, 0, 0.86); } },
};

/* ---------- Rücken ---------- */

const wing = (c, d, base, shade, more) => { for (const s of [-1, 1]) at(c, 0, 0, () => { c.scale(s, 1); cel(c, P(d), base, shade, -6, -6); more?.(c); }); };

const backs = {
  ballon: { name: 'Luftballons', price: 80, draw(c, t = 0) {
    const w = Math.sin(t * 1.4) * 5;
    line(c, `M112 -70 Q130 -170 ${150 + w} -236 M112 -70 Q120 -190 ${118 + w} -290 M112 -70 Q142 -160 ${176 + w} -196`, 3);
    for (const [x, y, k, q] of [[118, -326, '#ffd23f', '#e8a317'], [154, -270, '#ff6f91', '#d9466c'], [180, -226, '#5cc8f2', '#349dca']]) at(c, x + w, y, () => { cel(c, P('M0 38 C-28 26 -34 4 -32 -12 C-28 -46 28 -46 32 -12 C34 4 28 26 0 38 L7 46 H-7Z'), k, q, -6, -6); shine(c, -14, -20, 6, 9, 0.5, 0.7); }); } },
  rucksack: { name: 'Rucksack', price: 90, icon(c) {
    line(c, 'M-22 -150 C-22 -182 22 -182 22 -150', 15); line(c, 'M-22 -150 C-22 -182 22 -182 22 -150', 6, '#ffd23f');
    for (const s of [-1, 1]) cel(c, R(s * 78 - 17, -84, 34, 62, 14), '#d1602b', '#a94a1c', -3, -3, 5);
    cel(c, P('M-74 -12 V-104 C-74 -168 74 -168 74 -104 V-12 C74 4 -74 4 -74 -12Z'), '#f0803f', '#cf5f24', -8, -6, 5.5); cel(c, R(-50, -68, 100, 58, 16), '#ff9d5c', '#df7330', -5, -4, 5); line(c, 'M-50 -46 H50', 4.5); ink(c, R(-11, -55, 22, 18, 5), '#ffd23f', 4.5); ink(c, E(0, -108, 17), '#fff3df', 4.5); flat(c, E(0, -104, 8, 6.5), '#d39a62'); for (const x of [-9, 0, 9]) flat(c, E(x, -115 + Math.abs(x) * 0.3, 3, 4), '#d39a62');
  }, draw(c) { cel(c, R(-122, -156, 244, 132, 40), '#e8743b', '#bf5423', -8, -6); },
  straps(c) { for (const s of [-1, 1]) { const d = `M${s * 66} -152 Q${s * 100} -110 ${s * 104} -62`; line(c, d, 23); line(c, d, 13, '#e8743b'); ink(c, R(s * 100 - 12, -94, 24, 14, 4), '#ffd23f', 4); } } },
  umhang: { name: 'Umhang', price: 120, worn: true, draw(c, t = 0) { const w = Math.sin(t * 1.8) * 7;
    cel(c, P(`M-70 -160 C-128 -120 -168 -60 ${-176 + w} -12 Q-140 -26 -118 -6 Q-80 -22 -50 -4 H50 Q80 -22 118 -6 Q140 -26 ${176 + w} -12 C168 -60 128 -120 70 -160Z`), '#e83f4a', '#b32a37', -6, -5); },
  straps(c) { line(c, 'M-78 -152 C-54 -116 54 -116 78 -152', 17); line(c, 'M-78 -152 C-54 -116 54 -116 78 -152', 8, '#e83f4a'); cel(c, E(0, -112, 12), '#ffd23f', '#e8a317', -3, -3, 4.5); } },
  schmetter: { name: 'Schmetterlingsflügel', price: 170, draw(c, t = 0) { c.save(); c.scale(1 - 0.1 * (0.5 + 0.5 * Math.sin(t * 2.6)), 1);
    wing(c, 'M60 -110 C130 -110 176 -76 170 -30 C164 8 110 6 80 -40Z', '#7ad0ff', '#4aa8e0', k => { ink(k, E(134, -46, 17, 20), '#fff3b8', 4); });
    wing(c, 'M50 -120 C90 -230 190 -262 206 -206 C218 -152 140 -96 60 -96Z', '#ff8ac0', '#e05f9d', k => { ink(k, E(158, -194, 22, 19, -0.5), '#ffe066', 4); flat(k, E(116, -152, 10, 8), '#fff'); }); c.restore(); } },
  fluegel: { name: 'Engelsflügel', price: 200, draw(c, t = 0) { const r = 0.06 * Math.sin(t * 2); for (const s of [-1, 1]) at(c, s * 70, -118, () => { c.scale(s, 1); c.rotate(-r);
    cel(c, P('M0 10 C20 -70 70 -112 118 -108 C130 -96 122 -80 112 -74 C128 -68 126 -50 110 -44 C124 -36 116 -18 100 -16 C108 -4 96 10 80 8 C60 34 20 40 0 10Z'), '#ffffff', '#d3e2f0', -6, -6); line(c, 'M112 -74 Q88 -72 72 -60 M110 -44 Q84 -44 66 -34 M100 -16 Q78 -18 60 -12', 4, '#b4c8da'); }); } },
};

const group = (slot, list) => Object.entries(list).map(([id, w]) => [id, { id, slot, ...w }]);

/** Alle Teile, nach Kennung. */
const KINDS = [['hat', 'hats'], ['face', 'faces'], ['neck', 'necks'], ['body', 'bodies'], ['back', 'backs']];
const BASIC = { hats, faces, necks, bodies, backs };
export const WEAR = Object.fromEntries([BASIC, A, B, C, K, N, O, Q].flatMap(m => KINDS.flatMap(([slot, key]) => group(slot, m[key] || {}).map(([id, w]) => [id, { price: 100, ...w }]))));
// Die Kostüm-Sets kommen zu den Sets aus sets.js dazu.
Object.assign(SETS, A.SETS, B.SETS, C.SETS, { held: K.HERO_SET }, N.SETS, O.SETS, Q.SETS);

/** Teile ohne Set sind normal. Sets ohne vorhandene Teile fallen weg, die übrigen geben ihren Teilen ihre Stufe. */
for (const w of Object.values(WEAR)) w.tier = w.tier || 'normal';
for (const [id, set] of Object.entries(SETS)) {
  set.parts = set.parts.filter(p => WEAR[p]); if (!set.parts.length) { delete SETS[id]; continue; }
  for (const p of set.parts) Object.assign(WEAR[p], { tier: set.tier, set: id });
}
/** Seit Version 4 hat jedes Teil den Ladenpreis seiner Stufe. Direkt kaufen kann man es nur im Tagesladen. */
for (const w of Object.values(WEAR)) w.price = shopPrice(w.tier, w.slot);
indexSets();

export const SLOTS = [
  { id: 'hat', name: 'Hüte' }, { id: 'face', name: 'Gesicht' }, { id: 'neck', name: 'Hals' },
  { id: 'body', name: 'Kleidung' }, { id: 'back', name: 'Rücken' },
];
