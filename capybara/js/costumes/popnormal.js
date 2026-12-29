// Popkultur-Kostüme, normale Stufe: Skater, Streamer, 80er-Aerobic, Festival-Camper, Barista, Fußballstar, Garagenband.
// Jedes Thema ist ein Set aus Kopf, Gesicht, Hals, Körper und Rücken. Alles eigene Entwürfe ohne Marken oder bekannte Figuren.

import { INK, TAU, P, E, R, ink, line, flat, inside, at, cel, starPath, HEART, top, hemLine, shine, dots, flower, leaf, LONG, COLLAR, glyph } from './kit.js';
import { faceIcon, beanie, cap, jacket, chain, kerchief, straps, patch, badge } from './popkit.js';

export const SETS = {
  skater: { name: 'Skater', tier: 'normal', parts: ['skatemuetze', 'skatepflaster', 'skatekette', 'skatehoodie', 'skateboard'], fx: 'wheel', pose: 'dance' },
  streamer: { name: 'Streamer', tier: 'normal', parts: ['streamhoerer', 'streammikro', 'streamband', 'streampulli', 'streamlicht'], fx: 'chat', pose: 'cheer' },
  aerobic: { name: '80er-Aerobic', tier: 'normal', parts: ['schweissband', 'neonwangen', 'trillerpfeife', 'aerobicbody', 'turnmatte'], fx: 'zigzag', pose: 'flex' },
  camper: { name: 'Festival-Camper', tier: 'normal', parts: ['fischerhut', 'festivalglitzer', 'festivaltuch', 'fransenweste', 'schlafsack'], fx: 'firefly', pose: 'twirl' },
  barista: { name: 'Barista', tier: 'normal', parts: ['baristakappe', 'schaumklecks', 'baristatuch', 'baristaschuerze', 'kaffeemuehle'], fx: 'bean', pose: 'bow' },
  fussball: { name: 'Fußballstar', tier: 'normal', parts: ['kapitaensband', 'fanfarbe', 'fanschal', 'startrikot', 'ballnetz'], fx: 'ball', pose: 'cheer' },
  garage: { name: 'Garagenband', tier: 'normal', parts: ['rockfrisur', 'blitzwange', 'nietenkragen', 'bandshirt', 'garagengitarre'], fx: 'note', pose: 'dance' },
};

