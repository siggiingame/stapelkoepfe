// Kostüme, Gruppe C: Ritter aus Klötzchen, Tiefsee, Feuer und Eis, Zirkus und Werkstatt.

import { INK, TAU, P, E, R, ink, line, flat, inside, at, cel, starPath, top, hemLine, shine, dots, COLLAR, cape, capeStraps, wings, bubble, flower, LONG, leaf, sequins } from './kit.js';

export const SETS = {
  pixelritter: { name: 'Pixel-Ritter', tier: 'selten', parts: ['pixelhelm', 'pixelruestung', 'pixelschwert'], fx: 'pixel', pose: 'salute' },
  taucher: { name: 'Laternenfisch-Taucher', tier: 'episch', parts: ['laternenhelm', 'taucheranzug', 'sauerstoff'], fx: 'bubble', pose: 'float' },
  drache: { name: 'Vulkandrache', tier: 'legendaer', parts: ['drachenkopf', 'drachenbauch', 'drachenfluegel'], fx: 'ember', pose: 'flex' },
  bienenkoenigin: { name: 'Bienenkönigin', tier: 'selten', parts: ['wabenkrone', 'honigkleid', 'bienenfluegel'], fx: 'spark', pose: 'float' },
  sushi: { name: 'Sushi-Meister', tier: 'normal', parts: ['sushihut', 'sushijacke', 'algenschal'], fx: 'confetti', pose: 'bow' },
  astro: { name: 'Astro-Gärtner', tier: 'selten', parts: ['astrohelm', 'raumanzug', 'pflanzentank'], fx: 'leaf', pose: 'float' },
  uhrwerk: { name: 'Uhrwerk-Erfinder', tier: 'episch', parts: ['zahnradhut', 'erfinderweste', 'aufziehschluessel'], fx: 'spark', pose: 'conduct' },
  disco: { name: 'Disco-Roboter', tier: 'episch', parts: ['discohelm', 'roboterbrust', 'ledvisier'], fx: 'note', pose: 'dance' },
  phoenix: { name: 'Eis-Phönix', tier: 'legendaer', parts: ['eiskrone', 'eisgefieder', 'phoenixfluegel'], fx: 'snow', pose: 'float' },
  zirkus: { name: 'Zirkusdirektor', tier: 'normal', parts: ['zylinder', 'frack', 'zwirbelbart'], fx: 'confetti', pose: 'conduct' },
};

const px = (c, x, y, s, col) => { c.fillStyle = col; c.fillRect(x, y, s, s); };
function gear(c, x, y, r, col, t = 0) {
  at(c, x, y, () => { const p = new Path2D(); const n = 8; for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, rr = i % 2 ? r * 0.78 : r; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } p.closePath(); ink(c, p, col, 3.5); ink(c, E(0, 0, r * 0.32), '#3b2f2a', 3); }, t);
}

