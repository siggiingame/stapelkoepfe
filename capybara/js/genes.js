// Erbanlagen: Aus Grundfarbe, Muster, Ohren und einem kleinen Merkmal entsteht jedes Fell.
// Die 32 Varianten zum Kaufen sind feste Mischungen davon. Beim Mischen erbt das Baby jede Anlage
// von einem der Eltern; selten kommt eine Mutation dazu, die man nirgends kaufen kann.
// Reine Daten, ohne Zeichnen, damit Spielregeln und Tests es ohne Leinwand benutzen können.

/** Farben einer Grundfarbe. base = Fell, shade = Schatten, light = Bauch, snout = Schnauze und Pfoten, nose = Nase, ear = Ohr innen. */
export const BASES = {
  klassisch: { name: 'Klassisch', base: '#d39a62', shade: '#b27841', light: '#ecc592', snout: '#a4693f', snoutS: '#87522f', nose: '#7a4729', ear: '#8d5636' },
  honig: { name: 'Honig', base: '#f2b84b', shade: '#d5932a', light: '#ffdf97', snout: '#c98434', snoutS: '#a96a24', nose: '#8f5620', ear: '#b06f2b' },
  schoko: { name: 'Schoko', base: '#8c5a3c', shade: '#6d422a', light: '#b98863', snout: '#6f4631', snoutS: '#583524', nose: '#4a2a1b', ear: '#55311f' },
  vanille: { name: 'Vanille', base: '#f6e3c4', shade: '#dcc094', light: '#fff6e6', snout: '#cfa878', snoutS: '#b48b5b', nose: '#94683f', ear: '#d9a28a' },
  nebel: { name: 'Nebelgrau', base: '#aab0bd', shade: '#858c9c', light: '#d6dae2', snout: '#737a8b', snoutS: '#5c6273', nose: '#4b5061', ear: '#6c7284' },
  erdbeer: { name: 'Erdbeer', base: '#ffabb9', shade: '#ee8398', light: '#ffd9df', snout: '#e0728a', snoutS: '#c65b74', nose: '#a8435c', ear: '#d4637c' },
  minze: { name: 'Minze', base: '#8fdcc0', shade: '#5fbd9b', light: '#cdf5e5', snout: '#4fa78a', snoutS: '#3d8d73', nose: '#2f725d', ear: '#489c80' },
  himmel: { name: 'Himmel', base: '#8fc9f5', shade: '#60a5dc', light: '#cfe9fd', snout: '#4f8fc7', snoutS: '#3d77ab', nose: '#2f5f8d', ear: '#4a86bb' },
  lavendel: { name: 'Lavendel', base: '#c6a8f0', shade: '#a182d6', light: '#e6d8fb', snout: '#8667bd', snoutS: '#7052a4', nose: '#583f86', ear: '#7f60b5' },
  melone: { name: 'Melone', base: '#6cc56a', shade: '#46a04b', light: '#ff8d97', snout: '#3a8a44', snoutS: '#2d7037', nose: '#235a2c', ear: '#ff8d97' },
  panda: { name: 'Panda', base: '#fbf7f0', shade: '#d9d3c8', light: '#fffdf9', snout: '#77707f', snoutS: '#5f5967', nose: '#48434f', ear: '#48434f' },
  galaxie: { name: 'Galaxie', base: '#5f4fc0', shade: '#44379a', light: '#8f7ce6', snout: '#8a77e0', snoutS: '#6f5dc6', nose: '#3a2d86', ear: '#ff8fd2' },
  zimt: { name: 'Zimt', base: '#c8784a', shade: '#a65a32', light: '#eab48a', snout: '#9a5332', snoutS: '#7e4126', nose: '#66331d', ear: '#e39a7a' },
  karamell: { name: 'Karamell', base: '#e3a257', shade: '#c27f37', light: '#f7d29c', snout: '#b8743a', snoutS: '#985c2a', nose: '#7d4720', ear: '#f0b48c' },
  schnee: { name: 'Schnee', base: '#f4f7fc', shade: '#d3dbea', light: '#ffffff', snout: '#c3cde0', snoutS: '#a8b4cc', nose: '#8090ad', ear: '#ffc4d4' },
  lakritz: { name: 'Lakritz', base: '#4a3f4f', shade: '#342b39', light: '#7a6c80', snout: '#8b7b8f', snoutS: '#6f6074', nose: '#251d29', ear: '#ff9bb8' },
  pfirsich: { name: 'Pfirsich', base: '#ffc29a', shade: '#f3a273', light: '#ffe4cf', snout: '#ec9a72', snoutS: '#d47f58', nose: '#b55d3e', ear: '#ff9a8a' },
  salbei: { name: 'Salbei', base: '#aac4a0', shade: '#87a67d', light: '#dbe9d4', snout: '#7d9874', snoutS: '#66805e', nose: '#4e6448', ear: '#c99a86' },
  tiger: { name: 'Tiger', base: '#f59a3c', shade: '#d77a22', light: '#ffe0b8', snout: '#fff1dc', snoutS: '#ecd2ae', nose: '#5a3020', ear: '#ffd6b0' },
  kuh: { name: 'Kuh', base: '#fbf8f1', shade: '#dcd4c6', light: '#ffffff', snout: '#ffb8c4', snoutS: '#ee98a8', nose: '#c26478', ear: '#ffb8c4' },
  fuchs: { name: 'Rotfuchs', base: '#e9702e', shade: '#c9561a', light: '#fff3e6', snout: '#fff3e6', snoutS: '#ead6c0', nose: '#3b2317', ear: '#4a2c1e' },
  dalmatiner: { name: 'Dalmatiner', base: '#fdfbf6', shade: '#ddd7cc', light: '#ffffff', snout: '#ece5da', snoutS: '#d3cabb', nose: '#2f2a2f', ear: '#3a343a' },
  biene: { name: 'Biene', base: '#ffd03c', shade: '#eaaa12', light: '#fff1b0', snout: '#f2b82a', snoutS: '#d29a14', nose: '#3b2317', ear: '#3b2f2a' },
  waschbaer: { name: 'Waschbär', base: '#a3a2ad', shade: '#7f7e8b', light: '#e6e5ec', snout: '#f1f0f5', snoutS: '#d7d6e0', nose: '#2f2d36', ear: '#45434e' },
  koi: { name: 'Koi', base: '#fffaf4', shade: '#e3d8ca', light: '#ffffff', snout: '#ffd9c4', snoutS: '#f0bda2', nose: '#d0644a', ear: '#ff9070' },
  zuckerwatte: { name: 'Zuckerwatte', base: '#ffc8e6', shade: '#f2a2cf', light: '#fff0f8', snout: '#f59ccc', snoutS: '#dd7fb3', nose: '#b9578f', ear: '#a8d8ff' },
  moos: { name: 'Moos', base: '#7fae5c', shade: '#5e8c40', light: '#c8e2a6', snout: '#6a9448', snoutS: '#557a37', nose: '#3c5a28', ear: '#a8d47e' },
  bonbon: { name: 'Bonbon', base: '#fff1f3', shade: '#efd0d6', light: '#ffffff', snout: '#ffc9d3', snoutS: '#f0a8b6', nose: '#d0566e', ear: '#8fe0c8' },
  marmor: { name: 'Marmor', base: '#ecebf2', shade: '#cac8d6', light: '#ffffff', snout: '#d8d6e3', snoutS: '#bbb8ca', nose: '#6e6a80', ear: '#e0c27a' },
  nordlicht: { name: 'Nordlicht', base: '#24395f', shade: '#172846', light: '#3d5a8a', snout: '#3b5a8f', snoutS: '#2c4776', nose: '#0f1a30', ear: '#7af2c8' },
  lava: { name: 'Lava', base: '#3f2b31', shade: '#2a1c21', light: '#5e4048', snout: '#5b3d44', snoutS: '#472f35', nose: '#1d1215', ear: '#ff7b2e' },
  kristall: { name: 'Kristall', base: '#e6f3ff', shade: '#bcd8f2', light: '#ffffff', snout: '#cfe4f8', snoutS: '#aecbe8', nose: '#6f8fc0', ear: '#ffc2ec' },
  // Nur durch Mutation
  gold: { name: 'Gold', base: '#f4c542', shade: '#d49f1c', light: '#fff0a8', snout: '#e0aa2a', snoutS: '#bf8a16', nose: '#8a5e0c', ear: '#ffde7a', shine: true },
  geist: { name: 'Mondschein', base: '#e3ecff', shade: '#bccbec', light: '#f8fbff', snout: '#c9d6f4', snoutS: '#aebde4', nose: '#7d8fc0', ear: '#d6c6ff', glow: true },
};

