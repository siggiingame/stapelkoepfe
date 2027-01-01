// Capy-Schach nach den offiziellen Regeln: Rochade, En passant, Umwandlung, Matt, Patt und alle Arten von Remis.
//
// Feld 0 ist a1, Feld 7 ist h1, Feld 63 ist h8. 1 Bauer, 2 Springer, 3 Läufer, 4 Turm, 5 Dame, 6 König.
// Weiß steht mit Plus im Feld, Schwarz mit Minus. Wer anfängt, hat Weiß.
// Ein Zug ist eine Zahl: Startfeld + 64 × Zielfeld + 4096 × Umwandlung.

import { ASK, CLAIM, YES, NO, base, int, leave, mayAsk, offers, ranking, seenBefore, special, talk } from './basis.js';

const JUMP = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]], DIAG = [[1, 1], [1, -1], [-1, -1], [-1, 1]], LINE = [[1, 0], [0, 1], [-1, 0], [0, -1]], ALL = [...DIAG, ...LINE];
const on = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8;
export const code = (from, to, promo = 0) => from + to * 64 + promo * 4096;
export const parts = m => ({ from: m & 63, to: m >> 6 & 63, promo: m >> 12 });
export const START = [4, 2, 3, 5, 6, 3, 2, 4, 1, 1, 1, 1, 1, 1, 1, 1, ...Array(32).fill(0), -1, -1, -1, -1, -1, -1, -1, -1, -4, -2, -3, -5, -6, -3, -2, -4];
/** Welche Farbe hat ein Platz? 1 Weiß, -1 Schwarz. */
export const colorOf = (st, seat) => seat === st.white ? 1 : -1;
export const seatOf = (st, w) => w > 0 ? st.white : 1 - st.white;

/** Greift eine Farbe dieses Feld an? */
export function hits(b, at, by) {
  const f = at & 7, r = at >> 3; for (const d of [-1, 1]) if (on(f + d, r - by) && b[(r - by) * 8 + f + d] === by) return true;
  for (const [x, y] of JUMP) if (on(f + x, r + y) && b[(r + y) * 8 + f + x] === 2 * by) return true;
  for (const [x, y] of ALL) for (let i = 1; on(f + x * i, r + y * i); i++) { const t = b[(r + y * i) * 8 + f + x * i] * by; if (!t) continue; if (t === 5 || t === 6 && i === 1 || t === (x && y ? 3 : 4)) return true; break; }
  return false;
}
/** Führt einen Zug auf dem Brett aus und sagt, was dabei geschah. */
function put(b, m, ep) {
  const { from, to, promo } = parts(m), p = b[from], w = Math.sign(p); let cap = null, rook = null; if (b[to]) cap = { at: to, p: b[to] };
  if (Math.abs(p) === 1 && to === ep && !cap && (from & 7) !== (to & 7)) { const at = to - 8 * w; cap = { at, p: b[at], ep: true }; b[at] = 0; }
  b[to] = promo ? promo * w : p; b[from] = 0;
  if (Math.abs(p) === 6 && Math.abs(to - from) === 2) { const a = to > from ? from + 3 : from - 4, z = (from + to) / 2; b[z] = b[a]; b[a] = 0; rook = { from: a, to: z }; }
  return { cap, rook };
}
/** Alle Züge nach der Gangart, noch ohne Blick auf den eigenen König. */
function rough(st, w) {
  const { b, ep } = st, out = [];
  for (let from = 0; from < 64; from++) {
    const p = b[from] * w, f = from & 7, r = from >> 3; if (p <= 0) continue;
    if (p === 1) {
      const up = r + w, end = up === (w > 0 ? 7 : 0), push = to => { if (end) for (const q of [5, 4, 3, 2]) out.push(code(from, to, q)); else out.push(code(from, to)); }; if (up < 0 || up > 7) continue;
      if (!b[up * 8 + f]) { push(up * 8 + f); if (r === (w > 0 ? 1 : 6) && !b[(up + w) * 8 + f]) out.push(code(from, (up + w) * 8 + f)); }
      for (const d of [-1, 1]) if (on(f + d, up)) { const to = up * 8 + f + d; if (b[to] * w < 0 || to === ep) push(to); } continue;
    }
    const far = p === 3 || p === 4 || p === 5; for (const [x, y] of p === 2 ? JUMP : p === 3 ? DIAG : p === 4 ? LINE : ALL) for (let i = 1; on(f + x * i, r + y * i); i++) { const to = (r + y * i) * 8 + f + x * i; if (b[to] * w > 0) break; out.push(code(from, to)); if (b[to] || !far) break; }
    // Rochade: König und Turm waren noch nie weg, dazwischen ist frei, und der König kommt nirgends an einem Angriff vorbei.
    if (p === 6) { const [short, long] = w > 0 ? [1, 2] : [4, 8], safe = at => !hits(b, at, -w); if (st.castle & short && !b[from + 1] && !b[from + 2] && safe(from) && safe(from + 1)) out.push(code(from, from + 2)); if (st.castle & long && !b[from - 1] && !b[from - 2] && !b[from - 3] && safe(from) && safe(from - 1)) out.push(code(from, from - 2)); }
  }
  return out;
}
/** Alle erlaubten Züge einer Farbe: jeden ausprobieren, nachsehen, ob der eigene König sicher steht, und wieder zurücknehmen. */
export function legal(st, w = colorOf(st, st.turn)) {
  const b = st.b.slice(), king = b.indexOf(6 * w);
  return rough(st, w).filter(m => {
    const { from, to } = parts(m), p = b[from], { cap, rook } = put(b, m, st.ep), safe = !hits(b, from === king ? to : king, -w);
    b[to] = 0; b[from] = p; if (cap) b[cap.at] = cap.p; if (rook) { b[rook.from] = b[rook.to]; b[rook.to] = 0; } return safe;
  });
}
const inCheck = (st, w) => hits(st.b, st.b.indexOf(6 * w), -w);

