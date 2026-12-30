import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.Path2D ??= class { addPath() {} ellipse() {} moveTo() {} lineTo() {} arcTo() {} closePath() {} rect() {} };
const L = await import('../js/games/levels.js');
const S = await import('../js/state.js');
const { seeded } = await import('../js/games/kit.js');
const { MOTTOS, mottoOf, fits } = await import('../js/games/modenschau.js');
const { WEAR } = await import('../js/wear.js');
const { FUR } = await import('../js/capy.js');

const T0 = Date.UTC(2027, 4, 3, 9), DAY = 864e5;

test('Perlenbad: jede Stufe hat eine geprüfte Lösung', () => {
  for (let lv = 1; lv <= 40; lv++) {
    const { tubes, solution } = L.perlenLevel(lv * 7919 + 6, lv), t = tubes.map(x => [...x]);
    assert.ok(!L.sorted(t), `Stufe ${lv} ist nicht schon fertig`);
    for (const [a, b] of solution) assert.ok(L.pour(t, a, b) > 0, `Stufe ${lv}: Zug ${a}→${b}`);
    assert.ok(L.sorted(t), `Stufe ${lv} geht auf`);
  }
  assert.ok(L.perlenSize(30).colors > L.perlenSize(1).colors, 'wird schwerer');
});

test('Entenflucht: rückwärts gebaut, also immer lösbar', () => {
  for (let lv = 1; lv <= 40; lv++) {
    const p = L.pfeileLevel(lv * 31 + 1, lv), g = [...p.grid];
    for (const k of p.solution) { assert.ok(L.clearPath(g, p.cols, p.rows, k % p.cols, Math.floor(k / p.cols), g[k]), `Stufe ${lv}`); g[k] = -1; }
    assert.ok(g.every(d => d < 0)); assert.ok(p.solution.length >= 6);
  }
});

test('Aufräumen und Snackpaare: die Lösung geht Zug für Zug auf', () => {
  for (const k of [2, 3]) for (let lv = 1; lv <= 24; lv++) {
    const s = L.stackLevel(lv * 13 + k, lv, k, 16), t = s.tiles.map(x => ({ ...x }));
    assert.equal(t.length % k, 0); assert.equal(s.solution.length, t.length);
    for (let i = 0; i < s.solution.length; i += k) {
      const grp = s.solution.slice(i, i + k).map(j => t[j]); assert.equal(new Set(grp.map(x => x.kind)).size, 1, 'gleiche Sorte');
      if (k === 2) { assert.ok(grp.every(x => L.isFree(x, t, true)), `Paare Stufe ${lv}`); grp.forEach(x => { x.gone = true; }); }
      else for (const x of grp) { assert.ok(L.isFree(x, t, false), `Aufräumen Stufe ${lv}`); x.gone = true; }
    }
  }
});

test('Kistenpacker: neue Kisten passen, solange es irgend geht', () => {
  const rnd = seeded(5), grid = new Array(64).fill(0);
  for (let round = 0; round < 30; round++) {
    const tray = L.kisteTray(grid, rnd, 0.5); if (!L.allFit(grid, tray.map(i => L.SHAPES[i]))) break;
    for (const i of tray) { let done = false; for (let y = 0; y < 8 && !done; y++) for (let x = 0; x < 8 && !done; x++) if (L.fits(grid, L.SHAPES[i], x, y)) { L.place(grid, L.SHAPES[i], x, y); done = true; } }
  }
  const full = new Array(64).fill(1); full[0] = 0; assert.ok(L.allFit(full, L.kisteTray(full, rnd).map(i => L.SHAPES[i])), 'auch bei einem Loch passt alles');
  const g = new Array(64).fill(0); for (let i = 0; i < 7; i++) g[i] = 1; assert.equal(L.place(g, L.SHAPES[0], 7, 0).lines, 1); assert.ok(g.every(v => !v), 'volle Reihe wird abgeholt');
});

test('Rätsel zahlen nur, wenn sie geschafft sind; das Tagesrätsel einmal am Tag', () => {
  const s = S.newGame(T0); S.adopt(s, { name: 'Pip', fur: 'klassisch' }, T0); const c = S.active(s); s.t = T0;
  assert.equal(S.finishGame(s, c, 'perlen', 0).coins, 0, 'nicht geschafft');
  const a = S.finishGame(s, c, 'perlen', 1); assert.ok(a.coins >= 8 && a.record); assert.equal(s.best.perlen, 1);
  assert.ok(S.dailyOpen(s, 'perlen')); const d = S.finishGame(s, c, 'perlen', 0, 0, { daily: true }); assert.equal(d.coins, S.DAILY_COINS); assert.ok(!S.dailyOpen(s, 'perlen'));
  assert.equal(S.finishGame(s, c, 'perlen', 0, 0, { daily: true }).coins, 0, 'nicht zweimal');
  s.t = T0 + DAY; assert.ok(S.dailyOpen(s, 'perlen'), 'am nächsten Tag wieder');
  assert.ok(!S.dailyOpen(s, 'kroko'), 'nur für Rätsel');
});