/** Muster im Fell. */
export const PATTERNS = {
  keins: 'ohne Muster', melone: 'Melonenstreifen', sterne: 'Sterne', panda: 'Augenflecken', tiger: 'Tigerstreifen', kuh: 'Kuhflecken', fuchs: 'weiße Brust',
  punkte: 'Tupfen', biene: 'Ringel', maske: 'Maske', koi: 'Koiflecken', wolke: 'Wölkchen', blumen: 'Blümchen', bonbon: 'Bonbonstreifen', marmor: 'Marmoradern',
  polar: 'Lichtbänder', lava: 'Glutadern', kristall: 'Facetten',
};
/** Ohrformen. */
export const EARS = { rund: 'runde Ohren', spitz: 'spitze Ohren', puschel: 'Puschelohren', schlapp: 'Schlappohren', klein: 'kleine Ohren' };
/** Kleine Merkmale. Die letzten beiden gibt es nur durch Mutation. */
export const FEATURES = {
  keins: 'nichts', sommersprossen: 'Sommersprossen', locke: 'Stirnlocke', blatt: 'Blättchen', fuehler: 'Fühler', herz: 'Herzbäckchen', funkeln: 'Funkeln',
  flamme: 'Flämmchen', kristall: 'Kristallzacke', hoernchen: 'Hörnchen', zweiauge: 'zwei Augenfarben', sternstaub: 'Sternstaub',
};

