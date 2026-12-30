import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Relay, sockets } from './relay.js';

globalThis.Path2D ??= class { addPath() {} ellipse() {} moveTo() {} lineTo() {} arcTo() {} closePath() {} };
const S = await import('../js/state.js');
const crypt = await import('../js/friends/crypt.js');
const { Net, SERVERS } = await import('../js/friends/net.js');
const { Book, LIST, KIND, LIMIT, tidy, wrong, guestState, profileOf, cleanText } = await import('../js/friends/book.js');

const T0 = new Date(2026, 11, 29, 10, 0).getTime(), H = 3600e3, DAY = 24 * H, HOSTS = ['a', 'b', 'c', 'd', 'e'];
const wait = ms => new Promise(r => setTimeout(r, ms));
/** Wartet, bis etwas stimmt, höchstens zwei Sekunden. */
async function until(fn, what = 'nichts passiert') { for (let i = 0; i < 400; i++) { if (await fn()) return; await wait(5); } assert.fail(what); }
const code = c => e => { assert.equal(e.code, c, `erwartet „${c}“, war „${e.code || e.stack}“`); return true; };

/** Eine kleine Welt mit fünf Servern und beliebig vielen Handys. */
function world() {
  const w = { relays: Object.fromEntries(HOSTS.map(h => [h, new Relay()])), clock: { t: T0 }, all: [] };
  w.phone = (name, fur = 'honig') => {
    const p = { wire: { on: true }, news: [], disk: null, clock: { skew: 0 } }; p.s = S.newGame(T0); p.s.furs[fur] = true; S.adopt(p.s, { name, fur }, T0, () => 0.1);
    p.boot = () => {
      p.Socket = sockets(w.relays, p.wire); p.net = new Net({ servers: HOSTS, Socket: p.Socket, first: 15, settle: 4 });
      p.book = new Book({ net: p.net, crypt, now: () => w.clock.t + p.clock.skew, rest: 5, disk: { load: () => p.disk && JSON.parse(p.disk), save: b => { p.disk = JSON.stringify(b); } }, snapshot: n => profileOf(p.s, n), tell: (...n) => p.news.push(n) });
      p.book.start(); return p.book;
    };
    p.offline = () => { p.wire.on = false; p.Socket.cut(); }; p.online = () => { p.wire.on = true; p.net.refresh(); };
    p.with = other => p.book.mate(other.book.b.pk); w.all.push(p); p.boot(); return p;
  };
  w.events = () => Object.values(w.relays).flatMap(r => [...r.events.values()]);
  w.end = () => { for (const p of w.all) p.book.stop(); };
  return w;
}
/** Zwei Handys, deren Besitzer schon befreundet sind. */
async function pair(t) {
  const w = world(); t.after(w.end); const a = w.phone('Mochi'), b = w.phone('Keks', 'panda'); await a.book.claim('anna'); await b.book.claim('ben');
  a.book.add((await a.book.find('ben'))[0]); await until(() => b.book.asks.length, 'Anfrage kommt nicht an'); b.book.accept(a.book.b.pk);
  await until(() => a.with(b).st === 'ok' && b.with(a).st === 'ok', 'keine Freundschaft'); return { w, a, b };
}
const texts = (p, other) => p.with(other).chat.map(q => (q.me ? '> ' : '< ') + (q.x ?? (q.g || q.w ? `[${q.g || q.w}]` : `(${q.v})`)));

test('Freundesnamen: aufräumen und prüfen', () => {
  assert.equal(tidy('  @Mochi Fan. '), 'Mochi_Fan'); assert.equal(tidy('https://beispiel.de/capybara/#freund=k%C3%A4se'), 'käse'); assert.equal(tidy('Schau: https://x.de/#freund=lena_7 bis dann'), 'lena_7');
  for (const good of ['abc', 'Mochi_Fan', 'jürgen.7', 'x-1-y', 'a234567890123456']) assert.equal(wrong(good), '', good);
  for (const bad of ['', 'ab', 'a2345678901234567', '_abc', 'mo chi', 'mochi!', 'мочи', '<b>x</b>', '🐹🐹🐹']) assert.notEqual(wrong(bad), '', bad);
});