export const hats = {
  pixelhelm: { name: 'Pixelhelm', noEars: true, draw(c) {
    const s = 14, rows = ['..XXXXXXX..', '.XXXXXXXXX.', 'XXXXXXXXXXX', 'XXOOOOOOOXX', 'XX.......XX', 'XX.......XX'];
    rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '.') return; const x = (i - 5.5) * s, y = -70 + j * s; px(c, x, y, s, ch === 'O' ? '#7f8ba0' : (i + j) % 2 ? '#cfd8e6' : '#b8c3d4'); }));
    line(c, 'M-77 14 V-28 H-63 V-42 H-49 V-56 H-21 V-70 H21 V-56 H49 V-42 H63 V-28 H77 V14', 5);
    for (let i = 0; i < 4; i++) px(c, -6, -112 + i * 12, 12, i % 2 ? '#e84b4b' : '#ff6f7f'); line(c, 'M-6 -112 H6 V-64 H-6Z', 3);
  } },
  laternenhelm: { name: 'Laternenhelm', draw(c, t = 0) {
    bubble(c, '#d9a43a', '#b07f24');
    line(c, 'M0 -38 C10 -80 50 -100 70 -86', 6); const k = 0.7 + 0.3 * Math.sin(t * 4);
    at(c, 74, -84, () => { flat(c, E(0, 0, 26 * k), '#fff6a0', 0.35); ink(c, E(0, 0, 12), '#fff6a0', 4); flat(c, E(-3, -3, 4), '#fff'); });
  } },
  drachenkopf: { name: 'Drachenkapuze', noEars: true, draw(c) {
    const d = P('M-96 60 C-110 -20 -70 -78 0 -78 C70 -78 110 -20 96 60 C80 40 60 20 0 20 C-60 20 -80 40 -96 60Z'); cel(c, d, '#e0482e', '#b8321c', -8, -6);
    inside(c, d, () => { for (const [x, y] of [[-50, -40], [-20, -56], [14, -56], [46, -40], [-64, -8], [62, -8]]) ink(c, P(`M${x - 10} ${y} Q${x} ${y + 14} ${x + 10} ${y}`), null, 3); }); line(c, d, 5);
    for (const s of [-1, 1]) at(c, s * 56, -60, () => { c.scale(s, 1); ink(c, P('M-10 4 C-6 -30 10 -50 30 -60 C22 -40 16 -14 12 8Z'), '#ffd23f', 4.5); });
    for (const [x, y, r] of [[0, -84, 0], [-28, -78, -0.3], [28, -78, 0.3]]) at(c, x, y, () => ink(c, P('M-8 6 L0 -16 L8 6Z'), '#ff9f45', 3.5), r);
    for (const s of [-1, 1]) at(c, s * 40, 14, () => { flat(c, E(0, 0, 16, 10), '#fff2c0'); flat(c, E(s * 2, 0, 5, 8), '#3b2317'); });
  } },
  wabenkrone: { name: 'Wabenkrone', draw(c) {
    const hex = (x, y, r) => { const p = new Path2D(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + Math.PI / 6; p[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } p.closePath(); return p; };
    for (const [x, y] of [[-36, -6], [-12, -18], [12, -18], [36, -6], [0, -38]]) { ink(c, hex(x, y, 15), '#ffd23f', 4); flat(c, hex(x, y + 3, 7), '#ffb02e'); }
    for (const s of [-1, 1]) { line(c, `M${s * 18} -40 Q${s * 30} -80 ${s * 50} -92`, 4.5); ink(c, E(s * 52, -94, 8), '#3b2f2a', 3.5); }
    ink(c, starPath(11, 0.5), '#fff6c0', 3.5);
  } },
  sushihut: { name: 'Sushihut', draw(c) {
    cel(c, P('M-70 10 C-76 -24 -60 -44 -30 -46 C0 -48 30 -48 50 -44 C76 -40 80 -10 70 10 Q0 22 -70 10Z'), '#fffdf8', '#e6dfd2', -6, -5);
    for (const [x, y] of [[-40, -20], [-14, -30], [12, -24], [40, -28], [-24, -4], [26, -6]]) flat(c, E(x, y, 6, 4, 0.3), '#efe8db');
    const fish = P('M-80 -36 C-60 -80 40 -86 84 -50 C70 -34 40 -30 0 -32 C-40 -34 -60 -28 -80 -36Z'); cel(c, fish, '#ff8a5c', '#e2643a', -4, -5);
    inside(c, fish, () => line(c, 'M-50 -70 Q-40 -50 -48 -34 M-20 -78 Q-10 -56 -18 -34 M12 -80 Q22 -58 14 -34 M44 -72 Q52 -54 46 -38', 6, '#ffd2bd')); line(c, fish, 5);
    cel(c, R(-12, -50, 24, 64, 5), '#2f4a3a', '#1f3428', -2, -2);
  } },
  astrohelm: { name: 'Astrohelm', draw(c, t = 0) {
    bubble(c, '#e9eef6', '#bcc8da');
    at(c, -60, 50, () => { line(c, 'M0 0 Q4 -30 -4 -54', 4.5, '#5d8f43'); leaf(c, -4, -40, 0.6, -2.4, '#8fd16a'); leaf(c, -2, -50, 0.55, -0.6, '#8fd16a'); flower(c, -4, -58, 8 + Math.sin(t * 2), '#fff', '#ffd23f', 2); });
    line(c, 'M60 -36 L80 -76', 5); ink(c, E(82, -80, 7), '#ff5d5d', 3.5);
  } },
  zahnradhut: { name: 'Zahnradhut', draw(c, t = 0) {
    cel(c, E(0, 4, 96, 18), '#5a3e2a', '#3f2a1c', -3, -5);
    const k = P('M-50 4 L-46 -96 Q0 -106 46 -96 L50 4 Q0 14 -50 4Z'); cel(c, k, '#6d4c34', '#4f3624', -8, -3);
    line(c, 'M-48 -20 Q0 -10 48 -20', 12, '#d9a43a');
    gear(c, -20, -60, 20, '#d9a43a', t); gear(c, 18, -44, 13, '#cfd8e6', -t * 1.5);
    for (const s of [-1, 1]) { ink(c, E(s * 22, -96, 15), '#bff0d8', 5); line(c, E(s * 22, -96, 15), 3, '#d9a43a'); }
  } },
  discohelm: { name: 'Discohelm', noEars: true, draw(c, t = 0) {
    const d = P('M-80 30 C-88 -40 -48 -76 0 -76 C48 -76 88 -40 80 30 Z'); cel(c, d, '#cfd8e6', '#9aa8bd', -8, -6);
    inside(c, d, () => { for (let i = 0; i < 6; i++) line(c, `M${-80 + i * 32} -80 V40`, 2, '#9aa8bd'); }); line(c, d, 5);
    for (const s of [-1, 1]) at(c, s * 82, 10, () => { ink(c, R(-10, -18, 20, 36, 6), '#7f8ba0', 4); line(c, `M0 -18 L${s * 10} -40`, 4); ink(c, E(s * 12, -44, 6), '#ff5d5d', 3); });
    at(c, 0, -100, () => { line(c, 'M0 24 V12', 4); const b = E(0, 0, 16); ink(c, b, '#e9eef6', 4); inside(c, b, () => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) flat(c, R(-16 + i * 8, -16 + j * 8, 7, 7, 1), (i + j + Math.floor(t * 6)) % 3 ? '#cfd8e6' : '#ff6fb5'); }); line(c, b, 4); });
  } },
  eiskrone: { name: 'Eiskrone', draw(c, t = 0) {
    for (const [x, y, r, s] of [[-50, -10, -0.5, 0.9], [-26, -30, -0.25, 1.1], [0, -40, 0, 1.3], [26, -30, 0.25, 1.1], [50, -10, 0.5, 0.9]]) at(c, x, y, () => { const p = P('M0 20 C-14 0 -12 -40 0 -64 C12 -40 14 0 0 20Z'); cel(c, p, '#bff0ff', '#7fcbe8', -3, -3); line(c, 'M0 14 V-50', 2.5, '#fff'); }, r, s);
    line(c, 'M-70 14 Q0 -6 70 14', 10); line(c, 'M-70 14 Q0 -6 70 14', 5, '#e8f8ff'); ink(c, P('M0 -4 L10 8 L0 20 L-10 8Z'), '#7fdce6', 3.5);
  } },
  zylinder: { name: 'Zylinder', draw(c) {
    cel(c, E(0, 6, 92, 18), '#c0263a', '#8a1a2a', -3, -5); const k = P('M-48 6 L-52 -96 Q0 -108 52 -96 L48 6 Q0 16 -48 6Z'); cel(c, k, '#d9414a', '#ab2b36', -8, -3);
    line(c, 'M-50 -18 Q0 -8 50 -18', 14, '#ffd23f'); line(c, 'M-50 -18 Q0 -8 50 -18', 3, '#c9830f'); at(c, 30, -20, () => flat(c, starPath(9, 0.45), '#fff6c0'));
    line(c, 'M-52 -96 Q0 -108 52 -96', 5);
  } },
};

