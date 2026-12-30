import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.Path2D ??= class { addPath() {} ellipse() {} moveTo() {} lineTo() {} arcTo() {} closePath() {} };
const S = await import('../js/state.js');
const N = await import('../js/needs.js');
const NOON = new Date(2026, 11, 30, 12, 0).getTime(), H = 3600e3;
const game = (o = {}) => { const s = S.newGame(NOON); S.adopt(s, { name: 'Mango', fur: 'honig' }, NOON, () => 0.4); Object.assign(s.capys[0], { food: 80, energy: 80, clean: 80, fun: 80, sleeping: false }, o); return s; };
const says = r => r.fresh.map(m => `${m.emoji} ${m.text}`);

test('Unter 30 und unter 10 kommt genau die vereinbarte Meldung', () => {
  for (const [stat, low, very] of [
    ['food', '🍎 Mango hat Hunger! Hast du etwas Leckeres für mich?', '🥺 Mein Bauch knurrt ganz doll. Kannst du mich füttern?'],
    ['energy', '😴 Mango wird langsam müde und möchte schlafen.', '💤 Ich kann meine Augen kaum noch offen halten!'],
    ['clean', '🛁 Mango möchte gerne gebadet werden!', '🧼 Ich bin ganz schön schmutzig. Zeit für ein Schaumbad!'],
    ['fun', '🎾 Mango ist langweilig und möchte mit dir spielen!', '🥱 Mir ist soooo langweilig. Spielst du mit mir?']]) {
    const s = game({ [stat]: 30 }); assert.deepEqual(says(N.checkNeeds(s, NOON)), []); s.capys[0][stat] = 29.9; assert.deepEqual(says(N.checkNeeds(s, NOON)), [low]);
    s.capys[0][stat] = 10; assert.deepEqual(says(N.checkNeeds(s, NOON)), []); s.capys[0][stat] = 9.9; assert.deepEqual(says(N.checkNeeds(s, NOON)), [very]); assert.equal(s.inbox.length, 1, 'die zweite ersetzt die erste');
  }
});

test('Keine Wiederholung, bis sich der Wert erholt hat', () => {
  const s = game({ food: 20 }); N.checkNeeds(s, NOON); for (let i = 1; i < 9; i++) assert.equal(N.checkNeeds(s, NOON + i * H).fresh.length, 0);
  assert.equal(s.inbox.length, 1); s.capys[0].food = 60; assert.deepEqual(N.checkNeeds(s, NOON + 9 * H).gone, [`food:${s.capys[0].id}`]); assert.equal(s.inbox.length, 0, 'nach dem Füttern ist die alte weg');
  s.capys[0].food = 25; assert.equal(N.checkNeeds(s, NOON + 10 * H).fresh.length, 1, 'danach darf sie wieder kommen');
});

test('Etwas Pflege nimmt die dringende Meldung weg, ohne neu zu melden', () => {
  const s = game({ food: 8 }); N.checkNeeds(s, NOON); s.capys[0].food = 20; const r = N.checkNeeds(s, NOON + 1); assert.deepEqual([r.fresh.length, r.gone.length, s.inbox.length], [0, 1, 0]);
});

test('Wer schläft, meldet keine Müdigkeit, und Abgeschaltetes bleibt still', () => {
  assert.equal(N.checkNeeds(game({ energy: 5, sleeping: true }), NOON).fresh.length, 0);
  const s = game({ food: 5, clean: 5 }); s.notify.off.hunger = true; assert.deepEqual(N.checkNeeds(s, NOON).fresh.map(m => m.kind), ['bad']);
  const q = game({ food: 5 }); q.notify.all = false; assert.equal(N.checkNeeds(q, NOON).fresh.length, 0);
});

test('Ruhezeit gilt anfangs von 22 bis 8 Uhr, auch über Mitternacht', () => {
  const n = N.blankNotify(), at = h => new Date(2026, 11, 30, h, 30).getTime(); assert.deepEqual([21, 22, 3, 7, 8, 12].map(h => N.quietAt(n, at(h))), [false, true, true, true, false, false]);
  assert.equal(N.quietEnd(n, at(23)), new Date(2026, 11, 31, 8, 0).getTime()); assert.equal(N.quietEnd(n, at(3)), new Date(2026, 11, 30, 8, 0).getTime());
  n.quiet.on = false; assert.equal(N.quietAt(n, at(23)), false); assert.equal(N.quietAt({ quiet: { on: true, from: 13, to: 15 } }, at(14)), true); assert.equal(N.quietAt({ quiet: { on: true, from: 9, to: 9 } }, at(9)), false);
});

