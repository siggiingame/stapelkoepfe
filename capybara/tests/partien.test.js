import { test } from 'node:test';
import assert from 'node:assert/strict';
// Spiele für zwei über nachgebaute Server: einladen, spielen, Pause, neu laden, Anspruch, Schummeln.
import { Relay, sockets } from './relay.js';

globalThis.Path2D ??= class { addPath() {} ellipse() {} moveTo() {} lineTo() {} arcTo() {} closePath() {} };
const S = await import('../js/state.js');
const crypt = await import('../js/friends/crypt.js');
const { Net } = await import('../js/friends/net.js');
const { Book, profileOf } = await import('../js/friends/book.js');
const { Arena } = await import('../js/mp/arena.js');
const { RULES } = await import('../js/mp/rules.js');
const { scatter } = await import('../js/mp/regeln/schiffe.js');
const { seeded } = await import('../js/mp/rng.js');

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
      p.arena = new Arena({ net: p.net, crypt, book: p.book, now: () => clock.t, times: { pulse: 1e9, ...times }, disk: { load: () => p.match_ && JSON.parse(p.match_), save: m => { p.match_ = m && JSON.stringify(m); }, loadAll: () => p.all_ && JSON.parse(p.all_), saveAll: m => { p.all_ = m && JSON.stringify(m); } }, free: () => p.free !== false, look: () => profileOf(p.s, 'x').c[0], tell: (...n) => p.news.push(n) });
      p.book.start(); return p.arena.start();
    };
    p.kill = () => { p.arena.end(); p.net.close(); p.book.stop(); }; p.got = k => p.news.filter(n => n[0] === k); all.push(p); return p;
  };
  t.after(() => { for (const p of all) p.kill(); });
  const ps = names.map(phone); for (const p of ps) { await p.boot(); await p.book.claim(p.name); await p.arena.start(); }
  for (let i = 1; i < ps.length; i++) { ps[0].book.add((await ps[0].book.find(names[i]))[0]); await until(() => ps[i].book.asks.length, 'Freundschaftsanfrage'); ps[i].book.accept(ps[0].pk = ps[0].book.b.pk); await until(() => ps[0].arena.friends.length === i && ps[i].arena.friends.length === 1, 'Freunde'); }
  for (const p of ps) p.pk = p.book.b.pk; return { ps, clock, relays };
}

const HOUR = 3600e3, NEW = ['schach', 'memory', 'vier', 'schiffe', 'dame', 'wiese'], on = (p, id) => p.arena.matches.get(id), last = (p, k) => p.got(k).at(-1);
/** Einladen und annehmen. Liefert die Kennung der Partie. */
async function duel(a, b, t, opt) {
  const had = new Set(a.arena.matches.keys()); assert.equal(a.arena.invite(b.pk, t, opt), true); await until(() => b.arena.asked.get(a.pk)?.t === t, 'Einladung kommt an'); await b.arena.accept(a.pk);
  const id = () => [...a.arena.matches.keys()].find(k => !had.has(k)); await until(() => id() && on(a, id())?.table.ready && on(b, id())?.table.ready, 'beide spielen'); return id();
}
/** Ein Zug von dem, der dran ist. Liefert false, wenn gerade niemand etwas tun kann. */
function step(ps, id, r) {
  for (const p of ps) {
    const m = on(p, id), t = m?.table; if (!t?.st || t.over || p.arena.match !== m) continue; const { st, rules } = t;
    if (st.phase === 'setzen') { if (st.locks[m.seat] || t.sheets[m.seat].m.length) continue; m.priv.ships = scatter(r); assert.ok(p.arena.play(rules.lay(m.priv)), 'Aufstellung'); return true; }
    if (st.turn !== m.seat || t.at[m.seat] !== t.sheets[m.seat].m.length) continue; const list = rules.moves(st).filter(x => x < 30000); if (!list.length) continue; assert.ok(p.arena.play(list[Math.floor(r() * list.length)]), 'Zug'); return true;
  }
  return false;
}
async function play(ps, id, { real = 1e9, seed = 'x' } = {}) {
  const r = seeded(seed + id.length); let still = 0; while (ps.some(p => !on(p, id).done) && !ps.every(p => on(p, id).table.st.real >= real)) { if (ps.every(p => !(on(p, id).table.st.real >= real)) && step(ps, id, r)) still = 0; else { assert.ok(++still < 1500, 'Partie steht'); await wait(4); } }
}
const same = (a, b, id) => assert.deepEqual({ ...on(a, id).table.st, ev: 0 }, { ...on(b, id).table.st, ev: 0 }, 'beide sehen dasselbe');

