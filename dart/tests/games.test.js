import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES, avg, board, checkout, configure, customGame, hint, label, matches, play, possible, ranking, sumWorks, val } from '../js/games.js';

const D = text => text.split(/\s+/).filter(Boolean).map(t => t === 'Bull' ? { n: 25, m: 2 } : t === '0' ? { n: 0, m: 0 } : /^[DT]/.test(t) ? { n: +t.slice(1), m: t[0] === 'D' ? 2 : 3 } : { n: +t, m: 1 });
const cfg = (id, chosen) => configure(GAMES.find(g => g.id === id), chosen, () => 0.5);

test('501: Neun-Darter, Schnitt und Sieg', () => {
  const S = play(cfg('x01'), ['A'], D('T20 T20 T20 T20 T20 T20 T20 T19 D12'));
  assert.equal(S.winner, 0); assert.equal(S.p[0].n180, 2); assert.equal(S.p[0].high, 141); assert.equal(S.p[0].tries, 1);
  assert.equal(avg(S.p[0].scored, S.p[0].thrown), 167); assert.deepEqual(S.p[0].first, [501, 9]); assert.equal(board(S)[0].avg, 167, 'Anzeige zählt die letzte Aufnahme nicht doppelt');
});
test('501: Überwerfen setzt zurück, die Pfeile zählen für den Schnitt', () => {
  const c = cfg('x01', { start: 101 });
  let S = play(c, ['A', 'B'], D('T20 1 T20')); assert.equal(S.p[0].rest, 101); assert.equal(S.turn, 1); assert.equal(S.last.bust, true); assert.equal(S.p[0].scored, 0); assert.equal(S.p[0].thrown, 3);
  S = play(c, ['A', 'B'], D('T20 20 20')); assert.equal(S.last.bust, true, 'Rest 1 geht nicht');
  S = play(c, ['A', 'B'], D('T20 1 20 0 0 0 20')); assert.equal(S.last.bust, true, 'ohne Doppel nicht aus'); assert.equal(S.p[0].rest, 20);
  S = play(cfg('x01', { start: 101, out: 'single' }), ['A'], D('T20 1 20 20')); assert.equal(S.winner, 0);
});
test('501: Doppel zum Start', () => {
  const S = play(cfg('x01', { start: 301, in: 'double' }), ['A'], D('T20 D20 20')); assert.equal(S.p[0].rest, 241); assert.equal(S.p[0].scored, 60);
});
test('501: Legs und Sätze, Anwurf wechselt', () => {
  const leg = 'T20 1 D20', c = cfg('x01', { start: 101, legs: 2, sets: 2 });
  let S = play(c, ['A', 'B'], D(leg)); assert.equal(S.p[0].legs, 1); assert.equal(S.turn, 1); assert.equal(S.p[0].rest, 101); assert.equal(S.last.leg, true);
  S = play(c, ['A', 'B'], D(`${leg} 0 0 0 ${leg}`)); assert.equal(S.p[0].sets, 1); assert.equal(S.p[0].legs, 0); assert.equal(S.winner, null);
  S = play(c, ['A', 'B'], D(`${leg} 0 0 0 ${leg} ${leg} 0 0 0 ${leg}`)); assert.equal(S.winner, 0);
});
test('Checkouts stimmen und enden mit Doppel', () => {
  for (let r = 1; r <= 180; r++) { const w = checkout(r); if (!w) { assert.ok([1, 159, 162, 163, 165, 166, 168, 169].includes(r) || r > 170, `${r} fehlt`); continue; } assert.equal(w.reduce((s, d) => s + val(d), 0), r); assert.equal(w.at(-1).m, 2); }
  assert.equal(checkout(170).map(label).join(' '), 'T20 T20 Bull'); assert.equal(checkout(40).map(label).join(' '), 'D20'); assert.equal(checkout(32).map(label).join(' '), 'D16'); assert.equal(checkout(100, 1), null);
});
test('Cricket: schließen, punkten, gewinnen', () => {
  let S = play(cfg('cricket'), ['A', 'B'], D('T20 T20 5')); assert.equal(S.p[0].marks[20], 3); assert.equal(S.p[0].score, 60);
  S = play(cfg('cricket'), ['A', 'B'], D('T20 0 0 T20 0 0 T20 0 0')); assert.equal(S.p[0].score, 0, 'beide zu');
  S = play(cfg('cricket', { mode: 'cut' }), ['A', 'B'], D('T20 20 0')); assert.equal(S.p[1].score, 20);
  S = play(cfg('cricket'), ['A', 'B'], D('T20 T19 T18 0 0 0 T17 T16 T15 0 0 0 Bull 25')); assert.equal(S.winner, 0);
});
test('Rund um die Uhr', () => {
  let S = play(cfg('clock'), ['A'], D('1 D2 5 T3')); assert.equal(board(S)[0].main, '4');
  S = play(cfg('clock', { fast: true }), ['A'], D('T1')); assert.equal(board(S)[0].main, '4');
  S = play(cfg('clock', { hit: 'D' }), ['A'], D('1 D1')); assert.equal(board(S)[0].main, 'D2');
  S = play(cfg('clock'), ['A'], D(Array.from({ length: 20 }, (_, i) => i + 1).join(' ') + ' 25')); assert.equal(S.winner, 0);
});
test('Shanghai, Halbieren, Bob, Highscore', () => {
  assert.equal(play(cfg('shanghai'), ['A', 'B'], D('1 D1 T1')).winner, 0);
  let S = play(cfg('half'), ['A', 'B'], D('1 2 3 20 20 1')); assert.equal(S.p[0].score, 20); assert.equal(S.p[1].score, 80);
  S = play(cfg('bob'), ['A'], D('1 1 1 D2 2 2')); assert.equal(S.p[0].score, 29);
  S = play(cfg('bob'), ['A'], D('0 '.repeat(15))); assert.equal(S.p[0].out, true); assert.equal(S.winner, 0);
  S = play(cfg('high', { rounds: 3 }), ['A', 'B'], D('T20 0 0 20 0 0 '.repeat(3))); assert.equal(S.winner, 0); assert.equal(S.p[0].scored, 180);
});
test('Killer und Rauswurf', () => {
  const c = { ...cfg('killer', { lives: 2 }), seed: [20, 1, 18] };
  let S = play(c, ['A', 'B', 'C'], D('D20 D1 D1')); assert.equal(S.p[1].lives, 0); assert.equal(S.turn, 2, 'B ist raus und wird übersprungen');
  S = play(c, ['A', 'B', 'C'], D('D20 D1 D1 0 0 0 D18 D18')); assert.equal(S.winner, 0);
  S = play(cfg('knock', { start: 101 }), ['A', 'B'], D('20 0 0 20')); assert.equal(S.p[0].score, 0);
  S = play(cfg('knock', { start: 101 }), ['A', 'B'], D('T20 T20')); assert.equal(S.last.bust, true); assert.equal(S.p[0].score, 0);
});
const T = (v, k = 3, b) => ({ n: 0, m: 0, v, k, ...(b && { b }) });
test('Summe der ganzen Runde statt einzelner Pfeile', () => {
  const c = cfg('x01');
  let S = play(c, ['A', 'B'], [T(180), T(60), T(100)]); assert.equal(S.p[0].rest, 221); assert.equal(S.p[1].rest, 441); assert.equal(S.p[0].thrown, 6); assert.equal(S.p[0].n180, 1); assert.equal(board(S)[0].avg, 140); assert.deepEqual(S.p[0].first, [280, 6]);
  S = play(c, ['A'], [T(180), T(180), T(141)]); assert.equal(S.winner, 0); assert.equal(S.p[0].high, 141); assert.equal(S.p[0].thrown, 9); assert.equal(S.p[0].outs, 0);
  S = play(cfg('x01', { start: 101 }), ['A', 'B'], [T(61), T(0), T(40, 1)]); assert.equal(S.winner, 0); assert.equal(S.p[0].thrown, 4);
  for (const t of [T(100), T(140), T(0, 3, true)]) { S = play(cfg('x01', { start: 101 }), ['A', 'B'], [t]); assert.equal(S.last.bust, true); assert.equal(S.p[0].rest, 101); assert.equal(S.turn, 1); }
  S = play(cfg('x01', { start: 170 }), ['A'], [...D('1 0 0'), T(169)]); assert.equal(S.last.bust, true, '169 ist kein Finish');
  S = play(c, ['A', 'B'], [...D('20 20'), T(60)]); assert.equal(S.p[0].rest, 461); assert.equal(S.p[1].rest, 441, 'angefangene Aufnahme wird abgeschlossen');
  S = play(cfg('high', { rounds: 3 }), ['A'], [T(60), T(60), T(60)]); assert.equal(S.winner, 0); assert.equal(S.p[0].score, 180);
  S = play(cfg('knock', { start: 101 }), ['A', 'B'], [T(60), T(60)]); assert.equal(S.p[0].score, 0);
  assert.ok(possible(180) && possible(177) && possible(0)); assert.ok(![181, 179, 169, -1, 1.5].some(possible)); assert.ok(sumWorks(c) && !sumWorks(cfg('cricket')));
});
test('Eigene Spiele', () => {
  const race = customGame({ id: 'e1', name: 'Mein Spiel', kind: 'race', cfg: { list: ['T20', 'D16', 'Bull'], need: 2 } });
  assert.equal(play(configure(race), ['A'], D('T20 T20 20 D16 D16 0 25 Bull')).winner, 0);
  const x = customGame({ id: 'e2', name: 'Kurz', kind: 'x01', cfg: { start: 60, in: 'straight', out: 'single' } }); assert.equal(play(configure(x), ['A'], D('T20')).winner, 0);
  const c = customGame({ id: 'e3', name: 'Zwanziger', kind: 'collect', cfg: { goal: 100, only: ['20'] } }); const S = play(configure(c), ['A'], D('19 20 D20')); assert.equal(S.p[0].score, 60); assert.match(hint(S), /40/);
});
test('jedes Spiel läuft mit zufälligen Würfen durch', () => {
  let s = 3; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (const g of GAMES) for (const o of [{}, ...g.options.flatMap(o => o.choices.map(([v]) => ({ [o.key]: v })))]) {
    const c = configure(g, o, rnd), T = []; let S;
    for (let i = 0; i < 400; i++) { const k = rnd(); T.push(k < 0.1 ? { n: 0, m: 0 } : k < 0.2 ? { n: 25, m: 1 + (rnd() < 0.5) } : { n: 1 + Math.floor(rnd() * 20), m: 1 + Math.floor(rnd() * 3) }); }
    S = play(c, ['A', 'B', 'C'], T); assert.equal(board(S).length, 3); assert.equal(ranking(S).length, 3); hint(S); assert.ok(S.p.every(p => Number.isFinite(p.scored)));
  }
});
test('Ziele', () => { assert.ok(matches('D', { n: 7, m: 2 })); assert.ok(!matches('T20', { n: 20, m: 2 })); assert.ok(matches('Bull', { n: 25, m: 1 })); assert.ok(!matches('20', { n: 0, m: 0 })); });
