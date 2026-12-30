import { test } from 'node:test';
import assert from 'node:assert/strict';

// Die Zeichnungen brauchen im Browser Path2D. Für die Regeln genügt ein Platzhalter.
globalThis.Path2D ??= class { addPath() {} ellipse() {} moveTo() {} lineTo() {} arcTo() {} closePath() {} };
const BX = await import('../js/boxes.js');
const E = await import('../js/econ.js');
const S = await import('../js/state.js');
const { FOOD } = await import('../js/food.js');
const { WEAR, SLOTS } = await import('../js/wear.js');
const { FUR } = await import('../js/capy.js');
const { PLACES } = await import('../js/rooms.js');

const T0 = new Date(2026, 11, 29, 10, 0).getTime(), H = 3600e3, rnd = () => 0.1;
const start = () => { const s = S.newGame(T0); S.adopt(s, { name: 'Mochi', fur: 'klassisch' }, T0, rnd); return s; };

test('das erste Capybara ist geschenkt', () => {
  const s = start();
  assert.equal(s.capys.length, 1); assert.equal(s.coins, 100); assert.equal(S.active(s).name, 'Mochi');
});

test('Werte sinken mit der Zeit, auch wenn die App zu ist, aber nie unter null', () => {
  const s = start(), c = S.active(s), before = c.food;
  S.tick(s, T0 + 2 * H); assert.equal(c.food, before - 14);
  S.tick(s, T0 + 900 * H); for (const k of S.STATS) assert.equal(c[k], 0);
  assert.equal(S.need(c) !== null, true);
});

test('eine zurückgestellte Uhr schadet nicht', () => {
  const s = start(), c = S.active(s), before = { ...c };
  S.tick(s, T0 - 50 * H); assert.equal(c.food, before.food); assert.equal(s.t, T0 - 50 * H);
  S.tick(s, T0 - 49 * H); assert.equal(c.food, before.food - 7);
});

test('Schlafen füllt die Energie in einer halben Stunde', () => {
  const s = start(), c = S.active(s); c.energy = 0;
  S.sleep(s, c, true); S.tick(s, T0 + 0.5 * H); assert.equal(c.energy, 100);
  assert.equal(S.sleep(s, c, false).rested, true);
  S.sleep(s, c, true); assert.equal(S.sleep(s, c, false).rested, false, 'keine doppelte Belohnung');
});

test('Füttern verbraucht Vorrat, macht satt, und satte Capybaras lehnen ab', () => {
  const s = start(), c = S.active(s); c.fav = 'torte';
  const n = s.pantry.melone; const r = S.feed(s, c, 'melone');
  assert.equal(r.ok, true); assert.equal(s.pantry.melone, n - 1); assert.equal(c.food, 79);
  c.food = 97; assert.equal(S.feed(s, c, 'melone').why, 'satt'); assert.equal(s.pantry.melone, n - 1);
  assert.equal(S.feed(s, c, 'torte').why, 'leer');
  c.energy = 20; s.pantry.saft = 1; assert.equal(S.feed(s, c, 'saft').ok, true, 'Trinken geht auch satt'); assert.equal(s.pantry.saft, undefined);
});

test('das Lieblingsessen wird einmal entdeckt', () => {
  const s = start(), c = S.active(s); c.fav = 'gras';
  assert.equal(S.feed(s, c, 'gras').discovered, true); const r = S.feed(s, c, 'gras'); assert.equal(r.fav, true); assert.equal(r.discovered, false);
});

// Kleidung kauft man seit Version 4 nur im Tagesladen (buyDeal), sonst gilt dasselbe wie vorher.
test('Kaufen kostet Münzen und geht nur mit genug davon', () => {
  const s = start(), [o, p] = E.stall(s, T0).filter(x => x.tier === 'normal'); s.coins = o.price;
  assert.deepEqual(S.buyDeal(s, o.id, T0).ok, true); assert.equal(s.coins, 0);
  assert.equal(S.buyDeal(s, o.id, T0).why, 'schon da');
  const r = S.buyDeal(s, p.id, T0); assert.equal(r.why, 'münzen'); assert.equal(r.missing, p.price); assert.equal(s.coins, 0);
  assert.equal(S.buy(s, 'wear', 'gibtsnicht').ok, false); s.coins = 9999; assert.equal(S.buy(s, 'wear', p.id).why, 'laden');
});

test('Anziehen und wieder ausziehen, je Platz ein Teil', () => {
  const s = start(), c = S.active(s); s.wear.stroh = true;
  assert.equal(S.dress(s, c, 'krone'), false, 'nicht gekauft');
  S.dress(s, c, 'yuzu'); assert.equal(c.outfit.hat, 'yuzu'); S.dress(s, c, 'stroh'); assert.equal(c.outfit.hat, 'stroh'); S.dress(s, c, 'stroh'); assert.equal(c.outfit.hat, undefined);
});

