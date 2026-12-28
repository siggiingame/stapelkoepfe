// Die Räume. Gezeichnet wird in den Einheiten der Capybaras: Nullpunkt ist die Stelle, an der
// das große Capybara sitzt. v = { l, r, t, b } sind die Bildschirmränder in diesen Einheiten.
//
// back() malt den Hintergrund (nur einmal, dann liegt er als Bild bereit),
// front() malt, was vor dem Capybara liegt: Tisch, Wasser, Bettdecke.

import { INK, TAU, P, E, R, ink, line, flat, inside, at, cel, starPath, HEART, clamp, glow } from './pen.js';
import { WEAR } from './wear.js';

/* ---------- Werkzeug ---------- */

let dotTile;
/** Rasterpunkte wie im gedruckten Comic. */
function halftone(c, x, y, w, h, alpha = 0.1, color = '#ffffff') {
  if (!dotTile) dotTile = {};
  if (!dotTile[color]) {
    const k = document.createElement('canvas'); k.width = k.height = 32;
    const q = k.getContext('2d'); q.fillStyle = color;
    for (const [a, b] of [[8, 8], [24, 24]]) { q.beginPath(); q.arc(a, b, 5, 0, TAU); q.fill(); }
    dotTile[color] = k;
  }
  c.save(); c.globalAlpha *= alpha; c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.translate(x, y); c.scale(0.42, 0.42); c.fillStyle = c.createPattern(dotTile[color], 'repeat');
  c.fillRect(0, 0, w / 0.42, h / 0.42); c.restore();
}

const grad = (c, y0, y1, ...cols) => { const g = c.createLinearGradient(0, y0, 0, y1); cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k)); return g; };
const box = (c, v, y0, y1, fill) => { c.fillStyle = fill; c.fillRect(v.l - 2, y0, v.r - v.l + 4, y1 - y0); };
/** Hügelkante quer über das Bild. */
const ridge = (v, y, amp, len, phase, bottom) => {
  let d = `M${v.l - 10} ${bottom} L${v.l - 10} ${y + Math.sin((v.l - 10) / len + phase) * amp}`;
  for (let x = v.l; x <= v.r + 12; x += 12) d += ` L${x} ${(y + Math.sin(x / len + phase) * amp + Math.sin(x / len * 2.3 + phase * 2) * amp * 0.25).toFixed(1)}`;
  return d + ` L${v.r + 14} ${bottom} Z`;
};
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

export function dayPart(hour) {
  return hour < 5.5 || hour >= 21 ? 'night' : hour < 8.5 ? 'morning' : hour < 17.5 ? 'day' : 'evening';
}
const SKY = {
  morning: ['#7fc4ee', '#ffd9b0', '#fff0cf'], day: ['#58c1f2', '#a5e2f8', '#dff6fb'],
  evening: ['#7a68c9', '#f58f8f', '#ffd08a'], night: ['#1f2668', '#3f48ae', '#8478d6'],
};

function heaven(c, v, bottom, part, sunX, sunY) {
  box(c, v, v.t, bottom, grad(c, v.t, bottom, ...SKY[part]));
  halftone(c, v.l, v.t, v.r - v.l, bottom - v.t, part === 'night' ? 0.05 : 0.16);
  if (part === 'night') {
    const r = seeded(77);
    for (let i = 0; i < 46; i++) { const x = v.l + r() * (v.r - v.l), y = v.t + r() * (bottom - v.t) * 0.95, s = 1 + r() * 2.2; at(c, x, y, () => flat(c, i % 5 ? E(0, 0, s) : starPath(s * 2.6, 0.4, 4), '#fff6d8', 0.5 + r() * 0.5)); }
  } else {
    const k = part === 'day' ? ['#ffd93b', '#ffb52e'] : ['#ffb347', '#ff8f4d'];
    for (let i = 0; i < 12; i++) at(c, sunX, sunY, () => flat(c, P('M-6 -50 L0 -72 L6 -50Z'), k[0], 0.9), i * TAU / 12 + 0.1);
    cel(c, E(sunX, sunY, 42), k[0], k[1], -6, -6, 4, '#c9760f');
    for (const s of [-1, 1]) { flat(c, E(sunX + s * 13, sunY - 3, 3.4, 4.4), '#8a4b0a'); flat(c, E(sunX + s * 22, sunY + 6, 5, 3.4), '#ff8a5c', 0.6); }
    line(c, `M${sunX - 6} ${sunY + 5} Q${sunX} ${sunY + 11} ${sunX + 6} ${sunY + 5}`, 3, '#8a4b0a');
  }
}
/** Legt am Abend und in der Nacht Licht über den Hintergrund. Der Mond kommt danach, er leuchtet selbst. */
function light(c, v, part, moonX = 24, moonY = -452) {
  const k = { night: 'rgba(62,126,214,.7)', evening: 'rgba(255,150,110,.30)', morning: 'rgba(255,214,170,.28)' }[part];
  if (!k) return;
  c.save(); c.globalCompositeOperation = 'multiply'; box(c, v, v.t, v.b, k); c.restore();
  if (part !== 'night') return;
  for (const [r, a] of [[74, 0.1], [58, 0.14]]) flat(c, E(moonX, moonY, r), '#fff3c4', a);
  cel(c, E(moonX, moonY, 36), '#fff6cf', '#ecd99a', -6, -5, 4, '#a08f55');
  for (const [x, y, a, b] of [[-12, -10, 7, 6], [13, 14, 8, 6], [16, -13, 4, 4]]) flat(c, E(moonX + x, moonY + y, a, b), '#ecd99a');
  for (const s of [-1, 1]) { line(c, `M${moonX + s * 9 - 5} ${moonY + 1} q5 5 10 0`, 3, '#7d6c39'); flat(c, E(moonX + s * 18, moonY + 7, 4.4, 3), '#ffb38a', 0.8); }
  line(c, `M${moonX - 4} ${moonY + 9} q4 4 8 0`, 3, '#7d6c39');
}

/* ---------- Pflanzen und Steine ---------- */

