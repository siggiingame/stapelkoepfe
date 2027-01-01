import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { RULES, LEVEL, since } from '../js/mp/rules.js';
import { Table, blankSheet, cleanSheet } from '../js/mp/table.js';
import { seeded } from '../js/mp/rng.js';
import { sha } from '../js/mp/sha.js';
import { ASK, YES, NO, CLAIM, copy } from '../js/mp/regeln/basis.js';
import { code, dead, legal } from '../js/mp/regeln/schach.js';
import { lines } from '../js/mp/regeln/vier.js';
import { around, ends } from '../js/mp/regeln/wiese.js';
import { locks, salt, shuffle } from '../js/mp/regeln/siegel.js';
import { CELLS, FLEET, HIT, NONE, SUNK, SURE, WATER, cellsOf, chart, near, scatter } from '../js/mp/regeln/schiffe.js';

const { schach, memory, vier, schiffe, dame, wiese } = RULES, NEW = ['schach', 'memory', 'vier', 'schiffe', 'dame', 'wiese'];
const same = (a, b, what) => assert.deepEqual({ ...a, ev: 0 }, { ...b, ev: 0 }, what);
/** Spielt Züge für den, der dran ist. */
const go = (g, st, ...moves) => { for (const m of moves) assert.ok(g.apply(st, st.turn, m), `Zug ${m} bei ${st.ply}`); return st; };
/** Ein Zug, der nicht geht, darf auch nichts verändern. */
const never = (g, st, m, seat = st.turn, what = String(m)) => { const was = JSON.stringify(st); assert.equal(g.apply(st, seat, m), false, what); assert.equal(JSON.stringify(st), was, `${what} hat den Stand verändert`); };
const pick = (r, list) => list[Math.floor(r() * list.length)];

/* ---------- Schach ---------- */

const sq = s => s.charCodeAt(0) - 97 + (s[1] - 1) * 8, mv = s => code(sq(s), sq(s.slice(2)), { n: 2, b: 3, r: 4, q: 5, k: 6, p: 1 }[s[4]] || 0);
/** Baut eine Stellung. Platz 0 hat Weiß. */
function fen(text) {
  const [rows, w, cast = '-', ep = '-', half = 0] = text.split(' '), st = schach.start(2, 0); st.b.fill(0); st.real = 10;
  rows.split('/').forEach((row, i) => { let f = 0; for (const c of row) if (c > '0' && c < '9') f += Number(c); else { st.b[(7 - i) * 8 + f++] = (' pnbrqk'.indexOf(c.toLowerCase())) * (c < 'a' ? 1 : -1); } });
  st.turn = w === 'w' ? 0 : 1; st.castle = [...'KQkq'].reduce((n, c, i) => n + (cast.includes(c) ? 1 << i : 0), 0); st.ep = ep === '-' ? -1 : sq(ep); st.half = Number(half); return st;
}
const can = (st, m) => schach.moves(st).includes(mv(m)), chess = (st, text) => go(schach, st, ...text.split(' ').map(mv));
const count = (g, st, depth) => { const l = g.moves(st).filter(m => m < ASK); if (depth < 2) return l.length; let n = 0; for (const m of l) { const q = copy(st); g.apply(q, q.turn, m); n += count(g, q, depth - 1); } return n; };

