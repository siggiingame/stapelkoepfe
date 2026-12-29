import { test } from 'node:test';
import assert from 'node:assert/strict';

// Zeichnen wird hier nicht gebraucht: ein Pinsel, der alles annimmt.
const any = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : any(), apply: () => any(), set: () => true });
globalThis.Path2D ??= class { constructor() { return any(); } };
const S = await import('../js/state.js');
const { TRAITS, traitOf } = await import('../js/personality.js');
const { QUATSCH } = await import('../js/quatsch.js');
const { EGGS } = await import('../js/eggs.js');
const TR = await import('../js/trends.js');
const { WEAR } = await import('../js/wear.js');
const { FUR } = await import('../js/capy.js');
const { FREE_FURS } = await import('../js/boxes.js');
const T0 = new Date(2026, 5, 10, 12).getTime();
const game = () => { const s = S.newGame(T0); s.capys.push(S.newCapy({ name: 'Pip', fur: 'klassisch' }, T0)); s.active = s.capys[0].id; return s; };

test('Wesen: jedes Capy hat eins, alte Capys bekommen ein festes', () => {
  for (const t of Object.values(TRAITS)) { assert.ok(t.name && t.idle.length && t.tap.length && t.head.length && t.belly.length && t.chat.length >= 3 && t.fed.length); }
  const s = game(); assert.ok(TRAITS[s.capys[0].trait]);
  const old = JSON.parse(JSON.stringify(s)); delete old.capys[0].trait; const a = S.restore(old, T0), b = S.restore(old, T0);
  assert.equal(a.capys[0].trait, b.capys[0].trait); assert.equal(a.capys[0].trait, traitOf({ id: s.capys[0].id }));
  assert.equal(S.restore({ ...old, capys: [{ ...old.capys[0], trait: 'gibtsnicht' }] }, T0).capys[0].trait, traitOf({ id: s.capys[0].id }));
});

test('Quatsch-Besuch: kommt, bleibt eine Weile, landet im Album, Neue zuerst', () => {
  const s = game(); assert.equal(S.quatschTick(s, T0), null, 'nicht sofort');
  const t = s.quatsch.next; assert.equal(S.quatschTick(s, t), 'da'); const id = s.quatsch.cur.id; assert.ok(QUATSCH[id]);
  const c0 = s.coins, r = S.catchQuatsch(s, t + 1000); assert.equal(r.id, id); assert.ok(r.first); assert.equal(s.coins, c0 + 40); assert.equal(S.catchQuatsch(s, t + 2000), null, 'nur einmal');
  // Neue Besuche, bis alle einmal da waren
  let now = t; for (let i = 0; i < 40 && Object.keys(s.quatsch.got).length < Object.keys(QUATSCH).length; i++) { now = s.quatsch.next; S.quatschTick(s, now); S.catchQuatsch(s, now + 1); }
  assert.equal(Object.keys(s.quatsch.got).length, Object.keys(QUATSCH).length, 'alle kommen irgendwann');
  // Verpasst: geht wieder weg
  now = s.quatsch.next; S.quatschTick(s, now); assert.ok(s.quatsch.cur); assert.equal(S.quatschTick(s, now + S.QUATSCH_STAY + 1), 'weg'); assert.equal(s.quatsch.cur, null);
});

test('Quatsch-Besuche zeigen keine geheimen Felle', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../js/quatsch.js', import.meta.url), 'utf8');
  for (const [, fur] of src.matchAll(/(?:cap\(|fur: )'(\w+)'/g)) assert.ok(FREE_FURS.includes(fur), fur);
});