/** Reicht das Material für niemanden mehr zum Matt? Nur Könige, dazu ein Springer oder Läufer, oder nur gleichfarbige Läufer. */
export function dead(b) {
  const rest = []; for (let i = 0; i < 64; i++) { const p = Math.abs(b[i]); if (p && p !== 6) rest.push([p, (i + (i >> 3)) % 2]); }
  if (rest.some(([p]) => p !== 2 && p !== 3)) return false; return rest.length < 2 || rest.every(([p, tone]) => p === 3 && tone === rest[0][1]);
}
/** Zwei Stellungen sind gleich, wenn auch dieselben Züge möglich sind. Darum zählen Rochade-Rechte und ein mögliches En passant mit. */
const keyOf = (st, w, list) => st.b.map(p => 'kdtlsb.BSLTDK'[p + 6]).join('') + (w > 0 ? 'w' : 's') + st.castle + (st.ep >= 0 && list.some(m => (m >> 6 & 63) === st.ep && st.b[m & 63] === w) ? `e${st.ep}` : '');
/** Darf man Remis fordern? Dreimal dieselbe Stellung oder fünfzig Züge ohne Bauernzug und Schlagen. */
export const claimable = st => st.over || st.offer >= 0 ? '' : st.times >= 3 ? 'dreimal' : st.half >= 100 ? 'fuenfzig' : '';

/** Aufgeben verliert. Nur wer allein noch einen König hat, kann nie matt setzen: Dann ist es nach den offiziellen Regeln Remis. */
function resign(st, seat) { if (st.over || st.out.includes(seat)) return; leave(st, seat); const w = colorOf(st, st.winner); if (!st.b.some(p => p * w > 0 && p !== 6 * w)) { st.winner = -1; st.draw = true; st.why = 'material'; } }

export const schach = {
  id: 'schach', name: 'Capy-Schach', min: 2, max: 2, parked: true,
  start(n, first) { const st = { ...base(first), ...offers(), white: first % 2, b: START.slice(), castle: 15, ep: -1, half: 0, times: 1, reps: {}, check: false, last: null, lost: [] }; seenBefore(st, keyOf(st, 1, []), true); return st; },
  ok: m => int(m, 24576) || special(m),
  moves(st) { if (st.over) return []; if (st.offer >= 0) return [YES, NO]; const out = legal(st); if (mayAsk(st)) out.push(ASK); if (claimable(st)) out.push(CLAIM); return out; },
  apply(st, seat, m) {
    if (st.over || seat !== st.turn || !schach.ok(m)) return false;
    if (m === CLAIM) { const why = claimable(st); if (!why) return false; st.over = st.draw = true; st.why = why; st.ply++; st.ev = [{ k: 'einig', seat, why }]; return true; }
    if (special(m)) return talk(st, seat, m); if (st.offer >= 0) return false; const w = colorOf(st, seat); if (!legal(st, w).includes(m)) return false;
    const { from, to, promo } = parts(m), p = st.b[from], { cap, rook } = put(st.b, m, st.ep), kind = Math.abs(p); st.ply++; st.real++; if (cap) st.lost.push(cap.p);
    // Wer König oder Turm bewegt, verliert das Recht zur Rochade, ebenso, wessen Turm geschlagen wird.
    const had = st.castle; for (const [at, bits] of [[4, 3], [60, 12], [7, 1], [0, 2], [63, 4], [56, 8]]) if (from === at || to === at) st.castle &= ~bits;
    st.ep = kind === 1 && Math.abs(to - from) === 16 ? (from + to) / 2 : -1; st.half = kind === 1 || cap ? 0 : st.half + 1; st.turn = 1 - seat;
    const list = legal(st, -w); st.check = inCheck(st, -w); st.last = { from, to, p, promo, cap: cap?.p || 0, rook: rook ? rook.to > rook.from ? 'lang' : 'kurz' : '', check: st.check }; st.ev = [{ k: 'zieh', seat, from, to, p, promo, cap, rook, check: st.check }];
    st.times = seenBefore(st, keyOf(st, -w, list), kind === 1 || !!cap || had !== st.castle);
    if (!list.length) { st.over = true; if (st.check) { st.winner = seat; st.why = 'matt'; } else { st.draw = true; st.why = 'patt'; } }
    else if (dead(st.b) || st.times >= 5 || st.half >= 150) { st.over = st.draw = true; st.why = dead(st.b) ? 'material' : st.times >= 5 ? 'fuenfmal' : 'fuenfundsiebzig'; }
    return true;
  },
  leave: resign, ranking,
};