test('Der Plan für den Server trifft den Zeitpunkt und meidet die Ruhezeit', () => {
  const s = game({ food: 50, energy: 100, clean: 100, fun: 100 }), rate = { food: 10, energy: 1, clean: 1, fun: 1 }, id = s.capys[0].id;
  const plan = N.upcoming(s, NOON, rate, 0.5), food = plan.filter(p => p.tag === `food:${id}`); assert.deepEqual(food.map(p => p.at), [NOON + 2 * H + 60e3, NOON + 4 * H + 60e3]); assert.equal(food[0].go, `kueche:${id}`); assert.match(food[0].body, /^🍎 Mango hat Hunger/);
  assert.ok(plan.every(p => !N.quietAt(s.notify, p.at)), 'nichts in der Ruhezeit'); s.capys[0].food = 90; assert.ok(N.upcoming(s, NOON, rate, 0.5).find(p => p.kind === 'hunger').at > food[1].at, 'nach dem Füttern verschiebt sich alles');
  s.capys[0].told = { food: 2 }; assert.ok(!N.upcoming(s, NOON, rate, 0.5).some(p => p.kind === 'hunger'), 'Gemeldetes kommt nicht noch einmal');
  const m = game({ food: 40, energy: 40, clean: 40, fun: 40 }), late = new Date(2026, 11, 30, 21, 50).getTime(), all = N.upcoming(m, late, { food: 9, energy: 9, clean: 9, fun: 9 }, 0.5); assert.deepEqual(all.map(p => p.kind), ['viele'], 'morgens eine Sammelmeldung statt vier'); assert.equal(new Date(all[0].at).getHours(), 8);
});

test('Der Server nimmt jeden Plan der App an', async () => {
  const { cleanPlan, cleanQuiet, cleanOff } = await import('../server/src/check.js');
  const s = game({ food: 60, energy: 50, clean: 70, fun: 40 }), plan = N.upcoming(s, NOON, S.PER_HOUR, S.ASLEEP); assert.ok(plan.length); s.notify.off.muede = true;
  assert.equal(cleanPlan(plan, NOON).length, plan.length); assert.ok(cleanQuiet({ ...s.notify.quiet, tz: 'Europe/Berlin' })); assert.ok(cleanOff(s.notify.off));
  const m = game({ food: 31, energy: 31, clean: 31, fun: 31 }), late = new Date(2026, 11, 30, 21, 50).getTime(); assert.equal(cleanPlan(N.upcoming(m, late, S.PER_HOUR, S.ASLEEP), late).length, N.upcoming(m, late, S.PER_HOUR, S.ASLEEP).length);
});

test('Mitteilungen und Einstellungen überstehen das Speichern, Unsinn nicht', () => {
  const s = game({ food: 5 }); N.checkNeeds(s, NOON); s.notify.off.post = true; s.notify.quiet.from = 20; const r = S.restore(JSON.parse(JSON.stringify(s)), NOON); assert.equal(r.inbox.length, 1); assert.equal(N.unread(r), 1); assert.deepEqual(r.notify, s.notify); assert.equal(N.checkNeeds(r, NOON).fresh.length, 0, 'nach dem Neuladen keine zweite');
  N.readAll(r); assert.equal(N.unread(r), 0); N.drop(r, r.inbox[0].id); assert.equal(r.inbox.length, 0);
  assert.deepEqual(N.cleanInbox([null, { kind: 'x' }, { id: 'a', kind: '__proto__', t: 1 }, 5], NOON), []); assert.deepEqual(N.cleanNotify({ quiet: { from: 99, to: -1 }, off: { quatsch: true } }), N.blankNotify());
  const old = JSON.parse(JSON.stringify(s)); delete old.inbox; delete old.notify; delete old.mp; for (const c of old.capys) delete c.told; const o = S.restore(old, NOON); assert.deepEqual([o.inbox, o.notify], [[], N.blankNotify()]); assert.equal(o.coins, s.coins, 'alte Spielstände behalten ihre Münzen');
});
