import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Relay, sockets } from './relay.js';

globalThis.Path2D ??= class { addPath() {} ellipse() {} moveTo() {} lineTo() {} arcTo() {} closePath() {} };
const S = await import('../js/state.js');
const crypt = await import('../js/friends/crypt.js');
const { Net } = await import('../js/friends/net.js');
const { Book, profileOf } = await import('../js/friends/book.js');
const { Arena } = await import('../js/mp/arena.js');
const { RULES } = await import('../js/mp/rules.js');

const T0 = new Date(2027, 0, 5, 12).getTime(), HOSTS = ['a', 'b', 'c', 'd'], wait = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, what) { for (let i = 0; i < 900; i++) { if (await fn()) return; await wait(5); } assert.fail(what); }
const code = c => e => { assert.equal(e.code, c); return true; };

async function world(t, names, times = {}) {
  const relays = Object.fromEntries(HOSTS.map(h => [h, new Relay()])), clock = { t: T0 }, all = [];
  const phone = name => {
    const p = { name, news: [], wire: { on: true }, book_: null, match_: null, s: S.newGame(T0) }; S.adopt(p.s, { name, fur: 'klassisch' }, T0, () => 0.1);
    p.boot = () => {
      p.Socket = sockets(relays, p.wire); p.net = new Net({ servers: HOSTS, Socket: p.Socket, first: 15, settle: 4 });
      p.book = new Book({ net: p.net, crypt, now: () => clock.t, rest: 5, disk: { load: () => p.book_ && JSON.parse(p.book_), save: b => { p.book_ = JSON.stringify(b); } }, snapshot: n => profileOf(p.s, n), tell: () => p.arena?.changed() });
      p.arena = new Arena({ net: p.net, crypt, book: p.book, now: () => clock.t, times: { pulse: 1e9, ...times }, disk: { load: () => p.match_ && JSON.parse(p.match_), save: m => { p.match_ = m && JSON.stringify(m); } }, look: () => profileOf(p.s, 'x').c[0], tell: (...n) => p.news.push(n) });
      p.book.start(); return p.arena.start();
    };
    p.kill = () => { p.arena.end(); p.net.close(); p.book.stop(); }; p.got = k => p.news.filter(n => n[0] === k); all.push(p); return p;
  };
  t.after(() => { for (const p of all) p.kill(); });
  const ps = names.map(phone); for (const p of ps) { await p.boot(); await p.book.claim(p.name); await p.arena.start(); }
  for (let i = 1; i < ps.length; i++) { ps[0].book.add((await ps[0].book.find(names[i]))[0]); await until(() => ps[i].book.asks.length, 'Freundschaftsanfrage'); ps[i].book.accept(ps[0].pk = ps[0].book.b.pk); await until(() => ps[0].arena.friends.length === i && ps[i].arena.friends.length === 1, 'Freunde'); }
  for (const p of ps) p.pk = p.book.b.pk; return { ps, clock, relays };
}
async function playOut(ps, cap = 3000) {
  for (let k = 7; cap--;) {
    const m = ps[0].arena.match; if (m.table.over) break; k = (k * 1103515245 + 12345) % 2147483648; const seat = m.table.st.turn, p = ps.find(q => q.arena.match.seat === seat), t = p.arena.match.table; const list = t.rules.moves(t.st);
    assert.ok(p.arena.play(list[k % list.length]), 'Zug'); const ply = t.st.ply; await until(() => ps.every(q => q.arena.match.table.st.ply >= ply || q.arena.match.table.over), `Zug ${ply} kommt nicht an`);
  }
  await until(() => ps.every(p => p.got('ende').length), 'alle fertig');
}

