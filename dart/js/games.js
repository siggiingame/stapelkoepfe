// Alle Spiele und ihre Regeln, ohne Oberfläche.
//
// Ein Match ist nur eine Liste von Würfen. Der Spielstand wird daraus jedes Mal neu berechnet.
// Darum lässt sich jeder Wurf nachträglich ändern oder zurücknehmen.
//
// Ein Wurf ist ein Pfeil {n, m} oder die Summe einer ganzen Aufnahme {n: 0, m: 0, v: Punkte, k: Pfeile, b: überworfen}.

import { ORDER } from './vision/board.js';

export const val = d => d.v ?? d.n * d.m;
const shots = d => d.k ?? 1;
/** Summen, die mit drei Pfeilen möglich sind. */
export const possible = v => Number.isInteger(v) && v >= 0 && v <= 180 && ![163, 166, 169, 172, 173, 175, 176, 178, 179].includes(v);
/** Reicht bei diesem Spiel die Summe, oder kommt es auf jeden Pfeil an? */
export const sumWorks = c => c.rule === 'x01' || c.rule === 'knockout' || (c.rule === 'collect' && !c.only?.length);
export const label = d => d.v !== undefined ? String(d.v) : !d.n ? '0' : d.n === 25 ? (d.m === 2 ? 'Bull' : '25') : `${['', '', 'D', 'T'][d.m]}${d.n}`;
/** Ziele als Text: „20“ = jede 20, „D16“ = Doppel 16, „T“ = irgendein Triple, „Bull“ = 25 oder 50. */
export function parseTarget(t) {
  const m = /^([DT]?)(\d*)$/.exec(t); if (t === 'Bull') return { n: 25, m: 0 }; if (t === 'DBull') return { n: 25, m: 2 };
  return m ? { n: +m[2] || 0, m: m[1] === 'D' ? 2 : m[1] === 'T' ? 3 : 0 } : { n: 0, m: 0 };
}
export const targetName = t => t === 'D' ? 'Alle Doppel' : t === 'T' ? 'Alle Triple' : t === 'DBull' ? 'Bull (50)' : t;
export const matches = (t, d) => { const g = parseTarget(t); return d.n > 0 && (!g.n || g.n === d.n) && (!g.m || g.m === d.m); };
const run = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String(a + i));
const pick = (key, name, choices, value) => ({ key, name, choices, value });
const yes = (key, name, value) => pick(key, name, [[true, 'Ja'], [false, 'Nein']], value);
const nums = (...v) => v.map(x => [x, String(x)]);

/* ---------- Checkouts ---------- */

const FAV = [20, 16, 18, 12, 10, 8, 4, 14, 6, 2, 19, 17, 15, 13, 11, 9, 7, 5, 3, 1];
const SINGLES = [...Array.from({ length: 20 }, (_, i) => ({ n: 20 - i, m: 1 })), { n: 25, m: 1 }], TRIPLES = Array.from({ length: 20 }, (_, i) => ({ n: 20 - i, m: 3 })), DOUBLES = [...FAV.map(n => ({ n, m: 2 })), { n: 25, m: 2 }];
const enders = out => out === 'double' ? DOUBLES : out === 'master' ? [...DOUBLES, ...TRIPLES] : [...SINGLES, ...DOUBLES, ...TRIPLES];
const ways = new Map();
/** Weg zum Ausmachen mit höchstens `left` Pfeilen, oder null. */
export function checkout(rest, left = 3, out = 'double') {
  if (rest < 1 || rest > 180 || left < 1) return null;
  const key = `${rest}|${left}|${out}`; if (ways.has(key)) return ways.get(key);
  let best = null, cost = Infinity;
  const price = d => d.m === 3 ? 3 + (20 - d.n) * 0.35 : d.m === 2 ? (d.n === 25 ? 9 : 4) : d.n === 25 ? 4 : 1;
  enders(out).forEach((d, i) => { if (val(d) !== rest) return; const c = out === 'single' && d.m === 1 ? 0.5 : (d.n === 25 ? 7 : 1.2 + FAV.indexOf(d.n) * 0.22) + (d.m === 3 ? 2 : 0); if (c < cost) { cost = c; best = [d]; } });
  if (left > 1) for (const d of [...TRIPLES, ...SINGLES, { n: 25, m: 2 }]) {
    if (val(d) >= rest) continue; const next = checkout(rest - val(d), left - 1, out); if (!next) continue;
    const c = 4 + price(d) + ways.get(`${rest - val(d)}|${left - 1}|${out}`).cost; if (c < cost) { cost = c; best = [d, ...next]; }
  }
  if (best) best.cost = cost; ways.set(key, best); return best;
}

