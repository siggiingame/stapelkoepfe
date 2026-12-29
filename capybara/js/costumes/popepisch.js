// Popkultur-Kostüme, epische und legendäre Stufe: Raumschiff-Pilot, Drachenreiter, Neon-Hacker, Vampir-Rockstar,
// Kometenheld (Superhelden-Stil mit Sternenschweif) und Schatten-Shogun (Anime-Stil mit lebenden Schatten).
// Eigene Entwürfe: keine bekannten Helden, Filme, Serien oder Spiele, auch keine typischen Farbkombinationen von ihnen.

import { INK, TAU, P, E, R, ink, line, flat, inside, at, cel, starPath, HEART, top, hemLine, shine, dots, LONG, COLLAR, cape, capeStraps, wings } from './kit.js';
import { glow } from '../pen.js';
import { faceIcon, hood, helmet, jacket, chain, straps, patch, badge } from './popkit.js';

export const SETS = {
  pilot: { name: 'Raumschiff-Pilot', tier: 'episch', parts: ['pilotenhelm', 'funkknopf', 'druckkragen', 'pilotenanzug', 'duesenrucksack'], fx: 'star', pose: 'float' },
  drachenreiter: { name: 'Drachenreiter', tier: 'episch', parts: ['reiterkappe', 'schuppenwange', 'zahnkette', 'reiterleder', 'babydrache'], fx: 'ember', pose: 'heroic' },
  hacker: { name: 'Neon-Hacker', tier: 'episch', parts: ['neonkapuze', 'stirnvisier', 'kabelhoerer', 'schaltkreishoodie', 'hologrammschirme'], fx: 'code', pose: 'conduct' },
  vampir: { name: 'Vampir-Rockstar', tier: 'episch', parts: ['vampirtolle', 'vampirzaehnchen', 'stehkragen', 'nachtjacke', 'fledermausgitarre'], fx: 'bat', pose: 'flex' },
  komet: { name: 'Kometenheld', tier: 'legendaer', parts: ['kometendiadem', 'kometenwangen', 'kometenkragen', 'kometenanzug', 'kometenschweif'], fx: 'comet', pose: 'heroic' },
  shogun: { name: 'Schatten-Shogun', tier: 'legendaer', parts: ['mondhelm', 'shogunzeichen', 'windschal', 'shogunruestung', 'lebendeschatten'], fx: 'shadow', pose: 'salute' },
};

// Kometenheld: tiefes Violett, Minze und Silber. Schatten-Shogun: Nachtblau, Pflaume und Mondgold.
const KV = '#4b2a8c', KS = '#341c66', KM = '#5ff0c8', KG = '#e8eef8';
const SN = '#1e2140', SS = '#12142a', SP = '#6a3a7a', SG = '#f0c95a';

