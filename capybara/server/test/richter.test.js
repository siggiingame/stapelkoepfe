import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { schnorr, utils } from '../src/lib/secp256k1.js';
import { ASK, NO, YES } from '../src/mp/regeln/basis.js';
import { chart, scatter } from '../src/mp/regeln/schiffe.js';
import { locks } from '../src/mp/regeln/siegel.js';
import { DUEL_PAY, MP_DAY, MP_LEAST } from '../src/mp/rewards.js';
import { seeded } from '../src/mp/rng.js';
import { RULES } from '../src/mp/rules.js';
import { sha } from '../src/mp/sha.js';
import { Table, blankSheet } from '../src/mp/table.js';
import { CALL } from '../src/urteil.js';
import { differences, near } from '../tools/kopie.js';
import { DAY, HOUR, MIN, T0, server } from './helfer.js';

const S = T0 / 1000, K = 34785, hex = b => Buffer.from(b).toString('hex'), te = new TextEncoder(), person = () => { const sk = utils.randomSecretKey(); return { sk, pk: hex(schnorr.getPublicKey(sk)) }; };
/** Ein unterschriebener Zettel und ein verschlossener Inhalt, eigens nachgebaut, so wie es die App macht. */
async function write(who, { kind = K, at = S, tags = [], content = '' }) { const id = new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(JSON.stringify([0, who.pk, at, kind, tags, content])))); return { pubkey: who.pk, created_at: at, kind, tags, content, id: hex(id), sig: hex(await schnorr.signAsync(id, who.sk)) }; }
async function seal(k, data) { const iv = crypto.getRandomValues(new Uint8Array(12)), key = await crypto.subtle.importKey('raw', Buffer.from(k, 'hex'), 'AES-GCM', false, ['encrypt']); return Buffer.concat([iv, Buffer.from(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(data))))]).toString('base64'); }
const place = async (what, id) => hex(await crypto.subtle.digest('SHA-256', te.encode(`capybande/${what}/1|${id}`))).slice(0, 32);
const copy = x => JSON.parse(JSON.stringify(x));

let count = 0;
/** Zwei Spieler an einem Tisch. `T` ist die Partie, so wie beide Geräte sie sehen. */
function pair(t, { opt = null, round = 0, first = null, seed = `${t}${++count}`, players = [person(), person()] } = {}) {
  const rnd = seeded(seed), h = i => sha(`${seed}|${i}`), T = new Table({ game: t, n: 2, first, opt }), priv = [0, 1].map(s => ({ h: h(s), ships: t === 'schiffe' ? scatter(rnd) : null })), g = h('g').slice(0, 32), k = h('k');
  T.sheets.forEach((x, s) => { x.s = h(`s${s}`); x.c = sha(x.s); }); T.run(); const rules = RULES[t], p = { t, opt, round, g, k, T, priv, players, rnd, first: round ? first : null };
  /** Was die Geräte von selbst schicken: mischen, aufdecken, Flotte bestätigen. */
  p.settle = () => { for (let go = true; go && !T.over;) { go = false; for (const s of [0, 1]) if (T.auto(s, priv[s]) || t === 'schiffe' && T.st.phase === 'setzen' && !T.st.locks[s] && T.play(s, rules.lay(priv[s]))) { go = true; T.run(); } } };
  p.move = (...list) => { p.settle(); for (const m of list) { assert.equal(T.play(T.st.turn, m), true, `Zug ${m}`); T.run(); p.settle(); } return p; };
  /** Spielt zufällig weiter, bis die Partie aus ist oder so viele echte Züge gespielt sind. */
  p.random = (most = Infinity) => { p.settle(); while (!T.over && T.st.real < most) { const all = rules.moves(T.st).filter(m => m < ASK); p.move(all[Math.floor(rnd() * all.length)]); } return p; };
  p.show = () => { if (rules.reveal) for (const s of [0, 1]) T.sheets[s].h = rules.reveal(priv[s]); T.run(); return p; };
  p.note = async (s, { at = S, sheet = T.sheets[s], who = players[s], key = k, d } = {}) => write(who, { at, tags: [['d', d ?? await place('partie', `${g}.${round}`)], ['expiration', String(at + 14 * 86400)]], content: await seal(key, { v: 1, ...sheet, b: at }) });
  p.ruf = (s, { at = S, name = `${g}.${round}`, who = players[s], kind = CALL } = {}) => write(who, { kind, at, tags: [['partie', name]] });
  p.body = async (s, over = {}, at = S) => ({ ruf: await p.ruf(s, { at }), g, k, t, opt, round, first: p.first, pks: players.map(q => q.pk), notes: [await p.note(0, { at }), await p.note(1, { at })], ...over });
  return p;
}
const ask = (w, body, more) => w.call('/partie/ergebnis', body, more).then(({ headers, ...r }) => r);
const book = (w, who) => w.judge(who.pk).rows('SELECT * FROM buch ORDER BY partie');
const written = (w, who) => { const o = w.judge(who.pk); return !!o && !o.empty; };