test('Schach: Zugzahlen stimmen mit den bekannten Werten überein', () => {
  for (const [f, ...want] of [['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq', 20, 400], ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq', 48, 2039], ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w -', 14, 191, 2812], ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq', 6, 264], ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ', 44, 1486]])
    want.forEach((n, i) => assert.equal(count(schach, fen(f), i + 1), n, `${f} Tiefe ${i + 1}`));
});
test('Schach: Rochade und alle Verbote', () => {
  for (const [f, k, l, why] of [['r3k2r/8/8/8/8/8/8/R3K2R w KQkq', true, true, 'frei'], ['4k3/8/8/8/8/8/8/R3K2R w -', false, false, 'ohne Recht'], ['4r1k1/8/8/8/8/8/8/R3K2R w KQ', false, false, 'im Schach'], ['5rk1/8/8/8/8/8/8/R3K2R w KQ', false, true, 'über Angriff'],
    ['6rk/8/8/8/8/8/8/R3K2R w KQ', false, true, 'Ziel angegriffen'], ['2r3k1/8/8/8/8/8/8/R3K2R w KQ', true, false, 'Ziel lang angegriffen'], ['1r4k1/8/8/8/8/8/8/R3K2R w KQ', true, true, 'nur b1 angegriffen'], ['6k1/8/8/8/8/8/8/RN2K2R w KQ', true, false, 'Springer im Weg']]) { const st = fen(f); assert.equal(can(st, 'e1g1'), k, `kurz ${why}`); assert.equal(can(st, 'e1c1'), l, `lang ${why}`); }
  let st = chess(fen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq'), 'e1g1'); assert.equal(st.b[sq('f1')], 4); assert.equal(st.b[sq('h1')], 0); assert.equal(st.last.rook, 'kurz'); chess(st, 'e8c8'); assert.equal(st.b[sq('d8')], -4); assert.equal(st.castle, 0);
  st = chess(fen('r3k2r/7p/8/8/8/8/7P/R3K2R w KQkq'), 'h1g1 h7h6 g1h1 h6h5'); assert.ok(!can(st, 'e1g1') && can(st, 'e1c1'), 'Turm war weg');
  st = chess(fen('r3k2r/8/8/8/8/8/6B1/4K3 w kq'), 'g2a8'); assert.ok(!can(st, 'e8c8'), 'Turm geschlagen'); 
});
test('Schach: En passant nur sofort und nicht, wenn der König dann im Schach steht', () => {
  let st = chess(schach.start(2, 0), 'e2e4 a7a6 e4e5 d7d5'); assert.ok(can(st, 'e5d6')); const later = chess(copy(st), 'a2a3 a6a5'); assert.ok(!can(later, 'e5d6')); chess(st, 'e5d6'); assert.equal(st.b[sq('d5')], 0); assert.deepEqual(st.lost, [-1]);
  st = fen('8/8/8/KPp4r/8/8/8/7k w - c6'); assert.ok(!can(st, 'b5c6')); assert.ok(can(st, 'b5b6'));
});
test('Schach: Umwandlung in Dame, Turm, Läufer, Springer', () => {
  for (const [c, p] of [['q', 5], ['r', 4], ['b', 3], ['n', 2]]) { const st = chess(fen('8/P6k/8/8/8/8/7P/K7 w -'), `a7a8${c}`); assert.equal(st.b[56], p); }
  const st = fen('1r5k/P7/8/8/8/8/8/K7 w -'); for (const m of ['a7a8', 'a7a8k', 'a7a8p', 'a7b8']) never(schach, st, mv(m)); chess(st, 'a7b8q'); assert.equal(st.b[57], 5); assert.ok(st.check);
  assert.equal(chess(fen('8/P6k/8/8/8/8/8/K7 w -'), 'a7a8n').why, 'material');
});
test('Schach: Matt, Patt, tote Stellung', () => {
  let st = chess(schach.start(2, 0), 'f2f3 e7e5 g2g4 d8h4'); assert.ok(st.over && !st.draw); assert.deepEqual([st.winner, st.why], [1, 'matt']); never(schach, st, mv('e2e4'), 0); assert.deepEqual(schach.moves(st), []);
  st = chess(schach.start(2, 1), 'e2e4 e7e5 d1h5 b8c6 f1c4 g8f6 h5f7'); assert.deepEqual([st.winner, st.why], [1, 'matt'], 'Platz 1 hat Weiß');
  st = chess(fen('7k/8/8/6Q1/8/8/8/K7 w -'), 'g5g6'); assert.deepEqual([st.draw, st.winner, st.why], [true, -1, 'patt']);
  st = chess(fen('8/8/8/3k4/8/8/1p6/K1B5 w -'), 'c1b2'); assert.deepEqual([st.draw, st.why], [true, 'material']);
  for (const [f, want] of [['k7/8/8/8/8/8/8/K7', true], ['k7/8/8/8/8/8/8/KN6', true], ['k7/8/8/8/8/8/8/KB6', true], ['kb6/8/8/8/8/8/8/K1B5', true], ['kb6/8/8/8/8/8/8/KB6', false], ['kn6/8/8/8/8/8/8/KN6', false], ['k7/8/8/8/8/8/8/KNN5', false], ['kn6/8/8/8/8/8/8/KB6', false], ['k7/8/8/8/8/8/8/KR6', false], ['k7/8/8/8/8/8/P7/K7', false], ['k7/8/8/8/8/8/8/KQ6', false]]) assert.equal(dead(fen(`${f} w -`).b), want, f);
});
test('Schach: Remis bei Wiederholung und nach fünfzig Zügen', () => {
  const round = 'g1f3 g8f6 f3g1 f6g8', st = chess(schach.start(2, 0), round); never(schach, st, CLAIM); chess(st, round); assert.ok(schach.moves(st).includes(CLAIM)); assert.ok(!st.over, 'dreimal nur auf Forderung');
  const a = go(schach, copy(st), CLAIM); assert.deepEqual([a.draw, a.why], [true, 'dreimal']); chess(st, round); assert.ok(!st.over); chess(st, round); assert.deepEqual([st.draw, st.why], [true, 'fuenfmal']);
  const b = chess(fen('r3k3/p7/8/8/8/8/P7/R3K3 w Qq'), 'a1b1 a8b8 b1a1 b8a8 a1b1 a8b8 b1a1 b8a8'); assert.equal(b.times, 2, 'andere Rochade-Rechte sind eine andere Stellung'); chess(b, 'a1b1 a8b8 b1a1 b8a8'); assert.equal(b.times, 3);
  const loop = 'a2a4 e8e7 e1e2 e7e8 e2e1'; assert.equal(chess(fen('4k3/8/8/8/1p6/8/P7/4K3 w -'), loop).times, 1, 'En passant war möglich'); assert.equal(chess(fen('4k3/7p/8/8/8/8/P7/4K3 w -'), loop).times, 2);
  const f = fen('4k3/8/8/8/8/8/8/R3K3 w - - 99'); never(schach, f, CLAIM); chess(f, 'a1a2'); assert.ok(!f.over); go(schach, f, CLAIM); assert.equal(f.why, 'fuenfzig');
  assert.equal(chess(fen('4k3/8/8/8/8/8/8/R3K3 w - - 149'), 'a1a2').why, 'fuenfundsiebzig'); const m = chess(fen('7k/8/6K1/8/8/8/8/R7 w - - 149'), 'a1a8'); assert.deepEqual([m.why, m.winner], ['matt', 0], 'Matt geht vor');
});
test('Remis anbieten: annehmen, ablehnen, Sperre', () => {
  const st = schach.start(2, 0); never(schach, st, ASK); chess(st, 'e2e4'); never(schach, st, ASK); chess(st, 'e7e5'); for (const m of [YES, NO]) never(schach, st, m); go(schach, st, ASK); assert.deepEqual([st.offer, st.turn], [0, 1]); assert.deepEqual(schach.moves(st), [YES, NO]); never(schach, st, mv('g8f6')); never(schach, st, YES, 0); never(schach, st, ASK);
  const yes = go(schach, copy(st), YES); assert.deepEqual([yes.draw, yes.winner, yes.why], [true, -1, 'einig']); go(schach, st, NO); assert.deepEqual([st.offer, st.turn, st.real], [-1, 0, 2]); never(schach, st, ASK); chess(st, 'g1f3 b8c6'); never(schach, st, ASK);
  go(schach, copy(chess(copy(st), 'f1c4')), ASK); chess(st, 'f1c4 g8f6 d2d3 d7d6 c1g5 c8g4'); never(schach, st, ASK, 0, 'erst nach fünf eigenen Zügen'); chess(st, 'b1c3 d8d7'); go(schach, st, ASK);
  const d = dame.start(2, 0); never(dame, d, ASK); go(dame, d, dame.moves(d)[0]); go(dame, d, dame.moves(d)[0]); never(dame, d, CLAIM); go(dame, d, ASK); assert.deepEqual(dame.moves(d), [YES, NO]); assert.equal(go(dame, d, YES).why, 'einig');
});
test('Aufgeben verliert, gegen einen einzelnen König ist es im Schach unentschieden', () => {
  for (const id of NEW) { const g = RULES[id], st = g.start(2, 0); g.leave(st, 1); assert.deepEqual([st.over, st.winner, st.why, st.out], [true, 0, 'aufgabe', [1]], id); assert.deepEqual(g.ranking(st), [0, 1]); g.leave(st, 0); assert.equal(st.winner, 0); assert.deepEqual(g.moves(st), []); }
  const st = fen('k7/8/8/8/8/8/8/KQ6 w -'); schach.leave(st, 0); assert.deepEqual([st.draw, st.winner, st.why], [true, -1, 'material']); const q = fen('k7/8/8/8/8/8/8/KQ6 w -'); schach.leave(q, 1); assert.deepEqual([q.draw, q.winner], [false, 0]);
});

/* ---------- Dame ---------- */

/** Stellung aus { Feld: Stein }. */
const board = (men, turn = 0) => { const st = dame.start(2, 0); st.b.fill(0); for (const [k, p] of Object.entries(men)) st.b[sq(k)] = p; st.turn = turn; return st; };
const dm = s => sq(s) + sq(s.slice(2)) * 64, list = st => dame.moves(st).filter(m => m < ASK).sort((a, b) => a - b), want = (...m) => m.map(dm).sort((a, b) => a - b), drag = (st, text) => go(dame, st, ...text.split(' ').map(dm));

test('Dame: Zugzahlen', () => { [7, 49, 302, 1469, 7361].forEach((n, i) => { const walk = (st, d) => { if (!d) return 1; let k = 0; for (const m of list(st)) { const q = copy(st); dame.apply(q, q.turn, m); k += walk(q, q.chain >= 0 ? d : d - 1); } return k; }; assert.equal(walk(dame.start(2, 0), i + 1), n, `Tiefe ${i + 1}`); }); });
test('Dame: Schlagpflicht, nur vorwärts, freie Wahl, Schlagfolge zu Ende', () => {
  assert.deepEqual(list(board({ c3: 1, h2: 1, d4: -1, h8: -1 })), want('c3e5'), 'wer schlagen kann, muss'); assert.deepEqual(list(board({ c5: 1, d4: -1, h8: -1 })), want('c5b6', 'c5d6'), 'Steine schlagen nicht zurück');
  const st = board({ c3: 1, b4: -1, d4: -1, f6: -1, h8: -1 }); assert.deepEqual(list(st), want('c3a5', 'c3e5'), 'auch die kürzere Folge ist erlaubt'); const short = drag(copy(st), 'c3a5'); assert.equal(short.turn, 1);
  drag(st, 'c3e5'); assert.deepEqual([st.turn, st.chain, st.real], [0, sq('e5'), 0]); assert.equal(st.b[sq('d4')], -1, 'liegt noch'); assert.deepEqual(dame.moves(st), want('e5g7')); never(dame, st, ASK); never(dame, st, dm('e5d6')); drag(st, 'e5g7'); assert.deepEqual([st.turn, st.chain, st.real, st.b[sq('d4')], st.b[sq('f6')]], [1, -1, 1, 0, 0]); assert.deepEqual(st.last.path, ['c3', 'e5', 'g7'].map(sq)); assert.equal(st.ev.at(-1).k, 'weggeschnappt');
});
test('Dame: Beförderung beendet den Zug, auch beim Schlagen', () => {
  const st = drag(board({ d6: 1, e7: -1, g7: -1, a7: -1 }), 'd6f8'); assert.equal(st.b[sq('f8')], 2); assert.equal(st.turn, 1); assert.equal(st.b[sq('g7')], -1); assert.ok(st.ev[0].crown);
  const b = drag(board({ c3: -1, h8: 2 }, 1), 'c3b2'); assert.equal(b.turn, 0);
});
test('Dame: die Dame fliegt und überspringt keinen Stein zweimal', () => {
  assert.equal(list(board({ a1: 2, a7: -1 })).length, 7); assert.deepEqual(list(board({ a1: 2, d4: -1, a7: -1 })), want('a1e5', 'a1f6', 'a1g7', 'a1h8')); assert.ok(!list(board({ a1: 2, d4: -1, e5: -1, a7: -1 })).some(m => m >> 6 > sq('d4')), 'zwei hintereinander sperren');
  const st = board({ c3: 2, d4: -1, d6: -1, b6: -1, b4: -1, h8: -1 }); drag(st, 'c3e5 e5c7 c7a5 a5c3'); assert.deepEqual([st.turn, st.chain], [1, -1], 'd4 darf nicht noch einmal'); assert.deepEqual(st.b.flatMap((p, i) => p ? [i] : []), [sq('c3'), sq('h8')]);
});
test('Dame: gewonnen ohne Steine oder ohne Züge, Remis bei Wiederholung und Ruhe', () => {
  let st = drag(board({ c3: 1, d4: -1 }), 'c3e5'); assert.deepEqual([st.winner, st.why], [0, 'leer']); st = drag(board({ h4: -1, g3: 1, f2: 1, a1: 1 }), 'a1b2'); assert.deepEqual([st.winner, st.why], [0, 'fest']);
  st = board({ a3: 2, h6: -2 }); const loop = 'a3c1 h6f8 c1a3 f8h6'; drag(st, 'a3c1 h6f8 c1a3 f8h6 a3c1 h6f8 c1a3 f8h6'); assert.ok(!st.over); drag(st, loop.slice(0, 4)); assert.deepEqual([st.draw, st.winner, st.why], [true, -1, 'dreimal']);
  st = board({ a3: 2, h6: -2 }); st.quiet = 48; drag(st, 'a3c1'); assert.ok(!st.over); drag(st, 'h6f8'); assert.deepEqual([st.draw, st.why], [true, 'ruhig']); st = board({ a3: 2, h2: 1, h6: -2 }); st.quiet = 49; drag(st, 'h2g3'); assert.ok(!st.over && !st.quiet);
});

/* ---------- Viererreihe ---------- */

test('Viererreihe: alle 69 Linien gewinnen, volle Spalte, voll ist unentschieden', () => {
  let n = 0; for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) for (const [x, y] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
    const l = [0, 1, 2, 3].map(i => [c + x * i, r + y * i]); if (l.some(([a, b]) => a < 0 || a > 6 || b > 5)) continue; n++; const cells = Array(42).fill(-1); for (const [a, b] of l) cells[b * 7 + a] = 1; for (const [a, b] of l) assert.equal(lines(cells, b * 7 + a).length, 4);
    const [a, b] = l[3]; const st = vier.start(2, 1); st.cells = cells; cells[b * 7 + a] = -1; for (let q = 0; q < b; q++) if (cells[q * 7 + a] < 0) cells[q * 7 + a] = 0; assert.ok(vier.apply(st, 1, a)); assert.deepEqual([st.winner, st.why], [1, 'reihe']); assert.ok(l.every(([p, q]) => st.line.includes(q * 7 + p)));
  }
  assert.equal(n, 69); assert.equal(go(vier, vier.start(2, 0), 0, 0, 1, 1, 2, 2, 4, 4, 5, 5, 6, 6, 3).line.length, 7, 'längere Linie'); assert.equal(go(vier, vier.start(2, 0), 0, 0, 1, 1, 2, 2).over, false);
  const st = go(vier, vier.start(2, 0), 3, 3, 3, 3, 3, 3); never(vier, st, 3); assert.ok(!vier.moves(st).includes(3)); never(vier, st, 2, 1, 'nicht dran');
  const full = Array(42).fill(-1).map((_, i) => ((i % 7) + 2 * (Math.floor(i / 7) % 2) >> 1) % 2), q = vier.start(2, 0); q.cells = full; q.cells[41] = -1; q.turn = full[41 - 2] === 0 ? 1 : 0; if (go(vier, q, 6).why !== 'reihe') assert.deepEqual([q.draw, q.winner, q.why], [true, -1, 'voll']);
  let draws = 0; for (let i = 0; i < 4000 && !draws; i++) { const r = seeded(`voll${i}`), s = vier.start(2, i); while (!s.over) vier.apply(s, s.turn, pick(r, vier.moves(s))); if (s.draw) { draws++; assert.deepEqual([s.ply, s.winner, s.why, s.line], [42, -1, 'voll', null]); } } assert.equal(draws, 1);
});

