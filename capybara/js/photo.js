// Fotomodus: ein Bild vom Capy mit Pose, Rahmen und Hintergrund, und ein kurzer Verwandlungsclip.
// Speichern geht über das Teilen-Menü des Handys. Kann das Gerät keine Videos aufnehmen,
// gibt es statt des Clips einen Fotostreifen mit vier Bildern.

import { INK, E, R, P, flat, line, at, starPath, HEART, ink } from './pen.js';
import { drawCapy } from './capy.js';
import { h, sheet, close, toast } from './ui.js';
import * as T from './thumbs.js';
import * as S from './state.js';
import { FORMS } from './forms.js';
import { play } from './sound.js';
import { PLACES } from './rooms.js';

export const POSES = {
  laecheln: { name: 'Lächeln', pose: { open: 0.3 } },
  winken: { name: 'Winken', pose: { eyes: 'happy', open: 0.5, armR: -2.5 } },
  jubeln: { name: 'Jubeln', pose: { eyes: 'star', open: 0.7, armL: -2.6, armR: -2.6, hop: 14 } },
  verliebt: { name: 'Verliebt', pose: { eyes: 'heart', open: 0.2, tilt: 0.12, blush: 1 } },
  frech: { name: 'Frech', pose: { eyes: 'squeeze', mouth: 'smile', open: 0.4, tilt: -0.1, lookX: 0.6 } },
  schlafen: { name: 'Schlafen', pose: { lid: 1, eyes: 'closed', tilt: 0.16 } },
};
export const FRAMES = {
  keiner: { name: 'Ohne' },
  herzen: { name: 'Herzen' },
  sterne: { name: 'Sterne' },
  polaroid: { name: 'Sofortbild' },
};
const W = 360, H = 450;

/** Malt das ganze Foto. look ist das Capy, wie es gezeichnet wird. */
export function paintPhoto(c, look, { pose = 'laecheln', frame = 'keiner', place = 'wiese', t = 0, name = '' } = {}) {
  c.save(); c.clearRect(0, 0, W, H);
  const bg = T.placeThumb(place, W, H); c.drawImage(bg, 0, 0, W, H);
  at(c, W / 2, H - 46, () => { c.scale(0.66, 0.66); flat(c, E(0, 0, 150, 26), INK, 0.18); drawCapy(c, look, { ...POSES[pose].pose, t }); });
  decorate(c, frame, t, name);
  c.restore();
}

function decorate(c, frame, t, name) {
  if (frame === 'herzen') for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; at(c, W / 2 + Math.cos(a) * 168, H / 2 + Math.sin(a) * 214, () => ink(c, P(HEART), i % 2 ? '#ff6b8b' : '#ffa3b8', 2.5), 0, 1.3 + 0.2 * Math.sin(t * 3 + i)); }
  if (frame === 'sterne') for (let i = 0; i < 14; i++) at(c, (i * 97) % W, 24 + ((i * 61) % 150), () => ink(c, starPath(8 + (i % 3) * 4, 0.45), i % 2 ? '#ffd23f' : '#fff3a0', 2.5), Math.sin(t * 2 + i) * 0.3);
  if (frame === 'polaroid') { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, 14); c.fillRect(0, 0, 14, H); c.fillRect(W - 14, 0, 14, H); c.fillRect(0, H - 64, W, 64); line(c, R(14, 14, W - 28, H - 78, 2), 3, '#d8c8a8'); }
  if (name) { const y = frame === 'polaroid' ? H - 24 : H - 16; c.font = '400 28px "Lilita One", sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = frame === 'polaroid' ? '#fffaf0' : INK; c.fillStyle = frame === 'polaroid' ? INK : '#fffaf0'; c.strokeText(name, W / 2, y); c.fillText(name, W / 2, y); }
  line(c, R(1.5, 1.5, W - 3, H - 3, 18), 3, INK);
}

/**
 * Der Verwandlungsclip, drei Sekunden: erst ohne Kleidung, dann ein Dreher und ein Blitz,
 * dann im Outfit mit Glitzer. f läuft von 0 bis 1.
 */
