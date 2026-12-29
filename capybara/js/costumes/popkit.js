// Werkzeug für die Popkultur-Kostüme: Grundformen, die mehrere Themen brauchen.
// Alle Formen sind eigene Entwürfe, keine Figuren oder Marken.

import { P, E, R, ink, line, flat, inside, at, cel, top } from './kit.js';

/** Kopfumriss wie in capy.js, Nullpunkt Kopfmitte. */
export const HEAD_D = 'M-62 -96 C-24 -105 24 -105 62 -96 C96 -87 106 -54 111 -12 C114 16 120 37 116 59 C110 91 62 98 0 98 C-62 98 -110 91 -116 59 C-120 37 -114 16 -111 -12 C-106 -54 -96 -87 -62 -96 Z';

/** Gesichtsteile allein sind oft nur Striche. Im Laden und Schrank liegen sie auf einem hellen Kopf, damit man sie erkennt. */
export function faceIcon(draw) {
  return c => { flat(c, P(HEAD_D), '#f6ead8'); line(c, P(HEAD_D), 4, '#e0ccae'); for (const s of [-1, 1]) flat(c, E(s * 73, -26, 13, 15), '#dccab0'); flat(c, E(0, 34, 40, 30), '#ead8bc'); draw(c, 0.6); };
}

/** Mütze mit Umschlag. Nullpunkt oben auf dem Scheitel. */
export function beanie(c, base, shade, cuff, stripe, pom) {
  const d = P('M-68 14 C-72 -52 -38 -72 0 -72 C38 -72 72 -52 68 14 C30 2 -30 2 -68 14Z');
  cel(c, d, base, shade, -8, -4); if (stripe) inside(c, d, () => line(c, 'M-80 -30 Q0 -44 80 -30', 12, stripe)); line(c, d, 5);
  cel(c, P('M-76 16 C-80 -2 -72 -12 -62 -13 C-22 -24 22 -24 62 -13 C72 -12 80 -2 76 16 C74 24 66 24 60 22 C22 12 -22 12 -60 22 C-66 24 -74 24 -76 16Z'), cuff, shade, -4, -4);
  if (pom) cel(c, E(0, -80, 18, 17), pom, shade, -4, -4);
}

/** Schirmmütze. side: Schirm zur Seite gedreht. */
export function cap(c, base, shade, brim, side = false) {
  const d = P('M-70 14 C-72 -48 -38 -68 0 -68 C38 -68 72 -48 70 14 Q0 2 -70 14Z');
  if (side) cel(c, P('M50 4 C84 -6 122 0 136 14 C118 26 82 26 52 20Z'), brim, shade, -3, -4);
  cel(c, d, base, shade, -8, -4); inside(c, d, () => line(c, 'M0 -68 V10 M-40 -58 Q-50 -20 -46 10 M40 -58 Q50 -20 46 10', 3, shade)); line(c, d, 5);
  ink(c, E(0, -66, 7, 4), shade, 3);
  if (!side) cel(c, P('M-72 10 Q0 -4 72 10 C70 26 40 32 0 32 C-40 32 -70 26 -72 10Z'), brim, shade, -3, -5);
}

/** Kapuze um den Kopf herum, das Gesicht bleibt frei. */
export function hood(c, base, shade, lining) {
  const d = P('M-134 176 C-152 40 -112 -64 0 -64 C112 -64 152 40 134 176 L106 176 C118 64 90 -12 0 -12 C-90 -12 -118 64 -106 176 Z');
  cel(c, d, base, shade, -8, -6); if (lining) line(c, 'M-106 176 C-118 64 -90 -12 0 -12 C90 -12 118 64 106 176', 6, lining);
}

/** Helm mit offenem Gesicht. */
export function helmet(c, base, shade, more) {
  const d = P('M-124 150 C-138 40 -104 -66 0 -66 C104 -66 138 40 124 150 L102 150 C108 70 92 4 0 4 C-92 4 -108 70 -102 150 Z');
  cel(c, d, base, shade, -8, -6); more?.(c, d);
}

/** Jacke über dem Bauch: Oberteil, Reißverschluss oder Knopfleiste, Taschen. */
export function jacket(c, base, shade, { zip, pocket, trim, long = false } = {}) {
  top(c, base, shade, long ? 'M-150 -190 H150 V20 H-150Z' : undefined);
  if (zip) line(c, 'M0 -150 V-20', 5, zip);
  if (pocket) for (const s of [-1, 1]) line(c, `M${s * 30} -70 L${s * 80} -70 L${s * 84} -36`, 4, pocket);
  if (trim) line(c, 'M-150 -34 Q0 -14 150 -34', 12, trim);
}

/** Kette mit Anhänger. Nullpunkt wie beim Hals, Kinn bei (0, -112). */
export function chain(c, col, pendant, sag = 54) {
  const d = `M-64 -156 Q0 ${-156 + sag * 2} 64 -156`; line(c, d, 9); line(c, d, 5, col);
  for (let i = -3; i <= 3; i++) flat(c, E(i * 16, -156 + sag * (1 - (i / 4) ** 2) - 2, 3), '#ffffff', 0.5);
  at(c, 0, -156 + sag, () => pendant?.(c));
}

/** Halstuch als Dreieck vorne. */
export function kerchief(c, base, shade, more) {
  cel(c, P('M-84 -150 C-60 -126 -30 -118 0 -118 C30 -118 60 -126 84 -150 L60 -112 C40 -96 20 -84 0 -70 C-20 -84 -40 -96 -60 -112Z'), base, shade, -3, -5);
  more?.(c); at(c, 0, -122, () => cel(c, E(0, 0, 13, 10), base, shade, -2, -2, 4));
}

/** Zwei Schulterriemen für Rückenteile. */
export function straps(c, col, w = 13) { for (const s of [-1, 1]) { const d = `M${s * 66} -152 Q${s * 100} -110 ${s * 104} -62`; line(c, d, w + 9); line(c, d, w, col); } }

/** Rechteckiger Aufnäher mit Rand. */
export const patch = (c, x, y, w, h, col, edge = '#ffffff') => { ink(c, R(x - w / 2, y - h / 2, w, h, 5), col, 3.5); line(c, R(x - w / 2 + 4, y - h / 2 + 4, w - 8, h - 8, 3), 1.6, edge); };
/** Großes Zeichen auf der Brust, mit Rand. */
export function badge(c, txt, x, y, size, col, edge = '#2a1a22') {
  c.font = `400 ${size}px "Lilita One", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.lineWidth = size * 0.22; c.strokeStyle = edge; c.strokeText(txt, x, y); c.fillStyle = col; c.fillText(txt, x, y);
}
export { P, E, R, ink, line, flat, inside, at, cel, top };
