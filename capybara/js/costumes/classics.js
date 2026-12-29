// Kostüme, Gruppe B: Gestalten aus alten Büchern und Sagen, in eigener Zeichnung.

import { INK, TAU, P, E, R, ink, line, flat, inside, at, cel, starPath, top, hemLine, shine, dots, COLLAR, cape, capeStraps, flower, LONG, leaf } from './kit.js';

export const SETS = {
  sternenmagier: { name: 'Sternenmagier', tier: 'legendaer', parts: ['sternhut', 'sternrobe', 'sternschleier'], fx: 'star', pose: 'spell' },
  trankbrauer: { name: 'Trankbrauer', tier: 'normal', parts: ['kraeuterhut', 'brauschuerze', 'schutzbrille'], fx: 'bubble', pose: 'conduct' },
  samurai: { name: 'Samurai', tier: 'episch', parts: ['kabuto', 'ruestung', 'fahne'], fx: 'petal', pose: 'bow' },
  robinhood: { name: 'Robin Hood', tier: 'normal', parts: ['federhut', 'waldwams', 'koecher'], fx: 'leaf', pose: 'heroic' },
  alice: { name: 'Alice im Wunderland', tier: 'normal', parts: ['haarband', 'schuerzenkleid', 'taschenuhr'], fx: 'heart', pose: 'peek' },
  sherlock: { name: 'Sherlock Holmes', tier: 'normal', parts: ['jaegermuetze', 'karomantel', 'lupe'], fx: 'spark', pose: 'peek' },
  dracula: { name: 'Graf Dracula', tier: 'selten', parts: ['vampirzaehne', 'nachtrock', 'fledercape'], fx: 'bat', pose: 'bow' },
};

/** Karomuster für Mütze und Mantel. */
const check = (c, w, h, a, b) => { for (let x = -w; x <= w; x += 22) line(c, `M${x} ${-h} V${h}`, 5, a); for (let y = -h; y <= h; y += 22) line(c, `M${-w} ${y} H${w}`, 5, b); };

