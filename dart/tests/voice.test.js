import test from 'node:test';
import assert from 'node:assert/strict';
import { CLIPS } from '../js/clips.js';
import { number, spoken } from '../js/voice.js';

test('Jede Summe von 0 bis 180 hat eine eigene Aufnahme', () => {
  for (let n = 0; n <= 180; n++) { assert.deepEqual(number(n), [n]); assert.ok(CLIPS[n][1] > 0.25 && CLIPS[n][1] < 1.8, `${n}: ${CLIPS[n][1]}`); }
  const list = Object.values(CLIPS).sort((a, b) => a[0] - b[0]); for (let i = 1; i < list.length; i++) assert.ok(list[i][0] >= list[i - 1][0] + list[i - 1][1] + 0.14, 'Aufnahmen überlappen nicht');
});
test('Pfeile in Worten', () => {
  assert.deepEqual(spoken({ n: 20, m: 3 }), ['triple', 20]); assert.deepEqual(spoken({ n: 0, m: 0 }), ['daneben']); assert.deepEqual(spoken({ n: 25, m: 2 }), ['bull']); assert.deepEqual(spoken({ n: 25, m: 1 }), [25]);
  for (const w of ['doppel', 'triple', 'daneben', 'bull', 'zusammen', 'ueberworfen', 'brauchst', 'satz', 'leg', 'remis', 'geschafft', 'sieg', 'shanghai', 'killer', 'leben', 'raus', 'null', 'beginnt']) assert.ok(CLIPS[w], w);
});
