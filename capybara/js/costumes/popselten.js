// Popkultur-Kostüme, seltene Stufe: Hip-Hop-Star, K-Pop-Tänzer, Film-noir-Detektiv, süßer Zombie, Wikinger, Western-Held, Rennfahrer.
// Eigene Entwürfe: keine echten Bands, Filmfiguren, Vereine, Rennställe oder Marken.

import { INK, TAU, P, E, R, ink, line, flat, inside, at, cel, starPath, HEART, top, hemLine, shine, dots, flower, LONG, COLLAR } from './kit.js';
import { faceIcon, beanie, cap, hood, helmet, jacket, chain, kerchief, straps, patch, badge } from './popkit.js';

export const SETS = {
  hiphop: { name: 'Hip-Hop-Star', tier: 'selten', parts: ['flachkappe', 'glitzerstecker', 'goldkette', 'pufferjacke', 'boombox'], fx: 'coin', pose: 'proud' },
  kpop: { name: 'K-Pop-Tänzer', tier: 'selten', parts: ['glitzerbarett', 'buehnenheadset', 'perlenchoker', 'buehnenjacke', 'fanleuchte'], fx: 'heart', pose: 'dance' },
  noir: { name: 'Film-noir-Detektiv', tier: 'selten', parts: ['schlapphut', 'ohrbleistift', 'lockerkrawatte', 'trenchcoat', 'strassenlaterne'], fx: 'smoke', pose: 'peek' },
  zombie: { name: 'Süßer Zombie', tier: 'selten', parts: ['flickenmuetze', 'zombienaht', 'mullbinde', 'zombiehemd', 'flickenteddy'], fx: 'ghost', pose: 'peek' },
  wikinger: { name: 'Wikinger', tier: 'selten', parts: ['hoernerhelm', 'runenwangen', 'fellkragen', 'wikingertunika', 'rundschild'], fx: 'rune', pose: 'flex' },
  western: { name: 'Western-Held', tier: 'selten', parts: ['steppenhut', 'sternwange', 'steppentuch', 'poncho', 'lasso'], fx: 'dust', pose: 'salute' },
  renn: { name: 'Rennfahrer', tier: 'selten', parts: ['rennhelm', 'startnummer', 'siegerkranz', 'rennanzug', 'zielflagge'], fx: 'check', pose: 'heroic' },
};

