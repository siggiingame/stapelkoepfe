import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const any = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : any(), apply: () => any(), set: () => true });
globalThis.Path2D ??= class { constructor() { return any(); } };
const S = await import('../js/state.js');
const N = await import('../js/needs.js');
const { DUEL_PAY, MP_PAY, MP_LEAST, MP_DAY, MP_GAMES, isDuel, mpPay, mpCoins } = await import('../js/rewards.js');
const { packSave, unpackSave } = await import('../js/transfer.js');

const T0 = new Date(2027, 0, 5, 12).getTime(), DAY = 864e5, KIM = 'a1'.repeat(32), BEN = 'b2'.repeat(32);
/** Sieg, Niederlage, Remis, genau wie bestellt. */
const TABLE = { schach: [300, 100, 150], memory: [150, 50, 75], vier: [120, 40, 60], schiffe: [250, 80, 125], dame: [200, 70, 100], wiese: [150, 50, 75] };
const GAMES = Object.keys(TABLE), WIN = { place: 0, draw: false }, LOSS = { place: 1, draw: false }, DRAW = { place: 0, draw: true };
const fresh = () => { const s = S.newGame(T0); S.adopt(s, { name: 'Mochi', fur: 'klassisch' }, T0); s.coins = 0; return s; };
let nr = 0;
/** Eine lange, zu Ende gespielte Partie gegen Kim. Mit `o` wird daraus jede andere. */
const match = (game, o = {}) => ({ id: `partie${nr++}`, game, n: 2, moves: 99, quit: false, forfeit: false, rival: KIM, judged: null, ...WIN, ...o });
const again = s => S.restore(JSON.parse(JSON.stringify(s)), T0);

/* ---------- Beträge ---------- */

test('Alle sechs Spiele zahlen genau die bestellten Beträge', () => {
  assert.deepEqual(DUEL_PAY, TABLE); assert.deepEqual(MP_GAMES, ['aergern', 'ttt', ...GAMES]);
  for (const g of GAMES) {
    assert.ok(isDuel(g)); const s = fresh(); let sum = 0;
    for (const [i, how] of [WIN, LOSS, DRAW].entries()) {
      sum += TABLE[g][i]; assert.deepEqual(S.payMatch(s, match(g, how), T0), { coins: TABLE[g][i], why: '' }); assert.equal(s.coins, sum, `${g}: ohne Faktor gutgeschrieben`);
      assert.equal(mpPay(g, 2, how.place, how.draw), TABLE[g][i]); assert.deepEqual(mpCoins(match(g, how)), { coins: TABLE[g][i], why: '' });
    }
  }
});

test('Jede Partie zahlt nur einmal, auch nach dem Neuladen und auf keinem Umweg', () => {
  for (const g of GAMES) {
    const s = fresh(), m = match(g), had = S.payMatch(s, m, T0).coins; assert.equal(had, TABLE[g][0]);
    assert.deepEqual(S.payMatch(s, m, T0), { coins: 0, why: 'schon' }); assert.deepEqual(S.payMatch(s, { ...m, game: 'ttt' }, T0 + DAY), { coins: 0, why: 'schon' }); const r = again(s);
    assert.deepEqual(S.payMatch(r, m, T0 + 3 * DAY), { coins: 0, why: 'schon' }); assert.deepEqual([s.coins, r.coins, S.mpStats(r, g).played], [had, had, 1]);
  }
  const s = fresh(), m = match('schach', { ...LOSS, quit: true, forfeit: true, moves: 2 }); assert.equal(S.payMatch(s, m, T0).why, 'kurz'); assert.equal(S.payMatch(s, { ...m, ...WIN, quit: false, forfeit: false, moves: 90 }, T0).why, 'schon', 'auch eine ohne Münzen ist damit erledigt');
});

/* ---------- Schutz vor dem Sammeln ---------- */

test('Wer vor der Grenze aufgibt oder wegbleibt, bringt niemandem Münzen', () => {
  for (const g of GAMES) for (const moves of [0, 1, MP_LEAST[g] - 1]) for (const o of [{ ...WIN, forfeit: true }, { ...LOSS, forfeit: true, quit: true }]) {
    const s = fresh(); assert.deepEqual(S.payMatch(s, match(g, { ...o, moves }), T0), { coins: 0, why: 'kurz' }); assert.equal(s.coins, 0); assert.deepEqual(S.mpStats(s, g), { won: 0, drawn: 0, lost: 0, played: 0, streak: 0, best: 0, coins: 0 }, 'zählt auch nicht für die Statistik');
    assert.deepEqual(s.mp.vs, {}); assert.deepEqual(s.mp.n, {}, 'und nicht für die Tagesgrenze');
  }
});