test('Die Regeln im Server sind genau die der App', { skip: near ? false : 'Die App liegt nicht daneben' }, async () => { assert.deepEqual(await differences(), [], 'Bitte „node server/tools/kopie.js“ laufen lassen'); });

test('Alle sechs Spiele: Eine echte Partie bringt beiden genau die richtigen Münzen', async () => {
  const w = server(), seen = new Set();
  for (const [t, opt] of [['schach'], ['memory', 16], ['memory', 24], ['memory', 36], ['vier'], ['schiffe'], ['dame'], ['wiese']]) for (let i = 0; i < 3; i++) {
    const p = pair(t, { opt: opt ?? null, seed: `echt${t}${opt}${i}` }).random().show(); assert.ok(p.T.over && p.T.bad < 0 && p.T.proved);
    for (const s of [0, 1]) { const r = p.T.result(s), way = r.draw ? 2 : r.place, a = await ask(w, await p.body(s)); assert.deepEqual(a, { status: 200, ok: true, place: r.place, draw: r.draw, coins: DUEL_PAY[t][way], why: '' }, `${t} Platz ${s}`); seen.add(`${t}${way}`); }
  }
  for (const t of Object.keys(DUEL_PAY)) assert.ok(seen.has(`${t}0`) && seen.has(`${t}1`) || seen.has(`${t}2`), `${t}: ${[...seen]}`);
});

test('Ein kurzes Matt zählt voll, denn ein echter Sieg zählt immer', async () => {
  // Das Narrenmatt: f3 e5 g4 Dh4
  const w = server(), p = pair('schach').move(13 + 64 * 21, 52 + 64 * 36, 14 + 64 * 30, 59 + 64 * 31), win = p.T.st.winner; assert.equal(p.T.st.why, 'matt'); assert.equal((await ask(w, await p.body(win))).coins, 300); assert.equal((await ask(w, await p.body(1 - win))).coins, 100);
});

test('Bei einer Revanche steht fest, wer anfängt', async () => {
  const w = server(); for (const first of [0, 1]) { const p = pair('vier', { round: 3, first }).random(), r = p.T.result(0); assert.deepEqual(await ask(w, await p.body(0)).then(a => [a.ok, a.place, a.coins]), [true, r.place, DUEL_PAY.vier[r.draw ? 2 : r.place]]); assert.equal((await ask(w, await p.body(1, { first: 1 - first }))).ok, false); assert.equal((await ask(w, await p.body(1, { first: null }))).status, 400); }
});

test('Jede Partie zählt nur einmal: Der zweite Ruf bekommt dieselbe Antwort', async () => {
  const w = server(), p = pair('dame').random(), a = await ask(w, await p.body(0)); assert.equal(a.ok, true); assert.equal('schon' in a, false); w.t += 3 * DAY;
  assert.deepEqual(await ask(w, await p.body(0, {}, w.t / 1000)), { ...a, schon: true }); assert.equal(book(w, p.players[0]).length, 1);
  // Zwei Rufe zur selben Zeit: Nur einer wird eingetragen.
  const q = pair('vier').random(), two = await Promise.all([ask(w, await q.body(1, {}, w.t / 1000)), ask(w, await q.body(1, {}, w.t / 1000))]); assert.deepEqual(two.map(x => !!x.schon).sort(), [false, true]); assert.equal(two[0].coins, two[1].coins); assert.equal(book(w, q.players[1]).length, 1);
  // Auch mit anderen Angaben zur selben Partie gibt es nichts Neues.
  assert.deepEqual(await ask(w, await p.body(0, { t: 'schach', notes: [null, null] }, w.t / 1000)), { ...a, schon: true });
});

