// Findet die Dartscheibe im Bild: roter und grüner Ring → Ellipse → genaue Ausrichtung an allen Farbfeldern.

import { ORDER, R, HANDLES, at, fromPoints, mul, solve, wedge } from './board.js';

const BLACK = 0, WHITE = 1, RED = 2, GREEN = 3;
function colorAt(x, y) {
  const r = Math.hypot(x, y);
  if (r <= R.bull) return RED;
  if (r <= R.outer) return GREEN;
  if (r > R.double) return BLACK;
  const even = wedge(x, y) % 2 === 0, ring = r >= R.doubleIn || (r >= R.tripleIn && r <= R.triple);
  return ring ? (even ? RED : GREEN) : even ? BLACK : WHITE;
}
/** Messpunkte auf der Scheibe mit der Farbe, die dort sein muss. In den schmalen Ringen liegen sie dichter. */
const POINTS = (() => {
  const out = [];
  for (let x = -176; x <= 176; x += 5.5) for (let y = -176; y <= 176; y += 5.5) { const r = Math.hypot(x, y); if (r > 18 && r < 177 && !(r > 97 && r < 109) && !(r > 160 && r < 172)) out.push([x, y, colorAt(x, y)]); }
  for (const r of [3, 9, 12.5, 100.5, 103, 105.5, 163.5, 166, 168.5]) { const n = Math.max(8, Math.round(r * 2 * Math.PI / 5)); for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, x = Math.sin(a) * r, y = -Math.cos(a) * r; out.push([x, y, colorAt(x, y)]); } }
  return out;
})();

/** Farbbild {data: RGBA, width, height} → weichgezeichnete Kanäle. */
function planes(img, radius) {
  const { data, width: w, height: h } = img, out = [];
  for (let c = 0; c < 3; c++) {
    let a = new Float32Array(w * h);
    for (let i = 0; i < a.length; i++) a[i] = data[i * 4 + c];
    if (radius) for (let pass = 0; pass < 2; pass++) for (const [n, m, sn, sm] of [[h, w, w, 1], [w, h, 1, w]]) {
      const b = new Float32Array(w * h), k = 1 / (2 * radius + 1);
      for (let i = 0; i < n; i++) {
        let s = 0;
        for (let j = -radius; j <= radius; j++) s += a[i * sn + Math.min(m - 1, Math.max(0, j)) * sm];
        for (let j = 0; j < m; j++) { b[i * sn + j * sm] = s * k; s += a[i * sn + Math.min(m - 1, j + radius + 1) * sm] - a[i * sn + Math.max(0, j - radius) * sm]; }
      }
      a = b;
    }
    out.push(a);
  }
  return { w, h, c: out };
}

function sampleAll(P, H, out) {
  const { w, h, c } = P;
  for (let i = 0; i < POINTS.length; i++) {
    const [x, y] = at(H, POINTS[i][0], POINTS[i][1]);
    if (!(x >= 0 && y >= 0 && x < w - 1 && y < h - 1)) { out[i * 3] = NaN; continue; }
    const xi = x | 0, yi = y | 0, fx = x - xi, fy = y - yi, k = yi * w + xi;
    for (let j = 0; j < 3; j++) { const q = c[j]; out[i * 3 + j] = (q[k] * (1 - fx) + q[k + 1] * fx) * (1 - fy) + (q[k + w] * (1 - fx) + q[k + w + 1] * fx) * fy; }
  }
  return out;
}

function means(S) {
  const lists = [0, 1, 2, 3].map(() => [[], [], []]);
  for (let i = 0; i < POINTS.length; i++) if (!Number.isNaN(S[i * 3])) for (let j = 0; j < 3; j++) lists[POINTS[i][2]][j].push(S[i * 3 + j]);
  return lists.map(l => l.map(v => v.length ? v.sort((a, b) => a - b)[v.length >> 1] : 0));
}

/** Wie gut passt die Lage? 0 bis 1: Anteil der Messpunkte, deren Farbe stimmt, über alle vier Farben gemittelt. */
function quality(S) {
  const M = means(S), ok = [0, 0, 0, 0], all = [0, 0, 0, 0];
  const [k, w, r, g] = M, lum = v => v[0] + v[1] + v[2];
  if (lum(w) < lum(k) * 1.3 + 12 || r[0] - r[1] < 10 || g[1] - g[0] < 5) return 0;
  for (let i = 0; i < POINTS.length; i++) {
    const c = POINTS[i][2]; all[c]++;
    if (Number.isNaN(S[i * 3])) continue;
    let best = 0, bd = Infinity;
    for (let m = 0; m < 4; m++) { let d = 0; for (let j = 0; j < 3; j++) d += (S[i * 3 + j] - M[m][j]) ** 2; if (d < bd) { bd = d; best = m; } }
    if (best === c) ok[c]++;
  }
  return ok.reduce((s, v, i) => s + v / all[i], 0) / 4;
}
export const rate = (img, H) => quality(sampleAll(planes(img, 1), H, new Float32Array(POINTS.length * 3)));

