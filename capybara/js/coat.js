// Zeichnet das Fell aus Erbanlagen: Muster, Ohren und kleine Merkmale.
// Die Musterfarben richten sich nach der Grundfarbe, damit jede Mischung gut aussieht:
// Auf hellem Fell sind dunkle Muster, auf dunklem Fell helle.

import { P, E, flat, line, at, cel, ink, inside, starPath, HEART, INK, glow } from './pen.js';
import { BASES, genesOf, cleanGenes } from './genes.js';

const rgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16));
const hex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
export const lum = x => { const [r, g, b] = rgb(x); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
const near = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) < 90; };

const cache = new Map();
/** Fertige Farben und Anlagen für die Zeichnung. look ist {fur} oder {fur: 'eigen', genes}. */
export function coatOf(look) {
  const g = (look?.fur === 'eigen' && look.genes && cleanGenes(look.genes)) || genesOf(look?.fur), key = `${g.b}.${g.p}.${g.e}.${g.x}`;
  let f = cache.get(key); if (f) return f;
  const b = BASES[g.b], dark = lum(b.base) < 0.4, bright = lum(b.base) > 0.8;
  const ink2 = dark ? mix(b.light, '#ffffff', 0.45) : bright ? '#3d353c' : mix(b.shade, INK, 0.55);
  f = { ...b, p: g.p, e: g.e, x: g.x, dark, bright, ink2, key };
  // Feste Farben, die auf ähnlichem Fell ausweichen.
  f.orange = near(b.base, '#ff7a3d') ? '#ffffff' : '#ff7a3d'; f.red = near(b.base, '#e8443a') ? '#ffffff' : '#e8443a';
  f.star = bright ? '#f0a81c' : '#ffe9a8'; f.chest = bright ? mix(b.base, '#e9702e', 0.4) : '#fff6ec';
  if (g.p === 'melone') f.light = g.b === 'melone' ? b.light : mix(b.light, '#ff8d97', 0.55);
  f.crust = mix(b.shade, '#6e3a14', 0.5); f.white = bright ? '#ffffff' : mix(b.light, '#ffffff', 0.75);
  f.cyber = near(b.base, '#45eaff') ? '#ff4fd8' : '#45eaff'; f.lumen = near(b.base, '#4af0e0') ? '#ffe36a' : '#4af0e0';
  cache.set(key, f); return f;
}

/** Ob die Bauchfarbe voll gedeckt gezeichnet wird. */
export const solidBelly = f => f.p === 'melone';

const TIGER_BODY = 'M-134 -96 Q-100 -92 -86 -104 M-132 -60 Q-98 -58 -80 -70 M-124 -24 Q-96 -26 -84 -36 M134 -96 Q100 -92 86 -104 M132 -60 Q98 -58 80 -70 M124 -24 Q96 -26 84 -36 M-40 -160 Q-30 -138 -42 -122 M40 -160 Q30 -138 42 -122 M0 -164 Q8 -146 0 -132';
const TIGER_HEAD = 'M0 -104 Q8 -86 0 -68 M-30 -102 Q-20 -88 -28 -74 M30 -102 Q20 -88 28 -74 M-120 4 Q-100 8 -92 0 M-118 26 Q-98 30 -90 22 M120 4 Q100 8 92 0 M118 26 Q98 30 90 22';
const DOTS_BODY = [[-104, -60, 7], [-82, -110, 6], [-118, -24, 5], [100, -84, 7], [80, -130, 5], [114, -40, 6], [-46, -146, 5], [44, -150, 6], [-20, -120, 4], [22, -112, 5], [-60, -20, 5], [64, -16, 6], [0, -150, 4]];
const DOTS_HEAD = [[-40, -80, 6], [10, -88, 5], [50, -76, 6], [-96, 40, 6], [-104, 70, 4], [100, 50, 5], [96, 76, 6], [-14, -60, 4], [88, -50, 4], [-86, -56, 5]];
const BLOOM = [[-100, -70], [-74, -126], [96, -96], [70, -140], [-112, -26], [116, -40], [-30, -150], [36, -152]], BLOOM_HEAD = [[-50, -78], [42, -84], [-100, 64], [104, 52], [0, -92]];
const PETALS = ['#ffffff', '#ffd6e8', '#fff1a6'];
// Umrisse von Körper und Kopf wie in capy.js, für Muster entlang des Rands.
const BODY_D = 'M-66 -160 C-108 -140 -134 -96 -134 -50 C-134 -12 -108 0 -70 0 L70 0 C108 0 134 -12 134 -50 C134 -96 108 -140 66 -160 Z';
const HEAD_D = 'M-62 -96 C-24 -105 24 -105 62 -96 C96 -87 106 -54 111 -12 C114 16 120 37 116 59 C110 91 62 98 0 98 C-62 98 -110 91 -116 59 C-120 37 -114 16 -111 -12 C-106 -54 -96 -87 -62 -96 Z';

function flower(c, x, y, r, col) { at(c, x, y, () => { for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4; flat(c, E(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, r * 0.7), col); } flat(c, E(0, 0, r * 0.55), '#ffc23d'); }); }

