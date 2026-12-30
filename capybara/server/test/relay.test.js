import { test } from 'node:test';
import assert from 'node:assert/strict';
import { schnorr, utils } from '../src/lib/secp256k1.js';
import { MAX, Relay, filter } from '../src/relay.js';
import { T0, DAY, context } from './helfer.js';

const S = T0 / 1000, K = 34785, hex = b => Buffer.from(b).toString('hex'), keys = () => { const sk = utils.randomSecretKey(); return { sk, pk: hex(schnorr.getPublicKey(sk)) }; };
async function note(k, { kind = K, at = S, d = 'x', tags = [['d', d], ['expiration', String(S + 100 * 86400)]], content = 'geheim' } = {}) {
  const e = { pubkey: k.pk, created_at: at, kind, tags, content }, id = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([0, k.pk, at, kind, tags, content])))); return { ...e, id: hex(id), sig: hex(await schnorr.signAsync(id, k.sk)) };
}
function relay() {
  const ctx = context(), r = new Relay(ctx, {}); r.now = () => r.t; r.t = T0;
  r.line = (ip = '1.1.1.1') => { let att = null; const ws = { got: [], send: t => ws.got.push(JSON.parse(t)), close() {}, serializeAttachment: a => { att = JSON.stringify(a); }, deserializeAttachment: () => JSON.parse(att), say: async (...m) => { ws.got = []; await r.webSocketMessage(ws, JSON.stringify(m)); return m[0] === 'EVENT' ? ws.got.filter(x => x[0] === 'OK') : ws.got; } }; ctx.socks.set(ws, ip); return ws; };
  return r;
}
const why = r => r[0][3], ids = r => r.filter(m => m[0] === 'EVENT').map(m => m[2].id);

test('Zettel annehmen, finden und sofort weiterreichen', async () => {
  const r = relay(), a = r.line(), b = r.line(), k = keys(), e = await note(k); assert.deepEqual(await b.say('REQ', 'post', { kinds: [K], '#d': ['x'], limit: 5 }), [['EOSE', 'post']]); b.got = [];
  assert.deepEqual(await a.say('EVENT', { ...e, mehr: 'Beiwerk' }), [['OK', e.id, true, '']]); assert.deepEqual(b.got, [['EVENT', 'post', e]]); assert.deepEqual(await a.say('EVENT', e), [['OK', e.id, true, 'duplicate: already have this event']]);
  assert.deepEqual(await a.say('REQ', 'q', { ids: [e.id] }, { authors: [k.pk] }), [['EVENT', 'q', e], ['EOSE', 'q']]); assert.deepEqual(await b.say('CLOSE', 'post'), []); await a.say('EVENT', await note(k, { at: S + 1 })); assert.deepEqual(b.got, []);
});

test('Es bleibt nur der neueste, bei Gleichstand der mit der kleineren Nummer', async () => {
  const r = relay(), a = r.line(), k = keys(), one = await note(k, { content: '1' }), two = await note(k, { content: '2' }), [small, big] = one.id < two.id ? [one, two] : [two, one], older = await note(k, { at: S - 1 }), other = await note(k, { d: 'y' });
  await a.say('EVENT', big); assert.equal((await a.say('EVENT', small))[0][2], true); assert.match(why(await a.say('EVENT', big)), /^replaced:/); assert.match(why(await a.say('EVENT', older)), /^replaced:/); await a.say('EVENT', other); assert.deepEqual(ids(await a.say('REQ', 'q', { authors: [k.pk] })).sort(), [small.id, other.id].sort());
});

test('Filter: Zeit, Anzahl, neueste zuerst, nichts doppelt', async () => {
  const r = relay(), a = r.line(), all = []; for (let i = 0; i < 5; i++) { all.push(await note(keys(), { at: S - i })); await a.say('EVENT', all[i]); } const get = async (...f) => ids(await a.say('REQ', 'q', ...f)).map(id => all.findIndex(e => e.id === id));
  assert.deepEqual(await get({ '#d': ['x'], limit: 2 }), [0, 1]); assert.deepEqual(await get({ '#d': ['x'], since: S - 3, until: S - 1 }), [1, 2, 3]); assert.deepEqual(await get({ '#d': ['x'], limit: 1 }, { authors: [all[0].pubkey, all[3].pubkey] }), [0, 3]); assert.deepEqual(await get({ kinds: [1], '#d': ['x'] }), []); assert.deepEqual(await get({ '#d': ['z'] }), []); assert.deepEqual(await get({ '#d': ['x'], limit: 0 }), []);
});

