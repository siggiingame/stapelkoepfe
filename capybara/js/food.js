// Essen und Trinken. Jedes Teil passt in ein Feld von 100 × 100 mit dem Nullpunkt in der Mitte.

import { INK, TAU, P, E, R, ink, line, flat, inside, at, cel } from './pen.js';

const shine = (c, x, y, rx, ry, rot = -0.5, a = 0.6) => flat(c, E(x, y, rx, ry, rot), '#fff', a);
const leaf = (c, x, y, s, rot, col = '#6cc04f') => at(c, x, y, () => {
  ink(c, P('M0 0 C4 -14 22 -18 34 -8 C26 6 10 10 0 0Z'), col, 4 / s); line(c, 'M4 -2 Q16 -6 26 -7', 2.2 / s, '#3b8a43');
}, rot, s);
const face = (c, x, y, s = 1) => at(c, x, y, () => {
  flat(c, E(-9, 0, 3, 3.6), INK); flat(c, E(9, 0, 3, 3.6), INK); line(c, 'M-4 4 Q0 8 4 4', 2.4);
  flat(c, E(-15, 5, 3.6, 2.4), '#ff7f8f', 0.8); flat(c, E(15, 5, 3.6, 2.4), '#ff7f8f', 0.8);
}, 0, s);

/**
 * fill = macht satt, fun = macht Spaß, wake = gibt Energie, crumb = Farben der Krümel.
 * drink = wird getrunken statt gekaut.
 */