/** Muster. where: 'body' unter dem Bauch, 'over' über dem Bauch, 'head' auf dem Kopf. t ist die Zeit für Glitzer. */
export function drawPattern(c, f, where, t = 0) {
  const body = where === 'body', head = where === 'head', over = where === 'over';
  switch (f.p) {
    case 'melone':
      if (body) line(c, 'M-116 -120 Q-96 -70 -122 -10 M-86 -150 Q-74 -110 -88 -60 M116 -120 Q96 -70 122 -10 M86 -150 Q74 -110 88 -60', 13, mix(f.shade, INK, 0.25));
      if (head) line(c, 'M-60 -108 Q-44 -80 -58 -52 M-20 -110 Q-8 -82 -20 -48 M20 -110 Q30 -82 18 -48 M58 -108 Q46 -82 56 -56 M-114 6 Q-96 14 -96 40 M114 6 Q96 14 96 40', 12, mix(f.shade, INK, 0.25));
      if (over) for (const [x, y] of [[-34, -70], [0, -84], [34, -70], [-18, -44], [18, -44]]) flat(c, E(x, y, 4, 6.5), '#5c2430');
      break;
    case 'sterne': {
      if (over) break;
      const list = body ? [[-104, -70, 8], [-86, -118, 5], [102, -84, 6], [84, -126, 8], [-52, -30, 5], [40, -84, 6], [-20, -92, 4], [54, -34, 7]]
        : [[-58, -76, 8], [-14, -70, 5], [34, -80, 7], [70, -66, 4], [-92, 52, 6], [94, 60, 7], [-34, -48, 4], [12, -46, 4]];
      for (const [x, y, r] of list) at(c, x, y, () => flat(c, starPath(r, 0.45), f.star), x);
      break;
    }
    case 'panda': if (head) for (const s of [-1, 1]) flat(c, E(s * 73, -22, 31, 36, s * 0.35), f.dark ? '#f3eef7' : '#5f5967'); break;
    case 'tiger': if (body) line(c, TIGER_BODY, 11, f.ink2); if (head) line(c, TIGER_HEAD, 10, f.ink2); break;
    case 'kuh':
      if (body) for (const [x, y, a, b, r] of [[-96, -96, 34, 26, 0.5], [86, -50, 30, 36, -0.3], [20, -150, 28, 18, 0.1], [-60, -20, 22, 16, 0.2]]) flat(c, P(blob(x, y, a, b, r)), f.ink2);
      if (head) { flat(c, P(blob(-76, -34, 40, 44, 0.3)), f.ink2); flat(c, P(blob(44, -88, 26, 16, -0.2)), f.ink2); }
      break;
    case 'fuchs':
      if (body) flat(c, E(0, -112, 62, 46), f.chest);
      if (head) for (const s of [-1, 1]) flat(c, E(s * 90, 56, 40, 42, s * -0.3), f.chest);
      break;
    case 'punkte': for (const [x, y, r] of body ? DOTS_BODY : head ? DOTS_HEAD : []) flat(c, E(x, y, r, r * 0.9), f.ink2); break;
    case 'biene':
      if (body) for (const y of [-142, -100, -58, -18]) flat(c, P(`M-140 ${y - 12} Q0 ${y - 22} 140 ${y - 12} V${y + 10} Q0 ${y} -140 ${y + 10} Z`), f.ink2);
      if (head) flat(c, P('M-120 -86 Q0 -120 120 -86 V-64 Q0 -94 -120 -64 Z'), f.ink2);
      break;
    case 'maske':
      if (head) {
        flat(c, P('M-118 -46 C-80 -64 -30 -56 0 -40 C30 -56 80 -64 118 -46 L122 4 C100 14 84 22 62 8 C40 -6 20 -6 0 -2 C-20 -6 -40 -6 -62 8 C-84 22 -100 14 -122 4 Z'), f.ink2);
        for (const s of [-1, 1]) flat(c, E(s * 73, -26, 27, 29), mix(f.ink2, f.base, 0.45));
        flat(c, P('M-14 -100 Q0 -60 14 -100 Z'), f.ink2);
      }
      if (body) for (const y of [-150, -126]) line(c, `M-60 ${y} Q0 ${y - 8} 60 ${y}`, 9, mix(f.base, f.ink2, 0.35));
      break;
    case 'koi':
      if (body) { flat(c, P(blob(-82, -106, 40, 30, 0.4)), f.orange); flat(c, P(blob(92, -60, 30, 40, -0.2)), f.red); flat(c, P(blob(14, -148, 24, 14, 0)), f.red); flat(c, P(blob(-100, -30, 18, 14, 0)), f.orange); }
      if (head) { flat(c, P(blob(-10, -82, 50, 24, 0.1)), f.red); flat(c, P(blob(92, 50, 22, 26, 0)), f.orange); }
      break;
    case 'wolke': {
      const cloud = (x, y, k, col) => at(c, x, y, () => { for (const [a, b, r] of [[-16, 4, 14], [0, -6, 18], [18, 4, 13], [2, 8, 15]]) flat(c, E(a * k, b * k, r * k), col); });
      if (body) { cloud(-90, -100, 1.3, '#a8d8ff'); cloud(92, -60, 1.1, '#fff6ff'); cloud(30, -146, 0.9, '#a8d8ff'); cloud(-60, -26, 0.8, '#fff6ff'); }
      if (head) { cloud(-40, -78, 1, '#a8d8ff'); cloud(96, 56, 0.8, '#fff6ff'); }
      break;
    }
    case 'blumen':
      for (const [x, y] of body ? BLOOM : head ? BLOOM_HEAD : []) flower(c, x, y, body ? 8 : 6.5, PETALS[(x * 7 + y) & 1 ? 0 : (Math.abs(x) % 3 ? 1 : 2)]);
      break;
    case 'bonbon': {
      if (over) break;
      const d = body ? 'M-200 -60 L-60 -200 M-140 0 L20 -200 M-60 20 L100 -200 M20 20 L180 -160 M100 20 L200 -60' : 'M-160 -40 L-20 -150 M-100 0 L60 -140 M-40 -30 L100 -140 M60 -30 L160 -120';
      line(c, d, body ? 20 : 16, f.dark ? '#ff8fab' : '#ff5d7a'); at(c, 32, 0, () => line(c, d, body ? 10 : 8, '#6fe0c0'));
      break;
    }
    case 'marmor': {
      if (over) break;
      const d = body ? 'M-130 -110 C-90 -120 -80 -70 -40 -90 S20 -140 60 -110 M-120 -30 C-80 -60 -50 -10 -10 -40 S80 -50 130 -70 M40 -160 C50 -130 90 -140 110 -120' : 'M-110 -50 C-80 -80 -50 -40 -20 -70 S40 -100 80 -70 M60 -100 C70 -80 100 -84 112 -60 M-116 40 C-100 30 -96 60 -110 80';
      line(c, d, 4, mix(f.shade, '#6e6a80', 0.5)); at(c, 4, 6, () => line(c, d, 2.4, '#e0b84a'));
      break;
    }
    case 'polar': {
      if (head) { line(c, 'M-120 -70 C-60 -110 -20 -50 40 -84 S100 -96 120 -80', 14, '#4cf2b8'); line(c, 'M-120 -50 C-60 -86 -20 -30 40 -62 S100 -72 120 -56', 7, '#b67cff'); }
      if (body) { line(c, 'M-140 -110 C-80 -150 -30 -80 30 -120 S110 -140 140 -116', 20, '#4cf2b8'); line(c, 'M-140 -80 C-80 -116 -30 -50 30 -90 S110 -110 140 -86', 10, '#b67cff'); line(c, 'M-140 -40 C-90 -64 -40 -20 20 -48 S110 -60 140 -44', 8, '#6fd2ff'); }
      if (!over) for (const [x, y] of body ? [[-100, -140], [86, -150], [-40, -40], [110, -20], [0, -164]] : [[-80, -96], [70, -100], [100, 40], [-104, 30]]) at(c, x, y, () => flat(c, starPath(4.5, 0.4), '#fff7c0'), x);
      break;
    }
    case 'lava': {
      if (over) break;
      const d = body ? 'M-130 -90 L-100 -100 L-90 -70 L-60 -84 M-120 -30 L-90 -44 L-70 -20 M60 -150 L80 -120 L110 -126 L124 -96 M70 -60 L100 -70 L104 -40 L130 -36 M-30 -158 L-10 -136 L-30 -120' : 'M-90 -90 L-70 -70 L-82 -50 M70 -96 L56 -74 L76 -60 L70 -40 M-118 30 L-100 40 L-112 64 M118 30 L100 44 L112 70';
      line(c, d, 10, '#ff7b2e'); line(c, d, 4, '#ffd23f');
      break;
    }
    case 'schimmer': {
      // Taubenhals: schillert langsam zwischen Blau, Grün und Lila.
      const k = (Math.sin(t * 1.6) + 1) / 2, a = mix('#4f9dff', '#9a5cff', k), b = mix('#36c98a', '#4f9dff', k);
      if (body) { line(c, 'M-128 -136 Q0 -178 128 -136', 30, a); line(c, 'M-132 -112 Q0 -150 132 -112', 14, b); line(c, 'M-110 -150 Q-60 -168 -20 -166', 5, 'rgba(255,255,255,.55)'); }
      if (head) { line(c, 'M-122 74 Q0 118 122 74', 26, a); line(c, 'M-122 58 Q0 100 122 58', 9, b); }
      break;
    }
    case 'beeren':
      if (over) break;
      for (const [x, y, r] of body ? DOTS_BODY : DOTS_HEAD) { flat(c, E(x, y, r * 1.35), f.red); flat(c, E(x - r * 0.4, y - r * 0.45, r * 0.42), '#ffffff', 0.7); }
      break;
    case 'kruste': if (body) line(c, BODY_D, 36, f.crust); if (head) line(c, HEAD_D, 30, f.crust); break;
    case 'stacheln': {
      if (over) break;
      const dark = mix(f.shade, INK, 0.45), tip = mix(f.light, '#ffffff', 0.3);
      const zig = (x0, x1, y, curve, h) => { let d = `M${x0} -260 L${x1} -260`; for (let x = x1; x >= x0; x -= 18) { const yy = y + (x / x1) ** 2 * curve; d += ` L${x + 9} ${yy - h} L${x} ${yy}`; } return d + 'Z'; };
      if (body) { const d = zig(-150, 150, -112, 74, 26); flat(c, P(d), dark); line(c, 'M-100 -146 l6 -14 M-40 -160 l4 -14 M30 -160 l4 -14 M96 -146 l6 -14', 4, tip); }
      if (head) { const d = zig(-126, 126, -66, 40, 18); flat(c, P(d), dark); line(c, 'M-70 -96 l4 -10 M-10 -102 l3 -10 M52 -98 l4 -10', 3.5, tip); }
      break;
    }
    case 'frack':
      if (body) flat(c, E(0, -58, 98, 86), f.white);
      if (head) flat(c, P('M0 -64 C-36 -96 -108 -66 -104 4 C-100 60 -60 98 0 98 C60 98 100 60 104 4 C108 -66 36 -96 0 -64 Z'), f.white);
      break;
    case 'rosetten': {
      if (over) break;
      const ros = (x, y, r) => { flat(c, E(x, y, r * 0.75, r * 0.65), mix(f.base, f.shade, 0.75)); for (let i = 0; i < 5; i++) { const a = i * 1.257 + x * 0.1; flat(c, E(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.85, r * 0.42, r * 0.26, a + 1.57), f.ink2); } };
      for (const [x, y, r] of body ? [[-100, -76, 15], [-70, -128, 12], [96, -96, 14], [70, -140, 11], [-112, -24, 11], [112, -36, 12], [-20, -150, 10], [30, -122, 9]] : head ? [[-46, -78, 11], [36, -84, 10], [-100, 52, 10], [100, 56, 10]] : []) ros(x, y, r);
      break;
    }
    case 'zebra':
      if (over) break;
      if (body) line(c, 'M-136 -110 Q-104 -104 -92 -124 M-136 -76 Q-100 -70 -84 -92 M-134 -40 Q-100 -36 -86 -56 M-126 -8 Q-104 -8 -94 -22 M136 -110 Q104 -104 92 -124 M136 -76 Q100 -70 84 -92 M134 -40 Q100 -36 86 -56 M126 -8 Q104 -8 94 -22 M-56 -170 Q-40 -150 -54 -128 M-20 -176 Q-6 -156 -18 -132 M20 -176 Q6 -156 18 -132 M56 -170 Q40 -150 54 -128', 13, f.ink2);
      if (head) line(c, 'M-46 -108 Q-36 -88 -46 -66 M-14 -110 Q-4 -90 -12 -64 M18 -110 Q8 -90 14 -64 M50 -108 Q40 -88 48 -66 M-124 0 Q-104 6 -94 -6 M-124 24 Q-102 30 -92 18 M124 0 Q104 6 94 -6 M124 24 Q102 30 92 18', 11, f.ink2);
      break;
    case 'sumpfmoos': {
      const moss = mix(f.shade, '#2f5a22', 0.55), lite = mix(f.base, '#b6e07a', 0.5);
      if (body) { for (const [x, y, a, b, r] of [[-104, -20, 42, 26, 0.3], [100, -26, 40, 28, -0.3], [-80, -140, 30, 20, 0.5], [74, -150, 28, 18, -0.4]]) flat(c, P(blob(x, y, a, b, r)), moss); for (const [x, y] of [[-110, -30], [-90, -12], [96, -36], [112, -18], [-78, -146], [70, -156]]) flat(c, E(x, y, 5), lite); }
      if (head) { flat(c, P(blob(-92, 60, 30, 22, 0.4)), moss); flat(c, P(blob(98, 54, 26, 20, -0.4)), moss); for (const [x, y] of [[-96, 54], [100, 50], [-84, 70]]) flat(c, E(x, y, 4), lite); }
      break;
    }
    case 'perlen':
      if (!over) break;
      [[-44, -22], [-22, -14], [2, -10], [26, -14], [48, -22], [-34, -40], [-10, -32], [14, -34], [38, -40], [-18, -54], [8, -52]].forEach(([x, y], i) => { const yy = y + Math.sin(t * 2 + i) * 1.5; flat(c, E(x, yy, 10), '#3a2418'); flat(c, E(x - 3, yy - 3.5, 3.2), '#ffffff', 0.6); });
      break;
    case 'platten': {
      if (over) break;
      const seam = mix(f.shade, INK, 0.5), rust = '#d0702e', cyan = f.cyber;
      if (body) {
        for (const [x, y, a, b, r] of [[-96, -40, 22, 14, 0.3], [84, -120, 18, 12, -0.4], [40, -30, 14, 9, 0]]) flat(c, P(blob(x, y, a, b, r)), rust, 0.7);
        line(c, 'M-140 -92 H-62 V-170 M62 -170 V-92 H140 M-140 -30 H-90 M90 -30 H140', 4, seam);
        for (const [x, y] of [[-70, -100], [-70, -150], [70, -100], [70, -150], [-120, -84], [120, -84]]) { flat(c, E(x, y, 4.5), mix(f.light, '#ffffff', 0.3)); }
        line(c, 'M-118 -60 H-96 L-84 -72 H-66 M118 -60 H96 L84 -72 H66', 4, cyan); for (const s of [-1, 1]) flat(c, E(s * 66, -72, 5), cyan);
      }
      if (head) {
        line(c, 'M-64 -110 V-74 H64 V-110', 4, seam); for (const x of [-52, 52]) flat(c, E(x, -84, 4), mix(f.light, '#ffffff', 0.3));
        line(c, 'M-120 10 H-104 L-96 0 M120 10 H104 L96 0', 4, cyan); flat(c, P(blob(40, -90, 16, 10, 0.2)), rust, 0.7);
      }
      break;
    }
    case 'qualle': {
      if (over) break;
      const pink = '#ff8fe0', k = 0.75 + 0.25 * Math.sin(t * 2.2);
      for (const [x, y, r] of body ? [[-96, -80, 14], [-70, -130, 9], [92, -100, 12], [66, -146, 8], [-110, -30, 9], [108, -40, 10]] : head ? [[-50, -80, 10], [44, -86, 8], [-104, 50, 8], [104, 56, 8]] : []) { flat(c, E(x, y, r * 1.6), '#ffffff', 0.35); flat(c, E(x, y, r), pink, 0.75 * k); flat(c, E(x - r * 0.3, y - r * 0.35, r * 0.35), '#ffffff', 0.8); }
      break;
    }
    case 'pfau': {
      if (over) break;
      const eye = (x, y, k) => at(c, x, y, () => { flat(c, E(0, 0, 14, 18), '#2bb47c'); flat(c, E(0, 2, 9, 12), '#1f6fd8'); flat(c, E(0, 3, 4.5, 6), '#24195a'); line(c, E(0, 0, 14, 18), 2.5, '#ffd23f'); }, 0, k);
      if (body) for (const [x, y, k] of [[-104, -76, 1], [-78, -130, 0.8], [100, -88, 1], [76, -136, 0.8], [-118, -28, 0.7], [116, -36, 0.7]]) eye(x, y, k);
      if (head) for (const [x, y] of [[-42, -84], [42, -84]]) eye(x, y, 0.65);
      break;
    }
    case 'falten': {
      if (over) break;
      const hi = mix(f.base, '#ffffff', 0.6), lo = mix(f.base, f.shade, 0.85), crease = mix(f.shade, INK, 0.3);
      if (body) { flat(c, P('M-140 -40 L-66 -170 L-4 -96 Z'), hi, 0.8); flat(c, P('M4 -96 L66 -170 L140 -40 Z'), lo, 0.8); line(c, 'M-66 -170 L-4 -96 L66 -170 M-4 -96 V0 M-140 -40 L-4 -96 L140 -40', 2.5, crease); }
      if (head) { flat(c, P('M0 -110 L-120 -14 L-62 -62 Z'), hi, 0.8); flat(c, P('M0 -110 L120 -14 L62 -62 Z'), lo, 0.8); line(c, 'M0 -110 L-62 -62 M0 -110 L62 -62 M0 -110 V-66', 2.5, crease); }
      break;
    }
    case 'zuckerguss': {
      const icing = '#fffaf2', wav = (x0, x1, y, h) => { let d = `M${x0} ${y}`; for (let x = x0; x < x1; x += 24) d += ` Q${x + 6} ${y - h} ${x + 12} ${y} T${x + 24} ${y}`; return d; };
      if (body) { line(c, wav(-130, 130, -128, 12), 7, icing); line(c, wav(-130, 130, -18, 10), 6, icing); }
      if (over) [[0, -96, '#e8443a'], [0, -64, '#4cbf6a'], [0, -32, '#4a8cff']].forEach(([x, y, col]) => { ink(c, E(x, y, 9), col, 3); flat(c, E(x - 3, y - 3, 3), '#ffffff', 0.7); });
      if (head) { line(c, wav(-104, 104, -72, 10), 6, icing); for (const s of [-1, 1]) line(c, `M${s * 118} 10 Q${s * 104} 20 ${s * 112} 34 Q${s * 102} 44 ${s * 110} 56`, 5, icing); }
      break;
    }
    case 'korona': {
      if (over) break;
      const gold = mix('#ffcf5a', '#ffffff', 0.25 + 0.2 * Math.sin(t * 3));
      if (body) { line(c, BODY_D, 18, gold); line(c, BODY_D, 7, '#ffffff'); }
      if (head) { line(c, HEAD_D, 16, gold); line(c, HEAD_D, 6, '#ffffff'); }
      break;
    }
    case 'holo': {
      if (over) break;
      const off = (t * 50) % 60, col = ['#ff8fd0', '#ffd36a', '#8ff0b0', '#7fd2ff', '#b48cff'];
      c.save(); c.globalAlpha *= 0.5;
      for (let i = -6; i <= 6; i++) { const x = i * 60 + off; line(c, `M${x - 120} 40 L${x + 80} -240`, 22, col[(i + 60) % 5]); }
      c.restore();
      for (let y = -250 + ((t * 30) % 12); y < 120; y += 12) line(c, `M-160 ${y} H160`, 2, 'rgba(255,255,255,.45)');
      break;
    }
    case 'schuppen': {
      if (over) break;
      const sc = mix(f.shade, INK, 0.25), row = (y, x0, x1, w) => { let d = ''; for (let x = x0; x <= x1; x += w) d += `M${x - w / 2} ${y} Q${x} ${y + w * 0.7} ${x + w / 2} ${y} `; return d; };
      if (body) { let d = ''; for (let i = 0, y = -168; y < -10; y += 22, i++) d += row(y, -150 + (i % 2) * 14, 150, 28); line(c, d, 3.5, sc); }
      if (head) { let d = ''; for (let i = 0, y = -110; y < -62; y += 16, i++) d += row(y, -110 + (i % 2) * 10, 110, 20); line(c, d + row(10, -126, -98, 20) + row(30, -126, -98, 20) + row(10, 98, 126, 20) + row(30, 98, 126, 20), 3, sc); }
      break;
    }
    case 'schweif': {
      if (over) break;
      for (const [x, y, r] of body ? [[-104, -70, 4], [100, -84, 3.5], [-60, -140, 3], [70, -132, 4], [-40, -30, 3], [54, -40, 3]] : head ? [[-58, -80, 4], [50, -84, 3.5], [-100, 50, 3], [98, 58, 3]] : []) at(c, x, y, () => flat(c, starPath(r * 1.6, 0.42), '#fff3b0'), x);
      const shoot = (k, x0, y0, len, sz) => { const q = (t * 0.35 + k) % 1, x = x0 + q * 220, y = y0 + q * 110, a = 1 - Math.abs(q - 0.5) * 2;
        c.save(); c.globalAlpha *= a; line(c, `M${x} ${y} L${x - len} ${y - len / 2}`, sz, 'rgba(255,240,170,.7)'); at(c, x, y, () => flat(c, starPath(sz * 2.2, 0.42), '#ffe36a'), t * 3); c.restore(); };
      if (body) { shoot(0, -150, -170, 60, 6); shoot(0.5, -120, -120, 46, 5); }
      if (head) shoot(0.25, -140, -110, 44, 5);
      break;
    }
    case 'leucht': {
      if (over) break;
      ((body ? [[-110, -60], [-96, -110], [-70, -150], [110, -60], [96, -110], [70, -150], [-120, -20], [120, -20]] : head ? [[-112, 10], [-104, 40], [-94, 66], [112, 10], [104, 40], [94, 66], [-30, -90], [30, -90]] : [])).forEach(([x, y], i) => {
        const k = 0.55 + 0.45 * Math.sin(t * 2.4 + i * 0.9); flat(c, E(x, y, 11 * k + 4), f.lumen, 0.25 * k); flat(c, E(x, y, 5), f.lumen, 0.6 + 0.4 * k); flat(c, E(x - 1.5, y - 1.5, 1.8), '#ffffff', 0.9);
      });
      break;
    }
    case 'kristall': {
      const tints = ['#ffd6f2', '#d6f0ff', '#fff4c2', '#d9ffe6'], shards = body ? [[-130, -60, -80, -150, -60, -60], [-60, -160, 20, -170, -10, -110], [40, -160, 120, -130, 70, -90], [80, -60, 140, -40, 100, 0], [-140, -20, -90, -30, -110, 10]]
        : [[-110, -60, -60, -104, -40, -50], [30, -104, 100, -80, 60, -40], [-120, 30, -90, 20, -100, 80], [120, 30, 90, 20, 100, 80]];
      if (over) break;
      shards.forEach(([a, b, x, y, m, n], i) => { flat(c, P(`M${a} ${b} L${x} ${y} L${m} ${n} Z`), tints[i % 4], 0.85); line(c, `M${a} ${b} L${x} ${y} L${m} ${n} Z`, 2.5, '#ffffff'); });
      break;
    }
  }
  if (over && f.shine) line(c, 'M-104 -120 Q-90 -140 -66 -148 M-112 -96 Q-104 -104 -96 -108', 7, 'rgba(255,255,255,.75)');
  if (head && f.shine) line(c, 'M-80 -84 Q-60 -98 -36 -100', 7, 'rgba(255,255,255,.75)');
}

