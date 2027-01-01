// Das Capybara von vorne. Nullpunkt ist die Mitte auf dem Boden, nach oben sind es rund 325 Einheiten.

import { INK, P, E, R, ink, line, flat, inside, at, cel, starPath, HEART, clamp } from './pen.js';
import { WEAR, TOWEL, LOOK } from './wear.js';
import { FORMS } from './forms.js';
import { VARIANTS } from './genes.js';
import { coatOf, drawPattern, drawEar, drawTop, drawFace, heartCheeks, drawHeartCheek, drawSparkle, drawHalo, irisOf, solidBelly, drawBrows } from './coat.js';

/**
 * Fellfarben. base = Fell, shade = Fell im Schatten, light = Bauch,
 * snout = Schnauze, Pfoten, nose = Nasenfeld, ear = Ohr innen.
 */
/** Alle Felle zum Kaufen: Name, Farben, Stufe und Anlagen. Aus den Erbanlagen gebaut, siehe genes.js. */
export const FUR = Object.fromEntries(Object.entries(VARIANTS).map(([id, v]) => [id, { ...coatOf({ fur: id }), name: v.name, tier: v.tier, genes: v.genes }]));

const BODY = P('M-66 -160 C-108 -140 -134 -96 -134 -50 C-134 -12 -108 0 -70 0 L70 0 C108 0 134 -12 134 -50 C134 -96 108 -140 66 -160 Z');
const BELLY = E(0, -52, 82, 66);
const HEAD = P('M-62 -96 C-24 -105 24 -105 62 -96 C96 -87 106 -54 111 -12 C114 16 120 37 116 59 C110 91 62 98 0 98 C-62 98 -110 91 -116 59 C-120 37 -114 16 -111 -12 C-106 -54 -96 -87 -62 -96 Z');
const MUZZLE = P('M-46 -20 C-24 -28 24 -28 46 -20 C68 -11 75 14 73 42 C71 74 43 86 0 86 C-43 86 -71 74 -73 42 C-75 14 -68 -11 -46 -20 Z');
const NOSE = P('M-38 -20 C-18 -27 18 -27 38 -20 C54 -13 48 9 30 13 C12 17 -12 17 -30 13 C-48 9 -54 -13 -38 -20 Z');
const ARM = P('M-20 -6 C-23 18 -21 44 -15 56 C-8 68 9 68 17 57 C24 44 22 18 19 -6');
const FOOT = P('M-42 17 C-48 -8 -30 -28 0 -28 C32 -28 46 -11 44 6 C44 19 33 19 29 17 C25 23 10 23 6 17 C2 23 -14 23 -18 17 C-24 23 -37 23 -42 17 Z');
const TUFT = P('M-19 -92 C-26 -108 -20 -120 -10 -124 C-11 -116 -8 -112 -4 -110 C-4 -122 4 -130 14 -132 C10 -122 12 -114 15 -110 C19 -114 24 -115 29 -114 C22 -106 22 -98 19 -92');

/** Ruhehaltung. Alles, was in einer Pose fehlt, wird hieraus ergänzt. */
export const REST = {
  hop: 0, lean: 0, sx: 1, sy: 1, lookX: 0, lookY: 0, tilt: 0, headY: 0,
  lid: 0, squint: 0, eyes: 'open', brow: 0, mouth: 'smile', open: 0, chew: 0,
  arm: 0, armL: null, armR: null, blush: 0.8, ear: 0, dirt: 0, hold: 0, t: 0, towel: false, step: 0,
};