test('Verschlüsselung: nur die beiden Freunde können lesen, Änderungen fallen auf', async () => {
  const a = crypt.newKeys(), b = crypt.newKeys(), c = crypt.newKeys(), key = (me, other, from, to) => crypt.letterKey(me.sk, other.pk, from.pk, to.pk);
  const box = await crypt.seal(await key(a, b, a, b), { x: 'Hallo Ä 🐹' }); assert.ok(!/Hallo/.test(atob(box)));
  assert.deepEqual(await crypt.unseal(await key(b, a, a, b), box), { x: 'Hallo Ä 🐹' });
  assert.equal(await crypt.unseal(await key(c, a, a, b), box), null, 'Fremde'); assert.equal(await crypt.unseal(await key(b, a, b, a), box), null, 'Gegenrichtung'); assert.equal(await crypt.unseal(await key(b, a, a, b), 'kaputt!'), null);
  const e = await crypt.sign(a, { kind: KIND, at: 5, tags: [['d', 'x']], content: box }); assert.equal(await crypt.genuine(e), true);
  for (const change of [{ content: 'x' }, { created_at: 6 }, { tags: [['d', 'y']] }, { pubkey: b.pk }, { sig: 'f'.repeat(128) }]) assert.equal(await crypt.genuine({ ...e, ...change }), false, JSON.stringify(change).slice(0, 40));
  const k = await crypt.nameKey('mochi'); assert.match(k.addr, /^[0-9a-f]{32}$/); assert.match(k.key, /^[0-9a-f]{64}$/); assert.notEqual((await crypt.nameKey('mochj')).addr, k.addr);
});

test('Einen Namen bekommt nur, wer zuerst da ist, egal ob groß oder klein geschrieben', async t => {
  const w = world(); t.after(w.end); const a = w.phone('Mochi'), b = w.phone('Keks'); await a.book.claim('Mochi_Fan'); assert.equal(a.book.name, 'Mochi_Fan');
  await assert.rejects(b.book.claim('mochi_fan'), code('vergeben')); assert.equal(b.book.name, ''); await assert.rejects(b.book.claim('x'), code('name')); await b.book.claim('keks.99'); assert.equal(b.book.name, 'keks.99');
  assert.ok(!w.events().some(e => /mochi|keks/i.test(JSON.stringify(e))), 'Namen stehen lesbar auf dem Server');
});

test('Ohne genug Server gibt es keinen Namen und kein „gibt es nicht“', async t => {
  const w = world(); t.after(w.end); const a = w.phone('Mochi'); a.wire.on = false; await assert.rejects(a.book.claim('anna'), code('netz')); assert.equal(a.book.name, '');
  a.online(); for (const h of ['a', 'b', 'c']) w.relays[h].down = true; await assert.rejects(a.book.claim('anna'), code('netz')); for (const h of ['a', 'b', 'c']) w.relays[h].down = false;
  await a.book.claim('anna'); await assert.rejects(a.book.find('gibtsnicht'), code('fehlt')); await assert.rejects(a.book.find('Anna'), code('ich')); a.offline(); await assert.rejects(a.book.find('gibtsnicht'), code('netz'));
});

test('Mit dem Namen sieht man sofort die Capybaras des anderen', async t => {
  const w = world(); t.after(w.end); const a = w.phone('Mochi'), b = w.phone('Keks', 'panda'); b.s.wear.krone = true; b.s.capys[0].outfit.hat = 'krone'; b.s.level = 7; await a.book.claim('anna'); await b.book.claim('Ben');
  const [x] = await a.book.find(' BEN '), s = guestState(x.prof, T0); assert.equal(x.name, 'Ben'); assert.equal(s.level, 7); assert.equal(s.capys[0].name, 'Keks'); assert.equal(s.capys[0].fur, 'panda'); assert.equal(s.capys[0].outfit.hat, 'krone');
  assert.equal(S.need(s.capys[0]), null, 'beim Besuch ist niemand hungrig'); assert.equal(S.giftReady(s, T0), false, 'fremdes Tagesgeschenk bleibt zu');
  assert.ok(!/coins|pantry|food|sleeping/.test(JSON.stringify(x.prof)), 'zu viel verraten');
});