test('Fragen darf nur, wer mitgespielt hat, und nur frisch und für genau diese Partie', async () => {
  const w = server(), p = pair('vier').random(), other = person(), no = async (ruf, status, what) => { const r = await ask(w, await p.body(0, { ruf })); assert.equal(r.status, status, what); assert.equal(r.ok, false); };
  await no(await p.ruf(0, { who: other }), 403, 'ein Fremder'); const mine = await p.ruf(0), theirs = await p.ruf(1); await no({ ...theirs, pubkey: p.players[0].pk }, 403, 'fremder Ruf, eigener Name'); await no({ ...mine, sig: theirs.sig }, 403, 'fremde Unterschrift'); await no({ ...mine, created_at: S + 1 }, 403, 'Uhrzeit geändert');
  await no(await p.ruf(0, { at: S - 601 }), 403, 'zu alt'); await no(await p.ruf(0, { at: S + 601 }), 403, 'aus der Zukunft'); await no(await p.ruf(0, { name: `${p.g}.1` }), 400, 'andere Runde'); await no(await p.ruf(0, { name: `${'0'.repeat(32)}.0` }), 400, 'andere Partie'); await no(await p.ruf(0, { kind: K }), 400, 'ein gewöhnlicher Zettel'); await no(await p.note(0), 400, 'das eigene Blatt'); await no(null, 400, 'kein Ruf');
  for (const who of [...p.players, other]) assert.equal(written(w, who), false); assert.equal((await ask(w, await p.body(0, { ruf: await p.ruf(0, { at: S - 590 }) }))).ok, true);
});

test('Veränderte, fremde und unlesbare Blätter gelten nicht', async () => {
  const w = server(), p = pair('schach').random(), [a, b] = [await p.note(0), await p.note(1)], win = p.T.st.winner, get = async notes => ask(w, await p.body(0, { notes }));
  const sheet = copy(p.T.sheets[1]); sheet.m[1]++; assert.equal((await get([a, { ...b, content: await seal(p.k, sheet) }])).status, 403, 'Inhalt getauscht'); assert.equal((await get([a, { ...b, created_at: S - 5 }])).status, 403, 'Uhrzeit geändert'); assert.equal((await get([a, await p.note(1, { who: person() })])).status, 400, 'von jemand anderem');
  assert.equal((await get([{ ...await p.note(1, { who: p.players[0] }), pubkey: p.players[1].pk }, b])).status, 400); assert.equal((await get([a, await p.note(1, { d: await place('partie', `${p.g}.1`) })])).status, 400, 'aus einer anderen Runde'); assert.equal((await get([b, a])).status, 400, 'vertauscht'); assert.equal((await get([a, await p.note(1, { at: S + 601 })])).status, 400, 'aus der Zukunft');
  assert.deepEqual(await get([a, null]), { status: 200, ok: false, why: 'fehlt' }); assert.deepEqual(await get([a, await p.note(1, { key: 'ab'.repeat(32) })]), { status: 200, ok: false, why: 'fehlt' }); assert.equal((await ask(w, await p.body(0, { k: 'ab'.repeat(32) }))).why, 'fehlt'); assert.equal((await get([a, await p.note(1, { sheet: { ...sheet, m: [0] } })])).why, 'fehlt');
  assert.equal(written(w, p.players[0]), false); assert.equal((await get([a, b])).ok, true, `Sieger ${win}`);
});

test('Vertauschte Plätze bringen nie mehr als die richtigen', async () => {
  const w = server(); let blocked = 0; for (let i = 0; i < 10; i++) for (const t of ['vier', 'memory']) { const p = pair(t, { opt: t === 'memory' ? 16 : null, seed: `tausch${i}` }).random(), s = i % 2, right = p.T.result(s), b = await p.body(s), r = await ask(w, { ...b, pks: [...b.pks].reverse(), notes: [...b.notes].reverse() }); if (r.ok) { assert.equal(r.draw, right.draw); if (!r.draw) assert.equal(r.place, right.place); } else blocked++; } assert.ok(blocked >= 10);
});

