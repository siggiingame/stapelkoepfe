// Spieler, Matches, eigene Spiele und Einstellungen. Alles bleibt auf dem Gerät.

import { avg } from './games.js';

const KEY = 'dartblick.v1', KEEP = 400;
const EMPTY = () => ({ v: 1, players: [], matches: [], custom: [], set: { voice: 'all', sound: true, input: 'cam', entry: 'one' }, picks: {}, chosen: [], calib: null, live: null });

/** Würfe kurz als Text: Zahl, Faktor und, wenn die Kamera sie sah, die Stelle in mm. */
export const pack = throws => throws.map(d => d.v !== undefined ? `v${d.v}/${d.k}${d.b ? 'b' : ''}` : `${'xsdt'[d.m]}${d.n}${d.x === undefined ? '' : `@${Math.round(d.x)},${Math.round(d.y)}`}`).join(' ');
export const unpack = text => text ? text.split(' ').map(t => { const sum = /^v(\d+)\/(\d)(b?)$/.exec(t); if (sum) return { n: 0, m: 0, v: +sum[1], k: +sum[2], ...(sum[3] && { b: true }) }; const [f, at] = t.split('@'), d = { n: +f.slice(1), m: 'xsdt'.indexOf(f[0]) }; if (at) [d.x, d.y] = at.split(',').map(Number); return d; }) : [];

export class Store {
  constructor(disk = globalThis.localStorage) { this.disk = disk; this.full = false; let d; try { d = JSON.parse(disk.getItem(KEY)); } catch { /* unlesbar */ } this.d = this.check(d) ?? EMPTY(); }
  check(d) { if (!d || typeof d !== 'object' || d.v !== 1 || !Array.isArray(d.players) || !Array.isArray(d.matches)) return null; const e = EMPTY(); const set = { ...e.set, ...d.set }; if (set.voice === true) set.voice = 'all'; return { ...e, ...d, set }; }
  save() {
    try { this.disk.setItem(KEY, JSON.stringify(this.d)); this.full = false; }
    catch { // Speicher voll: Die ältesten Trefferbilder gehen zuerst, die Zahlen bleiben.
      for (const m of this.d.matches) if (m.throws) { m.throws = ''; try { this.disk.setItem(KEY, JSON.stringify(this.d)); return; } catch { /* weiter */ } } this.full = true;
    }
  }
  id() { return Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36).padStart(2, '0'); }

  addPlayer(name) { name = name.trim().slice(0, 16); if (!name) return null; const old = this.d.players.find(p => p.name.toLowerCase() === name.toLowerCase()); if (old) { delete old.gone; this.save(); return old; } const p = { id: this.id(), name }; this.d.players.push(p); this.save(); return p; }
  player(id) { return this.d.players.find(p => p.id === id); }

  /** Legt ein Match ab. S ist der Spielstand, ids die Spieler, throws alle Würfe. */
  addMatch(S, ids, throws, at = Date.now()) {
    const m = { id: this.id(), at, name: S.cfg.name, game: S.cfg.game, average: S.cfg.average, ids, win: S.winner === 'draw' || S.winner === null || S.p.length < 2 ? null : ids[S.winner], done: S.winner !== null, throws: pack(throws),
      sum: S.p.map(p => ({ d: p.thrown, s: p.scored + (p.i === S.turn && S.winner === null ? S.darts.reduce((a, d) => a + d.points, 0) : 0), f: p.first, a: p.n180, b: p.n140, c: p.n100, t: p.tries, o: p.outs, h: p.high, best: p.best })) };
    // Wer welchen Wurf hatte, steht nicht im Text. Darum die Reihenfolge mit ablegen.
    m.who = S.who.join(''); this.d.matches.push(m); for (const x of this.d.matches.slice(0, -KEEP)) { x.throws = ''; x.who = ''; } this.save(); return m;
  }
  dropMatch(id) { this.d.matches = this.d.matches.filter(m => m.id !== id); this.save(); }

  /** Gesamtwerte eines Spielers. In den Schnitt gehen nur Spiele ein, in denen jeder Punkt zählt. */
  stats(id, { game = null } = {}) {
    const T = { d: 0, s: 0, f: [0, 0], a: 0, b: 0, c: 0, t: 0, o: 0, h: 0, best: 0, games: 0, wins: 0, versus: 0, topAvg: 0, list: [], hits: [] };
    for (const m of this.d.matches) {
      const i = m.ids.indexOf(id); if (i < 0 || (game && m.game !== game)) continue; const x = m.sum[i];
      T.games++; if (m.done && m.ids.length > 1) { T.versus++; if (m.win === id) T.wins++; }
      if (m.average) { T.d += x.d; T.s += x.s; T.a += x.a; T.b += x.b; T.c += x.c; T.best = Math.max(T.best, x.best); if (m.game !== 'high') { T.f[0] += x.f[0]; T.f[1] += x.f[1]; } T.t += x.t; T.o += x.o; T.h = Math.max(T.h, x.h); if (m.done && x.d >= 9) T.topAvg = Math.max(T.topAvg, avg(x.s, x.d)); }
      T.list.push({ m, avg: m.average ? avg(x.s, x.d) : null });
      if (m.throws) unpack(m.throws).forEach((d, k) => { if (+m.who[k] === i && d.x !== undefined) T.hits.push(d); });
    }
    T.avg = avg(T.s, T.d); T.first = avg(...T.f); T.hits = T.hits.slice(-400); T.list.reverse(); return T;
  }

  backup() { const { live, calib, ...d } = this.d; return JSON.stringify(d); }
  /** Spielt eine Sicherung ein. false, wenn es keine ist. */
  restore(text) { let d; try { d = this.check(JSON.parse(text)); } catch { return false; } if (!d) return false; this.d = { ...d, live: null, calib: this.d.calib }; this.save(); return true; }
}
