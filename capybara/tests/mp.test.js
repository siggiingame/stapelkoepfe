import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.Path2D ??= class { addPath() {} ellipse() {} moveTo() {} lineTo() {} arcTo() {} closePath() {} };
const S = await import('../js/state.js');
const { RULES, TRACK, HOUSE, spot } = await import('../js/mp/rules.js');
const { Table, cleanSheet } = await import('../js/mp/table.js');
const { MP_PAY, MP_DAY } = await import('../js/rewards.js');
const { ttt, aergern } = RULES, T0 = new Date(2027, 0, 5, 12).getTime();
const hex = n => String(n).repeat(64).slice(0, 64);

test('Tic-Tac-Toe: alle acht Reihen gewinnen, voll ohne Reihe ist unentschieden', () => {
  for (const l of [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]) {
    const st = ttt.start(2, 0); st.cells[l[0]] = st.cells[l[1]] = 0; assert.ok(ttt.apply(st, 0, l[2])); assert.ok(st.over && st.winner === 0 && !st.draw); assert.deepEqual(st.line, l); assert.deepEqual(ttt.ranking(st), [0, 1]);
  }
  const st = ttt.start(2, 0); [0, 1, 2, 4, 3, 5, 7, 6, 8].forEach((m, i) => assert.ok(ttt.apply(st, i % 2, m), `Zug ${i}`)); assert.ok(st.over && st.draw && st.winner === -1); assert.equal(ttt.apply(st, 1, 0), false);
});
test('Tic-Tac-Toe: nur erlaubte Züge', () => {
  const st = ttt.start(2, 1); assert.equal(st.turn, 1); assert.equal(ttt.apply(st, 0, 0), false, 'nicht dran'); assert.ok(ttt.apply(st, 1, 4)); assert.equal(ttt.apply(st, 0, 4), false, 'besetzt'); for (const m of [-1, 9, 1.5, 'w', null]) assert.equal(ttt.apply(st, 0, m), false); assert.deepEqual(ttt.moves(st), [0, 1, 2, 3, 5, 6, 7, 8]);
});

test('Ärgern: raus nur mit einer Sechs, danach noch ein Wurf, drei Versuche am Anfang', () => {
  const st = aergern.start(2, 0), roll = d => aergern.apply(st, st.turn, 'w', () => d); assert.equal(st.tries, 3);
  roll(3); assert.equal(st.turn, 0); roll(5); assert.equal(st.turn, 0); roll(1); assert.equal(st.turn, 1, 'nach drei Versuchen weiter');
  roll(6); assert.equal(st.turn, 1); assert.deepEqual(aergern.moves(st), [0, 1, 2, 3]); assert.equal(aergern.apply(st, 1, 'w', () => 6), false, 'erst ziehen'); assert.ok(aergern.apply(st, 1, 2)); assert.equal(st.pos[1][2], 0); assert.equal(st.turn, 1, 'Sechs: nochmal');
  assert.equal(st.tries, 1, 'mit einer Figur auf dem Weg nur ein Versuch'); roll(4); assert.deepEqual(aergern.moves(st), [2]); assert.equal(aergern.apply(st, 1, 0), false); assert.ok(aergern.apply(st, 1, 2)); assert.equal(st.pos[1][2], 4); assert.equal(st.turn, 0);
});
test('Ärgern: rauswerfen, eigene Felder sind tabu, Ziel nur mit passender Zahl', () => {
  let st = aergern.start(2, 0); st.pos = [[5, HOUSE, HOUSE, HOUSE], [28, HOUSE, HOUSE, HOUSE]]; st.tries = 1; assert.equal(spot(st, 1, 28), 8);
  aergern.apply(st, 0, 'w', () => 3); assert.ok(aergern.apply(st, 0, 0)); assert.equal(st.pos[1][0], HOUSE); assert.ok(st.ev.some(e => e.k === 'raus' && e.seat === 1 && e.by === 0));
  st = aergern.start(2, 0); st.pos[0] = [5, 8, HOUSE, HOUSE]; aergern.apply(st, 0, 'w', () => 3); assert.deepEqual(aergern.moves(st), [1], 'eigene Figur im Weg');
  st = aergern.start(2, 0); st.pos[0] = [0, HOUSE, HOUSE, HOUSE]; aergern.apply(st, 0, 'w', () => 6); assert.deepEqual(aergern.moves(st), [0], 'Startfeld besetzt');
  st = aergern.start(2, 0); st.pos[0] = [38, 41, HOUSE, HOUSE]; st.tries = 1; aergern.apply(st, 0, 'w', () => 4); assert.equal(st.turn, 1, '38+4 springt über 41 und 41+4 ist zu weit');
  st = aergern.start(2, 0); st.pos[0] = [38, 43, 42, 41]; aergern.apply(st, 0, 'w', () => 2); assert.ok(aergern.apply(st, 0, 0)); assert.ok(st.over && st.winner === 0); assert.deepEqual(aergern.ranking(st), [0, 1]);
  st = aergern.start(2, 0); st.pos[0] = [43, 42, HOUSE, HOUSE]; st.turn = 1; st.pos[1] = [3, HOUSE, HOUSE, HOUSE]; st.tries = 1; aergern.apply(st, 1, 'w', () => 1); aergern.apply(st, 1, 0); assert.equal(st.tries, 3, 'Rest im Haus, Ziel sitzt fest: drei Versuche');
});

