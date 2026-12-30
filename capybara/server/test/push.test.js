import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encrypt, goodEndpoint, newVapid, vapidHeader } from '../src/push.js';
import { T0, b64, decrypt, phone, unb64 } from './helfer.js';

test('Verschlüsseln: der Prüffall aus RFC 8291, Anhang A', async () => {
  const mine = unb64('BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8'), pub = 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4';
  const load = async (raw, d) => ({ publicKey: await crypto.subtle.importKey('raw', raw, { name: 'ECDH', namedCurve: 'P-256' }, true, []), privateKey: await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: b64(raw.slice(1, 33)), y: b64(raw.slice(33)), d }, { name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']) });
  const out = await encrypt({ p256dh: pub, auth: 'BTBZMqHH6r4Tts7J_aSIgg' }, 'When I grow up, I want to be a watermelon', { salt: unb64('DGv6ra1nlYgDCS1FRnbzlw'), pair: await load(mine, 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw') });
  assert.equal(b64(out), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
  assert.equal(await decrypt({ pair: await load(unb64(pub), 'q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94'), pub: unb64(pub), auth: unb64('BTBZMqHH6r4Tts7J_aSIgg') }, out), 'When I grow up, I want to be a watermelon');
});

test('Verschlüsseln: hin und zurück, jedes Mal anders', async () => {
  const p = await phone(), text = JSON.stringify({ title: 'Mochi', body: '🍎 Mochi hat Hunger! äöüß'.repeat(8) }), a = await encrypt(p.sub.keys, text), b = await encrypt(p.sub.keys, text);
  assert.equal(await p.open(a), text); assert.equal(await p.open(b), text); assert.notEqual(b64(a), b64(b)); a[a.length - 1] ^= 1; await assert.rejects(p.open(a));
});

test('Ausweis des Servers: gültige Unterschrift, richtige Angaben', async () => {
  const v = await newVapid(), h = await vapidHeader(v, 'https://web.push.apple.com/abc', 'https://siggiingame.github.io/', T0), [, t, k] = h.match(/^vapid t=([^,]+), k=(.+)$/), [a, b, s] = t.split('.'), read = x => JSON.parse(Buffer.from(unb64(x)).toString());
  assert.equal(k, v.key); assert.equal(unb64(k).length, 65); assert.deepEqual(read(a), { typ: 'JWT', alg: 'ES256' }); assert.deepEqual(read(b), { aud: 'https://web.push.apple.com', exp: T0 / 1000 + 43200, sub: 'https://siggiingame.github.io/' });
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, await crypto.subtle.importKey('raw', unb64(k), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']), unb64(s), new TextEncoder().encode(`${a}.${b}`)));
});

test('Nur bekannte Mitteilungsdienste sind erlaubt', () => {
  for (const ok of ['https://fcm.googleapis.com/fcm/send/x', 'https://web.push.apple.com/Qx', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://eu.push.services.mozilla.com/x', 'https://wns2-par02p.notify.windows.com/w/?token=x']) assert.ok(goodEndpoint(ok), ok);
  for (const no of ['http://fcm.googleapis.com/x', 'https://fcm.googleapis.com:8443/x', 'https://fcm.googleapis.com.evil.de/x', 'https://evilpush.apple.com/x', 'https://push.apple.com/x', 'https://evil.de/fcm.googleapis.com', 'https://fcm.googleapis.com@evil.de/', 'https://user@fcm.googleapis.com/', 'https://evil.de#.push.apple.com', 'https://evil.de\\.push.apple.com/', 'https://127.0.0.1/', 'https://localhost/', 'https://notify.windows.com.de/', `https://web.push.apple.com/${'x'.repeat(1500)}`, '', null, 5]) assert.ok(!goodEndpoint(no), String(no));
});