export const hats = {
  flachkappe: { name: 'Flache Kappe', draw(c) { cap(c, '#ff8a2b', '#d9661a', '#2a2a36', true); at(c, -10, -34, () => ink(c, starPath(14, 0.45), '#ffd23f', 3)); } },
  glitzerbarett: { name: 'Glitzerbarett', draw(c, t = 0) {
    const d = P('M-92 12 C-110 -10 -84 -54 -10 -58 C70 -62 112 -30 96 4 C60 18 -50 22 -92 12Z'); cel(c, d, '#c7b4ff', '#9f86f0', -6, -5);
    inside(c, d, () => { for (let i = 0; i < 12; i++) at(c, -80 + (i * 41) % 170, -44 + (i * 29) % 50, () => flat(c, starPath(4 + (i % 3) * 1.5, 0.4), (i + Math.floor(t * 4)) % 3 ? '#ffffff' : '#ff9ed8')); }); line(c, d, 5);
    ink(c, E(-4, -60, 7, 5), '#9f86f0', 3);
  } },
  schlapphut: { name: 'Detektivhut', draw(c) {
    cel(c, P('M-118 22 C-100 0 100 0 118 22 C100 34 -100 34 -118 22Z'), '#6f6878', '#4f4a58', -3, -5);
    const k = P('M-62 16 L-58 -44 C-40 -56 -12 -42 0 -52 C12 -42 40 -56 58 -44 L62 16 Q0 8 -62 16Z'); cel(c, k, '#7d7688', '#5a5464', -8, -4);
    line(c, 'M-62 6 Q0 -2 62 6', 13); line(c, 'M-62 6 Q0 -2 62 6', 8, '#2c2830'); line(c, 'M0 -52 V-36', 4, '#5a5464');
  } },
  flickenmuetze: { name: 'Flickenmütze', draw(c) {
    beanie(c, '#8fc98a', '#6aa866', '#a8dba3'); patch(c, -30, -34, 30, 24, '#c7b4ff', '#fff'); patch(c, 32, -24, 22, 20, '#ffb3c8', '#fff');
    line(c, 'M-10 -60 l6 10 l-6 10 l6 10 M50 -50 l-8 6', 3); at(c, 50, -62, () => { ink(c, E(0, 0, 9), '#ffe9a8', 3); dots(c, [[-3, -2], [3, -2], [-3, 3], [3, 3]], 1.4, INK); });
  } },
  hoernerhelm: { name: 'Hörnerhelm', draw(c) {
    for (const s of [-1, 1]) at(c, s * 62, -22, () => { c.scale(s, 1); cel(c, P('M-6 10 C20 0 40 -20 46 -62 C54 -40 52 -8 30 14 C20 22 4 22 -6 10Z'), '#fff3df', '#e2cfae', -3, -4); line(c, 'M14 8 Q28 -6 36 -26', 2.5, '#d6bf98'); });
    const d = P('M-72 16 C-76 -46 -40 -70 0 -70 C40 -70 76 -46 72 16 Q0 4 -72 16Z'); cel(c, d, '#b8c3d4', '#8f9bb0', -8, -4);
    inside(c, d, () => { line(c, 'M0 -72 V16', 16, '#d9a43a'); line(c, 'M-80 -2 Q0 -14 80 -2', 14, '#d9a43a'); dots(c, [[-50, -2], [-20, -8], [20, -8], [50, -2], [0, -40]], 3.5, '#fff3c0'); }); line(c, d, 5);
  } },
  steppenhut: { name: 'Steppenhut', draw(c) {
    cel(c, P('M-130 14 C-120 -14 -80 6 0 6 C80 6 120 -14 130 14 C110 34 70 30 0 30 C-70 30 -110 34 -130 14Z'), '#d9c3a0', '#b89e76', -3, -5);
    const k = P('M-56 12 C-60 -30 -50 -58 -20 -56 C-10 -46 10 -46 20 -56 C50 -58 60 -30 56 12 Q0 6 -56 12Z'); cel(c, k, '#e2cdab', '#c2a983', -8, -4);
    line(c, 'M-56 2 Q0 -4 56 2', 12); line(c, 'M-56 2 Q0 -4 56 2', 7, '#2fb5a6'); dots(c, [[-30, 0], [0, -2], [30, 0]], 3, '#ff8a5c');
  } },
  rennhelm: { name: 'Rennhelm', noEars: true, draw(c) {
    helmet(c, '#2fb5a6', '#1f8f83', (k, d) => { inside(k, d, () => { line(k, 'M-140 70 Q0 -50 140 70', 22, '#ffffff'); line(k, 'M-140 96 Q0 -24 140 96', 8, '#ffd23f'); }); line(k, d, 5); });
    cel(c, P('M-96 10 C-80 -20 80 -20 96 10 L92 22 C70 4 -70 4 -92 22Z'), '#3a4a5a', '#2a3644', -3, -3); shine(c, -40, 2, 20, 4, -0.1, 0.5);
    badge(c, '7', 0, -36, 34, '#ffd23f');
  } },
};