/** Spielt eine ganze Partie mit Blättern, wie sie zwischen Geräten hin und her gehen. */
function match(game, n, salt = 1, cap = 5000) {
  const tables = Array.from({ length: n }, () => new Table({ game, n })), send = seat => { const raw = JSON.stringify(tables[seat].sheets[seat]); for (const t of tables) if (t !== tables[seat]) t.take(seat, cleanSheet(JSON.parse(raw)), t.sheets[seat].s ? undefined : JSON.parse(raw).s ? hex(seat + salt) : undefined); };
  tables.forEach((t, i) => { t.sheets[i].c = hex(i + salt); }); tables.forEach((_, i) => send(i)); tables.forEach((t, i) => { assert.ok(t.sealed); t.sheets[i].s = hex(9 - i); }); tables.forEach((_, i) => send(i)); for (const t of tables) t.run();
  let k = salt; while (!tables[0].over && cap--) { const seat = tables[0].st.turn, t = tables[seat], list = t.rules.moves(t.st); k = (k * 1103515245 + 12345) % 2147483648; assert.ok(t.play(seat, list[k % list.length])); send(seat); for (const q of tables) q.run(); }
  return tables;
}
test('Ganze Partien: alle Geräte kommen zum selben Ergebnis', () => {
  for (const [game, n] of [['ttt', 2], ['aergern', 2], ['aergern', 3], ['aergern', 4]]) for (let salt = 1; salt < 5; salt++) {
    const ts = match(game, n, salt); assert.ok(ts[0].over, `${game} ${n} wird fertig`); for (const t of ts) { assert.equal(t.bad, -1); assert.deepEqual(t.st, ts[0].st); }
    const places = ts.map((t, i) => t.result(i).place).sort(); assert.deepEqual(places, [...Array(n).keys()]);
  }
});
test('Würfel ist gerecht verteilt', () => { const t = new Table({ game: 'aergern', n: 2 }); t.seed = 'probe'; const n = Array(7).fill(0); for (let i = 0; i < 6000; i++) n[t.dice(i)]++; for (let d = 1; d <= 6; d++) assert.ok(n[d] > 880 && n[d] < 1120, `${d}: ${n[d]}`); });
test('Schummeln fällt auf: falscher Zug, geänderter Zug, falsches Geheimnis', () => {
  const [a] = match('ttt', 2, 3, 0), other = 1 - a.st.turn, x = a.sheets[a.st.turn], seat = a.st.turn; a.take(seat, { ...x, m: [0, 4] }); a.run(); assert.equal(a.st.cells[4], seat);
  assert.equal(a.take(seat, { ...x, m: [0, 5] }), false, 'alter Zug geändert'); a.take(other, { ...a.sheets[other], m: [1, 4] }); a.run(); assert.equal(a.bad, other, 'besetztes Feld'); assert.equal(a.result(seat), null);
  const t = new Table({ game: 'ttt', n: 2 }); t.take(0, { ...cleanSheet({}), c: hex(1) }); t.take(0, { ...cleanSheet({}), c: hex(1), s: hex(2) }, hex(3)); assert.equal(t.bad, 0);
  for (const bad of [{ m: [0] }, { m: [1, 2, 1, 3] }, { m: [0, 'x'] }, { m: [0, 99] }]) assert.equal(cleanSheet(bad), null);
});
test('Zug und Abmeldung kreuzen sich: alle Geräte kommen zum selben Stand, egal was zuerst ankommt', () => {
  const copy = x => JSON.parse(JSON.stringify(x));
  for (const [game, n, turns] of [['ttt', 2, 4], ['aergern', 2, 30], ['aergern', 3, 30], ['aergern', 4, 41]]) for (const extra of [0, 1, 3]) {
    const T = match(game, n, 1, turns), sync = (s, to) => { for (const t of to) if (t !== s) { T[t].take(s, copy(T[s].sheets[s])); T[t].run(); } }, all = [...T.keys()];
    const b = T[0].st.turn, a = all.find(s => s !== b), rest = all.filter(s => s !== a); assert.ok(!T[0].over);
    T[b].play(b, T[b].rules.moves(T[b].st)[0]); T[b].run(); sync(b, rest);
    // Die anderen spielen erst einmal ohne die Abmeldung weiter.
    for (let i = 0; i < extra; i++) { const s = T[b].st.turn; if (s === a || T[b].over) break; T[s].play(s, T[s].rules.moves(T[s].st)[0]); T[s].run(); sync(s, rest); }
    T[a].skip(a); T[a].run(); const s0 = T[a].st.turn; if (!T[a].over && s0 === a) { T[a].play(a, T[a].rules.moves(T[a].st)[0]); T[a].run(); }
    for (const s of [...all].reverse()) sync(s, all); for (const s of all) sync(s, all);
    for (const t of T) { assert.equal(t.bad, -1); assert.deepEqual(t.st.out, [b]); assert.deepEqual({ ...t.st, ev: 0 }, { ...T[a].st, ev: 0 }, `${game} ${n} ${extra}`); }
    let k = 7; for (let c = 5000; !T[0].over && c--;) { const s = T[0].st.turn, l = T[s].rules.moves(T[s].st); k = (k * 1103515245 + 12345) % 2147483648; assert.ok(T[s].play(s, l[k % l.length])); T[s].run(); sync(s, all); }
    for (const t of T) { assert.ok(t.over && t.bad < 0); assert.deepEqual(t.result(0).order, T[0].result(0).order); assert.ok(t.result(0).moves < 1000 || n > 2); } assert.equal(T[b].result(b).quit, true);
  }
});
test('Aufgeben und zu lange weg', () => {
  let ts = match('aergern', 3, 2, 60); let t = ts[0], seat = t.st.turn; t.quit(seat); t.run(); assert.ok(!t.over); assert.ok(t.st.out.includes(seat)); assert.notEqual(t.st.turn, seat);
  const next = t.st.turn, last = [0, 1, 2].find(s => s !== seat && s !== next); t.skip(last); t.run(); assert.ok(t.over && t.forfeit); assert.equal(t.st.winner, last); assert.deepEqual(t.result(last).order, [last, next, seat]);
  ts = match('ttt', 2, 1, 1); t = ts[0]; t.quit(1 - t.st.turn); t.run(); assert.ok(t.over && t.forfeit, 'auch wer nicht dran ist, kann aufgeben');
});

