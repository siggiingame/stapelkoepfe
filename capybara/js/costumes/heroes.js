// Kostüme, Gruppe A: eigene Heldinnen und Helden der Capybande.

import { INK, P, E, R, ink, line, flat, inside, at, cel, starPath, HEART, top, hemLine, shine, dots, DOME, COLLAR, cape, capeStraps, wings, glyph, sequins, LONG, leaf } from './kit.js';

export const SETS = {
  megamampf: { name: 'Mega-Mampf', tier: 'selten', parts: ['melonenhelm', 'melonenanzug', 'melonencape'], fx: 'star', pose: 'heroic' },
  mooshexe: { name: 'Mooshexe', tier: 'selten', parts: ['mooshut', 'moosmantel', 'pilzkette'], fx: 'leaf', pose: 'spell' },
  yuzustern: { name: 'Yuzu-Stern', tier: 'episch', parts: ['sternreif', 'sternkleid', 'sternfluegel'], fx: 'spark', pose: 'twirl', transform: true },
  ninja: { name: 'Bürsten-Ninja', tier: 'selten', parts: ['ninjaband', 'ninjaanzug', 'buersten'], fx: 'bubble', pose: 'peek' },
  mecha: { name: 'Mecha-Wanne', tier: 'episch', parts: ['wannenhelm', 'wannenpanzer', 'duesen'], fx: 'bubble', pose: 'flex' },
  popstar: { name: 'Glitzer-Star', tier: 'selten', parts: ['headset', 'glitzerjacke', 'glitzerbrille'], fx: 'note', pose: 'cheer' },
};

const seeds = (c, list) => { for (const [x, y, r = 0] of list) at(c, x, y, () => flat(c, E(0, 0, 3.4, 5.6), '#3b1d22'), r); };