export const hats = {
  skatemuetze: { name: 'Skatermütze', draw(c) { beanie(c, '#f2b43a', '#cf8e1c', '#f7c95a', '#2fb5a6'); at(c, 46, -24, () => ink(c, R(-12, -9, 24, 18, 4), '#2fb5a6', 3)); } },
  streamhoerer: { name: 'Streamer-Kopfhörer', draw(c, t = 0) {
    line(c, 'M-96 40 C-100 -70 100 -70 96 40', 16); line(c, 'M-96 40 C-100 -70 100 -70 96 40', 8, '#2c3e50');
    for (const s of [-1, 1]) at(c, s * 100, 52, () => { cel(c, E(0, 0, 26, 34), '#2c3e50', '#1d2a36', -4, -4); flat(c, E(0, 0, 16, 24), (Math.floor(t * 3) + (s > 0 ? 1 : 0)) % 2 ? '#3fe0c5' : '#ff8a3d'); });
  } },
  schweissband: { name: 'Schweißband', draw(c) {
    const d = P('M-104 22 Q0 -6 104 22 L104 46 Q0 18 -104 46Z'); cel(c, d, '#ff4fa3', '#d92f84', -3, -4);
    inside(c, d, () => { for (let x = -100; x < 104; x += 12) line(c, `M${x} 0 L${x} 60`, 2, '#ff86c0'); line(c, 'M-110 34 Q0 6 110 34', 6, '#3ff2ff'); }); line(c, d, 5);
  } },
  fischerhut: { name: 'Fischerhut', draw(c) {
    const crown = P('M-58 10 C-62 -46 -34 -62 0 -62 C34 -62 62 -46 58 10Z'), brim = P('M-104 26 C-80 -2 80 -2 104 26 C90 40 -90 40 -104 26Z');
    cel(c, brim, '#ffe7a3', '#e9c56a', -3, -5); cel(c, crown, '#ffe7a3', '#e9c56a', -6, -4);
    inside(c, crown, () => { for (const [x, y, col] of [[-34, -30, '#ff7aa8'], [0, -46, '#7ad0ff'], [32, -22, '#9be070'], [-10, -8, '#c39bff']]) flower(c, x, y, 9, col, '#ffd23f', 2); }); line(c, crown, 5);
    inside(c, brim, () => { for (const [x, col] of [[-70, '#ff7aa8'], [-30, '#7ad0ff'], [30, '#9be070'], [72, '#c39bff']]) flower(c, x, 24, 7, col, '#ffd23f', 2); }); line(c, brim, 5);
  } },
  baristakappe: { name: 'Barista-Kappe', draw(c) {
    const d = P('M-74 16 C-84 -34 -40 -60 6 -60 C56 -60 86 -36 78 6 Q0 -4 -74 16Z'); cel(c, d, '#8a5a3c', '#6b4229', -8, -4);
    inside(c, d, () => line(c, 'M-60 -30 Q0 -60 70 -26 M-70 -6 Q0 -36 76 -8', 2.5, '#a8774f')); line(c, d, 5);
    cel(c, P('M-70 12 Q0 0 76 6 C78 20 40 28 0 28 C-40 28 -68 24 -70 12Z'), '#6b4229', '#4f2f1c', -3, -4); ink(c, E(4, -58, 8, 5), '#6b4229', 3);
  } },
  kapitaensband: { name: 'Sternen-Haarband', draw(c) {
    const d = P('M-104 22 Q0 -4 104 22 L104 40 Q0 14 -104 40Z'); cel(c, d, '#f4f1ff', '#cfc6ef', -3, -4); line(c, d, 5);
    for (const x of [-60, -20, 20, 60]) at(c, x, 22 - (1 - (x / 104) ** 2) * 13, () => flat(c, starPath(8, 0.45), '#8b6cf0'));
  } },
  rockfrisur: { name: 'Rockfrisur', draw(c) {
    const d = P('M-70 20 C-90 0 -96 -30 -84 -44 C-74 -30 -64 -30 -60 -40 C-62 -66 -40 -86 -24 -96 C-24 -76 -14 -68 -6 -72 C-8 -98 10 -112 30 -118 C24 -94 30 -80 40 -76 C50 -92 70 -98 86 -96 C76 -80 74 -64 80 -52 C92 -56 100 -50 102 -40 C88 -30 90 -6 72 18 Q0 4 -70 20Z');
    cel(c, d, '#3a2f4a', '#221a2e', -6, -4); inside(c, d, () => line(c, 'M-40 -60 Q-30 -30 -40 0 M10 -90 Q16 -50 6 0 M56 -70 Q60 -40 50 0', 6, '#6a3fd0')); line(c, d, 5);
  } },
};

export const faces = {
  skatepflaster: { name: 'Skater-Pflaster', draw(c) {
    at(c, 96, 6, () => { ink(c, R(-20, -9, 40, 18, 7), '#ffd8b0', 3.5); flat(c, R(-7, -6, 14, 12, 3), '#f4b98a'); dots(c, [[-14, -3], [-14, 3], [14, -3], [14, 3]], 1.4, '#e0a070'); }, 0.5);
    line(c, 'M-104 14 l12 -4 M-100 22 l10 -3', 3, '#e46a6a');
  } },
  streammikro: { name: 'Headset-Mikro', draw(c) {
    line(c, 'M112 -6 C116 40 96 64 62 66', 7); line(c, 'M112 -6 C116 40 96 64 62 66', 3, '#5a6b7c');
    cel(c, E(56, 66, 12, 9), '#2c3e50', '#1d2a36', -2, -2, 4); flat(c, E(54, 64, 4, 3), '#3fe0c5');
  } },
  neonwangen: { name: 'Neon-Wangen', draw(c) {
    for (const s of [-1, 1]) at(c, s * 96, 18, () => { c.scale(s, 1); ink(c, P('M-14 -10 L16 -2 L-10 14Z'), '#3ff2ff', 2.5); ink(c, P('M2 -20 L18 -14 L6 -6Z'), '#ff4fa3', 2.5); });
  } },
  festivalglitzer: { name: 'Festival-Glitzer', draw(c) {
    for (const s of [-1, 1]) for (const [x, y, r, col] of [[100, -4, 6, '#ffd23f'], [108, 14, 4, '#ff8fd2'], [92, 22, 3.5, '#7ad0ff'], [104, 34, 3, '#ffffff'], [86, -14, 3, '#c39bff']]) at(c, s * x, y, () => flat(c, starPath(r * 1.4, 0.42), col), x);
    for (const s of [-1, 1]) at(c, s * 40, -78, () => flat(c, starPath(7, 0.42), '#ffd23f'));
  } },
  schaumklecks: { name: 'Milchschaum-Klecks', draw(c) {
    at(c, 98, 22, () => { ink(c, P('M-16 4 C-20 -10 -8 -16 0 -12 C6 -20 18 -14 16 -4 C24 0 20 14 10 12 C4 18 -10 18 -12 10 C-20 12 -22 6 -16 4Z'), '#fff6e8', 3); ink(c, P(HEART), '#c98a5a', 1.5); }, 0.2, 0.9);
  } },
  fanfarbe: { name: 'Fan-Farbe', draw(c) {
    for (const s of [-1, 1]) at(c, s * 98, 18, () => { c.rotate(s * -0.3); flat(c, R(-18, -12, 36, 8, 3), '#8b6cf0'); flat(c, R(-18, -2, 36, 8, 3), '#ffffff'); flat(c, R(-18, 8, 36, 8, 3), '#8b6cf0'); });
  } },
  blitzwange: { name: 'Blitz-Sticker', draw(c) {
    at(c, -100, 18, () => ink(c, P('M4 -22 L-10 2 L0 2 L-6 22 L12 -4 L2 -4 L8 -22Z'), '#ffd23f', 3), -0.2);
  } },
};