/** Schiebt vier Stützpunkte, bis die Farben der ganzen Scheibe am besten sitzen (gedämpfte kleinste Quadrate). */
function refine(P, H, rounds, step) {
  let q = HANDLES.map(([x, y]) => at(H, x, y)).flat();
  const toH = v => fromPoints(HANDLES, [[v[0], v[1]], [v[2], v[3]], [v[4], v[5]], [v[6], v[7]]]);
  const n = POINTS.length, S = new Float32Array(n * 3), up = new Float32Array(n * 3), dn = new Float32Array(n * 3);
  let lambda = 0.01, M, scale;
  const cost = s => { let e = 0; for (let i = 0; i < n; i++) { if (Number.isNaN(s[i * 3])) { e += 1; continue; } const m = M[POINTS[i][2]]; let d = 0; for (let j = 0; j < 3; j++) d += (s[i * 3 + j] - m[j]) ** 2; d /= scale; e += d / (1 + d); } return e; };
  for (let it = 0; it < rounds; it++) {
    sampleAll(P, toH(q) ?? H, S); M = means(S);
    scale = Math.max(80, 0.12 * M[WHITE].reduce((s, v, j) => s + (v - M[BLACK][j]) ** 2, 0));
    const base = cost(S), J = [];
    for (let k = 0; k < 8; k++) {
      const a = q.slice(), b = q.slice(); a[k] += step; b[k] -= step;
      const Ha = toH(a), Hb = toH(b); if (!Ha || !Hb) return H;
      sampleAll(P, Ha, up); sampleAll(P, Hb, dn);
      J.push(Float32Array.from(up, (v, i) => (v - dn[i]) / (2 * step)));
    }
    const A = Array.from({ length: 8 }, () => new Array(8).fill(0)), g = new Array(8).fill(0);
    for (let i = 0; i < n; i++) {
      if (Number.isNaN(S[i * 3])) continue;
      const m = M[POINTS[i][2]]; let d = 0;
      for (let j = 0; j < 3; j++) d += (S[i * 3 + j] - m[j]) ** 2;
      const wt = 1 / (1 + d / scale) ** 2;
      for (let j = 0; j < 3; j++) {
        const o = i * 3 + j, e = S[o] - m[j]; if (Number.isNaN(J[0][o] + J[3][o] + J[5][o] + J[7][o])) continue;
        for (let a = 0; a < 8; a++) { const ja = J[a][o] * wt; if (!ja) continue; g[a] -= ja * e; for (let b = 0; b <= a; b++) A[a][b] += ja * J[b][o]; }
      }
    }
    for (let a = 0; a < 8; a++) for (let b = 0; b < a; b++) A[b][a] = A[a][b];
    let moved = 0, better = false;
    for (let tries = 0; tries < 5 && !better; tries++) {
      const D = solve(A.map((r, i) => r.map((v, j) => i === j ? v * (1 + lambda) + 1e-3 : v)), g); if (!D) break;
      const next = q.map((v, i) => v + D[i]), Hn = toH(next);
      if (Hn && cost(sampleAll(P, Hn, up)) < base) { moved = Math.max(...D.map(Math.abs)); q = next; lambda *= 0.3; better = true; } else lambda *= 6;
    }
    if (!better || moved < 0.02) break;
  }
  return toH(q) ?? H;
}

