import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.Path2D ??= class { addPath() {} ellipse() {} moveTo() {} lineTo() {} arcTo() {} closePath() {} rect() {} };
const BX = await import('../js/boxes.js');
const E = await import('../js/econ.js');
const S = await import('../js/state.js');
const F = await import('../js/family.js');
const G = await import('../js/genes.js');
const { FUR } = await import('../js/capy.js');
const B = await import('../js/friends/book.js');

const T0 = Date.UTC(2027, 2, 1, 9), H = 3600e3, DAY = 24 * H;
const start = () => { const s = S.newGame(T0); S.adopt(s, { name: 'A', fur: 'klassisch' }, T0); s.coins = 99999; S.adopt(s, { name: 'B', fur: 'honig' }, T0); return s; };
function friends(s, days = S.GOOD_FRIENDS) { for (let d = 0; d < days; d++) { s.t = T0 + d * DAY; for (const c of s.capys) { c.food = 10; s.pantry.gras = 9; S.feed(s, c, 'gras'); } } for (const c of s.capys) c.love = 200; }

// Seit den Boxen: 30 neue Felle, zusammen 62, davon 57 in der Fell-Box.
test('62 Felle, alle mit eigenen Anlagen und gültig', () => {
  assert.equal(Object.keys(G.VARIANTS).length, 62); assert.equal(Object.keys(FUR).length, 62);
  const keys = new Set(Object.values(G.VARIANTS).map(v => G.geneKey(v.genes))); assert.equal(keys.size, 62, 'keine zwei Felle sehen gleich aus');
  for (const [id, v] of Object.entries(G.VARIANTS)) { assert.deepEqual(G.cleanGenes(v.genes), v.genes, id); assert.equal(G.variantOf(v.genes), id); assert.ok(S.FREE_FURS.includes(id) || BX.pool('fur')[v.tier].includes(id), `${id} kommt aus der Fell-Box`); }
  const count = t => Object.values(G.VARIANTS).filter(v => v.tier === t).length;
  assert.deepEqual([count('normal'), count('selten'), count('episch'), count('legendaer')], [23, 19, 12, 8]);
  assert.equal(Object.values(BX.pool('fur')).flat().length, 57);
  const neu = Object.keys(G.VARIANTS).slice(32), tier = id => G.VARIANTS[id].tier;
  assert.deepEqual(['normal', 'selten', 'episch', 'legendaer'].map(t => neu.filter(id => tier(id) === t).length), [8, 10, 7, 5]);
  for (const id of neu) for (const m of G.MUTATIONS) assert.notEqual(G.VARIANTS[id].genes[m.k], m.v, `${id} nutzt keine Mutation`);
});

test('neue Anlagen lassen sich mischen und haben Namen', () => {
  for (const t of [G.PATTERNS, G.EARS, G.FEATURES]) for (const [k, v] of Object.entries(t)) assert.ok(typeof v === 'string' && v.length > 2, k);
  const rnd = E.seeded('neue Anlagen'), ids = Object.keys(G.VARIANTS);
  for (let i = 0; i < 300; i++) { const kid = G.breed({ fur: ids[i % 62] }, { fur: ids[61 - (i % 62)] }, rnd).genes;
    assert.deepEqual(G.cleanGenes(kid), kid); assert.ok(G.mixName(kid).length > 1); assert.ok(G.describe(kid).length > 3); }
});

test('jede Anlage kommt von einem der Eltern, Mutationen nur selten', () => {
  const ids = Object.keys(G.VARIANTS); let mut = 0, n = 0;
  for (const a of ids) for (const b of ids) {
    const ga = G.genesOf(a), gb = G.genesOf(b), { genes, mutation } = G.breed({ fur: a }, { fur: b });
    for (const k of ['b', 'p', 'e', 'x']) if (!(mutation && G.MUTATIONS.some(m => m.k === k && m.v === genes[k]))) assert.ok(genes[k] === ga[k] || genes[k] === gb[k], `${a}+${b} ${k}`);
    n++; if (mutation) { mut++; assert.ok(G.isMutant(genes)); }
    assert.equal(typeof G.mixName(genes), 'string');
  }
  assert.ok(mut > 0 && mut / n < 0.09, `${mut} Mutationen bei ${n} Babys`);
});

test('mischen: erst gute Freunde, dann kostet es Münzen und Zeit', () => {
  const s = start(), [a, b] = s.capys;
  assert.equal(F.startMix(s, a.id, b.id, T0).ok, false, 'noch keine Freunde');
  friends(s); const coins = s.coins, now = s.t, r = F.startMix(s, a.id, b.id, now, () => 0.9);
  assert.equal(r.ok, true); assert.equal(s.coins, coins - F.MIX_COST.normal); assert.equal(F.startMix(s, a.id, b.id, now).ok, false, 'Nest ist besetzt');
  assert.equal(F.hatch(s, now + H, 'Zu früh').ok, false);
  const baby = F.hatch(s, now + F.MIX_HOURS.normal * H, 'Kleini');
  assert.equal(baby.ok, true); assert.equal(baby.capy.fur, 'eigen'); assert.equal(baby.capy.name, 'Kleini'); assert.equal(s.capys.length, 3); assert.equal(s.stats.mix, 1); assert.equal(s.nest, null);
  assert.equal(F.examples(a, b).length >= 1, true);
});

