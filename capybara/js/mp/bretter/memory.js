// Das Brett für Capy-Memory: 16, 24 oder 36 Karten mit 18 Capybara-Motiven.
//
// Welche Karte wo liegt, weiß niemand, bis beide Geräte sie gemeinsam aufdecken (siehe regeln/memory.js). Zwischen Antippen
// und Umdrehen vergeht deshalb ein Augenblick. So lange wackelt die Karte gespannt.

import { Brett as Basis, ease } from './basis.js';
import { INK, TAU, P, E, R, ink, line, flat, inside, at, cel, starPath, clamp, lerp } from '../../pen.js';
import { sprite, shuffleWith } from '../../games/kit.js';
import { BODY_D, COLLAR } from '../../costumes/kit.js';
import { drawCapy } from '../../capy.js';
import { WEAR } from '../../wear.js';
import { play } from '../../sound.js';
import { buzz } from '../../haptic.js';
import { seeded } from '../rng.js';
import { SEATS, mark } from '../art.js';

/* ---------- Werkzeug für die Motive ---------- */

// Ein Motiv ist 100 breit und 116 hoch, der Nullpunkt liegt in der Mitte. Der Hintergrund reicht weiter, damit er auf jede Kartenform passt.
const MW = 100, MH = 116, ALL = R(-90, -120, 180, 190, 0);
const HEAD_D = 'M-62 -96 C-24 -105 24 -105 62 -96 C96 -87 106 -54 111 -12 C114 16 120 37 116 59 C110 91 62 98 0 98 C-62 98 -110 91 -116 59 C-120 37 -114 16 -111 -12 C-106 -54 -96 -87 -62 -96 Z';

/** Ein Capybara, k ist die Größe, (x, y) die Füße. Meist sind sie unten abgeschnitten, damit das Gesicht groß ist. */
const capy = (c, look, pose, k = 0.29, y = 73, x = 0, rot = 0) => at(c, x, y, () => drawCapy(c, look, { open: 0.35, ...pose }), rot, k);
/** Nur Kopf und Hut. Was darunter liegt, bleibt stehen. */
const headOnly = (c, look, pose) => { const p = new Path2D(); p.rect(-280, -700, 560, 490); p.addPath(P(HEAD_D), new DOMMatrix([1.098, 0, 0, 1.098, 0, -227])); inside(c, p, () => drawCapy(c, look, { open: 0.35, ...pose })); };
/** Oberkörper in eigener Kleidung mit Ärmeln und Pfoten. */
function coat(c, paw, base, shade, more, cuff) {
  const b = P(BODY_D); cel(c, b, base, shade, -12, -6, 0); inside(c, b, () => more(c)); line(c, b, 5.5);
  for (const s of [-1, 1]) at(c, s * 84, -128, () => {
    c.scale(s, 1); c.rotate(0.46); ink(c, E(0, 58, 17, 15), paw, 5.5); const a = P('M-22 -10 C-27 18 -27 36 -23 50 Q0 58 23 50 C27 36 26 18 21 -10');
    cel(c, a, base, shade, -5, -3, 0); if (cuff) inside(c, a, () => line(c, 'M-40 42 Q0 52 40 42', 13, cuff)); line(c, a, 5); line(c, 'M-23 50 Q0 58 23 50', 5);
  });
}
/** Eigener Hut. Der Nullpunkt liegt auf dem Scheitel, die Augen bei (±73, 71), das Maul bei (0, 142). */
const hat = (draw, noEars = false) => ({ slot: 'hat', noEars, draw });
const shine = (c, x, y, rx, ry, rot = -0.5, a = 0.6) => flat(c, E(x, y, rx, ry, rot), '#fff', a);
const spark = (c, x, y, r, col) => at(c, x, y, () => flat(c, starPath(r, 0.32, 4), col));
const paw = (c, x, y, s, col, rot = 0) => at(c, x, y, () => { flat(c, P('M0 -2 C8 -2 12 5 11 10 C9 16 4 14 0 14 C-4 14 -9 16 -11 10 C-12 5 -8 -2 0 -2Z'), col); for (const [a, b, q] of [[-12, -3, -0.4], [-5, -11, -0.1], [5, -11, 0.1], [12, -3, 0.4]]) flat(c, E(a, b, 3.6, 5, q), col); }, rot, s);
const daisy = (c, x, y, r, col, mid = '#ffd23f') => at(c, x, y, () => { for (let i = 0; i < 6; i++) { const a = i * TAU / 6; flat(c, E(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.42), col); } flat(c, E(0, 0, r * 0.36), mid); });

/* ---------- Eigene Hüte und Bärte ---------- */