/* ---------- Wiesenklau ---------- */

test('Wiesenklau: Zäune und Wiesen passen zusammen', () => {
  const seen = Array(84).fill(0); for (let i = 0; i < 36; i++) { const a = around(i); assert.equal(new Set(a.flatMap(ends)).size, 4, 'vier Pfosten'); for (const e of a) seen[e]++; } assert.equal(seen.filter(n => n === 1).length, 24); assert.equal(seen.filter(n => n === 2).length, 60); assert.equal(new Set(Array.from({ length: 84 }, (_, e) => ends(e).join())).size, 84);
});
test('Wiesenklau: eine oder zwei Wiesen auf einmal, dann noch einmal dran, Mehrheit und 18:18', () => {
  const [o, u, l, r] = around(0), st = go(wiese, wiese.start(2, 0), o, u, l); assert.equal(st.turn, 1); go(wiese, st, r); assert.deepEqual([st.turn, st.score, st.field[0]], [1, [0, 1], 1], 'noch einmal dran'); never(wiese, st, r);
  const two = wiese.start(2, 0), mid = around(0).find(e => around(1).includes(e)); for (const e of [...around(0), ...around(1)]) if (e !== mid) two.fence[e] = 1; go(wiese, two, mid); assert.deepEqual([two.score, two.turn, two.ev[1].list], [[2, 0], 0, [0, 1]]);
  for (const [score, w] of [[[18, 17], -1], [[19, 16], 0], [[10, 25], 1]]) { const q = wiese.start(2, 1); q.fence.fill(0); q.fence[around(35)[1]] = -1; q.score = [...score]; go(wiese, q, around(35)[1]); assert.deepEqual([q.over, q.draw, q.winner, q.why], [true, w < 0, w, 'fertig']); }
});

