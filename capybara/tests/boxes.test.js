import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.Path2D ??= class { addPath() {} ellipse() {} moveTo() {} lineTo() {} arcTo() {} closePath() {} };
const S = await import('../js/state.js');
const E = await import('../js/econ.js');
const B = await import('../js/boxes.js');
const F = await import('../js/family.js');
const G = await import('../js/genes.js');
const { WEAR } = await import('../js/wear.js');

const T0 = Date.UTC(2027, 1, 3, 9), DAY = 864e5;
const start = () => { const s = S.newGame(T0); S.adopt(s, { name: 'Mochi', fur: 'klassisch' }, T0); return s; };

// Preis auf Wunsch von 250 auf 500 Münzen erhöht.
// Seit 29.12.2026 auf Wunsch alle Preise halbiert: Box 250 statt 500.
test('Box: 250 Münzen, 1 oder 5 auf einmal, nie mehr abgebucht als angezeigt', () => {
  const s = start(); s.coins = 1300;
  assert.equal(B.openBoxes(s, 'fur', 3, T0).ok, false, 'nur 1 oder 5');
  const r = B.openBoxes(s, 'fur', 5, T0, E.seeded('a')); assert.equal(r.ok, true); assert.equal(r.cost, 1250); assert.equal(r.list.length, 5);
  assert.equal(s.coins, 1300 - 1250 + r.coins);
  assert.equal(B.openBoxes(s, 'fur', 1, T0).why, 'offen', 'erst ansehen, dann die nächste');
  B.ackBoxes(s); s.coins = 249; assert.equal(B.openBoxes(s, 'wear', 1, T0).why, 'münzen'); assert.equal(s.coins, 249);
});

test('Chancen stimmen mit festem Zufall: 80 / 16 / 3,5 / 0,5 Prozent', () => {
  const rnd = E.seeded('chancen'), n = 200000, got = { normal: 0, selten: 0, episch: 0, legendaer: 0 }, st = B.blankCounter();
  // Ohne Glücksschutz, damit die reinen Chancen gezählt werden.
  for (let i = 0; i < n; i++) got[B.rollTier({ ...st }, rnd)]++;
  for (const [t, p] of Object.entries(B.ODDS)) assert.ok(Math.abs(got[t] / n - p) < Math.max(0.004, p * 0.12), `${t}: ${got[t] / n}`);
});

test('Glücksschutz: spätestens nach 40 Boxen episch oder besser, nach 200 legendär, je Box-Art getrennt', () => {
  const s = start(), never = () => 0.5; // 0,5 ergibt immer „normal“
  let firstEpic = 0, firstLeg = 0;
  for (let i = 1; i <= 200; i++) { s.coins = 500; const r = B.openBoxes(s, 'wear', 1, T0, never); B.ackBoxes(s); const t = r.list[0].tier;
    if (!firstEpic && (t === 'episch' || t === 'legendaer')) firstEpic = i; if (t === 'legendaer') { firstLeg = i; break; } }
  assert.equal(firstEpic, 40); assert.equal(firstLeg, 200);
  assert.equal(s.boxes.fur.n, 0, 'die Fell-Box zählt für sich'); assert.equal(s.boxes.wear.leg, 0);
  assert.deepEqual(B.pityLeft(s, 'wear'), { epic: 40, leg: 200 });
  // Der Zähler bleibt beim Speichern erhalten.
  s.coins = 500; B.openBoxes(s, 'fur', 1, T0, never); B.ackBoxes(s);
  const back = S.restore(JSON.parse(JSON.stringify(s)), T0); assert.deepEqual(back.boxes, s.boxes);
});

