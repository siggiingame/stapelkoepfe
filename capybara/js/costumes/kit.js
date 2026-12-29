// Werkzeug für die Kostüme: dieselben Stifte wie überall, dazu ein paar Grundformen.

export { INK, TAU, P, E, R, ink, line, flat, inside, at, cel, starPath, HEART } from '../pen.js';
import { INK, TAU, P, E, ink, line, flat, inside, at, cel } from '../pen.js';

export const BODY_D = 'M-66 -160 C-108 -140 -134 -96 -134 -50 C-134 -12 -108 0 -70 0 L70 0 C108 0 134 -12 134 -50 C134 -96 108 -140 66 -160 Z';
export const HEM = 'M-150 -190 H150 V-34 Q0 -14 -150 -34Z';
export const LONG = 'M-150 -190 H150 V20 H-150Z';
/** Oberteil in einer Farbe mit Schattenkante. hem ist der Umriss, der Saum wird nachgezogen, wenn er nicht bis unten geht. */
export function top(c, base, shade, hem = HEM) {
  const p = P(hem); flat(c, p, shade); inside(c, p, () => at(c, -12, -6, () => flat(c, P(BODY_D), base)));
}
export const hemLine = (c, y = -34, w = 5, col = INK) => line(c, `M-150 ${y} Q0 ${y + 20} 150 ${y}`, w, col);
export const shine = (c, x, y, rx, ry, rot = -0.5, a = 0.55) => flat(c, E(x, y, rx, ry, rot), '#fff', a);
export const dots = (c, list, r, col) => { for (const [x, y] of list) flat(c, E(x, y, r), col); };
export function flower(c, x, y, r, col, mid = '#ffd23f', w = 3.5) {
  at(c, x, y, () => { const p = new Path2D(); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - 1.57; p.addPath(E(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.52)); } ink(c, p, null, w * 2); flat(c, p, col); ink(c, E(0, 0, r * 0.4), mid, w * 0.6); });
}
export function leaf(c, x, y, s, rot, col = '#5cb85c') { at(c, x, y, () => { ink(c, P('M0 0 C4 -14 22 -18 34 -8 C26 6 10 10 0 0Z'), col, 4 / s); line(c, 'M4 -2 Q16 -6 26 -7', 2.4 / s, '#3b8a43'); }, rot, s); }
export const DOME = P('M-66 10 C-70 -56 -36 -74 0 -74 C36 -74 70 -56 66 10 C30 -2 -30 -2 -66 10Z');
/** Kragen um den Hals, für Mäntel. */
export const COLLAR = P('M-90 -152 C-76 -112 -40 -94 0 -94 C40 -94 76 -112 90 -152 L74 -166 C56 -136 34 -126 0 -126 C-34 -126 -56 -136 -74 -166Z');

/** Umhang hinter der Figur. w schwingt mit der Zeit. */
export function cape(c, t, base, shade, len = 0, lining = null) {
  const w = Math.sin(t * 1.8) * 7, y = -12 + len;
  if (lining) cel(c, P(`M-74 -160 C-134 -120 -174 -60 ${-182 + w} ${y + 4} Q0 ${y + 30} ${182 + w} ${y + 4} C174 -60 134 -120 74 -160Z`), lining, lining, 0, 0);
  cel(c, P(`M-70 -160 C-128 -120 -168 -60 ${-176 + w} ${y} Q-140 ${y - 14} -118 ${y + 6} Q-80 ${y - 10} -50 ${y + 8} H50 Q80 ${y - 10} 118 ${y + 6} Q140 ${y - 14} ${176 + w} ${y} C168 -60 128 -120 70 -160Z`), base, shade, -6, -5);
}
export function capeStraps(c, col, clasp = '#ffd23f') {
  line(c, 'M-78 -152 C-54 -116 54 -116 78 -152', 17); line(c, 'M-78 -152 C-54 -116 54 -116 78 -152', 8, col);
  cel(c, E(0, -112, 12), clasp, clasp, -3, -3, 4.5);
}
/** Zwei gespiegelte Flügel hinter dem Rücken. */
export function wings(c, d, base, shade, more, spread = 0) {
  for (const s of [-1, 1]) at(c, 0, 0, () => { c.scale(s, 1); c.rotate(-spread); cel(c, P(d), base, shade, -6, -6); more?.(c); });
}
/** Glaskuppel um den ganzen Kopf, vom Scheitel aus gemessen. */
export function bubble(c, rim = '#cfd8e6', rimS = '#9aa8bd') {
  const g = E(0, 92, 142, 132); flat(c, g, '#dff4ff', 0.22); line(c, g, 6); line(c, g, 3, '#ffffff');
  inside(c, g, () => { c.globalAlpha *= 0.7; line(c, 'M-110 40 Q-100 -10 -60 -30', 12, '#fff'); line(c, 'M-118 80 Q-118 70 -116 62', 10, '#fff'); });
  cel(c, P('M-118 196 Q0 236 118 196 L112 222 Q0 260 -112 222Z'), rim, rimS, -4, -4);
}
/** Ein Schriftzeichen, zum Beispiel ein Symbol auf der Brust. */
export function glyph(c, ch, x, y, size, col) { c.fillStyle = col; c.font = `400 ${size}px "Lilita One", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, x, y); }
/** Glänzende Pailletten. */
export function sequins(c, list, cols) { list.forEach(([x, y], i) => { flat(c, E(x, y, 5), cols[i % cols.length]); flat(c, E(x - 1.5, y - 1.5, 1.6), '#fff', 0.9); }); }
export const grid = (n, x0, y0, dx, dy, f) => { for (let i = 0; i < n; i++) f(x0 + (i % 6) * dx + (Math.floor(i / 6) % 2) * dx / 2, y0 + Math.floor(i / 6) * dy, i); };

/** Das gerade gezeichnete Aussehen. drawCapy setzt es, damit der Heldenbaukasten weiß, wie er aussehen soll. */
export const LOOK = { cur: null };