test('Geschummelt: verbotener Zug, falsches Geheimnis, gelogene Karte', async () => {
  const w = server(), get = async (p, s = 0) => ask(w, await p.body(s)), bad = seat => ({ status: 200, ok: false, why: 'geschummelt', bad: seat });
  const p = pair('dame').random(20), seat = p.T.st.turn; p.T.sheets[seat].m.push(p.T.st.ply, 0); for (const s of [0, 1]) assert.deepEqual(await get(p, s), bad(seat));
  const q = pair('vier').random(); q.T.sheets[1].s = '9'.repeat(64); assert.deepEqual(await get(q), bad(1)); const r = pair('memory', { opt: 16 }).random(); const m = r.T.sheets[1].m, i = m.findIndex(v => typeof v === 'string' && v[0] === 'o'); m[i] = m[i].replace(/.$/, c => c === '0' ? '1' : '0'); assert.deepEqual(await get(r, 1), bad(1));
  for (const x of [p, q, r]) for (const who of x.players) assert.equal(written(w, who), false);
});

test('Schiffe versenken: Die Flotte muss stimmen, und der Gewinner muss sie zeigen', async () => {
  const w = server(), p = pair('schiffe').random(), win = p.T.st.winner; assert.deepEqual(await ask(w, await p.body(win)), { status: 200, ok: false, why: 'offen' }); assert.equal(written(w, p.players[win]), false); const lost = await ask(w, await p.body(1 - win)); assert.deepEqual([lost.ok, lost.place, lost.coins], [true, 1, 80]);
  p.show(); const body = await p.body(win), h = p.T.sheets[win].h, other = scatter(seeded('andere')); for (const lie of [`${h.split('.')[0]}.${other.join('.')}`, `${'0'.repeat(64)}.${h.split('.').slice(1).join('.')}`, `${h.split('.')[0]}.`]) { const notes = [...body.notes]; notes[win] = await p.note(win, { sheet: { ...p.T.sheets[win], h: lie } }); assert.deepEqual(await ask(w, { ...body, notes }), { status: 200, ok: false, why: 'geschummelt', bad: win }); }
  assert.equal((await ask(w, body)).coins, 250);
  // Ein Schiff fehlt ganz. Beim Spielen fällt das nicht auf, beim Aufdecken schon.
  const q = pair('schiffe', { seed: 'luecke' }), map = chart(q.priv[0].ships).map(i => i < 0 || i === 4 ? 0 : 1); assert.equal(q.T.play(0, `f${locks(q.priv[0].h, map)}`), true); q.T.run(); assert.equal(q.T.play(1, RULES.schiffe.lay(q.priv[1])), true); q.T.run();
  while (!q.T.over) { const { st } = q.T, s = st.turn; if (st.ask >= 0) assert.equal(q.T.auto(s, q.priv[s]) || q.T.play(s, `a00${sha(`${q.priv[s].h}|salz|${st.ask}`).slice(0, 32)}`), true); else assert.equal(q.T.play(s, s ? RULES.schiffe.moves(st)[0] : chart(q.priv[1].ships).findIndex((v, i) => v >= 0 && st.shots[0][i] < 0)), true); q.T.run(); }
  assert.equal(q.T.st.winner, 0); for (const s of [0, 1]) q.T.sheets[s].h = RULES.schiffe.reveal(q.priv[s]); for (const s of [0, 1]) assert.deepEqual(await ask(w, await q.body(s)), { status: 200, ok: false, why: 'geschummelt', bad: 0 });
});

test('Aufgeben: am Anfang bekommt niemand etwas, später zählt es als Niederlage', async () => {
  const w = server(); for (const t of Object.keys(DUEL_PAY)) for (const [real, coins, why] of [[MP_LEAST[t] - 1, [0, 0], 'kurz'], [MP_LEAST[t], DUEL_PAY[t], '']]) {
    let p; do p = pair(t).random(real); while (p.T.over); const quit = p.T.st.real % 2; p.T.quit(quit); p.T.run(); p.show(); assert.ok(p.T.over); const [a, b] = [await ask(w, await p.body(quit)), await ask(w, await p.body(1 - quit))];
    assert.deepEqual([a.ok, a.place, a.coins, a.why], [true, 1, coins[1], why], `${t} aufgegeben nach ${real}`); assert.deepEqual([b.ok, b.place, b.coins, b.why], [true, 0, coins[0], why], `${t} gewonnen nach ${real}`);
  }
  // Beide zugleich: Auf jedem Gerät hat man selbst verloren.
  const p = pair('wiese').random(30); p.T.quit(0); p.T.quit(1); for (const s of [0, 1]) assert.deepEqual(await ask(w, await p.body(s)).then(r => [r.place, r.coins]), [1, 50]); const early = pair('wiese').random(3); early.T.quit(1); early.T.sheets[1].s = ''; assert.equal((await ask(w, await early.body(0))).why, 'laeuft', 'vor dem Start abgesagt');
});