test('Doppeltes wird zu Münzen, auch innerhalb einer 5er-Öffnung', () => {
  const s = start(), id = B.pool('fur').normal[0]; let k = 0;
  // Zufall, der fünfmal dieselbe normale Box mit demselben Fell ergibt.
  const rnd = () => (k++ % 2 === 0 ? 0.5 : 0);
  s.coins = 1250; const r = B.openBoxes(s, 'fur', 5, T0, rnd);
  assert.deepEqual(r.list.map(x => x.id), Array(5).fill(id)); assert.deepEqual(r.list.map(x => x.dupe), [false, true, true, true, true]);
  assert.equal(r.coins, 4 * B.DUPE.fur.normal); assert.equal(s.coins, 4 * 35); assert.equal(s.furs[id], true);
  B.ackBoxes(s); k = 0; s.coins = 500; const w = B.openBoxes(s, 'wear', 1, T0, rnd); assert.equal(w.list[0].dupe, false); B.ackBoxes(s); k = 0; s.coins = 500;
  assert.equal(B.openBoxes(s, 'wear', 1, T0, rnd).coins, B.DUPE.wear.normal);
  assert.deepEqual(B.DUPE, { fur: { normal: 35, selten: 100, episch: 500, legendaer: 2500 }, wear: { normal: 35, selten: 75, episch: 250, legendaer: 1000 } });
});

test('Ergebnis steht vor der Animation fest: neu laden zeigt dasselbe und bucht nichts doppelt ab', () => {
  const s = start(); s.coins = 2500; const r = B.openBoxes(s, 'wear', 5, T0, E.seeded('neu laden'));
  const saved = JSON.parse(JSON.stringify(s)), back = S.restore(saved, T0 + 1000);
  assert.deepEqual(back.unbox.list.map(x => x.id), r.list.map(x => x.id)); assert.equal(back.coins, s.coins);
  for (const x of r.list) assert.equal(back.wear[x.id], true);
  assert.equal(B.openBoxes(back, 'wear', 5, T0).why, 'offen', 'doppelt tippen öffnet nichts Neues');
  B.ackBoxes(back); assert.equal(S.restore(JSON.parse(JSON.stringify(back)), T0).unbox, null);
  const bad = JSON.parse(JSON.stringify(saved)); bad.unbox = { kind: 'gold', list: [{ id: 'krone' }] }; assert.equal(S.restore(bad, T0).unbox, null);
  bad.unbox = { kind: 'wear', list: [{ id: 'gibtsnicht' }, { id: 'krone', dupe: true, coins: 999999 }] }; assert.deepEqual(S.restore(bad, T0).unbox.list, [{ id: 'krone', tier: WEAR.krone.tier, dupe: true, coins: B.DUPE.wear[WEAR.krone.tier] }]);
});

test('Inhalt: 5 Standardfelle frei, alle anderen nur aus der Fell-Box, Kostümteile ohne Startteil', () => {
  const s = S.newGame(T0); assert.deepEqual(Object.keys(s.furs).sort(), [...B.FREE_FURS].sort());
  const furs = Object.values(B.pool('fur')).flat(); assert.equal(furs.length, Object.keys(G.VARIANTS).length - 5);
  for (const id of B.FREE_FURS) assert.ok(!furs.includes(id));
  const wear = Object.values(B.pool('wear')).flat(); assert.ok(!wear.includes('yuzu')); assert.equal(wear.length, Object.keys(WEAR).length - 1);
});

test('Mischen verrät und schenkt keine Felle, die man nicht gezogen hat', () => {
  const s = start(); s.coins = 99999; B.BOXES.fur.give(s, 'tiger'); B.BOXES.fur.give(s, 'minze');
  S.adopt(s, { name: 'Ti', fur: 'tiger' }, T0); S.adopt(s, { name: 'Mi', fur: 'minze' }, T0);
  const [a, b] = s.capys.slice(1);
  // Tiger und Minze ergeben nie ein fremdes Fell, aber als Probe wird minze kurz wieder geheim.
  delete s.furs.minze; for (let i = 0; i < 40; i++) { const g = F.safeBreed(s, a, b, E.seeded(`m${i}`)).genes; assert.equal(F.isSecret(s, g), false); }
  for (const g of F.examples(a, b, 4, s)) assert.equal(F.isSecret(s, g), false);
  assert.equal(F.isSecret(s, G.genesOf('minze')), true); assert.equal(F.isSecret(s, G.genesOf('tiger')), false);
});