function tree(c, x, y, s, kind = 'rund', col = ['#5fbf5a', '#43a04a', '#8ad97a']) {
  at(c, x, y, () => {
    if (kind === 'tanne') {
      ink(c, P('M-8 0 L-6 -24 H6 L8 0Z'), '#8a5636', 5);
      for (const [w, b, h] of [[52, -18, 50], [42, -50, 46], [30, -80, 42]]) cel(c, P(`M0 ${b - h} L${w} ${b} Q${w * 0.5} ${b + 10} 0 ${b + 6} Q${-w * 0.5} ${b + 10} ${-w} ${b}Z`), col[0], col[1], -7, -3, 5);
      if (col[2]) for (const [w, b, h] of [[52, -18, 50], [42, -50, 46], [30, -80, 42]]) flat(c, P(`M0 ${b - h} L${w * 0.52} ${b - h * 0.5} Q${w * 0.2} ${b - h * 0.36} 0 ${b - h * 0.5} Q${-w * 0.2} ${b - h * 0.36} ${-w * 0.52} ${b - h * 0.5}Z`), col[2]);
      return;
    }
    if (kind === 'palme') {
      cel(c, P('M-9 0 C-6 -40 4 -80 20 -112 L30 -108 C18 -74 12 -40 11 0Z'), '#c98f52', '#a66f38', -4, 0, 5);
      line(c, 'M-7 -18 h17 M-3 -42 h17 M4 -66 h16 M13 -90 h13', 3.4, '#8a5a2c');
      for (const r of [-2.7, -2.15, -1.55, -0.95, -0.4, 0.15]) at(c, 26, -112, () => cel(c, P('M0 0 C18 -20 54 -22 78 6 C60 0 54 6 48 2 C40 6 34 2 28 6 C20 4 10 8 0 0Z'), col[0], col[1], -3, -4, 4.5), r);
      ink(c, E(20, -106, 8), '#8a5636', 4); ink(c, E(33, -104, 8), '#8a5636', 4); return;
    }
    cel(c, P('M-11 2 C-7 -16 -8 -34 -10 -48 L10 -48 C8 -34 8 -16 12 2 Q0 7 -11 2Z'), '#a9683a', '#834c26', -4, 0, 5);
    const k = P('M-46 -42 C-66 -52 -62 -82 -42 -88 C-42 -114 -10 -126 6 -112 C30 -124 56 -104 50 -84 C68 -72 60 -44 40 -42 C26 -32 -30 -32 -46 -42Z');
    cel(c, k, col[0], col[1], -9, -8, 5);
    for (const [a, b, w, h] of [[-26, -90, 13, 8], [4, -98, 10, 6], [-36, -68, 8, 5], [18, -78, 9, 6]]) flat(c, E(a, b, w, h, -0.3), col[2], 0.8);
  }, 0, s);
}
function bush(c, x, y, s, col = ['#6fcb62', '#4fa94e']) { at(c, x, y, () => cel(c, P('M-48 4 C-62 -8 -52 -28 -38 -26 C-36 -44 -10 -50 0 -38 C10 -50 36 -44 38 -26 C52 -28 62 -8 48 4 Q0 12 -48 4Z'), col[0], col[1], -7, -6, 5), 0, s); }
function tuft(c, x, y, s, col = '#4fa94e') { at(c, x, y, () => line(c, 'M-10 0 Q-12 -10 -18 -16 M-3 0 Q-4 -14 -6 -22 M4 0 Q6 -12 10 -20 M10 0 Q14 -8 20 -12', 4, col), 0, s); }
function bloom(c, x, y, s, col, mid = '#ffd23f') { at(c, x, y, () => {
  line(c, 'M0 0 Q2 -12 0 -22', 4, '#4fa94e'); const p = new Path2D(); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - 1.57; p.addPath(E(Math.cos(a) * 7, -28 + Math.sin(a) * 7, 5.8)); }
  ink(c, p, null, 6); flat(c, p, col); flat(c, E(0, -28, 4.4), mid); }, 0, s); }
function rock(c, x, y, w, h, base = '#a9b2bd', shade = '#868f9d') { at(c, x, y, () => {
  cel(c, P(`M${-w} 0 C${-w * 1.08} ${-h * 0.6} ${-w * 0.6} ${-h * 1.05} ${-w * 0.1} ${-h} C${w * 0.5} ${-h * 1.06} ${w * 1.06} ${-h * 0.62} ${w} 0 Q0 ${h * 0.16} ${-w} 0Z`), base, shade, -w * 0.13, -h * 0.13, 5);
  line(c, `M${-w * 0.5} ${-h * 0.66} q${w * 0.2} ${-h * 0.14} ${w * 0.4} ${-h * 0.1}`, 4, '#d3dae2'); }); }
function reeds(c, x, y, s) { at(c, x, y, () => { for (const [a, h, r] of [[-14, 58, -0.14], [0, 76, 0.03], [13, 60, 0.17]]) at(c, a, 0, () => { line(c, `M0 0 V${-h}`, 5, '#4f9a4a'); cel(c, R(-5.5, -h - 24, 11, 28, 6), '#a9683a', '#834c26', -2, -2, 4); }, r); }, 0, s); }
function lily(c, x, y, s, bloomed) { at(c, x, y, () => { ink(c, P('M0 0 L24 -7 A26 11 0 1 0 25 4Z'), '#7ccf5f', 4); if (bloomed) at(c, -6, -5, () => { for (const r of [-0.9, 0.9, -0.45, 0.45, 0]) at(c, 0, 0, () => ink(c, P('M0 0 C-6 -6 -5 -14 0 -18 C5 -14 6 -6 0 0Z'), '#ffc2d8', 3), r); }); }, 0, s); }

/* ---------- Landschaften für die Wiese ---------- */

