// Capy-Schiffe versenken: 10 mal 10 Felder, fünf Schiffe mit 5, 4, 3, 3 und 2 Feldern. Sie dürfen sich nicht berühren.
//
// Die Aufstellung verlässt das Gerät nicht. Auf dem Tisch liegt nur eine Prüfsumme für jedes Feld. Nach einem Schuss deckt das
// Gerät des Getroffenen genau dieses eine Feld auf. Nach dem Ende zeigt jedes Gerät seine ganze Aufstellung, und das andere prüft:
// fünf richtige Schiffe, keine Berührung, jede Antwort ehrlich.
// Ein Schiff ist eine Zahl: linkes oberes Feld × 2, plus 1, wenn es senkrecht steht. Feld = Zeile × 10 + Spalte.

import { base, int, leave, ranking } from './basis.js';
import { LEN, isLocks, locks, opens, salt } from './siegel.js';

export const WIDE = 10, CELLS = WIDE * WIDE, FLEET = [5, 4, 3, 3, 2], TOTAL = FLEET.reduce((a, n) => a + n, 0);
/** Was auf der Zielkarte steht. SURE: Neben einem versenkten Schiff liegt bestimmt keins. */
export const NONE = -1, WATER = 0, HIT = 1, SUNK = 2, SURE = 3;
/** Felder eines Schiffs, oder null, wenn es über den Rand ragt. */
export function cellsOf(ship, len) { if (!int(ship, CELLS * 2)) return null; const at = ship >> 1, down = ship & 1, x = at % WIDE, y = Math.floor(at / WIDE); if ((down ? y : x) + len > WIDE) return null; return Array.from({ length: len }, (_, i) => at + i * (down ? WIDE : 1)); }
/** Die acht Felder rundherum. */
export function near(at) { const x = at % WIDE, y = Math.floor(at / WIDE), out = []; for (let b = y - 1; b <= y + 1; b++) for (let a = x - 1; a <= x + 1; a++) if ((a !== x || b !== y) && a >= 0 && a < WIDE && b >= 0 && b < WIDE) out.push(b * WIDE + a); return out; }
/** Baut aus der Aufstellung die Karte: je Feld die Nummer des Schiffs oder -1. null, wenn etwas nicht passt. */
export function chart(ships) {
  if (!Array.isArray(ships) || ships.length !== FLEET.length) return null; const map = Array(CELLS).fill(-1);
  for (let i = 0; i < FLEET.length; i++) { const cells = cellsOf(ships[i], FLEET[i]); if (!cells || cells.some(c => map[c] >= 0 || near(c).some(q => map[q] >= 0))) return null; for (const c of cells) map[c] = i; }
  return map;
}
/** Passt ein einzelnes Schiff neben die anderen? `ships` darf Lücken haben (null). */
export function fits(ships, i, ship) { const cells = cellsOf(ship, FLEET[i]); return !!cells && !ships.some((s, j) => j !== i && (cellsOf(s, FLEET[j]) || []).some(c => cells.includes(c) || near(c).some(q => cells.includes(q)))); }
/** Verteilt alle Schiffe zufällig. `rnd` liefert Zahlen zwischen 0 und 1. */
export function scatter(rnd = Math.random) {
  for (;;) { const ships = FLEET.map(() => null); for (let i = 0; i < FLEET.length; i++) { const free = []; for (let s = 0; s < CELLS * 2; s++) if (fits(ships, i, s)) free.push(s); if (!free.length) break; ships[i] = free[Math.floor(rnd() * free.length)]; } if (ships.every(s => s !== null)) return ships; }
}
const values = map => map.map(i => i < 0 ? 0 : 1), ANSWER = new RegExp(`^a([01])([01])([0-9a-f]{${LEN}})$`);
/** Alle zusammenhängenden Treffer um ein Feld herum, waagerecht und senkrecht. */
function group(shots, at) { const seen = [at]; for (let i = 0; i < seen.length; i++) { const c = seen[i], x = c % WIDE; for (const q of [x ? c - 1 : -1, x < WIDE - 1 ? c + 1 : -1, c - WIDE, c + WIDE]) if (shots[q] === HIT && !seen.includes(q)) seen.push(q); } return seen.sort((a, b) => a - b); }
const straight = cells => cells.every(c => Math.floor(c / WIDE) === Math.floor(cells[0] / WIDE)) || cells.every(c => c % WIDE === cells[0] % WIDE);
/** Passt der Rest der Flotte noch auf die Karte? Wenn nicht, hat jemand gelogen, und die Partie käme sonst nie zu Ende. `todo`: Felder, die noch fehlen. */
function room(shots, left, todo) {
  if (!left.length || !todo) return !left.length && !todo; if (shots.filter(v => v === NONE).length < todo) return false; const most = Math.max(...left);
  for (let s = 0; s < CELLS * 2; s++) if (cellsOf(s, most)?.every(i => shots[i] === NONE || shots[i] === HIT)) return true; return false;
}