export const hats = {
  melonenhelm: { name: 'Melonenhelm', draw(c) {
    const d = P('M-70 12 C-74 -58 -38 -80 0 -80 C38 -80 74 -58 70 12 Q0 -4 -70 12Z'); cel(c, d, '#5fbf5c', '#3f9a48', -8, -5);
    inside(c, d, () => line(c, 'M-40 -84 Q-54 -40 -46 14 M-12 -86 Q-18 -40 -14 10 M18 -86 Q22 -40 16 10 M46 -84 Q58 -40 48 14', 9, '#3f9a48')); line(c, d, 5);
    cel(c, P('M-76 16 Q0 -8 76 16 L72 30 Q0 8 -72 30Z'), '#ff6f7f', '#e0485c', -3, -3); line(c, 'M-74 22 Q0 0 74 22', 3, '#fff1e6');
    seeds(c, [[-40, 18, 0.2], [-12, 13], [16, 13], [44, 18, -0.2]]); shine(c, -28, -56, 12, 6);
  } },
  mooshut: { name: 'Mooshut', draw(c) {
    cel(c, E(0, 6, 108, 22), '#4f7d3a', '#3a612a', -3, -6);
    const k = P('M-54 6 C-40 -30 -30 -70 -6 -106 C6 -122 30 -126 44 -118 C30 -116 24 -108 24 -94 C30 -60 42 -28 54 6 C30 16 -30 16 -54 6Z'); cel(c, k, '#5d8f43', '#3f6a2c', -8, -3);
    inside(c, k, () => { for (const [x, y] of [[-24, -30], [10, -58], [24, -20], [-6, -80]]) flat(c, E(x, y, 10, 6), '#7fb35a'); }); line(c, k, 5);
    for (const [x, y, s] of [[-62, 0, 1], [70, 2, 0.8]]) at(c, x, y, () => { cel(c, P('M-14 0 C-14 -14 14 -14 14 0Z'), '#e84b4b', '#c23535', -2, -2, 4); dots(c, [[-5, -6], [5, -5]], 2.4, '#fff'); ink(c, R(-4, 0, 8, 10, 3), '#fff4e2', 3.5); }, 0, s);
    leaf(c, 30, -112, 0.8, -0.4, '#8fd16a');
  } },
  sternreif: { name: 'Sternreif', draw(c) {
    line(c, 'M-70 8 C-60 -30 60 -30 70 8', 13); line(c, 'M-70 8 C-60 -30 60 -30 70 8', 6, '#ffb3d1');
    at(c, 0, -34, () => { ink(c, starPath(34, 0.5), '#ffb02e', 5.5); flat(c, starPath(20, 0.5), '#ffe066'); shine(c, -8, -10, 5, 3); }, -0.1);
    for (const s of [-1, 1]) at(c, s * 58, -14, () => { c.scale(s, 1); ink(c, P('M0 0 C12 -18 30 -16 30 -4 C30 8 14 10 0 0 C14 -6 22 8 18 16 C10 24 -2 14 0 0Z'), '#ff8fc0', 4); });
  } },
  ninjaband: { name: 'Ninja-Stirnband', draw(c) {
    const b = P('M-72 4 C-40 -18 40 -18 72 4 L70 26 C40 6 -40 6 -70 26Z'); cel(c, b, '#33457a', '#232f57', -3, -3); ink(c, R(-16, -10, 32, 22, 4), '#cfd8e6', 4); line(c, 'M-8 0 H8 M0 -6 V6', 3, '#33457a');
    at(c, 66, 14, () => { line(c, 'M0 0 C20 6 34 24 44 46 M0 0 C22 -2 42 8 56 26', 15); line(c, 'M0 0 C20 6 34 24 44 46 M0 0 C22 -2 42 8 56 26', 8, '#33457a'); });
    // Bürstenzopf aus Borsten
    at(c, 0, -20, () => { cel(c, R(-14, -14, 28, 18, 6), '#c98a4a', '#a86a32', -2, -2, 4); for (let i = -3; i <= 3; i++) line(c, `M${i * 4} -14 Q${i * 6} -34 ${i * 9} -46`, 4, '#f4d58a'); line(c, 'M-12 -14 Q0 -60 12 -14', 0, '#000'); });
  } },
  wannenhelm: { name: 'Wannenhelm', noEars: true, draw(c) {
    const d = P('M-86 40 C-92 -40 -52 -80 0 -80 C52 -80 92 -40 86 40 Z'); cel(c, d, '#e9eef6', '#bcc8da', -8, -6);
    inside(c, d, () => { flat(c, P('M-70 -6 Q0 -24 70 -6 V22 Q0 6 -70 22Z'), '#7fdce6', 0.85); line(c, 'M-60 -2 L-40 16 M-30 -10 L-8 12', 5, '#fff'); }); line(c, d, 5);
    line(c, 'M-70 -6 Q0 -24 70 -6 M-70 22 Q0 6 70 22', 5);
    for (const x of [-74, 74]) ink(c, E(x, 30, 14, 18), '#ffd23f', 4.5);
    line(c, 'M0 -80 V-110', 5); ink(c, E(0, -116, 9), '#ff5d5d', 4); shine(c, -40, -54, 12, 6);
    for (const [x, y] of [[-50, -50], [50, -50], [-80, 10], [80, 10]]) ink(c, E(x, y, 4), '#cfd8e6', 2.5);
  } },
  headset: { name: 'Glitzer-Headset', draw(c) {
    line(c, 'M-80 40 C-90 -50 90 -50 80 40', 14); line(c, 'M-80 40 C-90 -50 90 -50 80 40', 7, '#c79bff');
    for (const s of [-1, 1]) cel(c, R(s * 84 - 15, 22, 30, 42, 12), '#ff6fb5', '#d94b92', -3, -3, 5);
    line(c, 'M-86 60 C-100 110 -80 150 -40 158', 6); ink(c, E(-34, 160, 12, 9), '#3b2f46', 4); flat(c, E(-36, 157, 4, 3), '#fff', 0.6);
    for (const [x, y] of [[-40, -22], [0, -32], [40, -22]]) at(c, x, y, () => flat(c, starPath(7, 0.4), '#fff4a8'));
  } },
};

export const faces = {
  glitzerbrille: { name: 'Glitzerbrille', draw(c) {
    line(c, 'M-104 -34 L-122 -38 M104 -34 L122 -38 M-42 -32 Q0 -46 42 -32', 7);
    for (const s of [-1, 1]) at(c, s * 71, -26, () => { const p = starPath(40, 0.62, 5, -Math.PI / 2 + s * 0.15); flat(c, p, '#ff6fb5', 0.6); line(c, p, 7); line(c, p, 3.5, '#ffd6ec'); sequins(c, [[-18, -18], [20, -14], [0, 24]], ['#fff6a8', '#bff0ff']); });
  } },
};