test('Ab der Grenze gibt es für beide den normalen Betrag, auch für den, der aufgibt', () => {
  for (const g of GAMES) {
    const moves = MP_LEAST[g], s = fresh(); assert.deepEqual(S.payMatch(s, match(g, { ...WIN, forfeit: true, moves }), T0), { coins: TABLE[g][0], why: '' }); assert.deepEqual(S.payMatch(s, match(g, { ...LOSS, forfeit: true, quit: true, moves }), T0), { coins: TABLE[g][1], why: '' });
    assert.deepEqual([S.mpStats(s, g).won, S.mpStats(s, g).lost], [1, 1]);
  }
});

test('Ein Remis vor der Grenze bringt nichts, danach den Betrag für ein Remis', () => {
  for (const g of GAMES) {
    const s = fresh(); assert.deepEqual(S.payMatch(s, match(g, { ...DRAW, moves: MP_LEAST[g] - 1 }), T0), { coins: 0, why: 'kurz' }); assert.equal(S.mpStats(s, g).played, 0);
    assert.deepEqual(S.payMatch(s, match(g, { ...DRAW, moves: MP_LEAST[g] }), T0), { coins: TABLE[g][2], why: '' }); assert.equal(S.mpStats(s, g).drawn, 1);
  }
});

test('Ein echter Sieg zählt immer, auch ein schneller', () => {
  for (const g of GAMES) { const s = fresh(); assert.equal(S.payMatch(s, match(g, { ...WIN, moves: 4 }), T0).coins, TABLE[g][0]); assert.equal(S.payMatch(s, match(g, { ...LOSS, moves: 4 }), T0).coins, TABLE[g][1]); }
});

test('Fehlende oder kaputte Angaben bringen nichts', () => {
  const s = fresh(); for (const game of ['toString', '__proto__', 'constructor', 'halma', '', null, undefined, 7]) assert.deepEqual(S.payMatch(s, match(game), T0), { coins: 0, why: 'unbekannt' });
  for (const id of ['', null, 5, undefined]) assert.equal(S.payMatch(s, match('schach', { id }), T0).why, 'unbekannt'); for (const moves of [undefined, null, NaN, 'viele']) assert.equal(S.payMatch(s, match('dame', { forfeit: true, moves }), T0).why, 'kurz'); assert.equal(s.coins, 0);
});

test('Am Tag bringen nur so viele Partien Münzen, am nächsten geht es weiter', () => {
  assert.deepEqual(GAMES.map(g => MP_DAY[g]), [10, 12, 20, 10, 10, 12]);
  for (const g of GAMES) {
    const s = fresh(); for (let i = 0; i < MP_DAY[g]; i++) assert.equal(S.payMatch(s, match(g), T0 + i * 60e3).coins, TABLE[g][0]);
    assert.deepEqual(S.payMatch(s, match(g), T0 + H(1)), { coins: 0, why: 'genug' }); assert.deepEqual(S.payMatch(again(s), match(g), T0 + H(2)), { coins: 0, why: 'genug' }, 'auch nach dem Neuladen'); assert.equal(s.coins, MP_DAY[g] * TABLE[g][0]);
    assert.equal(S.mpStats(s, g).won, MP_DAY[g] + 1, 'die Statistik zählt weiter'); assert.equal(S.payMatch(s, match(g === 'dame' ? 'vier' : 'dame'), T0 + H(3)).why, '', 'jedes Spiel hat seine eigene Grenze'); assert.equal(S.payMatch(s, match(g), T0 + DAY).coins, TABLE[g][0]);
  }
});
const H = n => n * 3600e3;

/* ---------- Der Server hat mitgerechnet ---------- */

