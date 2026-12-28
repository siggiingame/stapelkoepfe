// Was alle Minispiele gemeinsam brauchen.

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
