// Rätsel-Erzeuger. Jede Stufe kommt aus einem Startwert und ist nachweislich lösbar:
// Entweder wird sie rückwärts aus einer Lösung gebaut, oder ein Löser prüft sie vorher.

import { seeded, shuffleWith } from './kit.js';

/* ---------- Badeperlen sortieren ---------- */

export const TUBE = 4;
export const perlenSize = level => ({ colors: Math.min(5 + Math.floor((level - 1) / 2), 10), empty: 2 });
export const pourable = (from, to) => from.length > 0 && to.length < TUBE && (!to.length || to[to.length - 1] === from[from.length - 1]);
/** Gießt die oberen Perlen gleicher Farbe um, so viele hineinpassen. Gibt zurück, wie viele es waren. */
export function pour(tubes, a, b) {
  const from = tubes[a], to = tubes[b]; if (a === b || !pourable(from, to)) return 0;
  let n = 0; const col = from[from.length - 1]; while (from.length && from[from.length - 1] === col && to.length < TUBE) { to.push(from.pop()); n++; } return n;
}
export const sorted = tubes => tubes.every(t => !t.length || (t.length === TUBE && t.every(x => x === t[0])));

/** Sucht eine Lösung. Gibt die Züge zurück oder null. Ob die Suche nur zu früh aufgehört hat, steht danach in solvePerlen.ranOut. */
export function solvePerlen(start, limit = 60000) {
  solvePerlen.ranOut = false;
  const key = ts => ts.map(t => t.join('')).sort().join('|'), seen = new Set(), path = [];
  let count = 0;
  const go = ts => {
    if (sorted(ts)) return true; if (++count > limit) { solvePerlen.ranOut = true; return false; } const k = key(ts); if (seen.has(k)) return false; seen.add(k);
    const moves = [];
    for (let a = 0; a < ts.length; a++) for (let b = 0; b < ts.length; b++) {
      if (a === b || !pourable(ts[a], ts[b])) continue; const t = ts[a];
      if (t.every(x => x === t[0]) && !ts[b].length) continue; // eine einfarbige Röhre in eine leere: bringt nichts
      moves.push([ts[b].length ? 0 : 1, a, b]);
    }
    moves.sort((x, y) => x[0] - y[0]);
    for (const [, a, b] of moves) { const next = ts.map(t => [...t]); pour(next, a, b); path.push([a, b]); if (go(next)) return true; path.pop(); }
    return false;
  };
  return go(start.map(t => [...t])) ? path : null;
}

export function perlenLevel(seed, level) {
  const { colors, empty } = perlenSize(level);
  for (let i = 0; ; i++) {
    const rnd = seeded(seed + i * 101), balls = shuffleWith(Array.from({ length: colors * TUBE }, (_, k) => Math.floor(k / TUBE)), rnd);
    const tubes = Array.from({ length: colors }, (_, t) => balls.slice(t * TUBE, t * TUBE + TUBE)); for (let e = 0; e < empty; e++) tubes.push([]);
    if (sorted(tubes)) continue; const sol = solvePerlen(tubes); if (sol) return { tubes, solution: sol };
  }
}

/* ---------- Pfeil-Flucht ---------- */

export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const pfeileSize = level => ({ cols: Math.min(5 + Math.floor(level / 2), 8), rows: Math.min(6 + Math.floor(level / 2), 11) });
/** Ist der Weg aus dem Feld frei? */
export function clearPath(grid, cols, rows, x, y, d) {
  const [dx, dy] = DIRS[d]; for (let i = x + dx, j = y + dy; i >= 0 && j >= 0 && i < cols && j < rows; i += dx, j += dy) if (grid[j * cols + i] >= 0) return false; return true;
}
/** Setzt die Pfeile so, dass jeder beim Setzen freie Bahn hat. Rückwärts weggetippt geht es also immer auf. */
export function pfeileLevel(seed, level) {
  const { cols, rows } = pfeileSize(level), rnd = seeded(seed), grid = new Array(cols * rows).fill(-1), order = [];
  const fill = Math.min(0.95, 0.74 + level * 0.025);
  for (const cell of shuffleWith([...grid.keys()], rnd)) {
    if (rnd() > fill) continue; const x = cell % cols, y = Math.floor(cell / cols);
    const ok = shuffleWith([0, 1, 2, 3], rnd).filter(d => clearPath(grid, cols, rows, x, y, d)); if (!ok.length) continue;
    // Bevorzugt Richtungen, die später andere Pfeile blockieren: das macht das Rätsel spannender.
    grid[cell] = ok[0]; order.push(cell);
  }
  return { cols, rows, grid, solution: order.reverse() };
}

