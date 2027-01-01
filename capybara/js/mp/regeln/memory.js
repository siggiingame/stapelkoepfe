// Capy-Memory für zwei. Niemand kennt die verdeckten Karten, auch kein Gerät und kein Server.
//
// Jedes Gerät mischt geheim und legt nur Prüfsummen auf den Tisch. Welche Karte auf einem Platz liegt, ergibt sich erst
// aus beiden Mischungen zusammen: Platz → (Mischung von Platz 1) → Stelle → (Mischung von Platz 0) → Karte.
// Tippt jemand auf eine Karte, decken beide Geräte ihren Teil für genau diesen Platz auf. Vorher geht nichts davon raus.
// Karte 0 und 1 sind ein Paar, 2 und 3 das nächste und so weiter.

import { base, int, leave, ranking } from './basis.js';
import { LEN, isLocks, locks, opens, salt, shuffle } from './siegel.js';

export const SIZES = [16, 24, 36];
const OPEN = new RegExp(`^o(\\d{1,2})\\|([0-9a-f]{${LEN}})$`), lay = (h, n) => `m${locks(h, shuffle(h, n))}`, show = (h, n, i) => `o${shuffle(h, n)[i]}|${salt(h, i)}`;

export const memory = {
  id: 'memory', name: 'Capy-Memory', min: 2, max: 2, parked: true, secret: true, opts: SIZES,
  /** `who` ist am Zug. `turn` sagt, von wessen Gerät gerade etwas kommen muss, auch wenn es nur aufdeckt. */
  start: (n, first, opt) => { const size = SIZES.includes(opt) ? opt : SIZES[0]; return { ...base(first), turn: 0, who: first % 2, size, phase: 'mischen', locks: ['', ''], mid: Array(size).fill(-1), cards: Array(size).fill(-1), taken: Array(size).fill(-1), up: [], ask: -1, score: [0, 0], tries: [0, 0] }; },
  ok: m => int(m, 36) || typeof m === 'string' && (OPEN.test(m) || m[0] === 'm' && SIZES.some(n => isLocks(m.slice(1), n))),
  moves: st => st.over || st.phase !== 'spiel' || st.ask >= 0 ? [] : st.taken.flatMap((t, i) => t < 0 && !st.up.includes(i) ? [i] : []),
  /** Gemischt wird gleichzeitig. Welche Nummer darf dieses Gerät schon beschreiben? */
  early: (st, seat) => st.phase === 'mischen' && !st.locks[seat] ? seat : -1,
  auto(st, seat, priv) { if (st.over) return undefined; if (st.phase === 'mischen') return st.locks[seat] ? undefined : lay(priv.h, st.size); if (st.ask < 0 || st.turn !== seat) return undefined; return show(priv.h, st.size, seat ? st.ask : st.mid[st.ask]); },
  apply(st, seat, m) {
    if (st.over || seat !== st.turn || !memory.ok(m)) return false;
    if (st.phase === 'mischen') { if (typeof m !== 'string' || m[0] !== 'm' || !isLocks(m.slice(1), st.size)) return false; st.locks[seat] = m.slice(1); st.ply++; st.ev = [{ k: 'gemischt', seat }]; if (seat === 0) st.turn = 1; else { st.phase = 'spiel'; st.turn = st.who; } return true; }
    if (st.ask < 0) {
      if (!int(m, st.size) || st.taken[m] >= 0 || st.up.includes(m)) return false; st.ply++; st.real++; if (st.cards[m] >= 0) { st.ev = []; reveal(st, m); return true; }
      st.ask = m; st.turn = 1; st.ev = [{ k: 'tipp', seat, i: m }]; return true;
    }
    const [, v, s] = typeof m === 'string' && OPEN.exec(m) || []; if (v === undefined) return false; const at = seat ? st.ask : st.mid[st.ask], value = Number(v), row = seat ? st.mid : st.cards;
    if (value >= st.size || row.includes(value) || !opens(st.locks[seat], at, value, s)) return false; row[st.ask] = value; st.ply++; st.ev = [];
    if (seat) st.turn = 0; else { const i = st.ask; st.ask = -1; reveal(st, i); } return true;
  },
  leave, ranking,
};
/** Eine Karte liegt offen. Bei der zweiten entscheidet sich, ob es ein Paar ist. */
function reveal(st, i) {
  const { who } = st; st.turn = who; st.up.push(i); st.ev.push({ k: 'auf', seat: who, i, card: st.cards[i] }); if (st.up.length < 2) return; const [a, b] = st.up; st.up = []; st.tries[who]++;
  if (st.cards[a] >> 1 !== st.cards[b] >> 1) { st.ev.push({ k: 'zu', seat: who, a, b }); st.turn = st.who = 1 - who; return; }
  st.taken[a] = st.taken[b] = who; st.score[who]++; st.ev.push({ k: 'paar', seat: who, a, b, card: st.cards[a] });
  if (st.taken.every(t => t >= 0)) { st.over = true; st.why = 'fertig'; const [x, y] = st.score; if (x === y) st.draw = true; else st.winner = x > y ? 0 : 1; }
}