export const necks = {
  skatekette: { name: 'Rollenkette', draw(c) { chain(c, '#cfd8e6', k => { ink(k, E(0, 6, 12), '#2fb5a6', 3.5); flat(k, E(0, 6, 4), '#e9eef6'); }); } },
  streamband: { name: 'Live-Band', draw(c) {
    line(c, 'M-60 -156 Q-20 -90 -8 -84 M60 -156 Q20 -90 8 -84', 8, '#ff8a3d');
    at(c, 0, -66, () => { ink(c, R(-30, -18, 60, 34, 6), '#ffffff', 3.5); flat(c, E(-16, -1, 5), '#ff3d5a'); c.font = '400 14px "Lilita One", sans-serif'; c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('LIVE', 8, 0); });
  } },
  trillerpfeife: { name: 'Trillerpfeife', draw(c) {
    line(c, 'M-62 -156 Q0 -70 62 -156', 6, '#3ff2ff'); at(c, 0, -88, () => { cel(c, P('M-16 -8 H14 C24 -8 26 10 14 10 H-16 C-24 10 -24 -8 -16 -8Z'), '#ff4fa3', '#d92f84', -2, -3, 4); flat(c, E(4, 1, 4), '#2a1a22'); });
  } },
  festivaltuch: { name: 'Festival-Halstuch', draw(c) { kerchief(c, '#ff9b54', '#e07434', () => inside(c, P('M-84 -150 C-60 -126 -30 -118 0 -118 C30 -118 60 -126 84 -150 L60 -112 C40 -96 20 -84 0 -70 C-20 -84 -40 -96 -60 -112Z'), () => { for (const [x, y] of [[-40, -118], [0, -100], [40, -118], [-20, -128], [20, -128], [0, -82]]) flower(c, x, y, 6, '#fff3df', '#ff4fa3', 1.6); })); } },
  baristatuch: { name: 'Barista-Halstuch', draw(c) { kerchief(c, '#d9784a', '#b55a30', () => line(c, 'M-60 -132 Q0 -104 60 -132 M-40 -112 Q0 -92 40 -112', 3, '#f2c9a8')); } },
  fanschal: { name: 'Fanschal', draw(c) {
    const d = COLLAR; cel(c, d, '#8b6cf0', '#6a4cd0', -4, -7, 0); inside(c, d, () => { for (let x = -90; x < 90; x += 30) flat(c, R(x, -170, 15, 90, 0), '#ffffff'); }); line(c, d, 5);
    at(c, 52, -112, () => { cel(c, R(-14, 0, 28, 70, 4), '#8b6cf0', '#6a4cd0', -2, -2, 4.5); flat(c, R(-14, 20, 28, 14, 0), '#fff'); line(c, 'M-12 70 V82 M-4 70 V84 M4 70 V84 M12 70 V82', 3); }, -0.15);
  } },
  nietenkragen: { name: 'Nietenkragen', draw(c) {
    const d = 'M-70 -152 Q0 -92 70 -152'; line(c, d, 22); line(c, d, 14, '#3a2f4a');
    for (let i = -4; i <= 4; i++) { const x = i * 15, y = -152 + 60 * (1 - (x / 70) ** 2) * 0.98; at(c, x, y, () => ink(c, P('M0 -7 L6 4 H-6Z'), '#dfe6ef', 2.2)); }
  } },
};