test('Remis: erst ab genug Zügen gibt es etwas', async () => {
  const w = server(); for (const t of ['schach', 'dame']) for (const [real, coins, why] of [[4, 0, 'kurz'], [MP_LEAST[t] + 2, DUEL_PAY[t][2], '']]) {
    let p; do { p = pair(t).random(real); } while (p.T.over || !RULES[t].moves(p.T.st).includes(ASK)); const open = copy(p.T.sheets); p.move(ASK); const asked = copy(p.T.sheets); p.move(YES); assert.equal(p.T.st.why, 'einig'); for (const s of [0, 1]) assert.deepEqual(await ask(w, await p.body(s)).then(r => [r.ok, r.draw, r.coins, r.why]), [true, true, coins, why]);
    const q = pair(t); q.g = p.g; for (const sheets of [open, asked]) assert.equal((await ask(server(), await p.body(0, { notes: await Promise.all(sheets.map((sheet, s) => p.note(s, { sheet }))) }))).why, 'laeuft', 'ein Angebot allein reicht nicht');
  }
  let p; do { p = pair('schach').random(6); } while (!RULES.schach.moves(p.T.st).includes(ASK)); p.move(ASK, NO); assert.equal((await ask(w, await p.body(0))).why, 'laeuft');
});

test('Den anderen abmelden geht erst, wenn er einen Tag lang nichts geschickt hat', async () => {
  const w = server(), p = pair('dame').random(30), away = p.T.st.turn, me = 1 - away; p.T.skip(me); p.T.run(); assert.ok(p.T.forfeit); const secs = () => w.t / 1000, sent = await p.note(away), get = async (s, their = sent) => { const notes = []; notes[away] = their; notes[me] = await p.note(me, { at: secs() }); return ask(w, await p.body(s, { notes }, secs())); };
  w.t = T0 + HOUR; assert.deepEqual(await get(me), { status: 200, ok: false, why: 'zufrueh' }); w.t = T0 + 24 * HOUR - 11 * MIN; assert.equal((await get(me)).why, 'zufrueh');
  // Wer abgemeldet wurde und selbst fragt, gibt es zu. Dafür muss niemand warten.
  w.t = T0 + HOUR; assert.deepEqual(await get(away).then(r => [r.ok, r.place, r.coins]), [true, 1, 70]);
  // Meldet sich der andere zwischendurch, fängt der Tag neu an, auch wenn man es verschweigt.
  w.t = T0 + 5 * HOUR; assert.deepEqual(await w.relay().put(await p.note(away, { at: secs() })), [true, '']); w.t = T0 + 24 * HOUR; assert.equal((await get(me)).why, 'zufrueh'); w.t = T0 + 29 * HOUR - 9 * MIN; assert.deepEqual(await get(me).then(r => [r.ok, r.place, r.coins]), [true, 0, 200]);
});

test('Wer verloren hat, kann den Gewinner nicht nachträglich abmelden', async () => {
  const w = server(), p = pair('vier', { seed: 'nachher' }).random(), { winner } = p.T.st, lose = 1 - winner; assert.ok(winner >= 0 && !p.T.forfeit); p.T.sheets[lose].k = [[winner, p.T.sheets[winner].m[4]]];
  // So steht es bei beiden: Es zählt, wie die Partie wirklich ausging, auch nach Tagen und auch, wenn der Gewinner fragt.
  for (const t of [T0, T0 + 3 * DAY]) { w.t = t; const notes = [await p.note(0), await p.note(1)]; assert.deepEqual(await ask(w, await p.body(winner, { notes }, t / 1000)).then(r => [r.ok, r.place, r.coins]), [true, 0, 120]); }
  w.t = T0; assert.deepEqual(await ask(w, await p.body(lose)).then(r => [r.ok, r.place, r.coins]), [true, 1, 40]);
});