export const PLACES = {
  wiese: { name: 'Sommerwiese', price: 0, far: '#8fd0b0', mid: '#79c76f', ground: ['#b4e67d', '#74c75e'], edge: '#4f9a4a', tree: ['rund', ['#5fbf5a', '#43a04a', '#8ad97a']], blooms: ['#ffffff', '#ff8fab', '#ffd23f', '#c79bff'] },
  bluete: { name: 'Kirschblüte', price: 180, far: '#e7b8d4', mid: '#9bd391', ground: ['#c6ec94', '#86cf6e'], edge: '#5aa654', tree: ['rund', ['#ffb3cf', '#f08bb1', '#ffd9e8']], blooms: ['#ffd9e8', '#ff8fab', '#ffffff'], fall: 'petal' },
  strand: { name: 'Palmenstrand', price: 220, sea: true, far: '#7ed3d8', mid: '#f4dc9a', ground: ['#ffe9b0', '#f3cd7c'], edge: '#c99a4b', tree: ['palme', ['#5fbf5a', '#3c9a4c']], blooms: null },
  herbst: { name: 'Bunter Herbst', price: 180, far: '#e0b072', mid: '#cdb04e', ground: ['#dcd073', '#b9b14f'], edge: '#8d8436', tree: ['rund', ['#ff9f45', '#e2722a', '#ffd06a']], blooms: ['#ff7043', '#ffd23f'], fall: 'leaf' },
  winter: { name: 'Schneezauber', price: 260, far: '#bcd9ef', mid: '#dcecf8', ground: ['#ffffff', '#d8e8f6'], edge: '#9cb9d3', tree: ['tanne', ['#4f9d86', '#3a7f6d', '#ffffff']], blooms: null, fall: 'snow' },
};

function meadow(c, v, env) {
  const q = PLACES[env.place] || PLACES.wiese, part = env.part, H = -372;
  heaven(c, v, H + 60, part, Math.min(v.r - 74, 176), H - 62);
  if (q.sea) {
    box(c, v, H - 8, H + 90, grad(c, H - 8, H + 90, '#4fbfd6', '#8fe6e2')); box(c, v, H - 10, H - 6, '#2f93b5');
    const r = seeded(9); for (let i = 0; i < 22; i++) { const x = v.l + r() * (v.r - v.l), y = H + 6 + r() * 66; line(c, `M${x} ${y} q8 -4 16 0 t16 0`, 2.6, 'rgba(255,255,255,.75)'); }
  } else {
    flat(c, P(ridge(v, H - 26, 20, 78, 1.1, 0)), q.far); inside(c, P(ridge(v, H - 26, 20, 78, 1.1, 0)), () => halftone(c, v.l, H - 70, v.r - v.l, 90, 0.2));
    flat(c, P(ridge(v, H + 4, 15, 120, 3.6, 0)), q.mid);
  }
  const [kind, col] = q.tree, wide = v.r > 260;
  const trees = [[-178, H + 34, 0.82], [-120, H + 22, 0.56], [168, H + 36, 0.74], [122, H + 24, 0.5]];
  if (wide) for (let x = 250; x < v.r + 60; x += 92) { trees.push([x, H + 40 + (x % 3) * 8, 0.8 + (x % 5) * 0.09]); trees.push([-x - 12, H + 38 + (x % 4) * 7, 0.76 + (x % 7) * 0.07]); }
  if (!q.sea) for (const [x, y, s] of trees) tree(c, x, y, s, kind, col);

  const g = P(ridge(v, H + 38, 9, 150, 0.4, v.b + 20));
  flat(c, g, grad(c, H + 30, v.b, ...q.ground)); inside(c, g, () => halftone(c, v.l, H + 30, v.r - v.l, 110, 0.22)); line(c, g, 4.5, q.edge);
  if (q.sea) { line(c, ridge(v, H + 33, 9, 150, 0.4, v.b + 20), 7, '#ffffff'); for (const [x, y, s] of trees.filter((_, i) => i % 2 === 0)) tree(c, x, y + 26, s * 1.12, kind, col); }

  // sanfte Wellen im Boden
  c.save(); c.globalAlpha = 0.4; for (const [y, a, p] of [[-262, 10, 1.2], [-150, 13, 2.7], [-30, 14, 0.2]]) { let d = `M${v.l} ${y + Math.sin(v.l / 90 + p) * a}`; for (let x = v.l; x < v.r + 12; x += 12) d += ` L${x} ${y + Math.sin(x / 90 + p) * a}`; line(c, d, 3, q.edge); } c.restore();

  // Teich
  const px = Math.max(v.l + 34, -230), pond = E(px, -112, 112, 40);
  if (!q.sea) {
    ink(c, E(px, -109, 118, 44), env.place === 'winter' ? '#eef6fd' : '#d9c48a', 4.5); cel(c, pond, env.place === 'winter' ? '#bfe6fb' : '#5fcfe0', env.place === 'winter' ? '#94cdeb' : '#3aaec6', -4, 9, 4.5, '#2b7f96');
    line(c, `M${px + 24} -128 q16 -6 32 0 M${px + 34} -100 q14 -5 28 0 M${px - 30} -98 q14 -5 28 0`, 4, 'rgba(255,255,255,.85)');
    if (env.place !== 'winter') { lily(c, px + 66, -112, 0.9, true); lily(c, px + 30, -90, 0.7); }
    reeds(c, px + 26, -142, 0.72); reeds(c, px + 108, -136, 0.5); rock(c, px + 116, -88, 17, 15);
  } else {
    at(c, px + 74, -100, () => { cel(c, P('M-30 0 C-34 -30 -16 -46 0 -46 C16 -46 34 -30 30 0 Q0 10 -30 0Z'), '#ffb3a0', '#f08a78', -5, -4, 4.5); line(c, 'M0 -44 V2 M-14 -40 L-20 0 M14 -40 L20 0', 3.4, '#d9705f'); });
    at(c, Math.min(v.r - 26, 176), -66, () => { ink(c, starPath(26, 0.5), '#ff9f45', 5); dots(c, [[0, 0], [0, -12], [10, -4], [-10, -4], [6, 9], [-6, 9]], 2, '#c9600d'); }, 0.3);
  }

  const r = seeded(31 + env.place.length), side = x => Math.abs(x) > 128;
  if (q.blooms) {
    const spots = [];
    for (let i = 0; i < 150 && spots.length < 46; i++) {
      const y = -300 + r() * (v.b + 290), x = v.l + r() * (v.r - v.l), s = 0.5 + (y + 300) / 520;
      if ((y > -330 && y < 6 && !side(x)) || (x < px + 134 && y > -170 && y < -40)) continue;
      if (spots.some(([a, b]) => Math.hypot(a - x, (b - y) * 1.3) < 46 * s)) continue;
      spots.push([x, y]);
      if (r() < 0.5) bloom(c, x, y, s, q.blooms[i % q.blooms.length]); else tuft(c, x, y, s * 0.9, q.edge);
    }
    const bx = Math.min(v.r - 20, 214); bush(c, bx, -30, 0.95, env.place === 'herbst' ? ['#f2a24c', '#d67d2c'] : undefined);
    at(c, Math.min(v.r - 44, 172), 26, () => { ink(c, P('M-8 0 C-6 -10 -6 -16 -7 -22 H7 C6 -16 6 -10 8 0Z'), '#fff3dc', 4); cel(c, P('M-22 -18 C-22 -42 22 -42 22 -18 Q0 -10 -22 -18Z'), '#ff5a52', '#d43a3a', -4, -3, 4.5); dots(c, [[-9, -26], [6, -30], [13, -21]], 3.6, '#fff'); });
  } else if (env.place === 'winter') {
    for (let i = 0; i < 26; i++) { const x = v.l + r() * (v.r - v.l), y = -290 + r() * (v.b + 280); if (y > -330 && y < 6 && !side(x)) continue; line(c, `M${x} ${y} q10 -7 20 0`, 3.4, '#b4cfe4'); }
    at(c, Math.min(v.r - 40, 172), -34, () => { for (const [y, s] of [[-20, 30], [-62, 21]]) cel(c, E(0, y, s, s * 0.94), '#ffffff', '#cfe0f0', -5, -5, 5); flat(c, E(-7, -66, 3), INK); flat(c, E(7, -66, 3), INK); ink(c, P('M0 -61 L20 -56 L0 -55Z'), '#ff8a2b', 3); dots(c, [[0, -28], [0, -16]], 3, INK); line(c, 'M-21 -48 Q0 -38 21 -48', 8, '#ff5d5d'); ink(c, R(-14, -98, 28, 18, 3), '#4a4552', 4); line(c, 'M-21 -80 H21', 6, '#4a4552'); });
  }
  light(c, v, part);
}
const dots = (c, list, r, col) => { for (const [x, y] of list) flat(c, E(x, y, r), col); };