const FIRE = hat(c => {
  const k = P('M-78 26 C-84 -46 -46 -82 0 -82 C46 -82 84 -46 78 26 Q0 -4 -78 26Z');
  cel(c, k, '#f0503f', '#c22f2d', -10, -4); line(c, 'M-40 -66 Q-56 -30 -54 6 M40 -66 Q56 -30 54 6', 5, '#c22f2d'); cel(c, R(-10, -96, 20, 62, 10), '#ffd23f', '#e8a317', -3, -4);
  cel(c, P('M-112 34 C-100 2 -52 -8 0 -8 C52 -8 100 2 112 34 C114 46 102 50 90 44 C42 24 -42 24 -90 44 C-102 50 -114 46 -112 34Z'), '#f0503f', '#c22f2d', -3, -6);
  cel(c, P('M0 -58 C10 -50 24 -50 34 -54 C40 -22 28 4 0 14 C-28 4 -40 -22 -34 -54 C-24 -50 -10 -50 0 -58Z'), '#ffd23f', '#e8a317', -4, -4); flat(c, P('M0 2 C-15 -2 -17 -16 -8 -26 C-7 -20 -3 -19 -2 -22 C-3 -32 2 -38 6 -42 C5 -32 16 -26 15 -13 C14 -4 8 1 0 2Z'), '#f0503f');
});
const KNIGHT = hat(c => {
  cel(c, P('M-6 -70 C-34 -108 2 -140 50 -124 C94 -110 116 -70 108 -26 C92 -58 56 -78 10 -72Z'), '#f0524f', '#c4303a', -6, -7); line(c, 'M20 -88 Q60 -96 86 -62 M34 -108 Q70 -104 92 -78', 4, '#c4303a');
  cel(c, P('M-112 128 C-122 40 -112 -76 0 -76 C112 -76 122 40 112 128 C102 134 92 130 88 120 C92 80 92 50 80 26 C40 10 -40 10 -80 26 C-92 50 -92 80 -88 120 C-92 130 -102 134 -112 128Z'), '#d5dde9', '#a3b0c6', -9, -5);
  cel(c, P('M-88 14 C-84 -38 -46 -54 0 -54 C46 -54 84 -38 88 14 C50 -6 -50 -6 -88 14Z'), '#eef2f8', '#bcc7d9', -5, -6); line(c, 'M-46 -28 V-14 M-23 -34 V-19 M0 -36 V-21 M23 -34 V-19 M46 -28 V-14', 7);
  for (const s of [-1, 1]) { ink(c, E(s * 92, 22, 9), '#ffd23f', 4.5); flat(c, E(s * 102, 78, 4), '#7d8ba3'); flat(c, E(s * 100, 104, 4), '#7d8ba3'); }
}, true);
const WIZARD = hat((c, t) => {
  for (const s of [-1, 1]) at(c, s * 72, 40, () => ink(c, P('M-24 6 C-20 -8 14 -12 26 4 C14 0 -10 0 -24 6Z'), '#fff', 4), s * 0.12, s, 1);
  cel(c, P('M-116 118 C-112 172 -96 214 -58 232 C-46 226 -34 250 0 290 C34 250 46 226 58 232 C96 214 112 172 116 118 C100 136 76 138 56 122 C38 106 18 108 0 122 C-18 108 -38 106 -56 122 C-76 138 -100 136 -116 118Z'), '#ffffff', '#d7dcec', -7, -7);
  line(c, 'M-64 168 Q-58 196 -44 206 M64 168 Q58 196 44 206 M-24 190 Q-20 226 -4 250 M24 190 Q22 214 12 236', 4, '#c3cae0'); ink(c, P('M-17 148 Q0 158 17 148 C18 172 -18 172 -17 148Z'), '#6b1f2e', 5); flat(c, E(0, 162, 9, 4), '#ff8391'); WEAR.zauber.draw(c, t);
});
const PIRATE = hat((c, t) => { line(c, 'M58 56 L-112 4 M96 60 L114 50', 8); ink(c, P('M42 50 C58 40 92 42 104 54 C106 84 92 102 74 102 C54 102 40 82 42 50Z'), '#2f2a36', 5.5); shine(c, 62, 62, 9, 5, -0.4, 0.28); WEAR.pirat.draw(c, t); });
const NINJA = hat(c => {
  const cloth = '#4557a0', dark = '#303d78', all = new Path2D(); for (const s of [-1, 1]) at(c, s * 76, 6, () => cel(c, E(0, 0, 25, 24), cloth, dark, -4, -4, 5.5));
  for (const [d, r] of [['M0 0 C22 -22 52 -24 74 -12 C62 -4 58 6 60 16 C38 18 16 12 0 0Z', -0.35], ['M0 0 C24 -6 48 2 62 24 C48 22 40 26 36 34 C18 28 6 16 0 0Z', 0.1]]) at(c, 100, 34, () => cel(c, P(d), '#f0504a', '#c4303a', -4, -4), r);
  all.addPath(P(HEAD_D), new DOMMatrix([1.03, 0, 0, 1.03, 0, 97])); const slit = P('M-90 48 C-56 34 56 34 90 48 C104 62 108 92 103 108 C74 124 36 116 0 124 C-36 116 -74 124 -103 108 C-108 92 -104 62 -90 48Z'), hood = new Path2D(); hood.addPath(all); hood.addPath(slit);
  c.save(); c.clip(hood, 'evenodd'); flat(c, all, dark); at(c, -11, -7, () => flat(c, all, cloth)); line(c, 'M-104 142 Q-40 158 0 146 M106 138 Q50 172 -18 170 M-40 192 Q20 184 70 160', 5, dark); c.restore();
  inside(c, all, () => { line(c, 'M-130 34 Q0 2 130 34', 35); line(c, 'M-130 34 Q0 2 130 34', 25, '#f0504a'); line(c, 'M-130 43 Q0 11 130 43', 6, '#c4303a'); }); line(c, all, 5.5); line(c, slit, 5.5); cel(c, E(104, 34, 14, 16), '#f0504a', '#c4303a', -3, -3);
}, true);
const FOAM = hat(c => { const p = new Path2D(); for (const [x, y, r] of [[-34, 2, 23], [-8, -18, 28], [28, -4, 24], [50, 10, 15], [-56, 12, 14], [2, 6, 26]]) p.addPath(E(x, y, r)); ink(c, p, null, 11); flat(c, p, '#dff1f8'); at(c, -5, -6, () => inside(c, p, () => flat(c, p, '#fff'))); line(c, 'M-24 -18 Q-16 -32 -2 -28 M20 -16 Q32 -18 36 -8', 4, '#bfdfec'); });
const SLEEPER = hat(c => {
  const k = P('M-74 22 C-82 -40 -40 -92 24 -92 C84 -92 128 -52 140 30 C142 44 126 48 120 36 C108 4 92 -14 74 -18 C80 -4 78 10 74 22 Q0 -8 -74 22Z');
  cel(c, k, '#7fdcd2', '#4fb3ad', -8, -5, 0); inside(c, k, () => line(c, 'M-60 -76 Q-34 -40 -36 20 M-10 -104 Q8 -50 4 20 M50 -110 Q62 -60 44 20 M96 -90 Q92 -50 74 -20 M150 -50 Q120 -30 100 0', 13, '#fffaf0')); line(c, k, 5); line(c, 'M74 -18 Q66 -38 48 -44', 5);
  cel(c, E(128, 52, 24), '#fffaf2', '#dcd3c6', -4, -4); cel(c, P('M-84 26 C-90 2 -76 -6 -66 -6 C-22 -20 22 -20 66 -6 C76 -6 90 2 84 26 C80 38 70 36 62 32 C22 20 -22 20 -62 32 C-70 36 -80 38 -84 26Z'), '#fffaf2', '#dcd3c6', -4, -5);
});
const SLEUTH = hat((c, t) => {
  WEAR.jaegermuetze.draw(c, t); line(c, 'M104 116 L142 176', 24); line(c, 'M104 116 L142 176', 13, '#a9683a'); const g = E(72, 74, 52); flat(c, g, '#dff6ff'); inside(c, g, () => {
    const b = E(72, 76, 35, 41); flat(c, b, '#2a1610'); inside(c, b, () => { flat(c, E(72, 108, 28, 22), '#7a4a26', 0.9); flat(c, E(60, 60, 13, 15), '#fff'); flat(c, E(86, 90, 6, 7), '#fff'); }); c.globalAlpha *= 0.6; line(c, 'M26 74 Q28 40 56 30', 8, '#fff'); });
  line(c, g, 17); line(c, g, 7.5, '#ffd23f');
});

/* ---------- Die 18 Motive ---------- */

