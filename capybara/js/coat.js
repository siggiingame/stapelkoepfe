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
    default: cel(c, E(0, 0, 19, 23), f.base, f.shade, -4, -4, 5.5); flat(c, E(1, 3, 9.5, 12.5), f.ear);
  }
}

/** Ersetzt das Haarbüschel oben auf dem Kopf. Gibt true zurück, wenn es ein eigenes gibt. */
export function drawTop(c, f) {
  switch (f.x) {
    case 'locke': cel(c, P('M-6 -94 C-24 -110 -16 -136 6 -136 C24 -136 28 -114 14 -106 C6 -102 0 -110 4 -116 C8 -122 14 -118 12 -114'), f.base, f.shade, -3, -2, 5); return true;
    case 'blatt':
      line(c, 'M0 -98 Q-2 -112 4 -124', 5); for (const s of [-1, 1]) at(c, 4, -122, () => { c.scale(s, 1); c.rotate(-0.5); ink(c, P('M0 0 C8 -14 26 -16 32 -8 C26 4 10 8 0 0 Z'), '#7ccf5f', 4.5); }); return true;
    case 'fuehler': for (const s of [-1, 1]) { line(c, `M${s * 22} -98 Q${s * 30} -126 ${s * 46} -138`, 5); ink(c, E(s * 48, -140, 9), '#3b2f2a', 4); flat(c, E(s * 46, -143, 3), '#fff', 0.7); } return true;
    case 'flamme': at(c, 0, -100, () => { ink(c, P('M0 4 C-20 0 -20 -22 -8 -34 C-6 -24 0 -24 0 -30 C0 -40 8 -48 14 -52 C12 -40 22 -32 20 -16 C19 -4 10 4 0 4 Z'), '#ff7b2e', 4.5); flat(c, P('M0 -2 C-9 -4 -9 -14 -3 -20 C-1 -14 4 -16 4 -22 C10 -16 10 -6 0 -2 Z'), '#ffd23f'); }); return true;
    case 'kristall': at(c, 0, -98, () => { ink(c, P('M-12 4 L-8 -26 L0 -44 L8 -26 L12 4 Z'), '#cfe8ff', 4); flat(c, P('M0 -44 L8 -26 L12 4 L0 4 Z'), '#ffd6f2', 0.9); line(c, 'M-8 -26 L8 -26', 2.5, '#fff'); }); return true;
    case 'hoernchen': for (const s of [-1, 1]) at(c, s * 40, -96, () => { c.scale(s, 1); ink(c, P('M-9 4 C-10 -10 -4 -22 6 -28 C4 -18 10 -8 9 4 Z'), '#f6e3c4', 4.5); }); return false;
  }
  return false;
}

/** Kleinigkeiten im Gesicht, über dem Fell und unter den Augen. */
export function drawFace(c, f) {
  if (f.x === 'sommersprossen') for (const s of [-1, 1]) for (const [x, y] of [[62, 14], [76, 6], [72, 22], [88, 16]]) flat(c, E(s * x, y, 3.4), mix(f.shade, INK, 0.3));
}
/** Herzbäckchen statt runder Bäckchen. */
export const heartCheeks = f => f.x === 'herz';
export function drawHeartCheek(c, x, y) { at(c, x, y, () => flat(c, P(HEART), '#ff7b9c', 0.9), 0, 1.7, 1.5); }

/** Glitzer um den Kopf, auch mit Hut sichtbar. */
export function drawSparkle(c, f, t) {
  if (f.x !== 'funkeln' && f.x !== 'sternstaub') return;
  const list = f.x === 'sternstaub' ? [[-130, -60], [126, -90], [-110, 70], [118, 60], [0, -150], [-70, -130], [80, -134]] : [[-130, -70], [124, -96], [-112, 64], [110, 70]];
  list.forEach(([x, y], i) => { const k = 0.6 + 0.4 * Math.sin(t * 3 + i * 1.7); at(c, x, y, () => flat(c, starPath(9 * k, 0.32, 4), f.x === 'sternstaub' ? '#ffd23f' : '#ffffff'), 0); });
}
/** Leuchten hinter dem ganzen Capybara (Mutation Mondschein). */
export function drawHalo(c, f) { if (f.glow) glow(c, 0, -150, 230, '190,210,255', 0.45); if (f.shine) glow(c, 0, -150, 210, '255,220,120', 0.3); }
/** Augenfarbe für eine Seite. */
export const irisOf = (f, side) => f.x === 'zweiauge' && side < 0 ? ['#2f6fb8', '#6fc2ff'] : ['#7d472a', '#c98149'];
export { inside };