export function paintClip(c, capy, f, place) {
  const plain = { fur: capy.fur, genes: capy.genes, outfit: {} }, dressed = { fur: capy.fur, genes: capy.genes, form: capy.form, hero: capy.hero, outfit: capy.outfit };
  const spin = f > 0.3 && f < 0.55 ? (f - 0.3) / 0.25 : 0, after = f >= 0.42;
  c.save(); c.clearRect(0, 0, W, H); c.drawImage(T.placeThumb(place, W, H), 0, 0, W, H);
  at(c, W / 2, H - 46, () => {
    c.scale(0.66, 0.66); flat(c, E(0, 0, 150, 26), INK, 0.18);
    if (spin) c.scale(Math.cos(spin * Math.PI * 4) || 0.01, 1);
    drawCapy(c, after ? dressed : plain, after ? { eyes: 'star', open: 0.7, armL: -2.6, armR: -2.6, hop: 10 * Math.abs(Math.sin(f * 20)), t: f * 3 } : { open: 0.3, t: f * 3 });
  });
  if (after) for (let i = 0; i < 16; i++) { const k = (f - 0.42) / 0.58, a = i / 16 * Math.PI * 2 + k * 2, r = 60 + k * 150; at(c, W / 2 + Math.cos(a) * r, H * 0.55 + Math.sin(a) * r * 0.8, () => flat(c, starPath(9 * (1 - k * 0.5), 0.45), i % 2 ? '#ffd23f' : '#ffffff', 1 - k * 0.6)); }
  const flash = Math.max(0, 1 - Math.abs(f - 0.43) / 0.07); if (flash) { c.fillStyle = `rgba(255,255,255,${flash})`; c.fillRect(0, 0, W, H); }
  if (f > 0.5) { const s = Math.min(1, (f - 0.5) * 6); c.font = `400 ${Math.round(40 * s)}px "Lilita One", sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 8; c.strokeStyle = INK; c.fillStyle = '#ffd23f'; c.strokeText('Verwandlung!', W / 2, 62); c.fillText('Verwandlung!', W / 2, 62); }
  c.font = '400 26px "Lilita One", sans-serif'; c.textAlign = 'center'; c.lineWidth = 7; c.strokeStyle = INK; c.fillStyle = '#fffaf0'; c.strokeText(capy.name, W / 2, H - 16); c.fillText(capy.name, W / 2, H - 16);
  line(c, R(1.5, 1.5, W - 3, H - 3, 18), 3, INK);
  c.restore();
}

/** Welche Videoart das Gerät aufnehmen kann, oder null. iPhones können mp4, andere oft webm. */
export function clipType() {
  const M = window.MediaRecorder; if (!M || !HTMLCanvasElement.prototype.captureStream) return null;
  return ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => M.isTypeSupported?.(t)) || null;
}

/** Nimmt den Clip auf. Liefert eine Datei oder null. */
export async function recordClip(capy, place, secs = 3) {
  const type = clipType(); if (!type) return null;
  const k = document.createElement('canvas'); k.width = W * 2; k.height = H * 2; const c = k.getContext('2d'); c.scale(2, 2);
  const rec = new MediaRecorder(k.captureStream(30), { mimeType: type, videoBitsPerSecond: 2_500_000 }), parts = [];
  rec.ondataavailable = e => e.data.size && parts.push(e.data);
  const done = new Promise(ok => { rec.onstop = ok; });
  paintClip(c, capy, 0, place); rec.start(200);
  const t0 = performance.now();
  await new Promise(ok => { const step = () => { const f = (performance.now() - t0) / (secs * 1000); paintClip(c, capy, Math.min(1, f), place); if (f < 1.08) requestAnimationFrame(step); else ok(); }; requestAnimationFrame(step); });
  rec.stop(); await done;
  const blob = new Blob(parts, { type: type.split(';')[0] }); if (!blob.size) return null;
  return new File([blob], `capybande-${safe(capy.name)}.${type.includes('mp4') ? 'mp4' : 'webm'}`, { type: blob.type });
}

/** Ersatz ohne Video: vier Bilder des Clips nebeneinander. */
export function stripImage(capy, place) {
  const k = document.createElement('canvas'), z = 0.5; k.width = W * 4 * z * 2; k.height = H * z * 2; const c = k.getContext('2d'); c.scale(2 * z, 2 * z);
  [0.1, 0.38, 0.6, 0.95].forEach((f, i) => { c.save(); c.translate(i * W, 0); paintClip(c, capy, f, place); c.restore(); });
  return k;
}

const safe = s => String(s).normalize('NFKD').replace(/[^\w-]+/g, '').slice(0, 24) || 'capy';
export const toFile = (k, name) => new Promise(ok => k.toBlob(b => ok(b ? new File([b], `${name}.png`, { type: 'image/png' }) : null), 'image/png'));

/** Teilt oder speichert eine Datei. Gibt zurück, was geklappt hat. */
export async function keep(file) {
  if (!file) return 'nichts';
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Capybande' }); return 'geteilt'; } catch (e) { if (e.name === 'AbortError') return 'abgebrochen'; } }
  const url = URL.createObjectURL(file), a = h('a', { href: url, download: file.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return 'geladen';
}

export function photoSheet(app) {
  const s = app.s, c = S.active(s); if (!c) return;
  const look = { fur: c.fur, genes: c.genes, form: c.form, hero: c.hero, outfit: c.outfit };
  const st = { pose: 'laecheln', frame: 'keiner', place: s.place || 'wiese' };
  const k = document.createElement('canvas'); k.width = W * 2; k.height = H * 2; k.className = 'photo'; k.setAttribute('role', 'img'); k.setAttribute('aria-label', `Foto von ${c.name}`);
  const g = k.getContext('2d'); g.scale(2, 2);
  let t = 0, last = performance.now();
  const loop = now => { if (!k.isConnected && t > 1) return; t += (now - last) / 1000; last = now; paintPhoto(g, look, { ...st, t, name: c.name }); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  const chips = (list, key) => h('div', { class: 'chips', role: 'group' }, Object.entries(list).map(([id, v]) => h('button', { class: 'chip', 'aria-pressed': String(st[key] === id), onclick: e => { play('tap'); st[key] = id; for (const b of e.currentTarget.parentNode.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); } }, v.name)));
  const places = Object.keys(PLACES).filter(id => s.places?.[id]);
  const busy = (b, on) => { b.disabled = on; b.classList.toggle('busy', on); };
  const shot = h('button', { class: 'btn green', onclick: async e => { const b = e.currentTarget; busy(b, true); play('click'); const r = await keep(await toFile(k, `capybande-${safe(c.name)}`)); busy(b, false); if (r === 'geladen') toast('Das Foto ist gespeichert.', 'star'); } }, 'Foto speichern');
  const clip = h('button', { class: 'btn', onclick: async e => {
    const b = e.currentTarget; busy(b, true); play('whoosh');
    const file = await recordClip(c, st.place).catch(() => null);
    const r = file ? await keep(file) : await keep(await toFile(stripImage(c, st.place), `capybande-${safe(c.name)}-streifen`));
    busy(b, false); if (r === 'geladen') toast(file ? 'Der Clip ist gespeichert.' : 'Dein Gerät kann keine Videos aufnehmen. Du bekommst einen Fotostreifen.', 'star', 3200);
  } }, clipType() ? 'Verwandlungsclip' : 'Fotostreifen');
  const form = FORMS[c.form];
  sheet('Fotomodus', h('div', { class: 'photobox' }, k, h('div', { class: 'photoside' },
    form && h('p', { class: 'note', text: `${c.name} ist ein ${form.name}.` }),
    h('h3', { text: 'Pose' }), chips(POSES, 'pose'),
    h('h3', { text: 'Rahmen' }), chips(FRAMES, 'frame'),
    places.length > 1 && h('h3', { text: 'Ort' }), places.length > 1 && chips(Object.fromEntries(places.map(id => [id, { name: PLACES[id]?.name || id }])), 'place'),
    h('div', { class: 'row' }, shot, clip),
    h('h3', { text: 'Teilen' }), h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: async e => { const b = e.currentTarget; busy(b, true); play('whoosh'); const { shareGrow } = await import('./share.js'); const r = await shareGrow(s, c).catch(() => null); busy(b, false); if (r?.r === 'geladen') toast(r.video ? 'Der Clip ist gespeichert.' : 'Dein Gerät kann keine Videos aufnehmen. Du bekommst ein Bild.', 'star', 3200); } }, 'Zusammen groß geworden'),
      h('button', { class: 'btn pale', onclick: async e => { const b = e.currentTarget; busy(b, true); play('click'); const { shareYear } = await import('./share.js'); const r = await shareYear(s).catch(() => null); busy(b, false); if (r === 'geladen') toast('Dein Jahresrückblick ist gespeichert.', 'star'); } }, 'Jahresrückblick')),
    h('p', { class: 'note', text: 'Über das Teilen-Menü kannst du Bild oder Clip in deinen Fotos sichern oder an Freunde schicken.' }))));
}