test('Anfrage, annehmen, schreiben, bestätigen', async t => {
  const { a, b } = await pair(t); assert.equal(b.with(a).name, 'anna'); assert.equal(a.with(b).prof.c[0].n, 'Keks');
  a.book.say(b.book.b.pk, 'Hallo Ben!'); a.book.say(b.book.b.pk, '  Wie   geht es?\n '); await until(() => b.with(a).chat.length === 2); b.book.say(a.book.b.pk, 'Gut!'); await until(() => a.with(b).chat.length === 3);
  assert.deepEqual(texts(b, a), ['< Hallo Ben!', '< Wie geht es?', '> Gut!']); assert.deepEqual(texts(a, b), ['> Hallo Ben!', '> Wie geht es?', '< Gut!']); assert.equal(b.book.count, 2);
  await until(() => a.with(b).out.length === 0, 'nicht bestätigt'); assert.equal(a.book.way(a.with(b), a.with(b).chat[0]), 2); b.book.read(a.book.b.pk); assert.equal(b.book.count, 0);
});

test('Fragen beide gleichzeitig, sind sie sofort Freunde', async t => {
  const w = world(); t.after(w.end); const a = w.phone('Mochi'), b = w.phone('Keks'); await a.book.claim('anna'); await b.book.claim('ben'); const [x] = await a.book.find('ben'), [y] = await b.book.find('anna'); a.book.add(x); b.book.add(y);
  await until(() => a.with(b)?.st === 'ok' && b.with(a)?.st === 'ok'); assert.equal(a.book.asks.length + b.book.asks.length, 0);
});

test('Auf den Servern ist nichts lesbar, und es bleibt nur das Neueste liegen', async t => {
  const { w, a, b } = await pair(t); for (let i = 0; i < 6; i++) a.book.say(b.book.b.pk, `Geheimnis ${i}`); a.book.give(b.book.b.pk, 'food', 'melone'); await until(() => b.with(a).chat.length === 7); await until(() => a.with(b).out.length === 0);
  const all = JSON.stringify(w.events()); for (const word of ['Geheimnis', 'melone', 'Mochi', 'Keks', 'anna', 'ben']) assert.ok(!all.includes(word), `„${word}“ ist lesbar`);
  for (const r of Object.values(w.relays)) assert.equal(r.events.size, 4, 'zwei Profile und zwei Briefe'); for (const e of w.events()) assert.ok(Number(e.tags.find(q => q[0] === 'expiration')[1]) > T0 / 1000 + 150 * 86400);
});

test('Ist der andere offline, kommt später alles in der richtigen Reihenfolge an', async t => {
  const { w, a, b } = await pair(t); b.book.stop(); for (const x of ['eins', 'zwei', 'drei']) { w.clock.t += 60e3; a.book.say(b.book.b.pk, x); } await until(() => a.book.way(a.with(b), a.with(b).chat[2]) === 1, 'nicht abgeschickt');
  w.clock.t += 5 * DAY; b.boot(); await until(() => b.with(a).chat.length === 3); assert.deepEqual(texts(b, a), ['< eins', '< zwei', '< drei']); await until(() => a.with(b).out.length === 0);
});

test('Ist man selbst offline, wartet die Nachricht und geht später von allein raus', async t => {
  const { a, b } = await pair(t); a.offline(); a.book.say(b.book.b.pk, 'Aus dem Tunnel'); await wait(40); assert.equal(a.book.way(a.with(b), a.with(b).chat[0]), 0); assert.equal(b.with(a).chat.length, 0);
  a.book.stop(); a.boot(); assert.equal(texts(a, b).length, 1, 'nach dem Neustart noch da'); a.wire.on = true; a.net.refresh(); await until(() => b.with(a).chat.length === 1); await until(() => a.book.way(a.with(b), a.with(b).chat[0]) === 2);
});