export const hats = {
  pilotenhelm: { name: 'Pilotenhelm', noEars: true, draw(c, t = 0) {
    helmet(c, '#f4f1ff', '#c9c0e8', (k, d) => { inside(k, d, () => { line(k, 'M-140 40 Q0 -40 140 40', 16, '#b49cf0'); }); line(k, d, 5); });
    cel(c, P('M-90 6 C-70 -30 70 -30 90 6 L84 16 C64 -6 -64 -6 -84 16Z'), '#7fe0ff', '#4ab8e0', -3, -3); shine(c, -40, -6, 22, 4, -0.1, 0.6);
    line(c, 'M60 -56 L84 -100', 5); const k = 0.6 + 0.4 * Math.sin(t * 6); ink(c, E(86, -104, 7), '#ff8fd2', 3); flat(c, E(86, -104, 14), '#ff8fd2', 0.3 * k);
  } },
  reiterkappe: { name: 'Drachenreiter-Kappe', noEars: true, draw(c) {
    const d = P('M-110 120 C-130 20 -96 -64 0 -64 C96 -64 130 20 110 120 L92 120 C100 50 80 -6 0 -6 C-80 -6 -100 50 -92 120 Z'); cel(c, d, '#9a6a44', '#7a4e2e', -8, -6);
    inside(c, d, () => line(c, 'M0 -70 V0 M-80 -20 Q-60 30 -96 110 M80 -20 Q60 30 96 110', 3, '#7a4e2e')); line(c, d, 5);
    for (const [x, r] of [[-30, -0.25], [0, 0], [30, 0.25]]) at(c, x, -60, () => ink(c, P('M-9 4 L0 -22 L9 4Z'), '#e0482e', 3.5), r);
    line(c, 'M-76 -14 Q0 -36 76 -14', 9); for (const s of [-1, 1]) at(c, s * 34, -26, () => { ink(c, E(0, 0, 20, 16), '#d9a43a', 4); flat(c, E(0, 0, 13, 10), '#ffb35a', 0.8); shine(c, -5, -4, 5, 3); });
  } },
  neonkapuze: { name: 'Neon-Kapuze', noEars: true, draw(c, t = 0) {
    hood(c, '#22202e', '#141220', '#ff4fd8');
    const k = (Math.sin(t * 3) + 1) / 2; line(c, 'M-128 150 C-146 40 -108 -58 0 -58', 4, k > 0.5 ? '#45eaff' : '#ff4fd8'); line(c, 'M128 150 C146 40 108 -58 0 -58', 4, k > 0.5 ? '#ff4fd8' : '#45eaff');
  } },
  vampirtolle: { name: 'Rockstar-Tolle', draw(c) {
    const d = P('M-76 18 C-90 -10 -84 -40 -60 -54 C-40 -70 0 -76 30 -70 C70 -64 98 -40 104 -14 C108 0 100 12 92 16 C70 -4 40 -10 10 -6 C-24 -2 -54 6 -76 18Z');
    cel(c, d, '#26202e', '#141018', -6, -4); inside(c, d, () => { line(c, 'M-40 -50 Q20 -70 90 -30', 10, '#c0263a'); line(c, 'M-60 -30 Q0 -54 70 -26', 3, '#4a3a5a'); }); line(c, d, 5);
    at(c, 40, -72, () => ink(c, P('M0 10 C-6 -4 2 -18 16 -22 C8 -12 14 -2 12 10Z'), '#26202e', 4));
  } },
  kometendiadem: { name: 'Kometendiadem', draw(c, t = 0) {
    const band = P('M-98 30 Q0 -4 98 30 L94 44 Q0 12 -94 44Z'); cel(c, band, KG, '#b8c3d4', -2, -3);
    at(c, 0, -2, () => { const k = 1 + 0.08 * Math.sin(t * 4); glow(c, 0, -16, 60, '95,240,200', 0.5); c.scale(k, k);
      for (const s of [-1, 1]) at(c, s * 10, -10, () => { c.scale(s, 1); ink(c, P('M0 0 C20 -10 46 -10 70 -24 C56 -2 30 10 0 8Z'), KM, 3.5); });
      ink(c, starPath(28, 0.45), '#fff6c0', 4); flat(c, starPath(14, 0.45), KM); });
  } },
  mondhelm: { name: 'Mondhelm', noEars: true, draw(c, t = 0) {
    const d = P('M-84 30 C-92 -40 -50 -70 0 -70 C50 -70 92 -40 84 30 Z'); cel(c, d, SN, SS, -8, -6); inside(c, d, () => { for (const y of [-40, -16, 8]) line(c, `M-90 ${y} Q0 ${y - 18} 90 ${y}`, 4, SP); }); line(c, d, 5);
    for (const s of [-1, 1]) at(c, s * 84, 24, () => { c.scale(s, 1); cel(c, P('M0 -12 C30 -6 54 10 64 34 C40 30 20 26 0 26Z'), SN, SS, -3, -3); line(c, 'M6 0 Q30 8 52 28', 3, SP); });
    at(c, 0, -76, () => { glow(c, 0, -20, 70, '240,201,90', 0.35 + 0.1 * Math.sin(t * 2)); ink(c, P('M-60 0 C-50 -50 50 -50 60 0 C40 -26 -40 -26 -60 0Z'), SG, 4); });
    at(c, 0, -6, () => ink(c, E(0, 0, 12), SP, 3.5));
  } },
};