function eye(c, f, p, side) {
  switch (p.eyes) {
    case 'happy': return line(c, 'M-18 7 Q0 -21 18 7', 7);
    case 'closed': return line(c, 'M-18 -2 Q0 15 18 -2', 7);
    case 'squeeze': c.scale(-side, 1); return line(c, 'M-15 -13 L11 0 L-15 13', 7);
    case 'dizzy': return line(c, 'M-12 -12 L12 12 M12 -12 L-12 12', 7);
    case 'heart': return at(c, 0, 2, () => { ink(c, P(HEART), '#ff4d6d', 2.4); flat(c, E(-5, -5, 2.6, 2, -0.6), '#fff'); }, 0, 2.2);
    case 'star': return ink(c, starPath(24, 0.52), '#ffd23f', 5);
  }
  const wide = p.eyes === 'wide', lid = wide ? 0 : clamp(p.lid);
  if (lid > 0.88) return line(c, 'M-18 -2 Q0 15 18 -2', 7);
  const rx = wide ? 21 : 19.5, ry = wide ? 25 : 23.5, ball = E(0, 0, rx, ry);
  flat(c, ball, '#2a1610');
  inside(c, ball, () => {
    const [i1, i2] = irisOf(f, side);
    flat(c, E(0, 17, 16, 13), i1, 0.9);
    flat(c, E(0, 24, 11, 9), i2, 0.8);
    flat(c, E(-6 + p.lookX * 3, -8 + p.lookY * 3 + lid * 9, 7.6, 8.8), '#fff');
    flat(c, E(7 + p.lookX * 2, 7 + p.lookY * 2 + lid * 4, 3.4, 3.8), '#fff', 0.95);
  });
  if (lid > 0.02) {
    // Müde: Das Oberlid ist als dunklere Fläche zu sehen und fällt nach außen leicht ab.
    const y = -ry - 2 + lid * (ry * 2 + 2), a = y - 3 * side, b = y + 3 * side, m = y - 9 + lid * 5;
    inside(c, ball, () => flat(c, P(`M${-rx - 8} ${-ry - 14} H${rx + 8} V${b} Q0 ${m} ${-rx - 8} ${a} Z`), f.shade));
    if (lid > 0.1) line(c, `M${-rx} ${a} Q0 ${m} ${rx} ${b}`, 5);
  }
  if (p.squint > 0.02) {
    // Zufrieden: Die Backen schieben das Auge von unten zu.
    const y = ry + 3 - clamp(p.squint) * 18;
    inside(c, E(0, 0, rx + 3, ry + 3), () => flat(c, P(`M${-rx - 9} 40 H${rx + 9} V${y} Q0 ${y - 13} ${-rx - 9} ${y}Z`), f.base));
    line(c, `M${-rx + 1} ${y - 2} Q0 ${y - 11} ${rx - 1} ${y - 2}`, 5);
  }
}

function mouth(c, f, p) {
  const o = clamp(p.open);
  if (p.mouth === 'o') return ink(c, E(0, 52, 12, 14), '#5c1a28', 5);
  line(c, 'M0 22 L0 41', 5);
  if (p.mouth === 'sad') return line(c, 'M-20 59 Q0 42 20 59', 5.5);
  if (p.mouth === 'flat') return line(c, 'M-17 48 Q0 53 17 48', 5.5);
  if (p.mouth === 'chew') {
    const s = Math.sin(p.chew) * 6;
    return line(c, `M${-20 + s} 46 Q${-9 + s} 57 0 46 Q${9 + s} 57 ${20 + s} 46`, 5.5);
  }
  if (o > 0.04) {
    const d = 10 + o * 42;
    const gap = P(`M-26 41 Q-13 51 0 43 Q13 51 26 41 C33 ${42 + d} -33 ${42 + d} -26 41 Z`);
    flat(c, gap, '#6b1f2e');
    inside(c, gap, () => {
      flat(c, E(0, 42 + d * 0.86, 20, d * 0.36), '#ff8391');
      if (o > 0.12) {
        ink(c, R(-10, 36, 10, 19, 3), '#fff', 2.5);
        ink(c, R(0, 36, 10, 19, 3), '#fff', 2.5);
      }
    });
    return ink(c, gap, null, 5.5);
  }
  line(c, 'M-23 41 Q-12 55 0 43 Q12 55 23 41', 5.5);
}