/** Jedes hat eine eigene Farbe, ein eigenes Muster und ein Ding dazu, damit man es auch klein und ohne Farbe erkennt. */
const MOTIVE = [
  { name: 'Feuerwehr', bg: '#ffd27a', back(c) {
    for (const s of [-1, 1]) at(c, 0, 0, () => { c.scale(s, 1); ink(c, P('M24 70 C30 52 28 38 24 28 C36 32 40 40 42 46 C46 26 40 4 30 -10 C48 -4 54 12 57 22 C62 8 60 -8 54 -22 C72 -10 84 14 84 40 V70Z'), '#ff8436', 2.2, '#e0561f'); flat(c, P('M44 70 C46 56 46 46 44 42 C52 46 54 52 56 56 C60 44 60 32 58 22 C68 32 74 46 76 70Z'), '#ffd84f'); });
  }, draw(c) {
    at(c, 0, 75, () => { coat(c, '#a4693f', '#4a5686', '#353f66', () => { line(c, 'M-150 -70 Q0 -52 150 -70', 24, '#e9edf4'); line(c, 'M-150 -70 Q0 -52 150 -70', 12, '#ffe14d'); line(c, 'M0 -140 V0', 5); }, '#ffe14d'); headOnly(c, { fur: 'klassisch', outfit: {} }, { topper: FIRE }); }, 0, 0.29);
    ink(c, P('M-24 40 C-36 28 -44 8 -58 -4 L-66 12 C-54 20 -44 34 -34 48Z'), '#9fe6ff', 2.6); line(c, 'M-34 34 Q-44 20 -56 10', 2.4, '#fff'); at(c, -27, 46, () => { cel(c, R(-6, -11, 12, 25, 3), '#ffd23f', '#e8a317', -2, -2, 2.6); ink(c, R(-8, -13, 16, 7, 2.5), '#e8edf5', 2.6); }, -0.8);
  } },
  { name: 'Astronaut', bg: '#3f3b80', back(c) { for (const [x, y, r] of [[-42, 2, 3.2], [40, -46, 3.6], [44, 8, 2.6], [-14, -52, 2.4], [-46, 38, 2.6], [18, -90, 3], [-36, -84, 3], [62, -20, 3]]) spark(c, x, y, r * 1.5, '#fff3b0'); for (const [x, y] of [[-26, -8], [30, -28], [48, 30], [6, -54], [-8, -74], [-60, -20]]) flat(c, E(x, y, 1.1), '#fff'); }, draw(c) {
    at(c, -33, -40, () => { cel(c, E(0, 0, 11.5), '#ff9f6b', '#dd7340', -3, -3, 2.6); line(c, 'M-18 6 C-22 1 -10 5 4 1 C16 -3 22 -9 17 -10', 5.4); line(c, 'M-18 6 C-22 1 -10 5 4 1 C16 -3 22 -9 17 -10', 2.6, '#ffe08a'); }); capy(c, { fur: 'vanille', outfit: { hat: 'astrohelm', body: 'raumanzug', back: 'sauerstoff' } }, { mouth: 'smile', open: 0.5 }, 0.285, 76);
  } },
  { name: 'Pirat', bg: '#9be7dc', back(c) { flat(c, E(-34, -34, 13), '#fff3b0'); flat(c, P('M-90 14 Q-80 4 -70 14 T-50 14 T-30 14 T-10 14 T10 14 T30 14 T50 14 T70 14 T90 14 V80 H-90Z'), '#4fbdd3'); line(c, 'M-90 26 Q-80 18 -70 26 T-50 26 T-30 26 T-10 26 T10 26 T30 26 T50 26 T70 26 T90 26', 2.6, '#a8eef2'); }, draw(c) {
    capy(c, { fur: 'zimt', outfit: { body: 'ringel' } }, { topper: PIRATE }, 0.29, 74); at(c, 30, 44, () => { cel(c, P('M-17 -5 C-18 -21 18 -21 17 -5Z'), '#a9683a', '#834c26', -2, -3, 2.8); for (const [x, y] of [[-10, -6], [-3, -9], [5, -8], [11, -5], [1, -5]]) ink(c, E(x, y, 4.6), '#ffd23f', 2); cel(c, R(-17, -4, 34, 20, 3), '#b9733f', '#8a5229', -2, -3, 2.8); line(c, 'M-10 -4 V16 M10 -4 V16', 3, '#ffd23f'); ink(c, R(-4, -4, 8, 9, 2), '#ffd23f', 2.2); });
  } },
  { name: 'Koch', bg: '#fff0ea', back(c) { for (let i = -7; i < 7; i++) { flat(c, R(i * 14, -124, 7, 210, 0), '#ff7b7b', 0.42); flat(c, R(-100, i * 14, 200, 7, 0), '#ff7b7b', 0.42); } }, draw(c) {
    at(c, 0, 76, () => { coat(c, '#b0703a', '#fffdf8', '#dcd4c8', () => { for (const [x, y] of [[-22, -84], [22, -84], [-22, -56], [22, -56]]) ink(c, E(x, y, 6.5), '#ffd23f', 3.5); }, '#ff7b7b'); headOnly(c, { fur: 'karamell', outfit: { hat: 'koch', face: 'bart' } }, { open: 0 }); WEAR.tuch.draw(c); inside(c, R(-280, -700, 560, 560, 0), () => 0); }, 0, 0.29);
    at(c, -27, 42, () => { line(c, 'M12 8 L30 22', 9); line(c, 'M12 8 L30 22', 4.4, '#a9683a'); cel(c, E(0, 0, 19, 14), '#5a5566', '#3d3947', -2, -2, 2.8); ink(c, P('M-12 -1 C-13 -9 -4 -9 0 -8 C6 -12 13 -6 11 0 C13 7 4 8 0 6 C-6 10 -13 6 -12 -1Z'), '#fff', 1.8); ink(c, E(0, -1.4, 4.6, 4), '#ffb92e', 1.6); });
  } },
  { name: 'Badewanne', bg: '#d3f3f8', back(c) { line(c, 'M-90 -92 H90 M-90 -64 H90 M-90 -36 H90 M-90 -8 H90 M-60 -120 V70 M-32 -120 V70 M-4 -120 V70 M24 -120 V70 M52 -120 V70', 2.2, '#b2e2ec'); for (const [x, y, r] of [[-38, -40, 6], [-44, -18, 3.6], [38, -34, 4.6], [44, -52, 3], [-30, -54, 2.8]]) { flat(c, E(x, y, r), '#fff', 0.75); line(c, E(x, y, r), 1.8, '#7fc9dd'); } }, draw(c) {
    capy(c, { fur: 'klassisch', outfit: {} }, { eyes: 'happy', open: 0.5, topper: FOAM }, 0.3, 74, -3);
    cel(c, P('M-66 34 H66 L60 80 H-60Z'), '#ff9fb8', '#e2708f', -3, -3, 3); for (const [x, y] of [[-16, 50], [4, 47], [24, 51]]) flat(c, E(x, y, 3.4), '#ffc9d8'); cel(c, R(-70, 28, 140, 11, 5.5), '#fffaf4', '#dcd3c6', -1, -3, 3);
    const f = new Path2D(); for (const [x, y, r] of [[-47, 24, 9], [-36, 21, 9.5], [-25, 27, 7.5], [-15, 30, 5], [10, 31, 4.6], [18, 28, 6]]) f.addPath(E(x, y, r)); ink(c, f, null, 5); flat(c, f, '#fff'); for (const [x, y, r] of [[-39, 42, 5.4], [-31, 47, 3.6]]) ink(c, E(x, y, r), '#fff', 2.4); at(c, 32, 29, () => WEAR.ente.draw(c, 0), 0, 0.36);
  } },
  { name: 'Ritter', bg: '#b7c2d6', back(c) { for (let y = -8; y < 6; y++) for (let x = -4; x < 5; x++) line(c, R(x * 26 + (y & 1) * 13 - 13, y * 14, 26, 14, 3), 2.4, '#d3dbe8'); }, draw(c) {
    at(c, 4, 77, () => { coat(c, '#b0742a', '#d5dde9', '#a3b0c6', () => { line(c, 'M0 -120 V-20', 5, '#8b99b0'); line(c, 'M-120 -52 Q0 -34 120 -52', 5, '#8b99b0'); }, '#a3b0c6'); headOnly(c, { fur: 'honig', outfit: {} }, { topper: KNIGHT }); }, 0, 0.282);
    at(c, -28, 38, () => { const p = P('M-18 -20 Q0 -14 18 -20 V2 C18 15 7 22 0 26 C-7 22 -18 15 -18 2Z'); ink(c, p, '#4a90e2', 0); inside(c, p, () => { flat(c, R(0, -30, 30, 32, 0), '#ffd23f'); flat(c, R(-30, 2, 30, 40, 0), '#ffd23f'); }); line(c, p, 6); line(c, p, 2.6, '#eef2f8'); paw(c, 0, 0, 0.72, INK); }, -0.1);
  } },
  { name: 'Zauberer', bg: '#dcc3fb', back(c) { for (const [x, y, r, k] of [[-38, -44, 7, '#fff'], [40, -38, 5, '#fff'], [-44, -12, 4.4, '#fff27a'], [44, -8, 4, '#fff27a'], [-30, -76, 5, '#fff27a'], [34, -78, 6, '#fff'], [-50, 30, 5, '#fff']]) spark(c, x, y, r, k); }, draw(c) {
    capy(c, { fur: 'klassisch', outfit: { body: 'sternrobe' } }, { topper: WIZARD }, 0.28, 74, -3); at(c, 35, 36, () => { line(c, 'M0 28 L2 -8', 7.6); line(c, 'M0 28 L2 -8', 3.4, '#8a5229'); at(c, 3, -15, () => { ink(c, starPath(13), '#ffd23f', 2.8); shine(c, -3, -3, 2.6, 1.8); }, 0.1); }, 0.12);
  } },
  { name: 'Taucher', bg: '#4aa9e6', back(c) { for (const s of [-28, 4, 34]) flat(c, P(`M${s} -124 H${s + 14} L${s + 34} 74 H${s + 2}Z`), '#7cc6f2', 0.45); flat(c, P('M-90 50 Q-60 40 -30 50 T30 50 T90 48 V80 H-90Z'), '#f1dca2'); for (const [x, k, h] of [[-44, 1, 0], [-34, -1, 14], [46, -1, 6]]) { const d = `M${x} 60 C${x - 9 * k} 44 ${x + 9 * k} 34 ${x} ${20 + h} C${x - 7 * k} ${8 + h} ${x + 5 * k} ${2 + h} ${x} ${-8 + h}`; line(c, d, 7, '#23855c'); line(c, d, 3, '#54c07c'); } }, draw(c) {
    capy(c, { fur: 'aprikose', outfit: { face: 'taucher', body: 'taucheranzug' } }, { mouth: 'o' }, 0.295, 72); at(c, -29, 40, () => { ink(c, P('M12 0 L24 -9 Q21 0 24 9Z'), '#ff8a3c', 2.6); cel(c, P('M-17 0 C-10 -13 8 -12 15 0 C8 12 -10 13 -17 0Z'), '#ff9d4d', '#e8702a', -2, -3, 2.8); line(c, 'M-3 -9 Q1 0 -3 9 M6 -7 Q9 0 6 7', 3.2, '#fff'); flat(c, E(-9, -2.4, 2.2, 2.6), INK); });
    for (const [x, y, r] of [[-38, -22, 5], [-32, -36, 3.4], [-41, -48, 4.4]]) { flat(c, E(x, y, r), '#e6fbff', 0.6); line(c, E(x, y, r), 1.8, '#fff'); }
  } },
  { name: 'Ninja', bg: '#fff3d9', back(c) { flat(c, E(0, -16, 47), '#f2625a'); line(c, 'M-90 46 Q-60 38 -40 46 T20 46 T90 44', 3, '#e8d3a4'); }, draw(c) {
    capy(c, { fur: 'klassisch', outfit: { body: 'ninjaanzug' } }, { topper: NINJA, brow: -0.6 }, 0.295, 74); at(c, -31, 40, () => { cel(c, starPath(17, 0.42, 4, -0.4), '#dfe6f0', '#9fadc2', -2, -2, 2.8); ink(c, E(0, 0, 3.6), '#fff3d9', 2.2); });
  } },
  { name: 'Cowboy', bg: '#ffc27c', back(c) { flat(c, E(30, -30, 19), '#ffe9a0'); flat(c, P('M-90 20 V-4 L-58 -6 L-52 6 H-36 L-30 20 H22 L26 2 L62 -2 L68 14 H90 V80 H-90Z'), '#ee8f58'); flat(c, P('M-90 34 Q-40 22 0 34 T90 32 V80 H-90Z'), '#ffdca0'); }, draw(c) {
    capy(c, { fur: 'honig', outfit: { hat: 'cowboy', neck: 'tuch', body: 'fransenweste' } }, { squint: 0.3 }, 0.29, 74, 5); at(c, -31, 24, () => { const p = P('M-7 34 V-18 C-7 -30 7 -30 7 -18 V6 C12 6 13 3 13 -2 V-6 C13 -13 22 -13 22 -6 V2 C22 12 15 17 7 17 V34Z M-7 12 C-15 12 -20 8 -20 0 V-6 C-20 -13 -12 -13 -12 -6 V-3 C-12 0 -11 2 -7 2Z'); cel(c, p, '#6fcf72', '#3f9e55', -2, -2, 2.8); line(c, 'M0 -18 V30', 1.8, '#3f9e55'); at(c, 0, -28, () => daisy(c, 0, 0, 5.4, '#ff7fa8')); });
  } },
  { name: 'Biene', bg: '#ffc4dc', back(c) { for (const [x, y, r] of [[-40, -44, 11], [38, -50, 9], [47, -6, 8], [-46, 4, 8], [-30, -92, 10], [28, -92, 9]]) daisy(c, x, y, r, '#fff'); }, draw(c) {
    capy(c, { fur: 'biene', outfit: { back: 'bienenfluegel' } }, { eyes: 'happy', open: 0.45 }, 0.3, 74, -2); at(c, 30, 42, () => { cel(c, P('M-14 -10 C-22 0 -18 18 -9 19 H9 C18 18 22 0 14 -10Z'), '#c9793a', '#a05a26', -2, -3, 2.8); ink(c, P('M-15 -14 Q0 -20 15 -14 Q17 -8 13 -7 C13 2 7 2 7 -4 C4 -7 2 4 -2 4 C-6 4 -5 -5 -8 -5 C-11 -5 -10 -2 -12 -4 Q-17 -9 -15 -14Z'), '#ffcf3a', 2.6); ink(c, P('M0 7 l6 3.4 v6 l-6 -1 l-6 1 v-6Z'), '#ffe9b0', 1.8); });
  } },
  { name: 'Drache', bg: '#a4e8c2', back(c) { flat(c, P('M-90 70 L-58 8 L-40 34 L-22 6 L10 70Z M20 70 L52 2 L90 70Z'), '#74cf9f'); flat(c, P('M-64 20 L-58 8 L-51 18 L-57 16Z M46 15 L52 2 L59 15 L52 11Z'), '#fff'); }, draw(c) {
    capy(c, { fur: 'pfirsich', outfit: { hat: 'drachenkopf', body: 'drachenbauch', back: 'drachenfluegel' } }, { mouth: 'o' }, 0.27, 73, 3); at(c, -4, 30, () => { cel(c, P('M2 -2 C-8 -8 -16 -6 -20 -12 C-22 -4 -30 -6 -36 -10 C-34 0 -42 4 -48 4 C-42 10 -42 16 -46 22 C-36 20 -32 24 -28 28 C-24 20 -16 20 -12 14 C-6 12 0 6 2 -2Z'), '#ff9a3c', '#f0602a', -2, -2, 2.8); flat(c, P('M-4 1 C-12 0 -16 0 -20 -2 C-24 4 -30 4 -34 4 C-31 8 -32 12 -34 15 C-28 13 -26 16 -24 18 C-20 12 -8 10 -4 1Z'), '#ffe36a'); });
  } },
  { name: 'Detektiv', bg: '#5f938c', back(c) { c.fillStyle = '#cfeae3'; c.font = '400 38px "Lilita One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; at(c, -36, -34, () => c.fillText('?', 0, 0), -0.2); at(c, 40, -44, () => c.fillText('?', 0, 0), 0.2, 0.62); for (const [x, y, r] of [[-42, 4, 0.4], [-34, 18, 0.2], [-60, 30, 0.6], [44, -16, -0.3]]) paw(c, x, y, 0.46, '#8dbab2', r); }, draw(c) {
    capy(c, { fur: 'nebel', outfit: { body: 'karomantel' } }, { topper: SLEUTH, mouth: 'flat', open: 0 }, 0.295, 73, -2);
  } },
  { name: 'Rennfahrer', bg: '#ffffff', back(c) { for (let y = -8; y < 6; y++) for (let x = -5; x < 5; x++) if ((x + y) & 1) flat(c, R(x * 18, y * 18 + 4, 18.4, 18.4, 0), '#4b4654'); }, draw(c) {
    capy(c, { fur: 'klassisch', outfit: { hat: 'rennhelm', body: 'rennanzug' } }, { open: 0.5 }, 0.295, 76); at(c, 0, 54, () => { const p = E(0, 0, 23, 20); line(c, 'M-22 -2 H22 M0 0 V20', 9.5); line(c, p, 10.5); line(c, 'M-22 -2 H22 M0 0 V20', 4.6, '#8d96aa'); line(c, p, 5, '#f0504a'); ink(c, E(0, 0, 6.5), '#ffd23f', 2.6); });
  } },
  { name: 'Gärtner', bg: '#c6ec9a', back(c) { for (let x = -84; x < 90; x += 17) ink(c, P(`M${x} 70 V-2 L${x + 6.5} -10 L${x + 13} -2 V70Z`), '#fff', 2, '#8fc46a'); flat(c, P('M-90 48 Q-60 40 -40 48 T10 46 T90 46 V80 H-90Z'), '#7ccf5f'); }, draw(c) {
    capy(c, { fur: 'pfirsich', outfit: { hat: 'stroh', body: 'latz' } }, { open: 0.4 }, 0.29, 74); at(c, -34, 20, () => { line(c, 'M0 0 Q3 20 -2 40', 7); line(c, 'M0 0 Q3 20 -2 40', 3.2, '#5cb85c'); for (let i = 0; i < 9; i++) at(c, Math.cos(i * TAU / 9) * 10, Math.sin(i * TAU / 9) * 10, () => ink(c, E(0, 0, 6, 4), '#ffd23f', 2), i * TAU / 9); ink(c, E(0, 0, 7.6), '#8a5229', 2.4); });
    at(c, 30, 44, () => { line(c, 'M12 -4 C22 -10 24 6 12 10', 6.6); line(c, 'M12 -4 C22 -10 24 6 12 10', 2.8, '#5cc8f2'); cel(c, P('M-10 6 L-24 -8 L-20 -12 L-8 -4Z'), '#5cc8f2', '#2b8fc0', -1, -1, 2.6); cel(c, P('M-10 -7 H12 L14 14 H-12Z'), '#5cc8f2', '#2b8fc0', -2, -2, 2.8); ink(c, E(-23, -11, 5, 3.4, -0.8), '#c9ecfb', 2.2); });
  } },
  { name: 'Schlafmütze', bg: '#7a74cc', back(c) { cel(c, P('M37 -55 C52 -50 54 -30 41 -24 C34 -21 27 -24 24 -29 C36 -28 43 -42 37 -55Z'), '#ffe58a', '#eec24a', -2, -2, 2.6); for (const [x, y, r] of [[-12, -53, 3.4], [47, -10, 4], [20, -86, 4], [-30, -80, 4], [12, -50, 3]]) spark(c, x, y, r * 1.2, '#cfcaf6'); }, draw(c) {
    at(c, 0, 18, () => cel(c, P('M-46 -24 C-54 -30 -46 -36 -38 -32 Q0 -26 38 -32 C46 -36 54 -30 46 -24 Q42 6 48 40 H-48 Q-42 6 -46 -24Z'), '#fffaf4', '#d9d3ea', -3, -3, 3), -0.04); capy(c, { fur: 'klassisch', outfit: {} }, { topper: SLEEPER, eyes: 'closed', mouth: 'o' }, 0.275, 72, -2);
    cel(c, P('M-70 44 Q-36 34 0 42 T70 40 V84 H-70Z'), '#ff9db5', '#e2708f', -2, -3, 3); for (const [x, y] of [[-40, 56], [-22, 52], [-4, 57], [16, 53], [36, 56]]) spark(c, x, y, 4.4, '#fff'); for (const [x, y, s] of [[-30, -13, 0.62], [-38, -27, 0.85], [-28, -45, 1.1]]) at(c, x, y, () => { line(c, 'M-6 -7 H6 L-6 7 H6', 8, INK); line(c, 'M-6 -7 H6 L-6 7 H6', 3.8, '#fff'); }, -0.12, s);
  } },
  { name: 'Regentag', bg: '#a3bccf', back(c) { for (let i = 0; i < 26; i++) { const x = (i * 37) % 150 - 75, y = (i * 53) % 170 - 100; line(c, `M${x} ${y} l-3 10`, 2.6, '#dff0fa'); } }, draw(c) {
    line(c, 'M34 -30 V42 C34 52 46 52 46 43', 7); line(c, 'M34 -30 V42 C34 52 46 52 46 43', 3, '#a9683a'); capy(c, { fur: 'klassisch', outfit: { body: 'regen' } }, { open: 0.4 }, 0.278, 80, -5);
    const u = P('M-50 -16 C-50 -46 -26 -56 0 -56 C26 -56 50 -46 50 -16 Q42 -24 33 -16 Q25 -24 16.5 -16 Q8 -24 0 -16 Q-8 -24 -16.5 -16 Q-25 -24 -33 -16 Q-42 -24 -50 -16Z'); cel(c, u, '#f0504a', '#c4303a', -3, -3, 0); inside(c, u, () => { flat(c, P('M0 -58 C-14 -50 -17 -30 -16.5 -10 H-33 C-34 -34 -20 -50 0 -58Z M0 -58 C14 -50 17 -30 16.5 -10 H0Z M0 -58 C30 -50 46 -34 50 -10 H33 C32 -30 20 -48 0 -58Z'), '#fff6ea'); }); line(c, u, 3); line(c, 'M0 -56 V-60', 4);
    for (const [x, y] of [[-42, 34], [44, 18], [-38, 6]]) ink(c, P(`M${x} ${y - 7} C${x + 5} ${y} ${x + 4} ${y + 5} ${x} ${y + 5} C${x - 4} ${y + 5} ${x - 5} ${y} ${x} ${y - 7}Z`), '#8fe3ff', 2.2);
  } },
  { name: 'König', bg: '#94457f', back(c) { for (let y = -9; y < 6; y++) for (let x = -4; x < 5; x++) at(c, x * 24 + (y & 1) * 12, y * 15, () => flat(c, P('M0 -5 L4 0 L0 5 L-4 0Z'), '#c98ab4')); }, draw(c) {
    at(c, -3, 75, () => { coat(c, '#b98f55', '#e2475a', '#b32a41', () => { line(c, 'M0 -120 V0', 5); line(c, 'M-13 -110 V0 M13 -110 V0', 7, '#ffd23f'); }, '#ffd23f'); cel(c, P('M-122 -140 C-100 -78 -52 -58 0 -58 C52 -58 100 -78 122 -140 L74 -172 C56 -136 34 -126 0 -126 C-34 -126 -56 -136 -74 -172Z'), '#fffaf2', '#dcd3c6', -4, -6); for (const [x, y] of [[-92, -114], [-60, -86], [-22, -76], [22, -76], [60, -86], [92, -114], [-40, -100], [40, -100], [0, -96]]) flat(c, E(x, y, 4, 8), INK); headOnly(c, { fur: 'vanille', outfit: { hat: 'krone' } }, { eyes: 'open', open: 0.3 }); }, 0, 0.29);
    at(c, 36, 24, () => { line(c, 'M0 34 V-8', 8); line(c, 'M0 34 V-8', 3.8, '#ffd23f'); cel(c, E(0, -16, 9.5), '#5cc8f2', '#2b8fc0', -2, -2, 2.8); line(c, 'M0 -26 V-34 M-4 -31 H4', 6.4); line(c, 'M0 -26 V-34 M-4 -31 H4', 2.8, '#ffd23f'); line(c, 'M-6 -4 H6', 7); line(c, 'M-6 -4 H6', 3, '#ffd23f'); }, 0.1);
  } },
];
export const MOTIV_NAMEN = MOTIVE.map(m => m.name);