export const faces = {
  funkknopf: { name: 'Funk-Ohrknopf', draw(c, t = 0) {
    at(c, 112, -10, () => { ink(c, E(0, 0, 13), '#f4f1ff', 3.5); const on = Math.floor(t * 3) % 2; flat(c, E(0, 0, 6), on ? '#7fe0ff' : '#ff8fd2'); });
    line(c, 'M114 4 C116 30 104 48 88 56', 3.5); flat(c, E(86, 57, 4), '#b49cf0');
  } },
  schuppenwange: { name: 'Schuppen-Bemalung', draw(c) {
    for (const s of [-1, 1]) at(c, s * 100, 10, () => { for (const [x, y] of [[0, -14], [-10, 0], [10, 0], [0, 14]]) line(c, `M${x - 7} ${y} Q${x} ${y + 9} ${x + 7} ${y}`, 3.5, '#e0482e'); });
  } },
  stirnvisier: { name: 'Stirnvisier', draw(c, t = 0) {
    const d = P('M-96 -96 Q0 -112 96 -96 L92 -70 Q0 -84 -92 -70Z'); flat(c, d, '#2a2433', 0.95); line(c, d, 5);
    inside(c, d, () => { const off = (t * 60) % 40; for (let x = -100 + off; x < 100; x += 40) { flat(c, R(x, -104, 18, 8, 3), '#45eaff', 0.9); flat(c, R(x + 20, -90, 14, 8, 3), '#ff4fd8', 0.9); } });
    for (const s of [-1, 1]) ink(c, E(s * 96, -84, 7), '#45eaff', 3);
  } },
  vampirzaehnchen: { name: 'Vampirzähnchen', draw(c) { for (const s of [-1, 1]) at(c, s * 12, 51, () => ink(c, P('M-4 -2 H4 L0 10Z'), '#ffffff', 2.2)); } },
  kometenwangen: { name: 'Kometenwangen', draw(c, t = 0) {
    for (const s of [-1, 1]) at(c, s * 100, 14, () => { const k = 0.8 + 0.2 * Math.sin(t * 4 + s); glow(c, 0, 0, 22, '95,240,200', 0.5 * k); c.scale(s, 1); line(c, 'M2 2 L18 -10', 4, '#c8fff0'); flat(c, starPath(9 * k, 0.45), '#fff6c0'); });
  } },
  shogunzeichen: { name: 'Mondzeichen', draw(c) {
    for (const s of [-1, 1]) at(c, s * 98, 14, () => { c.scale(s, 1); flat(c, P('M-12 -12 L14 -2 L-12 8 Z'), '#c0263a'); flat(c, P('M-10 8 L10 16 L-10 20Z'), '#c0263a', 0.8); });
    at(c, 0, -84, () => ink(c, P('M-12 4 C-8 -12 8 -12 12 4 C6 -4 -6 -4 -12 4Z'), SG, 2.5));
  } },
};

