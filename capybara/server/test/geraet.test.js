import { test } from 'node:test';
import assert from 'node:assert/strict';
import { APP, DAY, HOUR, MIN, T0, phone, server } from './helfer.js';

const need = (at, more = {}) => ({ at, kind: 'hunger', tag: 'food:c1', title: 'Mochi', body: '🍎 Mochi hat Hunger!', go: 'kueche:c1', ...more });
async function ready(more = {}) { const w = server(), p = await phone(), send = extra => w.call('/device', { id: p.id, secret: p.secret, ...extra }), r = await send({ sub: p.sub, plan: [], ...more }); assert.equal(r.status, 200, r.error); return { w, p, send, r }; }
const notes = (w, p) => Promise.all(w.mail.map(async m => JSON.parse(await p.open(m.body))));

test('Der Schlüssel des Servers entsteht einmal und bleibt gleich', async () => {
  const w = server(), [a, b] = await Promise.all([w.call('/key'), w.call('/key')]); assert.equal(a.key, b.key); assert.equal(a.key.length, 87); assert.equal(JSON.stringify(a).includes('jwk'), false);
  for (const o of w.boxes.values()) o.pair = null; assert.equal((await w.call('/key')).key, a.key);
});

test('Der Wecker schickt fällige Meldungen einmal, zur richtigen Zeit und lesbar', async () => {
  const { w, p, r } = await ready({ plan: [need(T0 + 3 * HOUR, { tag: 'food:c2' }), need(T0 + HOUR), need(T0 + HOUR + 30e3, { kind: 'bad', tag: 'clean:c1' })] });
  assert.equal(w.box(r.poke).ctx.storage.at, T0 + HOUR); await w.until(r.poke, T0 + HOUR - 1); assert.equal(w.mail.length, 0); await w.until(r.poke, T0 + 2 * HOUR); assert.equal(w.mail.length, 2);
  assert.deepEqual((await notes(w, p)).find(n => n.kind === 'hunger'), { kind: 'hunger', tag: 'food:c1', title: 'Mochi', body: '🍎 Mochi hat Hunger!', go: 'kueche:c1' });
  const m = w.mail[0]; assert.equal(m.url, p.sub.endpoint); assert.equal(m.headers['content-encoding'], 'aes128gcm'); assert.equal(m.headers.ttl, '3600'); assert.equal(m.redirect, 'manual'); assert.ok(m.headers.authorization.endsWith((await w.call('/key')).key));
  await w.until(r.poke, T0 + 5 * HOUR); assert.equal(w.mail.length, 3); await w.until(r.poke, T0 + 6 * HOUR); assert.equal(w.mail.length, 3);
});

test('Ein neuer Plan ersetzt den alten ganz, Fehlendes bleibt', async () => {
  const { w, p, send, r } = await ready({ plan: [need(T0 + HOUR)], off: { bad: true } }); const again = await send({ plan: [need(T0 + 2 * HOUR, { title: 'Neu' }), need(T0 + 2 * HOUR, { kind: 'bad' })] }); assert.deepEqual([again.poke, again.knock], [r.poke, r.knock]);
  await w.until(r.poke, T0 + 3 * HOUR); assert.deepEqual((await notes(w, p)).map(n => n.title), ['Neu']); await send({ plan: [need(w.t + HOUR)] }); await send({ plan: [] }); await w.until(r.poke, w.t + DAY); assert.equal(w.mail.length, 1);
});

test('Ein neuer Plan während des Verschickens geht nicht verloren', async () => {
  const { w, p, send, r } = await ready({ plan: [need(T0 + HOUR)] }); w.during = async () => { w.during = null; await send({ plan: [need(T0 + 2 * HOUR, { title: 'Neu' })] }); }; w.status = 500;
  await w.until(r.poke, T0 + 3 * HOUR); assert.deepEqual((await notes(w, p)).map(n => n.title), ['Mochi', 'Neu']);
});

test('Zu alte Meldungen fallen weg', async () => {
  const { w, r } = await ready({ plan: [need(T0 - 3 * HOUR), need(T0 + HOUR)] }); assert.equal(w.box(r.poke).ctx.storage.at, T0 + HOUR); w.t = T0 + 4 * HOUR; w.box(r.poke).ctx.storage.at = null; await w.box(r.poke).alarm(); assert.equal(w.mail.length, 0);
});