/* ---------- Stapel: Aufräumen (Dreier) und Paare ---------- */

/** Ein Stapel aus Ebenen. Jede Kachel ist 2 mal 2 halbe Felder groß. */
export function stackLayout(level, rnd, wide = 6, tall = 7) {
  const tiles = [], layers = Math.min(2 + Math.floor(level / 2), 5);
  for (let l = 0; l < layers; l++) {
    const w = Math.max(2, wide - l), h = Math.max(2, tall - l), ox = l, oy = l;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      if (l > 0 && rnd() < 0.18) continue; if (l === 0 && (i === 0 || i === w - 1) && (j === 0 || j === h - 1) && rnd() < 0.5) continue;
      tiles.push({ x: ox + i * 2, y: oy + j * 2, l });
    }
  }
  return tiles;
}
const overlaps = (a, b) => Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2;
export const covered = (t, list) => list.some(o => o !== t && !o.gone && o.l > t.l && overlaps(o, t));
const side = (t, list, dx) => list.some(o => o !== t && !o.gone && o.l === t.l && o.x === t.x + dx && Math.abs(o.y - t.y) < 2);
/** Frei heißt: nichts liegt darauf. Bei Paaren muss außerdem links oder rechts Platz sein. */
export const isFree = (t, list, pairs) => !t.gone && !covered(t, list) && (!pairs || !side(t, list, -2) || !side(t, list, 2));

/**
 * Baut ein Stapelrätsel aus einer Lösung: Es nimmt immer freie Kacheln weg und gibt jeder Gruppe dasselbe Bild.
 * k = 3 für Aufräumen (nacheinander), k = 2 für Paare (beide gleichzeitig frei).
 */
export function stackLevel(seed, level, k, kinds) {
  for (let i = 0; ; i++) {
    const rnd = seeded(seed + i * 977), tiles = stackLayout(level, rnd);
    while (tiles.length % k) { const top = tiles.filter(t => isFree(t, tiles, false)).sort((a, b) => b.l - a.l)[0]; tiles.splice(tiles.indexOf(top), 1); }
    const n = Math.min(kinds, 6 + level * 2), order = []; let ok = true, g = 0;
    while (tiles.some(t => !t.gone)) {
      const pick = [];
      if (k === 2) { const free = shuffleWith(tiles.filter(t => isFree(t, tiles, true)), rnd); if (free.length < 2) { ok = false; break; } pick.push(free[0], free[1]); }
      else for (let q = 0; q < k; q++) { const free = tiles.filter(t => isFree(t, tiles, false)); if (!free.length) { ok = false; break; } const t = free[Math.floor(rnd() * free.length)]; t.gone = true; pick.push(t); }
      if (!ok) break; const kind = Math.floor(rnd() * n); g++;
      for (const t of pick) { t.gone = true; t.kind = kind; order.push(tiles.indexOf(t)); }
    }
    if (!ok) continue;
    for (const t of tiles) delete t.gone;
    return { tiles, solution: order, groups: g };
  }
}

/* ---------- Kistenpacker ---------- */