export const necks = {
  druckkragen: { name: 'Druckkragen', draw(c) {
    const d = 'M-74 -150 Q0 -92 74 -150'; line(c, d, 30); line(c, d, 22, '#c9c0e8'); line(c, d, 6, '#f4f1ff');
    for (const x of [-40, 0, 40]) ink(c, E(x, -150 + 58 * (1 - (x / 74) ** 2) * 0.98, 6), '#7fe0ff', 2.5);
  } },
  zahnkette: { name: 'Drachenzahnkette', draw(c) {
    line(c, 'M-62 -156 Q0 -92 62 -156', 6, '#7a4e2e');
    for (const x of [-44, -22, 0, 22, 44]) { const y = -156 + 64 * (1 - (x / 62) ** 2) * 0.98; at(c, x, y, () => ink(c, P('M-5 0 H5 L0 18Z'), x ? '#fff3df' : '#ff9f45', 2.5), x * -0.004); }
  } },
  kabelhoerer: { name: 'Kabelkopfhörer', draw(c) {
    line(c, 'M-80 -136 Q0 -96 80 -136', 10, '#22202e'); for (const s of [-1, 1]) at(c, s * 82, -136, () => { cel(c, E(0, 0, 18, 24), '#22202e', '#141220', -3, -3); flat(c, E(0, 0, 10, 15), s > 0 ? '#45eaff' : '#ff4fd8'); });
    line(c, 'M82 -112 C100 -60 60 -40 70 0', 3, '#ff4fd8');
  } },
  stehkragen: { name: 'Stehkragen', draw(c) {
    for (const s of [-1, 1]) { c.save(); c.scale(s, 1); cel(c, P('M8 -120 C30 -130 70 -170 104 -230 C110 -190 100 -150 76 -124 C56 -108 30 -104 8 -108Z'), '#26202e', '#141018', -3, -4); flat(c, P('M18 -116 C40 -126 70 -160 96 -206 C98 -178 88 -150 70 -130 C52 -116 34 -112 18 -112Z'), '#c0263a', 0.9); c.restore(); }
    at(c, 0, -108, () => ink(c, P('M0 -10 L8 0 L0 10 L-8 0Z'), '#c0263a', 3));
  } },
  kometenkragen: { name: 'Kometenkragen', draw(c, t = 0) {
    const d = P('M-96 -156 C-80 -112 -40 -100 0 -100 C40 -100 80 -112 96 -156 L84 -166 C60 -132 30 -124 0 -124 C-30 -124 -60 -132 -84 -166Z'); cel(c, d, KG, '#b8c3d4', -3, -5);
    inside(c, d, () => { const off = (t * 40) % 30; for (let x = -100 + off; x < 100; x += 30) flat(c, starPath(4, 0.4), KM); }); line(c, d, 5);
    at(c, 0, -104, () => { glow(c, 0, 0, 30, '95,240,200', 0.6); ink(c, starPath(13, 0.45), KM, 3.5); });
  } },
  windschal: { name: 'Windschal', draw(c, t = 0) {
    const w = Math.sin(t * 2.4) * 10, d = 'M-70 -150 Q0 -96 70 -150'; line(c, d, 30); line(c, d, 22, '#c0263a');
    for (const [k, len] of [[0, 1], [0.6, 0.8]]) { const p = P(`M50 -132 C90 ${-150 + w} 140 ${-120 - w} ${170 + w * 1.5} ${-150 + w * len} L${176 + w * 1.5} ${-128 + w * len} C140 ${-96 - w} 96 ${-122 + w} 52 -110Z`); at(c, 0, k * 24, () => cel(c, p, '#c0263a', '#8a1a2a', -3, -3)); }
  } },
};