export const schiffe = {
  id: 'schiffe', name: 'Capy-Schiffe versenken', min: 2, max: 2, parked: true, secret: true,
  /** `shots[s]` ist die Zielkarte von Platz s: was er vom Meer des anderen weiß. */
  start: (n, first) => ({ ...base(first), turn: 0, who: first % 2, phase: 'setzen', locks: ['', ''], shots: [Array(CELLS).fill(NONE), Array(CELLS).fill(NONE)], sunk: [[], []], score: [0, 0], ask: -1 }),
  ok: m => int(m, CELLS) || typeof m === 'string' && (ANSWER.test(m) || m[0] === 'f' && isLocks(m.slice(1), CELLS)),
  moves: st => st.over || st.phase !== 'spiel' || st.ask >= 0 ? [] : st.shots[st.who].flatMap((v, i) => v === NONE ? [i] : []),
  early: (st, seat) => st.phase === 'setzen' && !st.locks[seat] ? seat : -1,
  /** Der Zug, mit dem man seine Aufstellung bestätigt. */
  lay: priv => { const map = chart(priv.ships); return map && `f${locks(priv.h, values(map))}`; },
  auto(st, seat, priv) {
    if (st.over || st.phase !== 'spiel' || st.ask < 0 || st.turn !== seat) return undefined; const map = chart(priv.ships); if (!map) return undefined; const at = st.ask, ship = map[at], shots = st.shots[1 - seat];
    return `a${ship < 0 ? 0 : 1}${ship >= 0 && map.every((s, i) => s !== ship || i === at || shots[i] === HIT) ? 1 : 0}${salt(priv.h, at)}`;
  },
  apply(st, seat, m) {
    if (st.over || seat !== st.turn || !schiffe.ok(m)) return false;
    if (st.phase === 'setzen') { if (typeof m !== 'string' || m[0] !== 'f') return false; st.locks[seat] = m.slice(1); st.ply++; st.ev = [{ k: 'bereit', seat }]; if (seat === 0) st.turn = 1; else { st.phase = 'spiel'; st.turn = st.who; } return true; }
    if (st.ask < 0) { if (!int(m, CELLS) || st.shots[seat][m] !== NONE) return false; st.ask = m; st.ply++; st.real++; st.turn = 1 - seat; st.ev = [{ k: 'schuss', seat, i: m }]; return true; }
    const [, hit, down, s] = typeof m === 'string' && ANSWER.exec(m) || []; if (!s) return false; const by = 1 - seat, at = st.ask; if (!opens(st.locks[seat], at, Number(hit), s) || down === '1' && hit === '0') return false;
    // Alles Weitere erst auf einer Kopie: Ist die Antwort gelogen, bleibt der Stand, wie er war.
    const shots = [...st.shots[by]], sunk = [...st.sunk[by]], score = st.score[by] + Number(hit), left = [...FLEET]; for (const q of sunk) left.splice(left.indexOf(q.length), 1); shots[at] = hit === '1' ? HIT : WATER; let ev = { k: hit === '1' ? 'treffer' : 'platsch', seat: by, i: at };
    if (hit === '1') {
      // Treffer am Stück gehören zu einem Schiff. Ist es so lang wie das längste übrige, muss es auch versenkt sein.
      const cells = group(shots, at); if (!straight(cells) || cells.length + (down === '1' ? 0 : 1) > Math.max(...left) || down === '1' && !left.includes(cells.length)) return false;
      if (down === '1') { left.splice(left.indexOf(cells.length), 1); for (const c of cells) shots[c] = SUNK; for (const c of cells) for (const q of near(c)) if (shots[q] === NONE) shots[q] = SURE; sunk.push(cells); ev = { k: 'versenkt', seat: by, i: at, cells }; }
    }
    if (!room(shots, left, TOTAL - score)) return false; st.shots[by] = shots; st.sunk[by] = sunk; st.score[by] = score; st.ask = -1; st.ply++; st.ev = [ev];
    if (score === TOTAL) { st.over = true; st.winner = by; st.why = 'versenkt'; } else st.turn = st.who = 1 - st.who; return true;
  },
  /** Was nach dem Ende aufgedeckt wird: Geheimnis und Aufstellung. */
  reveal: priv => `${priv.h}.${priv.ships ? priv.ships.join('.') : ''}`,
  /** Liest eine aufgedeckte Aufstellung. */
  ships: h => { const [, ...list] = String(h).split('.'); return list.length === FLEET.length ? list.map(Number) : null; },
  /** War alles ehrlich? Prüft die ganze Aufstellung und jede Antwort. */
  honest(st, seat, h) {
    if (!st.locks[seat]) return true; const [secret] = h.split('.'), map = chart(schiffe.ships(h)); if (!map || locks(secret, values(map)) !== st.locks[seat]) return false; const shots = st.shots[1 - seat];
    return FLEET.every((_, i) => { const cells = map.flatMap((s, c) => s === i ? [c] : []), hit = cells.filter(c => shots[c] === HIT || shots[c] === SUNK).length; return cells.every(c => shots[c] !== WATER && shots[c] !== SURE && (shots[c] !== SUNK || hit === cells.length) && (shots[c] !== HIT || hit < cells.length)); });
  },
  leave, ranking,
};