/* ---------- Küche ---------- */

function windowPane(c, x, y, w, h, part, curtain) {
  const p = R(x, y, w, h, 14); ink(c, R(x - 9, y - 9, w + 18, h + 18, 18), '#fff6e5', 5);
  inside(c, p, () => { c.fillStyle = grad(c, y, y + h, ...SKY[part]); c.fillRect(x, y, w, h); halftone(c, x, y, w, h, 0.16);
    if (part === 'night') { at(c, x + w * 0.68, y + h * 0.32, () => { flat(c, E(0, 0, 15), '#fff3c4'); flat(c, E(7, -4, 13), '#262b69'); }); for (const [a, b] of [[0.2, 0.2], [0.36, 0.5], [0.84, 0.6], [0.14, 0.62]]) flat(c, E(x + w * a, y + h * b, 2), '#fff6d8'); }
    else flat(c, E(x + w * 0.72, y + h * 0.32, 15), part === 'day' ? '#ffd93b' : '#ffb347');
    flat(c, P(`M${x} ${y + h} V${y + h * 0.72} Q${x + w * 0.3} ${y + h * 0.5} ${x + w * 0.6} ${y + h * 0.76} T${x + w} ${y + h * 0.7} V${y + h}Z`), part === 'night' ? '#3c4a8c' : '#8ad97a'); });
  line(c, `M${x + w / 2} ${y} V${y + h} M${x} ${y + h / 2} H${x + w}`, 9); line(c, `M${x + w / 2} ${y} V${y + h} M${x} ${y + h / 2} H${x + w}`, 4, '#fff6e5'); line(c, p, 5);
  if (curtain) for (const s of [0, 1]) at(c, s ? x + w + 12 : x - 12, y - 14, () => { c.scale(s ? -1 : 1, 1); cel(c, P(`M0 0 H${w * 0.42} C${w * 0.36} ${h * 0.34} ${w * 0.16} ${h * 0.5} ${w * 0.1} ${h * 0.68} C${w * 0.2} ${h * 0.86} ${w * 0.16} ${h} ${w * 0.18} ${h + 24} H0Z`), curtain[0], curtain[1], -4, 0, 5); });
}

