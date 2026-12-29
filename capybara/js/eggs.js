// Bemalte Eier aus dem Spiel „Eierklau“. Sie bringen nur Münzen und kommen ins Album, sonst nichts.

import { INK, P, E, ink, line, flat, inside, at, starPath, HEART } from './pen.js';

const SHAPE = P('M0 -52 C30 -52 44 -10 44 14 C44 40 24 54 0 54 C-24 54 -44 40 -44 14 C-44 -10 -30 -52 0 -52Z');
const band = (c, y, col, w = 10) => line(c, `M-50 ${y} Q0 ${y + 8} 50 ${y}`, w, col);
export const EGGS = {
  streifen: { name: 'Streifenei', base: '#ffd0e0', deco: c => { band(c, -14, '#ff7fae'); band(c, 14, '#7ad0ff'); } },
  punkte: { name: 'Punkteei', base: '#c8f0c0', deco: c => { for (const [x, y] of [[-18, -24], [14, -10], [-10, 12], [20, 26], [-24, 34], [4, -38]]) flat(c, E(x, y, 7), '#4cb86a'); } },
  zickzack: { name: 'Zickzackei', base: '#fff0b0', deco: c => line(c, 'M-50 4 L-34 -12 L-18 4 L-2 -12 L14 4 L30 -12 L46 4', 6, '#ff9640') },
  herz: { name: 'Herzchenei', base: '#ffe4ec', deco: c => { for (const [x, y] of [[-14, -16], [16, 8], [-8, 30]]) at(c, x, y, () => flat(c, P(HEART), '#ff5d7e'), 0, 0.9); } },
  stern: { name: 'Sternenei', base: '#d8d0ff', deco: c => { for (const [x, y, s] of [[-12, -20, 10], [16, 4, 8], [-6, 30, 7]]) at(c, x, y, () => flat(c, starPath(s, 0.45), '#fff6a0')); } },
  wolke: { name: 'Wolkenei', base: '#bfe6ff', deco: c => { for (const [x, y] of [[-10, -10], [14, 20]]) at(c, x, y, () => { flat(c, E(0, 0, 16, 10), '#fff'); flat(c, E(-10, -6, 10, 8), '#fff'); flat(c, E(10, -4, 9, 7), '#fff'); }); } },
  blume: { name: 'Blumenei', base: '#fff6e8', deco: c => { for (const [x, y, col] of [[-14, -12, '#ff8ac0'], [14, 18, '#ffb040']]) at(c, x, y, () => { for (let i = 0; i < 5; i++) at(c, 0, 0, () => flat(c, E(0, -8, 5, 8), col), i * 1.26); flat(c, E(0, 0, 4), '#ffd84a'); }); } },
  karo: { name: 'Karoei', base: '#ffd9b0', deco: c => { for (let x = -40; x < 44; x += 16) line(c, `M${x} -60 V60`, 4, '#e07a4a'); for (let y = -40; y < 50; y += 16) line(c, `M-50 ${y} H50`, 4, '#e07a4a'); } },
  regenbogen: { name: 'Regenbogenei', base: '#ffffff', deco: c => { ['#ff6f7a', '#ffb040', '#ffe060', '#7ad06a', '#7ab0ff', '#b48cff'].forEach((col, i) => band(c, -34 + i * 13, col, 12)); } },
  mond: { name: 'Mondei', base: '#3a3f7a', deco: c => { flat(c, P('M-6 -30 C-26 -26 -30 4 -12 12 C-24 -4 -18 -22 -6 -30Z'), '#fff3a8'); for (const [x, y] of [[16, -20], [20, 20], [-16, 30]]) at(c, x, y, () => flat(c, starPath(4, 0.45), '#fff')); } },
  capy: { name: 'Capy-Ei', base: '#e8b06a', deco: c => { flat(c, E(0, 14, 22, 16), '#c98a4a'); flat(c, E(-8, 10, 3, 4), INK); flat(c, E(8, 10, 3, 4), INK); flat(c, E(-14, -8, 4, 5), INK); flat(c, E(14, -8, 4, 5), INK); line(c, 'M-6 22 Q0 26 6 22', 2.5); } },
  gold: { name: 'Goldenes Ei', base: '#ffd84a', gold: true, deco: c => { band(c, 0, '#fff3a8', 8); for (const [x, y] of [[-16, -24], [18, 22]]) at(c, x, y, () => flat(c, starPath(7, 0.4), '#fff')); } },
};
export const EGG_IDS = Object.keys(EGGS);
export const PLAIN = '#fff8ec';

/** Ein Ei, Mitte im Nullpunkt, etwa 90 hoch. Ohne id ein schlichtes weißes. */
export function drawEgg(c, id) {
  const e = EGGS[id]; ink(c, SHAPE, e ? e.base : PLAIN, 4.5); if (e) inside(c, SHAPE, () => e.deco(c));
  line(c, SHAPE, 4.5); flat(c, E(-16, -26, 7, 12, 0.4), '#fff', 0.7);
}

