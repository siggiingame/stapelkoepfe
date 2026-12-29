import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.Path2D ??= class { addPath() {} ellipse() {} moveTo() {} lineTo() {} arcTo() {} closePath() {} };
const S = await import('../js/state.js');
const E = await import('../js/econ.js');
const { WEAR, OLD_PRICE } = await import('../js/wear.js');
const { SETS, TIERS, fullSet, setOf } = await import('../js/sets.js');

const T0 = Date.UTC(2026, 11, 29, 9, 0), H = 3600e3, DAY = 24 * H;
const start = (now = T0) => { const s = S.newGame(now); S.adopt(s, { name: 'Mochi', fur: 'klassisch' }, now); return s; };

test('ein echter Spielstand aus Version 1 läuft ohne Verlust weiter', () => {
  const raw = JSON.parse(readFileSync(new URL('./fixtures/spielstand-v1.json', import.meta.url)));
  const s = S.restore(raw, raw.t + H);
  assert.equal(s.v, S.VERSION); assert.equal(s.coins, raw.coins); assert.equal(s.level, raw.level);
  assert.deepEqual(s.capys.map(c => [c.id, c.name, c.fur, c.outfit]), raw.capys.map(c => [c.id, c.name, c.fur, c.outfit]));
  for (const id of Object.keys(raw.wear)) assert.equal(s.wear[id], true, `${id} fehlt`);
  for (const id of Object.keys(raw.furs)) assert.equal(s.furs[id], true, `Fell ${id} fehlt`);
  assert.deepEqual(s.places, raw.places); assert.equal(s.stats.play, raw.plays);
  assert.ok(s.q.list.length === 3 && s.w.n === 0, 'Aufgaben gibt es auch für alte Stände');
  // Was schon gekauft war, bleibt, auch wenn es jetzt mehr kostet.
  assert.ok(WEAR.krone.price > OLD_PRICE.krone && s.wear.krone);
  // Ein zweites Laden ändert nichts mehr.
  assert.deepEqual(S.restore(JSON.parse(JSON.stringify(s)), raw.t + H), s);
});

test('Preisstufen: ein Set kostet so viel wie seine Stufe vorgibt', () => {
  for (const [id, set] of Object.entries(SETS)) {
    const sum = set.parts.reduce((a, p) => a + WEAR[p].price, 0), want = set.price ?? TIERS[set.tier].price;
    assert.ok(Math.abs(sum - want) <= 5 * set.parts.length, `${id}: ${sum} statt ${want}`);
    for (const p of set.parts) { assert.equal(setOf(p), id); assert.equal(WEAR[p].tier, set.tier); }
  }
  assert.ok(TIERS.normal.price <= 500 && TIERS.legendaer.price >= 20000);
  for (const w of Object.values(WEAR)) assert.ok(w.price >= OLD_PRICE[w.id] * 2 || w.set, `${w.id} ist nicht teurer geworden`);
});

test('ein komplettes Set wird erkannt und zählt einmal', () => {
  const s = start(), c = s.capys[0]; s.coins = 99999;
  for (const p of SETS.winter.parts) { S.buy(s, 'wear', p); S.dress(s, c, p); }
  assert.equal(fullSet(c.outfit).id, 'winter');
  assert.equal(S.checkSet(s, c).first, true); assert.equal(S.checkSet(s, c).first, false); assert.equal(s.stats.sets, 1);
  S.dress(s, c, 'muetze'); assert.equal(fullSet(c.outfit), null, 'ohne Mütze kein Set mehr');
});

test('gesperrte Sets lassen sich erst ab der nötigen Stufe kaufen', () => {
  SETS.probe = { name: 'Probe', tier: 'episch', parts: ['krone'] }; WEAR.krone.set = 'probe';
  try {
    const s = start(); s.coins = 99999;
    const lock = E.unlocked(s, 'probe'); assert.equal(lock.ok, false); assert.match(lock.why, /Stufe 15/); assert.match(lock.why, /Tagesaufgaben/);
    assert.equal(S.buy(s, 'wear', 'krone').why, 'gesperrt');
    s.level = 15; s.stats.quests = 15; assert.equal(E.unlocked(s, 'probe').ok, true); assert.equal(S.buy(s, 'wear', 'krone').ok, true);
  } finally { delete SETS.probe; delete WEAR.krone.set; }
});