/* ---------- Spiele ---------- */

const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const top = (S, get) => { const best = Math.max(...S.p.map(get)), w = S.p.filter(p => get(p) === best); return w.length === 1 ? w[0].i : 'draw'; };
const roundsOver = (S, rounds) => S.p.every(p => p.visits >= rounds);

/** Runterzählen: 301, 501 und Verwandte. Auch die Grundlage für eigene Spiele. */
const x01 = {
  start: (p, c) => { p.rest = c.start; p.open = c.in === 'straight'; p.legs ??= 0; p.sets ??= 0; },
  dart(S, p, d, c) {
    if (!p.open) { if (d.m === 2 || (c.in === 'master' && d.m === 3)) p.open = true; else return { points: 0 }; }
    const r = p.rest - val(d), need = c.out !== 'single';
    if (r === 0 && (!need || d.m === 2 || (c.out === 'master' && d.m === 3))) { p.rest = 0; return { points: val(d), leg: true }; }
    if (r < 0 || r === 0 || (need && r === 1)) return { bust: true };
    p.rest = r; return { points: val(d) };
  },
  total(S, p, d, c) {
    if (d.b) return { bust: true }; if (!d.v) return { points: 0 }; const r = p.rest - d.v;
    if (r === 0 && checkout(p.rest, d.k, c.out)) { p.open = true; p.rest = 0; return { points: d.v, leg: true }; }
    if (r <= 0 || (c.out !== 'single' && r === 1)) return { bust: true };
    p.open = true; p.rest = r; return { points: d.v };
  },
  save: p => ({ rest: p.rest, open: p.open }),
  main: p => p.rest, sub: (p, c) => c.legs > 1 || c.sets > 1 ? (c.sets > 1 ? `Sätze ${p.sets} · Legs ${p.legs}` : `Legs ${p.legs}`) : '',
  hint(S, p, c) { if (!p.open) return c.in === 'double' ? 'Erst ein Doppel treffen' : 'Erst Doppel oder Triple treffen'; const w = checkout(p.rest, 3 - S.darts.length, c.out); return w ? w.map(label).join('  ') : ''; },
};

const cricket = {
  start: (p, c) => { p.marks = Object.fromEntries(c.fields.map(f => [f, 0])); p.score = 0; },
  dart(S, p, d, c) {
    if (!(d.n in p.marks)) return { points: 0 };
    let got = 0, hits = 0;
    for (let i = 0; i < d.m; i++) {
      if (p.marks[d.n] < 3) { p.marks[d.n]++; hits++; continue; }
      const open = S.p.filter(o => o !== p && o.marks[d.n] < 3); if (!open.length || c.mode === 'plain') continue;
      hits++; if (c.mode === 'cut') open.forEach(o => { o.score += d.n; }); else { p.score += d.n; got += d.n; }
    }
    p.hits = (p.hits ?? 0) + hits;
    if (Object.values(p.marks).every(v => v >= 3) && S.p.every(o => c.mode === 'cut' ? o.score >= p.score : o.score <= p.score)) return { points: got, win: true };
    return { points: got };
  },
  main: (p, c) => c.mode === 'plain' ? Object.values(p.marks).reduce((a, b) => a + b, 0) : p.score, sub: p => `${(3 * (p.hits ?? 0) / Math.max(1, p.thrown)).toFixed(1).replace('.', ',')} Treffer je Aufnahme`,
  hint: () => '', low: c => c.mode === 'cut',
};