function kitchen(c, v, env) {
  box(c, v, v.t, v.b, '#ffd98f'); c.save(); c.globalAlpha = 0.55; for (let x = Math.floor(v.l / 44) * 44; x < v.r; x += 44) { c.fillStyle = '#ffe6b3'; c.fillRect(x, v.t, 22, v.b - v.t); } c.restore();
  // Fliesen
  c.fillStyle = '#fff4dd'; c.fillRect(v.l, -236, v.r - v.l, 300);
  c.save(); c.strokeStyle = '#ecd3a2'; c.lineWidth = 3.4; c.beginPath(); for (let y = -236; y < 60; y += 38) { c.moveTo(v.l, y); c.lineTo(v.r, y); } for (let x = Math.floor(v.l / 38) * 38; x < v.r; x += 38) { c.moveTo(x, -236); c.lineTo(x, 60); } c.stroke(); c.restore();
  const r = seeded(5); for (let i = 0; i < 26; i++) { const x = (Math.floor(v.l / 38) + Math.floor(r() * ((v.r - v.l) / 38))) * 38, y = -236 + Math.floor(r() * 7) * 38; c.fillStyle = i % 2 ? '#ffd6c2' : '#bfe9e2'; c.fillRect(x + 1.7, y + 1.7, 34.6, 34.6); }
  line(c, `M${v.l} -238 H${v.r}`, 13); line(c, `M${v.l} -238 H${v.r}`, 5, '#e08a4a');

  windowPane(c, -186, -428, 124, 128, env.part, ['#ff8f66', '#e06a40']);
  // Lampe
  line(c, `M8 ${v.t} V-468`, 5); cel(c, P('M-44 -434 C-40 -470 -12 -478 8 -478 C28 -478 56 -470 60 -434 Q8 -422 -44 -434Z'), '#5cc8b8', '#3aa394', -6, -4, 5); ink(c, P('M-6 -430 A14 13 0 0 0 22 -430Z'), '#fff3b8', 4.5);
  // Regal mit Gläsern
  const s = Math.min(v.r - 150, 58);
  cel(c, R(s, -330, 176, 17, 5), '#c4844a', '#9d6331', -3, -4, 5); line(c, `M${s + 26} -312 l-10 20 M${s + 146} -312 l10 20`, 6);
  for (const [x, k, q, lid] of [[20, '#ff9f45', '#e07a22', '#5cc8b8'], [64, '#8fd96a', '#5fb044', '#ff6f91']]) at(c, s + x, -331, () => { cel(c, R(-17, -44, 34, 44, 9), '#eef9fb', '#cfe6ea', -3, -2, 4.5); ink(c, P('M-14 -24 Q0 -30 14 -24 V-6 Q14 -3 10 -3 H-10 Q-14 -3 -14 -6Z'), k, 0); dots(c, [[-6, -15], [5, -19], [2, -9]], 2.6, q); ink(c, R(-15, -54, 30, 12, 4), lid, 4.5); });
  at(c, s + 122, -331, () => { for (const a of [-0.7, -0.2, 0.3, 0.8]) at(c, 0, -26, () => ink(c, P('M0 0 C-10 -12 -8 -28 0 -36 C8 -28 10 -12 0 0Z'), '#6cc04f', 4), a); cel(c, P('M-20 -28 H20 L15 0 H-15Z'), '#ff8f66', '#e06a40', -3, -2, 4.5); });
  // Kühlschrank
  const f = Math.max(150, Math.min(v.r - 62, 176)); cel(c, R(f, -262, 150, 330, 20), '#7fdccb', '#55b8a6', -9, -4, 5.5); line(c, `M${f} -154 H${f + 150}`, 5); line(c, `M${f + 17} -206 V-176 M${f + 17} -134 V-92`, 10); line(c, `M${f + 17} -206 V-176 M${f + 17} -134 V-92`, 4, '#eafaf6');
  at(c, f + 44, -218, () => ink(c, P(HEART), '#ff6f91', 2.4), 0.2, 1.4);
  // Herd
  const h = Math.min(-150, Math.max(v.l + 62, -176)); cel(c, R(h - 150, -168, 150, 240, 12), '#ff9a76', '#e2714b', -7, -4, 5.5); ink(c, R(h - 128, -106, 106, 80, 10), '#5b3a4a', 5); dots(c, [[h - 30, -146], [h - 62, -146], [h - 94, -146]], 8.5, '#fff3dc');
  at(c, h - 46, -170, () => { line(c, 'M-36 -28 h-14 M36 -28 h14', 8); cel(c, P('M-34 -42 H34 V-10 C34 0 26 2 20 2 H-20 C-26 2 -34 0 -34 -10Z'), '#6f8fe0', '#4f6dc0', -5, -3, 5); ink(c, P('M-38 -44 Q0 -60 38 -44 Q0 -36 -38 -44Z'), '#8ba8f0', 5); ink(c, E(0, -56, 6), '#ffd23f', 4); });
}

function kitchenTable(c, v) {
  box(c, v, -30, v.b + 4, '#c98a4e'); c.save(); c.globalAlpha = 0.5; for (let y = 34; y < v.b; y += 34) line(c, `M${v.l} ${y} Q0 ${y + 9} ${v.r} ${y}`, 3, '#a66c35'); c.restore();
  const w = Math.min(v.r - 8, 190), p = P(`M${-w} -30 H${w} L${w + 22} 78 Q0 104 ${-w - 22} 78Z`);
  flat(c, p, '#fffaf0'); inside(c, p, () => { c.fillStyle = 'rgba(255,111,111,.55)'; for (let x = -240; x < 240; x += 40) c.fillRect(x, -30, 20, 140); for (let y = -30; y < 110; y += 40) c.fillRect(-250, y, 500, 20); });
  line(c, p, 5); line(c, `M${v.l} -31 H${v.r}`, 6);
  flat(c, E(0, 44, 84, 25), '#3b2317', 0.18); cel(c, E(0, 36, 80, 25), '#ffffff', '#d7e3ea', -3, -4, 5); line(c, E(0, 34, 54, 15), 3.4, '#c3d3dc');
}

/* ---------- Heiße Quelle ---------- */

function spring(c, v, env) {
  const part = env.part; heaven(c, v, -250, part, Math.max(v.l + 70, -150), -432);
  flat(c, P(`M-60 -240 C10 -330 46 -424 74 -430 Q96 -436 116 -430 C146 -420 190 -320 270 -240Z`), '#8fb4d8'); flat(c, P('M50 -392 C60 -414 66 -426 74 -430 Q96 -436 116 -430 C126 -424 134 -408 142 -390 C130 -398 122 -384 112 -394 C102 -404 92 -384 80 -396 C70 -404 62 -386 50 -392Z'), '#ffffff');
  // Bambuszaun
  for (let x = Math.floor(v.l / 27) * 27; x < v.r + 27; x += 27) { const h = -322 - ((x * 7) % 3) * 5; cel(c, R(x, h, 25, 200, 9), '#b9cf6b', '#94ac49', -5, 0, 4.5, '#5f7030'); line(c, `M${x + 3} ${h + 54} h19 M${x + 3} ${h + 122} h19`, 3.6, '#7d9440'); }
  for (const y of [-292, -218]) { line(c, `M${v.l} ${y} H${v.r}`, 15, '#5f7030'); line(c, `M${v.l} ${y} H${v.r}`, 8, '#d9c27a'); }
  // Ahornzweig
  at(c, v.r + 6, -470, () => { line(c, 'M0 0 C-44 18 -86 20 -128 48 M-60 20 C-74 40 -78 52 -80 72', 11, '#6d412b'); const r = seeded(12); for (let i = 0; i < 17; i++) { const x = -8 - r() * 134, y = 8 + r() * 58; at(c, x, y, () => ink(c, starPath(15, 0.45, 6), i % 3 ? '#ff7a4d' : '#ffb03b', 3.4), r() * 3, 0.8 + r() * 0.5); } });
  // Laterne
  const lx = Math.min(v.r - 34, 186); at(c, lx, -118, () => { cel(c, P('M-13 0 L-9 -58 H9 L13 0Z'), '#a9b2bd', '#868f9d', -3, 0, 4.5); cel(c, R(-22, -98, 44, 42, 6), '#a9b2bd', '#868f9d', -4, -2, 4.5); ink(c, R(-12, -91, 24, 28, 5), part === 'night' || part === 'evening' ? '#ffe27a' : '#fff3c4', 4); cel(c, P('M-38 -96 Q-22 -104 -14 -124 H14 Q22 -104 38 -96 Q0 -88 -38 -96Z'), '#a9b2bd', '#868f9d', -4, -3, 4.5); ink(c, E(0, -128, 7), '#a9b2bd', 4); });
  // Ufer und Steine
  box(c, v, -132, v.b, '#7ec6a0'); line(c, `M${v.l} -132 H${v.r}`, 5, '#3d7f62');
  for (let i = 0, x = v.l - 10; x < v.r + 40; i++) { const w = 27 + (i * 37 % 19), h = 28 + (i * 53 % 23); rock(c, x + w, -100 + (i % 2) * 5, w, h, ['#aab4c0', '#b9b2ad', '#9eabb5'][i % 3], ['#8791a0', '#968e89', '#7c8994'][i % 3]); x += w * 1.72; }
  box(c, v, -104, v.b, grad(c, -104, 60, '#8fe3e6', '#4cc0d4')); line(c, `M${v.l} -104 Q0 -96 ${v.r} -104`, 5, '#2b8aa3');
  for (const [x, y] of [[-190, -84], [150, -78], [-150, -56], [176, -48]]) line(c, `M${x} ${y} q12 -5 24 0`, 4, 'rgba(255,255,255,.8)');
  light(c, v, part, Math.max(v.l + 70, -150), -432);
  if (part === 'night' || part === 'evening') { glow(c, lx, -195, 96, '255,215,106', 0.7); flat(c, R(lx - 10, -207, 20, 24, 4), '#fff0a8'); }
}

