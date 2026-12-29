// Preisstufen und Kostüm-Sets. Nur Daten und Regeln, nichts wird hier gezeichnet.
//
// Jedes Teil eines Sets kommt einzeln aus der Kostüm-Box oder dem Tagesladen und lässt sich frei mit allem anderen mischen.
// Trägt ein Capybara alle Teile eines Sets, zeigt es einen eigenen Effekt und eine eigene Pose.

/** Preisstufen. gift = darf an Freunde verschenkt werden (nur aus dem heutigen Laden). */
export const TIERS = {
  normal: { name: 'Normal', col: '#8fd16a', gift: true },
  selten: { name: 'Selten', col: '#4fb3ff', gift: true },
  episch: { name: 'Episch', col: '#b67cff', gift: false },
  legendaer: { name: 'Legendär', col: '#ffb020', gift: false },
};
export const TIER_ORDER = ['normal', 'selten', 'episch', 'legendaer'];

/** Ladenpreis eines Teils: Richtwert der Stufe, je nach Platz etwas mehr oder weniger. */
export const SHOP_PRICE = { normal: 200, selten: 600, episch: 2000, legendaer: 6000 };
const SLOT_K = { body: 1.25, hat: 1.1, back: 1.1, face: 0.8, neck: 0.75 };
export const shopPrice = (tier, slot) => Math.round(SHOP_PRICE[tier] * (SLOT_K[slot] || 1) / 10) * 10;

/**
 * Meilensteine, gezählt in s.stats. Sets verlangen sie seit Version 4 nicht mehr, sie bleiben als Zähler.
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
 * Die Sets. parts: Kleidungsteile, fx: Effekt, pose: Pose.
 * Teile, die es (noch) nicht gibt, werden beim Zusammenbauen in wear.js übergangen.
 */
export const SETS = {
  winter: { name: 'Winterkind', tier: 'normal', parts: ['muetze', 'schal', 'norweger'], fx: 'snow', pose: 'twirl' },
  gala: { name: 'Gala-Abend', tier: 'normal', parts: ['monokel', 'fliege', 'smoking'], fx: 'spark', pose: 'bow' },
  strand: { name: 'Strandtag', tier: 'normal', parts: ['stroh', 'sonne', 'lei', 'ring'], fx: 'bubble', pose: 'dance' },
  kleinheld: { name: 'Kleiner Held', tier: 'normal', parts: ['stern', 'held', 'umhang'], fx: 'star', pose: 'heroic' },
};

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