/** Ziele der Reihe nach. Grundlage für „Rund um die Uhr“ und eigene Spiele. */
const race = {
  start: p => { p.at = 0; p.done = 0; },
  dart(S, p, d, c) {
    const t = c.list[p.at]; if (!matches(t, d)) return { points: 0 };
    p.hits = (p.hits ?? 0) + 1;
    if (++p.done >= (c.need || 1)) { p.done = 0; p.at += c.fast && !parseTarget(t).m && d.n !== 25 ? d.m : 1; }
    p.at = Math.min(p.at, c.list.length);
    return { points: 1, win: p.at >= c.list.length, hit: true };
  },
  main: (p, c) => p.at >= c.list.length ? '✓' : targetName(c.list[p.at]), sub: (p, c) => `${Math.min(p.at, c.list.length)} von ${c.list.length} geschafft`,
  hint: (S, p, c) => c.need > 1 ? `Noch ${c.need - p.done} Treffer` : '', rank: p => p.at,
};

/** Pro Runde ein Ziel, Punkte sammeln. miss: was passiert, wenn alle drei Pfeile daneben gehen. */
const rounds = {
  start: (p, c) => { p.score = c.from ?? 0; p.out = false; },
  begin: p => { p.hitNow = 0; p.kinds = 0; },
  dart(S, p, d, c) {
    const t = c.list[p.visits]; if (!matches(t, d)) return { points: 0 };
    p.hits = (p.hits ?? 0) + 1; p.hitNow++; p.kinds |= 1 << d.m;
    p.score += val(d);
    if (c.shanghai && p.kinds === 14) return { points: val(d), win: true, note: 'Shanghai!' };
    return { points: val(d), hit: true };
  },
  finish(S, p, c, t) { if (!p.hitNow) { if (c.miss === 'half') p.score = Math.floor(p.score / 2); if (c.miss === 'minus') { p.score -= val({ n: parseTarget(t).n, m: parseTarget(t).m || 1 }); if (p.score < 0) p.out = true; } } },
  over: (S, c) => S.p.every(p => p.visits >= c.list.length || p.out) ? top(S, p => p.out ? -1 : p.score) : null,
  main: p => p.score, sub: (p, c) => p.out ? 'Ausgeschieden' : p.visits < c.list.length ? `Ziel: ${targetName(c.list[p.visits])}` : 'Fertig',
  hint: (S, p, c) => c.miss === 'half' ? 'Kein Treffer halbiert die Punkte' : '',
};

const collect = {
  start: p => { p.score = 0; },
  dart(S, p, d, c) { const ok = !c.only?.length || c.only.some(t => matches(t, d)), v = ok ? val(d) : 0; p.score += v; return { points: v, win: !!c.goal && p.score >= c.goal }; },
  total: (S, p, d, c) => collect.dart(S, p, d, c),
  over: (S, c) => c.rounds && roundsOver(S, c.rounds) ? top(S, p => p.score) : null,
  main: p => p.score, sub: (p, c) => c.rounds ? `Runde ${Math.min(p.visits + 1, c.rounds)} von ${c.rounds}` : c.goal ? `Ziel ${c.goal}` : '',
  hint: (S, p, c) => c.goal ? `Noch ${Math.max(0, c.goal - p.score)}` : c.only?.length ? `Es zählen: ${c.only.map(targetName).join(', ')}` : '',
};

const knockout = {
  start: p => { p.score = 0; },
  dart(S, p, d, c) {
    const next = p.score + val(d); if (next > c.start) return { bust: true };
    p.score = next; const hit = S.p.find(o => o !== p && o.score === next && next > 0); if (hit) hit.score = 0;
    return { points: val(d), win: next === c.start, note: hit ? `${hit.name} fliegt auf 0` : '' };
  },
  total: (S, p, d, c) => d.b ? { bust: true } : knockout.dart(S, p, d, c),
  save: p => ({ score: p.score }), main: p => p.score, sub: (p, c) => `Noch ${c.start - p.score}`, hint: () => 'Triff die Punktzahl eines anderen und schick ihn auf 0',
};

