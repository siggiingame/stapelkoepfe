// Trend-Regal: Jeden Monat steht etwas anderes im Regal. Keine Kostüme und keine Felle,
// sondern Tänze für die Tanzparty, Sprüche, die die Capys dann sagen, und Sticker fürs Album.
//
// Erweitern: einfach unten in SHELVES ein Regal oder ein Teil dazuschreiben. Jedes Teil braucht
// eine eigene id, einen Namen, einen Preis und je nach Art:
//   tanz:    moves  – Posen, die die Bande bei der Tanzparty nacheinander macht
//   spruch:  lines  – Sätze, die die Capys ab und zu sagen
//   sticker: draw   – Zeichnung, Nullpunkt in der Mitte, etwa 100 groß
// Die Regale wechseln am Monatsanfang der Reihe nach. Alles Gekaufte bleibt für immer.

import { INK, P, E, R, ink, line, flat, inside, at, starPath, HEART } from './pen.js';

const MOVES = ['dance', 'twirl', 'cheer', 'bow', 'flex', 'float', 'conduct', 'peek', 'salute', 'heroic', 'proud', 'yay', 'wave', 'love', 'spell', 'giggle'];

export const SHELVES = [
  [ // Wellen und Wiese
    { id: 'wackelwelle', kind: 'tanz', name: 'Wackelwelle', price: 300, moves: ['dance', 'twirl', 'dance', 'cheer'] },
    { id: 'wiesenweisheiten', kind: 'spruch', name: 'Wiesenweisheiten', price: 200, lines: ['Gras ist auch nur Salat.', 'Erst baden, dann denken.', 'Jeder Tag ist ein Snacktag.'] },
    { id: 'sticker_welle', kind: 'sticker', name: 'Welle', price: 150, draw: c => { for (let i = 0; i < 3; i++) line(c, `M-50 ${-14 + i * 18} q12 -12 25 0 t25 0 t25 0 t25 0`, 7, ['#4fb8e0', '#7fd0f0', '#bfe9ff'][i]); } },
    { id: 'sticker_kleeblatt', kind: 'sticker', name: 'Kleeblatt', price: 150, draw: c => { for (let a = 0; a < 4; a++) at(c, 0, 0, () => ink(c, P('M0 0 C-30 -20 -20 -50 0 -36 C20 -50 30 -20 0 0Z'), '#6fcf6a', 4), a * Math.PI / 2); line(c, 'M0 0 Q10 30 4 50', 5, '#3f9a4a'); } },
  ],
  [ // Glitzer und Bühne
    { id: 'spotlicht', kind: 'tanz', name: 'Scheinwerfer-Schritt', price: 350, moves: ['bow', 'heroic', 'twirl', 'bow'] },
    { id: 'buehnensprueche', kind: 'spruch', name: 'Bühnensprüche', price: 200, lines: ['Licht an, Capy an!', 'Noch eine Zugabe?', 'Ich hab Lampenfieber. Nein, doch nicht.'] },
    { id: 'sticker_mikro', kind: 'sticker', name: 'Mikrofon', price: 150, draw: c => { ink(c, R(-8, 0, 16, 50, 6), '#5a5a6a', 4); ink(c, E(0, -14, 24, 28), '#c7b4ff', 4); for (let y = -30; y < 6; y += 9) line(c, `M-18 ${y} H18`, 2, '#9f86f0'); } },
    { id: 'sticker_stern', kind: 'sticker', name: 'Glitzerstern', price: 150, draw: c => { ink(c, starPath(46, 0.45), '#ffd84a', 5); flat(c, starPath(18, 0.45), '#fff6c0'); } },
  ],
  [ // Regen und Gemütlichkeit
    { id: 'pfuetzenhopser', kind: 'tanz', name: 'Pfützenhopser', price: 300, moves: ['yay', 'cheer', 'yay', 'giggle'] },
    { id: 'kuschelsprueche', kind: 'spruch', name: 'Kuschelsprüche', price: 200, lines: ['Decke? Decke!', 'Regen klingt wie Popcorn.', 'Heute bleiben wir drin.'] },
    { id: 'sticker_schirm', kind: 'sticker', name: 'Regenschirm', price: 150, draw: c => { ink(c, P('M-50 0 C-50 -40 50 -40 50 0 C40 -8 30 -8 25 0 C18 -8 8 -8 0 0 C-8 -8 -18 -8 -25 0 C-30 -8 -40 -8 -50 0Z'), '#ff8ac0', 4); line(c, 'M0 0 V40 Q0 50 -10 46', 5); } },
    { id: 'sticker_tasse', kind: 'sticker', name: 'Kakaotasse', price: 150, draw: c => { ink(c, R(-30, -24, 60, 56, 12), '#ffe9c8', 4); line(c, 'M30 -10 C50 -10 50 20 30 20', 6); flat(c, E(0, -20, 26, 6), '#8a5a3a'); for (const x of [-10, 10]) line(c, `M${x} -34 q6 -8 0 -16`, 3, '#c9b0a0'); } },
  ],
  [ // Weltall
    { id: 'schwebeschritt', kind: 'tanz', name: 'Schwebeschritt', price: 350, moves: ['float', 'spell', 'float', 'wave'] },
    { id: 'sternsprueche', kind: 'spruch', name: 'Sternensprüche', price: 200, lines: ['Ich zähl die Sterne. Bin bei drei.', 'Der Mond ist ein Keks.', 'Hallo, Weltall!'] },
    { id: 'sticker_rakete', kind: 'sticker', name: 'Rakete', price: 150, draw: c => { ink(c, P('M0 -50 C20 -30 20 10 14 30 H-14 C-20 10 -20 -30 0 -50Z'), '#f4f1ff', 4); ink(c, E(0, -10, 8), '#7fe0ff', 3); flat(c, P('M-10 30 L0 52 L10 30Z'), '#ff9640'); for (const s of [-1, 1]) ink(c, P(`M${s * 14} 10 L${s * 30} 34 L${s * 14} 30Z`), '#b49cf0', 3); } },
    { id: 'sticker_planet', kind: 'sticker', name: 'Ringplanet', price: 150, draw: c => { ink(c, E(0, 0, 30), '#ffb35a', 4); line(c, E(0, 0, 54, 14, -0.3), 5, '#c7b4ff'); } },
  ],
  [ // Sport und Sommer
    { id: 'siegerjubel', kind: 'tanz', name: 'Siegerjubel', price: 300, moves: ['flex', 'cheer', 'proud', 'flex'] },
    { id: 'trainersprueche', kind: 'spruch', name: 'Trainersprüche', price: 200, lines: ['Und eins, und zwei, und Snack!', 'Dehnen nicht vergessen.', 'Ich bin schneller als mein Schatten.'] },
    { id: 'sticker_pokal', kind: 'sticker', name: 'Pokal', price: 150, draw: c => { ink(c, P('M-30 -40 H30 C30 0 16 14 0 14 C-16 14 -30 0 -30 -40Z'), '#ffd84a', 4); for (const s of [-1, 1]) line(c, `M${s * 30} -30 C${s * 50} -30 ${s * 46} 0 ${s * 20} 0`, 5); ink(c, R(-20, 26, 40, 14, 4), '#c98a4a', 4); line(c, 'M0 14 V26', 6); } },
    { id: 'sticker_eis', kind: 'sticker', name: 'Eis am Stiel', price: 150, draw: c => { ink(c, R(-24, -46, 48, 66, 22), '#ff9ed8', 4); flat(c, R(-24, -46, 48, 22, 22), '#fff6e8'); ink(c, R(-6, 20, 12, 30, 4), '#e8c08a', 3); } },
  ],
  [ // Nacht und Wald
    { id: 'gluehwuermchen', kind: 'tanz', name: 'Glühwürmchen-Wiegen', price: 300, moves: ['love', 'conduct', 'twirl', 'love'] },
    { id: 'lagerfeuersprueche', kind: 'spruch', name: 'Lagerfeuersprüche', price: 200, lines: ['Wer erzählt die nächste Geschichte?', 'Die Eule sagt Gute Nacht.', 'Noch ein Stück Holz?'] },
    { id: 'sticker_pilz', kind: 'sticker', name: 'Glückspilz', price: 150, draw: c => { ink(c, P('M-46 0 C-46 -40 46 -40 46 0Z'), '#ff6f7a', 4); for (const [x, y] of [[-20, -16], [8, -24], [26, -8]]) flat(c, E(x, y, 6), '#fff'); ink(c, R(-14, 0, 28, 34, 8), '#fff6e8', 4); } },
    { id: 'sticker_mond', kind: 'sticker', name: 'Schlafmond', price: 150, draw: c => { ink(c, P('M10 -46 C-30 -40 -40 20 6 40 C-50 40 -60 -40 10 -46Z'), '#fff3a8', 4); line(c, 'M-14 -2 q4 4 8 0', 3); } },
  ],
];
export const TRENDS = Object.fromEntries(SHELVES.flat().map(t => [t.id, t]));

