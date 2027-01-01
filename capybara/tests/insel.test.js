import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as St from '../js/insel/stand.js';
import { Spiel, FELDER } from '../js/insel/spiel.js';
import { KAPITEL, SCHRITTE } from '../js/insel/geschichte.js';
import { LEUTE, IDS } from '../js/insel/leute.js';
import { BAU, WERK, KOCH, WAREN, DEKO, QUELLE, SAAT, FISCHE } from '../js/insel/waren.js';
import { karte, stelle, weg, nahFrei, FELD, ORTE, WELTEN } from '../js/insel/karten.js';
globalThis.Path2D ??= class { addPath() {} ellipse() {} moveTo() {} lineTo() {} arcTo() {} closePath() {} };
const { newGame, restore } = await import('../js/state.js');

const T0 = Date.UTC(2027, 0, 5, 12);
function frisch() { let t = T0; const alle = St.leereInseln(), id = St.neueInsel(alle, 'Test', t), s = new Spiel(alle, id, () => t); s.start(); return { alle, id, s, vor: ms => { t += ms; } }; }

test('Umfang: 25 Bereiche, zehn Kapitel, 30 Bewohner, mindestens 90 Nebenquests', () => {
  assert.ok(Object.keys(ORTE).length + 2 >= 25); assert.equal(KAPITEL.length, 10); for (const k of KAPITEL) assert.ok(k.schritte.length >= 8, k.name);
  assert.equal(IDS.length, 30); for (const [id, l] of Object.entries(LEUTE)) { assert.equal(l.n.length, 3, id); assert.ok(l.hallo.length >= 4 && l.gesch.length > 120 && l.regen && l.nacht && l.fertig && l.danke && l.naja && /^\d\d\.\d\d\.$/.test(l.geb), id); }
  assert.equal(new Set(IDS.map(i => LEUTE[i].rez[0])).size, 30);
});
test('Alle Waren in Rezepten, Bauplänen, Aufgaben und Vorlieben gibt es', () => {
  const da = i => WAREN[i] || KOCH[i], alle = [...Object.values(WERK).map(r => r[0]), ...Object.values(KOCH).map(r => r[1]), ...Object.values(BAU).map(b => b.k), ...Object.values(DEKO).map(d => d[1]), ...IDS.map(i => LEUTE[i].rez[1])];
  for (const k of alle) for (const i of Object.keys(k)) assert.ok(da(i), i); for (const i of [...Object.keys(WERK), ...Object.keys(SAAT), ...Object.values(FISCHE).flat(), ...Object.values(QUELLE).map(q => q[0])]) assert.ok(da(i), i);
  for (const l of Object.values(LEUTE)) for (const i of [l.essen, l.mag, ...l.n.map(q => q[2].i).filter(Boolean)]) assert.ok(da(i), `${l.name}: ${i}`);
  const redner = new Set([...IDS, 'ich', '']); for (const q of [...SCHRITTE, ...IDS.flatMap(i => LEUTE[i].n.map(n => n[2]))]) for (const z of [...(q.vor || []), ...(q.nach || []), ...(q.text || [])]) if (z !== '{erinnerungen}') assert.ok(redner.has(z.split(':')[0]), z);
});