/** Zusammenhängende rot-grüne Flächen. */
function blobs(img, grow) {
  const { data, width: w, height: h } = img, src = new Uint8Array(w * h);
  for (let i = 0; i < src.length; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
    if (r > 45 && r > 1.45 * g && r > 1.35 * b) src[i] = 1; else if (g > 28 && g > 1.22 * r && g > 0.95 * b) src[i] = 2;
  }
  let mask = src;
  for (let p = 0; p < grow; p++) { const m = mask.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!mask[i]) m[i] = mask[i - 1] || mask[i + 1] || mask[i - w] || mask[i + w]; } mask = m; }
  const seen = new Uint8Array(w * h), stack = new Int32Array(w * h), out = [];
  for (let s = 0; s < mask.length; s++) {
    if (!mask[s] || seen[s]) continue;
    let top = 0, x0 = w, x1 = 0, y0 = h, y1 = 0, sx = 0, sy = 0; const px = [];
    stack[top++] = s; seen[s] = 1;
    while (top) {
      const i = stack[--top], x = i % w, y = (i / w) | 0; if (src[i]) { px.push(i); sx += x; sy += y; }
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x && mask[i - 1] && !seen[i - 1]) { seen[i - 1] = 1; stack[top++] = i - 1; }
      if (x < w - 1 && mask[i + 1] && !seen[i + 1]) { seen[i + 1] = 1; stack[top++] = i + 1; }
      if (y && mask[i - w] && !seen[i - w]) { seen[i - w] = 1; stack[top++] = i - w; }
      if (y < h - 1 && mask[i + w] && !seen[i + w]) { seen[i + w] = 1; stack[top++] = i + w; }
    }
    if (px.length > 12) out.push({ px, x0, x1, y0, y1, cx: sx / px.length, cy: sy / px.length });
  }
  return out;
}

/** Ellipse durch Punkte. Ergebnis: Abbildung vom Einheitskreis auf die Ellipse. */
function ellipse(pts) {
  const n = pts.length, mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n;
  const sc = Math.sqrt(pts.reduce((s, p) => s + (p[0] - mx) ** 2 + (p[1] - my) ** 2, 0) / n) || 1;
  const A = Array.from({ length: 5 }, () => new Array(5).fill(0)), g = new Array(5).fill(0);
  for (const [px, py] of pts) { const x = (px - mx) / sc, y = (py - my) / sc, v = [x * x, x * y, y * y, x, y]; for (let i = 0; i < 5; i++) { g[i] += v[i]; for (let j = 0; j < 5; j++) A[i][j] += v[i] * v[j]; } }
  const s = solve(A, g); if (!s) return null;
  const [a, b, c, d, e] = s, det = 4 * a * c - b * b; if (det <= 1e-9) return null;
  const x0 = (b * e - 2 * c * d) / det, y0 = (b * d - 2 * a * e) / det, F = 1 - (a * x0 * x0 + b * x0 * y0 + c * y0 * y0 + d * x0 + e * y0);
  const th = 0.5 * Math.atan2(b, a - c), co = Math.cos(th), si = Math.sin(th);
  const l1 = a * co * co + b * co * si + c * si * si, l2 = a * si * si - b * co * si + c * co * co;
  if (F / l1 <= 0 || F / l2 <= 0) return null;
  const r1 = Math.sqrt(F / l1) * sc, r2 = Math.sqrt(F / l2) * sc;
  return { M: [co * r1, -si * r2, x0 * sc + mx, si * r1, co * r2, y0 * sc + my, 0, 0, 1], r1, r2 };
}
const unmap = (M, x, y) => { const u = x - M[2], v = y - M[5], d = M[0] * M[4] - M[1] * M[3]; return [(M[4] * u - M[1] * v) / d, (M[0] * v - M[3] * u) / d]; };

/** Äußerer Rand einer Fläche als Ellipse, robust gegen Ausreißer. */
function outline(b, w) {
  const N = 120, far = new Array(N).fill(null), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  for (const i of b.px) { const x = i % w, y = (i / w) | 0, d = (x - cx) ** 2 + (y - cy) ** 2, k = Math.floor((Math.atan2(y - cy, x - cx) / Math.PI + 1) * N / 2) % N; if (!far[k] || far[k][2] < d) far[k] = [x, y, d]; }
  let pts = far.filter(Boolean); if (pts.length < N * 0.55) return null;
  const all = pts.length; let E;
  for (let i = 0; i < 6; i++) {
    E = ellipse(pts); if (!E) return null;
    const tol = i < 3 ? 0.08 : 0.035, keep = far.filter(p => { if (!p) return false; const [u, v] = unmap(E.M, p[0], p[1]); return Math.abs(Math.hypot(u, v) - 1) < tol; });
    if (keep.length < 12) return null; pts = keep;
  }
  return pts.length > all * 0.55 && Math.min(E.r1, E.r2) > 0.25 * Math.max(E.r1, E.r2) ? E : null;
}

/** Verschiebt die Mitte innerhalb des Kreises, ohne den Kreisrand zu verändern. */
function boost([px, py]) {
  const v2 = px * px + py * py; if (v2 < 1e-8 || v2 > 0.5) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const g = 1 / Math.sqrt(1 - v2), k = (g - 1) / v2;
  return [1 + k * px * px, k * px * py, g * px, k * px * py, 1 + k * py * py, g * py, g * px, g * py, g];
}

