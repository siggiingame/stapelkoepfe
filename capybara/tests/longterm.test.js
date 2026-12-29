import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

globalThis.Path2D ??= class { addPath() {} ellipse() {} moveTo() {} lineTo() {} arcTo() {} closePath() {} rect() {} };
const S = await import('../js/state.js');
const F = await import('../js/forms.js');
const V = await import('../js/travel.js');
const B = await import('../js/friends/book.js');

const T0 = Date.UTC(2027, 4, 3, 9), DAY = 864e5, HOUR = 3600e3;
const game = () => { const s = S.newGame(T0); S.adopt(s, { name: 'Keks', fur: 'klassisch' }, T0); return s; };

test('die Form ergibt sich aus der meisten Pflege', () => {
  assert.equal(F.formOf({}), 'sonne');
  assert.equal(F.formOf({ essen: 30, sport: 5 }), 'schlemmer');
  assert.equal(F.formOf({ knobeln: 20, essen: 4 }), 'brille');
  assert.equal(F.formOf({ essen: 5, knobeln: 5, sport: 5, kuscheln: 5, baden: 5, schlafen: 5, mode: 5 }), 'sonne', 'Ausgewogen wird es ein Sonnen-Capy');
  for (const k of F.CARE) assert.ok(Object.values(F.FORMS).some(f => f.care === k), `${k} führt zu einer Form`);
});

test('ein Capy entwickelt sich erst, wenn es groß ist und genug gepflegt wurde', () => {
  const s = game(), c = S.active(s);
  for (let d = 0; d < 10; d++) { s.t = T0 + d * DAY; for (let i = 0; i < 10; i++) S.care(s, c, 'knobeln'); }
  assert.equal(c.care.knobeln, 60, 'höchstens sechs am Tag zählen');
  assert.equal(c.form, undefined, 'als Baby noch nicht');
  c.love = 200; assert.equal(S.evolve(c), true); assert.equal(c.form, 'brille'); assert.equal(c.evolved, true);
  S.care(s, c, 'essen'); assert.equal(c.form, 'brille', 'die Form bleibt');
});

test('die Form wird gespeichert und alte Spielstände bekommen keine', async () => {
  const s = game(), c = S.active(s); c.love = 200; c.care = { sport: 50 }; S.evolve(c);
  const back = S.restore(JSON.parse(JSON.stringify(s)), T0); assert.equal(S.active(back).form, 'sport');
  const bad = JSON.parse(JSON.stringify(s)); bad.capys[0].form = 'quatsch'; bad.capys[0].care = { essen: -4, x: 9 };
  assert.equal(S.restore(bad, T0).capys[0].form, undefined); assert.deepEqual(S.restore(bad, T0).capys[0].care, {});
  const old = S.restore(JSON.parse(await readFile(new URL('fixtures/spielstand-v1.json', import.meta.url), 'utf8')), T0);
  assert.ok(old); for (const x of S.everyone(old)) assert.equal(x.form, undefined);
  assert.deepEqual(old.trips, []); assert.deepEqual(old.finds, {}); assert.equal(old.voice, true);
});

test('Reisen: losschicken, warten, abholen, Postkarte und Fundstücke', () => {
  const s = game(); s.level = 1;
  assert.equal(V.startTrip(s, S.active(s).id, 'strand', T0).ok, false, 'einer muss zu Hause bleiben');
  S.adopt(s, { name: 'Mo', fur: 'honig' }, T0); const mo = s.capys[1]; mo.love = 50;
  assert.equal(V.canTravel(s, mo.id, 'sterne', T0).ok, false, 'die Sternwarte gibt es erst später');
  assert.equal(V.startTrip(s, mo.id, 'strand', T0).ok, true);
  assert.equal(s.capys.length, 1); assert.equal(s.trips.length, 1);
  assert.equal(V.startTrip(s, S.active(s).id, 'wald', T0).ok, false, 'auf Stufe 1 nur ein Reiseplatz');
  const saved = S.restore(JSON.parse(JSON.stringify(s)), T0 + HOUR);
  assert.equal(saved.trips[0].capy.name, 'Mo', 'auf Reisen geht niemand verloren');
  assert.equal(V.finishTrip(s, 0, T0 + HOUR).ok, false, 'noch unterwegs');
  const r = V.finishTrip(s, 0, T0 + 2 * HOUR, () => 0);
  assert.equal(r.ok, true); assert.equal(r.fresh, true); assert.deepEqual(r.finds, ['muschel', 'muschel']);
  assert.equal(s.capys.length, 2); assert.equal(s.cards.strand, 1); assert.equal(s.finds.muschel, 2);
  assert.equal(V.trade(s, 'muschel').ok, false); s.finds.muschel = 3; const coins = s.coins;
  assert.equal(V.trade(s, 'muschel').ok, true); assert.equal(s.coins, coins + V.FINDS.muschel.coins); assert.equal(s.finds.muschel, undefined);
});

