// Entwicklung: Wie ein Capybara als Kind gepflegt wird, entscheidet über seine Form als Erwachsenes.
// Die Formen sind kleine Zeichen in Fellfarben. Sie passen deshalb zu jeder Fellvariante, auch zu gemischten.

import { INK, P, E, R, ink, line, flat, at, cel, starPath, HEART } from './pen.js';

/** Was ein Capy zählt, solange es noch keine Form hat. */
export const CARE = ['essen', 'knobeln', 'sport', 'kuscheln', 'baden', 'schlafen', 'mode'];
/** Ab so vielen gezählten Pflegeschritten und wenn es groß ist, entscheidet sich die Form. */
export const FORM_CARE = 40;
const GAME_CARE = { memo: 'knobeln', kiste: 'knobeln', perlen: 'knobeln', pfeile: 'knobeln', aufraeumen: 'knobeln', paare: 'knobeln', werkstatt: 'knobeln', modenschau: 'mode' };
export const careOfGame = id => GAME_CARE[id] || 'sport';

const bow = (c, col, shade) => { for (const k of [-1, 1]) cel(c, P(`M0 0 C${k * 14} -16 ${k * 30} -14 ${k * 30} 0 C${k * 30} 14 ${k * 14} 16 0 0Z`), col, shade, -2, -2, 4); cel(c, E(0, 0, 7, 8), shade, shade, 0, 0, 4); };

