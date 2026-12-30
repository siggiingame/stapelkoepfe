import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.Path2D ??= class { addPath() {} ellipse() {} moveTo() {} lineTo() {} arcTo() {} closePath() {} };
const S = await import('../js/state.js');
const { PAY, roundPay, DAILY_COINS, BOSS_COINS, MP_PAY } = await import('../js/rewards.js');
const T0 = new Date(2026, 11, 30, 12, 0).getTime();
// Was eine Runde mit 100 Punkten (Rätsel: Stufe 10) vor der Verdopplung brachte, von Hand notiert.
const BEFORE = { regen: 50, huepfer: 20, turm: 200, memo: 200, plumps: 17, kroko: 20, kiste: 7, werkstatt: 10, modenschau: 200, socke: 10, eierklau: 60, therme: 17, posen: 200, wald: 200, perlen: 13, pfeile: 13, aufraeumen: 13, paare: 13 };
const PUZZLE = ['perlen', 'pfeile', 'aufraeumen', 'paare'];

test('Alle 18 Minispiele zahlen genau das Doppelte aus', () => {
  assert.deepEqual(Object.keys(BEFORE).sort(), Object.keys(PAY).sort());
  for (const [game, was] of Object.entries(BEFORE)) {
    const s = S.newGame(T0); S.adopt(s, { name: 'Mochi', fur: 'klassisch' }, T0, () => 0.4); s.t = T0; const had = s.coins, score = PUZZLE.includes(game) ? 10 : 100;
    const r = S.finishGame(s, s.capys[0], game, score); assert.equal(r.coins, was * 2, game); assert.equal(s.coins - had, was * 2, `${game}: angezeigt ist ausgezahlt`); assert.equal(roundPay(game, 0), 0, `${game}: ohne Punkte nichts`);
  }
  assert.deepEqual([DAILY_COINS, BOSS_COINS], [80, 300]);
});

test('Spiele mit Freunden zahlen die festen Beträge, nicht noch einmal verdoppelt', () => {
  assert.deepEqual(MP_PAY, { aergern: { 2: [300, 100], 3: [300, 150, 100], 4: [300, 150, 100, 50] }, ttt: { 2: [50, 10], draw: 25 } });
});