test('Geschenke: ankommen, einmal auspacken, höchstens fünf am Tag', async t => {
  const { w, a, b } = await pair(t), pk = b.book.b.pk; a.s.pantry.torte = 1; assert.equal(S.giveAway(a.s, 'food', 'torte'), true); assert.equal(S.giveAway(a.s, 'food', 'torte'), false); a.book.give(pk, 'food', 'torte'); await until(() => b.book.gifts.length === 1);
  const { m, q } = b.book.gifts[0], had = b.s.pantry.torte || 0, take = (kind, id) => S.receive(b.s, kind, id); assert.equal(b.book.unwrap(m.pk, q.i, take), true); assert.equal(b.s.pantry.torte, had + 1); assert.equal(b.book.unwrap(m.pk, q.i, take), false, 'zweimal ausgepackt'); assert.equal(b.s.pantry.torte, had + 1);
  for (let i = 0; i < 4; i++) a.book.give(pk, 'food', 'gras'); assert.equal(a.book.left(pk), 0); assert.throws(() => a.book.give(pk, 'food', 'gras'), code('genug')); w.clock.t += DAY; assert.equal(a.book.left(pk), LIMIT.gifts); a.book.give(pk, 'wear', 'yuzu'); await until(() => b.book.gifts.length === 5);
});

// Seit Version 4 kommt Kleidung als Geschenk nur aus dem heutigen Laden, nicht mehr aus dem eigenen Schrank.
test('Kleidung verschenken geht nur aus dem Laden, Doppeltes wird zu Münzen', () => {
  const s = S.newGame(T0); S.adopt(s, { name: 'Mochi', fur: 'honig' }, T0); s.wear.krone = true; s.capys[0].outfit = { hat: 'krone' }; assert.equal(S.giveAway(s, 'wear', 'krone'), false); assert.deepEqual(s.capys[0].outfit, { hat: 'krone' }); delete s.wear.krone; s.capys[0].outfit = {}; assert.equal(S.giveAway(s, 'wear', 'krone'), false);
  const m = s.coins; assert.deepEqual(S.receive(s, 'wear', 'krone'), { coins: 0 }); assert.equal(s.wear.krone, true); const r = S.receive(s, 'wear', 'krone'); assert.ok(r.coins > 0); assert.equal(s.coins, m + r.coins);
  s.pantry.gras = 99; assert.ok(S.receive(s, 'food', 'gras').coins > 0); assert.equal(s.pantry.gras, 99); for (const bad of [['food', 'gibtsnicht'], ['food', 'constructor'], ['fell', 'panda'], ['wear', undefined]]) assert.equal(S.receive(s, ...bad), null); assert.equal(S.giveAway(s, 'food', 'constructor'), false);
});

test('Fremde können nicht schreiben, und „Nein“ bleibt „Nein“', async t => {
  const w = world(); t.after(w.end); const a = w.phone('Mochi'), x = w.phone('Böse'); await a.book.claim('anna'); await x.book.claim('fremd'); x.book.add((await x.book.find('anna'))[0]);
  assert.throws(() => x.book.say(a.book.b.pk, 'Hallo'), code('fremd')); const m = x.with(a); m.out.push({ i: T0 + 1, x: 'Unerwünscht' }, { i: T0 + 2, g: 'melone' }); x.book.touch(m.pk); await until(() => a.book.asks.length); await wait(40);
  assert.equal(a.with(x), undefined); assert.equal(a.book.gifts.length, 0); assert.ok(!a.disk.includes('Unerwünscht')); a.book.decline(x.book.b.pk); w.clock.t += 20 * DAY; x.book.touch(m.pk); await wait(60); a.book.stop(); a.boot(); await wait(80); assert.equal(a.book.asks.length, 0); assert.equal(a.book.mates.length, 0);
  a.book.add((await a.book.find('fremd'))[0]); await until(() => a.with(x).st === 'ok', 'selbst hinzufügen geht trotzdem');
});

