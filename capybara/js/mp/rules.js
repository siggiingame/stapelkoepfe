// Regeln der Spiele mit Freunden. Reine Rechnung ohne Oberfläche und ohne Netz:
// Aus denselben Zügen kommt auf jedem Gerät derselbe Spielstand heraus.
//
// Jedes Spiel hat start(n, first) → Stand, moves(st, die) → erlaubte Züge, apply(st, seat, move, dice) → true oder false.
// Der Stand kennt: n Spieler, turn wer dran ist, ply Zugnummer, over vorbei, out wer aufgegeben hat, ev was gerade geschah.
//
// Die sechs Spiele für zwei liegen in regeln/. Sie können zusätzlich:
//   start(n, first, opt)      eine Auswahl vor dem Spiel, zum Beispiel wie viele Karten (opts)
//   ok(m)                     hat ein Zug von draußen die richtige Form?
//   early(st, seat)           Zugnummer, die ein Platz schon beschreiben darf, wenn beide gleichzeitig etwas vorbereiten
//   auto(st, seat, priv)      was das Gerät von selbst antwortet, zum Beispiel eine Karte aufdecken. priv bleibt auf dem Gerät
//   reveal(priv), honest(st, seat, h)   was nach dem Ende aufgedeckt wird und ob damit alles ehrlich war
//   parked: true              die Partie darf Pause machen und später weitergehen

import { schach } from './regeln/schach.js';
import { memory } from './regeln/memory.js';
import { vier } from './regeln/vier.js';
import { schiffe } from './regeln/schiffe.js';
import { dame } from './regeln/dame.js';
import { wiese } from './regeln/wiese.js';

const base = (n, first) => ({ n, turn: first % n, ply: 0, over: false, draw: false, out: [], ev: [] });
/** Der nächste Platz, der noch mitspielt. */
const after = (st, seat) => { for (let i = 1; i <= st.n; i++) { const s = (seat + i) % st.n; if (!st.out.includes(s)) return s; } return seat; };

/* ---------- Tic-Tac-Toe ---------- */

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const ttt = {
  id: 'ttt', name: 'Capy Tic-Tac-Toe', min: 2, max: 2,
  start: (n, first) => ({ ...base(2, first), cells: Array(9).fill(-1), line: null, winner: -1 }),
  moves: st => st.over ? [] : st.cells.flatMap((c, i) => c < 0 ? [i] : []),
  apply(st, seat, m) {
    if (st.over || seat !== st.turn || !Number.isInteger(m) || m < 0 || m > 8 || st.cells[m] >= 0) return false;
    st.cells[m] = seat; st.ply++; st.ev = [{ k: 'setzen', seat, i: m }]; const line = LINES.find(l => l.every(i => st.cells[i] === seat));
    if (line) { st.line = line; st.winner = seat; st.over = true; } else if (st.cells.every(c => c >= 0)) st.over = st.draw = true; else st.turn = 1 - seat; return true;
  },
  leave(st, seat) { st.out.push(seat); st.winner = 1 - seat; st.over = true; },
  /** Plätze vom ersten bis zum letzten. */
  ranking: st => st.winner < 0 ? [0, 1] : [st.winner, 1 - st.winner],
};

/* ---------- Capy ärgere dich nicht ---------- */