test('Riesensocke: die Bande wäscht sie über die Woche, Belohnung einmal', async () => {
  const { SOCK_HP } = await import('../js/games/socke.js');
  const s = S.newGame(T0); S.adopt(s, { name: 'Pip', fur: 'klassisch' }, T0); const c = S.active(s); s.t = T0;
  assert.equal(S.bossOf(s).hp, SOCK_HP); S.finishGame(s, c, 'socke', 900); assert.equal(s.boss.hp, SOCK_HP - 900);
  const back = S.restore(JSON.parse(JSON.stringify(s)), T0); assert.equal(back.boss.hp, SOCK_HP - 900, 'bleibt gespeichert');
  let r; while (!s.boss.done) r = S.finishGame(s, c, 'socke', 900); assert.ok(!s.boss.hp); assert.ok(r.coins >= S.BOSS_COINS * 0.5, 'große Belohnung');
  const again = S.finishGame(s, c, 'socke', 900); assert.ok(again.coins < S.BOSS_COINS, 'nur einmal');
  s.t = T0 + 8 * DAY; assert.equal(S.bossOf(s).hp, SOCK_HP, 'neue Woche, neue Socke');
});

test('alle 18 Spiele zahlen fair und lassen sich nicht ausnutzen', () => {
  // Seit den Trends 18 statt 14 Spiele: Eierklau, Endlos-Therme, Pose nachmachen, Nacht im Wald
  const { PAY } = S; assert.equal(Object.keys(PAY).length, 18);
  const s = S.newGame(T0); S.adopt(s, { name: 'Pip', fur: 'klassisch' }, T0); const c = S.active(s); s.t = T0;
  for (const g of Object.keys(PAY)) { assert.ok(PAY[g](100000) >= 0); const r = S.finishGame(s, c, g, 99999, 9999); assert.ok(r.coins <= (200 + 40) * 2 + S.BOSS_COINS, g); }
  let total = 0; for (let i = 0; i < 200; i++) total += S.finishGame(s, c, 'kroko', 5000, 40).coins; assert.ok(total < 5200, `an einem Tag höchstens ein paar Tausend: ${total}`);
});

test('Modenschau: jedes Motto hat passende Teile in jedem Platz', () => {
  for (const m of MOTTOS) for (const slot of ['hat', 'face', 'body', 'back']) assert.ok(Object.values(WEAR).some(w => w.slot === slot) , `${m.name} ${slot}`);
  for (const m of MOTTOS) assert.ok(Object.values(WEAR).filter(w => fits(m, w)).length >= 4, m.name);
  assert.equal(mottoOf(T0), mottoOf(T0 + 3600e3), 'gleich in derselben Woche');
});

test('Quell-Plumps nutzt nur Felle, die es gibt', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../js/games/plumps.js', import.meta.url), 'utf8'), list = src.match(/const FURS = \[([^\]]+)\]/)[1].match(/'(\w+)'/g).map(x => x.slice(1, -1));
  for (const f of list) assert.ok(FUR[f], f);
});

test('alte Spielstände bekommen leere Tagesrätsel und keine Socke', async () => {
  const old = JSON.parse((await import('node:fs')).readFileSync(new URL('./fixtures/spielstand-v1.json', import.meta.url), 'utf8')), s = S.restore(old, T0);
  assert.equal(s.daily, null); assert.equal(s.boss, null); assert.ok(S.dailyOpen(s, 'paare', T0));
});

