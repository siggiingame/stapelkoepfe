// Was alle Minispiele gemeinsam brauchen.

import { R } from '../pen.js';
export { INK, TAU, P, E, R, ink, line, flat, inside, at, cel, starPath, HEART, clamp, lerp, rand, pick } from '../pen.js';

/** Malt einmal in ein Bild, das danach schnell gestempelt werden kann. Nullpunkt liegt bei (ox, oy). */
export function sprite(w, h, scale, draw, ox = w / 2, oy = h / 2) {
  const k = document.createElement('canvas'); k.width = Math.ceil(w * scale); k.height = Math.ceil(h * scale);
  const c = k.getContext('2d'); c.scale(scale, scale); c.translate(ox, oy); draw(c);
  return { draw(q, x, y, rot = 0, s = 1, sy = s) { q.save(); q.translate(x, y); if (rot) q.rotate(rot); q.scale(s, sy); q.drawImage(k, -ox, -oy, w, h); q.restore(); } };
}

/** Mischt zwei Farben im Format #rrggbb. */
export function mix(a, b, t) {
  const n = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), [x, y] = [n(a), n(b)];
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`;
}

export function shuffle(list) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** Zufall mit Startwert: dieselbe Zahl ergibt immer dasselbe Rätsel. */
export function seeded(n) { let a = (n >>> 0) || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** Startwert für den Tag, damit das Tagesrätsel für alle gleich ist. */
export function daySeed(now, name) { const d = new Date(now); let k = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); for (const ch of name) k = (k * 31 + ch.charCodeAt(0)) >>> 0; return k; }
export const shuffleWith = (list, rnd) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** Ein Spielbrett: Kacheln mit Größe z, mittig über dem Boden. Liefert Mitte und Kachelgröße für Breite cols und Höhe rows. */
export function board(run, cols, rows, below = 40, max = 64) {
  const room = run.h - run.top - run.bot - below, z = Math.min(max, (run.fw - 20) / cols, room / rows);
  return { z, x0: -cols * z / 2, y0: -run.h + run.top + (room - rows * z) / 2, cols, rows };
}

/** Ein Knopf auf der Spielfläche. */
export function button(c, b, on = true) {
  const p = R(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, b.h / 2.4);
  c.save(); c.globalAlpha = on ? 1 : 0.45; c.fillStyle = 'rgba(59,35,23,.25)'; c.translate(0, 5); c.fill(p); c.translate(0, -5);
  c.fillStyle = b.col || '#fff8ec'; c.fill(p); c.lineWidth = 4; c.strokeStyle = '#3b2317'; c.stroke(p);
  c.fillStyle = '#3b2317'; c.font = `400 ${Math.round(b.h * 0.46)}px "Lilita One", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(b.text, b.x, b.y + 1); c.restore();
}
export const hit = (b, x, y) => Math.abs(x - b.x) < b.w / 2 + 6 && Math.abs(y - b.y) < b.h / 2 + 6;
/** Sanfter Hintergrund für die Rätsel: oben und unten zwei Farben. */
export function backdrop(c, run, a, b, dots = 'rgba(255,255,255,.35)') {
  const g = c.createLinearGradient(0, -run.h, 0, 0); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(-run.w / 2, -run.h, run.w, run.h);
  c.fillStyle = dots; for (let y = -run.h + 20; y < 0; y += 46) for (let x = -run.w / 2 + ((y / 46) % 2 ? 23 : 0); x < run.w / 2; x += 46) { c.beginPath(); c.arc(x, y, 3, 0, 6.3); c.fill(); }
}
export const say = (c, text, x, y, size = 22, col = '#3b2317') => { c.fillStyle = col; c.font = `400 ${size}px "Lilita One", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y); };