export const bodies = {
  skatehoodie: { name: 'Skater-Hoodie', sleeve: { base: '#ff7a6b', shade: '#e0584a', len: 50, wide: true, trim: '#ffb3a8' }, cloth(c) {
    jacket(c, '#ff7a6b', '#e0584a', { long: true, trim: '#ffb3a8' });
    ink(c, P('M-62 -64 H62 L72 -20 H-72Z'), '#ff8f81', 4); line(c, 'M-24 -150 V-96 M24 -150 V-96', 4, '#fff6ec'); dots(c, [[-24, -94], [24, -94]], 5, '#fff6ec');
    at(c, 0, -120, () => { ink(c, P('M-22 -4 Q0 -20 22 -4 Q0 12 -22 -4Z'), '#2fb5a6', 3); flat(c, E(-12, 8, 5), INK); flat(c, E(12, 8, 5), INK); });
  } },
  streampulli: { name: 'Streamer-Pulli', sleeve: { base: '#2fb5a6', shade: '#1f8f83', len: 50, stripes: '#ff8a3d' }, cloth(c) {
    jacket(c, '#2fb5a6', '#1f8f83', { long: true, trim: '#ff8a3d' });
    const px = [[0, 1, 1, 0, 1, 1, 0], [1, 1, 1, 1, 1, 1, 1], [1, 1, 1, 1, 1, 1, 1], [0, 1, 1, 1, 1, 1, 0], [0, 0, 1, 1, 1, 0, 0], [0, 0, 0, 1, 0, 0, 0]];
    px.forEach((r, j) => r.forEach((v, i) => { if (v) { c.fillStyle = j < 2 && i > 3 ? '#ffd0b0' : '#ff8a3d'; c.fillRect(-42 + i * 12, -118 + j * 12, 12, 12); } }));
  } },
  aerobicbody: { name: 'Aerobic-Body', sleeve: { base: '#3ff2ff', shade: '#14c9d8', len: 18, puff: true }, cloth(c) {
    top(c, '#3ff2ff', '#14c9d8', LONG); line(c, 'M-150 -110 L-100 -90 L-60 -120 L-20 -90 L20 -120 L60 -90 L100 -120 L150 -100', 12, '#ff4fa3'); line(c, 'M-150 -80 L-100 -60 L-60 -90 L-20 -60 L20 -90 L60 -60 L100 -90 L150 -70', 6, '#ffe14f');
    line(c, 'M-150 -30 Q0 -12 150 -30', 16); line(c, 'M-150 -30 Q0 -12 150 -30', 9, '#ff4fa3');
  }, front(c) { for (const s of [-1, 1]) at(c, s * 78, -6, () => { cel(c, R(-38, -26, 76, 26, 10), '#ff4fa3', '#d92f84', -3, -3); for (let i = -2; i <= 2; i++) line(c, `M${i * 14} -24 V-2`, 2.5, '#ff86c0'); }); } },
  fransenweste: { name: 'Fransenweste', sleeve: { base: '#fff3df', shade: '#ead7b8', len: 30 }, cloth(c) {
    top(c, '#fff3df', '#ead7b8'); hemLine(c);
    for (const s of [-1, 1]) { c.save(); c.scale(s, 1); cel(c, P('M24 -164 L134 -124 L140 -46 L30 -40Z'), '#c98a5a', '#a86c40', -4, -4); for (let y = -120; y < -40; y += 16) line(c, `M36 ${y} l-8 4`, 3, '#8a5530'); c.restore(); }
  }, over(c) { for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = s * (34 + i * 12); line(c, `M${x} -42 L${x + s * 2} -10`, 4, '#a86c40'); } } },
  baristaschuerze: { name: 'Barista-Schürze', sleeve: { base: '#fff6ec', shade: '#e8d8c4', len: 30 }, cloth(c) {
    top(c, '#fff6ec', '#e8d8c4'); hemLine(c); line(c, 'M-60 -160 L-40 -110 M60 -160 L40 -110', 6, '#b55a30');
  }, over(c) {
    const a = P('M-62 -112 H62 L72 -6 Q0 8 -72 -6Z'); cel(c, a, '#b55a30', '#8f4220', -4, -4); line(c, 'M-62 -112 L-96 -150 M62 -112 L96 -150', 7, '#b55a30');
    ink(c, R(-30, -80, 60, 32, 6), '#c96a3c', 3.5); at(c, 0, -64, () => { ink(c, E(0, 0, 9, 12, 0.5), '#5a3420', 2.5); line(c, 'M-3 -9 Q4 0 -2 9', 2, '#a8774f'); });
  } },
  startrikot: { name: 'Startrikot', sleeve: { base: '#f4f1ff', shade: '#cfc6ef', len: 36, trim: '#8b6cf0' }, cloth(c) {
    top(c, '#f4f1ff', '#cfc6ef', LONG); for (const x of [-100, -40, 20, 80]) flat(c, R(x, -190, 26, 220, 0), '#8b6cf0', 0.9);
    line(c, 'M-36 -160 L0 -134 L36 -160', 8, '#8b6cf0'); badge(c, '10', 0, -82, 64, '#ffffff', '#4a2fa0');
  } },
  bandshirt: { name: 'Bandshirt', sleeve: { base: '#2c2438', shade: '#1a1424', len: 32 }, cloth(c) {
    top(c, '#2c2438', '#1a1424'); hemLine(c, -34, 5, '#5a4a6a');
    at(c, 0, -92, () => { for (const k of [-1, 1]) ink(c, E(k * 26, -36, 9, 10), '#f4f1ff', 3); ink(c, P('M-34 4 C-40 -30 -16 -40 0 -40 C16 -40 40 -30 34 4 C30 22 -30 22 -34 4Z'), '#f4f1ff', 3); flat(c, E(-14, -10, 5, 6), '#2c2438'); flat(c, E(14, -10, 5, 6), '#2c2438'); flat(c, E(0, 8, 12, 7), '#c9b8e8'); flat(c, E(0, 5, 6, 3), '#2c2438'); for (const k of [-1, 1]) flat(c, E(k * 24, 2, 5, 3), '#ff9ab8');
      for (const s of [-1, 1]) at(c, s * 48, -10, () => flat(c, starPath(10, 0.42), '#ffd23f')); });
    line(c, 'M-110 -50 l18 8 l-6 10 M90 -40 l14 -6', 3, '#5a4a6a');
  } },
};