/* ---------- Memory ---------- */

const KEYS = [sha('eins'), sha('zwei')];
/** Welche Karte liegt wo? Das weiß nur, wer beide Geheimnisse kennt. */
const deck = (size, h = KEYS) => { const a = shuffle(h[0], size), b = shuffle(h[1], size); return Array.from({ length: size }, (_, i) => a[b[i]]); };
const ready = (size, first = 0) => { const st = memory.start(2, first, size); for (const s of [0, 1]) go(memory, st, memory.auto(st, s, { h: KEYS[s] })); return st; };
const flip = (st, i) => { go(memory, st, i); while (st.ask >= 0) go(memory, st, memory.auto(st, st.turn, { h: KEYS[st.turn] })); return st; };
const pairs = cards => { const out = {}; cards.forEach((c, i) => (out[c >> 1] ??= []).push(i)); return Object.values(out); };

test('Memory: Paar bringt noch einen Zug, sonst ist der andere dran', () => {
  for (const size of [16, 24, 36]) { const cards = deck(size); assert.deepEqual([...cards].sort((a, b) => a - b), [...Array(size).keys()]); }
  const st = ready(16, 1), P = pairs(deck(16)); assert.deepEqual([st.turn, st.who], [1, 1]); flip(st, P[0][0]); assert.deepEqual(st.up, [P[0][0]]); never(memory, st, P[0][0]); flip(st, P[0][1]); assert.deepEqual([st.score, st.who, st.turn], [[0, 1], 1, 1]); never(memory, st, P[0][0]);
  flip(st, P[1][0]); flip(st, P[2][0]); assert.deepEqual([st.who, st.up, st.tries], [0, [], [0, 2]]); const ply = st.ply; go(memory, st, P[1][0]); assert.deepEqual([st.ply, st.ask, st.up], [ply + 1, -1, [P[1][0]]], 'bekannte Karte braucht keine Antwort'); assert.equal(memory.start(2, 0, 17).size, 16);
});
test('Memory: Mehrheit gewinnt, gleich viele Paare sind unentschieden', () => {
  const P = pairs(deck(16)), st = ready(16), take = i => { flip(st, P[i][0]); flip(st, P[i][1]); }; for (let i = 0; i < 3; i++) take(i); flip(st, P[3][0]); flip(st, P[4][0]); for (let i = 3; i < 6; i++) take(i);
  const more = copy(st); for (let i = 6; i < 8; i++) { flip(more, P[i][0]); flip(more, P[i][1]); } assert.deepEqual([more.over, more.winner, more.score, more.why], [true, 1, [3, 5], 'fertig']);
  take(6); flip(st, P[7][0]); st.score = [4, 3]; flip(st, P[7][1]); assert.deepEqual([st.over, st.draw, st.winner, st.why], [true, true, -1, 'fertig']);
});
test('Memory: falsche Karte, falsches Salz und doppelte Karten fallen auf', () => {
  const st = ready(16), i = 3; go(memory, st, i); const [v, s] = memory.auto(st, 1, { h: KEYS[1] }).slice(1).split('|'); never(memory, st, `o${(Number(v) + 1) % 16}|${s}`); never(memory, st, `o${v}|${'0'.repeat(32)}`); never(memory, st, `o${v}|${salt(KEYS[1], 5)}`); never(memory, st, memory.auto(st, 1, { h: KEYS[0] })); never(memory, st, 4); go(memory, st, `o${v}|${s}`);
  const twice = memory.start(2, 0, 16), bad = shuffle(KEYS[1], 16); bad[1] = bad[0]; go(memory, twice, memory.auto(twice, 0, { h: KEYS[0] }), `m${locks(KEYS[1], bad)}`); flip(twice, 0); go(memory, twice, 1); never(memory, twice, `o${bad[1]}|${salt(KEYS[1], 1)}`);
  const f = memory.start(2, 0, 16); never(memory, f, `m${'a'.repeat(24 * 32)}`); never(memory, f, 3);
});