test('Falsches Geheimnis und falsche Angaben werden abgelehnt', async () => {
  const { w, p, r, send } = await ready({ plan: [need(T0 + HOUR)] }); const bad = { id: p.id, secret: 'f'.repeat(64) };
  assert.equal((await w.call('/device', { ...bad, plan: [] })).status, 403); assert.equal((await w.call('/device/delete', bad)).status, 403); assert.equal((await w.box(r.poke).load()).plan.length, 1); assert.ok(!JSON.stringify(await w.box(r.poke).load()).includes(p.secret));
  for (const extra of [{ plan: 'x' }, { plan: Array(61).fill(need(T0 + HOUR)) }, { plan: [need(T0 + 15 * DAY)] }, { plan: [need('1')] }, { plan: [null] }, { plan: [need(T0, { title: 'x'.repeat(41) })] }, { plan: [need(T0, { body: 'x'.repeat(161) })] }, { plan: [need(T0, { body: 'a\nb' })] }, { plan: [need(T0, { kind: '__proto__' })] }, { quiet: { on: true, from: 22, to: 24, tz: 'Europe/Berlin' } }, { quiet: { on: true, from: 22, to: 8, tz: 'Mond/Krater' } }, { off: [] }, { sub: { endpoint: 'https://evil.de/', keys: p.sub.keys } }, { sub: { endpoint: p.sub.endpoint, keys: { p256dh: p.sub.keys.p256dh.slice(0, -4) + 'AAAA', auth: p.sub.keys.auth } } }]) assert.equal((await send(extra)).status, 400, JSON.stringify(extra).slice(0, 90));
  for (const m of [{}, { id: 'x', secret: p.secret }, { id: p.id }, { id: '9'.repeat(32), secret: p.secret, plan: [] }]) assert.equal((await w.call('/device', m)).status, 400);
  assert.equal((await w.call('/device', {}, { body: '{' })).status, 400); assert.equal((await w.call('/device', {}, { body: '[]' })).status, 400); assert.equal((await w.call('/device', {}, { body: `"${'x'.repeat(100e3)}"` })).status, 413);
});

test('Ein voller Plan mit langen Texten passt', async () => { const { r } = await ready({ plan: Array.from({ length: 60 }, (_, i) => need(T0 + i * HOUR, { title: '🍎'.repeat(40), body: '🍎'.repeat(160) })) }); assert.equal(r.ok, true); });

test('Stupsen: feste Texte, nur der Name kommt vom Absender', async () => {
  const { w, p, r } = await ready(); const poke = m => w.call('/poke', { to: r.poke, name: 'Kim', ...m });
  assert.deepEqual(await poke({ kind: 'einladung', game: 'ttt', body: 'Böses' }).then(x => [x.status, x.ok, x.sent]), [200, true, true]); await poke({ kind: 'einladung', game: 'aergern' }); await poke({ kind: 'zusage' }); await poke({ kind: 'post' });
  assert.deepEqual(await notes(w, p), [
    { title: 'Spielanfrage', body: 'Kim möchte mit dir Capy Tic-Tac-Toe spielen!', kind: 'einladung', tag: 'einladung:kim', go: 'spiele', game: 'ttt' }, { title: 'Spielanfrage', body: 'Kim möchte mit dir Capy ärgere dich nicht spielen!', kind: 'einladung', tag: 'einladung:kim', go: 'spiele', game: 'aergern' },
    { title: 'Es geht los!', body: 'Kim ist dabei! Euer Spiel geht los.', kind: 'zusage', tag: 'zusage:kim', go: 'spiele' }, { title: 'Neue Post', body: 'Neue Post von Kim', kind: 'post', tag: 'post:kim', go: 'freunde' }]);
  assert.deepEqual([w.mail[0].headers.ttl, w.mail[0].headers.urgency], ['60', 'high']); assert.deepEqual([w.mail[3].headers.ttl, w.mail[3].headers.urgency], ['86400', 'normal']);
  for (const m of [{ kind: 'einladung' }, { kind: 'einladung', game: 'toString' }, { kind: 'freund' }, { kind: 'x' }, { kind: 'post', name: 'Du bist doof' }, { kind: 'post', name: 'x'.repeat(17) }, { kind: 'post', name: ['Kim'] }, { kind: 'post', name: '' }]) assert.equal((await poke(m)).status, 400, JSON.stringify(m));
});