export const FOOD = {
  gras: { name: 'Saftiges Gras', price: 2, fill: 10, fun: 1, wake: 0, crumb: ['#7ccf5f', '#4f9a4a'], draw(c) {
    for (const [d, k] of [['M-22 40 C-34 14 -44 2 -46 -14 C-30 -6 -18 12 -12 40Z', '#5cb85c'], ['M22 40 C34 14 44 2 46 -12 C30 -6 18 12 12 40Z', '#5cb85c'], ['M-16 40 C-22 6 -26 -22 -18 -44 C-6 -24 -2 8 0 40Z', '#7ccf5f'], ['M2 40 C4 4 10 -20 24 -38 C28 -14 22 12 16 40Z', '#7ccf5f'], ['M-7 40 C-9 10 -4 -14 4 -28 C10 -10 9 14 8 40Z', '#9be07a']]) ink(c, P(d), k, 4);
    cel(c, P('M-24 22 Q0 14 24 22 L22 37 Q0 30 -22 37Z'), '#ffd23f', '#e8a317', -2, -3, 4); } },
  karotte: { name: 'Karotte', price: 4, fill: 12, fun: 2, wake: 1, crumb: ['#ff8a2b', '#ffb066'], draw(c) { at(c, 0, 4, () => {
    for (const r of [-0.5, 0, 0.5]) at(c, 0, -24, () => ink(c, P('M0 2 C-9 -8 -8 -22 0 -30 C8 -22 9 -8 0 2Z'), '#6cc04f', 4), r);
    const p = P('M-19 -22 C-8 -30 8 -30 19 -22 C24 -8 10 26 0 46 C-10 26 -24 -8 -19 -22Z'); cel(c, p, '#ff8f33', '#e56f14', -5, -3, 4.5);
    line(c, 'M-15 -8 h9 M15 0 h-9 M-9 12 h8 M8 20 h-6', 3, '#c9590c'); shine(c, -8, -17, 5, 3.4); }, 0.5); } },
  apfel: { name: 'Apfel', price: 4, fill: 12, fun: 2, wake: 1, crumb: ['#ff5d5d', '#fff1d6'], draw(c) {
    line(c, 'M1 -24 Q2 -38 10 -43', 6, '#7a4a2a'); leaf(c, 4, -30, 0.85, -0.1);
    cel(c, P('M0 -22 C16 -34 42 -26 42 4 C42 28 24 44 10 42 C4 40 -4 40 -10 42 C-24 44 -42 28 -42 4 C-42 -26 -16 -34 0 -22Z'), '#ff5552', '#d13238', -6, -6, 5);
    line(c, 'M-10 -20 Q0 -13 10 -20', 4); shine(c, -24, -8, 6, 10, 0.4); } },
  salat: { name: 'Salatkopf', price: 5, fill: 14, fun: 1, wake: 1, crumb: ['#8fd96a', '#5cb85c'], draw(c) {
    cel(c, P('M-44 8 C-52 -8 -40 -20 -34 -20 C-36 -36 -16 -44 -8 -36 C2 -46 22 -42 24 -32 C40 -34 48 -16 42 -6 C52 6 42 24 34 24 C30 40 12 42 4 38 C-6 44 -26 42 -28 30 C-42 30 -48 18 -44 8Z'), '#8fd96a', '#5cb85c', -5, -5, 4.5);
    cel(c, P('M-26 8 C-30 -14 -12 -26 4 -24 C22 -22 30 -4 24 12 C18 28 -18 30 -26 8Z'), '#c4f09a', '#8fd96a', -4, -4, 4);
    line(c, 'M0 26 Q-2 4 2 -14 M0 12 Q-8 4 -14 2 M1 6 Q10 -2 14 -4', 3, '#5cb85c'); } },
  banane: { name: 'Banane', price: 5, fill: 14, fun: 3, wake: 2, crumb: ['#ffe066', '#fff6cf'], draw(c) {
    cel(c, P('M30 -42 C38 -44 40 -36 37 -30 C44 8 14 42 -30 34 C-42 32 -44 22 -34 20 C-2 18 22 -4 26 -30 C25 -36 25 -40 30 -42Z'), '#ffdf4d', '#eab61c', -4, -5, 5);
    line(c, 'M33 -26 C34 2 12 26 -26 28', 3, '#c9930f'); flat(c, P('M29 -43 C38 -46 41 -38 38 -32 L27 -32 C25 -38 26 -41 29 -43Z'), '#7a5a22'); line(c, 'M-36 24 l-4 5', 6, '#7a5a22'); } },
  mais: { name: 'Maiskolben', price: 6, fill: 16, fun: 3, wake: 1, crumb: ['#ffd23f', '#ffe88a'], draw(c) { at(c, 0, 0, () => {
    const k = P('M0 -46 C18 -44 22 -20 20 4 C18 28 10 38 0 38 C-10 38 -18 28 -20 4 C-22 -20 -18 -44 0 -46Z'); cel(c, k, '#ffd84a', '#eeb01d', -5, -3, 0);
    inside(c, k, () => { for (let y = -40; y < 38; y += 11) for (let x = -20; x < 24; x += 10) line(c, E(x + (y % 22 ? 0 : 5), y, 4.6, 5), 1.8, '#d9970f'); }); line(c, k, 5);
    ink(c, P('M-2 46 C-30 44 -36 14 -28 -14 C-16 0 -6 18 -2 46Z'), '#7ccf5f', 4.5); ink(c, P('M0 46 C28 46 38 18 30 -8 C16 2 6 20 0 46Z'), '#5cb85c', 4.5); }, 0.35); } },
  brezel: { name: 'Brezel', price: 8, fill: 18, fun: 5, wake: 0, crumb: ['#b8692c', '#e8a55c'], draw(c) {
    const d = 'M0 -10 C-10 -36 -44 -38 -42 -8 C-41 18 -14 34 10 30 M0 -10 C10 -36 44 -38 42 -8 C41 18 14 34 -10 30 M0 -10 C-6 6 -18 22 -30 34 M0 -10 C6 6 18 22 30 34';
    line(c, d, 21); line(c, d, 12.5, '#c4742f'); line(c, 'M-36 -16 C-34 -28 -20 -30 -12 -20 M14 -22 C22 -30 34 -26 36 -14', 3.4, '#eba65c');
    for (const [x, y] of [[-40, 0], [-30, 16], [-14, 27], [12, 28], [30, 16], [40, -2], [-14, 10], [13, 8]]) flat(c, E(x, y, 2.4), '#fff'); } },
  beere: { name: 'Erdbeeren', price: 8, fill: 12, fun: 9, wake: 1, crumb: ['#ff4d6d', '#ffd23f'], draw(c) {
    const one = (x, y, s, r) => at(c, x, y, () => { cel(c, P('M0 34 C-22 22 -34 0 -26 -14 C-20 -26 20 -26 26 -14 C34 0 22 22 0 34Z'), '#ff4d62', '#d42c49', -5, -4, 5 / s);
      for (const [a, b] of [[-13, -4], [2, -8], [15, -2], [-7, 8], [8, 9], [0, 21]]) flat(c, E(a, b, 2, 3), '#ffe08a');
      ink(c, P('M0 -14 L-20 -16 L-12 -24 L-14 -34 L-3 -27 L4 -37 L7 -26 L19 -30 L13 -21 L21 -14Z'), '#6cc04f', 4 / s); }, r, s);
    one(18, -4, 0.9, 0.25); one(-14, 8, 1.02, -0.2); } },
  yuzu: { name: 'Yuzu', price: 6, fill: 10, fun: 8, wake: 5, crumb: ['#ffa62b', '#ffe57a'], draw(c) {
    line(c, 'M2 -30 Q2 -40 8 -44', 5, '#5d7a2e'); leaf(c, 4, -36, 0.95, -0.05);
    cel(c, E(0, 4, 38, 36), '#ffa62b', '#ec8213', -6, -6, 5); for (const [x, y] of [[-12, 20], [6, 26], [20, 12], [-2, 8], [14, -8], [-22, 6]]) flat(c, E(x, y, 1.9), '#d56f0c'); shine(c, -16, -12, 9, 5.5); face(c, 1, 6, 1.05); } },
  reisball: { name: 'Reisball', price: 9, fill: 20, fun: 6, wake: 0, crumb: ['#fff', '#2f4a3a'], draw(c) {
    cel(c, P('M0 -40 C12 -40 20 -28 30 -10 C40 8 48 22 38 34 C30 42 -30 42 -38 34 C-48 22 -40 8 -30 -10 C-20 -28 -12 -40 0 -40Z'), '#fffdf8', '#dfd9cf', -5, -5, 5);
    ink(c, P('M-18 14 H18 V40 H-18Z'), '#2f4a3a', 4.5); face(c, 0, -6, 1.1); } },
  muffin: { name: 'Muffin', price: 10, fill: 15, fun: 12, wake: 2, crumb: ['#c9834a', '#ff8fab'], draw(c) {
    const b = P('M-30 4 H30 L22 40 Q0 46 -22 40Z'); cel(c, b, '#6cc5e8', '#3fa0c9', -5, -2, 0); inside(c, b, () => line(c, 'M-16 2 L-12 46 M0 2 V46 M16 2 L12 46', 3, '#3fa0c9')); line(c, b, 5);
    cel(c, P('M-36 8 C-46 -2 -36 -14 -28 -14 C-28 -32 -8 -40 4 -32 C18 -40 32 -26 28 -14 C38 -14 46 -2 36 8 C24 14 -24 14 -36 8Z'), '#ffb3cb', '#ee86a8', -5, -5, 5);
    for (const [x, y, k, r] of [[-18, -14, '#ffd23f', 0.6], [2, -20, '#6fe0a0', -0.4], [18, -10, '#8f7ce6', 0.9], [-4, -4, '#4cc9f0', 0.2]]) at(c, x, y, () => line(c, 'M-4 0 H4', 4.4, k), r);
    cel(c, E(2, -38, 9.5), '#ff4d62', '#d42c49', -2, -3, 4); } },
  melone: { name: 'Wassermelone', price: 10, fill: 24, fun: 8, wake: 2, crumb: ['#ff5d6c', '#6cc04f'], draw(c) { at(c, 0, -4, () => {
    cel(c, P('M-48 -14 C-44 26 -20 42 0 42 C20 42 44 26 48 -14 Q0 -4 -48 -14Z'), '#4fae54', '#35883f', -4, -5, 5);
    flat(c, P('M-41 -9 C-36 20 -16 33 0 33 C16 33 36 20 41 -9 Q0 0 -41 -9Z'), '#eaf8cf'); flat(c, P('M-36 -8 C-31 16 -14 27 0 27 C14 27 31 16 36 -8 Q0 0 -36 -8Z'), '#ff5d6c');
    line(c, 'M-48 -14 Q0 -4 48 -14', 5); for (const [x, y, r] of [[-20, 4, 0.5], [-5, 6, 0.1], [11, 5, -0.2], [24, 2, -0.6], [-9, 17, 0.2], [6, 17, -0.2]]) flat(c, E(x, y, 2.6, 4.2, r), INK); }, -0.16, 1.02); } },
  pizza: { name: 'Pizza', price: 12, fill: 28, fun: 9, wake: 0, crumb: ['#ffd23f', '#e2553f'], draw(c) { at(c, 0, 0, () => {
    const p = P('M-36 -24 Q0 -38 36 -24 L2 44 Q0 48 -2 44Z'); cel(c, p, '#ffd45e', '#eeb030', -4, -4, 5);
    for (const [x, y, r] of [[-12, -10, 9], [13, -8, 8.5], [0, 13, 8]]) { cel(c, E(x, y, r), '#e2553f', '#b93a2b', -2, -2, 3.6); }
    leaf(c, -2, -20, 0.36, 0.5); leaf(c, 6, 4, 0.34, 0.2); cel(c, P('M-42 -22 C-44 -36 -20 -44 0 -44 C20 -44 44 -36 42 -22 C36 -14 26 -24 0 -26 C-26 -24 -36 -14 -42 -22Z'), '#d98e44', '#b56d2a', -3, -4, 5); }, 0.18); } },
  kuerbis: { name: 'Kürbis', price: 12, fill: 30, fun: 3, wake: 1, crumb: ['#ff8f33', '#ffd45e'], draw(c) {
    line(c, 'M0 -22 Q-2 -36 8 -42', 9); line(c, 'M0 -22 Q-2 -36 8 -42', 4.5, '#6c8f3a');
    cel(c, P('M0 -24 C10 -32 28 -30 34 -22 C48 -14 50 20 36 32 C26 42 10 40 0 38 C-10 40 -26 42 -36 32 C-50 20 -48 -14 -34 -22 C-28 -30 -10 -32 0 -24Z'), '#ff9838', '#e27716', -6, -5, 5);
    line(c, 'M-18 -24 Q-32 6 -18 36 M18 -24 Q32 6 18 36 M0 -22 Q-6 8 0 36', 3.6, '#c9620c'); shine(c, -32, -8, 4.5, 8, 0.2); leaf(c, 8, -30, 0.8, -0.1); } },
  eis: { name: 'Eiswaffel', price: 12, fill: 10, fun: 20, wake: 1, crumb: ['#ffb3cb', '#fff1d6'], draw(c) { at(c, 0, 2, () => {
    const w = P('M-21 0 H21 L2 46 Q0 49 -2 46Z'); cel(c, w, '#eeb264', '#cf8b3a', -4, -2, 0); inside(c, w, () => line(c, 'M-26 4 L10 48 M-10 0 L18 32 M26 4 L-10 48 M10 0 L-18 32', 2.6, '#b56d2a')); line(c, w, 5);
    cel(c, P('M-26 2 C-32 -16 -18 -26 -10 -26 C-14 -46 16 -50 18 -28 C30 -26 32 -8 26 2 C20 10 14 2 8 6 C2 12 -6 10 -10 4 C-16 8 -22 8 -26 2Z'), '#ffb3cb', '#ee86a8', -4, -5, 5);
    flat(c, P('M-9 -28 C-10 -46 16 -46 16 -28 C14 -20 8 -26 4 -22 C-2 -18 -8 -20 -9 -28Z'), '#fff3dc'); line(c, 'M10 -40 L20 -48', 7); line(c, 'M10 -40 L20 -48', 3, '#a9683a'); shine(c, -14, -12, 5, 3.4); }); } },
  ananas: { name: 'Ananas', price: 14, fill: 26, fun: 9, wake: 3, crumb: ['#ffd23f', '#7ccf5f'], draw(c) { at(c, 0, 6, () => {
    for (const [r, k] of [[-0.75, '#4f9a4a'], [0.75, '#4f9a4a'], [-0.38, '#6cc04f'], [0.38, '#6cc04f'], [0, '#8fd96a']]) at(c, 0, -14, () => ink(c, P('M-7 0 C-10 -16 -6 -28 0 -36 C6 -28 10 -16 7 0Z'), k, 4), r);
    const p = P('M0 -18 C20 -18 28 -2 28 14 C28 32 16 42 0 42 C-16 42 -28 32 -28 14 C-28 -2 -20 -18 0 -18Z'); cel(c, p, '#ffc93c', '#e69a17', -5, -4, 0);
    inside(c, p, () => { line(c, 'M-40 -4 L16 44 M-32 -20 L32 36 M-14 -26 L42 24 M40 -4 L-16 44 M32 -20 L-32 36 M14 -26 L-42 24', 2.6, '#c97c0c'); }); line(c, p, 5); }); } },
  torte: { name: 'Geburtstagstorte', price: 25, fill: 30, fun: 30, wake: 2, crumb: ['#ffb3cb', '#fff1d6', '#ffd23f'], draw(c) {
    const b = P('M-40 -6 V30 Q0 48 40 30 V-6Z'); cel(c, b, '#fff1d6', '#e6cd9f', -5, -3, 0); inside(c, b, () => line(c, 'M-44 14 Q0 32 44 14', 7, '#ff8fab')); line(c, b, 5);
    cel(c, P('M-42 -8 C-42 -24 42 -24 42 -8 C42 0 38 10 33 8 C28 6 28 2 23 3 C18 5 18 14 12 13 C6 12 7 5 1 5 C-5 5 -5 13 -11 12 C-17 11 -16 3 -22 3 C-28 3 -28 9 -33 7 C-38 5 -42 0 -42 -8Z'), '#ffb3cb', '#ee86a8', -4, -4, 5);
    for (const [x, k] of [[-20, '#4cc9f0'], [0, '#6fe0a0'], [20, '#c79bff']]) { ink(c, R(x - 3.5, -34 + Math.abs(x) * 0.12, 7, 20, 2), k, 3.6); ink(c, P(`M${x} ${-50 + Math.abs(x) * 0.12} C${x + 7} -42 ${x + 4} -36 ${x} -36 C${x - 4} -36 ${x - 7} -42 ${x} ${-50 + Math.abs(x) * 0.12}Z`), '#ffd23f', 3.2); } } },
  saft: { name: 'Melonensaft', price: 15, fill: 6, fun: 6, wake: 35, drink: true, crumb: ['#ff5d6c', '#ffb0b8'], draw(c) { at(c, 0, 6, () => {
    line(c, 'M4 -10 L14 -44 L28 -48', 9); line(c, 'M4 -10 L14 -44 L28 -48', 4.5, '#fff');
    const g = P('M-27 -22 H27 L21 36 Q0 42 -21 36Z'); flat(c, g, '#e6f7fb'); inside(c, g, () => { flat(c, P('M-40 -10 Q-14 -4 0 -10 T40 -10 V50 H-40Z'), '#ff6b78'); flat(c, P('M14 -30 H40 V50 H8Z'), '#d9455a', 0.5); shine(c, -15, 8, 3.4, 12, 0.1, 0.7); }); line(c, g, 5);
    at(c, -24, -22, () => { ink(c, P('M-17 -4 A17 17 0 0 1 17 -4Z'), '#4fae54', 4); flat(c, P('M-12 -5 A12 12 0 0 1 12 -5Z'), '#ff6b78'); }, -0.5); }); } },
  kakao: { name: 'Warmer Kakao', price: 12, fill: 8, fun: 10, wake: 22, drink: true, crumb: ['#7a4a2a', '#fff'], draw(c) {
    line(c, 'M26 4 C48 0 48 30 22 28', 14); line(c, 'M26 4 C48 0 48 30 22 28', 5.5, '#ff8f66');
    cel(c, P('M-32 -10 H28 C28 20 24 40 14 40 H-18 C-28 40 -32 20 -32 -10Z'), '#ff8f66', '#e06a40', -5, -3, 5);
    ink(c, E(-2, -10, 30, 9), '#7a4a2a', 5); for (const [x, y] of [[-12, -13], [2, -9], [12, -14]]) ink(c, R(x - 6, y - 6, 12, 10, 3.5), '#fff', 3);
    line(c, 'M-14 -28 q-6 -7 0 -14 M4 -26 q-6 -8 0 -17', 4, '#fff'); face(c, -3, 14, 1); } },
};

for (const id in FOOD) FOOD[id].id = id;