test('sechs Capybaras zu Hause, jedes weitere kommt auf die große Weide', () => {
  const s = start(); s.coins = 9000; let last = -1;
  for (let i = 1; i < 6; i++) { const p = S.adoptPrice(s); assert.ok(p > last); last = p; assert.equal(S.adopt(s, { name: 'N' + i, fur: 'honig' }, T0 + i, Math.random).ok, true); }
  assert.equal(s.capys.length, 6); assert.equal(new Set(s.capys.map(c => c.id)).size, 6);
  const r = S.adopt(s, { name: 'X', fur: 'honig' }, T0); assert.equal(r.ok, true); assert.equal(r.home, false);
  assert.equal(s.capys.length, 6); assert.equal(s.herd.length, 1); assert.equal(s.herd[0].name, 'X');
});

// Seit Version 4 kommen besondere Felle nur aus der Fell-Box.
test('besondere Fellfarben müssen erst gezogen sein', () => {
  const s = start(); s.coins = 99999; assert.equal(S.adopt(s, { name: 'G', fur: 'galaxie' }, T0).why, 'fell');
  assert.equal(S.buy(s, 'fur', 'galaxie').ok, false, 'Felle gibt es nicht mehr zu kaufen');
  BX.BOXES.fur.give(s, 'galaxie'); assert.equal(S.adopt(s, { name: 'G', fur: 'galaxie' }, T0).ok, true);
});

test('Stufen: genug Erfahrung bringt Münzen, auch mehrere Stufen auf einmal', () => {
  const s = start(); const c0 = s.coins; const ups = S.addXp(s, 30 + 50 + 1);
  assert.deepEqual(ups.map(u => u.level), [2, 3]); assert.equal(s.xp, 1); assert.equal(s.coins, c0 + 30 + 35);
});

test('Waschen wird genau einmal belohnt', () => {
  const s = start(), c = S.active(s); c.clean = 40;
  assert.equal(S.rinse(s, c, 30).done, false); assert.equal(S.rinse(s, c, 30).done, true); assert.equal(c.clean, 100); assert.equal(S.rinse(s, c, 5).done, false);
});

test('Spiele bringen Münzen, Rekorde und machen müde', () => {
  const s = start(), c = S.active(s), e = c.energy, m = s.coins;
  const r = S.finishGame(s, c, 'turm', 10); assert.equal(r.record, true); assert.equal(r.coins, 40, 'doppelt'); assert.ok(s.coins >= m + 40); assert.equal(c.energy, e - 6);
  assert.equal(S.finishGame(s, c, 'turm', 9).record, false); assert.equal(S.finishGame(s, c, 'regen', NaN).coins, 0);
});

test('jeden Tag ein Geschenk, an mehreren Tagen hintereinander ein größeres', () => {
  const s = start(); const a = S.openGift(s, T0, rnd); assert.equal(a.streak, 1); assert.equal(S.openGift(s, T0 + H, rnd), null);
  const b = S.openGift(s, T0 + 24 * H, rnd); assert.equal(b.streak, 2); assert.ok(b.coins > a.coins); assert.equal(S.openGift(s, T0 + 96 * H, rnd).streak, 1);
});

test('Babys werden durch Pflege groß', () => {
  const s = start(), c = S.active(s); assert.equal(S.growth(c).name, 'Baby'); assert.equal(S.hearts(c), 1);
  c.love = 39; assert.equal(S.pet(s, c).grew, true); assert.equal(S.growth(c).name, 'Kind'); c.love = 500; assert.equal(S.hearts(c), 5);
});

test('Kuscheln zählt nicht endlos, macht aber immer Freude', () => {
  const s = start(), c = S.active(s); c.fun = 10; for (let i = 0; i < 100; i++) S.pet(s, c);
  assert.equal(c.love, 24); assert.ok(c.fun > 70); assert.ok(s.level <= 2);
  S.tick(s, T0 + H); S.pet(s, c); assert.equal(c.love, 25);
});

test('Speichern und Laden ergibt denselben Stand', () => {
  const s = start(), c = S.active(s); S.dress(s, c, 'yuzu'); s.coins = 77; s.seen.tipp = true;
  const back = S.restore(JSON.parse(JSON.stringify(s)), T0 + 1); assert.deepEqual({ ...back }, { ...s, capys: back.capys }); assert.equal(back.capys[0].outfit.hat, 'yuzu'); assert.equal(back.capys[0].id, c.id);
});

