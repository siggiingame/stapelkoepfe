// Reiseziele und Fundstücke. Nur Daten, damit auch der Spielstand sie prüfen kann.

/** Reiseziele. need: ab welcher Stufe. finds: was man dort finden kann, das erste ist häufig. */
export const DESTS = {
  strand: { name: 'Sonnenstrand', hours: 2, need: 1, finds: ['muschel', 'muschel', 'perle'], sky: ['#9fdcf5', '#ffe9b8'], ground: '#f5d38a' },
  wald: { name: 'Moosgrund', hours: 3, need: 1, finds: ['moos', 'moos', 'feder'], sky: ['#cfeccf', '#9fd08a'], ground: '#5d8f43' },
  berg: { name: 'Nebelberge', hours: 4, need: 4, finds: ['feder', 'kristall', 'kristall'], sky: ['#d8e4f5', '#b8c8e0'], ground: '#8a8494' },
  wueste: { name: 'Kaktustal', hours: 5, need: 6, finds: ['sand', 'sand', 'kristall'], sky: ['#ffd8a0', '#ffb070'], ground: '#e8b56a' },
  lagune: { name: 'Glitzerlagune', hours: 6, need: 8, finds: ['perle', 'muschel', 'perle'], sky: ['#7fd6e6', '#bfefff'], ground: '#4fb3d8' },
  eis: { name: 'Eisberge', hours: 8, need: 10, finds: ['kristall', 'feder', 'sternstaub'], sky: ['#e6f7ff', '#bfe6ff'], ground: '#f4fbff' },
  vulkan: { name: 'Vulkaninsel', hours: 10, need: 13, finds: ['lava', 'lava', 'sternstaub'], sky: ['#ff9f8a', '#ffd06a'], ground: '#6a3a3a' },
  sterne: { name: 'Sternwarte', hours: 12, need: 16, finds: ['sternstaub', 'kristall', 'sternstaub'], sky: ['#2b2f7a', '#7a68c9'], ground: '#3a357f' },
};
/** Fundstücke. Drei gleiche kann man auf dem Markt tauschen. */
export const FINDS = {
  muschel: { name: 'Muschel', coins: 30 }, moos: { name: 'Mooskissen', coins: 30 }, sand: { name: 'Sanddose', coins: 40 }, feder: { name: 'Glücksfeder', coins: 50 },
  perle: { name: 'Perle', coins: 70 }, kristall: { name: 'Kristall', coins: 80 }, lava: { name: 'Lavastein', coins: 90 }, sternstaub: { name: 'Sternstaub', coins: 140 },
};
export const TRADE = 3;