export const hats = {
  sternhut: { name: 'Sternenhut', draw(c, t = 0) {
    cel(c, E(0, 6, 116, 24), '#1f2a6b', '#141c4d', -3, -6);
    const k = P('M-60 4 C-50 -40 -36 -90 -4 -132 C10 -150 40 -150 56 -132 C38 -132 28 -122 30 -106 C38 -70 50 -32 60 4 C32 16 -32 16 -60 4Z'); cel(c, k, '#2b3990', '#1f2a6b', -8, -3);
    inside(c, k, () => { line(c, 'M-70 -20 Q0 -4 70 -20', 16, '#ffd23f'); for (const [x, y, r] of [[-20, -60, 9], [12, -96, 7], [26, -46, 6], [-6, -34, 4]]) at(c, x, y, () => flat(c, starPath(r * (0.8 + 0.2 * Math.sin(t * 3 + x)), 0.42), '#fff1a6')); }); line(c, k, 5);
    at(c, 58, -136, () => { ink(c, P('M0 -16 A16 16 0 1 0 12 12 A12 12 0 1 1 0 -16Z'), '#ffe066', 4); });
    for (const [x, y] of [[-84, 4], [90, 8]]) at(c, x, y, () => flat(c, starPath(7, 0.4), '#fff1a6'));
  } },
  kraeuterhut: { name: 'Kräuterhut', draw(c) {
    cel(c, P('M-100 6 C-80 -10 -60 -14 -52 -16 C-54 -60 -30 -74 0 -74 C30 -74 54 -60 52 -16 C60 -14 80 -10 100 6 C60 22 -60 22 -100 6Z'), '#8a6a4a', '#6d5236', -6, -5);
    line(c, 'M-54 -18 Q0 -6 54 -18', 11, '#5d8f43'); for (const [x, r] of [[-34, -0.6], [-10, -1.1], [22, -2], [40, -2.6]]) leaf(c, x, -22, 0.7, r, '#7fcf6a');
    flower(c, 46, -24, 12, '#c79bff', '#ffd23f', 2);
  } },
  kabuto: { name: 'Samuraihelm', draw(c) {
    const d = P('M-78 14 C-84 -48 -44 -78 0 -78 C44 -78 84 -48 78 14 Q0 0 -78 14Z'); cel(c, d, '#3b3a4a', '#262533', -8, -5);
    inside(c, d, () => { for (const x of [-52, -26, 0, 26, 52]) line(c, `M${x} -90 Q${x * 1.1} -30 ${x * 1.2} 20`, 4, '#4f4d63'); }); line(c, d, 5);
    for (const s of [-1, 1]) at(c, s * 76, 12, () => { c.scale(s, 1); cel(c, P('M0 -10 C20 -10 40 4 46 26 L20 30 C14 16 6 8 0 6Z'), '#c0392b', '#962d22', -3, -3); line(c, 'M6 4 L36 22', 3, '#ffd23f'); });
    at(c, 0, -74, () => { cel(c, P('M0 4 C-30 -6 -60 -40 -62 -70 C-40 -46 -20 -30 0 -26 C20 -30 40 -46 62 -70 C60 -40 30 -6 0 4Z'), '#ffd23f', '#e8a317', -3, -3); ink(c, E(0, -4, 10), '#c0392b', 4); });
  } },
  federhut: { name: 'Federhut', draw(c) {
    cel(c, P('M-84 8 C-60 -10 -40 -60 10 -76 C50 -88 84 -60 96 -20 C100 -6 104 4 110 8 C60 22 -40 22 -84 8Z'), '#4f8a3a', '#3a6a2a', -6, -5);
    line(c, 'M-80 6 Q10 -8 100 4', 6, '#8a6a4a');
    at(c, 30, -40, () => { ink(c, P('M0 0 C20 -30 60 -70 104 -90 C84 -60 50 -20 0 0Z'), '#e84b4b', 4); line(c, 'M4 -4 C30 -30 60 -60 100 -86', 2.5, '#962d22'); });
  } },
  haarband: { name: 'Haarband', draw(c) {
    line(c, 'M-76 24 C-70 -26 70 -26 76 24', 15); line(c, 'M-76 24 C-70 -26 70 -26 76 24', 8, '#2a2433');
    at(c, 54, -6, () => { for (const s of [-1, 1]) { c.save(); c.scale(s, 1); cel(c, P('M4 0 C14 -22 38 -28 42 -14 C46 0 44 14 38 22 C28 30 12 20 4 0Z'), '#2a2433', '#15111b', -3, -3); c.restore(); } ink(c, E(0, 0, 8), '#3b3346', 3.5); }, 0.3);
  } },
  jaegermuetze: { name: 'Jägermütze', draw(c) {
    const d = P('M-72 12 C-74 -50 -40 -72 0 -72 C40 -72 74 -50 72 12 Q0 0 -72 12Z'); cel(c, d, '#b08a5a', '#8a6a42', -8, -5);
    inside(c, d, () => check(c, 80, 80, '#8a6a42', '#c9a575')); line(c, d, 5);
    for (const s of [-1, 1]) at(c, s * 70, 6, () => { c.scale(s, 1); cel(c, P('M0 -10 C16 -6 26 10 24 34 C10 36 0 24 -4 8Z'), '#b08a5a', '#8a6a42', -2, -3); });
    cel(c, P('M-40 14 C-30 30 30 30 40 14 C20 6 -20 6 -40 14Z'), '#a07a4a', '#8a6a42', -2, -3);
    cel(c, P('M-30 -60 C-20 -74 20 -74 30 -60 C14 -62 -14 -62 -30 -60Z'), '#a07a4a', '#8a6a42', -2, -2); ink(c, E(0, -74, 7), '#8a6a42', 3.5);
  } },
};