function arm(c, f, side, angle, sleeve) {
  at(c, side * 82, -126, () => {
    c.scale(side, 1); c.rotate(-angle);
    cel(c, ARM, f.base, f.shade, -5, -4, 0);
    inside(c, ARM, () => flat(c, P('M-40 42 Q0 32 40 42 V90 H-40 Z'), f.snout));
    line(c, ARM, 5.5);
    line(c, 'M-5 65 L-4 54 M6 64 L6 54', 4);
    if (sleeve) {
      const l = sleeve.len, w = sleeve.wide ? 34 : sleeve.puff ? 29 : 23;
      const s = P(`M-21 -10 C${-w} ${l * 0.4} ${-w - 1} ${l * 0.8} ${-w + 2} ${l} Q0 ${l + 7} ${w - 2} ${l} C${w + 1} ${l * 0.8} ${w} ${l * 0.4} 20 -10`);
      cel(c, s, sleeve.base, sleeve.shade, -5, -3, 0);
      inside(c, s, () => {
        if (sleeve.stripes) line(c, `M-40 4 Q0 12 40 4 M-40 ${l - 12} Q0 ${l - 4} 40 ${l - 12}`, 10, sleeve.stripes);
        if (sleeve.trim) line(c, `M-40 ${l - 3} Q0 ${l + 5} 40 ${l - 3}`, 9, sleeve.trim);
      });
      line(c, s, 5);
      line(c, `M${-w + 2} ${l} Q0 ${l + 7} ${w - 2} ${l}`, 5);
    }
  });
}

const pattern = (c, f, where, t) => drawPattern(c, f, where, t);
/** Durchscheinende Felle (Qualle, Hologramm): Die Fläche lässt etwas vom Hintergrund durch, Umrisse bleiben kräftig. */
function jelly(c, f, fn) { if (!f.jelly) return fn(); c.save(); c.globalAlpha *= 0.78; fn(); c.restore(); }

/** Schlammflecken. Je schmutziger, desto mehr davon. */
function mud(c, where, dirt) {
  const list = where === 'body' ? [[-86, -46, 25, 16, 0.4], [70, -92, 20, 14, -0.5], [18, -30, 24, 13, 0.1], [-40, -104, 15, 10, 0.3], [104, -34, 17, 19, 0.2]]
    : [[80, 48, 24, 15, -0.5], [-66, -72, 23, 14, 0.4], [-94, 58, 17, 12, 0.6], [44, -82, 19, 11, -0.2], [-30, 76, 19, 11, 0.1]];
  list.forEach(([x, y, a, b, r], i) => {
    const k = clamp(dirt * 1.5 - i * 0.2); if (!k) return;
    const z = 0.55 + k * 0.45, blob = [E(x, y, a * 0.8 * z, b * z, r), E(x - a * 0.55 * z, y + b * 0.3 * z, a * 0.42 * z, b * 0.62 * z, r), E(x + a * 0.6 * z, y - b * 0.2 * z, a * 0.4 * z, b * 0.6 * z, r), E(x + a * 1.05, y + b * 0.95, 4.4 * z), E(x - a * 0.9, y - b * 0.8, 3.2 * z)];
    for (const q of blob) line(c, q, 5, '#5a3a1f'); for (const q of blob) flat(c, q, '#80562f'); flat(c, E(x - a * 0.18, y - b * 0.36, a * 0.34 * z, b * 0.24 * z, r), '#a9794a');
  });
}

