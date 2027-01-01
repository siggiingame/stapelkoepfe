// Capy-Dame nach deutschen Regeln auf 8 mal 8 Feldern.
//
// Steine ziehen und schlagen schräg nach vorn. Wer schlagen kann, muss schlagen, darf sich aber aussuchen, womit.
// Eine Schlagfolge wird zu Ende gesprungen, erst danach verschwinden die geschlagenen Steine. Auf der letzten Reihe
// wird ein Stein zur Dame, damit endet der Zug. Die Dame zieht und schlägt in alle Richtungen, so weit frei ist.
// Feld 0 ist links unten und dunkel. 1 Stein, 2 Dame, Plus gehört dem, der anfängt. Jeder Sprung ist ein eigener Zug:
// Startfeld + 64 × Zielfeld. Solange die Schlagfolge läuft, bleibt derselbe dran.

import { ASK, YES, NO, base, int, leave, mayAsk, offers, ranking, seenBefore, special, talk } from './basis.js';

const on = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8, SIDE = [-1, 1];
export const colorOf = (st, seat) => seat === st.white ? 1 : -1;
export const seatOf = (st, w) => w > 0 ? st.white : 1 - st.white;
/** So viele Züge jeder Seite nur mit Damen und ohne Schlagen, dann ist es unentschieden. */
export const QUIET = 25;

/** Alle Sprünge von einem Feld aus: [Zielfeld, geschlagenes Feld]. Schon übersprungene Steine sperren den Weg. */
export function jumps(st, at) {
  const { b, taken } = st, p = b[at], w = Math.sign(p), f = at & 7, r = at >> 3, out = [];
  if (Math.abs(p) === 1) { for (const x of SIDE) if (on(f + 2 * x, r + 2 * w)) { const over = (r + w) * 8 + f + x, to = (r + 2 * w) * 8 + f + 2 * x; if (b[over] * w < 0 && !taken.includes(over) && !b[to]) out.push([to, over]); } return out; }
  for (const x of SIDE) for (const y of SIDE) { let over = -1; for (let i = 1; on(f + x * i, r + y * i); i++) { const q = (r + y * i) * 8 + f + x * i; if (!b[q]) { if (over >= 0) out.push([q, over]); continue; } if (over >= 0 || b[q] * w > 0 || taken.includes(q)) break; over = q; } }
  return out;
}
/** Einfache Schritte ohne Schlagen. */
function steps(st, at) {
  const { b } = st, p = b[at], w = Math.sign(p), f = at & 7, r = at >> 3, out = [];
  for (const x of SIDE) for (const y of Math.abs(p) === 1 ? [w] : SIDE) for (let i = 1; on(f + x * i, r + y * i); i++) { const to = (r + y * i) * 8 + f + x * i; if (b[to]) break; out.push(to); if (Math.abs(p) === 1) break; }
  return out;
}
/** Alle erlaubten Züge dessen, der dran ist. */
export function legal(st) {
  const w = colorOf(st, st.turn), mine = st.chain >= 0 ? [st.chain] : st.b.flatMap((p, i) => p * w > 0 ? [i] : []), hit = mine.flatMap(at => jumps(st, at).map(([to]) => at + to * 64));
  return hit.length || st.chain >= 0 ? hit : mine.flatMap(at => steps(st, at).map(to => at + to * 64));
}
const keyOf = st => st.b.map(p => 'Dd.bB'[p + 2]).join('') + st.turn;
const START = Array.from({ length: 64 }, (_, i) => { const r = i >> 3; return ((i & 7) + r) % 2 ? 0 : r < 3 ? 1 : r > 4 ? -1 : 0; });

export const dame = {
  id: 'dame', name: 'Capy-Dame', min: 2, max: 2, parked: true,
  start(n, first) { const st = { ...base(first), ...offers(), white: first % 2, b: START.slice(), chain: -1, taken: [], quiet: 0, times: 1, reps: {}, last: null }; seenBefore(st, keyOf(st), true); return st; },
  ok: m => int(m, 4096) || m === ASK || m === YES || m === NO,
  moves(st) { if (st.over) return []; if (st.offer >= 0) return [YES, NO]; const out = legal(st); if (st.chain < 0 && mayAsk(st)) out.push(ASK); return out; },
  apply(st, seat, m) {
    if (st.over || seat !== st.turn || !dame.ok(m)) return false; if (special(m)) return st.chain < 0 && talk(st, seat, m); if (st.offer >= 0 || !legal(st).includes(m)) return false;
    const from = m & 63, to = m >> 6, p = st.b[from], w = Math.sign(p), cap = jumps(st, from).find(([q]) => q === to)?.[1] ?? -1, chained = st.chain >= 0, crown = Math.abs(p) === 1 && to >> 3 === (w > 0 ? 7 : 0);
    st.b[to] = crown ? 2 * w : p; st.b[from] = 0; if (cap >= 0) st.taken.push(cap); st.ply++; st.last = { from: chained ? st.last.from : from, to, path: [...(chained ? st.last.path : [from]), to] };
    st.ev = [{ k: 'zieh', seat, from, to, p, cap, crown }]; if (cap >= 0 && !crown && jumps(st, to).length) { st.chain = to; return true; }
    if (st.taken.length) st.ev.push({ k: 'weggeschnappt', seat, list: st.taken.map(at => ({ at, p: st.b[at] })) }); for (const at of st.taken) st.b[at] = 0;
    const calm = Math.abs(p) === 2 && !st.taken.length; st.quiet = calm ? st.quiet + 1 : 0; st.chain = -1; st.taken = []; st.real++; st.turn = 1 - seat; st.times = seenBefore(st, keyOf(st), !calm);
    if (!legal(st).length) { st.over = true; st.winner = seat; st.why = st.b.some(q => q * w < 0) ? 'fest' : 'leer'; } else if (st.times >= 3 || st.quiet >= 2 * QUIET) { st.over = st.draw = true; st.why = st.times >= 3 ? 'dreimal' : 'ruhig'; }
    return true;
  },
  leave, ranking,
};