export const faces = {
  schutzbrille: { name: 'Schutzbrille', draw(c) {
    line(c, 'M-118 -26 H-100 M100 -26 H118', 14); line(c, 'M-118 -26 H-100 M100 -26 H118', 7, '#7a5a3a');
    for (const s of [-1, 1]) at(c, s * 71, -26, () => { const p = E(0, 0, 34); flat(c, p, '#bff0d8', 0.35); line(c, p, 14); line(c, p, 7, '#d9a43a'); inside(c, p, () => { c.globalAlpha *= 0.6; line(c, 'M-16 14 L6 -22', 6, '#fff'); }); });
    line(c, 'M-38 -26 Q0 -40 38 -26', 9); line(c, 'M-38 -26 Q0 -40 38 -26', 4, '#d9a43a');
  } },
  lupe: { name: 'Lupe', draw(c) {
    at(c, 76, -20, () => { line(c, 'M24 30 L60 86', 18); line(c, 'M24 30 L60 86', 10, '#7a5a3a'); const p = E(0, 0, 40); flat(c, p, '#e8f8ff', 0.3); line(c, p, 13); line(c, p, 6, '#d9a43a'); inside(c, p, () => { c.globalAlpha *= 0.65; line(c, 'M-22 10 L4 -26', 7, '#fff'); }); }, 0.1);
  } },
  vampirzaehne: { name: 'Vampirzähne', move: 1.6, draw(c) { for (const s of [-1, 1]) ink(c, P(`M${s * 10} 44 L${s * 15} 60 L${s * 20} 44Z`), '#fff', 3); } },
};

export const necks = {
  taschenuhr: { name: 'Taschenuhr', draw(c, t = 0) {
    line(c, 'M-70 -146 C-40 -100 30 -96 22 -76', 4, '#d9a43a');
    at(c, 24, -60, () => { cel(c, E(0, 0, 22), '#ffd23f', '#e8a317', -3, -3); flat(c, E(0, 0, 15), '#fff8ec'); line(c, `M0 0 L${Math.sin(t) * 10} ${-Math.cos(t) * 10} M0 0 L7 3`, 3); ink(c, E(0, -24, 5), '#ffd23f', 3); });
  } },
};