test('Die Antwort des Servers kann Münzen nur verringern', () => {
  const pay = (judged, o) => { const s = fresh(), r = S.payMatch(s, match('schach', { ...o, judged }), T0); assert.equal(s.coins, r.coins); return [r.coins, r.why, S.mpStats(s, 'schach').played]; };
  for (const j of [null, undefined, { ok: false, why: 'laeuft' }, { ok: false, why: 'unbekannt' }, { ok: true }, { ok: true, coins: NaN }, { ok: true, coins: '9999' }, 'kaputt', 7]) assert.deepEqual(pay(j), [300, '', 1], JSON.stringify(j));
  assert.deepEqual(pay({ ok: true, coins: 300, why: '' }), [300, '', 1]); assert.deepEqual(pay({ ok: true, coins: 99999, why: '' }), [300, '', 1]); assert.deepEqual(pay({ ok: true, coins: 100, why: '' }), [100, '', 1]); assert.deepEqual(pay({ ok: true, coins: -50 }), [0, '', 1]);
  assert.deepEqual(pay({ ok: true, coins: 0, why: 'schon' }), [0, 'schon', 1]); assert.deepEqual(pay({ ok: true, coins: 0, why: 'genug' }), [0, 'genug', 1]); assert.deepEqual(pay({ ok: true, coins: 300, why: '' }, { ...WIN, forfeit: true, moves: 3 }), [0, 'kurz', 0]);
  assert.deepEqual(pay({ ok: false, why: 'geschummelt' }), [0, 'ungueltig', 0]); const s = fresh(), m = match('schach', { judged: { ok: false, why: 'geschummelt' } }); S.payMatch(s, m, T0); assert.equal(S.payMatch(s, { ...m, judged: null }, T0).why, 'schon', 'kein zweiter Versuch ohne den Server');
});

/* ---------- Statistik und Vergleich ---------- */

test('Statistik: Siege, Unentschieden, Niederlagen, Serie, beste Serie und Münzen', () => {
  const s = fresh(), play = (...hows) => hows.forEach(o => S.payMatch(s, match('vier', o), T0)); assert.deepEqual(S.mpStats(s, 'vier'), { won: 0, drawn: 0, lost: 0, played: 0, streak: 0, best: 0, coins: 0 });
  play(WIN, WIN, WIN); assert.deepEqual([S.mpStats(s, 'vier').streak, S.mpStats(s, 'vier').best], [3, 3]); play(DRAW, WIN); assert.deepEqual([S.mpStats(s, 'vier').streak, S.mpStats(s, 'vier').best], [1, 3]); play(LOSS);
  assert.deepEqual(S.mpStats(s, 'vier'), { won: 4, drawn: 1, lost: 1, played: 6, streak: 0, best: 3, coins: 4 * 120 + 60 + 40 }); assert.equal(s.coins, 580); assert.deepEqual(s.mp.wins.vier, [4, 1, 1]); assert.equal(S.mpStats(s, 'schach').played, 0); assert.deepEqual(S.mpStats(again(s), 'vier'), S.mpStats(s, 'vier'));
});

test('Direkter Vergleich mit Freunden, je Spiel und zusammen', () => {
  const s = fresh(); for (const [g, o] of [['schach', WIN], ['schach', LOSS], ['dame', DRAW], ['ttt', WIN], ['schach', { ...WIN, rival: BEN }], ['wiese', { ...WIN, forfeit: true, moves: 1 }]]) S.payMatch(s, match(g, o), T0);
  assert.deepEqual(S.mpAgainst(s, KIM), { all: [2, 1, 1], games: { ttt: [1, 0, 0], schach: [1, 0, 1], dame: [0, 1, 0] } }); assert.deepEqual(S.mpAgainst(s, BEN), { all: [1, 0, 0], games: { schach: [1, 0, 0] } }); assert.deepEqual(Object.keys(s.mp.vs), [KIM.slice(0, 16), BEN.slice(0, 16)]);
  assert.deepEqual(S.mpAgainst(s, 'c3'.repeat(32)), { all: [0, 0, 0], games: {} }); for (const pk of [null, undefined, '', 'toString', '__proto__']) assert.deepEqual(S.mpAgainst(s, pk).all, [0, 0, 0]);
  S.mpAgainst(s, KIM).games.schach[0] = 99; assert.equal(S.mpAgainst(s, KIM).games.schach[0], 1, 'liefert eine Kopie'); assert.deepEqual(S.mpAgainst(again(s), KIM), S.mpAgainst(s, KIM));
  // Zu dritt oder viert ist es kein Vergleich, und ohne gültigen Schlüssel auch nicht.
  S.payMatch(s, match('aergern', { n: 3, moves: 90 }), T0); S.payMatch(s, match('schach', { rival: 'Kim' }), T0); S.payMatch(s, match('schach', { rival: undefined }), T0); assert.deepEqual([S.mpAgainst(s, KIM).all, Object.keys(s.mp.vs).length], [[2, 1, 1], 2]);
});