export const bodies = {
  pilotenanzug: { name: 'Pilotenanzug', sleeve: { base: '#f4f1ff', shade: '#c9c0e8', len: 50, trim: '#b49cf0' }, cloth(c, t = 0) {
    top(c, '#f4f1ff', '#c9c0e8', LONG); line(c, 'M-150 -46 Q0 -30 150 -46', 16, '#b49cf0');
    for (const s of [-1, 1]) line(c, `M${s * 70} -164 L${s * 20} -60`, 12, '#8a7fb0');
    ink(c, R(-34, -120, 68, 44, 8), '#2a2433', 4); for (let i = 0; i < 3; i++) { const on = (i + Math.floor(t * 4)) % 3 === 0; flat(c, E(-18 + i * 18, -98, 6), on ? '#7fe0ff' : ['#ff8fd2', '#ffd23f', '#9be070'][i]); }
    patch(c, -90, -100, 34, 24, '#b49cf0'); at(c, 90, -96, () => flat(c, starPath(12, 0.45), '#b49cf0'));
  } },
  reiterleder: { name: 'Reiterleder', sleeve: { base: '#9a6a44', shade: '#7a4e2e', len: 44, trim: '#d9a43a' }, cloth(c) {
    top(c, '#c48a5a', '#a06a3c', LONG); line(c, 'M-60 -164 L60 -20', 16, '#7a4e2e'); line(c, 'M-60 -164 L60 -20', 8, '#9a6a44');
    for (let y = -140; y < 0; y += 24) for (let x = -130 + (y / 24 % 2 ? 12 : 0); x < 140; x += 26) line(c, `M${x - 10} ${y} Q${x} ${y + 12} ${x + 10} ${y}`, 2.5, '#8a5a34');
    line(c, 'M-150 -40 Q0 -24 150 -40', 14); line(c, 'M-150 -40 Q0 -24 150 -40', 8, '#5a3420'); ink(c, R(-14, -44, 28, 18, 4), '#d9a43a', 3);
  }, over(c) { for (const s of [-1, 1]) at(c, s * 100, -140, () => { c.scale(s, 1); cel(c, P('M-40 0 C-20 -24 30 -24 50 0 C40 10 -30 12 -40 0Z'), '#e0482e', '#b8321c', -3, -3); line(c, 'M-20 -6 Q0 2 20 -6', 2.5, '#8a2214'); }); } },
  schaltkreishoodie: { name: 'Schaltkreis-Hoodie', sleeve: { base: '#22202e', shade: '#141220', len: 50, stripes: '#45eaff' }, cloth(c, t = 0) {
    top(c, '#22202e', '#141220', LONG); const k = (t * 1.5) % 1;
    const d = 'M-120 -140 H-80 V-100 H-40 M120 -140 H80 V-90 H40 V-60 M-110 -60 H-60 V-30 H-10 M100 -30 H60';
    line(c, d, 4, '#45eaff'); c.save(); c.setLineDash([16, 60]); c.lineDashOffset = -k * 76; line(c, d, 6, '#ff4fd8'); c.restore();
    for (const [x, y] of [[-40, -100], [40, -60], [-10, -30], [60, -30], [-120, -140], [120, -140]]) ink(c, E(x, y, 5), '#45eaff', 2);
    ink(c, P('M-62 -64 H62 L72 -20 H-72Z'), '#2c2a3c', 4);
  } },
  nachtjacke: { name: 'Nachtjacke', sleeve: { base: '#26202e', shade: '#141018', len: 50, trim: '#c0263a' }, cloth(c) {
    top(c, '#3a2f4a', '#26202e', LONG); const j = P('M-150 -190 H-30 L-50 20 H-150Z M150 -190 H30 L50 20 H150Z'); cel(c, j, '#26202e', '#141018', -4, -4);
    line(c, 'M-30 -150 L-70 -90 L-40 -60 M30 -150 L70 -90 L40 -60', 5, '#4a3a5a'); for (const [x, y] of [[-100, -110], [-110, -60], [100, -100]]) at(c, x, y, () => flat(c, P('M0 2 C-4 -2 -8 -5 -14 -4 C-11 -1 -11 1 -12 4 C-8 3 -4 4 0 6 C4 4 8 3 12 4 C11 1 11 -1 14 -4 C8 -5 4 -2 0 2Z'), '#c0263a'), 0, 1.6);
    for (const y of [-120, -90, -60]) ink(c, E(-56, y, 3.5), '#dfe6ef', 1.5);
  } },
  kometenanzug: { name: 'Kometenanzug', sleeve: { base: KV, shade: KS, len: 50, trim: KM }, cloth(c, t = 0) {
    top(c, KV, KS, LONG); flat(c, P('M-150 -110 L0 -170 L150 -110 V-90 L0 -146 L-150 -90Z'), KM, 0.9);
    line(c, 'M-150 -40 Q0 -20 150 -40', 18, KG); line(c, 'M-150 -40 Q0 -20 150 -40', 6, KM);
    at(c, 0, -94, () => { const k = 0.8 + 0.2 * Math.sin(t * 3); glow(c, 0, 0, 70, '95,240,200', 0.45 * k); ink(c, E(0, 0, 34), KG, 4.5); ink(c, starPath(22, 0.45), '#fff6c0', 3.5); line(c, 'M-34 18 Q-50 30 -70 30 M-30 26 Q-40 40 -56 46', 4, KM); });
  } },
  shogunruestung: { name: 'Shogun-Rüstung', sleeve: { base: SN, shade: SS, len: 44, wide: true, stripes: SP }, cloth(c) {
    top(c, SN, SS, LONG);
    for (let y = -150; y < 0; y += 22) { line(c, `M-150 ${y} Q0 ${y + 10} 150 ${y}`, 3.5, SP); for (let x = -140 + (y / 22 % 2 ? 14 : 0); x < 150; x += 28) flat(c, E(x, y + 9, 2.4), SG); }
    line(c, 'M-60 -164 L0 -110 L60 -164', 12, SG); line(c, 'M-60 -164 L0 -110 L60 -164', 5, '#a8842a');
  }, over(c) { for (const s of [-1, 1]) at(c, s * 98, -150, () => { c.scale(s, 1); cel(c, P('M-44 -6 C-20 -20 30 -20 56 -6 L60 34 C30 26 -20 26 -48 34Z'), SN, SS, -3, -3); for (const y of [4, 18]) line(c, `M-46 ${y} Q6 ${y - 8} 58 ${y}`, 3, SP); line(c, 'M-44 -6 C-20 -20 30 -20 56 -6', 4, SG); }); } },
};