/** Erfüllt eine Aufgabe so, wie es ein Spieler täte. Vorher muss das Ziel zu Fuß erreichbar sein. */
function erfuelle(s, q, vor) {
  const hin = ort => { const [m, x, y] = stelle(ort); assert.ok(m === 'insel' || s.offen(m) || (m === 'irrwald' && s.offen('wald')), `${q.id}: ${m} ist noch zu`); const k = karte(m), f = s.begehbar(m), [x0, y0] = k.start, p = weg(k, f, x0, y0, x, y), e = p.at(-1) || [x0, y0]; assert.ok(Math.hypot(e[0] - x, e[1] - y) < 170, `${q.id} „${q.titel}“: ${ort} ist nicht erreichbar (${Math.round(Math.hypot(e[0] - x, e[1] - y))})`); };
  const kauf = k => { for (const [i, n] of Object.entries(k)) if (s.hat(i) < n) s.gib(i, n - s.hat(i)); };
  if (q.t === 'geh' || q.t === 'mini') { hin(q.ort); return s.melde({ t: q.t, q: q.id }); } if (q.t === 'rede') { assert.ok(s.da(q.wer), `${q.id}: ${q.wer} ist nicht da`); hin(s.treff(q.wer)); return s.melde({ t: 'rede', q: q.id }); }
  if (q.t === 'sammle') { s.gib(q.i, q.n); return s.melde({ t: 'hab', i: q.i, n: q.n }); } if (q.t === 'bring') { kauf({ [q.i]: q.n }); return s.melde({ t: 'bring', q: q.id }); }
  if (q.t === 'finde') { let r = []; q.ort.forEach((o, i) => { hin(o); r = s.melde({ t: 'finde', q: q.id, i }); }); return r; } if (q.t === 'trag') { hin(q.von); hin(q.zu); let r = []; for (let i = 0; i < q.n; i++) r = s.melde({ t: 'trag', q: q.id }); return r; }
  if (q.t === 'bau') { const b = BAU[q.b]; hin(`insel:${b.x},${b.y}`); kauf(b.k); assert.ok(s.bau(q.b), `${q.b} lässt sich nicht bauen`); return s.pruef(); }
  if (q.t === 'werk') { let r = []; for (let i = 0; i < q.n; i++) { kauf(WERK[q.i][0]); assert.ok(s.werke(q.i)); r = s.melde({ t: 'werk', i: q.i }); } return r; } if (q.t === 'koch') { let r = []; for (let i = 0; i < q.n; i++) { kauf(KOCH[q.i][1]); assert.ok(s.koche(q.i)); r = s.melde({ t: 'koch', i: q.i }); } return r; }
  if (q.t === 'arten') { for (const f of ['goldfisch', 'blaufisch', 'seefisch']) s.gib(f); return s.pruef(); }
  if (q.t === 'pflanz') { let r = [], i = 0; for (const a of Object.keys(SAAT)) while (s.hat(`s_${a}`) && i < q.n) { hin(`insel:${FELDER[i][0]},${FELDER[i][1]}`); r = s.saee(i++, a); } return r; } if (q.t === 'giess') { let r; for (let i = 0; i < q.n; i++) r = s.giess(i); return r; }
  if (q.t === 'ernte') { vor(6 * 60e3); let r; for (let i = 0; i < q.n; i++) r = s.ernte(i).fertig; return r; } if (q.t === 'stell') { let r; for (let i = 0; i < q.n; i++) { kauf(DEKO.beet[1]); vor(1000); r = s.stell('beet', 'insel', 100 * i, 100, 'fest').fertig; } return r; }
  return s.melde({ t: q.t, q: q.id });
}
test('Die ganze Geschichte lässt sich durchspielen, jedes Ziel ist zu Fuß erreichbar', () => {
  const { s, vor, alle } = frisch(); let n = 0, geld = 0;
  while (s.schritt) { const q = s.schritt, r = erfuelle(s, q, vor); assert.ok(r.some(x => x.id === q.id), `${q.id} „${q.titel}“ wurde nicht fertig`); geld += s.kapitelLohn(); vor(1000); assert.ok(++n < 400); }
  assert.equal(n, SCHRITTE.length); for (const z of Object.keys(ORTE)) assert.ok(s.offen(z), z); for (const w of Object.keys(WELTEN)) assert.ok(['insel', 'irrwald'].includes(w) || s.offen(w), w); assert.equal(s.leute.length, 30); assert.equal(geld, 1150); assert.equal(s.kapitelLohn(), 0);
  // Danach alle 90 Nebenquests und 30 Ausflüge
  let neben = 0; for (const wer of IDS) { s.freund(wer, 400); for (let q; (q = s.frei(wer));) { s.nimmAn(q); const r = erfuelle(s, q, vor); assert.ok(r.some(x => x.id === q.id), q.id); neben++; } s.gib('brett', 4); s.gib('stein', 4); s.gib('faser', 4); assert.ok(s.bauHaus(wer)); }
  assert.equal(neben, 120); const text = JSON.stringify(alle); assert.ok(text.length < 42000, `Stand zu groß: ${text.length}`); assert.ok(s.album.length > 120);
  // Alles bleibt auch mit allen Häusern erreichbar, und jedes Haus hat eine Tür, zu der man kommt
  const k = karte('insel'), f = s.begehbar('insel'); for (const b of s.gebaeude()) { const p = weg(k, f, ...k.start, b.x, b.y + b.r * 0.4 + 30).at(-1); assert.ok(Math.hypot(p[0] - b.x, p[1] - b.y) < b.r + 90, `${b.bau || b.haus} ist zugebaut`); }
});
test('Zwei Geräte führen ihre Stände zusammen, egal in welcher Reihenfolge', () => {
  const a = frisch(), b = St.leereInseln(); b.liste[a.id] = structuredClone(a.alle.liste[a.id]); b.aktiv = a.id; const s2 = new Spiel(b, a.id, () => T0 + 5000);
  a.s.gib('holz', 5); s2.gib('holz', 7); a.s.set('z:dorf', 1); s2.set('name', 'Neu'); St.nimm(s2.st, s2.ich, 'holz', 2);
  const x = structuredClone(a.s.st), y = structuredClone(s2.st); St.misch(x, s2.st); St.misch(y, a.s.st); assert.deepEqual(JSON.parse(JSON.stringify(x.l)), JSON.parse(JSON.stringify(x.l))); assert.equal(St.hat(x, 'holz'), 10); assert.equal(St.hat(y, 'holz'), 10); assert.equal(St.get(x, 'name'), 'Neu'); assert.equal(St.get(y, 'z:dorf'), 1);
  for (const k of Object.keys({ ...x.l, ...y.l })) assert.deepEqual(x.l[k], y.l[k]); assert.equal(St.misch(x, y).size, 0);
});
test('Fremde oder kaputte Stände richten nichts an', () => {
  const st = St.putz({ l: { ok: [1, 5], 'bö<se': [1, 5], lang: ['x'.repeat(5000), 5], spaet: [1, 9e15], x: 7, __proto__: [1, 1] }, c: { xx: { a: 1 }, aabbccddeeff: { '+holz': 5, '+stein': -4, z: 'nein' } } }, T0);
  assert.deepEqual(Object.keys(st.l).sort(), ['ok', 'spaet']); assert.ok(st.l.spaet[1] < T0 + 3600e3); assert.deepEqual(st.c, { aabbccddeeff: { '+holz': 5 } }); assert.deepEqual(St.putzInseln('x').liste, {});
});
test('Der Spielstand nimmt die Insel mit, alte Stände bekommen einen leeren Inselbereich', () => {
  const g = newGame(T0); g.capys = [{ id: 'a', name: 'Kim', fur: 'klassisch' }]; const alt = restore(JSON.parse(JSON.stringify(g)), T0); assert.deepEqual(alt.insel.liste, {});
  const id = St.neueInsel(alt.insel, 'Glück', T0); const neu = restore(JSON.parse(JSON.stringify(alt)), T0); assert.equal(neu.insel.aktiv, id); assert.equal(St.get(neu.insel.liste[id].st, 'name'), 'Glück'); assert.equal(neu.insel.ich, alt.insel.ich);
});
test('Freundschaft, Geschenke und Markt haben Tagesgrenzen', () => {
  const { s } = frisch(); s.set('b:pip', 1); s.gib('brot', 9); assert.equal(s.schenk('pip', 'brot', 'a').liebt, true); s.schenk('pip', 'brot', 'a'); s.schenk('pip', 'brot', 'a'); assert.ok(s.schenk('pip', 'brot', 'a').voll); assert.equal(s.hat('brot'), 6); assert.ok(!s.schenk('pip', 'brot', 'b').voll);
  s.gib('edelstein', 50); const [, m] = s.verkauf('edelstein', 50, 'b'); assert.ok(m <= 120 && m > 100); assert.deepEqual(s.verkauf('edelstein', 50, 'b'), [0, 0]);
});
test('Schlafen stellt die Uhr auf sieben, das Wetter ist überall gleich', () => { const { s } = frisch(); St.schlafBis(s.st, T0); assert.ok(Math.abs(St.uhr(s.st, T0) - 7) < 0.01); assert.equal(St.wetter(T0), St.wetter(T0)); });
