// Teilen: der Clip „Zusammen groß geworden“ und der Jahresrückblick als Bild.
// Beides entsteht nur auf dem Gerät. Gespeichert oder verschickt wird über das Teilen-Menü.

import { INK, E, R, P, flat, line, at, starPath, HEART, ink } from './pen.js';
import { drawCapy } from './capy.js';
import * as T from './thumbs.js';
import * as S from './state.js';
import { clipType, keep, toFile } from './photo.js';
import { WEAR } from './wear.js';
import { QUATSCH } from './quatsch.js';

const W = 360, H = 480;
const title = (c, text, x, y, size, fill = '#ffd23f') => { c.font = `400 ${size}px "Lilita One", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.lineWidth = size / 5; c.strokeStyle = INK; c.fillStyle = fill; c.strokeText(text, x, y); c.fillText(text, x, y); };
const plain = (c, text, x, y, size, fill = INK, weight = 800) => { c.font = `${weight} ${size}px Nunito, sans-serif`; c.textAlign = 'center'; c.fillStyle = fill; c.fillText(text, x, y); };
const days = (a, b) => Math.max(1, Math.round((b - a) / 864e5));
const dateText = t => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });

/** Ein Bild des Clips: f läuft von 0 bis 1. Das Capy wächst vom Baby bis heute, die Tage zählen hoch. */
export function paintGrow(c, capy, player, f, place, now) {
  const grown = S.growth(capy).scale, k = Math.min(1, f / 0.7), ease = 1 - Math.pow(1 - k, 3), z = 0.8 + (grown - 0.8) * ease, d = Math.round(days(capy.born, now) * ease);
  c.save(); c.clearRect(0, 0, W, H); c.drawImage(T.placeThumb(place, W, H), 0, 0, W, H); c.fillStyle = 'rgba(255,250,240,.25)'; c.fillRect(0, 0, W, H);
  title(c, 'Zusammen', W / 2, 52, 34); title(c, 'groß geworden', W / 2, 90, 34);
  const look = { fur: capy.fur, genes: capy.genes, form: f > 0.75 ? capy.form : undefined, hero: capy.hero, outfit: f > 0.75 ? capy.outfit : {} };
  at(c, W / 2, H - 70, () => { c.scale(0.62 * z, 0.62 * z); flat(c, E(0, 0, 150, 26), INK, 0.18); drawCapy(c, look, f > 0.75 ? { eyes: 'heart', open: 0.6, armL: -2.4, armR: -2.4, hop: 8 * Math.abs(Math.sin(f * 30)), t: f * 4 } : { eyes: 'happy', open: 0.3, t: f * 4 }); });
  for (let i = 0; i < 6; i++) { const a = f * 3 + i, x = W / 2 + Math.cos(a) * 140, y = 220 + Math.sin(a * 1.3) * 60; at(c, x, y, () => flat(c, P(HEART), '#ff8fb4', 0.8), 0, 1.4); }
  c.fillStyle = 'rgba(255,250,240,.92)'; c.fill(R(40, 108, W - 80, 64, 18)); line(c, R(40, 108, W - 80, 64, 18), 3, INK);
  plain(c, `${capy.name} und ${player}`, W / 2, 134, 18); plain(c, `${d} ${d === 1 ? 'Tag' : 'Tage'} zusammen`, W / 2, 160, 16, '#7a5a40', 700);
  if (f > 0.8) { const s = Math.min(1, (f - 0.8) * 8); c.globalAlpha = s; plain(c, `seit ${dateText(capy.born)}`, W / 2, H - 22, 15, '#fffaf0'); c.globalAlpha = 1; }
  line(c, R(1.5, 1.5, W - 3, H - 3, 18), 3, INK); c.restore();
}

async function record(paint, secs, name) {
  const type = clipType(); if (!type) return null;
  const k = document.createElement('canvas'); k.width = W * 2; k.height = H * 2; const c = k.getContext('2d'); c.scale(2, 2);
  const rec = new MediaRecorder(k.captureStream(30), { mimeType: type, videoBitsPerSecond: 2_500_000 }), parts = [];
  rec.ondataavailable = e => e.data.size && parts.push(e.data); const done = new Promise(ok => { rec.onstop = ok; });
  paint(c, 0); rec.start(200); const t0 = performance.now();
  await new Promise(ok => { const step = () => { const f = (performance.now() - t0) / (secs * 1000); paint(c, Math.min(1, f)); if (f < 1.1) requestAnimationFrame(step); else ok(); }; requestAnimationFrame(step); });
  rec.stop(); await done; const blob = new Blob(parts, { type: type.split(';')[0] }); if (!blob.size) return null;
  return new File([blob], `${name}.${type.includes('mp4') ? 'mp4' : 'webm'}`, { type: blob.type });
}

/** Clip „Zusammen groß geworden“. Ohne Videoaufnahme gibt es ein Bild vom Ende. Liefert, was passiert ist. */
export async function shareGrow(s, capy) {
  const now = Date.now(), paint = (c, f) => paintGrow(c, capy, s.player, f, s.place || 'wiese', now);
  const file = await record(paint, 4.5, 'capybande-gross-geworden').catch(() => null);
  if (file) return { r: await keep(file), video: true };
  const k = document.createElement('canvas'); k.width = W * 2; k.height = H * 2; const c = k.getContext('2d'); c.scale(2, 2); paint(c, 1);
  return { r: await keep(await toFile(k, 'capybande-gross-geworden')), video: false };
}

/** Zahlen für den Jahresrückblick. */
export function yearStats(s, now) {
  const all = S.everyone(s), fav = [...all].sort((a, b) => b.love - a.love)[0];
  return {
    year: new Date(now).getFullYear(), days: days(s.started, now), player: s.player,
    rows: [
      ['Tage dabei', days(s.started, now)], ['Spiele gespielt', s.plays], ['Rekorde', Object.values(s.best).filter(n => n > 0).length],
      ['Capys in der Bande', all.length], ['Felle', Object.keys(s.furs).length], ['Kleidung', Object.keys(s.wear).filter(id => WEAR[id]).length],
      ['Mal gebadet', s.stats?.bath || 0], ['Mal gefüttert', s.stats?.feed || 0], ['Quatsch-Besuche', Object.values(s.quatsch?.got || {}).reduce((a, b) => a + b, 0)],
    ],
    fav, band: s.capys.slice(0, 5),
  };
}

/** Jahresrückblick als Bild im Hochformat. */
export function yearCard(s, now = Date.now()) {
  const y = yearStats(s, now), k = document.createElement('canvas'), Wc = 540, Hc = 860; k.width = Wc * 2; k.height = Hc * 2; const c = k.getContext('2d'); c.scale(2, 2);
  const g = c.createLinearGradient(0, 0, 0, Hc); g.addColorStop(0, '#ffe08a'); g.addColorStop(1, '#ffc2d8'); c.fillStyle = g; c.fillRect(0, 0, Wc, Hc);
  for (let i = 0; i < 26; i++) at(c, (i * 97) % Wc, (i * 61) % Hc, () => flat(c, starPath(6 + (i % 3) * 3, 0.45), '#ffffff', 0.5), i);
  title(c, `Mein Capybande-Jahr`, Wc / 2, 64, 40); title(c, String(y.year), Wc / 2, 128, 50, '#ffffff'); plain(c, y.player, Wc / 2, 164, 20, '#7a5a40');
  y.rows.forEach(([label, n], i) => { const col = i % 3, row = Math.floor(i / 3), x = 30 + col * 165, yy = 190 + row * 108;
    c.fillStyle = 'rgba(255,250,240,.92)'; c.fill(R(x, yy, 150, 92, 18)); line(c, R(x, yy, 150, 92, 18), 3, INK);
    title(c, String(n), x + 75, yy + 50, 34, '#ffd23f'); plain(c, label, x + 75, yy + 78, 14, INK, 700); });
  if (y.fav) { plain(c, `Am meisten lieb gehabt: ${y.fav.name}`, Wc / 2, 548, 18); }
  const n = y.band.length; y.band.forEach((cp, i) => at(c, Wc / 2 + (i - (n - 1) / 2) * Math.min(140, 480 / n), Hc - 44, () => { c.scale(0.56, 0.56); flat(c, E(0, 0, 140, 24), INK, 0.18); drawCapy(c, { fur: cp.fur, genes: cp.genes, form: cp.form, hero: cp.hero, outfit: cp.outfit }, { eyes: 'happy', open: 0.4, armL: -2.4, armR: -2.4 }); }));
  line(c, R(2, 2, Wc - 4, Hc - 4, 24), 4, INK); return k;
}
export async function shareYear(s) { return keep(await toFile(yearCard(s), `capybande-jahr-${new Date().getFullYear()}`)); }
export { W as GROW_W, H as GROW_H };