/** Strichstärke des Kartenrands bei r Breite. */
const thick = r => clamp(r * 0.046, 2.2, 5);
/** Vorderseite einer Karte in Bildpunkten, mittig um den Nullpunkt. */
function front(c, nr, w, h) {
  const m = MOTIVE[((nr % 18) + 18) % 18], s = Math.min(w / MW, h / MH), r = Math.min(w, h), edge = Math.max(1.6, r * 0.042), card = R(-w / 2, -h / 2, w, h, r * 0.15), pic = R(-w / 2 + edge, -h / 2 + edge, w - edge * 2, h - edge * 2, r * 0.11);
  flat(c, card, '#fffaf0'); c.save(); c.clip(pic); c.translate(0, h / 2 - edge * 0.4 - MH / 2 * s); c.scale(s, s); flat(c, ALL, m.bg); m.back(c); m.draw(c); c.restore(); line(c, card, thick(r));
}
/** Ein Motiv als ganze Karte, `s` breit und 1,16-mal so hoch, für Anleitung und Bilder. Der Nullpunkt ist die Mitte. */
export function motiv(c, nr, s) { c.save(); front(c, nr, s, s * 1.16); c.restore(); }
/** Rückseite: rosa mit kleinen Yuzu-Scheiben und einem Pfotenabdruck in der Mitte. */
function rear(c, w, h) {
  const r = Math.min(w, h), z = r / 100, lw = thick(r), card = R(-w / 2, -h / 2, w, h, r * 0.15), rim = R(-w / 2 + r * 0.075, -h / 2 + r * 0.075, w - r * 0.15, h - r * 0.15, r * 0.09); cel(c, card, '#ff9fb1', '#e57791', -r * 0.035, -r * 0.045, 0);
  c.save(); c.clip(rim); c.fillStyle = '#ffb3c1'; c.fill(rim); const step = 25 * z; let k = 0; for (let y = 0; y < h / 2 + step; y += step * 0.86, k++) for (const sy of y ? [-1, 1] : [1]) for (let x = -Math.ceil(w / step) * step; x < w; x += step) at(c, x + (k & 1) * step / 2, y * sy, () => { flat(c, E(0, 0, 7.6), '#ffd0d8'); line(c, 'M-5 0 H5 M-2.5 -4.3 L2.5 4.3 M2.5 -4.3 L-2.5 4.3', 1.7, '#ffb3c1'); }, 0, z); c.restore();
  line(c, rim, Math.max(1.4, 2.6 * z), '#fff1e2'); ink(c, E(0, 0, 27 * z), '#fff1da', Math.max(2, 4 * z)); paw(c, 0, 1 * z, 1.28 * z, '#c9805a'); line(c, card, lw);
}