/** Zeichnet ein Capybara. look: { fur, outfit }, pose: Teilmenge von REST. */
export function drawCapy(c, look, pose) {
  const p = { ...REST, ...pose }, f = coatOf(look); LOOK.cur = look;
  const lx = p.lookX, ly = p.lookY, o = look.outfit || {};
  const hat = p.topper || (p.towel ? TOWEL : WEAR[o.hat]), face = WEAR[o.face], neck = WEAR[o.neck], body = WEAR[o.body], back = WEAR[o.back];
  c.save();
  c.translate(0, -p.hop); c.rotate(p.lean); c.scale(p.sx, p.sy);

  // Körper
  drawHalo(c, f, p.t);
  back?.draw(c, p.t);
  jelly(c, f, () => cel(c, BODY, f.base, f.shade, -12, -6, 0));
  inside(c, BODY, () => { pattern(c, f, 'body', p.t); flat(c, BELLY, f.light, solidBelly(f) ? 1 : 0.75); pattern(c, f, 'over', p.t); });
  if (f.p === 'keins') line(c, 'M-112 -88 l10 5 M-117 -70 l11 4 M112 -88 l-10 5 M117 -70 l-11 4', 4.5, f.shade);
  if (body?.cloth) inside(c, BODY, () => body.cloth(c));
  if (p.dirt > 0.05) inside(c, BODY, () => mud(c, 'body', p.dirt));
  const form = FORMS[look.form];
  if (form?.body && !body) inside(c, BODY, () => form.body(c, f));
  line(c, BODY, 5.5);
  if (form?.over && !body) form.over(c, f);
  body?.over?.(c);
  for (const s of [-1, 1]) at(c, s * 78, -16 - Math.max(0, s * p.step) * 26, () => { c.scale(s, 1); cel(c, FOOT, f.snout, f.snoutS, -4, -5, 5.5); });
  body?.front?.(c);
  back?.straps?.(c);
  const rest = -0.44;
  if (!p.hold) for (const s of [-1, 1]) arm(c, f, s, (s < 0 ? p.armL : p.armR) ?? rest + p.arm, body?.sleeve);
  if (neck) neck.draw(c);

  c.save();
  c.translate(lx * 5, -150 + ly * 4 + p.headY); c.rotate(p.tilt); c.scale(1.07, 1.07); c.translate(0, -72);
  drawHead(c, f, p, hat, face, form);
  c.restore();

  // Hält das Capybara etwas am Maul, kommen die Pfoten vor den Kopf.
  if (p.hold) { p.holding?.(c); for (const s of [-1, 1]) arm(c, f, s, -2.0 - p.hold * 0.12, body?.sleeve); }
  c.restore();
}