export const TRACK = 40, GOAL = 4, HOUSE = -1, END = TRACK + GOAL;
/** Wo die Plätze sitzen. Zu zweit sitzt man sich gegenüber. */
export const SIDES = { 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 3] };
/** Feld auf der Runde, für alle gleich gezählt. Nur für Figuren, die noch unterwegs sind. */
export const spot = (st, seat, pos) => (SIDES[st.n][seat] * 10 + pos) % TRACK;
/** Wohin käme eine Figur? null, wenn der Zug nicht erlaubt ist. */
function target(st, seat, i, die) {
  const mine = st.pos[seat], p = mine[i], to = p === HOUSE ? (die === 6 ? 0 : null) : p + die; if (to === null || to >= END || mine.includes(to)) return null;
  // Im Ziel wird nicht über eigene Figuren gesprungen.
  for (let q = Math.max(p + 1, TRACK); q < to; q++) if (mine.includes(q)) return null; return to;
}
const legal = (st, die) => [0, 1, 2, 3].filter(i => target(st, st.turn, i, die) !== null);
/** Drei Versuche: Alle Figuren stehen im Haus oder sind im Ziel so weit, dass sie nicht mehr weiterkönnen. */
const stuck = (st, seat) => st.pos[seat].every((p, i) => p === HOUSE || p >= TRACK && [1, 2, 3].every(d => target(st, seat, i, d) === null));
function hand(st, seat) { st.turn = seat; st.die = 0; st.tries = stuck(st, seat) ? 3 : 1; }
const aergern = {
  id: 'aergern', name: 'Capy ärgere dich nicht', min: 2, max: 4,
  start(n, first) { const st = { ...base(n, first), pos: Array.from({ length: n }, () => [HOUSE, HOUSE, HOUSE, HOUSE]), die: 0, tries: 3, rolls: 0, winner: -1 }; hand(st, st.turn); return st; },
  /** Vor dem Wurf gibt es nur „würfeln“, danach die Figuren, die ziehen dürfen. */
  moves: st => st.over ? [] : st.die ? legal(st, st.die) : ['w'],
  to: (st, i) => target(st, st.turn, i, st.die),
  apply(st, seat, m, dice) {
    if (st.over || seat !== st.turn) return false;
    if (m === 'w') {
      if (st.die) return false; const die = dice(st.rolls); if (!(die >= 1 && die <= 6)) return false; st.rolls++; st.ply++; st.die = die; st.ev = [{ k: 'wurf', seat, die }];
      if (legal(st, die).length) return true; st.ev.push({ k: 'pech', seat }); st.die = 0;
      if (die === 6) { hand(st, seat); return true; } if (--st.tries > 0) return true; hand(st, after(st, seat)); return true;
    }
    if (!st.die || !Number.isInteger(m) || m < 0 || m > 3) return false; const to = target(st, seat, m, st.die); if (to === null) return false;
    const from = st.pos[seat][m], six = st.die === 6; st.pos[seat][m] = to; st.ply++; st.ev = [{ k: 'zug', seat, i: m, from, to }];
    if (to < TRACK) { const at = spot(st, seat, to); st.pos.forEach((row, s) => { if (s !== seat && !st.out.includes(s)) row.forEach((p, i) => { if (p >= 0 && p < TRACK && spot(st, s, p) === at) { row[i] = HOUSE; st.ev.push({ k: 'raus', seat: s, i, from: p, by: seat }); } }); }); }
    if (st.pos[seat].every(p => p >= TRACK)) { st.over = true; st.winner = seat; st.die = 0; return true; }
    hand(st, six ? seat : after(st, seat)); return true;
  },
  leave(st, seat) {
    if (st.over || st.out.includes(seat)) return; st.out.push(seat); st.pos[seat] = [HOUSE, HOUSE, HOUSE, HOUSE]; const left = st.pos.map((_, s) => s).filter(s => !st.out.includes(s));
    if (left.length < 2) { st.over = true; st.winner = left[0]; st.die = 0; } else if (st.turn === seat) hand(st, after(st, seat));
  },
  /** Wer gewinnt, ist Erster. Danach zählt, wie viele im Ziel sind und wie weit der Rest ist. Wer aufgibt, steht hinten. */
  ranking(st) {
    const score = s => st.pos[s].reduce((n, p) => n + (p >= TRACK ? 1000 : 0) + p + 1, 0), quit = s => st.out.indexOf(s);
    return st.pos.map((_, s) => s).sort((a, b) => (b === st.winner) - (a === st.winner) || (quit(a) < 0 ? 0 : 1) - (quit(b) < 0 ? 0 : 1) || quit(b) - quit(a) || score(b) - score(a) || a - b);
  },
};

export const RULES = { aergern, ttt, schach, memory, vier, schiffe, dame, wiese };
/** Seit dieser Fassung der App kennt ein Gerät das Spiel. Steht im Lebenszeichen, damit man Freunde mit einer älteren App erkennt. */
export const LEVEL = 2;
export const since = t => RULES[t].parked ? 2 : 1;