test('Wer sich mit einem fremden Namen meldet, fällt auf', async t => {
  const w = world(); t.after(w.end); const a = w.phone('Mochi'), l = w.phone('Lotte'), x = w.phone('Böse'); await a.book.claim('anna'); await l.book.claim('lena'); await x.book.claim('boese');
  // Behauptet nur im Brief, lena zu sein.
  x.book.b.name = 'lena'; x.book.add((await x.book.find('anna'))[0]); await wait(120); assert.equal(a.book.asks.length, 0, 'falscher Name kam durch');
  // Legt auch noch ein zweites Profil unter lenas Namen ab.
  const k = await crypt.nameKey('lena'), p = await x.book.profileNote({ name: 'lena', ...k, since: 1 }, Math.floor(T0 / 1000)); for (const r of Object.values(w.relays)) r.put(p.ev); w.clock.t += 60e3; x.book.touch(a.book.b.pk);
  await until(() => a.book.asks.length === 1); assert.equal(a.book.asks[0].twin, true, 'ohne Warnung'); assert.equal((await a.book.find('lena')).length, 2, 'beide zur Auswahl');
});

test('Gefälschte und alte Zettel werden nicht beachtet', async t => {
  const { w, a, b } = await pair(t); a.book.say(b.book.b.pk, 'echt'); await until(() => b.with(a).chat.length === 1); const box = b.book.b.box, now = Math.floor(w.clock.t / 1000), stranger = crypt.newKeys();
  const real = w.events().find(e => e.pubkey === a.book.b.pk && e.tags[0][1] === box), old = { ...real };
  const bad = [{ ...real, id: real.id.replace(/^./, '0'), created_at: now + 50 }, { ...real, content: real.content.slice(2), created_at: now + 51 }, { ...real, sig: '0'.repeat(128), created_at: now + 52 }, await crypt.sign(stranger, { kind: KIND, at: now + 53, tags: [['d', box]], content: real.content }),
    await crypt.sign(stranger, { kind: KIND, at: now + 54, tags: [['d', box]], content: 'Quatsch' }), { id: 5 }, null, { ...real, tags: 'nein' }, { ...real, kind: 1 }];
  for (const e of bad) if (e) b.book.arrive(e); b.book.known.clear(); b.book.arrive(old); await wait(60); assert.deepEqual(texts(b, a), ['< echt']); assert.equal(b.book.asks.length, 0);
});

test('Kaputte oder bösartige Profile können nichts anrichten', () => {
  for (const bad of [null, 5, 'x', {}, { c: 'nein' }, { c: [] }, { c: [null, 7] }]) assert.equal(guestState(bad, T0), null);
  const s = guestState({ n: 'x', l: 1e99, p: 'constructor', a: 'constructor', c: [{ i: '__proto__', n: '<img src=x>\u202eböse und viel zu lang', f: 'constructor', h: 99, b: -5, o: { hat: 'constructor', face: 'krone', undefined: 'toString', __proto__: 'x' } }, { f: 'panda', o: { hat: 'krone' }, h: 5 }, ...Array(20).fill({ n: 'viele' })] }, T0);
  assert.equal(s.capys.length, 6); assert.equal(s.place, 'wiese'); assert.equal(s.level, 999); assert.equal(s.capys[0].fur, 'klassisch'); assert.deepEqual(s.capys[0].outfit, {}); assert.ok([...s.capys[0].name].length <= 12 && !/[<>\u202e]/.test(s.capys[0].name)); assert.deepEqual(s.capys[1].outfit, { hat: 'krone' }); assert.equal(S.hearts(s.capys[1]), 5); assert.ok(S.active(s));
  assert.equal(cleanText('a\u0000b\u202ec  d'), 'a b c d'); assert.equal([...cleanText('🐹'.repeat(500))].length, LIMIT.text); assert.equal(cleanText('  \n '), '');
});

