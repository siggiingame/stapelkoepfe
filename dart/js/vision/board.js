// Maße der Dartscheibe in Millimetern und die Abbildung zwischen Scheibe und Kamerabild.
// Scheibe: Mitte = (0,0), x nach rechts, y nach unten, die 20 liegt oben.

export const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
export const R = { bull: 6.35, outer: 15.9, tripleIn: 99, triple: 107, doubleIn: 162, double: 170 };
const STEP = Math.PI / 10;

/** Feldnummer (0 = 20, im Uhrzeigersinn) zu einem Punkt. */
export const wedge = (x, y) => (Math.floor((Math.atan2(x, -y) + STEP / 2) / STEP) + 20) % 20;

/** Welches Feld liegt an dieser Stelle? n = Zahl (25 = Bull, 0 = daneben), m = Faktor. */
export function fieldAt(x, y) {
  const r = Math.hypot(x, y);
  if (r <= R.bull) return { n: 25, m: 2 };
  if (r <= R.outer) return { n: 25, m: 1 };
  if (r > R.double) return { n: 0, m: 0 };
  return { n: ORDER[wedge(x, y)], m: r >= R.doubleIn ? 2 : r >= R.tripleIn && r <= R.triple ? 3 : 1 };
}

/** Abstand in mm zur nächsten Feldgrenze. Klein heißt: knapp am Draht. */
export function wireGap(x, y) {
  const r = Math.hypot(x, y);
  let gap = Math.min(...Object.values(R).map(v => Math.abs(r - v)));
  if (r > R.outer && r < R.double) {
    const a = ((Math.atan2(x, -y) + STEP / 2) % STEP + STEP) % STEP;
    gap = Math.min(gap, r * Math.min(a, STEP - a));
  }
  return gap;
}

/** Mitte eines Feldes in mm, für Anzeige und Tests. */
export function spot(n, m) {
  if (!n) return [0, 200];
  if (n === 25) return m === 2 ? [0, 0] : [0, 11];
  const a = ORDER.indexOf(n) * STEP, r = m === 3 ? 103 : m === 2 ? 166 : 134;
  return [Math.sin(a) * r, -Math.cos(a) * r];
}

export const mul = (a, b) => {
  const o = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
  return o;
};
export function inv(m) {
  const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = 1 / (a * A + b * B + c * C);
  return [A * D, (c * h - b * i) * D, (b * f - c * e) * D, B * D, (a * i - c * g) * D, (c * d - a * f) * D, C * D, (b * g - a * h) * D, (a * e - b * d) * D];
}
export const at = (m, x, y) => { const w = m[6] * x + m[7] * y + m[8]; return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w]; };
export const scaled = (m, s, dx = 0, dy = 0) => mul([s, 0, dx, 0, s, dy, 0, 0, 1], m);

/** Löst ein lineares Gleichungssystem. null, wenn es keine eindeutige Lösung gibt. */
export function solve(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-12) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; if (f) for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  const x = new Array(n);
  for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; }
  return x;
}

/** Abbildung, die vier Punkte `from` auf vier Punkte `to` legt. */
export function fromPoints(from, to) {
  const A = [], b = [];
  from.forEach(([x, y], i) => { const [u, v] = to[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(u, v); });
  const s = solve(A, b);
  return s && [...s, 1];
}

/** Die vier Griffe beim Einstellen von Hand: äußere Ecken zwischen 5|20, 13|6, 17|3 und 8|11. */
export const HANDLES = [-0.5, 4.5, 9.5, 14.5].map(k => [Math.sin(k * STEP) * R.double, -Math.cos(k * STEP) * R.double]);

/** Wo steht die Kamera vor der Scheibe? foot = Lotpunkt auf der Scheibe in mm, angle = Schrägsicht in Grad. */
export function camera(H, w, h) {
  const f = 0.82 * Math.max(w, h), K = [1 / f, 0, -w / 2 / f, 0, 1 / f, -h / 2 / f, 0, 0, 1], M = mul(K, H);
  const c = i => [M[i], M[3 + i], M[6 + i]], len = v => Math.hypot(...v), a = c(0), b = c(1), t = c(2);
  const s = 2 / (len(a) + len(b)) * (M[8] < 0 ? -1 : 1), A = a.map(v => v * s), B = b.map(v => v * s), T = t.map(v => v * s);
  const N = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const foot = [-dot(A, T), -dot(B, T)], dist = Math.abs(dot(N, T));
  return { foot, dist, angle: Math.atan2(Math.hypot(...foot), dist) * 180 / Math.PI };
}
