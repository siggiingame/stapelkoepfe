// Eine Partie: führt die Züge aller Mitspieler zusammen und prüft jeden einzelnen. Ohne Oberfläche und ohne Netz.
//
// Jeder Mitspieler schreibt nur sein eigenes Blatt: { c, s, m, q, k, re }.
//   c Prüfzahl seines Geheimnisses, s das Geheimnis, m eigene Züge als [Nummer, Zug, Nummer, Zug …],
//   q aufgegeben, k [[Platz, Nummer] …] wer zu lange weg war, re möchte eine Revanche (1) oder nicht (-1).
// Erst wenn alle Prüfzahlen da sind, deckt jeder sein Geheimnis auf. Zusammen ergeben sie den Würfel und wer anfängt.
// So kann niemand allein bestimmen, was gewürfelt wird, und ein geänderter Zug fällt auf allen Geräten auf.

import { seeded } from '../econ.js';
import { RULES } from './rules.js';

const HEX64 = /^[0-9a-f]{64}$/, MOST = 4000, EPOCH = 1000;
export const blankSheet = () => ({ c: '', s: '', m: [], q: 0, k: [], re: 0 });
/** Prüft ein Blatt, das von draußen kommt. */
export function cleanSheet(raw) {
  if (!raw || typeof raw !== 'object') return null; const x = blankSheet(); if (HEX64.test(raw.c)) x.c = raw.c; if (HEX64.test(raw.s)) x.s = raw.s; x.q = raw.q ? 1 : 0; x.re = raw.re === 1 ? 1 : raw.re === -1 ? -1 : 0;
  if (Array.isArray(raw.m) && raw.m.length <= MOST && raw.m.length % 2 === 0 && raw.m.every((v, i) => i % 2 ? v === 'w' || Number.isInteger(v) && v >= 0 && v < 9 : Number.isInteger(v) && v >= 0 && (i === 0 || v > raw.m[i - 2]))) x.m = [...raw.m]; else if (raw.m?.length) return null;
  if (Array.isArray(raw.k)) x.k = raw.k.slice(0, 4).filter(p => Array.isArray(p) && p.every(Number.isInteger)).map(p => [p[0], p[1]]); return x;
}

export class Table {
  /** `turnBy`: Bei einer Revanche rückt der Anfang um so viele Plätze weiter. `first` steht dann schon fest. */
  constructor({ game, n, first = null }) { Object.assign(this, { rules: RULES[game], game, n, first }); this.sheets = Array.from({ length: n }, blankSheet); this.at = Array(n).fill(0); this.st = null; this.seed = ''; this.bad = -1; this.forfeit = this.dead = false; }
  get ready() { return !!this.st; }
  get over() { return !!this.st?.over || this.bad >= 0 || this.dead; }
  /** Der Würfel für den soundsovielten Wurf, auf allen Geräten gleich. */
  dice = i => 1 + Math.floor(seeded(`${this.seed}|wurf|${i}`)() * 6);

  /**
   * Übernimmt ein Blatt. Es darf nur länger werden: Wer einen alten Zug ändert, wird nicht übernommen.
   * `proof(s)` liefert die Prüfzahl eines Geheimnisses. Liefert true, wenn etwas Neues dabei war.
   */
  take(seat, sheet, proof) {
    const old = this.sheets[seat], x = sheet; if (!x || old.c && x.c !== old.c || old.s && x.s !== old.s || x.m.length < old.m.length || old.m.some((v, i) => x.m[i] !== v)) return false;
    if (x.s && !old.s && proof && proof !== x.c) { this.bad = seat; return true; } if (old.q) x.q = 1; for (const k of old.k) if (!x.k.some(q => q[0] === k[0] && q[1] === k[1])) x.k.push(k);
    const fresh = JSON.stringify(old) !== JSON.stringify(x); this.sheets[seat] = x; return fresh;
  }
  /** Alle Prüfzahlen da? Dann darf das eigene Geheimnis auf den Tisch. */
  get sealed() { return this.sheets.every(x => x.c); }