function blob(x, y, a, b, r) {
  const pts = [[1, 0], [0.7, 0.8], [0, 1.05], [-0.8, 0.7], [-1.05, 0], [-0.6, -0.85], [0.1, -1], [0.8, -0.7]], co = Math.cos(r), si = Math.sin(r);
  const q = pts.map(([u, v]) => [x + (u * a) * co - (v * b) * si, y + (u * a) * si + (v * b) * co]);
  let d = `M${((q[0][0] + q[1][0]) / 2).toFixed(1)} ${((q[0][1] + q[1][1]) / 2).toFixed(1)}`;
  for (let i = 1; i <= q.length; i++) { const p = q[i % q.length], n = q[(i + 1) % q.length]; d += ` Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${((p[0] + n[0]) / 2).toFixed(1)} ${((p[1] + n[1]) / 2).toFixed(1)}`; }
  return d + 'Z';
}

const KIEME = P('M0 4 C-8 -2 -12 -14 -8 -20 C-14 -24 -12 -32 -6 -34 C-8 -42 -2 -48 0 -50 C2 -48 8 -42 6 -34 C12 -32 14 -24 8 -20 C12 -14 8 -2 0 4 Z');
const SPITZ = P('M-17 16 C-22 -4 -12 -30 1 -42 C13 -30 22 -4 17 16 C8 22 -8 22 -17 16 Z'), SPITZ_IN = P('M-8 12 C-11 -2 -6 -18 1 -26 C7 -18 11 -2 8 12 Z');
/** Ein Ohr. Nullpunkt ist die Ohrwurzel, schon gespiegelt und gedreht. */
export function drawEar(c, f) {
  switch (f.e) {
    case 'spitz': cel(c, SPITZ, f.base, f.shade, -4, -4, 5.5); flat(c, SPITZ_IN, f.ear); break;
    case 'klein': c.scale(0.72, 0.72); cel(c, E(0, 6, 19, 22), f.base, f.shade, -4, -4, 6.5); flat(c, E(1, 8, 9.5, 12), f.ear); break;
    case 'schlapp': c.rotate(1.05); cel(c, E(4, 16, 16, 29), f.base, f.shade, -4, -4, 5.5); flat(c, E(5, 20, 8, 18), f.ear); break;
    case 'puschel':
      cel(c, E(0, 0, 19, 23), f.base, f.shade, -4, -4, 5.5); flat(c, E(1, 3, 9.5, 12.5), f.ear);
      ink(c, P('M-6 -20 C-10 -34 -2 -40 0 -46 C3 -38 8 -40 9 -34 C12 -28 8 -22 6 -20 Z'), f.light, 4);
      break;
    case 'kiemen':
      // Drei rüschige Kiemenwedel wie beim Axolotl.
      for (const [r, k] of [[-0.75, 0.85], [0, 1], [0.75, 0.85]]) at(c, 0, 4, () => { ink(c, KIEME, f.ear, 4.5); line(c, 'M0 -4 L0 -36', 3, mix(f.ear, '#ffffff', 0.45)); }, r, k);
      break;
    default: cel(c, E(0, 0, 19, 23), f.base, f.shade, -4, -4, 5.5); flat(c, E(1, 3, 9.5, 12.5), f.ear);
  }
}