export const faces = {
  ledvisier: { name: 'LED-Visier', draw(c, t = 0) {
    const p = P('M-112 -50 Q0 -64 112 -50 L106 0 Q0 -14 -106 0Z'); flat(c, p, '#2a2433', 0.92); line(c, p, 7);
    inside(c, p, () => { for (let i = 0; i < 12; i++) { const on = (i + Math.floor(t * 8)) % 4 === 0; flat(c, R(-100 + i * 17, -40, 12, 12, 3), on ? '#ff6fb5' : '#4cf2b8', on ? 1 : 0.7); } });
  } },
  zwirbelbart: { name: 'Zwirbelbart', move: 1.6, draw(c) {
    cel(c, P('M0 26 C12 14 36 14 50 22 C64 30 78 18 74 4 C86 12 90 36 72 46 C56 54 36 44 22 38 C14 36 6 34 0 34 C-6 34 -14 36 -22 38 C-36 44 -56 54 -72 46 C-90 36 -86 12 -74 4 C-78 18 -64 30 -50 22 C-36 14 -12 14 0 26Z'), '#3b2317', '#22140c', -2, -3, 4);
  } },
};

export const necks = {
  algenschal: { name: 'Algenschal', draw(c) {
    const b = COLLAR; cel(c, b, '#2f4a3a', '#1f3428', -4, -7, 0); inside(c, b, () => line(c, 'M-62 -160 L-50 -100 M-28 -140 L-22 -84 M8 -140 L10 -84 M42 -140 L36 -84', 3, '#45664f')); line(c, b, 5);
    for (const [x, col] of [[-40, '#ff8a5c'], [0, '#ffd23f'], [40, '#8fd16a']]) at(c, x, -108, () => { ink(c, E(0, 0, 11), '#fffdf8', 3.5); flat(c, E(0, 0, 5), col); });
  } },
};