test('der Tagesladen ist für alle am selben Tag gleich und wechselt täglich', () => {
  const a = start(), b = start();
  assert.deepEqual(E.stall(a, T0), E.stall(b, T0 + 2 * H));
  assert.notDeepEqual(E.stall(a, T0).map(o => o.id), E.stall(a, T0 + DAY).map(o => o.id));
  const [deal, ...rest] = E.stall(a, T0); assert.equal(deal.deal, true); assert.ok(deal.price < WEAR[deal.id].price);
  for (const o of rest) assert.equal(o.price, WEAR[o.id].price);
  a.coins = 9999; const before = a.coins; assert.equal(S.buyDeal(a, deal.id, T0).ok, true); assert.equal(a.coins, before - deal.price);
  assert.equal(S.buyDeal(a, 'gibtsnicht', T0).ok, false);
});

test('Tagesaufgaben: drei am Tag, Belohnung nur einmal, ohne Strafe für Pausen', () => {
  const s = start(), q = E.questsFor(s, T0); assert.equal(q.list.length, 3);
  const x = q.list[0], spec = E.QUESTS[x.id];
  assert.equal(E.claim(s, x.id, T0), null, 'noch nicht geschafft');
  E.track(s, spec.key, spec.n, T0); const c0 = s.coins, r = E.claim(s, x.id, T0);
  assert.equal(r.coins, spec.coins); assert.equal(s.coins, c0 + spec.coins); assert.equal(E.claim(s, x.id, T0), null);
  assert.equal(s.stats.quests, 1); assert.equal(s.w.n, 1);
  // Zehn Tage Pause: neue Aufgaben, nichts geht verloren.
  const coins = s.coins, q2 = E.questsFor(s, T0 + 10 * DAY); assert.notEqual(q2.day, q.day); assert.equal(s.coins, coins); assert.equal(s.stats.quests, 1);
});

test('Wochenaufgabe nach zwölf Tagesaufgaben', () => {
  const s = start(); E.questsFor(s, T0); s.w.n = E.WEEK_GOAL - 1; assert.equal(E.claimWeek(s, T0), null);
  s.w.n++; const c0 = s.coins; assert.equal(E.claimWeek(s, T0).coins, E.WEEK_COINS); assert.equal(s.coins, c0 + E.WEEK_COINS); assert.equal(E.claimWeek(s, T0), null); assert.equal(s.stats.weeks, 1);
  assert.equal(E.weekKey(Date.UTC(2026, 11, 28, 12)), E.weekKey(Date.UTC(2027, 0, 3, 12)), 'Montag bis Sonntag ist eine Woche');
});

test('Minispiele lohnen sich nicht als Münzfarm', () => {
  const s = start(), c = s.capys[0]; let total = 0;
  for (let i = 0; i < 40; i++) { c.energy = 100; total += S.finishGame(s, c, 'memo', 100).coins; }
  assert.ok(total < 1600, `${total} Münzen an einem Tag`);
  const k = S.finishGame(s, c, 'memo', 100).coins; assert.ok(k <= 10, `Runde 41 bringt noch ${k}`);
  const s2 = start(); s2.t = T0 + DAY; const c2 = s2.capys[0]; assert.equal(S.finishGame(s2, c2, 'memo', 100).coins, 200, 'am nächsten Tag wieder voll');
});

test('Feste nach Datum, auch über den Jahreswechsel', () => {
  assert.equal(E.eventNow(new Date(2026, 11, 29).getTime()).id, 'geburtstag');
  assert.equal(E.eventNow(new Date(2027, 0, 3).getTime()).id, 'winter');
  assert.equal(E.eventNow(new Date(2027, 1, 10).getTime()).id, 'liebe');
  assert.equal(E.eventNow(new Date(2027, 4, 10).getTime()), null);
  for (const e of Object.values(E.EVENTS)) for (const id of e.items) assert.ok(WEAR[id], `${id} gibt es nicht`);
});

test('Geschenke: nichts Episches oder Legendäres, nichts doppelt', () => {
  const s = start(); s.wear.krone = true; WEAR.krone.tier = 'episch';
  try { assert.equal(S.giftable('krone'), false); assert.equal(S.giveAway(s, 'wear', 'krone'), false); assert.equal(S.receive(s, 'wear', 'krone'), null); }
  finally { WEAR.krone.tier = 'normal'; }
  s.wear.cap = true; const c0 = s.coins, r = S.receive(s, 'wear', 'cap');
  assert.ok(r.coins > 0 && r.coins <= WEAR.cap.price / 4 + 1, 'Doppeltes wird zu wenigen Münzen'); assert.equal(s.coins, c0 + r.coins);
});
