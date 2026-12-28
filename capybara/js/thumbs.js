// Kleine Vorschaubilder. Jedes Teil wird einmal groß gemalt, zugeschnitten und passend eingesetzt.

import { FOOD } from './food.js';
import { WEAR } from './wear.js';
import { ROOMS } from './rooms.js';
import { drawCapy, drawWear } from './capy.js';

const dpr = () => Math.min(3, window.devicePixelRatio || 1);

export function canvas(w, h = w, draw) {
  const k = document.createElement('canvas'), d = dpr(); k.width = Math.round(w * d); k.height = Math.round(h * d); k.style.width = `${w}px`; k.style.height = `${h}px`; k.setAttribute('aria-hidden', 'true');
  const c = k.getContext('2d'); c.scale(d, d); draw?.(c, w, h); return k;
}

const boxes = new Map();
/** Sucht den tatsächlich bemalten Bereich eines Kleidungsstücks. */
function bounds(id) {
  if (boxes.has(id)) return boxes.get(id);
  const k = document.createElement('canvas'), n = 130, s = 0.25; k.width = k.height = n; const c = k.getContext('2d', { willReadFrequently: true });
  c.translate(n / 2, n * 0.82); c.scale(s, s); drawWear(c, WEAR[id]);
  const d = c.getImageData(0, 0, n, n).data; let l = n, r = 0, t = n, b = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 24) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
  const q = l > r ? { x: -50, y: -50, w: 100, h: 100 } : { x: (l - n / 2) / s, y: (t - n * 0.82) / s, w: (r - l + 1) / s, h: (b - t + 1) / s };
  boxes.set(id, q); return q;
}
export function wearThumb(id, w, h = w) {
  return canvas(w, h, c => { const b = bounds(id), pad = 5, z = Math.min((w - pad * 2) / b.w, (h - pad * 2) / b.h, 0.62); c.translate(w / 2, h / 2); c.scale(z, z); c.translate(-(b.x + b.w / 2), -(b.y + b.h / 2)); drawWear(c, WEAR[id]); });
}
export const foodThumb = (id, w) => canvas(w, w, c => { c.translate(w / 2, w / 2); c.scale(w / 112, w / 112); FOOD[id].draw(c); });

/** Brustbild eines Capybaras. */
export function portrait(k, capy, w, pose) {
  const d = dpr(), n = Math.round(w * d); if (k.width !== n) k.width = k.height = n; k.style.width = k.style.height = `${w}px`;
  const c = k.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, w); c.translate(w / 2, w * 0.98); const z = w / 300; c.scale(z, z); c.translate(0, 118); drawCapy(c, capy, pose); return k;
}
/** Ganzes Capybara. */
export function figure(k, capy, w, h, pose, zoom = 1) {
  const d = dpr(), a = Math.round(w * d), b = Math.round(h * d); if (k.width !== a || k.height !== b) { k.width = a; k.height = b; k.style.width = `${w}px`; k.style.height = `${h}px`; }
  const c = k.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); c.translate(w / 2, h - 8); const z = Math.min(w / 300, h / 470) * zoom; c.scale(z, z); drawCapy(c, capy, pose); return k;
}
export const placeThumb = (id, w, h, part = 'day') => canvas(w, h, c => { const z = w / 430, y = h + 205 * z; c.translate(w / 2, y); c.scale(z, z); ROOMS.wiese.back(c, { l: -215, r: 215, t: -y / z, b: -190 }, { part, place: id }); });