export const bodies = {
  pixelruestung: { name: 'Pixelrüstung', sleeve: { base: '#cfd8e6', shade: '#9aa8bd', len: 44, trim: '#7f8ba0' }, cloth(c) {
    for (let y = -190; y < 20; y += 16) for (let x = -150; x < 150; x += 16) px(c, x, y, 16, ((x + y) / 16) % 2 ? '#cfd8e6' : '#b8c3d4');
    for (const [x, y, col] of [[-16, -120, '#e84b4b'], [0, -120, '#e84b4b'], [-32, -104, '#e84b4b'], [16, -104, '#e84b4b'], [-16, -104, '#ff6f7f'], [0, -104, '#ff6f7f'], [-16, -88, '#e84b4b'], [0, -88, '#e84b4b']]) px(c, x, y, 16, col);
    for (let x = -150; x < 150; x += 16) px(c, x, -48, 16, '#8a6a4a');
  } },
  taucheranzug: { name: 'Taucheranzug', sleeve: { base: '#ffcc4d', shade: '#e0a526', len: 44, trim: '#d9a43a' }, cloth(c) {
    top(c, '#ffcc4d', '#e0a526', LONG);
    at(c, 0, -84, () => { cel(c, E(0, 0, 32), '#d9a43a', '#b07f24', -3, -3); flat(c, E(0, 0, 22), '#1f4d6b'); flat(c, E(-6, -6, 7), '#7fdce6', 0.7); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; flat(c, E(Math.cos(a) * 27, Math.sin(a) * 27, 3), '#fff4c2'); } });
    line(c, 'M-150 -40 Q0 -20 150 -40', 16); line(c, 'M-150 -40 Q0 -20 150 -40', 8, '#7a5a3a');
  } },
  drachenbauch: { name: 'Drachenbauch', sleeve: { base: '#e0482e', shade: '#b8321c', len: 44 }, cloth(c) {
    top(c, '#e0482e', '#b8321c', LONG);
    const b = P('M-70 -140 C-90 -100 -96 -50 -80 -8 H80 C96 -50 90 -100 70 -140Z'); cel(c, b, '#ffd06a', '#f0a62e', -4, -4);
    inside(c, b, () => { for (let y = -126; y < 0; y += 22) line(c, `M-90 ${y} Q0 ${y + 14} 90 ${y}`, 4, '#e09a2a'); });
    for (const [x, y] of [[-110, -110], [-120, -60], [110, -110], [120, -60]]) ink(c, P(`M${x - 10} ${y} Q${x} ${y + 14} ${x + 10} ${y}`), null, 3);
  } },
  honigkleid: { name: 'Honigkleid', sleeve: { base: '#3b2f2a', shade: '#241c18', len: 14, puff: true }, cloth(c) { flat(c, P(LONG), '#ffd23f'); },
  over(c) {
    const p = P('M-60 -150 C-70 -120 -92 -96 -122 -72 C-144 -52 -154 -30 -154 -12 Q-128 0 -102 -10 Q-76 2 -50 -8 Q-25 2 0 -8 Q25 2 50 -8 Q76 2 102 -10 Q128 0 154 -12 C154 -30 144 -52 122 -72 C92 -96 70 -120 60 -150Z');
    cel(c, p, '#ffd23f', '#eaaa12', -10, -5, 0); inside(c, p, () => { for (const y of [-110, -70, -30]) line(c, `M-170 ${y} Q0 ${y + 20} 170 ${y}`, 18, '#3b2f2a'); }); line(c, p, 5);
    at(c, 0, -122, () => ink(c, P('M0 -14 L12 -7 V7 L0 14 L-12 7 V-7Z'), '#ffb02e', 4));
  } },
  sushijacke: { name: 'Sushijacke', sleeve: { base: '#fffdf8', shade: '#e6dfd2', len: 36 }, cloth(c) {
    top(c, '#fffdf8', '#e6dfd2', 'M-150 -190 H150 V-24 Q0 -4 -150 -24Z'); hemLine(c, -24); line(c, 'M-60 -156 L20 -40', 5);
  }, over(c) { const a = P('M-56 -110 H56 L66 -10 Q0 6 -66 -10Z'); cel(c, a, '#3a5f9e', '#2a4a80', -4, -4); line(c, 'M-56 -110 L-80 -150 M56 -110 L80 -150', 6); for (const x of [-30, 0, 30]) flat(c, E(x, -40, 6, 4), '#fff'); } },
  raumanzug: { name: 'Raumanzug', sleeve: { base: '#f4f7fb', shade: '#c6d0de', len: 44, trim: '#8fd16a' }, cloth(c) {
    top(c, '#f4f7fb', '#c6d0de', LONG); line(c, 'M-150 -40 Q0 -20 150 -40', 14, '#8fd16a');
    ink(c, R(-44, -120, 88, 54, 10), '#e9eef6', 4.5); for (const [x, col] of [[-26, '#ff5d5d'], [-6, '#ffd23f'], [14, '#4cc9f0']]) ink(c, E(x, -100, 6), col, 3); ink(c, R(-30, -86, 60, 12, 4), '#8fd16a', 3);
    for (const [x, y] of [[-100, -90], [96, -80]]) at(c, x, y, () => leaf(c, 0, 0, 0.7, -0.8, '#8fd16a'));
  } },
  erfinderweste: { name: 'Erfinderweste', sleeve: { base: '#f4ead8', shade: '#dccbae', len: 34 }, cloth(c, t = 0) {
    top(c, '#f4ead8', '#dccbae'); hemLine(c);
    for (const s of [-1, 1]) { c.save(); c.scale(s, 1); cel(c, P('M30 -164 L134 -120 L140 -40 L20 -30 Z'), '#8a5a3a', '#6d4429', -4, -4); c.restore(); }
    gear(c, -70, -90, 16, '#d9a43a', t); gear(c, 80, -70, 12, '#cfd8e6', -t); ink(c, R(50, -120, 30, 26, 4), '#6d4429', 3.5); line(c, 'M58 -130 V-150 M70 -128 V-146', 4, '#cfd8e6');
  } },
  roboterbrust: { name: 'Roboterbrust', sleeve: { base: '#cfd8e6', shade: '#9aa8bd', len: 44, stripes: '#7f8ba0' }, cloth(c, t = 0) {
    top(c, '#cfd8e6', '#9aa8bd', LONG);
    ink(c, R(-56, -124, 112, 76, 12), '#2a2433', 5); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const on = (i + j * 2 + Math.floor(t * 5)) % 5 === 0; flat(c, R(-46 + i * 24, -114 + j * 22, 18, 14, 4), on ? '#ffd23f' : ['#ff6fb5', '#4cf2b8', '#6fd2ff'][(i + j) % 3], on ? 1 : 0.75); }
    for (const [x, y] of [[-110, -120], [110, -120], [-110, -30], [110, -30]]) ink(c, E(x, y, 6), '#e9eef6', 2.5);
  } },
  eisgefieder: { name: 'Eisgefieder', sleeve: { base: '#bff0ff', shade: '#7fcbe8', len: 44, wide: true }, cloth(c) {
    top(c, '#dff7ff', '#a9def2', LONG);
    for (let y = -150; y < 0; y += 26) for (let x = -140 + ((y / 26) % 2) * 20; x < 150; x += 40) at(c, x, y, () => { ink(c, P('M-16 -6 Q0 22 16 -6'), null, 3); flat(c, P('M-14 -6 Q0 18 14 -6 Q0 2 -14 -6Z'), '#ffffff', 0.7); });
  } },
  frack: { name: 'Frack', sleeve: { base: '#d9414a', shade: '#ab2b36', len: 44, trim: '#ffd23f' }, cloth(c) {
    top(c, '#d9414a', '#ab2b36', 'M-150 -190 H150 V-24 Q0 -4 -150 -24Z'); hemLine(c, -24);
    ink(c, P('M-40 -160 L0 -40 L40 -160Z'), '#fff8ec', 5); for (const y of [-100, -76]) { flat(c, E(-56, y, 6), '#ffd23f'); flat(c, E(56, y, 6), '#ffd23f'); }
    line(c, 'M-60 -40 Q-80 0 -110 20 M60 -40 Q80 0 110 20', 12); line(c, 'M-60 -40 Q-80 0 -110 20 M60 -40 Q80 0 110 20', 6, '#ab2b36');
  }, over(c) { at(c, 0, -106, () => { for (const s of [-1, 1]) { c.save(); c.scale(s, 1); ink(c, P('M4 0 L30 -16 Q36 -18 36 -10 V10 Q36 18 30 16Z'), '#2a2433', 4.5); c.restore(); } ink(c, R(-8, -9, 16, 18, 5), '#3b3346', 4); }); } },
};