  /** Alle Abmeldungen, die andere aufgeschrieben haben. Sich selbst abmelden geht nur mit q. */
  get cuts() { return this.sheets.flatMap((o, t) => o.k.filter(([s]) => s !== t)); }
  begin() { this.st = this.rules.start(this.n, this.first); this.at.fill(0); this.jump = 0; this.forfeit = false; }
  /**
   * Spielt so weit, wie Züge da sind. `each(st)` wird nach jedem Zug gerufen.
   *
   * Eine Abmeldung gilt immer vor dem Zug mit derselben Nummer. Danach springt die Zugnummer auf den nächsten Tausender.
   * Züge, die jemand noch ohne die Abmeldung gemacht hat, haben kleinere Nummern und fallen weg. Kommt eine Abmeldung
   * erst später an, wird von vorn gerechnet. So steht es überall gleich, egal in welcher Reihenfolge die Blätter eintreffen.
   */
  run(each) {
    if (this.bad >= 0) return; if (!this.st) {
      if (!this.sheets.every(x => x.s)) { if (this.sheets.some(x => x.q)) this.dead = true; return; }
      this.seed = this.sheets.map(x => x.s).join('|'); if (this.first === null) this.first = Math.floor(seeded(`${this.seed}|anfang`)() * this.n); this.begin(); this.cutKey = JSON.stringify(this.cuts);
    }
    if (this.st.over) return; const key = JSON.stringify(this.cuts);
    if (key !== this.cutKey) { this.cutKey = key; const { ply, out } = this.st; this.begin(); this.advance(); const { st } = this; if (st.ply !== ply || st.out.length !== out.length) { st.ev = st.out.filter(s => !out.includes(s)).map(seat => ({ k: 'weg', seat })); each?.(st); } return; }
    this.advance(each);
  }
  advance(each) {
    const { st, rules, cuts } = this, next = s => this.sheets[s].m[this.at[s]];
    for (let guard = 0; guard < MOST * 2 && !st.over; guard++) {
      for (let s = 0; s < this.n; s++) while (next(s) < st.ply) this.at[s] += 2;
      const seat = st.turn, cut = cuts.some(k => k[0] === seat && k[1] === st.ply);
      if (!cut && next(seat) === st.ply) { if (!rules.apply(st, seat, this.sheets[seat].m[this.at[seat] + 1], this.dice)) { this.bad = seat; return; } this.at[seat] += 2; each?.(st); continue; }
      const away = cut ? seat : this.sheets.findIndex((q, s) => q.q && !st.out.includes(s) && next(s) === undefined && !cuts.some(k => k[0] === s && k[1] >= st.ply));
      if (away < 0) return; st.ev = [{ k: 'weg', seat: away }]; rules.leave(st, away); if (cut) { const to = (Math.floor(st.ply / EPOCH) + 1) * EPOCH; this.jump += to - st.ply; st.ply = to; } if (st.over) this.forfeit = true; each?.(st);
    }
  }
  /** Mein Zug. Liefert false, wenn er nicht erlaubt ist. */
  play(seat, move) {
    const { st } = this; if (!st || st.over || this.bad >= 0 || st.turn !== seat || !this.rules.moves(st).includes(move)) return false; const x = this.sheets[seat]; if (this.at[seat] !== x.m.length) return false;
    x.m.push(st.ply, move); return true;
  }
  quit(seat) { this.sheets[seat].q = 1; }
  /** Nicht länger auf den warten, der dran ist. */
  skip(seat) { const { st } = this; if (st && !st.over && st.turn !== seat && !this.sheets[seat].k.some(k => k[0] === st.turn && k[1] === st.ply)) this.sheets[seat].k.push([st.turn, st.ply]); }
  /** Ergebnis für einen Platz, so wie es ausgezahlt wird. null, solange nichts entschieden ist oder jemand geschummelt hat. */
  result(seat) {
    const { st } = this; if (!st?.over || this.bad >= 0) return null; const order = this.rules.ranking(st);
    return { game: this.game, n: this.n, place: order.indexOf(seat), order, draw: st.draw, moves: st.ply - this.jump, quit: st.out.includes(seat), forfeit: this.forfeit };
  }
  /** Bei der Revanche fängt der Nächste an. */
  get nextFirst() { return ((this.first ?? 0) + 1) % this.n; }
}