/* ---------- Das Brett ---------- */

const ROWS = { 16: [4, 8, 2], 24: [4, 6, 8, 3], 36: [6, 4, 9, 12, 3] }, FLIP = 0.42, PAUSE = 1.15;
const out = t => 1 - (1 - t) ** 3;

export class Brett extends Basis {
  get times() { return { gemischt: e => e.seat ? 0.75 + this.v.size * 0.024 : 0.5, tipp: 0.1, auf: FLIP, paar: 1.15, zu: PAUSE + FLIP, weg: 0.3 }; }
  /** Der gezeigte Stand. Ein eigener Abzug, damit die Bewegungen ihn ändern dürfen. */
  get v() { return this.view ??= this.copy(this.st); }
  copy(st) { return { size: st.size, phase: st.phase, who: st.who, ask: st.ask, over: st.over, winner: st.winner, up: [...st.up], cards: [...st.cards], taken: [...st.taken], score: [...st.score] }; }
  after(st) { const old = this.view; this.view = this.copy(st); if (old && old.size !== st.size && this.w) this.layout(); if (!st.over) this.done = undefined; else this.done ??= this.t; this.news(); }

  /** Die Zuordnung Paar → Motiv ist in jeder Partie anders, aber auf beiden Geräten gleich. */
  get order() { const { match } = this, key = match.id ?? match.g ?? match.table.sheets.map(s => s?.c || '').join(''); if (this.orderKey !== key) { this.orderKey = key; this.orderList = shuffleWith([...Array(18).keys()], seeded(`memory${key}`)); this.fronts = []; } return this.orderList; }

