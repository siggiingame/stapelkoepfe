import { test } from 'node:test';
import assert from 'node:assert/strict';
const { makeRichter } = await import('../js/mp/richter.js');
const match = { g: 'a'.repeat(32), k: 'b'.repeat(64), t: 'vier', round: 0, opt: null, table: { first: 1 }, roster: [{ pk: '1' }, { pk: '2' }], notes: [{}, {}] }, sign = async e => ({ ...e, sig: 'x' });
const server = (health, answer, log = []) => [async (url, o) => { log.push([url, o.body && JSON.parse(o.body)]); const r = url.endsWith('/health') ? health : answer; if (r instanceof Error) throw r; return { ok: r.status ? false : true, status: r.status, json: async () => r }; }, log];
test('Der Schiedsrichter wird nur gefragt, wenn der Server es kann', async () => {
  const old = server({ ok: true, v: 1 }), r = makeRichter('https://x', old[0]); assert.equal(await r.judge(match, { sign, now: 1e6 }), null); await r.judge(match, { sign, now: 1e6 + 1000 }); assert.equal(old[1].length, 1, 'nicht ständig nachfragen'); await r.judge(match, { sign, now: 1e6 + 400e3 }); assert.equal(old[1].length, 2);
  assert.equal(await makeRichter('').ready(), false); assert.equal(await makeRichter('https://x', server({ richter: true, regeln: 99 }, {})[0]).ready(), false);
});
test('Urteil kommt an, alles andere heißt: keine Antwort', async () => {
  const good = server({ richter: true, regeln: 2 }, { ok: true, place: 0, draw: false, coins: 120, why: '' }), r = makeRichter('https://x', good[0]); assert.equal((await r.judge(match, { sign, now: 5000 })).coins, 120); const [, body] = good[1][1]; assert.deepEqual(body.pks, ['1', '2']); assert.equal(body.ruf.tags[0][1], `${match.g}.0`); assert.equal(body.ruf.at, 5);
  const say = a => makeRichter('https://x', server({ richter: true, regeln: 2 }, a)[0]).judge(match, { sign }); assert.equal(await say({ ok: false, why: 'laeuft' }), null); assert.equal(await say({ status: 500 }), null); assert.equal(await say(new Error('weg')), null); assert.equal((await say({ ok: false, why: 'geschummelt', bad: 1 })).ok, false);
});