test('Eierklau: Eier bringen nur Münzen und Album-Eier, nichts anderes', () => {
  const s = game(), c = s.capys[0], wear = JSON.stringify(s.wear), furs = JSON.stringify(s.furs);
  const r = S.finishGame(s, c, 'eierklau', 30, 0, { eggs: ['herz', 'herz', 'gold', 'gibtsnicht', 'constructor'] });
  assert.deepEqual(r.eggs.sort(), ['gold', 'herz']); assert.equal(s.eggs.herz, 2); assert.equal(s.eggs.gold, 1); assert.equal(Object.keys(s.eggs).length, 2);
  assert.equal(JSON.stringify(s.wear), wear); assert.equal(JSON.stringify(s.furs), furs);
  S.finishGame(s, c, 'regen', 30, 0, { eggs: ['punkte'] }); assert.equal(s.eggs.punkte, undefined, 'nur aus Eierklau');
  const back = S.restore(JSON.parse(JSON.stringify(s)), T0); assert.deepEqual(back.eggs, s.eggs);
  assert.equal(Object.keys(EGGS).length, 12);
});

test('neue Spiele kommen nach und nach und zahlen', async () => {
  const { GAMES, GAME_LEVEL, GROUPS } = await import('../js/games.js').catch(() => ({}));
  if (GAMES) { for (const id of ['eierklau', 'therme', 'posen', 'wald']) { assert.ok(GAMES[id] && GAME_LEVEL[id] > 12, id); assert.ok(GROUPS.some(g => g.games.includes(id)), id); } }
  for (const id of ['eierklau', 'therme', 'posen', 'wald']) assert.ok(S.PAY[id](40) > 0, id);
});

test('Trend-Regal: wechselt monatlich, keine Kostüme oder Felle, Kaufen bleibt', () => {
  const ids = Object.keys(TR.TRENDS); assert.equal(new Set(ids).size, TR.SHELVES.flat().length, 'ids einzigartig');
  for (const t of Object.values(TR.TRENDS)) {
    assert.ok(['tanz', 'spruch', 'sticker'].includes(t.kind), t.id); assert.ok(t.name && t.price > 0, t.id); assert.ok(!WEAR[t.id] && !FUR[t.id], `${t.id} ist kein Kostüm oder Fell`);
    if (t.kind === 'tanz') for (const m of t.moves) assert.ok(TR.isMove(m), `${t.id}: ${m}`);
    if (t.kind === 'spruch') assert.ok(t.lines.length >= 2);
    if (t.kind === 'sticker') assert.equal(typeof t.draw, 'function');
  }
  const jan = new Date(2026, 0, 15).getTime(), feb = new Date(2026, 1, 15).getTime(); assert.notDeepEqual(TR.shelfOf(jan), TR.shelfOf(feb)); assert.equal(TR.shelfOf(jan), TR.shelfOf(new Date(2026, 0, 31).getTime()));
  const s = game(); s.coins = 1000; const item = TR.shelfOf(jan)[0], other = TR.shelfOf(feb)[0];
  assert.equal(TR.buyTrend(s, other.id, jan).why, 'weg'); assert.ok(TR.buyTrend(s, item.id, jan).ok); assert.equal(s.coins, 1000 - item.price); assert.equal(TR.buyTrend(s, item.id, jan).why, 'hast');
  const back = S.restore(JSON.parse(JSON.stringify({ ...s, trends: { ...s.trends, quatsch: true, constructor: true } })), feb); assert.deepEqual(back.trends, { [item.id]: true });
  s.coins = 0; assert.equal(TR.buyTrend(s, TR.shelfOf(jan)[1].id, jan).why, 'geld');
});

test('alte Spielstände: neue Teile sind leer, nichts geht verloren', () => {
  const s = game(); s.coins = 777; const old = JSON.parse(JSON.stringify(s)); for (const k of ['quatsch', 'eggs', 'trends', 'player', 'bestBy']) delete old[k];
  const r = S.restore(old, T0); assert.equal(r.coins, 777); assert.deepEqual(r.eggs, {}); assert.deepEqual(r.trends, {}); assert.deepEqual(r.quatsch.got, {}); assert.ok(r.quatsch.next > T0, 'erster Besuch bald');
});