test('Freund entfernen: Der andere merkt es, Geschenke kommen zurück und nichts doppelt sich', async t => {
  const { w, a, b } = await pair(t), pa = a.book.b.pk, pb = b.book.b.pk; a.book.give(pb, 'food', 'melone'); a.book.give(pb, 'food', 'torte'); await until(() => b.book.gifts.length === 2); await until(() => a.with(b).out.length === 0); b.book.unwrap(pa, b.book.gifts[0].q.i, () => true);
  b.offline(); await wait(10); a.book.give(pb, 'wear', 'yuzu'); assert.deepEqual(b.book.remove(pa).map(q => q.g || q.w), ['torte']); b.online(); await until(() => a.with(b).st === 'bye'); assert.deepEqual(a.news.find(n => n[0] === 'bye')[2].map(q => q.w), ['yuzu'], 'nicht Angekommenes kommt zurück'); assert.throws(() => a.book.say(pb, 'Hallo?'), code('fremd')); assert.equal(b.book.mates.length, 0); assert.equal(b.book.asks.length, 0);
  w.clock.t += 3 * DAY; b.book.stop(); b.boot(); await wait(60); b.book.add((await b.book.find('anna'))[0]); await until(() => a.with(b).st === 'ok' && b.with(a).st === 'ok', 'wieder Freunde'); await wait(60); assert.equal(b.book.gifts.length, 0, 'altes Geschenk kam noch einmal'); a.book.say(pb, 'Da bist du ja!'); await until(() => texts(b, a).includes('< Da bist du ja!'));
});

test('Was beim anderen schon ankam, kommt beim Abschied nicht zurück', async t => {
  const { a, b } = await pair(t), pa = a.book.b.pk, pb = b.book.b.pk; b.book.rest = 60e3; a.book.give(pb, 'food', 'melone'); await until(() => b.book.gifts.length === 1); assert.equal(a.with(b).out.length, 1, 'schon bestätigt');
  assert.deepEqual(b.book.remove(pa).map(q => q.g), ['melone'], 'bleibt beim Empfänger'); await until(() => a.with(b).st === 'bye'); assert.deepEqual(a.news.find(n => n[0] === 'bye')[2], [], 'doppelt');
});

test('Name ändern: Freunde finden mich weiter, der alte Name wird frei', async t => {
  const { w, a, b } = await pair(t); w.clock.t += 60e3; await a.book.claim('anna_neu'); await until(() => b.with(a).name === 'anna_neu'); a.s.level = 9; w.clock.t += 60e3; a.book.peek(true); await until(() => b.with(a).prof.l === 9, 'neues Profil kommt nicht an');
  await until(async () => (await b.book.find('anna').catch(e => e.code)) === 'fehlt', 'alter Name noch da'); a.book.say(b.book.b.pk, 'Ich bin es'); await until(() => b.with(a).chat.length === 1); const c = w.phone('Neu'); await c.book.claim('anna');
});

test('Abschalten löscht das Profil und sagt den Freunden Bescheid', async t => {
  const { w, a, b } = await pair(t); a.offline(); await assert.rejects(a.book.leave.call(Object.assign(a.book, { reach: async () => false })), code('netz')); assert.equal(a.book.name, 'anna'); delete a.book.reach; a.online(); w.clock.t += 60e3; const pk = a.book.b.pk; await a.book.leave();
  await until(() => b.with({ book: { b: { pk } } }).st === 'bye'); await assert.rejects(b.book.find('anna'), code('fehlt')); assert.equal(a.book.name, ''); assert.equal(a.book.mates.length, 0); assert.ok(!JSON.parse(a.disk).sk, 'Schlüssel noch da');
});

test('Vergisst ein Server alles, liegt am nächsten Tag wieder alles dort', async t => {
  const { w, a, b } = await pair(t); await until(() => Object.values(w.relays).every(r => r.events.size === 4)); for (const p of [a, b]) { p.book.stop(); p.boot(); } await until(() => [a, b].every(p => HOSTS.every(h => p.book.b.looked[h]))); await wait(30); w.relays.b.events.clear(); a.book.stop(); a.boot(); await wait(60); assert.equal(w.relays.b.events.size, 0, 'heute schon nachgesehen');
  w.clock.t += DAY; for (const p of [a, b]) { p.book.stop(); p.boot(); } await until(() => w.relays.b.events.size === 4);
});