/* ---------- Schiffe ---------- */

const FIX = [0, 40, 80, 120, 160], privs = [{ h: KEYS[0], ships: FIX }, { h: KEYS[1], ships: FIX }];
const fleet = () => go(schiffe, schiffe.start(2, 0), ...privs.map(p => schiffe.lay(p))), shoot = (st, i, p = privs) => go(schiffe, st, i, schiffe.auto({ ...st, ask: i, turn: 1 - st.turn, }, 1 - st.turn, p[1 - st.turn]));

test('Schiffe: Aufstellen, auch zufällig, nie berühren', () => {
  assert.deepEqual(cellsOf(1, 3), [0, 10, 20]); assert.equal(cellsOf(12, 5), null); assert.equal(cellsOf(121, 5), null); assert.equal(near(0).length, 3); assert.equal(near(55).length, 8);
  for (let i = 0; i < 60; i++) { const map = chart(scatter(seeded(`flotte${i}`))); assert.ok(map); assert.equal(map.filter(v => v >= 0).length, 17); map.forEach((v, c) => { if (v >= 0) assert.ok(near(c).every(q => map[q] < 0 || map[q] === v)); }); }
  for (const bad of [null, [], [0, 40, 80, 120], [0, 20, 80, 120, 160], [0, 0, 80, 120, 160], [0, 40, 80, 120, 199], [0, 40, 80, 120, null], [0, 40, 80, 120, 1.5], ['0', 40, 80, 120, 160], [0, 50 + 2, 80, 120, 160].map((v, i) => i === 1 ? 30 : v)]) { assert.equal(chart(bad), null, JSON.stringify(bad)); assert.equal(schiffe.lay({ h: KEYS[0], ships: bad }), null); }
});
test('Schiffe: abwechselnd schießen, treffen, versenken, Felder daneben sind sicher', () => {
  const st = fleet(); assert.equal(st.phase, 'spiel'); shoot(st, 99); assert.deepEqual([st.shots[0][99], st.who, st.ev[0].k], [WATER, 1, 'platsch']); shoot(st, 98); never(schiffe, st, 99); 
  shoot(st, 80); assert.deepEqual([st.shots[0][80], st.who], [HIT, 1], 'nach einem Treffer ist auch der andere dran'); shoot(st, 97); shoot(st, 81); assert.equal(st.ev[0].k, 'versenkt'); assert.deepEqual([st.shots[0][80], st.shots[0][70], st.shots[0][82]], [SUNK, SURE, SURE]); shoot(st, 96); never(schiffe, st, 70); assert.ok(!schiffe.moves(st).includes(70));
  const all = chart(FIX).flatMap((v, i) => v >= 0 ? [i] : []); let q = fleet(); for (let i = 0; !q.over; i++) { shoot(q, all[i]); if (!q.over) shoot(q, 90 + i % 10 - (i > 9 ? 20 - i % 10 + i - 10 : 0)); if (i > 9) break; } assert.ok(q.sunk[0].length >= 2);
  q = fleet(); let water = chart(FIX).flatMap((v, i) => v < 0 ? [i] : []).reverse(); for (const c of all) { shoot(q, c); if (!q.over) shoot(q, water.shift()); } assert.deepEqual([q.over, q.winner, q.why, q.score, q.sunk[0].length], [true, 0, 'versenkt', [17, 0], 5]);
  assert.ok(schiffe.honest(q, 0, schiffe.reveal(privs[0])) && schiffe.honest(q, 1, schiffe.reveal(privs[1])));
});
test('Schiffe: gelogene Antworten und falsche Aufstellungen fallen auf', () => {
  const st = fleet(), a = (h, d, i, k = 1) => `a${h}${d}${salt(KEYS[k], i)}`; go(schiffe, st, 0); for (const m of [a(0, 0, 0), a(1, 1, 0), a(1, 0, 1), a(1, 0, 0, 0), a(0, 1, 0), 5, schiffe.lay(privs[1])]) never(schiffe, st, m); go(schiffe, st, a(1, 0, 0)); 
  // „Nicht versenkt“, obwohl alle Schiffe getroffen sind: Beim letzten Treffer geht die Lüge nicht mehr auf.
  const all = chart(FIX).flatMap((v, i) => v >= 0 ? [i] : []), water = chart(FIX).flatMap((v, i) => v < 0 ? [i] : []).reverse(), q = fleet(); let lied = false;
  for (const c of all) { go(schiffe, q, c); let m = schiffe.auto(q, 1, privs[1]); if (c === 81) m = a(1, 0, 81); if (!schiffe.apply(q, 1, m)) { lied = true; break; } if (!q.over) shoot(q, water.shift()); } assert.ok(lied && !q.over);
  for (const h of [`${KEYS[0]}.0.40.80.120.162`, `${KEYS[1]}.0.40.80.120.160`, `${KEYS[0]}.....`, `${KEYS[0]}`, `${KEYS[0]}.0.0.0.0.0`]) assert.equal(schiffe.honest(fleet(), 0, h), false, h);
  const e = schiffe.start(2, 0); go(schiffe, e, `f${locks(KEYS[0], Array(100).fill(0))}`, schiffe.lay(privs[1])); assert.equal(schiffe.honest(e, 0, schiffe.reveal(privs[0])), false, 'leeres Meer');
});

/* ---------- Der Tisch ---------- */