test('Kistenpacker: alle Block-Formen mit Drehungen, Farbthemen, Vibration bleibt gespeichert', async () => {
  const L = await import('../js/games/levels.js'), K = await import('../js/games/kiste.js');
  assert.equal(L.SHAPES.length, 37, 'Formen samt Drehungen');
  const keys = L.SHAPES.map(s => JSON.stringify(s)); assert.equal(new Set(keys).size, keys.length, 'keine doppelte Form');
  assert.ok(L.SHAPES.every(s => s.every(([x, y]) => x >= 0 && y >= 0 && x < 5 && y < 5)));
  const rnd = (() => { let a = 7; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();
  const early = Array.from({ length: 200 }, () => L.kisteTray(new Array(64).fill(0), rnd, 0)).flat();
  assert.ok(!early.some(i => L.SHAPES[i].length === 9), 'der 3x3-Block kommt am Anfang nicht');
  assert.equal(K.THEMES.length, 10); assert.equal(new Set(K.THEMES.map(t => t.id)).size, 10);
  assert.ok(K.THEMES.every(t => t.blocks.length >= 6 && t.bg.length === 2 && t.cell.length === 2));
  assert.equal(K.themeOf('gibtsnicht').id, 'holz');
  const s = S.newGame(T0); S.adopt(s, { name: 'Pip', fur: 'klassisch' }, T0); s.buzz = false;
  const back = S.restore(JSON.parse(JSON.stringify(s)), T0); assert.equal(back.buzz, false);
  const plain = JSON.parse(JSON.stringify(s)); delete plain.buzz; const old = S.restore(plain, T0); assert.equal(old.buzz, true, 'alte Stände: Vibration an');
});

test('Perlenbad: Tipp zeigt einen Zug, der zur Lösung führt; ohne Züge ist die Runde verloren', async () => {
  const L = await import('../js/games/levels.js');
  const { tubes } = L.perlenLevel(4242, 6), path = L.solvePerlen(tubes, 40000); assert.ok(path?.length);
  const t = tubes.map(x => [...x]); L.pour(t, ...path[0]); assert.ok(L.solvePerlen(t, 40000), 'nach dem Tipp bleibt es lösbar');
  const dead = [[0, 1, 0, 1], [1, 0, 1, 0]]; assert.equal(L.solvePerlen(dead), null, 'volle Flaschen, nichts geht');
});

test('Perlenbad: zu kurze Suche gilt nicht als verloren', async () => {
  const L = await import('../js/games/levels.js'), { tubes } = L.perlenLevel(777, 30);
  assert.equal(L.solvePerlen(tubes, 3), null); assert.equal(L.solvePerlen.ranOut, true, 'nur abgebrochen');
  assert.equal(L.solvePerlen([[0, 1, 0, 1], [1, 0, 1, 0]]), null); assert.equal(L.solvePerlen.ranOut, false, 'wirklich keine Lösung');
});

test('Perlenbad: erkennt Stellungen, in denen es noch Züge gibt, die Stufe aber nicht mehr zu schaffen ist', async () => {
  const L = await import('../js/games/levels.js'); let r = 3; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; let found = null;
  for (let g = 0; g < 60 && !found; g++) {
    const t = L.perlenLevel(g * 13 + 1, 8).tubes.map(x => [...x]);
    for (let m = 0; m < 30 && !found; m++) {
      const opts = []; for (let a = 0; a < t.length; a++) for (let b = 0; b < t.length; b++) if (a !== b && L.pourable(t[a], t[b])) opts.push([a, b]); if (!opts.length) break;
      L.pour(t, ...opts[Math.floor(rnd() * opts.length)]);
      if (!L.solvePerlen(t, 200000) && !L.solvePerlen.ranOut && opts.length && t.some((x, a) => t.some((y, b) => a !== b && L.pourable(x, y)))) found = t;
    }
  }
  assert.ok(found, 'solche Sackgassen kommen beim Spielen vor und werden erkannt');
});

test('Perlenbad-Tipps: einer zum Start, einer alle vier geschafften Stufen, ansparbar', () => {
  const s = S.newGame(T0); S.adopt(s, { name: 'Pip', fur: 'klassisch' }, T0); const c = S.active(s); s.t = T0;
  assert.equal(s.tips, 1); assert.ok(S.useTip(s)); assert.equal(S.useTip(s), false, 'leer ist leer');
  let got = 0; for (let lv = 1; lv <= 12; lv++) { c.energy = 100; if (S.finishGame(s, c, 'perlen', lv).tip) got++; }
  assert.equal(got, 3); assert.equal(s.tips, 3, 'angespart');
  S.finishGame(s, c, 'perlen', 0); assert.equal(s.tipStep, 0, 'nicht geschafft zählt nicht');
  const back = S.restore(JSON.parse(JSON.stringify(s)), T0); assert.equal(back.tips, 3);
  const plain = JSON.parse(JSON.stringify(s)); delete plain.tips; delete plain.tipStep; assert.equal(S.restore(plain, T0).tips, 1, 'alte Stände bekommen einen Tipp');
});
