import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { VOICES } from '../js/clips.js';
import { parts, spoken } from '../js/voice.js';

for (const [id, v] of Object.entries(VOICES)) test(`Stimme ${v.name} ist vollständig`, async () => {
  await access(new URL(`../audio/${v.file.split('?')[0]}`, import.meta.url));
  for (let n = 0; n <= 180; n++) { assert.deepEqual(parts(n, id), [String(n)]); assert.ok(v.clips[n][1] > 0.2 && v.clips[n][1] < 2.4, `${n}: ${v.clips[n][1]}`); }
  for (const w of ['daneben', 'bull', 'zusammen', 'ueberworfen', 'brauchst', 'satz', 'leg', 'remis', 'geschafft', 'sieg', 'shanghai', 'killer', 'leben', 'raus', 'null', 'beginnt']) assert.ok(v.clips[w], w);
  for (let n = 1; n <= 20; n++) for (const k of 'dt') for (const p of parts(k + n, id)) assert.ok(v.clips[p], k + n);
  const list = Object.values(v.clips).sort((a, b) => a[0] - b[0]); for (let i = 1; i < list.length; i++) assert.ok(list[i][0] >= list[i - 1][0] + list[i - 1][1] + 0.14, 'Aufnahmen überlappen nicht');
});
test('Pfeile in Worten', () => {
  assert.deepEqual(spoken({ n: 20, m: 3 }), ['t20']); assert.deepEqual(spoken({ n: 16, m: 2 }), ['d16']); assert.deepEqual(spoken({ n: 5, m: 1 }), [5]); assert.deepEqual(spoken({ n: 0, m: 0 }), ['daneben']); assert.deepEqual(spoken({ n: 25, m: 2 }), ['bull']); assert.deepEqual(spoken({ n: 25, m: 1 }), [25]);
});
