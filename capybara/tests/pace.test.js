import { test } from 'node:test';
import assert from 'node:assert/strict';
const { Pace } = await import('../js/pace.js');

/** Spielt ein Gerät nach: cost(schärfe) = Sekunden je Bild. */
function run(cost, screen = 3, frames = 3000) {
  const p = new Pace(); let sharp = Math.min(screen, p.quality), changes = 0;
  for (let i = 0; i < frames; i++) p.frame(cost(sharp), sharp, () => { sharp = Math.min(screen, p.quality); changes++; });
  return { sharp, changes };
}
test('schnelles Gerät bleibt scharf', () => assert.deepEqual(run(() => 1 / 60), { sharp: 3, changes: 0 }));
test('langsames Gerät wird schrittweise entlastet', () => assert.equal(run(q => 0.006 * q * q).sharp, 2));
test('sehr langsames Gerät landet auf der kleinsten Stufe', () => assert.equal(run(q => 0.02 * q * q).sharp, 1.25));
test('Stromsparmodus mit festen 30 Bildern bleibt scharf', () => assert.equal(run(() => 1 / 30).sharp, 3));
test('Bildschirm mit doppelter Dichte überspringt die wirkungslose Stufe', () => assert.equal(run(q => 0.012 * q * q, 2).sharp, 1.25));
test('kurze Aussetzer zählen nicht', () => { let i = 0; assert.equal(run(() => (i++ % 100 ? 1 / 60 : 0.24)).sharp, 3); });