/** Ersetzt das Haarbüschel oben auf dem Kopf. Gibt true zurück, wenn es ein eigenes gibt. */
export function drawTop(c, f, t = 0) {
  switch (f.x) {
    case 'locke': cel(c, P('M-6 -94 C-24 -110 -16 -136 6 -136 C24 -136 28 -114 14 -106 C6 -102 0 -110 4 -116 C8 -122 14 -118 12 -114'), f.base, f.shade, -3, -2, 5); return true;
    case 'blatt':
      line(c, 'M0 -98 Q-2 -112 4 -124', 5); for (const s of [-1, 1]) at(c, 4, -122, () => { c.scale(s, 1); c.rotate(-0.5); ink(c, P('M0 0 C8 -14 26 -16 32 -8 C26 4 10 8 0 0 Z'), '#7ccf5f', 4.5); }); return true;
    case 'fuehler': for (const s of [-1, 1]) { line(c, `M${s * 22} -98 Q${s * 30} -126 ${s * 46} -138`, 5); ink(c, E(s * 48, -140, 9), '#3b2f2a', 4); flat(c, E(s * 46, -143, 3), '#fff', 0.7); } return true;
    case 'flamme': at(c, 0, -100, () => { ink(c, P('M0 4 C-20 0 -20 -22 -8 -34 C-6 -24 0 -24 0 -30 C0 -40 8 -48 14 -52 C12 -40 22 -32 20 -16 C19 -4 10 4 0 4 Z'), '#ff7b2e', 4.5); flat(c, P('M0 -2 C-9 -4 -9 -14 -3 -20 C-1 -14 4 -16 4 -22 C10 -16 10 -6 0 -2 Z'), '#ffd23f'); }); return true;
    case 'kristall': at(c, 0, -98, () => { ink(c, P('M-12 4 L-8 -26 L0 -44 L8 -26 L12 4 Z'), '#cfe8ff', 4); flat(c, P('M0 -44 L8 -26 L12 4 L0 4 Z'), '#ffd6f2', 0.9); line(c, 'M-8 -26 L8 -26', 2.5, '#fff'); }); return true;
    case 'seerose': at(c, 0, -102, () => {
      ink(c, P('M-34 6 C-36 -6 -20 -12 0 -12 C20 -12 36 -6 34 6 C20 12 -20 12 -34 6 Z M0 -2 L6 -12 L-6 -12 Z'), '#5fae4a', 4);
      for (const [x, r] of [[-14, -0.6], [14, 0.6], [-6, -0.2], [6, 0.2]]) at(c, x, -8, () => ink(c, P('M0 4 C-8 -2 -8 -18 0 -28 C8 -18 8 -2 0 4 Z'), '#ffb6d2', 3.5), r);
      ink(c, P('M0 4 C-8 -2 -8 -20 0 -32 C8 -20 8 -2 0 4 Z'), '#ffd0e2', 3.5); flat(c, E(0, -6, 6, 4), '#ffd23f');
    }); return true;
    case 'federkrone': for (const [x, r] of [[-14, -0.35], [0, 0], [14, 0.35]]) at(c, x, -98, () => {
      line(c, 'M0 0 L0 -34', 4); ink(c, E(0, -40, 8, 10), '#2bb47c', 3.5); flat(c, E(0, -39, 5, 6.5), '#1f6fd8'); flat(c, E(0, -38, 2.4, 3), '#ffd23f');
    }, r); return true;
    case 'komet': at(c, 0, -112, () => {
      line(c, 'M-4 6 Q-24 14 -40 30 M2 8 Q-12 22 -20 40', 7, 'rgba(255,236,150,.8)'); ink(c, starPath(18, 0.45), '#ffd23f', 4); flat(c, E(-4, -4, 4, 3), '#ffffff', 0.8);
    }, 0.2); return true;
    case 'angel': {
      const bob = Math.sin(t * 2.4) * 4;
      line(c, `M0 -96 Q6 -140 44 ${-146 + bob}`, 5); glow(c, 48, -138 + bob, 34, '74,240,224', 0.55);
      ink(c, E(48, -138 + bob, 11), f.lumen, 4); flat(c, E(45, -141 + bob, 3.5), '#ffffff', 0.9); return true;
    }
    case 'perle': for (const s of [-1, 1]) at(c, s * 38, -96, () => { c.scale(s, 1); ink(c, P('M-9 4 C-12 -12 -8 -26 4 -36 C2 -24 10 -12 9 4 Z'), '#ffe08a', 4.5); }); return false;
    case 'hoernchen': for (const s of [-1, 1]) at(c, s * 40, -96, () => { c.scale(s, 1); ink(c, P('M-9 4 C-10 -10 -4 -22 6 -28 C4 -18 10 -8 9 4 Z'), '#f6e3c4', 4.5); }); return false;
  }
  return false;
}