export function shrink(img, max) {
  const f = Math.max(1, Math.max(img.width, img.height) / max); if (f === 1) return { img, f };
  const w = Math.floor(img.width / f), h = Math.floor(img.height / f), data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const xa = Math.floor(x * f), xb = Math.max(xa + 1, Math.floor((x + 1) * f)), ya = Math.floor(y * f), yb = Math.max(ya + 1, Math.floor((y + 1) * f)); let r = 0, g = 0, b = 0, n = 0;
    for (let v = ya; v < yb; v++) for (let u = xa; u < xb; u++) { const i = (v * img.width + u) * 4; r += img.data[i]; g += img.data[i + 1]; b += img.data[i + 2]; n++; }
    const o = (y * w + x) * 4; data[o] = r / n; data[o + 1] = g / n; data[o + 2] = b / n; data[o + 3] = 255;
  }
  return { img: { data, width: w, height: h }, f };
}
const rescale = (H, s) => { const o = (s - 1) / 2; return mul([s, 0, o, 0, s, o, 0, 0, 1], H).map((v, _, a) => v / a[8]); };

/** Richtet eine ungefähre Lage genau aus. */
export function polish(img, H) {
  const big = shrink(img, 900); let h = rescale(H, 1 / big.f);
  const px = Math.hypot(at(h, 170, 0)[0] - at(h, -170, 0)[0], at(h, 170, 0)[1] - at(h, -170, 0)[1]) / 340;
  for (const mm of [4, 2, 1]) h = refine(planes(big.img, Math.max(1, Math.round(mm * px))), h, 14, Math.max(0.4, mm * px * 0.6));
  return { H: rescale(h, big.f), quality: rate(big.img, h) };
}

/** Sucht die Scheibe. Ergebnis {H, quality} oder null. H bildet Millimeter auf Bildpunkte ab. */
export function findBoard(img) {
  const small = shrink(img, 480), { width: w, height: h } = small.img, P = planes(small.img, 1), S = new Float32Array(POINTS.length * 3);
  let best = null;
  for (const grow of [1, 2, 0, 3]) {
    const all = blobs(small.img, grow), cands = all.filter(b => Math.min(b.x1 - b.x0, b.y1 - b.y0) > 0.07 * Math.min(w, h)).sort((a, b) => (b.x1 - b.x0) * (b.y1 - b.y0) - (a.x1 - a.x0) * (a.y1 - a.y0)).slice(0, 8);
    for (const c of cands) {
      const E = outline(c, w); if (!E) continue;
      const centers = [[0, 0]];
      for (const b of all) { if (b === c) continue; const u = unmap(E.M, b.cx, b.cy); if (Math.hypot(...u) < 0.4 && (b.x1 - b.x0) < 0.5 * E.r1) centers.push(u); }
      for (const radius of [R.double, R.triple]) for (const ctr of centers) {
        const B = mul(E.M, boost(ctr)); let top = null;
        for (let deg = 0; deg < 36; deg += 3) {
          const a = deg * Math.PI / 180, s = 1 / radius; let H = mul(B, [Math.cos(a) * s, -Math.sin(a) * s, 0, Math.sin(a) * s, Math.cos(a) * s, 0, 0, 0, 1]);
          const v = quality(sampleAll(P, H, S)); if (!top || v > top.v) top = { v, H };
        }
        if (top.v > 0.45 && (!best || top.v > best.v)) best = top;
      }
    }
    if (best?.v > 0.75) break;
  }
  if (!best) return null;
  // Das Muster wiederholt sich alle 36 Grad. Es gilt die Drehung, bei der die 20 am weitesten oben liegt.
  const turn = k => { const a = k * Math.PI / 5; return mul(best.H, [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1]); };
  let H = best.H, up = -Infinity; const [cx, cy] = at(H, 0, 0);
  for (let k = 0; k < 10; k++) { const T = turn(k), [x, y] = at(T, 0, -166), u = (cy - y) / Math.hypot(x - cx, y - cy); if (u > up) { up = u; H = T; } }
  const out = polish(img, rescale(H, small.f));
  return out.quality > 0.72 ? out : null;
}

/** Dreht die Zuordnung um `k` Felder weiter, falls die 20 nicht oben hängt. */
export const rotate = (H, k) => { const a = k * Math.PI / 10; return mul(H, [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1]); };
export { ORDER };