export const faces = {
  glitzerstecker: { name: 'Glitzerstecker', draw(c, t = 0) {
    for (const s of [-1, 1]) at(c, s * 114, 4, () => { ink(c, E(0, 0, 7), '#eaf6ff', 2.5); flat(c, starPath(12 + Math.sin(t * 5 + s) * 2, 0.25, 4), '#ffffff', 0.9); });
  } },
  buehnenheadset: { name: 'Bühnen-Headset', draw(c) { line(c, 'M114 -20 C112 24 96 46 70 52', 4); line(c, 'M114 -20 C112 24 96 46 70 52', 2, '#f4f1ff'); ink(c, E(66, 52, 6, 5), '#c7b4ff', 2.5); } },
  ohrbleistift: { name: 'Bleistift hinterm Ohr', draw(c) {
    at(c, 104, -66, () => { ink(c, R(-6, -48, 12, 74, 2), '#ffd23f', 3); flat(c, R(-6, -48, 12, 10, 2), '#ff9ab0'); ink(c, P('M-6 26 L0 42 L6 26Z'), '#f2d0a0', 3); flat(c, P('M-2 36 L0 42 L2 36Z'), INK); }, 0.5);
  } },
  zombienaht: { name: 'Zombie-Naht', draw(c) {
    line(c, 'M-112 -4 Q-98 20 -104 48', 3.5); for (const y of [0, 14, 28, 42]) line(c, `M-112 ${y} l12 6`, 3);
    at(c, 52, -82, () => { ink(c, R(-24, -8, 48, 16, 6), '#fff6e8', 3); line(c, 'M-8 -6 L8 6 M8 -6 L-8 6', 2.5, '#ff9ab0'); }, 0.25);
  } },
  runenwangen: { name: 'Runen-Wangen', draw(c) {
    for (const s of [-1, 1]) at(c, s * 100, 16, () => { line(c, 'M0 -14 V14 M0 -14 L10 -4 M0 0 L10 10', 4.5, '#3d7be0'); dots(c, [[-12, -10], [-12, 8]], 3, '#3d7be0'); });
  } },
  sternwange: { name: 'Sheriffstern-Sticker', draw(c) {
    at(c, 100, 18, () => { const st = P('M0 -16 L4 -6 L15 -8 L8 1 L14 11 L3 8 L0 18 L-3 8 L-14 11 L-8 1 L-15 -8 L-4 -6Z'); ink(c, st, '#ffd23f', 3); for (const [x, y] of [[0, -16], [15, -8], [14, 11], [0, 18], [-14, 11], [-15, -8]]) flat(c, E(x, y, 2.6), '#ffd23f'); flat(c, E(0, 1, 4), '#e8a317'); }, 0.2);
  } },
  startnummer: { name: 'Startnummer-Sticker', draw(c) {
    at(c, -100, 18, () => { ink(c, E(0, 0, 18), '#ffffff', 3.5); c.font = '400 20px "Lilita One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#2fb5a6'; c.fillText('7', 0, 1); }, -0.2);
  } },
};

export const necks = {
  goldkette: { name: 'Dicke Goldkette', draw(c) {
    const d = 'M-66 -156 Q0 -60 66 -156'; for (let i = 0; i <= 14; i++) { const u = i / 14, x = -66 + 132 * u, y = -156 + 96 * 2 * u * (1 - u); ink(c, E(x, y, 7, 5, Math.atan2(96 * 2 * (1 - 2 * u), 132)), '#ffd23f', 2.5); }
    at(c, 0, -92, () => { ink(c, R(-20, -4, 40, 40, 8), '#ffd23f', 3.5); flat(c, E(-8, 10, 4), INK); flat(c, E(8, 10, 4), INK); line(c, 'M-8 22 Q0 28 8 22', 2.5); shine(c, -12, 2, 6, 3, -0.5, 0.7); });
  } },
  perlenchoker: { name: 'Perlenchoker', draw(c) {
    for (let i = 0; i <= 12; i++) { const u = i / 12, x = -62 + 124 * u, y = -150 + 36 * 4 * u * (1 - u); ink(c, E(x, y, 6.5), '#fffaf0', 2.2); flat(c, E(x - 2, y - 2, 2), '#ffffff'); }
    at(c, 0, -110, () => { ink(c, P(HEART), '#ff8fc8', 2.5); }, 0, 1.6);
  } },
  lockerkrawatte: { name: 'Lockere Krawatte', draw(c) {
    for (const s of [-1, 1]) cel(c, P(`M${s * 8} -150 L${s * 70} -164 L${s * 60} -124Z`), '#fffaf0', '#e6dfd2', -2, -2, 4);
    at(c, 6, -128, () => { cel(c, P('M-10 0 H10 L8 14 H-8Z'), '#c0263a', '#8a1a2a', -2, -2, 4); cel(c, P('M-8 14 H8 L16 70 L0 86 L-16 70Z'), '#c0263a', '#8a1a2a', -3, -3, 4); line(c, 'M-10 32 L12 24 M-12 52 L14 44', 3, '#e05a66'); }, -0.12);
  } },
  mullbinde: { name: 'Mullbinde', draw(c) {
    const d = 'M-70 -152 Q0 -100 70 -152'; line(c, d, 26); line(c, d, 19, '#fff6e8'); line(c, 'M-60 -150 L-40 -132 M-20 -128 L0 -122 M30 -128 L50 -140', 2.5, '#e6dccb');
    at(c, 48, -128, () => { cel(c, P('M0 0 C10 10 14 30 8 46 L-4 44 C0 30 -4 14 -10 6Z'), '#fff6e8', '#e6dccb', -2, -2, 4); flat(c, E(4, 20, 4), '#ff9ab0', 0.6); });
  } },
  fellkragen: { name: 'Fellkragen', draw(c) {
    const d = P('M-104 -160 C-90 -112 -48 -96 0 -96 C48 -96 90 -112 104 -160 C80 -170 -80 -170 -104 -160Z');
    cel(c, d, '#9a7a5c', '#7a5c42', -4, -6); inside(c, d, () => { for (let x = -100; x <= 100; x += 18) line(c, `M${x} -170 l${(x % 36 ? 6 : -6)} 60`, 4, '#b8987a'); }); line(c, d, 5);
    at(c, 0, -104, () => { ink(c, E(0, 0, 13), '#d9a43a', 3.5); line(c, 'M-6 -6 L6 6 M6 -6 L-6 6', 2.5, '#8a5a10'); });
  } },
  steppentuch: { name: 'Steppenhalstuch', draw(c) { kerchief(c, '#2fb5a6', '#1f8f83', () => dots(c, [[-40, -124], [-10, -110], [20, -118], [44, -130], [0, -90], [-22, -100], [24, -100]], 3.2, '#ffe9c8')); } },
  siegerkranz: { name: 'Siegerkranz', draw(c) {
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const u = i / 6, x = s * (16 + 56 * u), y = -100 - 52 * u * u; at(c, x, y, () => ink(c, P('M0 0 C4 -10 14 -12 20 -4 C14 4 4 4 0 0Z'), i % 2 ? '#7ccf5f' : '#5cb85c', 2.5), s > 0 ? -0.6 - u : Math.PI + 0.6 + u); }
    ink(c, E(0, -98, 11, 9), '#ffd23f', 3);
  } },
};