function springWater(c, v, env, t = 0) {
  const w = Math.sin(t * 1.5) * 2.4, top = -66 + w;
  const tone = { night: ['#5f86d6', '#2f4f9e'], evening: ['#b9a3c9', '#5c7fb8'], morning: ['#9adbd9', '#4fa9bf'] }[env.part] || ['#7ddbe4', '#38a9c6'];
  c.save(); c.globalAlpha = 0.78; c.fillStyle = grad(c, top, 120, ...tone); c.beginPath(); c.moveTo(v.l - 4, v.b + 4); c.lineTo(v.l - 4, top);
  for (let x = v.l; x <= v.r + 10; x += 10) c.lineTo(x, top + Math.sin(x / 26 + t * 1.7) * 3); c.lineTo(v.r + 6, v.b + 4); c.closePath(); c.fill(); c.restore();
  let d = ''; for (let x = v.l; x <= v.r + 10; x += 10) d += `${d ? ' L' : 'M'}${x} ${(top + Math.sin(x / 26 + t * 1.7) * 3).toFixed(1)}`; line(c, d, 5, '#2b8aa3'); c.save(); c.translate(0, 6); line(c, d, 3.4, 'rgba(255,255,255,.8)'); c.restore();
  const k = 0.5 + 0.5 * Math.sin(t * 1.5); c.save(); c.globalAlpha = 0.55; line(c, E(0, -44 + w, 150 + k * 6, 15), 4, '#fff'); c.globalAlpha = 0.3; line(c, E(0, -40 + w, 178 + k * 9, 22), 3.4, '#fff'); c.restore();
  for (const [x, y] of [[-150, 4], [70, 22], [-60, 48], [140, -8], [-176, 66], [20, 74]]) line(c, `M${x + Math.sin(t + x) * 5} ${y} q13 -6 26 0`, 4, 'rgba(255,255,255,.55)');
}

/* ---------- Schlafzimmer ---------- */