test('Einladen, annehmen, spielen, Revanche', async t => {
  const { ps: [a, b] } = await world(t, ['anna', 'ben']); await until(() => a.arena.state(b.pk) === 'da' && b.arena.state(a.pk) === 'da', 'online');
  assert.equal(a.arena.invite(b.pk, 'ttt'), true); assert.equal(a.arena.invite(b.pk, 'ttt'), false, 'keine doppelte Einladung'); await until(() => b.arena.asked.size, 'Einladung'); const [, q] = b.got('einladung')[0]; assert.equal(q.name, 'anna'); assert.equal(q.t, 'ttt');
  await b.arena.accept(a.pk); await until(() => a.arena.match?.table.ready && b.arena.match?.table.ready, 'Partie startet'); assert.equal(a.arena.match.table.first, b.arena.match.table.first); assert.equal(a.arena.match.roster[1].n, 'ben');
  await until(() => a.arena.state(b.pk) === 'spielt', 'Anzeige: spielt gerade'); assert.throws(() => a.arena.invite(b.pk, 'ttt'), code('spielt'));
  await playOut([a, b]); assert.deepEqual(a.got('ende')[0][2].order, b.got('ende')[0][2].order); assert.equal(b.got('einladung').length, 1); const first = a.arena.match.table.first, id = a.arena.match.id;
  a.arena.rematch(); await until(() => b.got('revanche').length, 'Revanche-Wunsch'); assert.equal(a.arena.match.round, 0); b.arena.rematch(); await until(() => a.arena.match.round === 1 && b.arena.match.round === 1 && a.arena.match.table.ready && b.arena.match.table.ready, 'Revanche');
  assert.equal(a.arena.match.table.st.turn, 1 - first, 'der andere fängt an'); assert.notEqual(a.arena.match.id, id); assert.deepEqual(a.arena.match.wins, b.arena.match.wins);
  await a.arena.leave(); await until(() => b.arena.match.table.over, 'Aufgabe'); const r = b.arena.match.table.result(b.arena.match.seat); assert.equal(r.place, 0); assert.ok(r.forfeit); assert.equal(a.match_, null);
});

test('Ablehnen, zurückziehen, ablaufen, besetzt', async t => {
  const { ps: [a, b, c] } = await world(t, ['anna', 'ben', 'cleo'], { invite: 400 });
  a.arena.invite(b.pk, 'ttt'); await until(() => b.arena.asked.size); b.arena.decline(a.pk); await until(() => a.got('absage').length, 'Absage'); assert.equal(a.got('absage')[0][1].st, 'nein'); assert.equal(a.arena.invite(b.pk, 'ttt'), true, 'danach geht es wieder'); await until(() => b.arena.asked.size, 'zweite Einladung'); 
  a.arena.withdraw(b.pk); await until(() => b.got('einladungweg').some(n => n[2] === 'zurückgezogen'), 'zurückgezogen'); assert.equal(b.arena.asked.size, 0); await assert.rejects(b.arena.accept(a.pk), code('abgelaufen'));
  a.arena.invite(b.pk, 'ttt'); await until(() => b.arena.asked.size); await until(() => b.got('einladungweg').some(n => n[2] === 'abgelaufen') && a.got('gast').some(n => n[1].st === 'weg'), 'abgelaufen');
  a.arena.invite(b.pk, 'ttt'); await until(() => b.arena.asked.size); await b.arena.accept(a.pk); await until(() => a.arena.match?.table.ready && b.arena.match?.table.ready); assert.throws(() => c.arena.invite(b.pk, 'ttt'), code('fremd'));
  c.arena.invite(a.pk, 'ttt'); await until(() => c.got('absage').some(n => n[1].st === 'besetzt'), 'besetzt'); assert.equal(a.got('einladung').length, 0);
});

test('Laden sich beide gleichzeitig ein, entsteht genau eine Partie', async t => {
  const { ps: [a, b] } = await world(t, ['anna', 'ben']); a.arena.invite(b.pk, 'ttt'); b.arena.invite(a.pk, 'ttt'); await until(() => a.arena.match?.table.ready && b.arena.match?.table.ready, 'Partie'); assert.equal(a.arena.match.g, b.arena.match.g);
});

test('Ärgern zu viert mit Neuladen und Verbindungsabbruch mittendrin', async t => {
  const { ps } = await world(t, ['anna', 'ben', 'cleo', 'dora']), [a, ...rest] = ps; for (const p of rest) a.arena.invite(p.pk, 'aergern'); for (const p of rest) { await until(() => p.arena.asked.size, 'Einladung'); await p.arena.accept(a.pk); }
  await until(() => ps.every(p => p.arena.match?.table.ready), 'alle vier'); assert.equal(new Set(ps.map(p => p.arena.match.seat)).size, 4);
  const step = async n => { for (let i = 0; i < n; i++) { const st = a.arena.match.table.st, p = ps.find(q => q.arena.match.seat === st.turn), m = p.arena.match, list = m.table.rules.moves(m.table.st); assert.ok(p.arena.play(list[0])); const ply = m.table.st.ply; await until(() => ps.filter(q => q.wire.on).every(q => q.arena.match.table.st.ply >= ply), 'Zug kommt an'); } };
  await step(24); const b = ps[1], ply = b.arena.match.table.st.ply; b.kill(); b.news = []; await b.boot(); await until(() => b.arena.match?.table.st?.ply === ply, 'nach dem Neuladen gleich weit'); assert.deepEqual(b.arena.match.table.st.pos, a.arena.match.table.st.pos); await step(12);
  const c = ps[2]; while (a.arena.match.table.st.turn === c.arena.match.seat) await step(1); c.wire.on = false; c.Socket.cut(); while (a.arena.match.table.st.turn !== c.arena.match.seat) await step(1); c.wire.on = true; c.net.refresh();
  await until(() => c.arena.match.table.st.ply === a.arena.match.table.st.ply, 'nach dem Abbruch gleich weit'); await step(12);
});