const killer = {
  start(p, c, S) { p.lives = c.lives; p.killer = false; const s = [...S.cfg.seed]; p.num = s[p.i % s.length]; },
  dart(S, p, d) {
    if (d.m !== 2) return { points: 0 };
    if (d.n === p.num) { if (p.killer) return { points: 0 }; p.killer = true; return { points: 0, hit: true, note: `${p.name} ist Killer` }; }
    if (!p.killer) return { points: 0 };
    const o = S.p.find(q => q.num === d.n && q.lives > 0); if (!o) return { points: 0 };
    o.lives--; if (!o.lives) o.out = true; p.hits = (p.hits ?? 0) + 1;
    return { points: 0, hit: true, note: o.lives ? `${o.name} verliert ein Leben` : `${o.name} ist raus`, win: S.p.filter(q => q.lives > 0).length === 1 };
  },
  main: p => '♥'.repeat(p.lives) || 'raus', sub: p => `Doppel ${p.num}${p.killer ? ' · Killer' : ''}`, hint: (S, p) => p.killer ? 'Triff die Doppel der anderen' : `Triff Doppel ${p.num}, um Killer zu werden`, rank: p => p.lives,
};

const RULES = { x01, cricket, race, rounds, collect, knockout, killer };
const legs = pick('legs', 'Legs zum Sieg', nums(1, 2, 3, 4, 5, 6, 7), 1);

export const GAMES = [
  { id: 'x01', name: '501', text: 'Von 501 auf genau 0, der Klassiker', rule: 'x01', average: true, options: [pick('start', 'Punkte', nums(101, 170, 301, 501, 701, 1001), 501), pick('out', 'Ende mit', [['double', 'Doppel'], ['single', 'Beliebig'], ['master', 'Doppel/Triple']], 'double'), pick('in', 'Start mit', [['straight', 'Beliebig'], ['double', 'Doppel'], ['master', 'Doppel/Triple']], 'straight'), legs, pick('sets', 'Sätze zum Sieg', nums(1, 2, 3, 4, 5), 1)] },
  { id: 'cricket', name: 'Cricket', text: '15 bis 20 und Bull dreimal treffen', rule: 'cricket', fix: { fields: [20, 19, 18, 17, 16, 15, 25] }, options: [pick('mode', 'Punkte', [['score', 'Für dich'], ['cut', 'Für die Gegner'], ['plain', 'Keine']], 'score')] },
  { id: 'clock', name: 'Rund um die Uhr', text: 'Von 1 bis 20 und dann ins Bull', rule: 'race', options: [pick('hit', 'Es zählen', [['', 'Alle Felder'], ['D', 'Nur Doppel'], ['T', 'Nur Triple']], ''), yes('fast', 'Doppel und Triple springen weiter', false)], build: c => ({ list: [...run(1, 20).map(n => c.hit + n), c.hit === 'D' ? 'DBull' : 'Bull'], fast: c.fast && !c.hit }) },
  { id: 'high', name: 'Highscore', text: 'So viele Punkte wie möglich', rule: 'collect', average: true, options: [pick('rounds', 'Runden', nums(3, 5, 7, 10, 15, 20), 7)] },
  { id: 'shanghai', name: 'Shanghai', text: 'Jede Runde eine Zahl, Einfach, Doppel und Triple gewinnt sofort', rule: 'rounds', options: [pick('to', 'Runden', nums(7, 10, 20), 7)], build: c => ({ list: run(1, c.to), shanghai: true }) },
  { id: 'half', name: 'Halbieren', text: 'Ziel verfehlt? Dann ist die Hälfte weg', rule: 'rounds', options: [pick('size', 'Länge', [['kurz', 'Kurz'], ['lang', 'Lang']], 'kurz')], build: c => ({ list: c.size === 'lang' ? ['15', '16', 'D', '17', '18', 'T', '19', '20', 'Bull'] : ['20', '16', 'D', '19', 'T', 'Bull'], miss: 'half', from: 40 }) },
  { id: 'bob', name: "Bob's 27", text: 'Doppeltraining, 27 Punkte zum Start', rule: 'rounds', options: [], build: () => ({ list: [...run(1, 20).map(n => `D${n}`), 'DBull'], miss: 'minus', from: 27 }) },
  { id: 'killer', name: 'Killer', text: 'Nimm den anderen die Leben', rule: 'killer', least: 2, options: [pick('lives', 'Leben', nums(2, 3, 4, 5), 3)] },
  { id: 'knock', name: 'Rauswurf', text: 'Genau ankommen und andere auf 0 werfen', rule: 'knockout', least: 2, options: [pick('start', 'Ziel', nums(101, 201, 301, 501), 301)] },
];

