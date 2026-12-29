import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Store, pack, unpack } from '../js/store.js';
import { GAMES, configure, play } from '../js/games.js';

const disk = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const D = t => t.split(' ').map(x => ({ n: +x.slice(1), m: 'xsdt'.indexOf(x[0]) }));
const round = (store, id, chosen, ids, text) => { const T = D(text); return store.addMatch(play(configure(GAMES.find(g => g.id === id), chosen), ids.map(i => store.player(i).name), T), ids, T); };

test('Overall über mehrere Matches, gewichtet nach Pfeilen', () => {
  const s = new Store(disk()), a = s.addPlayer('A').id, b = s.addPlayer('B').id;
  round(s, 'x01', { start: 101 }, [a, b], 't20 s1 d20'); // 101 mit 3 Pfeilen
  round(s, 'high', { rounds: 3 }, [a], 's20 s20 s20 x0 x0 x0 x0 x0 x0'); // 60 mit 9
  assert.equal(s.stats(a).avg, 161 / 12 * 3); assert.equal(s.stats(a).wins, 1); assert.equal(s.stats(b).avg, 0); assert.equal(s.stats(b).versus, 1);
  round(s, 'clock', {}, [a], 's1 s2 s3'); assert.equal(s.stats(a).avg, 161 / 12 * 3, 'Rund um die Uhr verändert den Schnitt nicht'); assert.equal(s.stats(a).games, 3);
});
test('ein zurückgenommenes Match verschwindet aus dem Schnitt', () => { const s = new Store(disk()), a = s.addPlayer('A').id, m = round(s, 'x01', { start: 101 }, [a], 't20 s1 d20'); s.dropMatch(m.id); assert.equal(s.stats(a).games, 0); });
test('Trefferbild gehört zum richtigen Spieler', () => {
  const s = new Store(disk()), a = s.addPlayer('A').id, b = s.addPlayer('B').id, T = Array.from({ length: 6 }, (_, i) => ({ n: 20, m: 1, x: i, y: -130 })); s.addMatch(play(configure(GAMES[0]), ['A', 'B'], T), [a, b], T);
  assert.deepEqual(s.stats(b).hits.map(h => h.x), [3, 4, 5]);
});
test('speichern, laden, sichern', () => {
  const d = disk(), s = new Store(d); s.addPlayer(' Siggi '); assert.equal(s.addPlayer('siggi').id, s.d.players[0].id); assert.equal(new Store(d).d.players[0].name, 'Siggi');
  const t = new Store(disk()); assert.equal(t.restore('{"x":1}'), false); assert.equal(t.restore('kaputt'), false); assert.equal(t.restore(s.backup()), true); assert.equal(t.d.players.length, 1);
  const w = [{ n: 20, m: 3, x: -4, y: -103 }, { n: 0, m: 0 }, { n: 25, m: 2 }, { n: 0, m: 0, v: 60, k: 3 }, { n: 0, m: 0, v: 0, k: 3, b: true }]; assert.deepEqual(unpack(pack(w)), w);
});
