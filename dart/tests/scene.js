// Prüfstand: zeichnet eine Dartscheibe mit steckenden Pfeilen, wie eine Kamera sie sieht.
import { ORDER, R, at, fromPoints, inv, wedge } from '../js/vision/board.js';

export const random = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

/** Gemalte Scheibe: Farbe an einer Stelle in mm. */
export function painted(x, y) {
  const r = Math.hypot(x, y), g = (Math.sin(x * 1.7) * Math.cos(y * 2.1) + Math.sin(x * 0.31 + y * 0.23)) * 5;
  if (r > 226) return Math.sin(x * 0.02) > 0.2 ? [96, 120, 104] : [120, 92, 70];
  if (r > 170) { const k = r > 185 && r < 205 && Math.abs(Math.sin(Math.atan2(x, -y) * 10)) < 0.25; return k ? [190, 190, 185] : [22 + g, 21 + g, 22 + g]; }
  const wire = [R.bull, R.outer, R.tripleIn, R.triple, R.doubleIn, R.double].some(v => Math.abs(r - v) < 0.7) || (r > R.outer && r * Math.abs(Math.sin((Math.atan2(x, -y) + Math.PI / 20) * 10)) / 10 < 0.7);
  if (wire) return [140, 140, 138];
  const even = wedge(x, y) % 2 === 0, red = [178 + g, 34, 36], green = [20, 104 + g, 58];
  if (r <= R.bull) return red; if (r <= R.outer) return green;
  if ((r >= R.doubleIn) || (r >= R.tripleIn && r <= R.triple)) return even ? red : green;
  return even ? [28 + g, 27 + g, 26 + g] : [205 + g * 2, 188 + g * 2, 150 + g * 2];
}

/** Kamera in mm vor der Scheibe: pos = [x, y, z], Blick auf die Mitte. */
export function view({ pos, w = 1280, h = 720, zoom = 0.82, roll = 0, aim = [0, 0] }) {
  const f = zoom * Math.max(w, h), norm = v => { const l = Math.hypot(...v); return v.map(a => a / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const F = norm([aim[0] - pos[0], aim[1] - pos[1], -pos[2]]); const X = norm(cross(F, [Math.sin(roll), Math.cos(roll), 0])), Y = cross(X, F);
  const project = p => { const d = [p[0] - pos[0], p[1] - pos[1], p[2] - pos[2]], z = d[0] * F[0] + d[1] * F[1] + d[2] * F[2]; return [w / 2 + f * (d[0] * X[0] + d[1] * X[1] + d[2] * X[2]) / z, h / 2 + f * (d[0] * Y[0] + d[1] * Y[1] + d[2] * Y[2]) / z, f / z]; };
  const c = [[-100, -100], [100, -100], [100, 100], [-100, 100]], H = fromPoints(c, c.map(p => project([...p, 0]).slice(0, 2)));
  return { w, h, project, H };
}

/** Pfeil mit Spitze bei (x, y). lean = Neigung nach rechts und oben je mm Höhe. */
export function dart(x, y, lean = [0, 0.12], colors = {}) {
  const parts = [], l = Math.hypot(lean[0], lean[1], 1), D = [lean[0] / l, -lean[1] / l, 1 / l], P = t => [x + D[0] * t, y + D[1] * t, D[2] * t];
  const { tip = [95, 95, 98], barrel = [112, 108, 104], shaft = [30, 30, 34], flight = [200, 60, 30] } = colors;
  const tube = (a, b, r, col) => { for (let t = a; t < b; t += 0.7) { const k = 0.82 + 0.3 * Math.sin(t * 2.2); parts.push([P(t), r, col.map(v => v * k)]); } };
  tube(0, 28, 1.1, tip); tube(28, 78, 3.3, barrel); tube(78, 120, 2.2, shaft);
  const side = [[0.7, 0.7, 0], [-0.7, 0.7, 0]];
  for (const s of side) for (let t = 112; t < 152; t += 1.4) for (let o = -19; o <= 19; o += 1.4) { if (Math.abs(o) > (t - 108) * 1.4) continue; const p = P(t); parts.push([[p[0] + s[0] * o, p[1] + s[1] * o, p[2]], 1.1, flight.map(v => v * (s[0] > 0 ? 1 : 0.75))]); }
  return parts;
}

/** Fertiges Kamerabild. light = Richtung des Schattens je mm Höhe, null = ohne Schatten. */
export function render(cam, darts, { paint = painted, light = null, noise = 3, gain = 1, seed = 5, background = null } = {}) {
  const { w, h } = cam, buf = background ? background.slice() : new Float32Array(w * h * 3), rnd = random(seed), Hi = inv(cam.H);
  if (!background) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = 0, g = 0, b = 0; for (const [ox, oy] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) { const [u, v] = at(Hi, x + ox, y + oy), c = paint(u, v); r += c[0]; g += c[1]; b += c[2]; }
    const k = (y * w + x) * 3; buf[k] = r / 4; buf[k + 1] = g / 4; buf[k + 2] = b / 4;
  }
  const S = 3, cover = (parts, put) => { // dreifach feiner abtasten, damit dünne Teile weich werden
    const hit = new Map();
    for (const [p, r, col] of parts) { const [x, y, s] = cam.project(p), rr = Math.max(0.5, r * s * S), cx = x * S + 1, cy = y * S + 1; for (let v = Math.ceil(cy - rr); v <= cy + rr; v++) for (let u = Math.ceil(cx - rr); u <= cx + rr; u++) if ((u - cx) ** 2 + (v - cy) ** 2 <= rr * rr && u >= 0 && v >= 0 && u < w * S && v < h * S) hit.set(v * w * S + u, col); }
    const sum = new Map(); for (const [i, col] of hit) { const k = (Math.floor(i / (w * S)) / S | 0) * w + ((i % (w * S)) / S | 0), e = sum.get(k) ?? [0, 0, 0, 0]; e[0] += col[0]; e[1] += col[1]; e[2] += col[2]; e[3]++; sum.set(k, e); }
    for (const [k, e] of sum) put(k * 3, e[0] / e[3], e[1] / e[3], e[2] / e[3], e[3] / S / S);
  };
  if (light) cover(darts.flat().map(([p, r, c]) => [[p[0] + light[0] * p[2], p[1] + light[1] * p[2], 0], r, c]), (k, r, g, b, a) => { for (let c = 0; c < 3; c++) buf[k + c] *= 1 - 0.42 * a; });
  for (const d of darts) cover([...d].sort((a, b) => cam.project(a[0])[2] - cam.project(b[0])[2]), (k, r, g, b, a) => { buf[k] += (r - buf[k]) * a; buf[k + 1] += (g - buf[k + 1]) * a; buf[k + 2] += (b - buf[k + 2]) * a; });
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) { for (let c = 0; c < 3; c++) data[i * 4 + c] = buf[i * 3 + c] * gain + (rnd() + rnd() + rnd() - 1.5) * 2 * noise; data[i * 4 + 3] = 255; }
  return { data, width: w, height: h };
}
export { ORDER };