test('Höchstens 60 Freunde stehen im Vergleich, wer am längsten fehlt, fällt weg', () => {
  const s = fresh(), pk = i => i.toString(16).padStart(4, '0').repeat(16); for (let i = 1; i <= 60; i++) S.payMatch(s, match('memory', { rival: pk(i) }), T0); S.payMatch(s, match('memory', { rival: pk(1) }), T0); S.payMatch(s, match('memory', { rival: pk(61) }), T0);
  assert.equal(Object.keys(s.mp.vs).length, 60); assert.deepEqual([1, 2, 3, 61].map(i => S.mpAgainst(s, pk(i)).all[0]), [2, 0, 1, 1]); assert.equal(Object.keys(again(s).mp.vs).length, 60);
});

/* ---------- Die beiden alten Spiele ---------- */

test('Capy Tic-Tac-Toe und Capy ärgere dich nicht zahlen wie bisher', () => {
  assert.deepEqual(MP_PAY, { aergern: { 2: [300, 100], 3: [300, 150, 100], 4: [300, 150, 100, 50] }, ttt: { 2: [50, 10], draw: 25 } }); assert.deepEqual([MP_LEAST.aergern, MP_LEAST.ttt, MP_DAY.aergern, MP_DAY.ttt], [40, 4, 12, 40]); const s = fresh(), pay = (g, o) => { const r = S.payMatch(s, match(g, o), T0); return r.why || r.coins; };
  assert.deepEqual([0, 1, 2, 3].map(place => pay('aergern', { n: 4, place, moves: 200 })), [300, 150, 100, 50]); assert.deepEqual([WIN, LOSS, DRAW].map(o => pay('ttt', o)), [50, 10, 25]); assert.equal(pay('ttt', { ...DRAW, moves: 3 }), 25, 'ein Remis hat dort keine Grenze');
  assert.equal(pay('ttt', { ...LOSS, quit: true, forfeit: true }), 'aufgegeben', 'wer aufgibt, bekommt dort nie etwas'); assert.equal(pay('aergern', { forfeit: true, moves: 39 }), 'kurz'); assert.equal(pay('aergern', { forfeit: true, moves: 40 }), 300);
  assert.deepEqual(S.mpStats(s, 'ttt'), { won: 1, drawn: 2, lost: 2, played: 5, streak: 0, best: 1, coins: 110 }, 'auch Aufgegebenes zählt dort wie bisher');
});

/* ---------- Spielstände ---------- */

test('Alte Spielstände behalten alles und bekommen eine leere Statistik', async () => {
  const old = S.restore(JSON.parse(await readFile(new URL('fixtures/spielstand-v1.json', import.meta.url), 'utf8')), T0); assert.deepEqual(old.mp, { paid: [], day: '', n: {}, wins: {}, run: {}, earned: {}, vs: {} }); assert.equal(S.payMatch(old, match('schach'), T0).coins, 300);
  // So sah der Eintrag vor den sechs neuen Spielen aus.
  const raw = JSON.parse(JSON.stringify(fresh())); raw.coins = 777; raw.mp = { paid: ['a', 'b'], day: '2027-01-05', n: { ttt: 3 }, wins: { ttt: [2, 1, 4], aergern: [1, 0, 0] } }; const s = S.restore(raw, T0);
  assert.deepEqual(s.mp, { ...raw.mp, run: {}, earned: {}, vs: {} }); assert.equal(s.coins, 777); assert.deepEqual(S.mpStats(s, 'ttt'), { won: 2, drawn: 1, lost: 4, played: 7, streak: 0, best: 0, coins: 0 }); assert.equal(S.payMatch(s, match('ttt', { id: 'a' }), T0).why, 'schon');
  delete raw.mp; assert.deepEqual(S.restore(raw, T0).mp.wins, {});
});