export const MUTATIONS = [{ k: 'b', v: 'gold' }, { k: 'b', v: 'geist' }, { k: 'x', v: 'zweiauge' }, { k: 'x', v: 'sternstaub' }];
export const MUTATION_CHANCE = 0.04;

const v = (name, tier, b, p = 'keins', e = 'rund', x = 'keins') => ({ name, tier, genes: { b, p, e, x } });
/** Alle Varianten zum Kaufen, in der Reihenfolge im Schrank. */
export const VARIANTS = {
  klassisch: v('Klassisch', 'normal', 'klassisch'), honig: v('Honig', 'normal', 'honig'), schoko: v('Schoko', 'normal', 'schoko'),
  vanille: v('Vanille', 'normal', 'vanille'), nebel: v('Nebelgrau', 'normal', 'nebel'),
  erdbeer: v('Erdbeer', 'normal', 'erdbeer'), minze: v('Minze', 'normal', 'minze'), himmel: v('Himmel', 'normal', 'himmel'), lavendel: v('Lavendel', 'normal', 'lavendel'),
  zimt: v('Zimt', 'normal', 'zimt', 'keins', 'rund', 'sommersprossen'), karamell: v('Karamell', 'normal', 'karamell', 'keins', 'rund', 'locke'),
  schnee: v('Schnee', 'normal', 'schnee', 'keins', 'puschel'), lakritz: v('Lakritz', 'normal', 'lakritz', 'keins', 'klein'),
  pfirsich: v('Pfirsich', 'normal', 'pfirsich', 'keins', 'rund', 'herz'), salbei: v('Salbei', 'normal', 'salbei', 'keins', 'rund', 'blatt'),
  panda: v('Panda', 'selten', 'panda', 'panda'), melone: v('Melone', 'selten', 'melone', 'melone'), galaxie: v('Galaxie', 'selten', 'galaxie', 'sterne'),
  tiger: v('Tiger', 'selten', 'tiger', 'tiger'), kuh: v('Kuhflecken', 'selten', 'kuh', 'kuh', 'rund', 'hoernchen'), rotfuchs: v('Rotfuchs', 'selten', 'fuchs', 'fuchs', 'spitz'),
  dalmatiner: v('Dalmatiner', 'selten', 'dalmatiner', 'punkte', 'schlapp'), biene: v('Biene', 'selten', 'biene', 'biene', 'klein', 'fuehler'), waschbaer: v('Waschbär', 'selten', 'waschbaer', 'maske', 'spitz'),
  koi: v('Koi', 'episch', 'koi', 'koi'), zuckerwatte: v('Zuckerwatte', 'episch', 'zuckerwatte', 'wolke', 'puschel'), moos: v('Moos', 'episch', 'moos', 'blumen', 'rund', 'blatt'),
  bonbon: v('Bonbonstreifen', 'episch', 'bonbon', 'bonbon'), marmor: v('Marmor', 'episch', 'marmor', 'marmor', 'rund', 'funkeln'),
  nordlicht: v('Nordlicht', 'legendaer', 'nordlicht', 'polar', 'puschel', 'funkeln'), lava: v('Lava', 'legendaer', 'lava', 'lava', 'spitz', 'flamme'),
  kristall: v('Regenbogenkristall', 'legendaer', 'kristall', 'kristall', 'rund', 'kristall'),
};
export const OLD_FURS = ['klassisch', 'honig', 'schoko', 'vanille', 'nebel', 'erdbeer', 'minze', 'himmel', 'lavendel', 'melone', 'panda', 'galaxie'];