test('kaputte Stände werden geflickt oder verworfen', () => {
  for (const bad of [null, 5, 'x', {}, { capys: [] }, { capys: [null] }, { capys: 'nö' }]) assert.equal(S.restore(bad, T0), null);
  const s = S.restore({ capys: [{ name: '<b>Sehr langer Name hier</b>', fur: 'quatsch', food: 'viel', love: -5, fav: 'stein', outfit: { hat: 'krone', face: 'yuzu' } }, { id: 'c1' }, { id: 'c1' }], coins: -40, level: 'x', t: T0 + 9e9, pantry: { stein: 3, apfel: 2.7 }, place: 'mond' }, T0);
  assert.equal(s.capys.length, 3); assert.equal(new Set(s.capys.map(c => c.id)).size, 3); const c = s.capys[0];
  assert.ok(!/[<>]/.test(c.name) && c.name.length <= 12); assert.equal(c.fur, 'klassisch'); assert.equal(c.love, 0); assert.ok(FOOD[c.fav]); assert.deepEqual(c.outfit, {});
  assert.equal(s.coins, 0); assert.equal(s.level, 1); assert.equal(s.t, T0); assert.deepEqual(s.pantry, { apfel: 2 }); assert.equal(s.place, 'wiese');
});

test('alle Waren sind vollständig', () => {
  for (const f of Object.values(FOOD)) { assert.ok(f.name && f.price > 0 && f.crumb.length && typeof f.draw === 'function', f.id); for (const k of ['fill', 'fun', 'wake']) assert.ok(Number.isFinite(f[k])); }
  const slots = SLOTS.map(x => x.id);
  for (const w of Object.values(WEAR)) { assert.ok(w.name && w.price > 0 && slots.includes(w.slot), w.id); assert.ok(w.draw || w.cloth || w.over || w.front, w.id); }
  assert.equal(new Set(Object.values(WEAR).map(w => w.name)).size, Object.keys(WEAR).length);
  for (const [id, f] of Object.entries(FUR)) { assert.ok(f.name && f.base && f.snout, id); assert.ok(S.FREE_FURS.includes(id) || BX.pool('fur')[f.tier].includes(id), id); }
  for (const p of Object.values(PLACES)) assert.ok(p.name && p.price >= 0);
});

test('Namen werden bereinigt', () => {
  assert.equal(S.cleanName('  Mochi   der  Große '), 'Mochi der Gr'); assert.equal(S.cleanName('   '), 'Capy'); assert.equal(S.cleanName('🐹🐹🐹🐹🐹🐹🐹🐹🐹🐹🐹🐹🐹🐹'), '🐹'.repeat(12));
});

test('Spielername: neu vergeben, beim Laden behalten, alte Spielstände bekommen einen', () => {
  const s = S.newGame(1_700_000_000_000); s.capys.push(S.newCapy({ name: 'Mochi', fur: 'klassisch' }, 1_700_000_000_000)); assert.match(s.player, /^\S+ \d{2}$/);
  assert.equal(S.restore(JSON.parse(JSON.stringify(s)), Date.now()).player, s.player);
  const old = JSON.parse(JSON.stringify(s)); delete old.player; const r = S.restore(old, Date.now()); assert.equal(r.player, S.playerName(s.started));
  assert.equal(S.restore({ ...old, player: '  <b>Ganz   langer Name der zu lang ist' }, Date.now()).player, 'bGanz langer Name');
});

test('Rekorde merken sich das Capy, das sie geholt hat', () => {
  const s = S.newGame(Date.now()), capy = S.newCapy({ name: 'Mochi', fur: 'klassisch' }, Date.now()); s.capys.push(capy);
  S.finishGame(s, capy, 'regen', 30); assert.equal(s.bestBy.regen, 'Mochi');
  capy.name = 'Keks'; S.finishGame(s, capy, 'regen', 10); assert.equal(s.bestBy.regen, 'Mochi');
  const back = S.restore(JSON.parse(JSON.stringify(s)), Date.now()); assert.equal(back.bestBy.regen, 'Mochi'); assert.equal(back.bestBy.huepfer, undefined);
});

test('Mitteilungen: alte Spielstände werden beim nächsten Start einmal gefragt, die Antwort bleibt', () => {
  const now = Date.UTC(2027, 0, 5), s = S.newGame(now); s.capys.push(S.newCapy({ name: 'Mochi', fur: 'klassisch' }, now)); s.active = s.capys[0].id;
  assert.equal(s.notifyAsked, false);
  const old = JSON.parse(JSON.stringify(s)); delete old.notifyAsked; assert.equal(S.restore(old, now).notifyAsked, false, 'alter Stand: noch nicht gefragt');
  assert.equal(S.restore({ ...old, notifyAsked: true }, now).notifyAsked, true);
  assert.equal(S.restore({ ...old, notifyAsked: 'ja' }, now).notifyAsked, false);
});
