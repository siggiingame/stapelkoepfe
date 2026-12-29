// Die Schatzkisten für Fell-Box und Kostüm-Box, im selben Comic-Strich wie alles andere.
// Nullpunkt ist die Mitte der Kiste, sie ist etwa 250 breit und 210 hoch.

import { P, E, R, ink, line, flat, inside, at, cel, starPath, glow, TAU } from './pen.js';

/** Farben der beiden Kisten. Die Fell-Box ist lila, die Kostüm-Box türkis, beide mit Gold. */
export const BOX_LOOK = {
  fur: { base: '#8b45ea', shade: '#5d24b4', light: '#a874ff', glow: '178,102,255', word: 'FELL' },
  wear: { base: '#17b3a8', shade: '#0c7f7a', light: '#4fe0d2', glow: '79,224,210', word: 'KOSTÜM' },
};
const GOLD = '#ffc83a', GOLD_S = '#ef8f17';
/** Lichtfarbe je Stufe. */
export const TIER_GLOW = { normal: '143,209,106', selten: '79,179,255', episch: '182,124,255', legendaer: '255,190,40' };
export const TIER_COL = { normal: '#8fd16a', selten: '#4fb3ff', episch: '#b67cff', legendaer: '#ffb020' };

/** Lichtstrahlen hinter der Kiste. */
export function rays(c, t, rgb, r = 260, alpha = 0.55, n = 12) {
  glow(c, 0, 0, r * 0.9, rgb, alpha);
  at(c, 0, 0, () => {
    for (let i = 0; i < n; i++) {
      const a = i * TAU / n, w = 0.11;
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, a - w, a + w); c.closePath();
      const g = c.createRadialGradient(0, 0, 10, 0, 0, r); g.addColorStop(0, `rgba(${rgb},${alpha})`); g.addColorStop(1, `rgba(${rgb},0)`);
      c.fillStyle = g; c.fill();
    }
  }, t * 0.25);
}

/** Kleine Funkelsterne um die Kiste. */
export function twinkles(c, t, list = [[-150, -120, 14], [140, -150, 11], [170, 10, 9], [-175, 40, 10], [60, -190, 8], [-90, -200, 7]]) {
  for (const [x, y, r] of list) { const k = 0.55 + 0.45 * Math.sin(t * 3 + x); at(c, x, y, () => flat(c, starPath(r * k, 0.32, 4), '#fff6c0', 0.95)); }
}

const LID = 'M-122 -18 C-124 -78 -104 -112 -64 -112 H64 C104 -112 124 -78 122 -18 Z';
const BODY = 'M-116 -24 H116 V70 C116 84 106 92 92 92 H-92 C-106 92 -116 84 -116 70 Z';

function octagon(r) { const p = new Path2D(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + TAU / 16; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); return p; }

/**
 * Zeichnet die Kiste. open: 0 zu, 1 Deckel ganz auf. Die Beschriftung ist das eigene Zeichen der App.
 */
export function drawBox(c, kind, { open = 0 } = {}) {
  const k = BOX_LOOK[kind] || BOX_LOOK.fur;
  flat(c, E(0, 98, 132, 18), '#1b0b35', 0.35);
  // Korpus
  const body = P(BODY);
  cel(c, body, k.base, k.shade, -10, -6);
  inside(c, body, () => {
    for (const x of [-72, 72]) { flat(c, R(x - 17, -30, 34, 130, 4), GOLD_S); flat(c, R(x - 17, -30, 28, 130, 4), GOLD); }
    flat(c, R(-118, -26, 236, 10, 4), k.shade, 0.6);
  });
  line(c, body, 5);
  // Goldrand unten und Eckbeschläge
  cel(c, P('M-122 62 H122 V78 C122 92 110 98 96 98 H-96 C-110 98 -122 92 -122 78 Z'), GOLD, GOLD_S, -4, -5);
  for (const s of [-1, 1]) at(c, s * 106, 82, () => { c.scale(s, 1); cel(c, P('M-24 -22 L18 -22 L22 18 L-20 18 Q-28 18 -28 8 Z'), GOLD, GOLD_S, -4, -4, 4.5); });
  // Stern an der Seite
  at(c, -94, 22, () => ink(c, starPath(15, 0.5), GOLD, 4), -0.2);
  // Schild mit Krone
  at(c, 0, 26, () => {
    cel(c, octagon(54), GOLD, GOLD_S, -4, -5);
    ink(c, octagon(42), k.shade, 4);
    flat(c, octagon(38), k.base, 1);
    at(c, 0, -50, () => cel(c, P('M-22 8 L-26 -14 L-12 -4 L0 -20 L12 -4 L26 -14 L22 8 Z'), GOLD, GOLD_S, -3, -3, 3.5));
    word(c, 'CAPY', 0, -10, 21, '#fff');
    word(c, k.word, 0, 14, k.word.length > 4 ? 15 : 21, GOLD);
  });
  // Deckel: klappt nach hinten oben auf
  at(c, 0, -18, () => {
    c.translate(0, -open * 40); c.rotate(-open * 0.35); c.translate(0, open * 10);
    const lid = P(LID);
    at(c, 0, 18, () => {
      cel(c, lid, k.light, k.base, -10, 10);
      inside(c, lid, () => { for (const x of [-72, 72]) { flat(c, R(x - 18, -130, 36, 140, 4), GOLD_S); flat(c, R(x - 18, -130, 30, 140, 4), GOLD); } flat(c, E(-60, -88, 30, 10, -0.3), '#fff', 0.25); });
      line(c, lid, 5);
      cel(c, R(-128, -30, 256, 24, 10), GOLD, GOLD_S, -4, -5);
      at(c, 0, -76, () => cel(c, starPath(30, 0.52), '#ffe066', GOLD_S, -3, -4, 4.5), 0.08);
    });
  });
}

function word(c, text, x, y, size, col) {
  c.font = `400 ${size}px "Lilita One", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.lineWidth = size * 0.32; c.strokeStyle = '#2b1050'; c.strokeText(text, x, y); c.fillStyle = col; c.fillText(text, x, y);
}

/** Das Fragezeichen für Geheimes: nur die Farbe der Stufe, kein Bild, kein Umriss. */
export function secret(c, tier, r = 40) {
  const col = TIER_COL[tier] || TIER_COL.normal;
  ink(c, E(0, 0, r), col, 4); flat(c, E(-r * 0.3, -r * 0.35, r * 0.35, r * 0.2, -0.5), '#fff', 0.35);
  word(c, '?', 0, r * 0.06, r * 1.2, '#fff');
}