/** Kleinigkeiten im Gesicht, über dem Fell und unter den Augen. */
export function drawFace(c, f) {
  if (f.x === 'wabbel') { flat(c, E(-58, -70, 22, 11, -0.4), '#ffffff', 0.55); flat(c, E(-30, -86, 7, 4, -0.2), '#ffffff', 0.6); }
  if (f.x === 'sommersprossen') for (const s of [-1, 1]) for (const [x, y] of [[62, 14], [76, 6], [72, 22], [88, 16]]) flat(c, E(s * x, y, 3.4), mix(f.shade, INK, 0.3));
}
/** Grummelblick: schiefe Brauen und ein schweres Lid. Wird über den Augen gezeichnet. */
export function drawBrows(c, f, lx, ly) {
  if (f.x !== 'grummel') return;
  const col = mix(f.shade, INK, 0.6);
  for (const s of [-1, 1]) at(c, s * 73 + lx * 11, -26 + ly * 7, () => {
    if (s < 0) { flat(c, P('M-24 -30 H24 V-12 Q0 -6 -24 -14 Z'), f.base); line(c, 'M-22 -13 Q0 -5 22 -12', 5); line(c, 'M-18 -40 L16 -32', 7, col); }
    else line(c, 'M-16 -46 Q0 -54 18 -44', 7, col);
  });
}
/** Herzbäckchen statt runder Bäckchen. */
export const heartCheeks = f => f.x === 'herz';
export function drawHeartCheek(c, x, y) { at(c, x, y, () => flat(c, P(HEART), '#ff7b9c', 0.9), 0, 1.7, 1.5); }