export const backs = {
  duesenrucksack: { name: 'Düsenrucksack', draw(c, t = 0) {
    for (const s of [-1, 1]) at(c, s * 150, -130, () => {
      cel(c, R(-30, -70, 60, 120, 26), '#f4f1ff', '#c9c0e8', -4, -4); line(c, 'M-30 -20 H30', 6, '#b49cf0'); cel(c, P('M-22 50 H22 L16 70 H-16Z'), '#8a7fb0', '#6a6090', -2, -2, 4);
      const k = 0.8 + 0.2 * Math.sin(t * 20 + s); at(c, 0, 72, () => { flat(c, P(`M-16 0 C-14 ${30 * k} 0 ${60 * k} 0 ${70 * k} C0 ${60 * k} 14 ${30 * k} 16 0Z`), '#ff8fd2', 0.85); flat(c, P(`M-8 0 C-6 ${20 * k} 0 ${40 * k} 0 ${46 * k} C0 ${40 * k} 6 ${20 * k} 8 0Z`), '#fff6c0'); });
    });
  }, straps(c) { straps(c, '#8a7fb0', 11); for (const s of [-1, 1]) line(c, `M${s * 104} -90 L${s * 124} -100`, 10, '#8a7fb0'); } },
  babydrache: { name: 'Babydrache', draw(c, t = 0) {
    at(c, 140, -230, () => { const f = Math.sin(t * 6) * 0.3;
      for (const s of [-1, 1]) at(c, s * 14, 10, () => { c.scale(s, 1); c.rotate(-0.4 - f); cel(c, P('M0 0 C20 -40 60 -50 76 -36 C66 -24 64 -10 70 4 C50 0 30 6 0 10Z'), '#5cc88a', '#3fa86c', -3, -3); });
      cel(c, E(0, 20, 30, 26), '#7ce0a6', '#5cc88a', -4, -4); flat(c, E(0, 30, 18, 14), '#fff3c0');
      cel(c, E(0, -14, 26, 22), '#7ce0a6', '#5cc88a', -3, -3); for (const s of [-1, 1]) { at(c, s * 14, -34, () => ink(c, P('M-4 4 L0 -10 L4 4Z'), '#ffd23f', 2.5)); flat(c, E(s * 10, -16, 4, 5), INK); flat(c, E(s * 10 - 1, -18, 1.5), '#fff'); }
      line(c, 'M-6 -4 Q0 0 6 -4', 2.5); flat(c, E(-18, -6, 5, 3), '#ff9ab0', 0.7); flat(c, E(18, -6, 5, 3), '#ff9ab0', 0.7);
      if (Math.sin(t * 1.3) > 0.6) at(c, 30, -6, () => { flat(c, E(10, 0, 10, 6), '#ffb35a', 0.8); flat(c, E(20, 0, 6, 4), '#ffd23f'); });
    });
  } },
  hologrammschirme: { name: 'Hologramm-Schirme', draw(c, t = 0) {
    for (const [x, y, r, col] of [[-170, -230, -0.15, '#45eaff'], [170, -250, 0.15, '#ff4fd8'], [-150, -110, -0.1, '#ff4fd8']]) at(c, x, y + Math.sin(t * 2 + x) * 6, () => {
      const d = R(-50, -34, 100, 68, 8); flat(c, d, col, 0.18); line(c, d, 3.5, col);
      const off = Math.floor(t * 6); for (let i = 0; i < 5; i++) flat(c, R(-40, -24 + i * 11, 20 + ((i * 37 + off * 13) % 60), 5, 2), col, 0.8);
    }, r);
  } },
  fledermausgitarre: { name: 'Fledermausgitarre', draw(c) {
    at(c, -120, -70, () => { c.rotate(-0.4);
      cel(c, R(-9, -250, 18, 180, 5), '#26202e', '#141018', -2, -2, 4.5); for (let i = 0; i < 7; i++) line(c, `M-7 ${-230 + i * 24} H7`, 2, '#c0263a');
      const b = P('M0 -70 C20 -90 70 -100 100 -80 C84 -60 84 -40 96 -20 C70 -24 50 -10 40 10 C30 40 10 60 0 70 C-10 60 -30 40 -40 10 C-50 -10 -70 -24 -96 -20 C-84 -40 -84 -60 -100 -80 C-70 -100 -20 -90 0 -70Z');
      cel(c, b, '#c0263a', '#8a1a2a', -6, -6); ink(c, R(-24, -10, 48, 12, 4), '#dfe6ef', 3); line(c, 'M-4 -240 V30 M4 -240 V30', 1.5, '#f4f1ff');
      at(c, 0, -262, () => ink(c, P('M-16 10 L-20 -10 L0 0 L20 -10 L16 10Z'), '#26202e', 3.5));
    });
  } },
  kometenschweif: { name: 'Kometenschweif', worn: true, draw(c, t = 0) {
    const w = Math.sin(t * 1.6) * 10;
    cape(c, t, KV, KS, 20, KM);
    for (let i = 0; i < 9; i++) { const u = ((t * 0.35 + i / 9) % 1), x = (i % 2 ? 1 : -1) * (60 + u * 130) + w * u, y = -140 + u * 180, s = 4 + (1 - u) * 9; at(c, x, y, () => { c.globalAlpha *= 1 - u * 0.8; glow(c, 0, 0, s * 3, '95,240,200', 0.4); flat(c, starPath(s, 0.42), i % 3 ? '#fff6c0' : KM); }, t * 2 + i); }
  }, straps(c) { capeStraps(c, KV, KM); } },
  lebendeschatten: { name: 'Lebende Schatten', draw(c, t = 0) {
    // Zwei Schattenwesen wachsen hinter dem Rücken hervor, wiegen sich und blinzeln.
    for (const s of [-1, 1]) at(c, s * 120, -60, () => { c.scale(s, 1); const w = Math.sin(t * 1.8 + s) * 12, h = 230 + Math.sin(t * 1.2 + s) * 14;
      const d = P(`M-40 40 C-60 -40 ${-20 + w} ${-h + 40} ${30 + w} ${-h} C${60 + w} ${-h + 30} ${56 + w * 0.5} ${-h + 90} 40 -60 C46 -20 50 10 40 40Z`);
      glow(c, 10 + w, -h / 2, 120, '106,58,122', 0.35); flat(c, d, '#141226', 0.92); line(c, d, 4, SP);
      const blink = Math.sin(t * 0.9 + s * 2) > 0.95 ? 0.2 : 1; for (const k of [-1, 1]) flat(c, E(30 + w + k * 10, -h + 34, 5, 7 * blink), SG);
      for (let i = 0; i < 3; i++) { const u = (t * 0.5 + i / 3 + (s > 0 ? 0.5 : 0)) % 1; flat(c, E(10 + w * u + Math.sin(u * 9) * 14, -h * u, 8 * (1 - u) + 2), '#2a2244', 0.8 * (1 - u)); }
    });
  } },
};

for (const f of Object.values(faces)) f.icon = faceIcon(c => f.draw(c, 0.6));