test('Auszahlung: feste Beträge, jede Partie nur einmal, nichts fürs Aufgeben', () => {
  const s = S.newGame(T0); S.adopt(s, { name: 'Mochi', fur: 'klassisch' }, T0); s.coins = 0; let k = 0; const pay = o => S.payMatch(s, { id: `p${k++}`, game: 'aergern', n: 4, place: 0, draw: false, moves: 200, quit: false, forfeit: false, ...o }, T0).coins;
  assert.deepEqual([0, 1, 2, 3].map(place => pay({ place })), [300, 150, 100, 50]); assert.deepEqual([0, 1].map(place => pay({ n: 2, place })), [300, 100]);
  assert.deepEqual([pay({ game: 'ttt', n: 2, moves: 5 }), pay({ game: 'ttt', n: 2, place: 1, moves: 5 }), pay({ game: 'ttt', n: 2, draw: true, moves: 9 })], [50, 10, 25]);
  const had = s.coins; assert.equal(S.payMatch(s, { id: 'p0', game: 'aergern', n: 4, place: 0, moves: 200 }, T0).why, 'schon'); assert.equal(s.coins, had);
  assert.equal(pay({ quit: true, place: 3 }), 0); assert.equal(pay({ forfeit: true, moves: 5 }), 0, 'Scheinpartie'); assert.equal(pay({ forfeit: true, moves: 100 }), 300);
  const back = S.restore(JSON.parse(JSON.stringify(s)), T0); assert.equal(S.payMatch(back, { id: 'p0', game: 'aergern', n: 4, place: 0, moves: 200 }, T0).coins, 0, 'auch nach Neuladen nicht');
  for (let i = 0; i < MP_DAY.ttt + 5; i++) pay({ game: 'ttt', n: 2, moves: 5 }); assert.equal(pay({ game: 'ttt', n: 2, moves: 5 }), 0); assert.equal(S.payMatch(s, { id: 'morgen', game: 'ttt', n: 2, place: 0, moves: 5 }, T0 + 864e5).coins, MP_PAY.ttt[2][0]);
});