/** Glitzer um den Kopf, auch mit Hut sichtbar. */
export function drawSparkle(c, f, t) {
  if (f.x === 'perle') {
    // Die Drachenperle schwebt in einer Schleife neben dem Kopf, nie vor dem Gesicht.
    const a = t * 1.3, x = 150 + Math.cos(a) * 14, y = -30 + Math.sin(a) * 38;
    glow(c, x, y, 60, '255,220,120', 0.7); ink(c, E(x, y, 21), '#ffe9a8', 5); flat(c, E(x + 4, y + 5, 12, 9), '#ffc94a', 0.7); flat(c, E(x - 6, y - 7, 7, 5), '#ffffff', 0.95); at(c, x + 12, y - 16, () => flat(c, starPath(7, 0.35, 4), '#ffffff'), t * 2);
    return;
  }
  if (f.x !== 'funkeln' && f.x !== 'sternstaub') return;
  const list = f.x === 'sternstaub' ? [[-130, -60], [126, -90], [-110, 70], [118, 60], [0, -150], [-70, -130], [80, -134]] : [[-130, -70], [124, -96], [-112, 64], [110, 70]];
  list.forEach(([x, y], i) => { const k = 0.6 + 0.4 * Math.sin(t * 3 + i * 1.7); at(c, x, y, () => flat(c, starPath(9 * k, 0.32, 4), f.x === 'sternstaub' ? '#ffd23f' : '#ffffff'), 0); });
}
/** Leuchten hinter dem ganzen Capybara (Mutation Mondschein). */
export function drawHalo(c, f, t = 0) {
  if (f.glow) glow(c, 0, -150, 230, '190,210,255', 0.45); if (f.shine) glow(c, 0, -150, 210, '255,220,120', 0.3);
  if (f.p === 'korona') {
    // Sonnenfinsternis: ein Strahlenkranz, der sich langsam dreht.
    glow(c, 0, -170, 250, '255,207,90', 0.55);
    at(c, 0, -170, () => { for (let i = 0; i < 14; i++) at(c, 0, 0, () => flat(c, P('M-10 -150 L0 -214 L10 -150 Z'), '#ffd76a', 0.85), i * Math.PI / 7); }, t * 0.35);
  }
  if (f.p === 'holo') glow(c, 0, -150, 220, '170,220,255', 0.35 + 0.1 * Math.sin(t * 2));
  if (f.p === 'leucht' || f.x === 'angel') glow(c, 0, -150, 210, '74,240,224', 0.18 + 0.08 * Math.sin(t * 2.4));
}
/** Augenfarbe für eine Seite. */
export const irisOf = (f, side) => f.x === 'zweiauge' && side < 0 ? ['#2f6fb8', '#6fc2ff'] : ['#7d472a', '#c98149'];
export { inside };