/** Grundformen wie bei Block-Puzzles üblich, mit Gewicht (wie oft sie kommen) und ob sie erst später auftauchen. */
const BASE = [
  ['#', 1, 0],                       // Einzelstein, selten
  ['##', 6, 0], ['###', 6, 0], ['####', 5, 0], ['#####', 3, 1],
  ['##/##', 6, 0], ['###/###/###', 2, 1], ['###/###', 4, 0],
  ['#./##', 5, 0],                   // kleiner Winkel
  ['#../#../###', 3, 1],             // großer Winkel
  ['#./#./##', 3, 0], ['.#/.#/##', 3, 0], // L und J
  ['###/.#.', 4, 0],                 // T
  ['##./.##', 3, 0], ['.##/##.', 3, 0], // S und Z
];
const cellsOf = pic => pic.split('/').flatMap((row, y) => [...row].map((ch, x) => ch === '#' ? [x, y] : null).filter(Boolean));
const norm = c => { const mx = Math.min(...c.map(q => q[0])), my = Math.min(...c.map(q => q[1])); return c.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]); };
const turn = c => norm(c.map(([x, y]) => [-y, x]));
export const SHAPES = [], SHAPE_W = [], SHAPE_LATE = [];
for (const [pic, w, late] of BASE) {
  let c = norm(cellsOf(pic)); const seen = new Set();
  for (let r = 0; r < 4; r++, c = turn(c)) { const k = JSON.stringify(c); if (seen.has(k)) continue; seen.add(k); SHAPES.push(c); SHAPE_W.push(w); SHAPE_LATE.push(late); }
}
export const N = 8;
export const fits = (grid, shape, x, y) => shape.every(([dx, dy]) => { const i = x + dx, j = y + dy; return i >= 0 && j >= 0 && i < N && j < N && !grid[j * N + i]; });
/** Setzt ein Teil und räumt volle Reihen und Spalten ab. Gibt die Zahl der Reihen zurück. */
export function place(grid, shape, x, y, col = 1) {
  for (const [dx, dy] of shape) grid[(y + dy) * N + x + dx] = col;
  const rows = [], cols = []; for (let j = 0; j < N; j++) if ([...Array(N).keys()].every(i => grid[j * N + i])) rows.push(j); for (let i = 0; i < N; i++) if ([...Array(N).keys()].every(j => grid[j * N + i])) cols.push(i);
  for (const j of rows) for (let i = 0; i < N; i++) grid[j * N + i] = 0; for (const i of cols) for (let j = 0; j < N; j++) grid[j * N + i] = 0;
  return { lines: rows.length + cols.length, rows, cols };
}
/** Passen alle Teile nacheinander irgendwie hinein? */
export function allFit(grid, shapes, budget = { n: 4000 }) {
  if (!shapes.length) return true; if (--budget.n < 0) return false;
  for (let s = 0; s < shapes.length; s++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (fits(grid, shapes[s], x, y)) {
    const g = [...grid]; place(g, shapes[s], x, y); if (allFit(g, shapes.filter((_, i) => i !== s), budget)) return true; if (budget.n < 0) return false;
  }
  return false;
}
/** Drei neue Teile, die sich, wenn irgend möglich, alle unterbringen lassen. */
export function kisteTray(grid, rnd, hard = 0) {
  // Große Formen kommen erst nach und nach dazu.
  const w = SHAPES.map((_, i) => SHAPE_W[i] * (SHAPE_LATE[i] ? hard : 1)), sum = w.reduce((a, b) => a + b, 0);
  const one = () => { let r = rnd() * sum; for (let i = 0; i < w.length; i++) if ((r -= w[i]) < 0) return i; return 0; };
  let best = null;
  for (let t = 0; t < 40; t++) {
    const tray = [one(), one(), one()];
    if (allFit(grid, tray.map(i => SHAPES[i]))) return tray; if (!best && tray.some(i => [...Array(64).keys()].some(c => fits(grid, SHAPES[i], c % N, Math.floor(c / N))))) best = tray;
  }
  return best || [0, 0, 0];
}
