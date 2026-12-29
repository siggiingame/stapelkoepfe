import { test } from 'node:test';
import assert from 'node:assert/strict';

const any = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : any(), apply: () => any(), set: () => true });
globalThis.Path2D ??= class { constructor() { return any(); } };
const S = await import('../js/state.js');
const { packSave, unpackSave } = await import('../js/transfer.js');
const T0 = Date.UTC(2027, 0, 5, 12);

const game = () => { const s = S.newGame(T0); s.capys.push(S.newCapy({ name: 'Mochi', fur: 'klassisch' }, T0), S.newCapy({ name: 'Grüße ÄÖÜ', fur: 'honig' }, T0)); s.active = s.capys[0].id; s.coins = 1234; s.wear.muetze = true; s.eggs = { gold: 2 }; s.player = 'Flauschbohne 27'; return s; };

test('Übertragen: alles kommt an, auch Umlaute, und der Code ist reiner Text', () => {
  const s = game(), code = packSave(s); assert.match(code, /^CAPYBANDE1:[A-Za-z0-9+/=]+$/);
  const { s: back, f } = unpackSave(code, T0); assert.equal(f, null);
  assert.equal(back.coins, 1234); assert.deepEqual(back.capys.map(c => c.name), ['Mochi', 'Grüße ÄÖÜ']); assert.equal(back.wear.muetze, true); assert.deepEqual(back.eggs, { gold: 2 }); assert.equal(back.player, 'Flauschbohne 27');
});

test('Übertragen: Freunde kommen nur mit, wenn gewünscht', () => {
  const book = { v: 1, name: 'anna', pk: 'a'.repeat(64) }, { f } = unpackSave(packSave(game(), book), T0); assert.deepEqual(f, book);
});

test('Übertragen: Code mit Zeilenumbrüchen oder Text drumherum geht, Unsinn gibt eine Erklärung', () => {
  const code = packSave(game()), wrapped = `Mein Spielstand:\n${code.slice(0, 40)}\n${code.slice(40)}\n`;
  assert.equal(unpackSave(wrapped, T0).s.coins, 1234);
  assert.equal(unpackSave(JSON.stringify(game()), T0).s.coins, 1234, 'roher Spielstand geht auch');
  for (const bad of ['', '   ', 'hallo', 'CAPYBANDE1:@@@', 'CAPYBANDE1:' + btoa('{"s":{}}'), JSON.stringify({ capys: [] })]) assert.throws(() => unpackSave(bad, T0), /./, bad);
});

test('Übertragen: Leerzeichen in Namen bleiben, Text hinter dem Code stört nicht', () => {
  const s = game(); s.capys[0].name = 'Kleine Mochi';
  assert.equal(unpackSave(JSON.stringify(s), T0).s.capys[0].name, 'Kleine Mochi', 'roher Spielstand behält Leerzeichen');
  assert.equal(unpackSave(JSON.stringify(s), T0).s.player, 'Flauschbohne 27');
  assert.equal(unpackSave(`${packSave(s)}\nViel Spaß damit!`, T0).s.capys[0].name, 'Kleine Mochi');
  assert.equal(unpackSave(`${packSave(s)} danke`, T0).s.coins, 1234);
});