for (const t of NEW) test(`${t}: einladen, spielen, Ergebnis, Revanche`, async x => {
  const { ps: [a, b] } = await world(x, ['anna', 'ben'], { proof: 400 }), id = await duel(a, b, t, t === 'memory' ? 24 : undefined); assert.equal(on(a, id).seat, 0); assert.equal(on(b, id).seat, 1); if (t === 'memory') assert.equal(on(b, id).table.st.size, 24);
  await play([a, b], id, { seed: t }); same(a, b, id); const [ra, rb] = [a, b].map(p => last(p, 'ende')[2]); assert.ok(ra && rb); assert.deepEqual(ra.order, rb.order); assert.equal(ra.draw, rb.draw); assert.ok(ra.why); assert.equal(ra.forfeit, false); assert.equal(a.got('ende').length, 1); assert.equal(on(a, id).table.proved, true);
  const first = on(a, id).table.first; a.arena.rematch(); await until(() => b.got('revanche').length); b.arena.rematch(); await until(() => [a, b].every(p => p.arena.match?.round === 1 && p.arena.match.table.ready), 'Revanche'); assert.equal(a.arena.match.table.st.turn === 1 - first || t === 'schiffe' || t === 'memory', true); assert.equal(a.arena.matches.size, 1);
  await play([a, b], a.arena.match.id, { real: 2 }); b.arena.giveUp(); await until(() => a.arena.match.done); const r = a.arena.match.result; assert.equal(r.place, 0); assert.equal(r.why, 'aufgabe'); assert.ok(r.forfeit); assert.ok(b.arena.match.result.quit);
});