test('Kaputte Einträge werden geprüft und begrenzt', () => {
  const raw = JSON.parse(JSON.stringify(fresh())), load = mp => S.restore({ ...raw, mp }, T0).mp, none = { paid: [], day: '', n: {}, wins: {}, run: {}, earned: {}, vs: {} }; for (const mp of [null, 5, 'x', [], { paid: 'x', day: 5, n: 7, wins: 'x', run: [], earned: null, vs: 'x' }, { vs: [[1]], run: { schach: 5 }, wins: { schach: {} } }]) assert.deepEqual(load(mp), none);
  const k = KIM.slice(0, 16), m = load({ paid: ['ok', 5, null, 'x'.repeat(90)], day: '2027-01-05T12:00', n: { schach: -4, dame: 2.7, halma: 3 }, wins: { schach: [1e99, -1, 'x'], toString: [1, 1, 1] }, run: { schach: [7, 2], vier: [null, 'x'] }, earned: { schach: 1e99, dame: -5, vier: 80.9 }, vs: { [k]: { schach: [3, 2, 1], halma: [1, 1, 1] }, kurz: { schach: [1, 1, 1] }, [k.toUpperCase()]: { schach: [1, 1, 1] }, ['c'.repeat(16)]: null, ['d'.repeat(16)]: {} } });
  assert.deepEqual(m, { paid: ['ok'], day: '2027-01-05', n: { dame: 2 }, wins: { schach: [1e6, 0, 0] }, run: { schach: [7, 7], vier: [0, 0] }, earned: { schach: 1e9, vier: 80 }, vs: { [k]: { schach: [3, 2, 1] } } });
  const many = Object.fromEntries(Array.from({ length: 200 }, (_, i) => [i.toString(16).padStart(16, 'a'), { dame: [i, 0, 0] }])), vs = load({ vs: many }).vs; assert.equal(Object.keys(vs).length, 60); assert.equal(Object.values(vs).at(-1).dame[0], 199); assert.equal(load({ paid: Array.from({ length: 900 }, (_, i) => `p${i}`) }).paid.length, 400);
});

test('Beim Übertragen auf ein anderes Gerät geht die Statistik mit', () => {
  const s = fresh(); S.payMatch(s, match('schiffe', { id: 'weg' }), T0); const { s: b } = unpackSave(packSave(s), T0); assert.deepEqual(b.mp, s.mp); assert.equal(b.coins, 250); assert.equal(S.payMatch(b, match('schiffe', { id: 'weg' }), T0).why, 'schon', 'die Partie zahlt dort nicht noch einmal');
});

test('rewards.js kommt ohne andere Dateien aus, weil der Server dieselbe benutzt', async () => {
  assert.doesNotMatch(await readFile(new URL('../js/rewards.js', import.meta.url), 'utf8'), /^\s*(import|export \* from|export \{[^}]*\} from)\b/m);
});

/* ---------- Klänge und Mitteilungen ---------- */

test('Alle Klänge für die Spiele mit Freunden sind da', async () => {
  const { soundNames, play } = await import('../js/sound.js'); for (const n of ['holz', 'schlag', 'schach', 'krone', 'karte', 'paar', 'fallen', 'klack', 'zaun', 'wiese', 'kanone', 'treffer', 'blubb', 'schnief', 'jubel', 'dran']) { assert.ok(soundNames.includes(n), n); assert.doesNotThrow(() => play(n)); }
});

test('Die Mitteilung „du bist dran“ lässt sich abschalten und kennt die Ruhezeit', async () => {
  const { cleanOff } = await import('../server/src/check.js'), s = fresh(), night = new Date(2027, 0, 5, 23).getTime(); assert.ok(N.KINDS.zug.name && N.KINDS.zug.sym); assert.ok(N.mayShow(s, 'zug', T0)); assert.equal(N.mayShow(s, 'zug', night), false);
  s.notify.off.zug = true; assert.equal(N.wants(s, 'zug'), false); assert.equal(N.wants(s, 'einladung'), true); assert.equal(again(s).notify.off.zug, true); assert.deepEqual(cleanOff(s.notify.off), { zug: true });
  N.push(s, { id: 'zug:abc', kind: 'zug', t: T0, title: 'Du bist dran!', text: 'Kim hat gezogen.', go: 'partie:abc', pk: KIM }); assert.deepEqual(again(s).inbox.map(m => [m.kind, m.go, m.pk]), [['zug', 'partie:abc', KIM]]);
});