export const backs = {
  pixelschwert: { name: 'Schwert und Schild', draw(c) {
    at(c, 96, -150, () => { c.rotate(0.5); for (let i = 0; i < 9; i++) px(c, -8, -120 + i * 16, 16, i < 7 ? (i % 2 ? '#e9eef6' : '#cfd8e6') : '#8a6a4a'); px(c, -32, -8, 16, '#d9a43a'); px(c, -16, -8, 16, '#d9a43a'); px(c, 0, -8, 16, '#d9a43a'); px(c, 16, -8, 16, '#d9a43a'); line(c, 'M-8 -120 H8 V24 H-8Z', 3); });
    at(c, -100, -110, () => { for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) { if ((j === 5 && (i === 0 || i === 4))) continue; px(c, -40 + i * 16, -48 + j * 16, 16, (i === 2 || j === 2) ? '#ffd23f' : '#3d7be0'); } line(c, 'M-40 -48 H40 V32 H24 V48 H-24 V32 H-40Z', 4); });
  } },
  sauerstoff: { name: 'Sauerstoffflaschen', draw(c) { for (const s of [-1, 1]) at(c, s * 54, -110, () => { cel(c, R(-28, -60, 56, 120, 26), '#d9a43a', '#b07f24', -4, -4); ink(c, R(-10, -76, 20, 18, 4), '#7f8ba0', 4); shine(c, -10, -30, 6, 18, 0, 0.5); }); line(c, 'M54 -186 C80 -230 120 -200 110 -160', 8, '#7f8ba0'); } },
  drachenfluegel: { name: 'Drachenflügel', draw(c, t = 0) {
    const k = 0.1 * Math.sin(t * 3);
    wings(c, 'M50 -120 C80 -200 160 -250 210 -230 C190 -200 186 -170 196 -140 C170 -150 150 -130 156 -104 C130 -116 110 -96 112 -72 C90 -84 70 -90 50 -96Z', '#e0482e', '#b8321c', k2 => line(k2, 'M60 -110 L200 -226 M60 -104 L190 -142 M60 -100 L150 -104', 3, '#8a2214'), k);
    at(c, 120, -10, () => { cel(c, P('M-40 0 C0 -10 40 -30 60 -60 L70 -40 C50 -10 10 10 -40 14Z'), '#e0482e', '#b8321c', -3, -3); ink(c, P('M58 -62 L84 -70 L70 -40Z'), '#ffd23f', 3.5); });
  } },
  bienenfluegel: { name: 'Bienenflügel', draw(c, t = 0) {
    const k = 0.12 * Math.sin(t * 18);
    for (const s of [-1, 1]) at(c, s * 50, -130, () => { c.scale(s, 1); c.rotate(-0.3 - k); const p = E(60, -30, 60, 34, -0.4); flat(c, p, '#e8f8ff', 0.7); line(c, p, 4.5); line(c, 'M10 -6 Q50 -30 100 -50', 2, '#9fd0e8'); const q = E(46, 14, 40, 22, 0.2); flat(c, q, '#e8f8ff', 0.7); line(c, q, 4.5); });
  } },
  pflanzentank: { name: 'Pflanzentank', draw(c, t = 0) {
    cel(c, R(-74, -190, 148, 160, 30), '#e9eef6', '#bcc8da', -5, -5); const g = R(-56, -174, 112, 90, 22); flat(c, g, '#bff0d8', 0.6); line(c, g, 4.5);
    inside(c, g, () => { flat(c, R(-60, -110, 120, 30, 0), '#8a6a4a'); line(c, 'M-20 -110 Q-26 -140 -14 -160 M20 -110 Q30 -140 14 -150', 4, '#5d8f43'); leaf(c, -14, -150, 0.5, -2, '#8fd16a'); flower(c, 14, -152, 9 + Math.sin(t * 2), '#ff8fab', '#ffd23f', 2); });
  } },
  aufziehschluessel: { name: 'Aufziehschlüssel', draw(c, t = 0) {
    at(c, 0, -90, () => { line(c, 'M0 0 H-170', 12); line(c, 'M0 0 H-170', 6, '#d9a43a'); at(c, -170, 0, () => { c.scale(1, Math.cos(t * 2.5)); for (const s of [-1, 1]) cel(c, P(`M0 0 C${s * 0} ${s * -10} -10 ${s * 50} -40 ${s * 50} C-70 ${s * 50} -70 ${s * 6} -40 ${s * 4} Z`), '#ffd23f', '#e8a317', -3, -3); }); });
  } },
  phoenixfluegel: { name: 'Phönixflügel', draw(c, t = 0) {
    const k = 0.07 * Math.sin(t * 2);
    for (const s of [-1, 1]) at(c, s * 70, -118, () => { c.scale(s, 1); c.rotate(-k);
      cel(c, P('M0 10 C20 -80 80 -150 150 -150 C160 -130 150 -110 136 -100 C160 -96 160 -70 140 -62 C160 -50 150 -26 128 -24 C138 -6 120 10 100 6 C70 40 20 44 0 10Z'), '#dff7ff', '#a9def2', -6, -6);
      line(c, 'M136 -100 Q100 -96 76 -80 M140 -62 Q104 -60 80 -46 M128 -24 Q100 -26 76 -18', 4, '#7fcbe8'); at(c, 120, -130, () => flat(c, starPath(8, 0.4), '#ffffff')); });
  } },
};