test('Am Tag gibt es nur für eine bestimmte Zahl von Partien etwas', async () => {
  const w = server(), players = [person(), person()], t = 'vier', all = []; for (let i = 0; i < MP_DAY[t] + 2; i++) { const p = pair(t, { players }).random(); all.push(await ask(w, await p.body(0))); }
  assert.ok(all.slice(0, MP_DAY[t]).every(r => r.coins > 0 && r.why === '')); assert.deepEqual(all.slice(MP_DAY[t]).map(r => [r.ok, r.coins, r.why]), [[true, 0, 'genug'], [true, 0, 'genug']]); assert.ok((await ask(w, await pair('wiese', { players }).random().body(0))).coins > 0, 'andere Spiele zählen für sich');
  // Der Tag wechselt um Mitternacht in Berlin. Eine Partie über der Grenze wird am nächsten Tag nicht nachgeholt.
  w.t = Date.UTC(2026, 11, 30, 22, 59); const at = () => w.t / 1000; assert.equal((await ask(w, await pair(t, { players }).random().body(0, {}, at()))).why, 'genug'); w.t += 2 * MIN; assert.ok((await ask(w, await pair(t, { players }).random().body(0, {}, at()))).coins > 0);
});

test('Liegt im Zettel-Speicher ein neuerer Stand, gilt der', async () => {
  const w = server(), p = pair('vier', { seed: 'speicher' }).random(), win = p.T.st.winner, lose = 1 - win; assert.ok(win >= 0); const cut = (s, n) => { const x = copy(p.T.sheets[s]); x.m = x.m.slice(0, -2 * n); return x; };
  // Der Verlierer nimmt seinen letzten Zug zurück und legt einen anderen Stand vor. Sein richtiges Blatt liegt schon im Speicher.
  const body = await p.body(lose, { notes: await Promise.all([0, 1].map(s => p.note(s, { at: S + 60, sheet: s === lose ? cut(s, 1) : cut(win, 1) }))) }); assert.equal((await ask(w, body)).why, 'laeuft'); for (const s of [0, 1]) assert.deepEqual(await w.relay().put(await p.note(s)), [true, '']); assert.deepEqual(await ask(w, body).then(r => [r.ok, r.place]), [true, 1]);
  // Der Gewinner legt nur alte Blätter vor oder gar keine: Der Speicher weiß es besser.
  assert.deepEqual(await ask(w, await p.body(win, { notes: [await p.note(0, { at: S - 9, sheet: cut(0, 2) }), await p.note(1, { at: S - 9, sheet: cut(1, 2) })] })).then(r => [r.ok, r.place, r.coins]), [true, 0, 120]);
  const q = pair('vier').random(); for (const s of [0, 1]) await w.relay().put(await q.note(s)); assert.equal((await ask(w, await q.body(0, { notes: [null, null] }))).ok, true);
  // Der Verlierer überschreibt sein Blatt nach dem Ende. Der Gewinner hat das richtige noch, mit Unterschrift.
  const x = pair('vier', { seed: 'spaeter' }).random(), a = x.T.st.winner, sheet = copy(x.T.sheets[1 - a]); sheet.m = sheet.m.slice(0, 2); await w.relay().put(await x.note(1 - a, { at: S + 100, sheet })); assert.deepEqual(await ask(w, await x.body(a)).then(r => [r.ok, r.place]), [true, 0]);
  // Von außen gibt es keinen Weg zu den Blättern.
  assert.equal((await w.call('/blaetter', { authors: q.players.map(o => o.pk), d: 'x' })).status, 404);
});

test('Passen die Blätter nicht zusammen, wird nichts bestätigt', async () => {
  // Der eigene letzte Zug wird durch einen besseren ersetzt. Der andere hatte darauf schon geantwortet.
  const w = server(); let found = 0; for (let i = 0; i < 40 && !found; i++) {
    const p = pair('vier', { seed: `ersetzt${i}` }).random(), { winner } = p.T.st; if (winner < 0) continue; const me = 1 - winner, x = copy(p.T.sheets[me]), other = p.T.sheets[winner];
    for (let c = 0; c < 7 && !found; c++) { const m = [...x.m.slice(0, -1), c], N = new Table({ game: 'vier', n: 2 }); N.sheets = []; N.sheets[me] = { ...copy(x), m }; N.sheets[winner] = copy(other); N.run(); if (N.bad < 0 && N.st.over && N.st.winner === me) { found++; const notes = []; notes[me] = await p.note(me, { sheet: { ...x, m } }); notes[winner] = await p.note(winner); assert.deepEqual(await ask(w, await p.body(me, { notes })), { status: 200, ok: false, why: 'unklar' }); assert.equal((await ask(w, await p.body(winner))).ok, true); } }
  } assert.equal(found, 1);
});