export const bodies = {
  sternrobe: { name: 'Sternenrobe', sleeve: { base: '#2b3990', shade: '#1f2a6b', len: 44, wide: true, trim: '#ffd23f' }, cloth(c, t = 0) {
    top(c, '#2b3990', '#1f2a6b', 'M-150 -190 H150 V4 Q0 16 -150 4Z'); hemLine(c, 4); line(c, 'M-150 -6 Q0 8 150 -6', 9, '#ffd23f');
    line(c, 'M-90 -120 L-60 -96 L-74 -62 M60 -130 L90 -104 L70 -76 L100 -50', 2.5, '#9fb4ff');
    for (const [x, y, r] of [[-90, -120, 6], [-60, -96, 5], [-74, -62, 6], [60, -130, 5], [90, -104, 7], [70, -76, 4], [100, -50, 6], [0, -40, 8]]) at(c, x, y, () => flat(c, starPath(r * (0.85 + 0.15 * Math.sin(t * 4 + x)), 0.42), '#fff1a6'));
  }, over(c) { cel(c, COLLAR, '#3d4db0', '#2b3990', -4, -5); line(c, 'M-80 -150 C-60 -112 60 -112 80 -150', 4, '#ffd23f'); } },
  brauschuerze: { name: 'Brauschürze', sleeve: { base: '#f4ead8', shade: '#dccbae', len: 30 }, cloth(c) {
    top(c, '#f4ead8', '#dccbae'); hemLine(c);
  }, over(c) {
    const p = P('M-60 -130 H60 L80 -10 Q0 8 -80 -10Z'); cel(c, p, '#8a6a4a', '#6d5236', -5, -4); line(c, 'M-60 -130 L-90 -160 M60 -130 L90 -160', 8);
    for (const [x, col] of [[-36, '#7fdce6'], [0, '#ff6fb5'], [36, '#8fd16a']]) at(c, x, -60, () => { ink(c, P('M-8 -20 H8 V-10 C18 -4 18 16 0 18 C-18 16 -18 -4 -8 -10Z'), col, 3.5); flat(c, E(-4, 2, 3, 5), '#fff', 0.6); ink(c, R(-6, -26, 12, 7, 2), '#c98a4a', 2.5); });
    ink(c, R(-50, -40, 100, 26, 6), '#6d5236', 4);
  } },
  ruestung: { name: 'Samurairüstung', sleeve: { base: '#c0392b', shade: '#962d22', len: 34, wide: true }, cloth(c) {
    top(c, '#2f2e3a', '#1d1c26', LONG);
    for (let y = -146; y < 0; y += 22) { line(c, `M-150 ${y} Q0 ${y + 10} 150 ${y}`, 14, '#c0392b'); line(c, `M-150 ${y} Q0 ${y + 10} 150 ${y}`, 3, '#962d22'); for (let x = -120; x <= 120; x += 30) flat(c, E(x, y + 3, 3), '#ffd23f'); }
  }, over(c) { cel(c, P('M-96 -152 C-80 -120 -40 -104 0 -104 C40 -104 80 -120 96 -152 L80 -164 C60 -140 30 -128 0 -128 C-30 -128 -60 -140 -80 -164Z'), '#3b3a4a', '#262533', -4, -5); } },
  waldwams: { name: 'Waldwams', sleeve: { base: '#4f8a3a', shade: '#3a6a2a', len: 40 }, cloth(c) {
    top(c, '#4f8a3a', '#3a6a2a', 'M-150 -190 H150 V-14 L120 -30 L90 -10 L60 -28 L30 -8 L0 -26 L-30 -8 L-60 -28 L-90 -10 L-120 -30 L-150 -14Z');
    line(c, 'M-150 -14 L-120 -30 L-90 -10 L-60 -28 L-30 -8 L0 -26 L30 -8 L60 -28 L90 -10 L120 -30 L150 -14', 5);
    line(c, 'M-150 -70 Q0 -50 150 -70', 16); line(c, 'M-150 -70 Q0 -50 150 -70', 8, '#8a6a4a'); ink(c, R(-14, -76, 28, 22, 4), '#d9a43a', 4);
    line(c, 'M-20 -150 L0 -120 L20 -150', 4); for (const y of [-140, -126]) line(c, `M-12 ${y} H12`, 3);
  } },
  schuerzenkleid: { name: 'Schürzenkleid', sleeve: { base: '#ffd86b', shade: '#ebb93a', len: 16, puff: true }, cloth(c) { flat(c, P(LONG), '#ffd86b'); },
  over(c) {
    const p = P('M-62 -150 C-72 -120 -90 -96 -122 -72 C-144 -52 -154 -30 -154 -12 Q0 6 154 -12 C154 -30 144 -52 122 -72 C90 -96 72 -120 62 -150Z');
    cel(c, p, '#ffd86b', '#ebb93a', -10, -5, 0); inside(c, p, () => line(c, 'M-160 -20 Q0 0 160 -20', 14, '#6fa8e8')); line(c, p, 5);
    const a = P('M-48 -126 H48 L60 -16 Q0 -4 -60 -16Z'); cel(c, a, '#ffffff', '#e2e8f0', -4, -4); line(c, 'M-60 -16 Q-50 -6 -40 -16 Q-30 -6 -20 -16 Q-10 -6 0 -16 Q10 -6 20 -16 Q30 -6 40 -16 Q50 -6 60 -16', 3.5, '#cfd8e6');
    for (const s of [-1, 1]) line(c, `M${s * 46} -124 L${s * 64} -158`, 9, '#ffffff');
  } },
  karomantel: { name: 'Karomantel', sleeve: { base: '#b08a5a', shade: '#8a6a42', len: 44, trim: '#8a6a42' }, cloth(c) {
    top(c, '#b08a5a', '#8a6a42', 'M-150 -190 H150 V0 Q0 14 -150 0Z'); inside(c, P('M-150 -190 H150 V0 Q0 14 -150 0Z'), () => check(c, 160, 200, '#8a6a42', '#c9a575')); hemLine(c, 0);
  }, over(c) {
    const p = P('M-130 -150 C-140 -110 -150 -80 -152 -60 Q0 -36 152 -60 C150 -80 140 -110 130 -150 C80 -170 -80 -170 -130 -150Z'); cel(c, p, '#a07a4a', '#8a6a42', -5, -6); inside(c, p, () => check(c, 160, 200, '#8a6a42', '#b8925f')); line(c, p, 5);
    for (const y of [-90, -64]) ink(c, E(0, y, 6), '#4a3220', 3);
  } },
  nachtrock: { name: 'Nachtrock', sleeve: { base: '#2a2433', shade: '#15111b', len: 44, trim: '#fff' }, cloth(c) {
    top(c, '#2a2433', '#15111b', 'M-150 -190 H150 V-14 Q0 4 -150 -14Z'); hemLine(c, -14);
    ink(c, P('M-40 -160 L0 -40 L40 -160Z'), '#c0263a', 5); for (const y of [-110, -86, -62]) flat(c, E(0, y, 4), '#ffd23f');
    for (const s of [-1, 1]) { c.save(); c.scale(s, 1); ink(c, P('M46 -164 L64 -110 L44 -100 L0 -36 L28 -128Z'), '#3b3346', 4.5); c.restore(); }
  } },
};