/** Vorlagen für eigene Spiele. */
export const KINDS = [
  { id: 'x01', name: 'Runterzählen', text: 'Von einer Zahl auf genau 0' },
  { id: 'race', name: 'Ziele abhaken', text: 'Felder der Reihe nach treffen' },
  { id: 'rounds', name: 'Ziel pro Runde', text: 'Jede Runde ein Feld, Punkte sammeln' },
  { id: 'collect', name: 'Punkte sammeln', text: 'Meiste Punkte nach Runden oder zuerst am Ziel' },
];
/** Macht aus einem selbst gebauten Spiel {id, name, kind, cfg} ein spielbares. */
export function customGame(g) {
  return { id: g.id, name: g.name, text: KINDS.find(k => k.id === g.kind).text, rule: g.kind, average: g.kind === 'x01' || (g.kind === 'collect' && !g.cfg.only?.length), own: true, options: g.kind === 'x01' ? [legs] : [], fix: g.cfg };
}

/** Vollständige Einstellungen für ein Match. */
export function configure(game, chosen = {}, rnd = Math.random) {
  const c = { ...(game.fix ?? {}) }; for (const o of game.options) c[o.key] = o.choices.some(([v]) => v === chosen[o.key]) ? chosen[o.key] : o.value;
  Object.assign(c, game.build?.(c)); if (game.rule === 'x01') { c.legs ??= 1; c.sets ??= 1; c.in ??= 'straight'; c.out ??= 'double'; }
  if (game.rule === 'killer') { const s = [...ORDER]; for (let i = s.length - 1; i; i--) { const j = Math.floor(rnd() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; } c.seed = s; }
  return { rule: game.rule, game: game.id, name: game.id === 'x01' ? String(c.start) : game.name, average: !!game.average, ...c };
}

/* ---------- Ablauf ---------- */

function fresh(cfg, names) {
  const S = { cfg, p: names.map((name, i) => ({ i, name, thrown: 0, scored: 0, visits: 0, n180: 0, n140: 0, n100: 0, best: 0, tries: 0, outs: 0, high: 0, first: [0, 0], raw: 0, legsWon: 0, legVisits: 0 })), turn: 0, starter: 0, darts: [], last: null, winner: null, leg: 1, note: '', count: 0, who: [] };
  for (const p of S.p) RULES[cfg.rule].start(p, cfg, S); begin(S); return S;
}
function begin(S) {
  const R = RULES[S.cfg.rule], p = S.p[S.turn]; S.darts = []; S.before = R.save?.(p); R.begin?.(p);
}
function next(S) {
  for (let k = 0; k < S.p.length; k++) { S.turn = (S.turn + 1) % S.p.length; const p = S.p[S.turn]; if (!p.out && !(p.lives === 0)) break; }
  begin(S);
}
function endVisit(S, bust) {
  const R = RULES[S.cfg.rule], p = S.p[S.turn], points = bust ? 0 : S.darts.reduce((s, d) => s + d.points, 0);
  if (bust) Object.assign(p, S.before);
  const target = S.cfg.list?.[p.visits]; p.visits++; p.scored += points; if (points > p.best) p.best = points;
  if (points === 180) p.n180++; else if (points >= 140) p.n140++; else if (points >= 100) p.n100++;
  S.last = { player: S.turn, darts: S.darts, points, bust, note: S.note, from: S.count - S.darts.length };
  if (p.legVisits++ < 3) { p.first[0] += points; p.first[1] += S.darts.reduce((s, d) => s + shots(d), 0); }
  R.finish?.(S, p, S.cfg, target);
}

function apply(S, d) {
  if (S.winner !== null) return; const sum = d.v !== undefined;
  // Eine Summe gilt immer für eine ganze Aufnahme. Eine angefangene wird vorher abgeschlossen.
  if (sum && S.darts.length) { endVisit(S, false); if (over(S)) return; next(S); }
  const cfg = S.cfg, R = RULES[cfg.rule], p = S.p[S.turn]; S.note = '';
  if (!sum && cfg.rule === 'x01' && p.open && (cfg.out === 'single' ? p.rest <= 60 : cfg.out === 'double' ? p.rest === 50 || (p.rest <= 40 && p.rest % 2 === 0) : checkout(p.rest, 1, cfg.out))) p.tries++;
  const r = sum ? R.total?.(S, p, d, cfg) ?? { points: 0 } : R.dart(S, p, d, cfg), hit = { ...d, points: r.points ?? 0, hit: r.hit };
  S.darts.push(hit); S.count++; S.who.push(S.turn); p.thrown += shots(d); p.raw += val(d); S.note = r.note || '';
  if (r.bust) { endVisit(S, true); if (!over(S)) next(S); return; }
  if (r.leg) {
    const visit = S.darts.reduce((s, x) => s + x.points, 0); endVisit(S, false); if (!sum) p.outs++; // bei Summen ist unbekannt, wie oft auf Doppel gezielt wurde
    p.high = Math.max(p.high, visit); p.legs++; p.legsWon++; S.last.leg = true;
    if (p.legs >= cfg.legs) { p.sets++; S.last.set = cfg.sets > 1; if (p.sets >= cfg.sets) { S.winner = p.i; S.last.win = true; return; } for (const o of S.p) o.legs = 0; }
    for (const o of S.p) { R.start(o, cfg, S); o.legVisits = 0; } S.leg++; S.starter = (S.starter + 1) % S.p.length; S.turn = S.starter; begin(S); return;
  }
  if (r.win) { endVisit(S, false); S.winner = p.i; S.last.win = true; return; }
  if (sum || S.darts.length === 3) { endVisit(S, false); if (!over(S)) next(S); }
}
function over(S) { const w = RULES[S.cfg.rule].over?.(S, S.cfg) ?? null; if (w !== null) { S.winner = w; S.last.win = true; } return w !== null; }

/** Spielstand nach diesen Würfen. */
export function play(cfg, names, throws) { const S = fresh(cfg, names); for (const d of throws) apply(S, d); return S; }

/** Schnitt mit drei Pfeilen. */
export const avg = (points, darts) => darts ? points / darts * 3 : 0;

/** Alles, was die Anzeige über den Stand wissen muss. Wird auch an das zweite Gerät geschickt. */
export function board(S) {
  const c = S.cfg, R = RULES[c.rule];
  return S.p.map(p => ({ name: p.name, main: String(R.main(p, c)), sub: R.sub(p, c), avg: avg(c.average ? p.scored + (p.i === S.turn && S.winner === null ? S.darts.reduce((s, d) => s + d.points, 0) : 0) : p.raw, p.thrown), thrown: p.thrown, out: !!p.out, marks: p.marks, on: S.winner === null && p.i === S.turn }));
}
export const hint = S => S.winner === null ? RULES[S.cfg.rule].hint(S, S.p[S.turn], S.cfg) : '';
/** Reihenfolge am Ende. */
export function ranking(S) {
  const R = RULES[S.cfg.rule], v = p => p.i === S.winner ? Infinity : S.cfg.rule === 'x01' ? p.sets * 1e6 + p.legs * 1e4 - p.rest : R.rank ? R.rank(p, S.cfg) : R.low?.(S.cfg) ? -p.score : p.out ? -1 : p.score;
  return [...S.p].sort((a, b) => v(b) - v(a));
}