test('Der Gastgeber ist beim Annehmen nicht da und kommt erst Stunden später', async x => {
  const { ps: [a, b], clock } = await world(x, ['anna', 'ben']); a.arena.invite(b.pk, 'vier'); await until(() => b.arena.asked.size); await until(() => [...a.arena.posts.values()].every(p => p.ok.size >= 2)); a.kill(); await b.arena.accept(a.pk); await until(() => b.arena.match); await until(() => [...b.arena.posts.values()].every(p => p.ok.size >= 2), 'angekommen');
  clock.t += 5 * HOUR; await a.boot(); await until(() => a.arena.match?.table.ready && b.arena.match?.table.ready, 'Partie geht los'); await play([a, b], a.arena.match.id);
});
for (const t of ['schach', 'memory', 'schiffe']) test(`${t}: beide laden mitten in der Partie neu`, async x => {
  const { ps: [a, b], clock } = await world(x, ['anna', 'ben'], { proof: 400 }), id = await duel(a, b, t); for (const real of [5, 11]) { await play([a, b], id, { real, seed: t }); step([a, b], id, seeded('mitten')); a.kill(); b.kill(); clock.t += 5000; await Promise.all([a.boot(), b.boot()]); await until(() => a.arena.match?.id === id && b.arena.match?.id === id, 'Partie ist wieder da'); }
  await play([a, b], id, { seed: t }); same(a, b, id); assert.ok(a.arena.match.result); assert.equal(a.arena.match.table.bad, -1);
  a.news = []; a.kill(); await a.boot(); await until(() => a.got('ende').length, 'Ergebnis ist nach dem Neuladen noch da'); assert.deepEqual(last(a, 'ende')[2].order, on(b, id).result.order);
});
test('Drei Partien gleichzeitig, Pause und zurück', async x => {
  const { ps: [a, b, c] } = await world(x, ['anna', 'ben', 'cleo']), one = await duel(a, b, 'dame'); await play([a, b], one, { real: 4 }); const two = await duel(a, c, 'wiese'); assert.equal(a.arena.match.id, two === a.arena.match.id ? two : one); a.arena.show(two); await play([a, c], two, { real: 6 }); const three = await duel(a, b, 'memory', 16);
  assert.equal(a.arena.matches.size, 3); a.arena.show(three); b.arena.show(three); await play([a, b], three); assert.ok(on(a, three).result);
  a.arena.park(); assert.equal(a.arena.match, null); b.arena.show(one); a.news = []; const mb = on(b, one); if (mb.table.st.turn === mb.seat) { step([b], one, seeded('p')); await until(() => on(a, one).table.st.real === 5); assert.equal(a.got('dran').length, 1, 'einmal Bescheid'); } a.arena.show(one); await play([a, b], one); same(a, b, one); a.arena.show(two); await play([a, c], two); same(a, c, two);
});
test('Internet weg und wieder da', async x => {
  const { ps: [a, b] } = await world(x, ['anna', 'ben']), id = await duel(a, b, 'wiese'); await play([a, b], id, { real: 5 }); const me = on(a, id).table.st.turn === 0 ? a : b, other = me === a ? b : a; me.wire.on = false; for (const l of me.net.lines) l.ws?.close?.(); step([me], id, seeded('o')); await wait(60); assert.equal(on(other, id).table.st.real, 5); me.wire.on = true; me.net.close(); const all = me.all_; me.kill(); me.all_ = all; await me.boot(); await until(() => on(other, id).table.st.real >= 6, 'Zug kommt nach'); await play([a, b], id);
});
test('Zurückziehen, ablehnen, ablaufen, beide zugleich, höchstens zehn', async x => {
  const { ps: [a, b], clock } = await world(x, ['anna', 'ben']); a.arena.invite(b.pk, 'schach'); await until(() => b.arena.asked.size); a.arena.withdraw(b.pk); await until(() => !b.arena.asked.size); assert.equal(a.arena.sent.size, 0);
  clock.t += 2000; a.arena.invite(b.pk, 'schach'); await until(() => b.arena.asked.size); b.arena.decline(a.pk); await until(() => a.got('absage').length); clock.t += 2000; a.arena.invite(b.pk, 'dame'); await until(() => b.arena.asked.get(a.pk)?.t === 'dame'); clock.t += 25 * HOUR; a.arena.pulse(); b.arena.pulse(); assert.equal(b.arena.asked.size, 0); assert.equal(a.arena.sent.get(b.pk).st, 'weg'); await assert.rejects(b.arena.accept(a.pk), code('abgelaufen'));
  assert.throws(() => a.arena.invite(b.pk, 'memory', 20), code('auswahl')); clock.t += 2000; a.arena.invite(b.pk, 'vier'); b.arena.invite(a.pk, 'vier'); await until(() => [a, b].every(p => p.arena.match?.table.ready), 'beide zugleich'); await wait(80); assert.equal(a.arena.matches.size, 1); assert.equal(b.arena.matches.size, 1); assert.equal(a.arena.match.id, b.arena.match.id);
  for (let i = 1; i < 10; i++) { clock.t += 2000; await duel(a, b, 'vier'); } clock.t += 2000; assert.throws(() => a.arena.invite(b.pk, 'vier'), code('zuviele'));
});
test('Zugesagt, aber der Gast überlegt es sich: niemand hängt fest', async x => {
  const { ps: [a, b], clock } = await world(x, ['anna', 'ben']); a.arena.invite(b.pk, 'dame'); await until(() => b.arena.asked.size); a.kill(); await b.arena.accept(a.pk); b.arena.giveUp(); await until(() => b.got('geplatzt').length); assert.equal(b.arena.matches.size, 0); await wait(40); clock.t += HOUR; await a.boot(); await until(() => a.got('absage').length || a.got('geplatzt').length, 'Gastgeber erfährt es'); assert.equal(a.arena.matches.size, 0);
});
test('Sieg beanspruchen nach einem Tag, und wer dabei lügt, bekommt nichts', async x => {
  const { ps: [a, b], clock } = await world(x, ['anna', 'ben']), id = await duel(a, b, 'vier'); await play([a, b], id, { real: 9 }); const late = on(a, id).table.st.turn === 0 ? a : b, good = late === a ? b : a; assert.equal(good.arena.skip(), false); await until(() => [...late.arena.posts.values()].every(p => p.ok.size >= 2)); late.kill(); clock.t += 23 * HOUR; assert.equal(good.arena.mayClaim(), false); clock.t += 2 * HOUR; assert.equal(good.arena.skip(), true); assert.equal(good.arena.match.result.place, 0); await late.boot(); await until(() => on(late, id)?.done); assert.equal(on(late, id).table.bad, -1); assert.equal(on(late, id).result.place, 1); assert.ok(on(late, id).result.quit);
  clock.t += 5000; const two = await duel(a, b, 'dame'); a.arena.show(two); b.arena.show(two); await play([a, b], two, { real: 4 }); const poor = on(a, two).table.st.turn === 0 ? a : b, liar = poor === a ? b : a, m = on(liar, two); clock.t += HOUR; m.table.skip(m.seat); liar.arena.send(m); await until(() => on(poor, two).table.over, 'kommt an'); assert.equal(on(poor, two).table.bad, m.seat); assert.equal(on(poor, two).result, null);
});
test('Aufgeben aus der Liste, Remis, geänderter Zug', async x => {
  const { ps: [a, b] } = await world(x, ['anna', 'ben']), id = await duel(a, b, 'schach'); await play([a, b], id, { real: 6 }); const p = on(a, id).table.st.turn === 0 ? a : b, q = p === a ? b : a; assert.ok(p.arena.play(30001)); await until(() => on(q, id).table.st.offer >= 0); assert.ok(q.arena.play(30002)); await until(() => on(p, id).done); assert.equal(on(p, id).result.draw, true); assert.equal(on(p, id).result.why, 'einig');
  const two = await duel(a, b, 'vier'); a.arena.show(two); b.arena.show(two); await play([a, b], two, { real: 6 }); const m = on(a, two), sheet = m.table.sheets[0]; sheet.m[1] = (sheet.m[1] + 1) % 7; a.arena.send(m); await until(() => on(b, two).table.over); assert.equal(on(b, two).table.bad, 0); assert.equal(on(b, two).result, null);
  const three = await duel(a, b, 'wiese'); b.arena.show(three); b.arena.park(); b.arena.giveUp(three); await until(() => !a.arena.matches.has(three) || on(a, three).table.over);
});
test('Auf den Servern steht nichts Lesbares, und Verdecktes nicht einmal im Blatt', async x => {
  const { ps: [a, b], relays } = await world(x, ['anna', 'ben']), id = await duel(a, b, 'schiffe'); await play([a, b], id, { real: 3 }); const m = on(a, id); assert.ok(m.priv.ships); for (const s of [m.priv.h, m.secret]) for (const r of Object.values(relays)) assert.ok(![...r.events.values()].some(e => JSON.stringify(e).includes(s)));
  const seen = JSON.stringify(on(b, id).table.sheets[0]); assert.ok(!seen.includes(m.priv.h)); assert.ok(!seen.includes(JSON.stringify(m.priv.ships))); assert.equal(on(b, id).table.sheets[0].h, undefined);
});