export const backs = {
  sternschleier: { name: 'Sternenschleier', draw(c, t = 0) {
    cape(c, t, '#1f2a6b', '#141c4d', 10, '#ffd23f');
    for (const [x, y, r] of [[-120, -60, 7], [-60, -30, 5], [110, -80, 6], [140, -30, 8], [60, -20, 4], [-150, -10, 5]]) at(c, x + Math.sin(t * 1.8) * 4, y, () => flat(c, starPath(r * (0.8 + 0.2 * Math.sin(t * 3 + x)), 0.4), '#fff1a6'));
  }, straps(c) { capeStraps(c, '#1f2a6b', '#ffe066'); } },
  fahne: { name: 'Rückenfahne', draw(c, t = 0) {
    const w = Math.sin(t * 2.4) * 6; line(c, 'M96 -60 V-300', 9); line(c, 'M96 -60 V-300', 4, '#c98a4a');
    cel(c, P(`M100 -294 C130 ${-300 + w} 150 ${-290 - w} 176 -296 V-190 C150 ${-184 - w} 130 ${-196 + w} 100 -190Z`), '#fff8ec', '#e2d6c0', -3, -3); flower(c, 138, -244, 18, '#ff8fab', '#ffd23f', 2.5);
  } },
  koecher: { name: 'Köcher und Bogen', draw(c) {
    at(c, 70, -100, () => { c.rotate(0.35); cel(c, R(-20, -100, 40, 120, 14), '#8a6a4a', '#6d5236', -3, -3); for (const [x, col] of [[-10, '#e84b4b'], [0, '#ffd23f'], [10, '#e84b4b']]) { line(c, `M${x} -100 V-140`, 4, '#c98a4a'); ink(c, P(`M${x} -150 L${x - 7} -136 H${x + 7}Z`), col, 3); } });
    line(c, 'M-110 -200 C-170 -130 -170 -50 -110 20', 10); line(c, 'M-110 -200 C-170 -130 -170 -50 -110 20', 5, '#c98a4a'); line(c, 'M-110 -200 L-110 20', 2.5, '#fff8ec');
  }, straps(c) { line(c, 'M-60 -156 L80 -30', 13); line(c, 'M-60 -156 L80 -30', 6, '#8a6a4a'); } },
  fledercape: { name: 'Fledercape', draw(c, t = 0) {
    cape(c, t, '#2a2433', '#15111b', 4, '#c0263a');
    for (const s of [-1, 1]) at(c, s * 86, -150, () => { c.scale(s, 1); cel(c, P('M0 10 C10 -30 30 -60 60 -70 C50 -40 40 -10 20 16Z'), '#c0263a', '#8a1a2a', -3, -3); });
  }, straps(c) { capeStraps(c, '#2a2433', '#c0263a'); } },
};