function bedroom(c, v, env) {
  box(c, v, v.t, v.b, grad(c, v.t, 0, '#7f77d6', '#a79bea')); const r = seeded(21); for (let i = 0; i < 40; i++) at(c, v.l + r() * (v.r - v.l), v.t + r() * (-60 - v.t), () => flat(c, i % 3 ? starPath(6, 0.42, 4) : E(0, 0, 2.6), '#cfc7ff', 0.75), r());
  // Fenster
  at(c, -112, -404, () => { const p = E(0, 0, 66); ink(c, E(0, 0, 76), '#fff6e5', 5); inside(c, p, () => { c.fillStyle = grad(c, -66, 66, ...SKY[env.part]); c.fillRect(-66, -66, 132, 132); if (env.part === 'night') { flat(c, E(16, -14, 25), '#fff3c4'); flat(c, E(28, -22, 22), '#23285f'); for (const [x, y] of [[-34, -28], [-18, 14], [-44, 12], [36, 34]]) at(c, x, y, () => flat(c, starPath(6, 0.4, 4), '#fff6d8')); } else flat(c, E(20, -18, 20), env.part === 'day' ? '#ffd93b' : '#ffb347'); flat(c, P('M-70 40 Q-30 14 6 38 T70 32 V70 H-70Z'), env.part === 'night' ? '#3c4a8c' : '#8ad97a'); }); line(c, 'M0 -66 V66 M-66 0 H66', 9); line(c, 'M0 -66 V66 M-66 0 H66', 4, '#fff6e5'); line(c, p, 5); });
  // Wimpel aus Sternen
  const x0 = -30, x1 = v.r + 8; line(c, `M${x0} -470 Q${(x0 + x1) / 2} -400 ${x1} -474`, 4); for (let i = 1; i < 6; i++) { const k = i / 6, x = x0 + (x1 - x0) * k, y = -470 + 4 * k * (1 - k) * 35 - 2; at(c, x, y + 14, () => ink(c, starPath(15, 0.52), ['#ffd23f', '#ff8fab', '#7fe0d2'][i % 3], 4), k); }
  // Regal
  const s = Math.min(v.r - 146, 56); cel(c, R(s, -346, 156, 15, 5), '#c4844a', '#9d6331', -3, -3, 5); for (const [x, h, w, k] of [[10, 44, 15, '#ff8f66'], [27, 52, 13, '#5cc8b8'], [42, 40, 17, '#ffd23f'], [61, 48, 13, '#ff6f91']]) ink(c, R(s + x, -346 - h, w, h, 3), k, 4.5); at(c, s + 116, -347, () => { cel(c, E(0, -20, 23, 20), '#d39a62', '#b27841', -4, -3, 4.5); ink(c, E(-14, -38, 6), '#d39a62', 4); ink(c, E(14, -38, 6), '#d39a62', 4); flat(c, E(0, -15, 12, 9), '#a4693f'); flat(c, E(-10, -25, 2.6), INK); flat(c, E(10, -25, 2.6), INK); line(c, 'M-4 -13 Q0 -10 4 -13', 2.4); });
  // Boden
  box(c, v, -40, v.b, '#c98f5f'); line(c, `M${v.l} -40 H${v.r}`, 6); c.save(); c.globalAlpha = 0.6; for (let y = 0; y < v.b; y += 36) line(c, `M${v.l} ${y} H${v.r}`, 3, '#a66f42'); c.restore();
  // Bett
  const w = Math.min(v.r + 14, 214); const h = P(`M${-w} 40 V-150 C${-w} -206 ${-w * 0.5} -214 0 -232 C${w * 0.5} -214 ${w} -206 ${w} -150 V40Z`); cel(c, h, '#c4844a', '#9d6331', -10, -7, 6); line(c, `M${-w + 24} -130 C${-w + 24} -178 ${-w * 0.45} -186 0 -202 C${w * 0.45} -186 ${w - 24} -178 ${w - 24} -130`, 5, '#9d6331');
  cel(c, P('M-150 -86 C-168 -100 -166 -170 -146 -180 C-90 -194 90 -194 146 -180 C166 -170 168 -100 150 -86 C90 -72 -90 -72 -150 -86Z'), '#ffffff', '#dcd8f2', -9, -8, 5.5); line(c, 'M-140 -166 q8 10 6 22 M140 -166 q-8 10 -6 22 M-142 -100 q12 -4 16 -14 M142 -100 q-12 -4 -16 -14', 4, '#c5bfe6');
}
/** Bettdecke. up = 0 sitzt das Capybara wach, 1 ist es zugedeckt. */
function blanket(c, v, env) {
  const w = Math.min(v.r + 8, 208), y = -34 - (env.up || 0) * 62, edge = d => `M${-w} ${y + 20 + d} C${-w * 0.72} ${y - 4 + d} ${-w * 0.4} ${y - 6 + d} ${-w * 0.12} ${y + d} S${w * 0.62} ${y - 10 + d} ${w} ${y + 18 + d}`, p = P(edge(0) + ` V${v.b + 10} H${-w}Z`);
  cel(c, p, '#ff9fb8', '#e87f9d', -6, -4, 0);
  inside(c, p, () => { c.save(); c.globalAlpha = 0.95; for (let j = 0; j < 9; j++) for (let i = -4; i < 5; i++) { const x = i * 52 + (j % 2) * 26, q = y + 58 + j * 40; at(c, x, q, () => flat(c, (i + j) % 2 ? P(HEART) : starPath(9, 0.5), (i + j) % 2 ? '#ffd0dc' : '#fff0b8'), 0, (i + j) % 2 ? 0.85 : 1); } c.restore();
    flat(c, P(edge(27) + ` V${y - 40} H${-w}Z`), '#fff6ea'); line(c, edge(27), 5, '#d9668a'); }); line(c, p, 5.5);
}
export function drawLamp(c, on) {
  flat(c, E(0, -2, 30, 7), INK, 0.2); cel(c, P('M-24 0 Q0 -14 24 0 Q0 7 -24 0Z'), '#5cc8b8', '#3aa394', -3, -2, 5); line(c, 'M0 -8 V-54', 10); line(c, 'M0 -8 V-54', 4, '#7fe0d2');
  cel(c, P('M-40 -50 L-24 -104 H24 L40 -50 Q0 -38 -40 -50Z'), on ? '#ffe27a' : '#b9b0d8', on ? '#ffc23d' : '#968cbf', -6, -3, 5.5); line(c, 'M26 -48 V-28', 3.6); ink(c, E(26, -25, 4.6), '#ff6f91', 3.4);
}

/* ---------- Kleiderschrank ---------- */