test('Babys kommen auf die Weide, wenn zu Hause alles voll ist, und niemand geht verloren', () => {
  const s = start(); for (let i = 0; i < 4; i++) S.adopt(s, { name: 'N' + i, fur: 'nebel' }, T0);
  assert.equal(s.capys.length, 6); const [a, b] = s.capys; s.bonds[S.pairKey(a.id, b.id)] = 3; a.love = b.love = 300;
  F.startMix(s, a.id, b.id, T0); const r = F.hatch(s, T0 + 12 * H, 'Weidi'); assert.equal(r.home, false); assert.equal(s.herd.length, 1);
  assert.equal(S.toHerd(s, a.id), true); assert.equal(s.capys.length, 5); assert.equal(S.fromHerd(s, r.capy.id), true); assert.equal(s.capys.length, 6);
  assert.equal(S.fromHerd(s, a.id), false, 'voll, ohne Tausch geht es nicht'); assert.equal(S.fromHerd(s, a.id, b.id), true); assert.ok(s.herd.some(c => c.id === b.id));
  const back = S.restore(JSON.parse(JSON.stringify(s)), T0 + 13 * H);
  assert.equal(S.everyone(back).length, 7); assert.deepEqual(S.everyone(back).map(c => c.id).sort(), S.everyone(s).map(c => c.id).sort());
  assert.deepEqual(back.capys.find(c => c.name === 'Weidi').genes, r.capy.genes);
});

test('Album: Varianten und Mischungen werden eingetragen und bleiben beim Laden', () => {
  const s = start(); BX.BOXES.fur.give(s, 'tiger'); assert.ok(s.album.v.tiger && s.furs.tiger);
  const c = s.capys[0]; c.fur = 'eigen'; c.genes = { b: 'minze', p: 'tiger', e: 'spitz', x: 'blatt' }; assert.equal(S.discover(s, c), true); assert.equal(S.discover(s, c), false);
  const back = S.restore(JSON.parse(JSON.stringify(s)), T0 + H); assert.ok(back.album.v.tiger); assert.equal(Object.keys(back.album.m).length, 1);
});

test('kaputte Anlagen im Spielstand werden repariert', () => {
  const s = start(); const raw = JSON.parse(JSON.stringify(s));
  raw.capys[0].fur = 'eigen'; raw.capys[0].genes = { b: 'gibtsnicht', p: 'tiger', e: '__proto__', x: 7 };
  raw.capys[1].fur = 'eigen'; delete raw.capys[1].genes;
  const back = S.restore(raw, T0 + H);
  assert.deepEqual(back.capys[0].genes, { b: 'klassisch', p: 'tiger', e: 'rund', x: 'keins' }); assert.equal(back.capys[1].fur, 'klassisch');
});

test('Freunde mit alter Version sehen ein ähnliches altes Fell, neue sehen alles', () => {
  const s = start(); s.capys[0].fur = 'tiger'; s.capys[1].fur = 'eigen'; s.capys[1].genes = { b: 'lava', p: 'koi', e: 'puschel', x: 'flamme' };
  const p = B.profileOf(s, 'Testname');
  for (const c of p.c) assert.ok(G.OLD_FURS.includes(c.f), `${c.f} kennen alte Versionen`);
  const seen = B.guestState(JSON.parse(JSON.stringify(p)), T0);
  assert.equal(seen.capys[0].fur, 'eigen'); assert.deepEqual(seen.capys[0].genes, G.VARIANTS.tiger.genes);
  assert.deepEqual(seen.capys[1].genes, s.capys[1].genes);
  // So liest eine alte Version das Profil: ohne Anlagen, nur mit dem alten Fell.
  const oldView = JSON.parse(JSON.stringify(p)); for (const c of oldView.c) delete c.g;
  const legacy = B.guestState(oldView, T0); assert.ok(legacy.capys.every(c => G.OLD_FURS.includes(c.fur)));
});

test('ein Stand aus Version 1 bekommt Album und leere Weide', () => {
  const raw = JSON.parse(readFileSync(new URL('./fixtures/spielstand-v1.json', import.meta.url)));
  const s = S.restore(raw, raw.t + H);
  assert.deepEqual(s.herd, []); assert.equal(s.nest, null); assert.ok(s.album.v.galaxie && s.album.v.klassisch && s.album.v.honig);
});
