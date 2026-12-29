// Mischen: Zwei gute Freunde bekommen ein Baby, das von beiden erbt. Das kostet Münzen und dauert ein paar Stunden.

import { VARIANTS, breed, looksOf, variantOf, mixName, MUTATIONS, isMutant } from './genes.js';
import { TIER_ORDER } from './sets.js';
import * as S from './state.js';
import { track } from './econ.js';

const HOUR = 3600e3;
export const MIX_COST = { normal: 250, selten: 600, episch: 1500, legendaer: 3500 };
export const MIX_HOURS = { normal: 4, selten: 6, episch: 8, legendaer: 12 };
export const MIX_XP = 40;

/** Wie selten eine einzelne Anlage ist: die Stufe der günstigsten Variante, die sie hat. */
const GENE_TIER = {};
for (const v of Object.values(VARIANTS)) for (const [k, val] of Object.entries(v.genes)) {
  const key = `${k}:${val}`, now = GENE_TIER[key];
  if (val !== 'keins' && val !== 'rund' && (!now || TIER_ORDER.indexOf(v.tier) < TIER_ORDER.indexOf(now))) GENE_TIER[key] = v.tier;
}
for (const m of MUTATIONS) GENE_TIER[`${m.k}:${m.v}`] = 'legendaer';
/** Die Stufe eines Aussehens: die seltenste Anlage zählt. */
export function tierOf(g) {
  const id = variantOf(g); if (id) return VARIANTS[id].tier;
  let best = 'normal'; for (const [k, val] of Object.entries(g)) { const t = GENE_TIER[`${k}:${val}`]; if (t && TIER_ORDER.indexOf(t) > TIER_ORDER.indexOf(best)) best = t; }
  return best;
}
const pairTier = (a, b) => [tierOf(looksOf(a)), tierOf(looksOf(b))].sort((x, y) => TIER_ORDER.indexOf(y) - TIER_ORDER.indexOf(x))[0];
export const mixCost = (a, b) => MIX_COST[pairTier(a, b)];
export const mixHours = (a, b) => MIX_HOURS[pairTier(a, b)];

/** Dürfen die beiden mischen? Liefert { ok, why }. */
export function canMix(s, a, b) {
  if (!a || !b || a.id === b.id) return { ok: false, why: 'Wähle zwei verschiedene Capybaras.' };
  if (s.nest) return { ok: false, why: 'Im Nest liegt schon ein Baby.' };
  if (S.headcount(s) >= S.MAX_CAPYS + S.MAX_HERD) return { ok: false, why: 'Auf der Weide ist kein Platz mehr.' };
  const n = S.bond(s, a.id, b.id);
  if (n < S.GOOD_FRIENDS) return { ok: false, why: `${a.name} und ${b.name} sind noch keine guten Freunde. Füttere beide am selben Tag (${n} von ${S.GOOD_FRIENDS} Tagen).` };
  if (S.growth(a).name === 'Baby' || S.growth(b).name === 'Baby') return { ok: false, why: 'Babys sind zum Mischen noch zu klein.' };
  const cost = mixCost(a, b); if (s.coins < cost) return { ok: false, why: `Dir fehlen noch ${cost - s.coins} Münzen.`, missing: cost - s.coins };
  return { ok: true, why: '' };
}

/** Beispiele, wie ein Baby aussehen könnte. Immer dieselben für dasselbe Paar, damit die Vorschau nicht flackert. */
/** Ein Fell aus der Fell-Box, das man noch nicht gezogen hat? Das darf Mischen weder zeigen noch schenken. */
export const isSecret = (s, g) => { const id = variantOf(g); return !!id && !!s && !s.furs?.[id]; };
/** Würfelt so lange neu, bis kein geheimes Fell herauskommt. Klappt das nicht, bekommt das Baby andere Ohren. */
export function safeBreed(s, a, b, rnd) {
  for (let i = 0; i < 30; i++) { const r = breed(a, b, rnd); if (!isSecret(s, r.genes)) return r; }
  const r = breed(a, b, rnd); for (const e of ['puschel', 'spitz', 'klein', 'schlapp', 'rund']) { r.genes = { ...r.genes, e }; if (!isSecret(s, r.genes)) break; }
  return r;
}

export function examples(a, b, n = 4, s = null) {
  let seed = 0; for (const ch of a.id + b.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const out = [], seen = new Set();
  for (let i = 0; i < 40 && out.length < n; i++) { const g = breed(a, b, rnd).genes; if (isMutant(g) || isSecret(s, g)) continue; const k = JSON.stringify(g); if (!seen.has(k)) { seen.add(k); out.push(g); } }
  return out;
}

/** Legt das Paar ins Nest. Was herauskommt, wird jetzt schon gewürfelt, aber erst beim Schlüpfen gezeigt. */
export function startMix(s, aId, bId, now, rnd = Math.random) {
  const a = S.find(s, aId), b = S.find(s, bId), ok = canMix(s, a, b); if (!ok.ok) return ok;
  const cost = mixCost(a, b); s.coins -= cost;
  const { genes, mutation } = safeBreed(s, a, b, rnd);
  s.nest = { a: a.id, b: b.id, genes, mutation, started: now, ready: now + mixHours(a, b) * HOUR };
  return { ok: true, cost, ready: s.nest.ready };
}
export const nestLeft = (s, now) => s.nest ? Math.max(0, s.nest.ready - now) : 0;

/** Das Baby schlüpft und bekommt einen Namen. */
export function hatch(s, now, name) {
  if (!s.nest || now < s.nest.ready) return { ok: false };
  const { genes, mutation } = s.nest, baby = S.newCapy({ name: name || mixName(genes).split('-')[0], fur: 'eigen', genes }, now);
  baby.love = 0; s.nest = null;
  const home = S.moveIn(s, baby), fresh = S.discover(s, baby, now);
  if (home) s.active = baby.id;
  const quests = track(s, 'mix', 1, now);
  return { ok: true, capy: baby, home, fresh, mutation, name: mixName(genes), ups: S.addXp(s, MIX_XP), quests };
}