test('Noch nicht zu Ende, zu lange her', async () => {
  const w = server(); for (const t of Object.keys(DUEL_PAY)) assert.deepEqual(await ask(w, await pair(t).random(5).body(0)), { status: 200, ok: false, why: 'laeuft' }, t); const fresh = pair('vier'); fresh.T.sheets.forEach(x => Object.assign(x, blankSheet())); assert.equal((await ask(w, await fresh.body(0))).why, 'laeuft');
  const p = pair('vier').random(), notes = [await p.note(0), await p.note(1)]; w.t = T0 + 46 * DAY; assert.deepEqual(await ask(w, await p.body(0, { notes }, w.t / 1000)), { status: 200, ok: false, why: 'alt' }); notes[0] = await p.note(0, { at: w.t / 1000 }); assert.equal((await ask(w, await p.body(0, { notes }, w.t / 1000))).why, 'alt', 'das eigene Blatt neu zu unterschreiben hilft nicht'); w.t = T0 + 44 * DAY; assert.equal((await ask(w, await p.body(0, { notes: [await p.note(0), await p.note(1)] }, w.t / 1000))).ok, true);
});

test('Im Buch steht nur das Nötigste, und nach 60 Tagen ist es weg', async () => {
  const w = server(), p = pair('schiffe', { seed: 'buch' }).random().show(); await ask(w, await p.body(0)); const o = w.judge(p.players[0].pk), r = p.T.result(0); assert.deepEqual({ ...book(w, p.players[0])[0] }, { partie: `${p.g.slice(0, 16)}.0`, tag: '2026-12-30', spiel: 'schiffe', platz: r.place, remis: 0, muenzen: DUEL_PAY.schiffe[r.place], grund: '' }); assert.equal(o.ctx.storage.map.size, 0);
  const ring = async t => { const s = o.ctx.storage; while (s.at !== null && s.at <= t) { w.t = s.at; s.at = null; await o.alarm(); } w.t = t; }; await ring(T0 + 30 * DAY); const q = pair('vier', { players: p.players }).random(); await ask(w, await q.body(0, {}, w.t / 1000)); assert.equal(book(w, p.players[0]).length, 2);
  await ring(T0 + 59 * DAY); assert.equal(book(w, p.players[0]).length, 2); await ring(T0 + 62 * DAY); assert.deepEqual(book(w, p.players[0]).map(x => x.spiel), ['vier']); await ring(T0 + 93 * DAY); assert.equal(o.empty, true); assert.equal(o.ctx.storage.at, null);
  // Danach fängt ein neues Buch an.
  assert.equal((await ask(w, await pair('vier', { players: p.players }).random().body(0, {}, w.t / 1000))).ok, true); assert.equal(book(w, p.players[0]).length, 1); assert.ok(o.ctx.storage.at > w.t + 59 * DAY);
});