test('Was nicht stimmt, wird abgelehnt', async () => {
  const r = relay(), a = r.line(), k = keys(), e = await note(k), no = async (x, re) => { const m = await a.say('EVENT', x); assert.equal(m[0][2], false); assert.match(why(m), re); };
  await no({ ...e, content: 'anders' }, /signature/); await no({ ...e, sig: 'a'.repeat(128) }, /signature/); await no({ ...e, pubkey: keys().pk }, /signature/); await no(await note(k, { kind: 1 }), /^blocked/); await no(await note(k, { at: S + 700 }), /created_at/); await no(await note(k, { tags: [['d', 'x'], ['expiration', String(S - 1)]] }), /expired/); await no(await note(k, { content: 'x'.repeat(64001) }), /too long/); await no(null, /invalid/); await no({ ...e, tags: [[1]] }, /invalid/); await no(await note(k, { d: 'd'.repeat(101) }), /too long/);
  assert.equal(ids(await a.say('REQ', 'q', { authors: [k.pk] })).length, 0); assert.equal((await a.say('EVENT', await note(k, { at: S + 500 })))[0][2], true);
});

test('Löschen darf nur der Absender, und Altes kommt nicht zurück', async () => {
  const r = relay(), a = r.line(), k = keys(), e = await note(k), f = await note(k, { d: 'y' }), del = (who, at, tags) => note(who, { kind: 5, at, tags, content: '' }), have = async () => ids(await a.say('REQ', 'q', { authors: [k.pk] })).length; await a.say('EVENT', e); await a.say('EVENT', f);
  assert.equal((await a.say('EVENT', await del(keys(), S + 1, [['a', `${K}:${k.pk}:x`], ['e', e.id]])))[0][2], true); assert.equal(await have(), 2); await a.say('EVENT', await del(k, S - 1, [['a', `${K}:${k.pk}:x`]])); assert.equal(await have(), 2);
  await a.say('EVENT', await del(k, S + 1, [['a', `${K}:${k.pk}:x`]])); assert.equal(await have(), 1); await a.say('EVENT', await del(k, S + 1, [['e', f.id]])); assert.equal(await have(), 0); assert.match(why(await a.say('EVENT', e)), /^replaced:/); assert.equal(await have(), 0); assert.equal((await a.say('EVENT', await note(k, { at: S + 2 })))[0][2], true); assert.equal(await have(), 1);
});

test('Abgelaufenes verschwindet: sofort aus den Antworten, dann aus dem Speicher', async () => {
  const r = relay(), a = r.line(), k = keys(); await a.say('EVENT', await note(k, { tags: [['d', 'x'], ['expiration', String(S + 60)]] })); await a.say('EVENT', await note(k, { d: 'y' })); assert.equal(r.ctx.storage.at, T0 + DAY); r.t += 61e3; assert.equal(ids(await a.say('REQ', 'q', { authors: [k.pk] })).length, 1);
  assert.equal(r.rows('SELECT * FROM zettel').length, 2); r.t = T0 + DAY; r.ctx.storage.at = null; await r.alarm(); assert.equal(r.rows('SELECT * FROM zettel').length, 1); assert.equal(r.ctx.storage.at, T0 + 2 * DAY); r.t = T0 + 300 * DAY; r.ctx.storage.at = null; await r.alarm(); assert.equal(r.ctx.storage.at, null);
});

test('Nach dem Aufwachen weiß eine Leitung noch, was sie hören will', async () => {
  const r = relay(), a = r.line(), b = r.line(), k = keys(); await b.say('REQ', 'post', { authors: [k.pk] }); r.subs.clear(); b.got = []; await a.say('EVENT', await note(k)); assert.equal(b.got.length, 1);
});

test('Grenzen: Aufträge, Filter, Tempo und Unsinn', async () => {
  const r = relay(), a = r.line(), f = { '#d': ['x'] }; for (const bad of [{}, { kinds: [K] }, { ids: ['x'] }, { '#p': ['x'] }, { '#d': 'x' }, { '#d': ['x'], limit: -1 }, { authors: Array(201).fill('a'.repeat(64)) }, null]) assert.equal((await a.say('REQ', 'q', bad))[0][0], 'CLOSED', JSON.stringify(bad)?.slice(0, 50)); assert.equal(typeof filter({ kinds: [K], since: 1, ids: [] }), 'object');
  for (let i = 0; i < MAX.subs; i++) assert.equal((await a.say('REQ', `s${i}`, f))[0][0], 'EOSE'); assert.match((await a.say('REQ', 'zu viel', f))[0][2], /too many/); assert.equal((await a.say('REQ', 's1', f))[0][0], 'EOSE'); for (const m of [['X'], ['REQ', 5], ['REQ', ''], [], {}]) { a.got = []; await r.webSocketMessage(a, JSON.stringify(m)); assert.equal(a.got[0][0], 'NOTICE'); } a.got = []; await r.webSocketMessage(a, '{'); await r.webSocketMessage(a, new ArrayBuffer(3)); assert.equal(a.got.length, 2);
  let last; for (let i = 0; i < 250; i++) last = await a.say('REQ', 's1', f); assert.match(last[0][2], /^rate-limited/); assert.equal((await r.line('2.2.2.2').say('REQ', 's1', f))[0][0], 'EOSE');
});