export const bodies = {
  pufferjacke: { name: 'Pufferjacke', sleeve: { base: '#ff8a2b', shade: '#d9661a', len: 50, wide: true, stripes: '#ffb06a' }, cloth(c) {
    top(c, '#ff8a2b', '#d9661a', LONG); for (const y of [-130, -96, -62, -28]) line(c, `M-150 ${y} Q0 ${y + 14} 150 ${y}`, 4, '#c75812');
    line(c, 'M0 -150 V20', 6, '#2a2a36'); for (const s of [-1, 1]) shine(c, s * 70, -110, 20, 6, s * 0.2, 0.35);
  }, over(c) { cel(c, COLLAR, '#2a2a36', '#16161e', -3, -5); } },
  buehnenjacke: { name: 'Bühnenjacke', sleeve: { base: '#f4f1ff', shade: '#cfc6ef', len: 46, trim: '#c7b4ff' }, cloth(c, t = 0) {
    top(c, '#2c2438', '#1a1424', LONG); const j = P('M-150 -190 H-24 L-40 -40 H-150Z M150 -190 H24 L40 -40 H150Z'); cel(c, j, '#f4f1ff', '#cfc6ef', -4, -4);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) at(c, s * (70 + i * 14), -140 + i * 26, () => flat(c, starPath(5, 0.4), (i + Math.floor(t * 5)) % 2 ? '#ff9ed8' : '#c7b4ff'));
    line(c, 'M-60 -90 Q-30 -60 -60 -40 M60 -90 Q30 -60 60 -40', 4, '#dfe6ef'); line(c, 'M-150 -40 H150', 6, '#c7b4ff');
  } },
  trenchcoat: { name: 'Trenchcoat', sleeve: { base: '#c9b18a', shade: '#a8916c', len: 50, trim: '#8a7556' }, cloth(c) {
    top(c, '#c9b18a', '#a8916c', LONG); line(c, 'M-20 -150 L20 20', 5, '#8a7556'); for (const y of [-110, -76, -42]) { flat(c, E(-40, y, 6), '#5a4a38'); flat(c, E(40, y, 6), '#5a4a38'); }
    line(c, 'M-150 -60 Q0 -44 150 -60', 18); line(c, 'M-150 -60 Q0 -44 150 -60', 11, '#a8916c'); ink(c, R(-16, -64, 32, 18, 4), '#8a7556', 3);
  }, over(c) { for (const s of [-1, 1]) { c.save(); c.scale(s, 1); cel(c, P('M12 -152 L78 -168 L96 -120 L40 -96Z'), '#c9b18a', '#a8916c', -3, -3); c.restore(); } } },
  zombiehemd: { name: 'Zombie-Hemd', sleeve: { base: '#a8c7e8', shade: '#7fa6d0', len: 30 }, cloth(c) {
    top(c, '#a8c7e8', '#7fa6d0', 'M-150 -190 H150 V-34 L120 -20 L100 -38 L70 -18 L40 -36 L10 -16 L-20 -36 L-50 -18 L-80 -36 L-110 -20 L-150 -36Z');
    patch(c, -70, -100, 36, 30, '#8fc98a'); patch(c, 66, -70, 30, 28, '#ffb3c8'); line(c, 'M-40 -140 l10 10 M60 -130 l-6 12', 3);
    line(c, 'M-26 -150 L0 -120 L26 -150', 5); for (const y of [-110, -80, -50]) flat(c, E(0, y, 5), '#fff6e8');
  } },
  wikingertunika: { name: 'Wikingertunika', sleeve: { base: '#3d7be0', shade: '#2a5cb8', len: 44, trim: '#d9a43a' }, cloth(c) {
    top(c, '#3d7be0', '#2a5cb8', LONG); line(c, 'M-40 -156 L0 -120 L40 -156', 10, '#d9a43a');
    for (let x = -140; x < 150; x += 20) at(c, x, -24, () => ink(c, P('M-8 0 L0 -10 L8 0 L0 10Z'), '#d9a43a', 2));
    line(c, 'M-150 -56 Q0 -40 150 -56', 18); line(c, 'M-150 -56 Q0 -40 150 -56', 11, '#7a5530'); ink(c, E(0, -50, 14, 11), '#d9a43a', 3.5);
  } },
  poncho: { name: 'Steppenponcho', sleeve: null, cloth(c) {
    top(c, '#e0784a', '#bd5a2e', LONG);
    for (const [y, col] of [[-130, '#2fb5a6'], [-96, '#ffe9c8'], [-62, '#2fb5a6']]) { line(c, `M-150 ${y} H150`, 12, col); for (let x = -140; x < 150; x += 28) at(c, x, y, () => ink(c, P('M-8 0 L0 -8 L8 0 L0 8Z'), '#bd5a2e', 2)); }
  }, over(c) { for (let x = -126; x <= 126; x += 14) line(c, `M${x} -14 L${x + 2} 6`, 4, '#bd5a2e'); } },
  rennanzug: { name: 'Rennanzug', sleeve: { base: '#ffffff', shade: '#d6dde6', len: 50, stripes: '#2fb5a6' }, cloth(c) {
    top(c, '#ffffff', '#d6dde6', LONG); flat(c, P('M-150 -120 L-40 -190 H40 L150 -120 V-90 L40 -150 H-40 L-150 -90Z'), '#2fb5a6');
    line(c, 'M0 -150 V20', 5, '#c0cad6'); patch(c, -66, -60, 44, 24, '#ffd23f', '#2a2a36'); patch(c, 66, -60, 44, 24, '#ff8a5c', '#2a2a36');
    badge(c, '7', 0, -96, 44, '#2fb5a6', '#ffffff');
  } },
};

