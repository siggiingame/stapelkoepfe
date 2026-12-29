// Gegenstände auf der Bühne: Ball, Seife, Dusche, Geschenk, Wolken, Gedankenblase.

import { INK, TAU, P, E, R, ink, line, flat, inside, at, cel, starPath, HEART } from './pen.js';

export function drawBall(c, r, rot) {
  c.save(); c.rotate(rot); const b = E(0, 0, r);
  flat(c, b, '#fff'); inside(c, b, () => { const k = ['#ff6f91', '#ffd23f', '#5cc8f2']; for (let i = 0; i < 6; i += 2) { c.fillStyle = k[i / 2]; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r + 2, i * TAU / 6, (i + 1) * TAU / 6); c.closePath(); c.fill(); }
    for (let i = 0; i < 6; i++) line(c, `M0 0 L${Math.cos(i * TAU / 6) * r} ${Math.sin(i * TAU / 6) * r}`, 3); });
  c.restore(); inside(c, b, () => { c.globalAlpha *= 0.16; c.fillStyle = INK; c.beginPath(); c.rect(-r, -r, 2 * r, 2 * r); c.arc(-r * 0.24, -r * 0.24, r * 1.02, 0, TAU, true); c.fill('evenodd'); });
  line(c, b, 5); ink(c, E(0, 0, r * 0.2), '#fff', 3); flat(c, E(-r * 0.42, -r * 0.5, r * 0.2, r * 0.12, -0.7), '#fff', 0.85);
}

export function drawSoap(c, held) {
  if (!held) { cel(c, P('M-56 6 C-56 26 56 26 56 6 L48 0 H-48Z'), '#7fdccb', '#55b8a6', -4, -3, 5); }
  cel(c, R(-42, -30, 84, 38, 17), '#ffd0e0', '#f3a0bd', -5, -5, 5); line(c, R(-31, -22, 62, 21, 10), 3, '#e88bab');
  at(c, 0, -11, () => flat(c, P(HEART), '#e88bab'), 0, 0.8);
  for (const [x, y, r] of [[-30, -35, 9], [-16, -41, 6], [32, -33, 7]]) { flat(c, E(x, y, r), '#fff'); line(c, E(x, y, r), 3, '#7fc9dd'); }
}

export function drawShower(c, on, held) {
  if (!held) line(c, 'M20 40 C34 70 60 66 70 100', 13); if (!held) line(c, 'M20 40 C34 70 60 66 70 100', 6, '#c7d2dc');
  at(c, 0, 0, () => {
    cel(c, R(-9, -6, 19, 64, 9), '#dfe7ee', '#b4c1cd', -4, 0, 5);
    cel(c, P('M-46 -12 C-46 -44 46 -44 46 -12 Q0 2 -46 -12Z'), '#7fdccb', '#55b8a6', -5, -5, 5); ink(c, E(0, -11, 46, 9), '#eafaf6', 5);
    for (const x of [-28, -14, 0, 14, 28]) flat(c, E(x, -10, 3, 2), '#2b8aa3');
  }, 0);
}

/** Päckchen. Das Tagesgeschenk ist rosa, Post von Freunden ist blau. */
export function drawGift(c, t, blue) {
  const [side, sideS, lid, lidS] = blue ? ['#5cb6f2', '#3a8fca', '#8fd0ff', '#62aadf'] : ['#ff6f91', '#d9466c', '#ff8fab', '#e0608a'];
  const j = Math.max(0, Math.sin(t * 3.2)) * 7, w = Math.sin(t * 13) * 0.035 * (Math.sin(t * 3.2) > 0 ? 1 : 0);
  flat(c, E(0, 4, 44, 9), INK, 0.2); at(c, 0, -j, () => {
    cel(c, R(-36, -48, 72, 50, 7), side, sideS, -6, -4, 5); ink(c, R(-9, -48, 18, 50, 1), '#ffe066', 4); cel(c, R(-42, -66, 84, 21, 7), lid, lidS, -4, -4, 5); ink(c, R(-9, -66, 18, 21, 1), '#ffe066', 4);
    for (const s of [-1, 1]) { c.save(); c.scale(s, 1); cel(c, P('M2 -66 C6 -94 36 -98 36 -80 C36 -68 16 -64 2 -66Z'), '#ffe066', '#eeb01d', -3, -3, 4.5); c.restore(); } ink(c, E(0, -68, 8), '#ffd23f', 4); }, w);
}

export function drawCloud(c, x, y, s) { at(c, x, y, () => { const p = P('M-60 14 C-84 14 -84 -16 -58 -16 C-54 -42 -18 -46 -8 -28 C8 -48 44 -40 44 -16 C70 -20 78 14 52 14Z'); flat(c, p, '#ffffff', 0.92); c.save(); c.globalAlpha = 0.35; inside(c, p, () => flat(c, P('M-90 4 Q0 16 90 0 V30 H-90Z'), '#9cc9e6')); c.restore(); line(c, p, 3.4, 'rgba(90,130,170,.55)'); }, 0, s); }

export function drawButterfly(c, x, y, t, col) { at(c, x, y, () => { const k = 0.35 + 0.65 * Math.abs(Math.sin(t * 9)); for (const s of [-1, 1]) { c.save(); c.scale(s * k, 1); ink(c, P('M0 0 C8 -18 24 -18 22 -4 C22 4 8 6 0 0Z'), col, 3); ink(c, P('M0 1 C10 2 18 8 14 14 C8 18 2 10 0 1Z'), '#fff3b0', 3); c.restore(); } line(c, 'M0 -7 V9', 4.4); }, Math.sin(t * 2) * 0.3); }

/** Zeichen für die vier Bedürfnisse und den Wunsch nach Gesellschaft. */
const WISH = {
  food: c => { ink(c, P('M-20 -8 C-18 12 -8 18 0 18 C8 18 18 12 20 -8Z'), '#4fae54', 3.6); flat(c, P('M-14 -6 C-12 8 -6 12 0 12 C6 12 12 8 14 -6Z'), '#ff5d6c'); for (const [x, y] of [[-6, 0], [1, 4], [7, -1]]) flat(c, E(x, y, 1.6, 2.5), INK); },
  clean: c => { ink(c, P('M0 -20 C10 -6 15 2 15 8 C15 18 6 21 0 21 C-6 21 -15 18 -15 8 C-15 2 -10 -6 0 -20Z'), '#6fd3f0', 3.6); flat(c, E(-5, 6, 3, 5, 0.3), '#fff', 0.8); },
  energy: c => { ink(c, P('M6 -20 C-14 -20 -22 -2 -12 12 C-4 23 14 21 20 8 C6 12 -6 -2 6 -20Z'), '#ffd23f', 3.6); flat(c, starPath(5, 0.45), '#ffd23f'); },
  fun: c => { c.save(); c.scale(0.62, 0.62); drawBall(c, 30, 0.4); c.restore(); },
};
export function drawWish(c, x, y, kind, t, left) {
  const f = Math.sin(t * 2.6) * 3; at(c, x, y + f, () => {
    const s = left ? -1 : 1; for (const [a, b, r] of [[-40 * s, 44, 5.5], [-30 * s, 32, 8]]) ink(c, E(a, b, r), '#fff', 4);
    cel(c, P('M-34 16 C-48 10 -48 -12 -34 -18 C-32 -34 -10 -40 2 -32 C16 -40 34 -32 36 -18 C50 -10 48 12 34 17 C26 30 -24 32 -34 16Z'), '#fff', '#e3ecf4', -3, -4, 5); at(c, 0, -5, () => WISH[kind](c), 0, 0.98);
  });
}