export const FORMS = {
  schlemmer: { name: 'Schlemmer-Capy', care: 'essen', text: 'Hat immer gut gegessen und ist schön rund und zufrieden.',
    body(c, f) { flat(c, E(0, -60, 92, 70), f.light, 0.9); at(c, 0, -64, () => flat(c, P(HEART), '#ff8b8b', 0.55), 0, 1.5); },
    head(c, f) { for (const [x, y] of [[34, 70], [44, 64], [-30, 72]]) flat(c, E(x, y, 3.2), '#c98a4a'); for (const s of [-1, 1]) flat(c, E(s * 94, 34, 22, 15), '#ff8b8b', 0.5); } },
  brille: { name: 'Brillen-Capy', care: 'knobeln', text: 'Hat viel geknobelt und trägt jetzt eine kluge Brille.',
    head(c, f, face) { if (face) return; for (const s of [-1, 1]) { line(c, E(s * 73, -26, 31), 7); line(c, E(s * 73, -26, 31), 3, '#c9a14a'); flat(c, E(s * 73 - 12, -38, 8, 5, -0.5), '#fff', 0.5); } line(c, 'M-42 -30 Q0 -40 42 -30', 6); line(c, 'M-104 -32 L-118 -36 M104 -32 L118 -36', 6); } },
  sport: { name: 'Sport-Capy', care: 'sport', text: 'Ist viel gerannt und gesprungen und hat Kraft für zwei.',
    head(c, f, face, hat) { if (hat) return; const b = P('M-88 -70 C-50 -96 50 -96 88 -70 L84 -50 C48 -74 -48 -74 -84 -50Z'); cel(c, b, '#ff5d6c', '#d13a4c', -2, -2, 4.5); line(c, 'M-80 -62 C-46 -84 46 -84 80 -62', 3.5, '#fff'); },
    over(c) { for (const s of [-1, 1]) { cel(c, R(s * 62 - 22, -40, 44, 16, 6), '#ff5d6c', '#d13a4c', -1, -1, 4); line(c, `M${s * 62 - 20} -32 H${s * 62 + 20}`, 2.5, '#fff'); } } },
  pluesch: { name: 'Plüsch-Capy', care: 'kuscheln', text: 'Wurde so viel gekuschelt, dass das Fell ganz flauschig ist.',
    head(c, f, face, hat) {
      for (const s of [-1, 1]) cel(c, P(`M${s * 100} 0 C${s * 128} 4 ${s * 140} 22 ${s * 126} 34 C${s * 144} 44 ${s * 138} 70 ${s * 116} 72 C${s * 124} 90 ${s * 100} 98 ${s * 90} 84Z`), f.base, f.shade, -2, -2, 4.5);
      if (!hat) cel(c, P('M-40 -96 C-46 -124 -20 -132 -8 -114 C-2 -138 26 -136 24 -112 C40 -126 58 -108 40 -94Z'), f.light, f.shade, -2, -2, 4.5);
    },
    over(c, f) { cel(c, P('M-62 -122 L-46 -96 L-30 -120 L-14 -94 L0 -120 L14 -94 L30 -120 L46 -96 L62 -122 C40 -104 -40 -104 -62 -122Z'), f.light, f.shade, -2, -2, 4.5); } },
  glanz: { name: 'Glanz-Capy', care: 'baden', text: 'Liebt das Baden und glänzt jetzt wie frisch poliert.',
    body(c) { flat(c, P('M-60 -150 C-80 -110 -86 -70 -78 -30 L-62 -30 C-70 -70 -64 -110 -46 -150Z'), '#ffffff', 0.45); },
    head(c, f, face, hat, t = 0) {
      flat(c, P('M-70 -78 C-50 -94 -20 -98 4 -92 C-20 -86 -48 -76 -62 -62Z'), '#ffffff', 0.6);
      for (const [x, y, r, k] of [[-118, -64, 13, 0], [122, -34, 10, 1.7], [104, -100, 8, 3.1], [-104, 84, 7, 2.2]]) at(c, x, y, () => ink(c, starPath(r * (0.75 + 0.25 * Math.sin(t * 3 + k)), 0.35), '#fffbe0', 2.5));
      at(c, 118, 70, () => { ink(c, E(0, 0, 12), 'rgba(190,235,255,.55)', 2.5); flat(c, E(-4, -4, 3.5), '#fff'); });
    } },
  traeumer: { name: 'Träumer-Capy', care: 'schlafen', text: 'Hat viel geschlafen und trägt seine Schlafmaske immer bei sich.',
    head(c, f, face, hat) {
      for (const s of [-1, 1]) for (const [x, y, r] of [[80, 18, 6.5], [98, 6, 4.5], [66, 30, 3.5]]) at(c, s * x, y, () => ink(c, starPath(r, 0.42), '#ffe066', 2));
      if (hat) return; cel(c, P('M-84 -86 C-60 -104 60 -104 84 -86 L82 -66 C50 -82 -50 -82 -82 -66Z'), '#a98be8', '#7d62c4', -2, -2, 4.5);
      for (const s of [-1, 1]) line(c, `M${s * 46} -82 q${s * 10} 8 ${s * 20} 0`, 3.5, '#fff');
      at(c, 0, -86, () => ink(c, P('M4 -10 A10 10 0 1 0 9 7 A8 8 0 1 1 4 -10Z'), '#ffe066', 2.5));
    } },
  mode: { name: 'Mode-Capy', care: 'mode', text: 'Hat ständig neue Sachen anprobiert und hat einen Blick für Stil.',
    head(c, f, face, hat) {
      for (const s of [-1, 1]) line(c, `M${s * 50} -48 l${s * -8} -12 M${s * 64} -54 l${s * -3} -14 M${s * 80} -54 l${s * 3} -14 M${s * 94} -46 l${s * 8} -11`, 5);
      flat(c, E(54, 40, 4.5), INK);
      if (!hat) at(c, 66, -92, () => bow(c, '#ff6fae', '#d84a8a'), 0.35);
    } },
  sonne: { name: 'Sonnen-Capy', care: null, text: 'Wurde von allem ein bisschen verwöhnt und strahlt wie die Sonne.',
    head(c, f, face, hat) {
      if (hat) return at(c, 96, -60, () => ink(c, E(0, 0, 9), '#ffd23f', 3));
      for (let i = -3; i <= 3; i++) at(c, i * 26, -96 + Math.abs(i) * Math.abs(i) * 2.4, () => { for (let k = 0; k < 5; k++) { c.save(); c.rotate(k * Math.PI * 0.4); cel(c, E(0, -9, 6, 9), i % 2 ? '#ffffff' : '#ffd23f', i % 2 ? '#e8e0c8' : '#e8a317', -1, -1, 3); c.restore(); } ink(c, E(0, 0, 5), '#ff9f2b', 2.5); });
    } },
};

/** Welche Form: die meiste Pflege gewinnt. Ist nichts deutlich vorne, wird es ein Sonnen-Capy. */
export function formOf(care = {}) {
  const total = CARE.reduce((a, k) => a + (care[k] || 0), 0); if (!total) return 'sonne';
  const top = CARE.reduce((a, k) => (care[k] || 0) > (care[a] || 0) ? k : a, CARE[0]);
  if ((care[top] || 0) / total < 0.3) return 'sonne';
  return Object.keys(FORMS).find(id => FORMS[id].care === top);
}