/** Der Kopf mit Gesicht, Hut und Brille. Nullpunkt ist die Mitte des Kopfes. */
function drawHead(c, f, p, hat, face, form) {
  const lx = p.lookX, ly = p.lookY;
  if (!hat?.noEars) for (const s of [-1, 1]) at(c, s * 74 - lx * 5, -90 - ly * 4, () => {
    c.scale(s, 1); c.rotate(0.5 + p.ear);
    drawEar(c, f);
  });
  const top = !hat && drawTop(c, f, p.t);
  if (!hat && !top) cel(c, TUFT, f.base, f.shade, -4, -2, 5);
  jelly(c, f, () => cel(c, HEAD, f.base, f.shade, -12, -6, 0));
  if (f.p !== 'keins' || f.shine) inside(c, HEAD, () => pattern(c, f, 'head', p.t));
  inside(c, HEAD, () => drawFace(c, f));
  if (p.dirt > 0.05) inside(c, HEAD, () => mud(c, 'head', p.dirt));
  line(c, 'M-96 58 l11 -4 M-91 72 l10 -6 M96 58 l-11 -4 M91 72 l-10 -6', 4.5, f.shade);
  line(c, HEAD, 5.5);
  if (!hat && !top) flat(c, P('M-17 -101 H17 V-88 Q0 -82 -17 -88Z'), f.base);

  // Backen
  const mx = lx * 14, my = ly * 9;
  c.save(); c.globalAlpha *= clamp(p.blush);
  for (const s of [-1, 1]) if (heartCheeks(f)) drawHeartCheek(c, s * 92 + lx * 6, 30 + ly * 5); else flat(c, E(s * 92 + lx * 6, 30 + ly * 5, 17, 11), '#ff8b8b', 0.8);
  c.restore();

  // Schnauze
  at(c, mx, my, () => {
    cel(c, MUZZLE, f.snout, f.snoutS, -7, -7, 0);
    at(c, lx * 5, ly * 4, () => {
      flat(c, NOSE, f.nose);
      flat(c, E(-22, -17, 13, 4, -0.18), '#fff', 0.28);
      for (const s of [-1, 1]) flat(c, E(s * 24, -2, 8.5, 6.5, s * -0.5), '#33190f');
      mouth(c, f, p);
    });
    for (const s of [-1, 1]) for (const [x, y] of [[45, 32], [54, 44], [42, 51]]) flat(c, E(s * x, y, 2.5), f.nose);
  });

  // Augen. Dreht sich der Kopf, wird das hintere Auge schmaler und rückt weniger mit.
  for (const s of [-1, 1]) {
    const far = Math.max(0, s * lx), x = s * 73 + lx * (far ? 4 : 11), y = -26 + ly * 7;
    at(c, x, y, () => eye(c, f, p, s), 0, 1 - far * 0.24, 1);
    if (p.brow) at(c, x - s * 2, y - 39, () => line(c, 'M-12 0 Q0 -5 12 0', 5.5), s * -p.brow * 0.4);
  }
  if (!p.brow && p.eyes === 'open') drawBrows(c, f, lx, ly);
  if (form?.head) at(c, lx * 6, ly * 5, () => form.head(c, f, face, hat, p.t));
  if (face) at(c, lx * 7 * (face.move || 1), ly * 6 * (face.move || 1), () => face.draw(c));
  if (hat) at(c, -lx * 4, -97 - ly * 2, () => hat.draw(c, p.t));
  drawSparkle(c, f, p.t);
}

const LOAF = P('M-92 0 C-104 -8 -106 -40 -98 -62 C-88 -88 -52 -94 0 -94 C52 -94 88 -88 98 -62 C106 -40 104 -8 92 0 Z');
/** Liegendes Capybara, rund wie ein Brotlaib: 200 breit, 94 hoch, Nullpunkt unten in der Mitte. */
export function drawLoaf(c, fur, pose) {
  const p = { ...REST, ...pose }, f = coatOf(typeof fur === 'string' ? { fur } : fur);
  cel(c, LOAF, f.base, f.shade, -9, -7, 0);
  inside(c, LOAF, () => { flat(c, E(34, -4, 52, 26), f.light, 0.7); at(c, 0, -40, () => { c.scale(0.8, 0.5); pattern(c, f, 'body'); }); });
  line(c, 'M80 -70 l-9 5 M88 -54 l-10 3', 4.5, f.shade); line(c, LOAF, 5.5);
  for (const x of [-78, 6, 62]) at(c, x, -3, () => cel(c, P('M-17 5 C-20 -9 -10 -15 0 -15 C11 -15 20 -9 17 5Z'), f.snout, f.snoutS, -3, -3, 5));
  at(c, -36, -47, () => { c.scale(0.5, 0.5); drawHead(c, f, p, p.topper, null); }, p.tilt);
}

/** Ein Kleidungsstück ohne Capybara, für Laden und Schrank. */
export function drawWear(c, item) {
  if (item.icon) return item.icon(c);
  if (item.slot !== 'body') item.draw(c, 0.6);
  if (item.slot !== 'body' && !item.worn) return;
  const f = { base: '#fff3df', shade: '#ead7b8', snout: '#fff3df' };
  cel(c, BODY, f.base, f.shade, -12, -6, 0);
  if (item.cloth) inside(c, BODY, () => item.cloth(c));
  line(c, BODY, 5.5);
  item.over?.(c); item.front?.(c); item.straps?.(c);
  if (item.sleeve) for (const s of [-1, 1]) arm(c, f, s, -0.44, item.sleeve);
}
