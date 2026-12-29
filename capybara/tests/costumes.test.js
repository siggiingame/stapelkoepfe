import { test } from 'node:test';
import assert from 'node:assert/strict';

// Für die Zeichnungen genügt hier ein Pinsel, der alles annimmt und nichts malt.
const any = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : any(), apply: () => any(), set: () => true });
globalThis.Path2D ??= class { constructor() { return any(); } };
globalThis.DOMMatrix ??= class {};
const S = await import('../js/state.js');
const { WEAR } = await import('../js/wear.js');
const { SETS, TIERS } = await import('../js/sets.js');
const { drawCapy } = await import('../js/capy.js');
const K = await import('../js/costumes/herokit.js');
const B = await import('../js/friends/book.js');

const T0 = Date.UTC(2027, 3, 1, 9);
const NEW = ['megamampf', 'mooshexe', 'yuzustern', 'ninja', 'mecha', 'popstar', 'sternenmagier', 'trankbrauer', 'samurai', 'robinhood', 'alice', 'sherlock', 'dracula',
  'pixelritter', 'taucher', 'drache', 'bienenkoenigin', 'sushi', 'astro', 'uhrwerk', 'disco', 'phoenix', 'zirkus', 'held'];

test('23 Kostüm-Sets und der Heldenbaukasten, jedes Teil an seinem Platz', () => {
  for (const id of NEW) {
    const set = SETS[id]; assert.ok(set, id); assert.ok(set.parts.length >= 3, id);
    const slots = set.parts.map(p => WEAR[p]?.slot); assert.ok(slots.every(Boolean), `${id}: alle Teile gibt es`); assert.equal(new Set(slots).size, slots.length, `${id}: jedes Teil an einem anderen Platz`);
    for (const p of set.parts) assert.equal(WEAR[p].set, id, `${p} gehört zu ${id}`);
    for (const p of set.parts) assert.equal(WEAR[p].tier, set.tier, `${p} hat die Stufe des Sets`);
    assert.ok(set.fx && set.pose, id);
  }
  const tiers = new Set(NEW.map(id => SETS[id].tier)); assert.deepEqual([...tiers].sort(), ['episch', 'legendaer', 'normal', 'selten']);
});

test('eigene Namen, keine bekannten Figuren oder Marken', () => {
  const banned = /marvel|disney|spider|batman|superman|hogwarts|potter|sailor|pok[eé]mon|pikachu|mario|zelda|naruto|gundam|barbie|lego|minecraft/i;
  for (const w of Object.values(WEAR)) assert.ok(!banned.test(w.name), w.name);
  for (const s of Object.values(SETS)) assert.ok(!banned.test(s.name), s.name);
});

test('jedes Kostüm lässt sich zeichnen, auch mit jedem Heldenbaukasten', () => {
  const c = any();
  for (const id of NEW) {
    const outfit = Object.fromEntries(SETS[id].parts.map(p => [WEAR[p].slot, p]));
    assert.doesNotThrow(() => drawCapy(c, { fur: 'klassisch', outfit }, { t: 1 }), id);
  }
  const outfit = Object.fromEntries(SETS.held.parts.map(p => [WEAR[p].slot, p]));
  for (const [part, opt] of Object.entries(K.HERO_OPTIONS)) for (const v of Object.keys(opt.list)) assert.doesNotThrow(() => drawCapy(c, { fur: 'honig', hero: { [part]: v }, outfit }, { t: 2 }), `${part}=${v}`);
});

// Seit Version 4 (Boxen) gibt es keine Stufensperren mehr, und direkt kaufen geht nur im Tagesladen.
test('Kostümteile lassen sich nicht mehr direkt kaufen, nur im Laden oder aus der Box', () => {
  const s = S.newGame(T0); s.coins = 99999;
  for (const id of ['sternhut', 'mooshut', 'zylinder']) assert.equal(S.buy(s, 'wear', id).why, 'laden');
  assert.equal(s.coins, 99999);
});

test('der Heldenbaukasten wird gespeichert, geprüft und an Freunde geschickt', () => {
  const s = S.newGame(T0); S.adopt(s, { name: 'Held', fur: 'klassisch' }, T0); const c = S.active(s);
  S.setHero(c, 'f', 'lila'); S.setHero(c, 'k', 'feuer'); S.setHero(c, 'm', 'quatsch');
  assert.deepEqual(c.hero, { ...K.DEFAULT_HERO, f: 'lila', k: 'feuer' });
  const back = S.restore(JSON.parse(JSON.stringify(s)), T0); assert.deepEqual(S.active(back).hero, c.hero);
  const bad = JSON.parse(JSON.stringify(s)); bad.capys[0].hero = { f: '<b>', k: 7, c: 'zackig' }; assert.deepEqual(S.restore(bad, T0).capys[0].hero, { ...K.DEFAULT_HERO, c: 'zackig' });
  const p = B.profileOf(s, 'held'); assert.equal(B.guestState(JSON.parse(JSON.stringify(p)), T0).capys[0].hero.f, 'lila');
  delete p.c[0].k; assert.equal(B.guestState(p, T0).capys[0].hero, undefined, 'Freunde mit alter Version schicken keinen Baukasten');
  // Ein Freund mit alter Version kennt die neuen Teile nicht: Sie fallen beim Zeichnen einfach weg.
  assert.doesNotThrow(() => drawCapy(any(), { fur: 'klassisch', outfit: { hat: 'gibtsnicht', body: 'frack' } }, {}));
});

// Seit den Boxen: 20 Popkultur-Themen mit je fünf Teilen.
test('100 Popkultur-Teile: 20 Sets, je Kopf, Gesicht, Hals, Körper und Rücken', async () => {
  const { WEAR } = await import('../js/wear.js'), { SETS } = await import('../js/sets.js');
  const themes = { normal: ['skater', 'streamer', 'aerobic', 'camper', 'barista', 'fussball', 'garage'], selten: ['hiphop', 'kpop', 'noir', 'zombie', 'wikinger', 'western', 'renn'], episch: ['pilot', 'drachenreiter', 'hacker', 'vampir'], legendaer: ['komet', 'shogun'] };
  let n = 0; const count = { normal: 0, selten: 0, episch: 0, legendaer: 0 };
  for (const [tier, ids] of Object.entries(themes)) for (const id of ids) {
    const set = SETS[id]; assert.ok(set, id); assert.equal(set.tier, tier, id); assert.equal(set.parts.length, 5, id); assert.ok(set.fx && set.pose, id);
    assert.deepEqual(set.parts.map(p => WEAR[p].slot).sort(), ['back', 'body', 'face', 'hat', 'neck'], id);
    for (const p of set.parts) { assert.equal(WEAR[p].tier, tier, p); assert.equal(WEAR[p].set, id, p); count[tier]++; n++; }
  }
  assert.equal(n, 100); assert.deepEqual(count, { normal: 35, selten: 35, episch: 20, legendaer: 10 });
  assert.equal(new Set(Object.values(themes).flat().map(id => SETS[id].fx)).size, 20, 'jedes Thema hat seinen eigenen Effekt');
});