export const necks = {
  pilzkette: { name: 'Pilzkette', draw(c) {
    line(c, 'M-80 -150 C-60 -100 60 -100 80 -150', 5, '#7a5a3a');
    at(c, 0, -86, () => { cel(c, P('M-22 0 C-22 -24 22 -24 22 0Z'), '#e84b4b', '#c23535', -3, -3, 4.5); dots(c, [[-9, -10], [8, -12], [0, -4]], 3, '#fff'); ink(c, R(-7, 0, 14, 16, 5), '#fff4e2', 4); });
    for (const x of [-50, 50]) at(c, x, -118, () => leaf(c, 0, 0, 0.6, x < 0 ? 0.6 : 2.5, '#7fb35a'));
  } },
};

export const bodies = {
  melonenanzug: { name: 'Melonenanzug', sleeve: { base: '#5fbf5c', shade: '#3f9a48', len: 44, trim: '#ff6f7f' }, cloth(c) {
    top(c, '#5fbf5c', '#3f9a48', LONG); inside(c, P(LONG), () => line(c, 'M-120 -150 Q-110 -80 -124 0 M120 -150 Q110 -80 124 0', 12, '#3f9a48'));
    at(c, 0, -80, () => { cel(c, P('M-38 -14 Q0 50 38 -14Z'), '#ff6f7f', '#e0485c', -3, -3); line(c, 'M-38 -14 H38', 8, '#8fd16a'); line(c, 'M-38 -14 H38', 4); seeds(c, [[-14, 2], [0, 12], [14, 2]]); });
    line(c, 'M-150 -44 Q0 -22 150 -44', 17); line(c, 'M-150 -44 Q0 -22 150 -44', 8, '#ffd23f');
  } },
  moosmantel: { name: 'Moosmantel', sleeve: { base: '#4f7d3a', shade: '#3a612a', len: 40, wide: true }, cloth(c) {
    top(c, '#4f7d3a', '#3a612a', 'M-150 -190 H150 V-4 Q0 10 -150 -4Z'); hemLine(c, -4);
    for (const [x, y, r] of [[-90, -100, 0.4], [80, -60, 2.6], [-60, -40, 1.2], [96, -120, 2.1], [10, -30, 0.2]]) leaf(c, x, y, 0.9, r, '#7fb35a');
    line(c, 'M0 -150 V-6', 5); for (const y of [-110, -80, -50]) ink(c, E(0, y, 7), '#c98a4a', 3.5);
  }, over(c) { cel(c, COLLAR, '#6a9e4c', '#4f7d3a', -4, -5); } },
  sternkleid: { name: 'Sternenkleid', sleeve: { base: '#fff3e0', shade: '#ead6b8', len: 16, puff: true }, cloth(c) { flat(c, P(LONG), '#ffb02e'); },
  over(c) {
    const p = P('M-60 -150 C-70 -120 -92 -96 -122 -72 C-144 -52 -154 -30 -154 -12 Q-128 0 -102 -10 Q-76 2 -50 -8 Q-25 2 0 -8 Q25 2 50 -8 Q76 2 102 -10 Q128 0 154 -12 C154 -30 144 -52 122 -72 C92 -96 70 -120 60 -150Z');
    cel(c, p, '#ffb02e', '#ec8f13', -10, -5, 0);
    inside(c, p, () => { line(c, 'M-160 -24 Q0 0 160 -24', 18, '#fff3e0'); for (const [x, y] of [[-70, -58], [60, -64], [-110, -36], [104, -34]]) at(c, x, y, () => flat(c, starPath(9, 0.45), '#fff6c0')); }); line(c, p, 5);
    at(c, 0, -104, () => { for (const s of [-1, 1]) { c.save(); c.scale(s, 1); cel(c, P('M6 0 C24 -30 58 -30 60 -6 C62 18 26 22 6 0Z'), '#ff6fb5', '#d94b92', -4, -4); c.restore(); } ink(c, starPath(17, 0.5), '#ffe066', 4.5); });
  } },
  ninjaanzug: { name: 'Ninja-Anzug', sleeve: { base: '#33457a', shade: '#232f57', len: 44, trim: '#232f57' }, cloth(c) {
    top(c, '#33457a', '#232f57', LONG); line(c, 'M-60 -156 L30 -50 M60 -156 L-30 -50', 12, '#232f57');
    line(c, 'M-150 -60 Q0 -40 150 -60', 22); line(c, 'M-150 -60 Q0 -40 150 -60', 13, '#7fdce6'); ink(c, R(-16, -66, 32, 22, 6), '#7fdce6', 4.5);
    for (const [x, y] of [[-80, -110], [72, -120], [-40, -24], [90, -26]]) { ink(c, E(x, y, 7), '#e8f8ff', 2.5); flat(c, E(x - 2, y - 2, 2), '#fff'); }
  } },
  wannenpanzer: { name: 'Wannenpanzer', front(c) {
    const p = P('M-150 -100 Q0 -120 150 -100 L140 -30 Q120 0 0 0 Q-120 0 -140 -30Z'); cel(c, p, '#f4f7fb', '#c6d0de', -6, -8);
    inside(c, p, () => { flat(c, P('M-150 -100 Q0 -120 150 -100 V-86 Q0 -104 -150 -86Z'), '#7fdce6'); for (const [x, y] of [[-60, -96], [10, -100], [70, -94]]) ink(c, E(x, y, 9, 5), '#fff', 2); }); line(c, p, 5);
    for (const [x, y] of [[-112, -60], [-56, -46], [56, -46], [112, -60]]) ink(c, E(x, y, 5), '#cfd8e6', 2.5);
    at(c, 0, -60, () => { cel(c, R(-24, -18, 48, 30, 8), '#ffd23f', '#e8a317', -3, -3); ink(c, E(0, -2, 8), '#ff5d5d', 3.5); });
    for (const s of [-1, 1]) cel(c, R(s * 120 - 14, -18, 28, 24, 8), '#cfd8e6', '#9aa8bd', -2, -3);
  } },
  glitzerjacke: { name: 'Glitzerjacke', sleeve: { base: '#b67cff', shade: '#8e55d9', len: 40, trim: '#ff6fb5' }, cloth(c) {
    top(c, '#b67cff', '#8e55d9', 'M-150 -190 H150 V-24 Q0 -4 -150 -24Z'); hemLine(c, -24);
    sequins(c, [[-110, -110], [-90, -70], [-120, -40], [-70, -120], [100, -110], [86, -70], [116, -44], [66, -124], [-80, -36], [80, -32]], ['#fff4a8', '#ffd6ec', '#bff0ff']);
    ink(c, P('M-44 -160 L0 -40 L44 -160Z'), '#2f2440', 4.5); at(c, 0, -96, () => { ink(c, starPath(20, 0.45), '#ffe066', 4.5); });
  }, over(c) { for (const s of [-1, 1]) { c.save(); c.scale(s, 1); ink(c, P('M44 -164 L66 -112 L46 -102 L0 -38 L28 -130Z'), '#ff6fb5', 4.5); c.restore(); } } },
};