export const backs = {
  skateboard: { name: 'Skateboard', draw(c, t = 0) {
    at(c, -150, -150, () => { c.rotate(-0.35);
      cel(c, R(-38, -170, 76, 340, 38), '#7ad0ff', '#4aa8e0', -5, -5); flat(c, P('M-28 -110 L28 -50 V-14 L-28 -74Z'), '#ffd23f', 0.9); at(c, 0, 50, () => flat(c, starPath(18, 0.45), '#ff7a6b')); at(c, 0, 110, () => flat(c, starPath(10, 0.45), '#ffffff'));
      for (const y of [-120, 120]) for (const s of [-1, 1]) at(c, s * 44, y, () => { cel(c, E(0, 0, 14), '#f4f1ff', '#cfc6ef', -2, -2, 4); line(c, `M0 0 L${Math.cos(t * 6) * 8} ${Math.sin(t * 6) * 8}`, 2.5); });
    });
  } },
  streamlicht: { name: 'Ringlicht', draw(c, t = 0) {
    at(c, 0, -170, () => { const k = 0.8 + 0.2 * Math.sin(t * 2); flat(c, E(0, 0, 150), '#fff8e0', 0.25 * k); line(c, E(0, 0, 132), 30); line(c, E(0, 0, 132), 22, '#fffbea'); line(c, E(0, 0, 132), 6, '#ffe9a0'); });
    line(c, 'M0 -38 V20', 10); line(c, 'M0 -38 V20', 5, '#5a6b7c');
  } },
  turnmatte: { name: 'Turnmatte', draw(c) {
    at(c, 0, -112, () => { c.rotate(-0.25); cel(c, R(-150, -34, 300, 68, 30), '#ffe14f', '#e8c21c', -4, -5); for (const x of [-90, -30, 30, 90]) line(c, `M${x} -32 V32`, 3, '#e8c21c'); for (const s of [-1, 1]) ink(c, E(s * 150, 0, 14, 34), '#ff4fa3', 4); });
  } },
  schlafsack: { name: 'Schlafsack-Rucksack', draw(c) {
    cel(c, R(-104, -170, 208, 130, 36), '#5aa86a', '#3f8a50', -6, -6);
    at(c, 0, -26, () => { cel(c, R(-176, -28, 352, 56, 28), '#ff9b54', '#e07434', -4, -4); for (const s of [-1, 1]) { line(c, `M${s * 150} -26 V26`, 7, '#8a5530'); ink(c, E(s * 176, 0, 12, 28), '#ffbc8a', 4); } line(c, 'M-160 -8 Q0 4 160 -8', 2.5, '#ffbc8a'); });
  }, straps(c) { straps(c, '#3f8a50'); } },
  kaffeemuehle: { name: 'Kaffeemühle', draw(c, t = 0) {
    at(c, 150, -150, () => { c.scale(1.25, 1.25); c.rotate(0.12);
      cel(c, R(-48, -40, 96, 96, 12), '#a8774f', '#8a5a3c', -5, -5); ink(c, R(-20, 10, 40, 24, 5), '#6b4229', 3.5); flat(c, E(0, 22, 7, 4), '#3a2214');
      cel(c, P('M-40 -40 C-40 -76 40 -76 40 -40Z'), '#d9a43a', '#b07f24', -4, -4);
      at(c, 0, -74, () => { c.rotate(t * 2); line(c, 'M0 0 H46', 8); line(c, 'M0 0 H46', 4, '#d9a43a'); ink(c, E(48, 0, 8), '#3a2214', 3); }); ink(c, E(0, -74, 6), '#d9a43a', 3);
    });
  }, straps(c) { straps(c, '#6b4229', 9); } },
  ballnetz: { name: 'Ballnetz', draw(c, t = 0) {
    at(c, 160, -110, () => { c.rotate(0.12 * Math.sin(t * 2)); line(c, 'M0 -40 V-100', 5);
      const net = P('M-4 -44 C-70 -30 -80 40 -60 90 C-30 120 30 120 60 90 C80 40 70 -30 4 -44Z'); flat(c, net, '#ffffff', 0.25);
      for (const [x, y] of [[-26, 0], [26, 0], [-26, 56], [26, 56]]) at(c, x, y, () => { ink(c, E(0, 0, 25), '#ffffff', 4); flat(c, P('M0 -10 L10 -3 L6 9 H-6 L-10 -3Z'), '#2c2438'); line(c, 'M0 -10 V-24 M10 -3 L23 -8 M6 9 L14 21 M-6 9 L-14 21 M-10 -3 L-23 -8', 2.5); });
      inside(c, net, () => line(c, 'M-80 -40 L80 120 M-80 20 L40 140 M80 -40 L-80 120 M80 20 L-40 140 M-80 70 L80 -10', 2.5, '#8b6cf0')); line(c, net, 3.5, '#6a4cd0');
    });
  } },
  garagengitarre: { name: 'Garagengitarre', draw(c) {
    at(c, 120, -60, () => { c.rotate(0.35);
      cel(c, R(-10, -260, 20, 190, 5), '#6b4229', '#4f2f1c', -2, -2, 4.5); for (let i = 0; i < 7; i++) line(c, `M-8 ${-240 + i * 26} H8`, 2, '#dfe6ef');
      cel(c, P('M-14 -260 L-22 -296 H22 L14 -260Z'), '#2c2438', '#1a1424', -2, -2, 4);
      const b = P('M0 -80 C44 -86 74 -56 66 -22 C90 0 84 56 44 72 C12 84 -12 84 -44 72 C-84 56 -90 0 -66 -22 C-74 -56 -44 -86 0 -80Z'); cel(c, b, '#6a3fd0', '#4f2aa8', -6, -6);
      inside(c, b, () => line(c, 'M-80 -34 L80 46', 20, '#ffd23f')); line(c, b, 5); ink(c, R(-26, 12, 52, 12, 4), '#dfe6ef', 3); for (const y of [-46, -24]) ink(c, R(-20, y, 40, 9, 3), '#2c2438', 2.5);
      line(c, 'M-4 -250 V20 M4 -250 V20', 1.5, '#f4f1ff');
    });
  } },
};

// Gesichtsteile bekommen im Laden einen hellen Kopf darunter.
for (const f of Object.values(faces)) f.icon = faceIcon(c => f.draw(c, 0.6));