/** Zwei Geräte, dazwischen eine Post, die Blätter durcheinander, doppelt und zu spät bringt. */
function duel(game, { opt = null, first = null, salt: s = 'a', bend = null } = {}) {
  const r = seeded(`post${game}${s}`), dev = [0, 1].map(seat => { const secret = sha(`${s}${seat}g`), table = new Table({ game, n: 2, first, opt }); table.sheets[seat].c = sha(secret); return { seat, secret, table, wire: [], plies: 0, priv: { h: sha(`${s}${seat}h`), ships: scatter(seeded(`${s}${seat}`)) } }; }), post = [], wire = [];
  const send = d => { const raw = JSON.stringify(bend?.(d, copy(d.table.sheets[d.seat])) ?? d.table.sheets[d.seat]); wire.push(raw); post.push([1 - d.seat, raw]); };
  const step = d => {
    const { table, seat } = d, mine = table.sheets[seat]; if (table.sealed && !mine.s) { mine.s = d.secret; send(d); } table.run(() => d.plies++); while (table.auto(seat, d.priv)) { table.run(() => d.plies++); send(d); }
    if (table.over && table.st?.locks?.[seat] && table.rules.reveal && !mine.h && table.bad < 0) { mine.h = table.rules.reveal(d.priv); send(d); table.run(); }
  };
  const deliver = (i = Math.floor(r() * post.length)) => { const [to, raw] = post.splice(i, 1)[0], d = dev[to], x = cleanSheet(JSON.parse(raw), game); assert.ok(x, 'Blatt ist lesbar'); d.table.take(1 - to, x, x.s && !d.table.sheets[1 - to].s ? sha(x.s) : undefined); step(d); };
  const flush = () => { while (post.length) deliver(); }, play = (d, m) => { const ok = d.table.play(d.seat, m); if (ok) { send(d); step(d); } return ok; };
  /** Einer der beiden macht etwas Zufälliges, sonst kommt Post an. */
  const turn = () => {
    if (post.length && r() < 0.6) return deliver(); const d = pick(r, dev), { st } = d.table; if (st && !st.over && d.table.bad < 0) { if (st.phase === 'setzen' && !d.laid) { d.laid = play(d, d.table.rules.lay(d.priv)); return; } const l = st.turn === d.seat ? d.table.rules.moves(st).filter(m => m !== YES) : []; if (l.length && play(d, pick(r, l))) return; } if (post.length) deliver();
  };
  for (const d of dev) send(d); return { dev, post, wire, send, step, flush, play, turn, r, run(until, cap = 60000) { while (cap-- && !until()) turn(); assert.ok(cap > 0, `${game} bleibt nicht hängen`); } };
}
const settle = (x, what, cut = false) => { x.flush(); const [a, b] = x.dev.map(d => d.table); assert.deepEqual([a.bad, b.bad], [-1, -1], what); if (!cut) same(a.st, b.st, what); const [p, q] = [a.result(0), b.result(1)]; assert.deepEqual(p.order, q.order); assert.deepEqual([p.why, p.draw, p.moves, p.forfeit], [q.why, q.draw, q.moves, q.forfeit]); assert.ok(a.proved && b.proved); return p; };