const GENE_KEYS = ['b', 'p', 'e', 'x'], TABLE = { b: BASES, p: PATTERNS, e: EARS, x: FEATURES };
/** Prüft Erbanlagen von außen (Spielstand, Freunde). Unbekanntes wird zum Normalfall. */
export function cleanGenes(g, fallback = VARIANTS.klassisch.genes) {
  if (!g || typeof g !== 'object') return null;
  const out = {}; for (const k of GENE_KEYS) out[k] = typeof g[k] === 'string' && Object.prototype.hasOwnProperty.call(TABLE[k], g[k]) ? g[k] : fallback[k];
  return out;
}
export const genesOf = fur => VARIANTS[fur]?.genes || VARIANTS.klassisch.genes;
export const geneKey = g => GENE_KEYS.map(k => g[k]).join('.');
const BY_KEY = Object.fromEntries(Object.entries(VARIANTS).map(([id, x]) => [geneKey(x.genes), id]));
/** Die Variante mit genau diesen Anlagen, sonst null. */
export const variantOf = g => BY_KEY[geneKey(g)] || null;
export const isMutant = g => MUTATIONS.some(m => g[m.k] === m.v);

/** Das Aussehen eines Capybaras: seine eigenen Anlagen, wenn es ein Mischling ist, sonst die der Variante. */
export const looksOf = c => (c.fur === 'eigen' && c.genes) ? c.genes : genesOf(c.fur);

const EAR_WORD = { spitz: 'Spitzohr', puschel: 'Puschel', schlapp: 'Schlappohr', klein: 'Knopfohr' };
const FEATURE_WORD = { sommersprossen: 'Sprossen', locke: 'Locken', blatt: 'Blatt', fuehler: 'Fühler', herz: 'Herz', funkeln: 'Funkel', flamme: 'Flammen', kristall: 'Zacken', hoernchen: 'Horn', zweiauge: 'Zweiaug', sternstaub: 'Sternstaub' };
/** Ein Name für eine Mischung, zum Beispiel „Tiger-Minze“. */
export function mixName(g) {
  const id = variantOf(g); if (id) return VARIANTS[id].name;
  const from = Object.values(VARIANTS).find(x => x.genes.p === g.p && g.p !== 'keins');
  const second = BASES[g.b].name, first = from ? from.name.replace('streifen', '').replace('flecken', '') : FEATURE_WORD[g.x] || EAR_WORD[g.e] || null;
  return first && first !== second ? `${first}-${second}` : second;
}
/** Kurze Beschreibung der Anlagen für das Album und die Vorschau. */
export const describe = g => [BASES[g.b].name, g.p !== 'keins' && PATTERNS[g.p], EARS[g.e], g.x !== 'keins' && FEATURES[g.x]].filter(Boolean).join(', ');

/** Mischt zwei Capybaras. rnd liefert Zahlen von 0 bis 1. */
export function breed(a, b, rnd = Math.random) {
  const ga = looksOf(a), gb = looksOf(b), g = {};
  for (const k of GENE_KEYS) g[k] = rnd() < 0.5 ? ga[k] : gb[k];
  let mutation = null;
  if (rnd() < MUTATION_CHANCE) { mutation = MUTATIONS[Math.floor(rnd() * MUTATIONS.length)]; g[mutation.k] = mutation.v; }
  return { genes: g, mutation: mutation?.v || null };
}

/** Das nächste alte Fell, damit Freunde mit einer alten Version ein ähnliches Capybara sehen. */
export function nearestOld(g) {
  const id = variantOf(g); if (id && OLD_FURS.includes(id)) return id;
  const hex = BASES[g.b].base, rgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), [r, gg, bb] = rgb(hex);
  let best = 'klassisch', d0 = Infinity;
  for (const id of OLD_FURS) { const [r2, g2, b2] = rgb(BASES[id].base), d = (r - r2) ** 2 + (gg - g2) ** 2 + (bb - b2) ** 2; if (d < d0) { d0 = d; best = id; } }
  return best;
}

/** Ein kurzer Schlüssel für das Aussehen, etwa für Bildspeicher in Spielen. */
export const lookKey = c => c.fur === 'eigen' && c.genes ? `g:${geneKey(c.genes)}` : c.fur;
export function lookFromKey(k) {
  if (typeof k !== 'string' || !k.startsWith('g:')) return { fur: k };
  const [b, p, e, x] = k.slice(2).split('.'); return { fur: 'eigen', genes: cleanGenes({ b, p, e, x }) };
}