test('Reisen sind fair: Münzen nur über Tauschen, pro Stunde wenig', () => {
  for (const [id, d] of Object.entries(V.DESTS)) {
    const best = Math.max(...d.finds.map(f => V.FINDS[f].coins)) * 2 / V.TRADE;
    assert.ok(best / d.hours <= 40, `${id}: höchstens 40 Münzen pro Stunde`);
    for (const f of d.finds) assert.ok(V.FINDS[f], `${id}: ${f} gibt es`);
  }
});

test('Freunde sehen die Form, alte Versionen schicken keine', () => {
  const s = game(), c = S.active(s); c.love = 200; c.care = { baden: 45 }; S.evolve(c);
  const p = B.profileOf(s, 'form'); assert.equal(B.guestState(JSON.parse(JSON.stringify(p)), T0).capys[0].form, 'glanz');
  delete p.c[0].e; assert.equal(B.guestState(p, T0).capys[0].form, undefined);
  p.c[0].e = 'hack'; assert.equal(B.guestState(p, T0).capys[0].form, undefined);
});

test('Stimmen: abschaltbar, Babys klingen höher', () => {
  const s = game(); s.voice = false; assert.equal(S.restore(JSON.parse(JSON.stringify(s)), T0).voice, false);
  const c = S.active(s); const baby = S.pitchOf(c); c.love = 200; assert.ok(baby > S.pitchOf(c));
  assert.ok(S.pitchOf(c) > 0.7 && baby < 1.5);
});

test('Rekorde und Rätselstufen der neuen Spiele bleiben nach dem Laden erhalten', () => {
  const s = game(); s.best.perlen = 5; s.best.socke = 300; s.best.kroko = 40;
  const back = S.restore(JSON.parse(JSON.stringify(s)), T0);
  assert.equal(back.best.perlen, 5); assert.equal(back.best.socke, 300); assert.equal(back.best.kroko, 40); assert.equal(back.best.regen, 0);
  const bad = JSON.parse(JSON.stringify(s)); bad.best.quatsch = 9; bad.best.paare = -3; const b2 = S.restore(bad, T0);
  assert.equal(b2.best.quatsch, undefined); assert.equal(b2.best.paare, undefined);
});

test('wer auf Reisen ist, zählt beim Platz mit und geht nie verloren', () => {
  const s = game(); for (let i = 0; i < 65; i++) S.moveIn(s, S.newCapy({ name: `C${i}`, fur: 'klassisch' }, T0));
  assert.equal(S.everyone(s).length, 66); const mo = s.capys[1]; mo.love = 50;
  assert.equal(V.startTrip(s, mo.id, 'strand', T0).ok, true);
  assert.equal(S.adoptPrice(s), null, 'kein Platz mehr, auch wenn einer verreist ist');
  const back = S.restore(JSON.parse(JSON.stringify(s)), T0); assert.equal(S.headcount(back), 66);
});

// Seit Version 4 lässt sich Kleidung aus dem eigenen Schrank nicht mehr verschenken. Getragenes bleibt also überall.
test('Kleidung bleibt bei Capys auf der Weide und auf Reisen, verschenken geht nur aus dem Laden', () => {
  const s = game(); s.coins = 9999; S.adopt(s, { name: 'Mo', fur: 'honig' }, T0); S.adopt(s, { name: 'Pip', fur: 'honig' }, T0);
  s.wear.stroh = true; const [a, b, c] = s.capys; a.outfit.hat = 'stroh'; b.outfit.hat = 'stroh'; c.outfit.hat = 'stroh'; b.love = 50;
  S.toHerd(s, a.id); V.startTrip(s, b.id, 'strand', T0);
  assert.equal(S.giveAway(s, 'wear', 'stroh'), false);
  for (const x of [...S.everyone(s), ...s.trips.map(t => t.capy)]) assert.equal(x.outfit.hat, 'stroh', x.name);
});