export const backs = {
  boombox: { name: 'Boombox', draw(c, t = 0) {
    at(c, -150, -140, () => { const k = 1 + 0.05 * Math.sin(t * 10); c.rotate(-0.15);
      cel(c, R(-70, -44, 140, 88, 14), '#2a2a36', '#16161e', -5, -5); line(c, 'M-50 -44 Q0 -84 50 -44', 8);
      for (const s of [-1, 1]) at(c, s * 38, 6, () => { ink(c, E(0, 0, 26 * k), '#5a5a6a', 4); flat(c, E(0, 0, 12), '#ff8a2b'); flat(c, E(0, 0, 5), INK); });
      ink(c, R(-14, -30, 28, 16, 3), '#3fe0c5', 2.5);
    });
  } },
  fanleuchte: { name: 'Herz-Leuchtstab', draw(c, t = 0) {
    at(c, 160, -150, () => { c.rotate(0.3 + 0.1 * Math.sin(t * 3)); cel(c, R(-9, -10, 18, 120, 6), '#f4f1ff', '#cfc6ef', -2, -2, 4.5);
      const k = 0.75 + 0.25 * Math.sin(t * 5); flat(c, E(0, -40, 60), '#ff9ed8', 0.25 * k); at(c, 0, -40, () => ink(c, P(HEART), '#ffc2e6', 1), 0, 4.2); at(c, 0, -42, () => flat(c, P(HEART), '#ffffff', 0.7 * k), 0, 2); });
  } },
  strassenlaterne: { name: 'Straßenlaterne', draw(c, t = 0) {
    at(c, -150, 0, () => { cel(c, R(-9, -330, 18, 330, 4), '#3a3442', '#2a2432', -2, -2, 4.5); cel(c, R(-20, -16, 40, 16, 4), '#3a3442', '#2a2432', -2, -2, 4);
      const k = 0.85 + 0.15 * Math.sin(t * 2.5); flat(c, P('M-20 -320 L-90 -10 H90 L20 -320Z'), '#fff6c0', 0.16 * k);
      cel(c, P('M-30 -330 L-22 -370 H22 L30 -330Z'), '#fff6a0', '#ffe060', -2, -2, 4); cel(c, P('M-34 -370 L0 -392 L34 -370Z'), '#3a3442', '#2a2432', -2, -2, 4); });
  } },
  flickenteddy: { name: 'Flickenteddy', draw(c, t = 0) {
    at(c, 150, -150, () => { c.rotate(0.2 + 0.05 * Math.sin(t * 2));
      for (const s of [-1, 1]) cel(c, E(s * 24, -40, 12), '#c9a27a', '#a8825a', -2, -2, 4); cel(c, E(0, 20, 36, 40), '#c9a27a', '#a8825a', -4, -4); cel(c, E(0, -18, 32, 28), '#c9a27a', '#a8825a', -4, -4);
      patch(c, 12, 26, 20, 18, '#8fc98a'); dots(c, [[-10, -22], [10, -22]], 4, INK); line(c, 'M-12 -8 L12 -8 M-6 -12 V-4 M6 -12 V-4', 2.5); ink(c, E(-14, 34, 8), '#ffb3c8', 2.5);
    });
  } },
  rundschild: { name: 'Rundschild', draw(c) {
    at(c, -140, -120, () => { const d = E(0, 0, 80); cel(c, d, '#c98a5a', '#a86c40', -5, -5);
      inside(c, d, () => { for (let i = 0; i < 4; i++) at(c, 0, 0, () => flat(c, P('M0 0 L-30 -90 L30 -90Z'), i % 2 ? '#3d7be0' : '#ffe9c8'), i * Math.PI / 2); line(c, 'M-90 0 H90 M0 -90 V90', 3, '#8a5530'); });
      line(c, d, 7); line(c, d, 3, '#d9a43a'); ink(c, E(0, 0, 20), '#d9a43a', 4); flat(c, E(-6, -6, 6), '#fff3c0'); });
  } },
  lasso: { name: 'Lasso', draw(c, t = 0) {
    at(c, 150, -110, () => { c.rotate(0.1 * Math.sin(t * 2)); for (const [r, k] of [[50, 0], [44, 4], [38, 8]]) { line(c, E(k, k, r, r * 0.9), 9); line(c, E(k, k, r, r * 0.9), 5, '#e2c48a'); } line(c, 'M30 40 Q40 80 30 100', 9); line(c, 'M30 40 Q40 80 30 100', 5, '#e2c48a'); });
  } },
  zielflagge: { name: 'Zielflagge', draw(c, t = 0) {
    at(c, 150, -60, () => { line(c, 'M0 0 L0 -280', 8); line(c, 'M0 0 L0 -280', 4, '#dfe6ef');
      const w = t * 4, d = P(`M0 -276 C40 ${-290 + Math.sin(w) * 8} 80 ${-262 - Math.sin(w) * 8} 120 ${-276 + Math.sin(w) * 6} L120 ${-196 + Math.sin(w) * 6} C80 ${-182 - Math.sin(w) * 8} 40 ${-210 + Math.sin(w) * 8} 0 -196Z`);
      flat(c, d, '#ffffff'); inside(c, d, () => { for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { c.fillStyle = '#2a2a36'; c.fillRect(i * 20, -280 + j * 20 + Math.sin(w + i * 0.6) * 6, 20, 20); } }); line(c, d, 4.5); });
  } },
};

for (const f of Object.values(faces)) f.icon = faceIcon(c => f.draw(c, 0.6));
