// Capy-Wiesenklau: 7 mal 7 Pfosten, dazwischen Platz für 84 Zäune und 36 Wiesen. Wer eine Wiese umzäunt, bekommt sie
// und ist noch einmal dran. Zaun 0 bis 41 liegt waagerecht (Reihe × 6 + Spalte), 42 bis 83 steht senkrecht (Reihe × 7 + Spalte).

import { base, int, leave, ranking } from './basis.js';

export const DOTS = 7, SIDE = DOTS - 1, FENCES = 2 * DOTS * SIDE, FIELDS = SIDE * SIDE, UP = DOTS * SIDE;
/** Die vier Zäune um eine Wiese: oben, unten, links, rechts. */
export const around = i => { const r = Math.floor(i / SIDE), c = i % SIDE; return [r * SIDE + c, (r + 1) * SIDE + c, UP + r * DOTS + c, UP + r * DOTS + c + 1]; };
const TOUCH = Array.from({ length: FENCES }, () => []); for (let i = 0; i < FIELDS; i++) for (const e of around(i)) TOUCH[e].push(i);
/** Von welchem Pfosten zu welchem geht ein Zaun? */
export const ends = e => { const up = e >= UP, k = up ? e - UP : e, w = up ? DOTS : SIDE, r = Math.floor(k / w), c = k % w; return up ? [r * DOTS + c, (r + 1) * DOTS + c] : [r * DOTS + c, r * DOTS + c + 1]; };
export const wiese = {
  id: 'wiese', name: 'Capy-Wiesenklau', min: 2, max: 2, parked: true,
  start: (n, first) => ({ ...base(first), fence: Array(FENCES).fill(-1), field: Array(FIELDS).fill(-1), score: [0, 0], last: -1 }),
  ok: m => int(m, FENCES),
  moves: st => st.over ? [] : st.fence.flatMap((q, i) => q < 0 ? [i] : []),
  apply(st, seat, m) {
    if (st.over || seat !== st.turn || !int(m, FENCES) || st.fence[m] >= 0) return false; st.fence[m] = seat; st.last = m; st.ply++; st.real++; st.ev = [{ k: 'zaun', seat, i: m }];
    const won = TOUCH[m].filter(i => around(i).every(e => st.fence[e] >= 0)); for (const i of won) { st.field[i] = seat; st.score[seat]++; } if (won.length) st.ev.push({ k: 'wiese', seat, list: won });
    if (st.score[0] + st.score[1] === FIELDS) { st.over = true; st.why = 'fertig'; if (st.score[0] === st.score[1]) st.draw = true; else st.winner = st.score[0] > st.score[1] ? 0 : 1; } else if (!won.length) st.turn = 1 - seat; return true;
  },
  leave, ranking,
};