  layout() {
    const { w, h, d } = this, n = this.v.size, m = Math.min(w, h), pad = clamp(m * 0.034, 9, 20), gap = clamp(m * 0.015, 4, 11); let best;
    for (const rows of ROWS[n]) { const cols = n / rows, cw = (w - 2 * pad - gap * (cols - 1)) / cols, ch = (h - 2 * pad - gap * (rows - 1)) / rows, z = Math.min(cw / MW, ch / MH); if (!best || z > best.z) best = { z, cols, rows, cw: Math.min(cw, ch), ch: Math.min(ch, Math.min(cw, ch) * 1.26) }; }
    const { cols, rows, cw, ch } = best, gx = cols > 1 ? Math.min((w - 2 * pad - cols * cw) / (cols - 1), gap * 3) : 0, gy = rows > 1 ? Math.min((h - 2 * pad - rows * ch) / (rows - 1), gap * 3) : 0, x0 = (w - cols * cw - gx * (cols - 1)) / 2 + cw / 2, y0 = (h - rows * ch - gy * (rows - 1)) / 2 + ch / 2;
    Object.assign(this, { cols, rows, cw, ch, spots: Array.from({ length: n }, (_, i) => [Math.round((x0 + i % cols * (cw + gx)) * d) / d, Math.round((y0 + Math.floor(i / cols) * (ch + gy)) * d) / d]) });
    const r = Math.min(cw, ch), sh = Math.max(2.5, r * 0.05), box = [cw + 8, ch + 8 + sh * 2], shade = c => flat(c, R(-cw / 2 + 1, -ch / 2 + sh, cw - 2, ch, r * 0.15), INK, 0.24);
    this.card = draw => sprite(...box, d, c => { shade(c); draw(c); }); this.fronts = []; this.back = this.card(c => rear(c, cw, ch)); this.blank = this.card(c => { ink(c, R(-cw / 2, -ch / 2, cw, ch, r * 0.15), '#fffaf0', thick(r)); });
    // Rahmen und Zeichen für gefundene Paare, einer je Platz
    this.frames = SEATS.slice(0, 2).map((S, seat) => sprite(cw + 24, ch + 24, d, c => {
      const e = Math.max(3, r * 0.075), lw = thick(r), a = R(-cw / 2, -ch / 2, cw, ch, r * 0.15), b = R(-cw / 2 + e, -ch / 2 + e, cw - 2 * e, ch - 2 * e, r * 0.1), ring = new Path2D(); ring.addPath(a); ring.addPath(b); c.fillStyle = S.col; c.fill(ring, 'evenodd'); line(c, b, Math.max(1.2, lw * 0.5)); line(c, a, lw);
      const q = Math.max(6.5, r * 0.15), x = cw / 2 - q * 0.92, y = ch / 2 - q * 0.92; ink(c, E(x, y, q), S.pale, lw * 0.85); at(c, x, y + q * 0.06, () => mark(c, seat, q / 16));
    }));
    this.halo = sprite(cw + 40, ch + 40, Math.min(d, 1.5), c => { for (let i = 4; i > 0; i--) flat(c, R(-cw / 2 - i * 4, -ch / 2 - i * 4, cw + i * 8, ch + i * 8, r * 0.15 + i * 4), '#fff2a0', 0.24); });
    this.ground = sprite(w, h, d, c => this.meadow(c), 0, 0);
  }
  /** Die Wiese, auf der die Karten liegen. */
  meadow(c) {
    const { w, h } = this, p = R(2.5, 2.5, w - 5, h - 5, 22); flat(c, p, '#9ada77'); c.save(); c.clip(p); for (let i = 0; i < 16; i++) flat(c, E((i * 0.371 % 1) * w, (i * 0.587 % 1) * h, w * 0.12 + 16, h * 0.05 + 10), '#abe58a');
    // Freie Ränder bekommen Gras und Blüten
    const l = this.spots[0][0] - this.cw / 2, t = this.spots[0][1] - this.ch / 2, tuft = (x, y) => at(c, x, y, () => line(c, 'M-6 0 Q-7 -8 -10 -10 M0 0 V-12 M6 0 Q7 -8 10 -10', 3, '#66b34e'));
    if (l > 42) for (const s of [0, 1]) for (let i = 0; i < 5; i++) { const x = l * (0.28 + (i * 0.37 % 0.5)), y = h * (0.12 + i * 0.19), q = s ? w - x : x; if (i % 2 === s) { tuft(q, y); } else { daisy(c, q, y, 11, ['#fff', '#ffc4dc', '#fff'][i % 3]); } }
    if (t > 42) for (const s of [0, 1]) for (let i = 0; i < 5; i++) { const y = t * (0.32 + (i * 0.37 % 0.44)), x = w * (0.12 + i * 0.19), q = s ? h - y : y; if (i % 2 === s) tuft(x, q); else daisy(c, x, q, 11, ['#fff', '#ffc4dc', '#fff'][i % 3]); }
    c.restore(); line(c, p, 5);
  }
  /** Vorderseite zu einer Kartennummer. Wird erst gemalt, wenn sie gebraucht wird oder gerade Zeit dafür ist. */
  picture(card) { const nr = this.order[card >> 1]; return this.fronts[nr] ??= this.card(c => front(c, nr, this.cw, this.ch)); }

