// Fell-Box und Kostüm-Box. Beide kosten nur Münzen aus dem Spiel, niemals Echtgeld.
// Beide Boxen laufen über denselben Code, nur der Inhalt ist verschieden.
//
// Ablauf: openBoxes würfelt alles aus, bucht ab, legt die Funde in den Schrank und merkt sich das Ergebnis
// in s.unbox. Erst danach startet die Animation. Wer neu lädt, sieht dasselbe Ergebnis noch einmal und
// zahlt nichts doppelt. ackBoxes räumt das Ergebnis weg, wenn es angesehen wurde.

import { VARIANTS } from './genes.js';
import { WEAR } from './wear.js';

/** Fellfarben, die von Anfang an frei wählbar sind. Alle anderen kommen nur aus der Fell-Box. */
export const FREE_FURS = ['klassisch', 'honig', 'schoko', 'vanille', 'nebel'];
/** Das Startteil im Schrank. Es kommt nicht in Boxen. */
export const STARTER = ['yuzu'];

export const BOX_PRICE = 250, MULTI = 5;
/** Chancen pro Box. Innerhalb einer Stufe ist jedes Teil gleich wahrscheinlich. */
export const ODDS = { normal: 0.8, selten: 0.16, episch: 0.035, legendaer: 0.005 };
const DOWN = ['legendaer', 'episch', 'selten', 'normal'];
/** Glücksschutz: spätestens nach so vielen Boxen kommt episch oder besser, beziehungsweise legendär. */
export const PITY_EPIC = 40, PITY_LEG = 200;
/** So viele Münzen gibt es für etwas, das man schon hat. */
export const DUPE = {
  fur: { normal: 75, selten: 200, episch: 1000, legendaer: 5000 },
  wear: { normal: 75, selten: 150, episch: 500, legendaer: 2000 },
};

export const BOXES = {
  fur: {
    name: 'Fell-Box', short: 'Fell', what: 'Felle',
    ids: () => Object.keys(VARIANTS).filter(id => !FREE_FURS.includes(id)), tier: id => VARIANTS[id].tier,
    has: (s, id) => !!s.furs[id], give: (s, id) => { s.furs[id] = true; if (s.album?.v) s.album.v[id] = true; },
  },
  wear: {
    name: 'Kostüm-Box', short: 'Kostüm', what: 'Kostümteile',
    ids: () => Object.keys(WEAR).filter(id => !STARTER.includes(id)), tier: id => WEAR[id].tier,
    has: (s, id) => !!s.wear[id], give: (s, id) => { s.wear[id] = true; },
  },
};
const known = (list, id) => typeof id === 'string' && Object.prototype.hasOwnProperty.call(list, id);

/** Alle Teile einer Box, nach Stufe. */
export function pool(kind) {
  const b = BOXES[kind], out = { normal: [], selten: [], episch: [], legendaer: [] };
  for (const id of b.ids()) out[b.tier(id)]?.push(id);
  return out;
}
/** Wie viele Teile einer Box man schon hat, gesamt und pro Stufe. */
export function owned(s, kind) {
  const b = BOXES[kind], p = pool(kind), per = {}; let have = 0, all = 0;
  for (const [t, ids] of Object.entries(p)) { const n = ids.filter(id => b.has(s, id)).length; per[t] = { have: n, all: ids.length }; have += n; all += ids.length; }
  return { have, all, per };
}

export const blankCounter = () => ({ n: 0, epic: 0, leg: 0 });
export const blankBoxes = () => ({ fur: blankCounter(), wear: blankCounter() });
/** Wie viele Boxen es höchstens noch dauert. */
export function pityLeft(s, kind) { const st = s.boxes?.[kind] || blankCounter(); return { epic: PITY_EPIC - st.epic, leg: PITY_LEG - st.leg }; }

/** Würfelt die Stufe einer Box. epic und leg zählen die Boxen seit dem letzten Glück. */
export function rollTier(st, rnd) {
  if (st.leg + 1 >= PITY_LEG) return 'legendaer';
  if (st.epic + 1 >= PITY_EPIC) return rnd() < ODDS.legendaer / (ODDS.legendaer + ODDS.episch) ? 'legendaer' : 'episch';
  let r = rnd(); for (const t of DOWN) { if (r < ODDS[t]) return t; r -= ODDS[t]; }
  return 'normal';
}
function count(st, tier) {
  st.n++;
  if (tier === 'legendaer') { st.leg = 0; st.epic = 0; } else if (tier === 'episch') { st.epic = 0; st.leg++; } else { st.epic++; st.leg++; }
}

/**
 * Öffnet n Boxen (1 oder 5) auf einmal. Liefert { ok, list, coins, cost } oder { ok: false, why }.
 * list: je Box { id, tier, dupe, coins }. Doppeltes wird gleich zu Münzen, auch innerhalb derselben Öffnung.
 */
export function openBoxes(s, kind, n, now = Date.now(), rnd = Math.random) {
  const b = BOXES[kind]; if (!b || (n !== 1 && n !== MULTI)) return { ok: false, why: 'unbekannt' };
  if (s.unbox) return { ok: false, why: 'offen' };
  const cost = n * BOX_PRICE; if (s.coins < cost) return { ok: false, why: 'münzen', missing: cost - s.coins };
  s.boxes ??= blankBoxes(); const st = s.boxes[kind], p = pool(kind), list = [];
  s.coins -= cost; let coins = 0;
  for (let i = 0; i < n; i++) {
    let tier = rollTier(st, rnd); while (!p[tier].length) tier = DOWN[DOWN.indexOf(tier) + 1] || 'normal';
    count(st, tier);
    const ids = p[tier], id = ids[Math.floor(rnd() * ids.length) % ids.length], dupe = b.has(s, id), got = dupe ? DUPE[kind][tier] : 0;
    if (dupe) coins += got; else b.give(s, id);
    list.push({ id, tier, dupe, coins: got });
  }
  s.coins += coins; s.unbox = { kind, list, t: now };
  return { ok: true, list, coins, cost };
}
/** Das Ergebnis ist angesehen. */
export function ackBoxes(s) { s.unbox = null; }

/** Prüft Boxen-Zähler und ein offenes Ergebnis aus einem gespeicherten Stand. */
export function cleanBoxes(raw) {
  const num = v => typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0, out = blankBoxes();
  for (const k of Object.keys(out)) { const r = raw?.[k]; if (r && typeof r === 'object') out[k] = { n: num(r.n), epic: Math.min(PITY_EPIC - 1, num(r.epic)), leg: Math.min(PITY_LEG - 1, num(r.leg)) }; }
  return out;
}
export function cleanUnbox(raw) {
  if (!raw || typeof raw !== 'object' || !known(BOXES, raw.kind) || !Array.isArray(raw.list) || !raw.list.length) return null;
  const list = raw.kind === 'fur' ? VARIANTS : WEAR;
  const items = raw.list.slice(0, MULTI).filter(x => x && known(list, x.id)).map(x => ({ id: x.id, tier: BOXES[raw.kind].tier(x.id), dupe: x.dupe === true, coins: x.dupe === true ? DUPE[raw.kind][BOXES[raw.kind].tier(x.id)] : 0 }));
  return items.length ? { kind: raw.kind, list: items, t: typeof raw.t === 'number' ? raw.t : 0 } : null;
}
