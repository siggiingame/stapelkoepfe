// Preisstufen und Kostüm-Sets. Nur Daten und Regeln, nichts wird hier gezeichnet.
//
// Jedes Teil eines Sets ist einzeln kaufbar und lässt sich frei mit allem anderen mischen.
// Trägt ein Capybara alle Teile eines Sets, zeigt es einen eigenen Effekt und eine eigene Pose.

/** Preisstufen. price = Richtwert für ein komplettes Set. gift = darf an Freunde verschenkt werden. */
export const TIERS = {
  normal: { name: 'Normal', price: 450, col: '#8fd16a', gift: true },
  selten: { name: 'Selten', price: 2000, col: '#4fb3ff', gift: true },
  episch: { name: 'Episch', price: 6000, col: '#b67cff', gift: false },
  legendaer: { name: 'Legendär', price: 25000, col: '#ffb020', gift: false },
};
export const TIER_ORDER = ['normal', 'selten', 'episch', 'legendaer'];

/** So viel vom Setpreis entfällt auf ein Teil, je nach Platz. */
const SHARE = { body: 34, hat: 24, back: 20, face: 11, neck: 11 };

/**
 * Meilensteine, die ein Set zusätzlich zur Stufe verlangen kann. Gezählt wird in s.stats.
 * Sie gehen nie verloren, verpasste Tage schaden also nicht.
 */
export const TASKS = {
  spiele: { text: n => `Spiel ${n} Minispiele`, key: 'play' },
  baden: { text: n => `Bade ${n}-mal blitzblank`, key: 'bath' },
  futtern: { text: n => `Füttere ${n}-mal`, key: 'feed' },
  aufgaben: { text: n => `Schaff ${n} Tagesaufgaben`, key: 'quests' },
  wochen: { text: n => `Schaff ${n} Wochenaufgaben`, key: 'weeks' },
  rekorde: { text: n => `Stell ${n} Rekorde auf`, key: 'records' },
  kuscheln: { text: n => `Streichle ${n}-mal`, key: 'pet' },
  mischen: { text: n => `Bekomm ${n} Babys beim Mischen`, key: 'mix' },
  reisen: { text: n => `Schick ${n}-mal ein Capybara auf Reisen`, key: 'trip' },
  sets: { text: n => `Vervollständige ${n} Sets`, key: 'sets' },
};

/**
 * Die Sets. parts: Kleidungsteile, fx: Effekt, pose: Pose, need: Stufe und Meilenstein.
 * Teile, die es (noch) nicht gibt, werden beim Zusammenbauen in wear.js übergangen.
 */
export const SETS = {
  winter: { name: 'Winterkind', tier: 'normal', parts: ['muetze', 'schal', 'norweger'], fx: 'snow', pose: 'twirl' },
  gala: { name: 'Gala-Abend', tier: 'normal', parts: ['monokel', 'fliege', 'smoking'], fx: 'spark', pose: 'bow' },
  strand: { name: 'Strandtag', tier: 'normal', parts: ['stroh', 'sonne', 'lei', 'ring'], fx: 'bubble', pose: 'dance' },
  kleinheld: { name: 'Kleiner Held', tier: 'normal', parts: ['stern', 'held', 'umhang'], fx: 'star', pose: 'heroic' },
};

/** Was ein Set außer Münzen verlangt, falls nicht eigens angegeben. */
const NEED = { normal: {}, selten: { level: 8 }, episch: { level: 15, task: ['aufgaben', 15] }, legendaer: { level: 24, task: ['wochen', 3] } };
export const needOf = set => ({ ...NEED[set.tier], ...set.need });

/** Teilt den Setpreis auf die Teile auf, in Fünferschritten. */
export function partPrices(set, slotOf) {
  const parts = set.parts.filter(id => slotOf(id)), total = set.price ?? TIERS[set.tier].price, sum = parts.reduce((a, id) => a + SHARE[slotOf(id)], 0);
  return Object.fromEntries(parts.map(id => [id, Math.max(5, Math.round(total * SHARE[slotOf(id)] / sum / 5) * 5)]));
}

/** Zu welchem Set gehört ein Teil? */
const PART_SET = {};
export function indexSets() { for (const k of Object.keys(PART_SET)) delete PART_SET[k]; for (const [id, set] of Object.entries(SETS)) for (const p of set.parts) PART_SET[p] = id; }
indexSets();
export const setOf = item => PART_SET[item] || null;

/** Das Set, das ein Outfit komplett trägt, oder null. */
export function fullSet(outfit) {
  const worn = new Set(Object.values(outfit || {}));
  for (const [id, set] of Object.entries(SETS)) if (set.parts.length && set.parts.every(p => worn.has(p))) return { id, ...set };
  return null;
}
