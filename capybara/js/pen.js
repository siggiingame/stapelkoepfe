// Kleine Zeichenhilfen für den Comic-Stil: dicke Tusche-Linien, flache Farben, eine Schattenkante.

export const INK = '#3b2317';
export const TAU = Math.PI * 2;

const known = new Map();
/** Pfad aus einer SVG-Pfadangabe. Gleiche Angaben werden nur einmal ausgewertet. */
export function P(d) {
  let p = known.get(d);
  if (!p) { if (known.size > 1500) known.clear(); known.set(d, p = new Path2D(d)); }
  return p;
}

/** Ellipse oder Kreis. */
export function E(x, y, rx, ry = rx, rot = 0) {
  const p = new Path2D();
  p.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU);
  return p;
}

/** Rechteck mit runden Ecken. */
export function R(x, y, w, h, r = 8) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  const p = new Path2D();
  p.moveTo(x + r, y);
  p.arcTo(x + w, y, x + w, y + h, r);
  p.arcTo(x + w, y + h, x, y + h, r);
  p.arcTo(x, y + h, x, y, r);
  p.arcTo(x, y, x + w, y, r);
  p.closePath();
  return p;
}

/** Füllt eine Form und zieht die Tusche-Linie nach. w = 0 lässt die Linie weg. */
export function ink(c, path, fill, w = 5, stroke = INK) {
  if (fill) { c.fillStyle = fill; c.fill(path); }
  if (w) {
    c.lineWidth = w; c.strokeStyle = stroke;
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.stroke(path);
  }
}

/** Nur eine Linie. */
export function line(c, d, w = 5, stroke = INK) {
  ink(c, typeof d === 'string' ? P(d) : d, null, w, stroke);
}

/** Nur Fläche, ohne Linie. */
export function flat(c, path, fill, alpha = 1) {
  const a = c.globalAlpha;
  c.globalAlpha = a * alpha;
  c.fillStyle = fill; c.fill(path);
  c.globalAlpha = a;
}

/** Zeichnet nur innerhalb einer Form. */
export function inside(c, path, fn) {
  c.save(); c.clip(path); fn(c); c.restore();
}

/** Zeichnet verschoben, gedreht und skaliert. */
export function at(c, x, y, fn, rot = 0, sx = 1, sy = sx) {
  c.save(); c.translate(x, y);
  if (rot) c.rotate(rot);
  if (sx !== 1 || sy !== 1) c.scale(sx, sy);
  fn(c); c.restore();
}

/** Form mit Schattenkante: erst dunkel, dann dieselbe Form versetzt in hell, dann die Linie. */
export function cel(c, path, base, shade, dx = -8, dy = -7, w = 5, stroke = INK) {
  c.fillStyle = shade; c.fill(path);
  c.save(); c.clip(path); c.translate(dx, dy);
  c.fillStyle = base; c.fill(path);
  c.restore();
  if (w) ink(c, path, null, w, stroke);
}

/** Weicher Lichtschein, zum Rand hin durchsichtig. */
export function glow(c, x, y, r, rgb = '255,255,255', alpha = 0.5) {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${alpha})`); g.addColorStop(0.45, `rgba(${rgb},${alpha * 0.55})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}

export function starPath(r, inner = 0.5, n = 5, rot = -Math.PI / 2) {
  const p = new Path2D();
  for (let i = 0; i < n * 2; i++) {
    const a = rot + i * Math.PI / n, q = i % 2 ? r * inner : r;
    p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q);
  }
  p.closePath();
  return p;
}

export const HEART = 'M0 9 C-3 5 -11 1 -11 -5 C-11 -10 -4 -12 0 -6 C4 -12 11 -10 11 -5 C11 1 3 5 0 9Z';

export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = list => list[Math.floor(Math.random() * list.length)];
