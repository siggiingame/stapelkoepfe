// Capy-Viererreihe: 7 Spalten, 6 Reihen, vier in einer Linie gewinnen. Feld = Reihe × 7 + Spalte, Reihe 0 liegt unten.

import { base, int, leave, ranking } from './basis.js';

export const COLS = 7, ROWS = 6;
/** Alle Felder, die mit diesem Stein eine Linie aus mindestens vier bilden. */
export function lines(cells, at) {
  const who = cells[at], c = at % COLS, r = Math.floor(at / COLS), out = new Set(), on = (x, y) => x >= 0 && x < COLS && y >= 0 && y < ROWS && cells[y * COLS + x] === who;
  for (const [x, y] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const row = [at]; for (let i = 1; on(c + x * i, r + y * i); i++) row.push((r + y * i) * COLS + c + x * i); for (let i = 1; on(c - x * i, r - y * i); i++) row.unshift((r - y * i) * COLS + c - x * i); if (row.length >= 4) row.forEach(i => out.add(i)); }
  return [...out];
}
export const vier = {
  id: 'vier', name: 'Capy-Viererreihe', min: 2, max: 2, parked: true,
  start: (n, first) => ({ ...base(first), cells: Array(COLS * ROWS).fill(-1), line: null, last: -1 }),
  ok: m => int(m, COLS),
  moves: st => st.over ? [] : [...Array(COLS).keys()].filter(c => st.cells[(ROWS - 1) * COLS + c] < 0),
  apply(st, seat, m) {
    if (st.over || seat !== st.turn || !int(m, COLS)) return false; let r = 0; while (r < ROWS && st.cells[r * COLS + m] >= 0) r++; if (r === ROWS) return false;
    const at = r * COLS + m; st.cells[at] = seat; st.last = at; st.ply++; st.real++; st.ev = [{ k: 'fall', seat, c: m, r }]; const line = lines(st.cells, at);
    if (line.length) { st.line = line; st.winner = seat; st.over = true; st.why = 'reihe'; } else if (st.cells.every(x => x >= 0)) { st.over = st.draw = true; st.why = 'voll'; } else st.turn = 1 - seat; return true;
  },
  leave, ranking,
};