test('Unsinn wird abgelehnt und hinterlässt nichts', async () => {
  const w = server(), p = pair('memory', { opt: 24 }).random(), b = await p.body(0), H = 'a'.repeat(64);
  for (const x of [{}, { ruf: {} }, { ...b, t: 'ttt' }, { ...b, t: 'aergern' }, { ...b, t: '__proto__' }, { ...b, t: ['memory'] }, { ...b, t: null }, { ...b, g: 'x' }, { ...b, g: b.g.toUpperCase() + 'Z' }, { ...b, k: 1 }, { ...b, round: -1 }, { ...b, round: 1.5 }, { ...b, round: '0' }, { ...b, round: 1e9 }, { ...b, opt: 17 }, { ...b, opt: '24' }, { ...b, opt: {} }, { ...b, pks: null }, { ...b, pks: [H] }, { ...b, pks: [b.pks[0], b.pks[0]] }, { ...b, pks: [b.pks[0], 'x'] }, { ...b, notes: null }, { ...b, notes: [] }, { ...b, notes: [1, 2] }, { ...b, notes: [b.notes[0], {}] }, { ...b, notes: [...b.notes, null] }, { ...b, ruf: [b.ruf] }, { ...b, ruf: { ...b.ruf, tags: [] } }, { ...b, ruf: { ...b.ruf, tags: [['partie']] } }, { ...b, ruf: { ...b.ruf, sig: 'x' } }]) { const r = await ask(w, x); assert.equal(r.status, 400, JSON.stringify(x).slice(0, 200)); assert.equal(r.ok, false); assert.ok(r.error); }
  assert.equal((await ask(w, {}, { body: '{' })).status, 400); assert.equal((await ask(w, {}, { body: '[]' })).status, 400); assert.equal((await ask(w, { ...b, x: 'x'.repeat(170e3) })).status, 413); assert.equal((await w.call('/partie/ergebnis')).status, 404); assert.equal((await ask(w, b, { origin: 'https://evil.de' })).status, 403);
  // Was in den Blättern steht, kommt von Spielern. Auch dort darf nichts umfallen.
  for (const x of [null, 5, [], 'x', { m: 'x' }, { m: [0, {}] }, { m: [0, 'm'] }, { m: Array(5000).fill(0) }, { m: [1, 1, 0, 0] }, { m: [], k: [[]] }, { m: [], k: 'x', h: {} }, { ...p.T.sheets[1], k: [[0, 1e9], [0, -1], [5, 5]] }]) { const r = await ask(w, { ...b, notes: [b.notes[0], await write(p.players[1], { tags: b.notes[1].tags, content: await seal(p.k, x) })] }); assert.equal(r.status, 200, JSON.stringify(x)?.slice(0, 80)); assert.ok(r.ok || r.why, JSON.stringify(r)); if (r.ok) break; }
  const q = pair('memory', { opt: 24 }).random(), c = await q.body(0); for (const opt of [16, 36, null]) assert.equal((await ask(w, { ...c, opt })).ok, false); assert.equal(written(w, q.players[0]), false); assert.equal((await ask(w, c)).ok, true);
});

test('Zwei randvolle Blätter passen hinein, und eine Bremse gibt es auch', async () => {
  const w = server(), p = pair('vier').random(), sheet = { ...p.T.sheets[1], x: 'x'.repeat(47e3) }, big = await p.note(1, { sheet }); assert.ok(big.content.length > 63e3 && big.content.length <= 64e3); assert.equal((await ask(w, await p.body(0, { notes: [await p.note(0, { sheet: { ...p.T.sheets[0], x: 'x'.repeat(47e3) } }), big] }))).ok, true); assert.equal((await ask(w, await p.body(1, { notes: [null, await p.note(1, { sheet: { ...sheet, x: 'x'.repeat(48e3) } })] }))).status, 400);
  const body = await p.body(0), all = []; for (let i = 0; i < 23; i++) all.push((await ask(w, body, { from: '4.4.4.4' })).status); assert.ok(all.slice(0, 20).every(s => s === 200)); assert.equal(all.at(-1), 429); assert.equal((await ask(w, body)).status, 200);
});

const crypt = new URL('../../js/friends/crypt.js', import.meta.url);
test('Was die App verschließt und unterschreibt, versteht der Server', { skip: existsSync(crypt) ? false : 'Die App liegt nicht daneben' }, async () => {
  const C = await import(crypt), w = server(), keys = [C.newKeys(), C.newKeys()], p = pair('schach', { players: keys.map(q => ({ pk: q.pk })) }).random(), name = `${p.g}.0`, d = await C.placeOf('partie', name), box = await C.profileKey(p.k);
  const notes = await Promise.all(keys.map(async (q, s) => C.sign(q, { kind: K, at: S, tags: [['d', d], ['expiration', String(S + 9e5)]], content: await C.seal(box, { v: 1, ...p.T.sheets[s], b: S }) }))), ruf = await C.sign(keys[1], { kind: CALL, at: S, tags: [['partie', name]] });
  const r = p.T.result(1); assert.deepEqual(await ask(w, { ruf, g: p.g, k: p.k, t: 'schach', opt: null, round: 0, first: null, pks: keys.map(q => q.pk), notes }).then(a => [a.ok, a.place, a.draw]), [true, r.place, r.draw]);
});