test('Es geht auch, wenn Server ablehnen, schweigen oder ausfallen', async t => {
  const w = world(); t.after(w.end); w.relays.a.refuse = () => 'blocked: mag ich nicht'; w.relays.b.mute = true; const a = w.phone('Mochi'), b = w.phone('Keks'); a.net.lines.forEach(l => l); await a.book.claim('anna'); await b.book.claim('ben');
  a.book.add((await a.book.find('ben'))[0]); await until(() => b.book.asks.length); b.book.accept(a.book.b.pk); await until(() => a.with(b).st === 'ok'); w.relays.c.down = true; a.Socket.cut(); b.Socket.cut(); a.book.say(b.book.b.pk, 'Trotzdem da'); await until(() => b.with(a).chat.length === 1, 'nicht angekommen');
});

test('Eine verstellte Uhr hält keine Nachrichten auf', async t => {
  const { w, a, b } = await pair(t), pb = b.book.b.pk; for (const r of Object.values(w.relays)) r.refuse = e => e.created_at > w.clock.t / 1000 + 900 ? 'invalid: created_at too far in the future' : '';
  a.clock.skew = 2 * DAY; a.book.say(pb, 'aus der Zukunft'); await until(() => a.news.some(n => n[0] === 'clock'), 'kein Hinweis auf die Uhr'); assert.equal(b.with(a).chat.length, 0); a.clock.skew = 0; w.clock.t += 5000; a.book.say(pb, 'wieder normal'); await until(() => b.with(a).chat.length === 2); assert.deepEqual(texts(b, a), ['< aus der Zukunft', '< wieder normal']);
  a.clock.skew = -5 * DAY; a.book.say(pb, 'aus der Vergangenheit'); await until(() => b.with(a).chat.length === 3);
});

test('Besuche werden höchstens einmal am Tag gemeldet, und volle Postfächer bremsen', async t => {
  const { w, a, b } = await pair(t), pb = b.book.b.pk; assert.equal(a.book.visited(pb, 'Keks'), true); assert.equal(a.book.visited(pb, 'Keks'), false); await until(() => texts(b, a).includes('< (Keks)')); assert.equal(b.book.count, 0, 'Besuche zählen nicht als Post'); await until(() => !a.with(b).out.length);
  b.offline(); for (let i = 0; i < LIMIT.pending; i++) a.book.say(pb, `Nr ${i}`); assert.throws(() => a.book.say(pb, 'zu viel'), code('stau')); w.clock.t += DAY; assert.equal(a.book.visited(pb, 'Keks'), false); b.online(); await until(() => b.with(a).chat.length === LIMIT.pending + 1); await until(() => !a.with(b).out.length); for (let i = 0; i < 70; i++) { b.with(a).chat.push({ i: i + 1, t: T0, x: 'alt' }); } a.book.say(pb, 'neu'); await until(() => b.with(a).chat.length === LIMIT.chat);
});

test('Neues Aussehen kommt bei Freunden an, Kleinkram löst nichts aus', async t => {
  const { w, a, b } = await pair(t), sent = () => a.book.b.post.ich.ev.id, before = sent(); a.s.coins += 50; a.s.capys[0].food = 3; a.book.peek(true); await wait(30); assert.equal(sent(), before); w.clock.t += 60e3; a.s.capys[0].outfit.hat = 'yuzu'; a.book.peek(true); await until(() => b.with(a).prof.c[0].o.hat === 'yuzu'); assert.equal(b.news.at(-1)[0], 'profile');
});

test('Es sind genug unabhängige Server eingetragen', () => { assert.ok(SERVERS.length >= 5); assert.equal(new Set(SERVERS).size, SERVERS.length); for (const h of SERVERS) assert.match(h, /^[a-z0-9.-]+$/); });