test('Zwei Geräte: ganze Partien, auch wenn die Post durcheinander und zu spät kommt', () => {
  for (const [game, n, opt] of [['schach', 4], ['memory', 3, 16], ['memory', 1, 24], ['memory', 1, 36], ['vier', 12], ['schiffe', 6], ['dame', 8], ['wiese', 8]]) for (let i = 0; i < n; i++) {
    const x = duel(game, { opt, salt: `ganz${i}` }); x.run(() => x.dev.every(d => d.table.over)); const r = settle(x, `${game} ${i}`); assert.ok(r.why && !r.forfeit && r.moves > 6); assert.equal(r.game, game);
    // Nach dem Neuladen wird alles noch einmal von vorn gespielt.
    const t = new Table({ game, n: 2, opt }); for (const s of [1, 0]) t.take(s, cleanSheet(JSON.parse(JSON.stringify(x.dev[s].table.sheets[s])), game)); t.run(); same(t.st, x.dev[0].table.st);
  }
});
test('Aufstellen und Mischen gehen gleichzeitig, in beiden Reihenfolgen', () => {
  for (const order of [[0, 1], [1, 0]]) { const x = duel('schiffe', { salt: `r${order}` }); x.flush(); for (const s of order) { assert.ok(x.play(x.dev[s], schiffe.lay(x.dev[s].priv))); assert.equal(x.play(x.dev[s], schiffe.lay(x.dev[s].priv)), false, 'nur einmal'); if (order[0] === s) x.flush(); } x.flush(); for (const d of x.dev) { assert.equal(d.table.bad, -1); assert.equal(d.table.st.phase, 'spiel'); } }
  const t = duel('schiffe', { salt: 'leer' }); t.flush(); assert.equal(t.play(t.dev[0], schiffe.lay({ h: KEYS[0], ships: null })), false); assert.equal(t.play(t.dev[1], 5), false); const m = duel('memory', { opt: 24, salt: 'm' }); m.flush(); for (const d of m.dev) assert.equal(d.table.st.phase, 'spiel'); assert.equal(m.dev[0].table.auto(0, null), false);
});
test('Aufgeben geht in jeder Lage', () => {
  const lost = (x, seat, what) => { const d = x.dev[seat]; d.table.quit(seat); x.send(d); x.step(d); const r = settle(x, what, true); assert.deepEqual([r.order[1], r.why, r.forfeit], [seat, 'aufgabe', true], what); assert.equal(d.table.result(seat).quit, true); assert.equal(d.table.result(1 - seat).quit, false); };
  for (const seat of [0, 1]) {
    for (const laid of [[], [0], [1], [seat]]) { const x = duel('schiffe', { salt: `q${seat}${laid}` }); x.flush(); for (const s of laid) x.play(x.dev[s], schiffe.lay(x.dev[s].priv)); x.flush(); lost(x, seat, `Aufstellung ${seat} ${laid}`); }
    let x; for (let i = 0; ; i++) { x = duel('memory', { opt: 16, salt: `auf${i}` }); x.flush(); const { turn } = x.dev[0].table.st; if (turn !== seat) continue; const d = x.dev[turn]; d.table.play(turn, 3); x.send(d); d.table.run(); assert.ok(d.table.st.ask === 3); break; } lost(x, seat, 'Karte wird gerade aufgedeckt');
    for (let i = 0, done = false; !done; i++) { x = duel('dame', { salt: `kette${i}` }); x.flush(); for (let c = 0; c < 400 && !x.dev[0].table.over; c++) { const t = x.dev[0].table; if (t.st.chain >= 0 && t.st.turn === seat) { lost(x, seat, 'mitten in der Schlagfolge'); done = true; break; } const d = x.dev[t.st.turn]; x.play(d, pick(x.r, d.table.rules.moves(d.table.st).filter(m => m < ASK))); x.flush(); } }
    x = duel('schach', { salt: 'frage' }); x.flush(); for (let i = 0; i < 2; i++) { const d = x.dev[x.dev[0].table.st.turn]; x.play(d, legal(d.table.st)[0]); x.flush(); } x.play(x.dev[x.dev[0].table.st.turn], ASK); x.flush(); lost(x, seat, 'Remis-Frage offen'); assert.equal(x.dev[0].table.st.offer, -1);
  }
  const x = duel('vier'); x.dev[0].table.quit(0); x.step(x.dev[0]); assert.ok(x.dev[0].table.dead && x.dev[0].table.over); assert.equal(x.dev[0].table.result(0), null, 'noch gar nicht angefangen');
});
test('Abmelden und ein verspäteter Zug: beide Geräte kommen zum selben Ergebnis', () => {
  for (const game of NEW) {
    const x = duel(game, { salt: 'weg' }); x.flush(); for (const d of x.dev) if (game === 'schiffe') x.play(d, schiffe.lay(d.priv)); x.flush(); for (let i = 0; i < 4; i++) { const d = x.dev[x.dev[0].table.st.turn]; x.play(d, d.table.rules.moves(d.table.st)[0]); x.flush(); }
    const { turn } = x.dev[0].table.st, late = x.dev[turn], here = x.dev[1 - turn]; here.table.skip(turn); assert.equal(here.table.sheets[turn].k.length, 0, 'sich selbst nicht'); assert.ok(late.table.play(turn, late.table.rules.moves(late.table.st)[0])); late.table.run(); x.send(late); here.table.skip(1 - turn); x.step(here); x.send(here); assert.ok(here.table.over);
    const r = settle(x, game); assert.deepEqual([r.order, r.forfeit], [[1 - turn, turn], true]); assert.ok(r.moves < 20);
  }
  // Eine Abmeldung für eine Zugnummer, die es noch nicht gibt, hält kein Aufgeben auf.
  const x = duel('vier', { salt: 'k' }); x.flush(); x.dev[1].table.sheets[1].k.push([0, 900]); x.send(x.dev[1]); x.flush(); x.dev[0].table.quit(0); x.send(x.dev[0]); x.step(x.dev[0]); assert.equal(settle(x, 'Zukunft').order[0], 1);
});
test('Schummeln fällt auf dem anderen Gerät auf', () => {
  const caught = (x, seat, what) => { x.flush(); assert.equal(x.dev[1 - seat].table.bad, seat, what); assert.equal(x.dev[1 - seat].table.result(1 - seat), null); assert.ok(x.dev[1 - seat].table.over); };
  for (const game of ['schach', 'vier', 'dame', 'wiese']) {
    const x = duel(game, { salt: 'alt', first: 0 }); x.flush(); const l = x.dev[0].table.rules.moves(x.dev[0].table.st); x.play(x.dev[0], l[0]); x.flush(); const other = copy(x.dev[0].table.sheets[0]); other.m[1] = l[1]; x.post.push([1, JSON.stringify(other)]); caught(x, 0, `${game}: alter Zug geändert`);
    const y = duel(game, { salt: 'falsch', first: 0 }); y.flush(); y.dev[0].table.sheets[0].m.push(0, game === 'schach' ? mv('e2e5') : game === 'dame' ? dm('a1b2') : l[0]); if (game === 'vier' || game === 'wiese') { y.send(y.dev[0]); y.flush(); y.play(y.dev[1], l[1]); y.flush(); if (game === 'vier') continue; y.dev[0].table.sheets[0].m.push(2, l[0]); } y.send(y.dev[0]); caught(y, 0, `${game}: verbotener Zug`);
  }
  // Ein älteres Blatt, das zu spät kommt, ist kein Schummeln.
  const old = duel('vier', { first: 0 }); old.flush(); const was = JSON.stringify(old.dev[0].table.sheets[0]); old.play(old.dev[0], 3); old.flush(); old.post.push([1, was]); old.flush(); assert.equal(old.dev[1].table.bad, -1); assert.equal(old.dev[1].table.sheets[0].m.length, 2);
  const wrong = duel('memory', { opt: 16, first: 0, bend: (d, x) => { if (d.seat === 1 && d.lie) x.m = x.m.map(v => typeof v === 'string' && v[0] === 'o' ? `o${(Number(v.slice(1, v.indexOf('|'))) + 1) % 16}${v.slice(v.indexOf('|'))}` : v); return x; } }); wrong.flush(); wrong.dev[1].lie = true; wrong.play(wrong.dev[0], 2); caught(wrong, 1, 'falsche Karte');
  const hit = duel('schiffe', { first: 0, bend: (d, x) => { if (d.seat === 1) x.m = x.m.map(v => typeof v === 'string' && v[0] === 'a' ? `a${1 - v[1]}0${v.slice(3)}` : v); return x; } }); hit.flush(); for (const d of hit.dev) hit.play(d, schiffe.lay(d.priv)); hit.flush(); hit.play(hit.dev[0], 44); caught(hit, 1, 'falsche Antwort');
  // Umgezogenes Schiff oder ungültige Flotte: Es gewinnt niemand, wenn beim Gewinner etwas nicht stimmt. Der Verlierer kann die Partie so nicht ungültig machen.
  for (const [seat, h, bad] of [[0, 'andere', 0], [0, '', 0], [1, 'andere', -1]]) {
    const x = duel('schiffe', { salt: 'umzug', first: 0, bend: (d, s) => { if (d.seat === seat && s.h) s.h = `${d.priv.h}.${h ? scatter(seeded('neu')).join('.') : ''}`; return s; } }); x.flush(); for (const d of x.dev) x.play(d, schiffe.lay(d.priv)); x.flush(); x.dev[1].table.quit(1); x.send(x.dev[1]); x.step(x.dev[1]); x.flush(); assert.equal(x.dev[1 - seat].table.bad, bad, `Platz ${seat} zeigt ${h || 'nichts'}`);
  }
});
test('Verdecktes steht nirgends, bevor es aufgedeckt ist', () => {
  const x = duel('schiffe', { salt: 'geheim' }); x.flush(); for (const d of x.dev) x.play(d, schiffe.lay(d.priv)); x.flush(); x.run(() => x.dev[0].table.st.ply > 40);
  for (const d of x.dev) { const text = x.wire.join('\n'); assert.ok(!text.includes(d.priv.h)); assert.ok(!text.includes(d.priv.ships.join('.')) && !text.includes(JSON.stringify(d.priv.ships))); const { st } = d.table, shots = st.shots[1 - d.seat]; for (let i = 0; i < CELLS; i++) if (i !== st.ask && (shots[i] === NONE || shots[i] === SURE)) assert.ok(!text.includes(salt(d.priv.h, i)), `Feld ${i}`);
    // Ohne Salz lässt sich die Prüfsumme nicht durchprobieren, auch nicht mit schon gezeigtem Salz.
    const lock = st.locks[d.seat], known = [...text.matchAll(/"a[01][01]([0-9a-f]{32})"/g)].map(m => m[1]); for (let i = 0; i < CELLS; i++) if (shots[i] === NONE && i !== st.ask) for (const v of [0, 1]) for (const s of ['', '0'.repeat(32), known[i % known.length]]) assert.notEqual(sha(`${i}|${v}|${s}`).slice(0, 32), lock.slice(i * 32, i * 32 + 32)); }
  const m = duel('memory', { opt: 36, salt: 'geheim' }); m.flush(); m.run(() => m.dev[0].table.st.ply > 30); m.flush(); const text = m.wire.join('\n'), { st } = m.dev[0].table; for (const d of m.dev) { assert.ok(!text.includes(d.priv.h)); for (let i = 0; i < 36; i++) if (st.cards[i] < 0) assert.ok(!text.includes(salt(d.priv.h, d.seat ? i : shuffle(m.dev[1].priv.h, 36)[i])), `Karte ${i}`); }
});
test('Unsinn von draußen: kein Absturz, kein halber Zug', () => {
  const junk = [null, undefined, NaN, -1, 1.5, Infinity, 1e9, '', '3', 'w', 'x'.repeat(5000), 'f', `f${'a'.repeat(3200)}`, `m${'a'.repeat(512)}`, `a00${'0'.repeat(32)}`, `o1|${'0'.repeat(32)}`, 'o99|', {}, [], [3], ['30001'], '30001', true, { valueOf: () => 3 }, 24575, 30000, 30005, CLAIM];
  for (const id of NEW) { const g = RULES[id], r = seeded(id); for (let i = 0; i < 3; i++) { let st = id === 'memory' ? ready(16) : id === 'schiffe' ? fleet() : g.start(2, i); for (let k = 0; k < 12; k++) {
    for (const m of junk) for (const seat of [0, 1, 2, -1, null]) if (!(seat === st.turn && g.moves(st).includes(m))) never(g, st, m, seat, `${id} ${typeof m}`); const l = g.moves(st).filter(m => m < ASK); if (!l.length) break; if (id === 'memory') flip(st, pick(r, l)); else if (id === 'schiffe') shoot(st, pick(r, l)); else go(g, st, pick(r, l)); } }
    for (const m of junk) assert.equal(typeof !!g.ok(m), 'boolean');
    for (const raw of [null, 5, 'x', [], { m: 'x' }, { m: [0] }, { m: [0, null] }, { m: [0, {}] }, { m: [1, 0, 1, 0] }, { m: [-1, 0] }, { m: Array(5000).fill(0) }, { c: ['a'.repeat(64)], s: {}, h: 7, k: [[], [1], 'x', [0, 1, 2]], q: {}, re: 'ja' }]) { const x = cleanSheet(raw, id); assert.ok(x === null || typeof x.c === 'string' && x.c === '' && x.s === '' && !x.h && Array.isArray(x.m)); if (x) { const t = new Table({ game: id, n: 2 }); t.take(0, x); t.run(); assert.equal(t.st, null); } }
    // Ein Zug aus der Zukunft oder für einen fremden Platz hält nichts auf und läuft nicht endlos.
    const t = new Table({ game: id, n: 2, first: 0 }); for (const s of [0, 1]) Object.assign(t.sheets[s], { c: sha('c'), s: sha(`s${s}`) }); t.take(1, { ...blankSheet(), c: sha('c'), s: sha('s1'), m: [3990, 0], k: [[0, 3999], [7, 7], [1, 0]] }); t.run(); assert.ok(!t.over);
  }
  for (const id of ['__proto__', 'constructor', undefined, null]) assert.ok(cleanSheet({ m: [0, 1] }, id)); assert.equal(cleanSheet({ m: [0, ASK] }, 'vier'), null); assert.equal(cleanSheet({ h: `${KEYS[0]}.${'1'.repeat(200)}` }, 'schiffe').h, undefined);
});
test('Zweihundert zufällige Partien je Spiel enden sauber', () => {
  for (const [id, n] of [['schach', 200], ['dame', 200], ['vier', 200], ['wiese', 200], ['memory', 30], ['schiffe', 30]]) { const g = RULES[id], whys = new Set(); for (let i = 0; i < n; i++) {
    const r = seeded(`zufall${id}${i}`), size = [16, 24, 36][i % 3], st = g.start(2, i, size), priv = [0, 1].map(s => ({ h: sha(`${i}${s}`), ships: id === 'schiffe' ? scatter(r) : null })); let cap = 20000;
    while (!st.over && cap--) { const m = st.phase === 'setzen' ? g.lay(priv[st.turn]) : g.auto?.(st, st.turn, priv[st.turn]) ?? pick(r, g.moves(st).filter(m => !(m >= 30000 && m !== 30004))); assert.ok(g.apply(st, st.turn, m), `${id} ${i}`); assert.ok(st.over || st.turn === 0 || st.turn === 1); }
    assert.ok(st.over && st.why, id); assert.equal(st.draw, st.winner < 0); assert.deepEqual([...g.ranking(st)].sort(), [0, 1]); if (g.honest) for (const s of [0, 1]) assert.ok(g.honest(st, s, g.reveal(priv[s]))); whys.add(st.why); } assert.ok(whys.size >= (id === 'schach' ? 3 : 1)); }
});
test('Eine lange Schachpartie ist nach dem Neuladen schnell nachgespielt', () => {
  let best; for (let i = 0; !best; i++) { const r = seeded(`lang${i}`), st = schach.start(2, 0), t = new Table({ game: 'schach', n: 2, first: 0 }); while (!st.over) { const m = pick(r, legal(st)); t.sheets[st.turn].m.push(st.ply, m); schach.apply(st, st.turn, m); } if (st.ply >= 300) best = t; }
  for (const x of best.sheets) Object.assign(x, { c: sha('c'), s: sha('s') }); const at = performance.now(); best.run(st => JSON.stringify(st)); assert.ok(best.over && best.bad < 0); assert.ok(performance.now() - at < 1000);
});
test('Prüfsumme, Fassung und Gründe', () => {
  for (const s of ['', 'a', 'ä€😀', ...[54, 55, 56, 63, 64, 65, 119, 120, 3200].map(n => 'x'.repeat(n))]) assert.equal(sha(s), createHash('sha256').update(s).digest('hex'));
  assert.equal(LEVEL, 2); for (const id of NEW) assert.equal(since(id), 2); for (const id of ['ttt', 'aergern']) assert.equal(since(id), 1); assert.equal(FLEET.reduce((a, n) => a + n), 17);
  const t = new Table({ game: 'ttt', n: 2, first: 0 }); for (const x of t.sheets) Object.assign(x, { c: sha('c'), s: sha('s') }); t.run(); t.quit(1); t.run(); assert.equal(t.result(0).why, ''); assert.equal(t.proved, true);
});