  /* ---------- Bewegungen ---------- */

  begin(e) {
    const me = e.seat === this.seat; this.again = false;
    if (e.k === 'gemischt') play('whoosh'); if (e.k === 'tipp') { this.v.ask = e.i; this.asked = this.t; play('tap'); this.news(); }
    if (e.k === 'auf') { this.v.cards[e.i] = e.card; play('karte'); }
    if (e.k === 'paar') {
      play('paar'); buzz(me ? 'combo' : 'tap'); const { cw, ch, w, h } = this, [a, b] = [this.spots[e.a], this.spots[e.b]], size = clamp(Math.min(w, h) * 0.13, 36, 76); for (const [x, y] of [a, b]) this.fx.stars(x, y, 7, Math.min(cw, ch) * 1.5);
      // Das Wort steht über den beiden Karten, oder darunter, wenn oben kein Platz ist
      const up = Math.min(a[1], b[1]) - ch * 0.62, y = up > size * 0.7 ? up : Math.max(a[1], b[1]) + ch * 0.62; this.fx.word('Paar!', clamp((a[0] + b[0]) / 2, size * 1.4, w - size * 1.4), clamp(y, size * 0.7, h - size * 0.7), { size, life: 1.05, rot: -0.08 });
    }
  }
  apply(e) {
    const { v } = this;
    if (e.k === 'gemischt' && e.seat) v.phase = 'spiel'; if (e.k === 'auf') { v.up.push(e.i); v.ask = -1; }
    if (e.k === 'zu') { v.up = []; v.who = 1 - e.seat; } if (e.k === 'paar') { v.taken[e.a] = v.taken[e.b] = e.seat; v.up = []; v.score[e.seat]++; this.again = true; } this.news();
  }
  jump(st) { this.again = false; super.jump(st); }
  get rest() { return 1900; }

  /* ---------- Tippen ---------- */

  hit(x, y) { if (!this.spots) return -1; const a = this.cw / 2 + 2, b = this.ch / 2 + 2; return this.spots.findIndex(([p, q]) => Math.abs(p - x) < a && Math.abs(q - y) < b); }
  press(x, y) { const i = this.hit(x, y); this.over = -1; this.down = i >= 0 && this.options.includes(i) ? i : -1; if (this.down >= 0) buzz('tap'); else if (i >= 0 && this.mine) { this.nope = { i, t: this.t }; } }
  drag(x, y) { if (this.down >= 0 && this.hit(x, y) !== this.down) this.down = -1; }
  drop(x, y, lost) { const i = this.down; this.down = -1; if (!lost && i >= 0 && this.hit(x, y) === i && this.options.includes(i)) this.move(i); }
  hover(x, y) { const i = this.hit(x, y); this.over = i >= 0 && this.options.includes(i) ? i : -1; this.k.style.cursor = this.over >= 0 ? 'pointer' : ''; }

  /* ---------- Malen ---------- */