function wardrobe(c, v) {
  box(c, v, v.t, v.b, '#ffc9d6'); for (let x = Math.floor(v.l / 56) * 56; x < v.r; x += 56) { c.fillStyle = '#ffd8e1'; c.fillRect(x, v.t, 28, v.b - v.t); } const r = seeded(8); for (let i = 0; i < 24; i++) at(c, v.l + r() * (v.r - v.l), v.t + r() * (-100 - v.t), () => flat(c, P(HEART), '#ffb0c4', 0.8), r() - 0.5, 0.5);
  box(c, v, -44, v.b, '#d9a06a'); line(c, `M${v.l} -46 H${v.r}`, 11); line(c, `M${v.l} -46 H${v.r}`, 5, '#fff6e5'); c.save(); c.globalAlpha = 0.7; for (let y = -10; y < v.b; y += 32) line(c, `M${v.l} ${y} H${v.r}`, 3, '#b57c48'); c.restore();
  // Kleiderstange
  const w = Math.min(v.r + 6, 230); line(c, `M${-w} -352 H${w} M${-w + 16} -352 V-40 M${w - 16} -352 V-40`, 13); line(c, `M${-w} -352 H${w} M${-w + 16} -352 V-40 M${w - 16} -352 V-40`, 6, '#ffd23f');
  const hang = (x, k, q, kind) => at(c, x, -352, () => { line(c, 'M0 0 q8 -14 0 -16 q-7 0 -6 7', 4); line(c, 'M0 0 V10 L-30 26 M0 10 L30 26', 5, '#a9683a');
    const d = kind === 'dress' ? 'M-20 20 Q0 30 20 20 L24 60 L46 134 Q0 146 -46 134 L-24 60Z' : kind === 'coat' ? 'M-34 24 Q0 34 34 24 L48 80 L36 86 L38 140 Q0 148 -38 140 L-36 86 L-48 80Z' : 'M-32 24 Q0 36 32 24 L50 62 L34 72 L34 116 Q0 122 -34 116 L-34 72 L-50 62Z';
    cel(c, P(d), k, q, -6, -4, 5); if (kind === 'coat') { line(c, 'M0 32 V140', 4); dots(c, [[8, 60], [8, 84], [8, 108]], 4, '#fff'); } else if (kind === 'dress') dots(c, [[-14, 76], [12, 70], [-24, 104], [2, 100], [26, 108], [-10, 126], [16, 128]], 5, '#fff'); else inside(c, P(d), () => line(c, 'M-60 62 H60 M-60 84 H60 M-60 106 H60', 8, '#fff')); });
  for (const [x, ...a] of [[-w + 62, '#6fb6f5', '#4a8fd6', 'shirt'], [w - 60, '#ffd93b', '#eeb013', 'coat'], [-w + 128, '#ff8fab', '#e0608a', 'dress'], [w - 126, '#7fdc9b', '#54b574', 'shirt']]) hang(x, ...a);
  // Hutschachteln
  for (const [x, y, s, k, q] of [[Math.max(v.l + 40, -178), -44, 1, '#c79bff', '#a478e0'], [Math.max(v.l + 40, -178), -100, 0.78, '#ffd23f', '#e8a317']]) at(c, x, y, () => { cel(c, R(-40, -56, 80, 56, 8), k, q, -6, -4, 5); line(c, 'M0 -56 V0', 9, '#fff'); cel(c, R(-45, -68, 90, 19, 8), '#fff6e5', '#e6d3b0', -3, -3, 5); }, 0, s);
  // Vorhänge
  for (const s of [-1, 1]) { const e = s < 0 ? v.l : v.r; at(c, e, v.t, () => { c.scale(-s, 1); const h = -v.t; cel(c, P(`M-10 -10 H62 C64 ${h * 0.4} 40 ${h * 0.62} 30 ${h * 0.7} C44 ${h * 0.84} 42 ${h * 0.96} 46 ${h - 34} H-10Z`), '#e8506e', '#bd3454', -8, 0, 5.5); line(c, `M18 0 C20 ${h * 0.4} 12 ${h * 0.6} 8 ${h * 0.68} M40 0 C42 ${h * 0.4} 26 ${h * 0.6} 20 ${h * 0.68} M16 ${h * 0.75} L20 ${h - 40}`, 4, '#bd3454'); line(c, `M-4 ${h * 0.7} Q18 ${h * 0.74} 34 ${h * 0.69}`, 13); line(c, `M-4 ${h * 0.7} Q18 ${h * 0.74} 34 ${h * 0.69}`, 6, '#ffd23f'); }); }
  // Podest
  flat(c, E(0, 16, 186, 34), INK, 0.18); cel(c, P('M-168 -4 V12 C-168 34 -90 44 0 44 C90 44 168 34 168 12 V-4Z'), '#c79bff', '#a478e0', -8, -3, 5.5); cel(c, E(0, -4, 168, 30), '#e3cdff', '#c79bff', -4, -5, 5.5); for (let i = -4; i < 5; i++) flat(c, E(i * 36, 27 - Math.abs(i) * Math.abs(i) * 0.9, 5), '#ffe57a');
}

/* ---------- Spielplatz ---------- */

function fair(c, v, env) {
  const sx = Math.max(v.l + 72, -160), sy = Math.min(-300, v.t + 250); heaven(c, v, 0, env.part, sx, sy); flat(c, P(ridge(v, -150, 16, 90, 0.6, v.b + 20)), '#8ad97a'); const g = P(ridge(v, -96, 9, 130, 2, v.b + 20)); flat(c, g, grad(c, -100, v.b, '#a6df72', '#6cc257')); line(c, g, 4.5, '#4f9a4a');
  // Riesenrad
  at(c, Math.min(v.r - 60, 130), -270, () => { line(c, 'M0 0 L-46 146 M0 0 L46 146', 12); line(c, 'M0 0 L-46 146 M0 0 L46 146', 5, '#fff6e5'); line(c, E(0, 0, 104), 11); line(c, E(0, 0, 104), 4.5, '#ff8fab'); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.2, x = Math.cos(a) * 104, y = Math.sin(a) * 104; line(c, `M0 0 L${x} ${y}`, 4, '#ff8fab'); at(c, x, y + 8, () => { cel(c, P('M-17 -6 H17 L13 14 Q0 20 -13 14Z'), ['#ffd23f', '#5cc8f2', '#ff7043', '#8fd96a'][i % 4], '#00000022', -2, -2, 4.5); line(c, 'M-17 -6 Q0 -24 17 -6', 4.5); }); } ink(c, E(0, 0, 13), '#ffd23f', 5); });
  // Zelt
  at(c, Math.max(v.l + 74, -140), -96, () => { const p = P('M-92 0 L-84 -74 L0 -158 L84 -74 L92 0Z'); flat(c, p, '#fff6e5'); inside(c, p, () => { for (const [a, b] of [[-92, -56], [-18, 18], [56, 92]]) flat(c, P(`M${a} 6 L${a * 0.92} -74 L0 -158 L${b * 0.92} -74 L${b} 6Z`), '#ff5d5d'); }); line(c, p, 5.5); ink(c, P('M-22 2 Q-20 -46 0 -60 Q20 -46 22 2Z'), '#5b2a3a', 5); line(c, 'M0 -158 V-184', 5); ink(c, P('M0 -184 L30 -174 L0 -164Z'), '#ffd23f', 4.5); });
  const n = 9, w = v.r - v.l; line(c, `M${v.l} ${v.t + 150} Q${(v.l + v.r) / 2} ${v.t + 206} ${v.r} ${v.t + 150}`, 4); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, x = v.l + w * k, y = v.t + 150 + 4 * k * (1 - k) * 28; at(c, x, y, () => ink(c, P('M-15 0 H15 L0 30Z'), ['#ff6f91', '#ffd23f', '#5cc8f2', '#8fd96a'][i % 4], 4.5), (k - 0.5) * -0.35); }
  light(c, v, env.part, sx, sy);
}

/** Alle Räume in der Reihenfolge der Leiste. */
export const ROOMS = {
  wiese: { name: 'Wiese', back: meadow },
  kueche: { name: 'Küche', back: kitchen, front: kitchenTable },
  bad: { name: 'Quelle', back: spring, front: springWater },
  bett: { name: 'Bett', back: bedroom, front: blanket },
  schrank: { name: 'Schrank', back: wardrobe },
  spiele: { name: 'Spiele', back: fair },
};

export { rock, tree, bush, bloom, tuft, halftone, heaven, light, ridge, grad, SKY };