test('Tagesladen: an 365 Tagen genau 2 legendäre, 2 epische, 3 seltene und 5 normale Teile', () => {
  let prev = null;
  for (let d = 0; d < 365; d++) {
    const now = T0 + d * DAY, list = E.stall(null, now), count = t => list.filter(o => WEAR[o.id].tier === t).length;
    assert.equal(list.length, 12); assert.deepEqual([count('legendaer'), count('episch'), count('selten'), count('normal')], [2, 2, 3, 5], E.dayKey(now));
    assert.equal(new Set(list.map(o => o.id)).size, 12);
    const deal = list.filter(o => o.deal); assert.equal(deal.length, 1); assert.notEqual(deal[0].tier, 'legendaer');
    assert.equal(deal[0].price, Math.max(5, Math.round(WEAR[deal[0].id].price * 0.7 / 5) * 5));
    if (prev) for (const o of list) assert.ok(!prev.has(o.id), `${o.id} zwei Tage hintereinander (${E.dayKey(now)})`);
    prev = new Set(list.map(o => o.id));
    const ev = E.eventNow(now); if (ev) for (const o of list.filter(x => x.fest)) assert.ok(ev.items.includes(o.id));
    assert.ok(!list.some(o => o.id === 'yuzu'));
  }
  assert.deepEqual(E.stall(null, T0), E.stall(start(), T0 + 3600e3), 'für alle gleich');
});

// Halbiert seit 29.12.2026.
test('Richtpreise im Laden: normal 50 bis 150, selten um 300, episch um 1000, legendär um 3000', () => {
  const avg = t => { const l = Object.values(WEAR).filter(w => w.tier === t).map(w => w.price); return l.reduce((a, b) => a + b, 0) / l.length; };
  for (const w of Object.values(WEAR).filter(w => w.tier === 'normal')) assert.ok(w.price >= 50 && w.price <= 150, w.id);
  assert.ok(Math.abs(avg('selten') - 300) < 60); assert.ok(Math.abs(avg('episch') - 1000) < 200); assert.ok(Math.abs(avg('legendaer') - 3000) < 600);
});

test('Geschenke umgehen Box und Laden nicht: nur Normales und Seltenes aus dem heutigen Laden, voller Preis', () => {
  const s = start(), list = S.giftShop(T0), shop = E.stall(null, T0);
  assert.equal(list.length, 8); for (const o of list) { assert.ok(['normal', 'selten'].includes(WEAR[o.id].tier)); assert.equal(o.price, WEAR[o.id].price); }
  const o = list[0]; s.coins = o.price - 1; assert.equal(S.payGift(s, o.id, T0).why, 'münzen');
  s.coins = o.price; assert.equal(S.payGift(s, o.id, T0).ok, true); assert.equal(s.coins, 0); assert.ok(!s.wear[o.id], 'das Geschenk landet nicht im eigenen Schrank');
  const epic = shop.find(x => x.tier === 'episch'); s.coins = 99999; assert.equal(S.payGift(s, epic.id, T0).ok, false);
  const tomorrow = Object.keys(WEAR).find(id => WEAR[id].tier === 'normal' && !shop.some(x => x.id === id)); assert.equal(S.payGift(s, tomorrow, T0).ok, false);
});

test('alte Stände: gekaufte Felle und Kleidung bleiben, Zähler beginnen bei null', () => {
  const s = start(); s.furs.galaxie = true; s.wear.krone = true; s.capys[0].fur = 'galaxie'; s.capys[0].outfit = { hat: 'krone' };
  const raw = JSON.parse(JSON.stringify(s)); delete raw.boxes; delete raw.unbox; raw.v = 3;
  const back = S.restore(raw, T0); assert.equal(back.furs.galaxie, true); assert.equal(back.wear.krone, true); assert.equal(back.capys[0].fur, 'galaxie'); assert.deepEqual(back.capys[0].outfit, { hat: 'krone' });
  assert.deepEqual(back.boxes, B.blankBoxes()); assert.equal(back.unbox, null); assert.equal(back.v, S.VERSION);
});