  draw(c) {
    if (!this.spots) return; const { v, act } = this; this.ground.draw(c, 0, 0);
    if (v.phase === 'mischen') return act?.k === 'gemischt' && act.seat ? this.deal(c, act) : this.shuffle(c);
    // Wer ist dran? Der Rand der Wiese leuchtet in seiner Farbe.
    if (!v.over) line(c, R(6.5, 6.5, this.w - 13, this.h - 13, 18), 4, SEATS[v.who].col);
    // In ruhigen Bildern die nächsten Vorderseiten vorbereiten, eine nach der anderen
    if (!act) { const { order } = this; for (let i = 0; i < v.size / 2; i++) if (!this.fronts[order[i]]) { this.picture(i * 2); break; } }
    const top = []; this.spots.forEach((_, i) => { if (v.up.includes(i) || v.ask === i || act && (act.i === i || act.a === i || act.b === i) || this.down === i || this.over === i) top.push(i); else this.one(c, i); }); top.forEach(i => this.one(c, i));
  }
  /** Eine Karte. f ist die Seite: 0 verdeckt, 1 offen, dazwischen dreht sie sich. */
  one(c, i) {
    const { v, act, t, ch } = this, seat = v.taken[i], part = this.part; let [x, y] = this.spots[i], f = seat >= 0 || v.up.includes(i) ? 1 : 0, s = 1, rot = 0, lit = 0, owned = seat >= 0 ? 1 : 0, who = seat;
    if (act?.k === 'auf' && act.i === i) { f = ease(part); y -= Math.sin(part * Math.PI) * ch * 0.14; s = 1 + Math.sin(part * Math.PI) * 0.1 + part * 0.04; }
    else if (act && (act.a === i || act.b === i)) {
      if (act.k === 'zu') { const p = clamp((act.t - PAUSE) / FLIP), wob = act.t < 0.4 ? Math.sin(act.t * 32) * (0.4 - act.t) : 0; f = 1 - ease(p); x += wob * this.cw * 0.12; y -= Math.sin(p * Math.PI) * ch * 0.1; s = 1.04 + Math.sin(p * Math.PI) * 0.06 - p * 0.04; if (p > 0 && !act.cue) { act.cue = true; play('karte'); } }
      else { const p = act.t, hop = p < 0.36 ? Math.sin(p / 0.36 * Math.PI) : p < 0.62 ? Math.sin((p - 0.36) / 0.26 * Math.PI) * 0.45 : 0; y -= hop * ch * 0.2; rot = Math.sin(p * 16) * 0.07 * Math.max(0, 1 - p / 0.7); s = 1.04 + hop * 0.08; lit = Math.min(1, p * 7) * clamp((1.1 - p) * 3); f = 1; owned = clamp((p - 0.62) / 0.4); who = act.seat; s -= owned * 0.04; }
    } else if (v.ask === i) { const q = t - (this.asked ?? 0), g = 0.6 + 0.4 * Math.sin(q * 3.2); rot = Math.sin(q * 17) * 0.045 * g; y -= ch * 0.03 + Math.abs(Math.sin(q * 5.2)) * ch * 0.05; s = 1.05; }
    else if (v.up.includes(i)) { s = 1.04; } else if (this.down === i) s = 0.95; else if (this.over === i) { s = 1.05; y -= 2; }
    if (this.nope?.i === i && t - this.nope.t < 0.4) x += Math.sin((t - this.nope.t) * 40) * 4 * (1 - (t - this.nope.t) / 0.4);
    // Am Ende hüpfen die Paare des Siegers der Reihe nach
    if (this.done !== undefined && v.over && seat >= 0 && (v.winner < 0 || v.winner === seat)) { const q = t - this.done - 0.15 - (i % this.cols + Math.floor(i / this.cols)) * 0.07; if (q > 0 && q < 0.5) { y -= Math.sin(q / 0.5 * Math.PI) * ch * 0.16; owned = 1 - Math.sin(q / 0.5 * Math.PI) * 0.7; } }
    if (lit) { c.globalAlpha = lit; this.halo.draw(c, x, y, rot, s); c.globalAlpha = 1; }
    const q = Math.cos(f * Math.PI), sx = s * Math.max(0.03, Math.abs(q)); if (q > 0) return this.back.draw(c, x, y, rot, sx, s);
    const pic = this.picture(v.cards[i]); if (!owned) return pic.draw(c, x, y, rot, sx, s);
    this.blank.draw(c, x, y, rot, sx, s); c.globalAlpha = 1 - owned * 0.36; pic.draw(c, x, y, rot, sx, s); c.globalAlpha = owned; this.frames[who].draw(c, x, y, rot, sx, s); c.globalAlpha = 1;
  }
  /** Mischen: Der Stapel teilt sich, die Karten fächern auf und rutschen wieder ineinander. */
  shuffle(c) {
    const { w, h, cw, t, back } = this, n = 10, p = t * 0.9 % 1, wide = Math.min(cw * 1.1, w * 0.26); for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, q = clamp(p * 1.5 - i * 0.045), k = Math.sin(q * Math.PI); back.draw(c, w / 2 + s * k * wide, h / 2 - i * 1.6 + Math.abs(k) * 6, s * k * 0.24 + Math.sin(i * 9) * 0.02); }
  }
  /** Austeilen: Jede Karte fliegt vom Stapel in der Mitte auf ihren Platz. */
  deal(c, act) {
    const { w, h, v, spots, back } = this, n = v.size, p = act.t; for (let i = n - 1; i >= 0; i--) { const q = clamp((p - 0.12 - i * 0.024) / 0.5); if (q <= 0) back.draw(c, w / 2 + Math.sin(i * 9) * 1.5, h / 2 - (n - i) * 0.5, Math.sin(i * 7) * 0.02); }
    for (let i = 0; i < n; i++) { const q = clamp((p - 0.12 - i * 0.024) / 0.5); if (q <= 0) continue; const e = out(q), [x, y] = spots[i]; back.draw(c, lerp(w / 2, x, e), lerp(h / 2, y, e) - Math.sin(q * Math.PI) * 18, (1 - e) * (i % 2 ? 2.4 : -2.4), 1 + Math.sin(q * Math.PI) * 0.08); }
    const k = Math.floor((p - 0.12) / 0.144); if (k >= 0 && k !== act.cue && k * 6 < n) { act.cue = k; play('karte'); }
  }

  /* ---------- Texte ---------- */

  say(mine, name) {
    const { v } = this; if (v.over) return ''; if (v.phase === 'mischen') return 'Die Karten werden gemischt …'; const me = v.who === this.seat, turn = this.act?.k;
    if (v.ask >= 0) return me ? 'Gleich siehst du, was darunter ist …' : `${name} deckt eine Karte auf …`; if (turn === 'zu') return 'Kein Paar. Gut merken!'; if (turn === 'paar') return me ? 'Ein Paar für dich!' : `Ein Paar für ${name}!`;
    if (v.up.length) return me ? 'Und noch eine!' : `${name} sucht das Gegenstück …`; if (this.again) return me ? 'Du darfst noch mal! Tipp auf eine Karte.' : `${name} darf noch mal …`; return me ? 'Du bist dran! Tipp auf eine Karte.' : `${name} sucht …`;
  }
  note(seat) { const n = this.v.score[seat]; return `${n} ${n === 1 ? 'Paar' : 'Paare'}`; }
}

export function thumb(c, w, h) {
  c.fillStyle = '#9ada77'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) flat(c, E((i * 0.37 % 1) * w, (i * 0.61 % 1) * h, w * 0.14, h * 0.12), '#abe58a'); const s = h * 0.66, card = (x, y, r, d) => at(c, x * w, y * h, () => { flat(c, R(-s / 2, -s * 0.58 + s * 0.06, s, s * 1.16, s * 0.15), INK, 0.22); d(); }, r);
  card(0.15, 0.5, -0.16, () => rear(c, s, s * 1.16)); card(0.88, 0.52, 0.17, () => rear(c, s, s * 1.16)); card(0.375, 0.53, -0.05, () => motiv(c, 2, s)); card(0.655, 0.5, 0.07, () => motiv(c, 2, s)); for (const [x, y, r] of [[0.515, 0.14, 0.09], [0.52, 0.88, 0.07]]) at(c, x * w, y * h, () => ink(c, starPath(h * r), '#ffd23f', Math.max(1.6, h * 0.02)));
}