test('Wer zu lange weg ist, hält die anderen nicht auf', async t => {
  const { ps: [a, b], clock } = await world(t, ['anna', 'ben']); a.arena.invite(b.pk, 'aergern'); await until(() => b.arena.asked.size); await b.arena.accept(a.pk); await until(() => a.arena.table.length === 1, 'Zusage'); assert.equal(await a.arena.go(), true); await until(() => a.arena.match?.table.ready && b.arena.match?.table.ready);
  while (a.arena.match.table.st.turn === a.arena.match.seat) a.arena.play(a.arena.match.table.rules.moves(a.arena.match.table.st)[0]); assert.equal(a.arena.skip(), false, 'noch da'); clock.t += 60e3; assert.equal(a.arena.skip(), true); const r = a.arena.match.table.result(a.arena.match.seat); assert.equal(r.place, 0); assert.ok(r.forfeit);
});

test('Neuladen zählt keinen Sieg doppelt, Unentschieden bleiben stehen, und der alte Tisch erfährt vom Weggehen', async t => {
  const { ps: [a, b, c] } = await world(t, ['anna', 'ben', 'carl']); const both = [a, b]; a.arena.invite(b.pk, 'ttt'); await until(() => b.arena.asked.size, 'Einladung'); await b.arena.accept(a.pk); await until(() => both.every(p => p.arena.match?.table.ready), 'Start');
  const round = async cells => { for (const i of cells) { const p = both.find(q => q.arena.match.seat === a.arena.match.table.st.turn), ply = p.arena.match.table.st.ply; assert.ok(p.arena.play(i)); await until(() => both.every(q => q.arena.match.table.st.ply > ply), 'Zug'); } };
  const again = async () => { const r = a.arena.match.round; a.arena.rematch(); b.arena.rematch(); await until(() => both.every(p => p.arena.match.round === r + 1 && p.arena.match.table.ready), 'Revanche'); };
  const draw = [0, 1, 2, 4, 3, 5, 7, 6, 8]; await round(draw); await again(); await round(draw); assert.equal(a.arena.match.draws, 2); await again(); const first = a.arena.match.table.first; await round([0, 3, 1, 4, 2]); assert.equal(a.arena.match.wins[first], 1);
  a.arena.send(a.arena.match); await a.arena.out; a.kill(); await a.boot(); await until(() => a.arena.match?.table.over, 'wieder da'); assert.equal(a.arena.match.wins[first], 1, 'nicht doppelt'); assert.equal(a.arena.match.draws, 2);
  c.arena.invite(a.pk, 'ttt'); await until(() => a.arena.asked.size, 'andere Einladung'); await a.arena.accept(c.pk); await until(() => a.arena.match?.roster.some(p => p.pk === c.pk), 'neue Partie'); await until(() => b.arena.match.table.sheets[1 - b.arena.match.seat].re === -1, 'b weiß Bescheid');
  a.arena.end(); assert.equal(a.arena.mine.length, 0, 'keine alten Zettel');
});

test('Fremde kommen an keine Partie, und auf den Servern ist nichts lesbar', async t => {
  const { ps: [a, b, c], relays } = await world(t, ['anna', 'ben', 'cleo']); a.arena.invite(b.pk, 'ttt'); await until(() => b.arena.asked.size); await b.arena.accept(a.pk); await until(() => a.arena.match?.table.ready && b.arena.match?.table.ready); const m = a.arena.match;
  const ev = await crypt.sign(c.book.b, { kind: 34785, at: Math.floor(T0 / 1000) + 50, tags: [['d', m.d]], content: await crypt.seal(await m.key(), { c: 'a'.repeat(64), q: 1 }) }); a.arena.arrive(ev); await a.arena.line; assert.ok(!m.table.over);
  for (const e of relays.a.events.values()) assert.ok(!/ttt|anna|ben|"inv"/.test(e.content + JSON.stringify(e.tags)), 'lesbar'); assert.ok(RULES.ttt);
});