/** Welches Regal steht in diesem Monat? Für alle gleich. */
export function shelfOf(now) { const d = new Date(now); return SHELVES[(d.getFullYear() * 12 + d.getMonth()) % SHELVES.length]; }
/** Wann wechselt das Regal? */
export function nextShelf(now) { const d = new Date(now); return new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime(); }
/** Kaufen. Nur was im Regal dieses Monats steht. */
export function buyTrend(s, id, now) {
  const t = TRENDS[id]; if (!t || !shelfOf(now).includes(t)) return { ok: false, why: 'weg' }; if (s.trends[id]) return { ok: false, why: 'hast' };
  if (s.coins < t.price) return { ok: false, why: 'geld', missing: t.price - s.coins }; s.coins -= t.price; s.trends[id] = true; return { ok: true, t };
}
/** Tänze der Party: der Grundtanz und alle gekauften. */
export function danceMoves(s) { return [['dance', 'cheer', 'twirl', 'dance'], ...Object.keys(s.trends || {}).map(id => TRENDS[id]).filter(t => t?.kind === 'tanz').map(t => t.moves)]; }
/** Gekaufte Sprüche, die die Capys zusätzlich sagen. */
export const trendLines = s => Object.keys(s.trends || {}).flatMap(id => TRENDS[id]?.kind === 'spruch' ? TRENDS[id].lines : []);
export const isMove = m => MOVES.includes(m);
export function cleanTrends(raw) { const out = {}; for (const [id, v] of Object.entries(raw && typeof raw === 'object' ? raw : {})) if (Object.prototype.hasOwnProperty.call(TRENDS, id) && v === true) out[id] = true; return out; }