/** Ein Server, der mitschreibt, was ankommt. `spiele`: was er kennt, null ist die alte Fassung. */
async function pokes(spiele, ...args) {
  const was = [globalThis.fetch, globalThis.document], seen = []; globalThis.document = { hidden: false };
  globalThis.fetch = async (url, o) => { const { pathname } = new URL(url), m = o?.body && JSON.parse(o.body); seen.push(m ? [m.kind, m.game] : pathname); if (spiele === 'weg') throw new TypeError('offline'); if (!m) return { ok: true, status: 200, json: async () => ({ ok: true, v: 1, ...(spiele ? { spiele } : {}) }) }; const ok = m.name !== 'x' && ['einladung', 'zusage', 'post', ...(spiele ? ['zug'] : [])].includes(m.kind) && (m.kind !== 'einladung' || ['aergern', 'ttt', ...(spiele || [])].includes(m.game)); return { ok, status: ok ? 200 : 400, json: async () => ({ ok }) }; };
  try { const { push } = await import('../js/push.js'); await push.poke(...args); return seen; } finally { [globalThis.fetch, globalThis.document] = was; }
}
test('Einladung zu einem neuen Spiel: ein alter Server wird genau einmal anders gefragt', async () => {
  assert.deepEqual(await pokes(null, 'tok', 'einladung', 'Kim', 'schach'), [['einladung', 'schach'], '/health', ['einladung', 'ttt']]); assert.deepEqual(await pokes(GAMES, 'tok', 'einladung', 'Kim', 'schach'), [['einladung', 'schach']]); assert.deepEqual(await pokes(null, 'tok', 'einladung', 'Kim', 'ttt'), [['einladung', 'ttt']]);
  assert.deepEqual(await pokes(GAMES, 'tok', 'einladung', 'x', 'dame'), [['einladung', 'dame'], '/health'], 'kennt er das Spiel, lag es an etwas anderem'); assert.deepEqual(await pokes(['schach'], 'tok', 'einladung', 'Kim', 'dame'), [['einladung', 'dame'], '/health', ['einladung', 'ttt']]);
  assert.deepEqual(await pokes(null, 'tok', 'zug', 'Kim', 'schach'), [['zug', 'schach']], 'andere Arten werden nicht wiederholt'); assert.deepEqual(await pokes('weg', 'tok', 'einladung', 'Kim', 'vier'), [['einladung', 'vier']]); assert.deepEqual(await pokes(null, '', 'einladung', 'Kim', 'vier'), []);
});

test('Auf dem Sperrbildschirm steht nur ein Spiel, wenn es sicher stimmt', async () => {
  const on = {}, shown = []; runInNewContext(await readFile(new URL('../sw.js', import.meta.url), 'utf8'), { self: { addEventListener: (k, f) => { on[k] = f; }, registration: { scope: 'https://beispiel.de/capybara/', showNotification: async (title, o) => { shown.push([title, o.body, o.tag, o.data.go]); } } } });
  const say = data => { on.push({ data: { json: () => { if (data === undefined) throw new Error('leer'); return data; } }, waitUntil() {} }); return shown.at(-1); }, ask = { title: 'Spielanfrage', kind: 'einladung', tag: 'einladung:kim', go: 'spiele' };
  assert.deepEqual(say({ ...ask, body: 'Kim möchte mit dir Capy Tic-Tac-Toe spielen!' }), ['Spielanfrage', 'Kim möchte mit dir spielen!', 'einladung:kim', 'spiele']); assert.equal(say({ ...ask, game: 'schach', body: 'Kim möchte mit dir Capy-Schach spielen!' })[1], 'Kim möchte mit dir Capy-Schach spielen!');
  for (const body of ['', undefined, null, 5, 'Etwas ganz anderes']) assert.equal(say({ ...ask, body })[1], 'Ein Freund möchte mit dir spielen!'); assert.equal(say({ ...ask, body: 'Mö.hre_9-ß möchte mit dir Capy ärgere dich nicht spielen!' })[1], 'Mö.hre_9-ß möchte mit dir spielen!');
  assert.deepEqual(say({ title: 'Du bist dran!', body: 'Kim hat gezogen.', kind: 'zug', tag: 'zug:kim', go: 'spiele', game: 'dame' }), ['Du bist dran!', 'Kim hat gezogen.', 'zug:kim', 'spiele']); assert.equal(say({ title: 'Neue Post', body: 'Neue Post von Kim', kind: 'post' })[1], 'Neue Post von Kim');
  for (const x of [undefined, null, {}]) assert.deepEqual(say(x), ['Capybande', 'Deine Capybaras warten auf dich.', 'capybande', '']);
});