test('Jedes Spiel mit Freunden hat seinen Namen in der Einladung', async () => {
  const { spiele } = await server().call('/health'); assert.deepEqual(spiele, ['ttt', 'aergern', 'schach', 'memory', 'vier', 'schiffe', 'dame', 'wiese']);
  for (const [i, game] of spiele.entries()) { const { w, p, r } = await ready(); assert.equal((await w.call('/poke', { to: r.poke, name: 'Kim', kind: 'einladung', game })).sent, true); assert.equal((await notes(w, p))[0].body, `Kim möchte mit dir ${['Capy Tic-Tac-Toe', 'Capy ärgere dich nicht', 'Capy-Schach', 'Capy-Memory', 'Capy-Viererreihe', 'Capy-Schiffe versenken', 'Capy-Dame', 'Capy-Wiesenklau'][i]} spielen!`); }
});

test('Spiele, die warten können: „Du bist dran“, und die Einladung bleibt länger gültig', async () => {
  const { w, p, r, send } = await ready(), poke = m => w.call('/poke', { to: r.poke, name: 'Kim', ...m }), send4 = async (...list) => { for (const [kind, game] of list) assert.equal((await poke({ kind, game })).sent, true); };
  await send4(['zug', 'schach'], ['zug', 'dame'], ['einladung', 'schach'], ['zusage', 'schach'], ['einladung', 'ttt']); const all = await notes(w, p);
  assert.deepEqual(all.slice(0, 2), [{ title: 'Du bist dran!', body: 'Kim hat gezogen. Du bist dran bei Capy-Schach!', kind: 'zug', tag: 'zug:kim:schach', go: 'spiele', game: 'schach' }, { title: 'Du bist dran!', body: 'Kim hat gezogen. Du bist dran bei Capy-Dame!', kind: 'zug', tag: 'zug:kim:dame', go: 'spiele', game: 'dame' }]);
  assert.deepEqual(all.slice(2).map(n => [n.kind, n.game]), [['einladung', 'schach'], ['zusage', 'schach'], ['einladung', 'ttt']]); assert.deepEqual(w.mail.map(m => [m.headers.ttl, m.headers.urgency]), [['86400', 'high'], ['86400', 'high'], ['21600', 'high'], ['21600', 'high'], ['60', 'high']]);
  for (const m of [{ kind: 'zug' }, { kind: 'zug', game: 'x' }, { kind: 'zug', game: ['schach'] }, { kind: 'zug', game: 'schach', name: 'x' }]) assert.equal((await poke(m)).status, 400, JSON.stringify(m)); assert.equal((await w.call('/knock', { to: r.knock, name: 'Kim', kind: 'zug', game: 'schach' })).sent, true); assert.equal((await notes(w, p)).at(-1).kind, 'freund');
  w.t += MIN + 1; await send({ off: { zug: true } }); assert.equal((await poke({ kind: 'zug', game: 'schach' })).sent, false); await send({ off: {}, quiet: { on: true, from: 12, to: 15, tz: 'Europe/Berlin' } }); assert.equal((await poke({ kind: 'zug', game: 'schach' })).sent, false); w.t += 3 * HOUR; assert.equal((await poke({ kind: 'zug', game: 'schach' })).sent, true);
});

test('Stupsen: Kärtchen sind nicht zu erraten und nicht vertauschbar', async () => {
  const { w, p, r } = await ready(); assert.match(r.poke, /^[0-9a-f]{96}$/); for (const t of [r.poke, r.knock]) assert.ok(!t.includes(p.id) && !t.includes(p.secret.slice(0, 32)));
  for (const to of [r.knock, r.poke.slice(0, 95) + (r.poke.endsWith('0') ? '1' : '0'), 'a'.repeat(96), 'x', null, { length: 96 }]) assert.equal((await w.call('/poke', { to, kind: 'post', name: 'Kim' })).status, 404); assert.equal((await w.call('/knock', { to: r.poke, name: 'Kim' })).status, 404); assert.equal(w.mail.length, 0);
});

test('Stupsen: nicht zu oft', async () => {
  const { w, r } = await ready(), poke = () => w.call('/poke', { to: r.poke, kind: 'post', name: 'Kim' }).then(x => x.status), all = []; for (let i = 0; i < 8; i++) all.push(await poke()); assert.deepEqual(all, [200, 200, 200, 200, 200, 200, 429, 429]); w.t += MIN + 1; assert.equal(await poke(), 200);
});

