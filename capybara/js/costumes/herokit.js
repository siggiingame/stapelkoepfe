// Heldenbaukasten: Maske, Umhang, Zeichen, Farben und Superkraft frei zusammenstellen.
// Jedes Capybara merkt sich seine eigene Zusammenstellung in capy.hero.

import { P, E, R, ink, line, flat, inside, at, cel, starPath, HEART, top, LONG, cape, capeStraps, LOOK } from './kit.js';

export const HERO_OPTIONS = {
  m: { name: 'Maske', list: { augen: 'Augenmaske', visier: 'Visier', stern: 'Sternmaske', keine: 'Keine' } },
  c: { name: 'Umhang', list: { lang: 'Lang', kurz: 'Kurz', zackig: 'Zackig', keiner: 'Keiner' } },
  e: { name: 'Zeichen', list: { blitz: 'Blitz', stern: 'Stern', herz: 'Herz', blatt: 'Blatt', tropfen: 'Tropfen', mond: 'Mond' } },
  f: { name: 'Farben', list: { rot: 'Rot und Gold', blau: 'Blau und Gelb', gruen: 'Grün und Weiß', lila: 'Lila und Rosa', nacht: 'Nacht und Türkis', orange: 'Orange und Blau' } },
  k: { name: 'Superkraft', list: { blitz: 'Blitze', feuer: 'Feuer', eis: 'Eis', pflanzen: 'Pflanzen', sterne: 'Sterne', wasser: 'Wasser' } },
};
const COLORS = {
  rot: ['#e83f4a', '#b32a37', '#ffd23f'], blau: ['#3d7be0', '#2a5cb0', '#ffd23f'], gruen: ['#3aa76d', '#2a8052', '#ffffff'],
  lila: ['#9b6ae0', '#7548b8', '#ff8fc0'], nacht: ['#2a2f4a', '#1a1e33', '#4cf2c8'], orange: ['#ff8a2b', '#d96a14', '#3d7be0'],
};
export const HERO_SET = { name: 'Heldenbaukasten', tier: 'episch', parts: ['heldmaske', 'heldenkostuem', 'heldencape'], fx: 'spark', pose: 'heroic', hero: true };
export const POWERS = { blitz: { fx: 'spark', pose: 'heroic' }, feuer: { fx: 'ember', pose: 'flex' }, eis: { fx: 'snow', pose: 'float' }, pflanzen: { fx: 'leaf', pose: 'spell' }, sterne: { fx: 'star', pose: 'twirl' }, wasser: { fx: 'bubble', pose: 'cheer' } };
export const DEFAULT_HERO = { m: 'augen', c: 'lang', e: 'blitz', f: 'rot', k: 'blitz' };

export function cleanHero(h) {
  const out = { ...DEFAULT_HERO }; if (!h || typeof h !== 'object') return out;
  for (const k of Object.keys(HERO_OPTIONS)) if (typeof h[k] === 'string' && Object.prototype.hasOwnProperty.call(HERO_OPTIONS[k].list, h[k])) out[k] = h[k];
  return out;
}
const cur = () => cleanHero(LOOK.cur?.hero);
const col = () => COLORS[cur().f];

const EMBLEM = {
  blitz: P('M6 -32 L-18 4 H-2 L-8 32 L18 -6 H2Z'), tropfen: P('M0 -30 C14 -10 22 2 22 12 C22 26 12 32 0 32 C-12 32 -22 26 -22 12 C-22 2 -14 -10 0 -30Z'),
  blatt: P('M-20 24 C-26 -10 0 -30 24 -28 C28 0 10 26 -20 24Z'), mond: P('M6 -28 A28 28 0 1 0 22 20 A22 22 0 1 1 6 -28Z'),
};
function emblem(c, which, fill) {
  if (which === 'stern') return ink(c, starPath(28, 0.48), fill, 4.5);
  if (which === 'herz') return at(c, 0, -2, () => ink(c, P(HEART), fill, 1.6), 0, 2.8);
  ink(c, EMBLEM[which], fill, 4.5);
}

export const faces = {
  heldmaske: { name: 'Heldenmaske', draw(c) {
    const h = cur(), [a, , b] = col();
    if (h.m === 'keine') return;
    if (h.m === 'visier') { const p = P('M-112 -48 Q0 -62 112 -48 L104 -4 Q0 -18 -104 -4Z'); flat(c, p, b, 0.55); line(c, p, 7); inside(c, p, () => { c.globalAlpha *= 0.6; line(c, 'M-80 -10 L-60 -50 M-50 -10 L-30 -50', 6, '#fff'); }); return; }
    const p = h.m === 'stern' ? (() => { const q = new Path2D(); for (const s of [-1, 1]) q.addPath(starPath(40, 0.6, 5, -Math.PI / 2), new DOMMatrix([1, 0, 0, 1, s * 71, -26])); return q; })()
      : P('M-118 -40 C-100 -62 -40 -64 0 -46 C40 -64 100 -62 118 -40 C122 -10 108 8 80 8 C60 8 40 -2 0 -8 C-40 -2 -60 8 -80 8 C-108 8 -122 -10 -118 -40Z');
    const q = new Path2D(p); for (const s of [-1, 1]) q.addPath(E(s * 71, -26, 25, 27)); c.fillStyle = a; c.fill(q, 'evenodd'); line(c, p, 6); for (const s of [-1, 1]) line(c, E(s * 71, -26, 25, 27), 4);
    if (h.m === 'augen') line(c, 'M-118 -30 L-140 -20 M118 -30 L140 -20', 8, a);
  } },
};

export const bodies = {
  heldenkostuem: { name: 'Heldenkostüm', get sleeve() { const [a, s, b] = col(); return { base: a, shade: s, len: 44, trim: b }; }, cloth(c) {
    const h = cur(), [a, s, b] = col(); top(c, a, s, LONG);
    at(c, 0, -80, () => { ink(c, E(0, 0, 38), b, 5); emblem(c, h.e, a); });
    line(c, 'M-150 -44 Q0 -22 150 -44', 17); line(c, 'M-150 -44 Q0 -22 150 -44', 8, b);
  } },
};

export const backs = {
  heldencape: { name: 'Heldenumhang', worn: true, draw(c, t = 0) {
    const h = cur(), [a, s, b] = col(); if (h.c === 'keiner') return;
    if (h.c === 'zackig') { const w = Math.sin(t * 1.8) * 7; cel(c, P(`M-70 -160 C-128 -120 -168 -60 ${-176 + w} -12 L-130 -34 L-100 0 L-60 -28 L-30 6 L0 -24 L30 6 L60 -28 L100 0 L130 -34 L${176 + w} -12 C168 -60 128 -120 70 -160Z`), a, s, -6, -5); return; }
    cape(c, t, a, s, h.c === 'kurz' ? -70 : 6, h.c === 'lang' ? b : null);
  }, straps(c) { const h = cur(), [a, , b] = col(); if (h.c !== 'keiner') capeStraps(c, a, b); } },
};