test('Rangliste: Rekorde gehen mit ins Profil, alte Versionen fehlen einfach', async () => {
  const S = await import('../js/state.js'), B = await import('../js/friends/book.js');
  const T = Date.UTC(2027, 4, 3, 9), s = S.newGame(T); S.adopt(s, { name: 'Keks', fur: 'klassisch' }, T);
  s.best.regen = 120; s.best.perlen = 7; s.best.quatsch = 5;
  const p = JSON.parse(JSON.stringify(B.profileOf(s, 'keks')));
  assert.deepEqual(p.r, { regen: 120, perlen: 7 });
  const g = B.guestState(p, T); assert.equal(g.best.regen, 120); assert.equal(g.best.perlen, 7);
  assert.deepEqual(B.profileOf(g, 'keks').r, { regen: 120, perlen: 7 }, 'überlebt die Prüfung beim Empfang');
  delete p.r; assert.equal(B.profileOf(B.guestState(p, T), 'keks').r, undefined, 'alte Version: keine Rekorde, kein Fehler');
  const book = Object.create(B.Book.prototype); book.b = { name: 'ich', mates: [
    { name: 'Anna', st: 'ok', prof: { r: { regen: 300 } } }, { name: 'Ben', st: 'ok', prof: { r: { regen: 50 } } },
    { name: 'Cleo', st: 'ask', prof: { r: { regen: 999 } } }, { name: 'Dan', st: 'ok', prof: {} }] };
  Object.defineProperty(book, 'name', { value: 'ich' });
  assert.deepEqual(book.top('regen', 120).map(x => x.name), ['Anna', 'ich', 'Ben'], 'nur Freunde, die Besten zuerst');
  assert.deepEqual(book.top('turm', 0), [], 'ohne Rekorde keine Liste');
});

test('Spielerliste: nur wer mitmacht, steht drin, mit Name und Stufe; abschalten nimmt einen heraus', async t => {
  const w = world(); t.after(w.end); const a = w.phone('Mochi'), b = w.phone('Keks'), c = w.phone('Pip'); a.s.level = 7;
  await a.book.claim('anna'); await b.book.claim('ben'); await c.book.claim('cara');
  assert.equal(a.book.listed, false, 'ohne Zustimmung nicht in der Liste');
  await a.book.listMe(true); await b.book.listMe(true);
  for (let i = 0; i < 50 && w.events().filter(e => e.tags.some(q => q[0] === 'd' && q[1] === LIST)).length < 2 * HOSTS.length; i++) await new Promise(r => setTimeout(r, 20));
  const seen = await c.book.players(); assert.deepEqual(seen.map(x => x.name).sort(), ['anna', 'ben']); assert.equal(seen.find(x => x.name === 'anna').level, 7);
  assert.ok(!(await a.book.players()).some(x => x.name === 'anna'), 'man sieht sich nicht selbst');
  const entry = w.events().find(e => e.tags.some(q => q[0] === 'd' && q[1] === LIST)); assert.deepEqual(Object.keys(JSON.parse(entry.content)).sort(), ['l', 'n', 'v'], 'nur Name und Stufe');
  await b.book.listMe(false); assert.equal(b.book.listed, false); assert.deepEqual((await c.book.players()).map(x => x.name), ['anna']);
  await a.book.claim('anna2'); for (let i = 0; i < 50 && !(await c.book.players()).some(x => x.name === 'anna2'); i++) await new Promise(r => setTimeout(r, 20));
  assert.deepEqual((await c.book.players()).map(x => x.name), ['anna2'], 'neuer Name steht in der Liste');
});

test('Klopfzeichen für Mitteilungen erreichen Freunde, und eine alte Version stört sich nicht daran', async t => {
  const { a, b } = await pair(t), poke = 'a'.repeat(96), knock = 'b'.repeat(96); a.book.setTokens({ poke, knock });
  await until(() => b.with(a).push === poke, 'Klopfzeichen kommt nicht an'); assert.ok(!a.with(b).push, 'b hat keins, und das ist in Ordnung');
  b.book.say(a.book.b.pk, 'hallo'); await until(() => texts(a, b).some(x => x.includes('hallo')), 'Nachricht fehlt'); await until(async () => (await b.book.find('anna'))[0]?.prof?.kn === knock, 'öffentliches Zeichen fehlt');
  a.book.setTokens(null); await until(() => !b.with(a).push, 'abgeschaltet bleibt es stehen');
  // Nach einem Neustart kennt das Gerät sein Klopfzeichen schon, die Freunde aber noch nicht.
  a.book.tokens = { poke, knock }; a.book.setTokens({ poke, knock }); await until(() => b.with(a).push === poke, 'nach dem Neustart kommt es nicht an');
});