export const backs = {
  melonencape: { name: 'Melonencape', draw(c, t = 0) { cape(c, t, '#ff6f7f', '#e0485c', 0, '#5fbf5c'); }, straps(c) { capeStraps(c, '#ff6f7f', '#8fd16a'); } },
  sternfluegel: { name: 'Sternflügel', draw(c, t = 0) {
    const k = 0.08 * Math.sin(t * 3);
    wings(c, 'M50 -120 C80 -190 150 -210 170 -170 C186 -136 150 -110 120 -104 C150 -96 160 -66 138 -54 C110 -40 70 -64 50 -96Z', '#fff3fb', '#ffc6e6', k2 => { at(k2, 128, -150, () => flat(k2, starPath(14, 0.45), '#ffe066')); at(k2, 110, -76, () => flat(k2, starPath(9, 0.45), '#ffb02e')); }, k);
  } },
  buersten: { name: 'Bürstenpaar', draw(c) {
    for (const s of [-1, 1]) at(c, 0, -110, () => { c.rotate(s * 0.7); cel(c, R(-9, -150, 18, 140, 8), '#c98a4a', '#a86a32', -3, -3); cel(c, R(-26, -196, 52, 58, 16), '#ffb3c6', '#ee8aa5', -3, -4); for (let i = -2; i <= 2; i++) line(c, `M${i * 9} -196 V-212`, 4, '#f4d58a'); });
  } },
  duesen: { name: 'Düsen', draw(c, t = 0) {
    for (const s of [-1, 1]) at(c, s * 108, -120, () => { cel(c, R(-24, -40, 48, 90, 18), '#cfd8e6', '#9aa8bd', -4, -4); ink(c, R(-18, 44, 36, 18, 6), '#7f8ba0', 4.5); ink(c, E(0, -10, 10), '#7fdce6', 3.5);
      const k = 0.7 + 0.3 * Math.sin(t * 20 + s); at(c, 0, 66, () => { flat(c, E(0, 14 * k, 14, 22 * k), '#bff0ff', 0.9); flat(c, E(0, 10 * k, 8, 12 * k), '#fff'); }); });
  } },
};