test('Freundschaftsanfragen: eine in zehn Minuten, zehn am Tag', async () => {
  const { w, p, r } = await ready(), knock = () => w.call('/knock', { to: r.knock, name: 'Kim' }).then(x => x.status); assert.equal(await knock(), 200); assert.equal(await knock(), 429); assert.deepEqual(await notes(w, p), [{ title: 'Freundschaftsanfrage', body: 'Kim möchte dein Freund sein!', kind: 'freund', tag: 'freund:kim', go: 'freunde' }]);
  for (let i = 0; i < 12; i++) { w.t += 11 * MIN; await knock(); } assert.equal(w.mail.length, 10); w.t += DAY; assert.equal(await knock(), 200);
});

test('Ruhezeit und abgeschaltete Arten gelten auch für Stupser', async () => {
  // T0 ist 13 Uhr in Berlin und 21 Uhr in Tokio.
  const { w, r, send } = await ready({ quiet: { on: true, from: 20, to: 8, tz: 'Asia/Tokyo' } }), poke = () => w.call('/poke', { to: r.poke, kind: 'post', name: 'Kim' }).then(x => x.sent); assert.equal(await poke(), false); await send({ quiet: { on: true, from: 20, to: 8, tz: 'Europe/Berlin' } }); assert.equal(await poke(), true);
  await send({ off: { post: true } }); assert.equal(await poke(), false); await send({ off: {} }); assert.equal(await poke(), true); w.t = T0 + 10 * HOUR; assert.equal(await poke(), false); await send({ quiet: { on: false, from: 20, to: 8, tz: 'Europe/Berlin' } }); assert.equal(await poke(), true);
});

test('Kennt der Dienst das Gerät nicht mehr, wird die Anmeldung vergessen', async () => {
  const { w, p, r, send } = await ready({ plan: [need(T0 + HOUR), need(T0 + 2 * HOUR)] }); w.status = 410; await w.until(r.poke, T0 + DAY); assert.equal(w.mail.length, 1); assert.equal((await send({ plan: [] })).sub, false); assert.equal((await w.call('/poke', { to: r.poke, kind: 'post', name: 'Kim' })).sent, false); w.status = 201; const back = await send({ sub: p.sub }); assert.equal(back.sub, true); assert.equal(back.poke, r.poke);
});

test('Löschen und Aufräumen nach 60 Tagen', async () => {
  const a = await ready({ plan: [need(T0 + HOUR)] }); assert.equal((await a.w.call('/device/delete', { id: a.p.id, secret: a.p.secret })).ok, true); assert.equal(a.w.box(a.r.poke).ctx.storage.map.size, 0); assert.equal(a.w.box(a.r.poke).ctx.storage.at, null); assert.notEqual((await a.send({ sub: a.p.sub })).poke, a.r.poke);
  const b = await ready(); await b.w.until(b.r.poke, T0 + 59 * DAY); assert.equal(b.w.box(b.r.poke).ctx.storage.map.size, 1); await b.w.until(b.r.poke, T0 + 61 * DAY); assert.equal(b.w.box(b.r.poke).ctx.storage.map.size, 0);
});

test('Nur erlaubte Seiten, Startseite, Lebenszeichen, Bremse', async () => {
  const w = server(); assert.deepEqual(await w.call('/health').then(r => [r.ok, r.v, r.headers.get('access-control-allow-origin'), r.richter, r.regeln]), [true, 2, APP, true, 2]); const pre = await w.call('/device', undefined, { method: 'OPTIONS', origin: 'http://localhost:8080' }); assert.deepEqual([pre.status, pre.headers.get('access-control-allow-origin'), pre.headers.get('access-control-allow-headers')], [204, 'http://localhost:8080', 'content-type']);
  for (const origin of ['https://evil.de', 'https://siggiingame.github.io.evil.de', 'http://localhost:80.evil.de', 'http://localhost', 'null']) { const r = await w.call('/key', undefined, { origin }); assert.equal(r.status, 403, origin); assert.equal(r.headers.get('access-control-allow-origin'), null); }
  const page = await w.call('/', undefined, { origin: null }); assert.match(page.text, /Der Server läuft!/); assert.match(page.text, /<code>server\.test<\/code>/); assert.equal((await w.call('/toString')).status, 404); assert.equal((await w.call('/device')).status, 404);
  const all = []; for (let i = 0; i < 130; i++) all.push((await w.call('/health', undefined, { from: '1.2.3.4' })).status); assert.ok(all.slice(0, 120).every(s => s === 200)); assert.equal(all.at(-1), 429);
});
