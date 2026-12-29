// Ansagen und Töne. Beides läuft über denselben Weg (Web Audio) mit fertigen Aufnahmen: Die eingebaute
// Vorlesestimme bleibt in Apps auf dem Home-Bildschirm oft stumm.

import { VOICES } from './clips.js';

const FIRST = Object.keys(VOICES)[0], STORE = 'dartstimmen'; // nicht mit „dartblick-“ am Anfang, sonst räumt sw.js es weg
export const voices = Object.entries(VOICES).map(([id, v]) => [id, v.name]);
let ctx = null, wanted = FIRST; const loaded = {}; let playing = [], free = 0; const on = { voice: 'all', sound: true };
export const setSound = s => { on.voice = s.voice; on.sound = s.sound; setVoice(s.who); };
export const voiceNow = () => wanted;
export function setVoice(id) { wanted = VOICES[id] ? id : FIRST; if (ctx) load(wanted); }

/** iPhone, iPad und Fernseher erlauben Ton erst nach einem vollständigen Tippen. */
export function unlock() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback'; // auch bei Stummschaltung hörbar
    ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume();
    load(wanted);
  } catch { /* ohne Ton */ }
}
/** Die Tondatei bleibt nach dem ersten Laden auf dem Gerät. Nur gewählte Stimmen werden geholt. */
async function bytes(id) {
  const url = new URL(`../audio/${VOICES[id].file}`, import.meta.url).href, box = await globalThis.caches?.open(STORE).catch(() => null), saved = await box?.match(url); if (saved) return saved.arrayBuffer();
  const r = await fetch(url); if (!r.ok) throw new Error('Stimme fehlt');
  if (box) try { for (const old of await box.keys()) if (old.url.split('?')[0] === url.split('?')[0]) await box.delete(old); await box.put(url, r.clone()); } catch { /* Speicher voll */ }
  return r.arrayBuffer();
}
/** Die alte Rückruf-Form von decodeAudioData versteht jedes Gerät. Entpackt bleibt nur eine Stimme im Speicher. */
function load(id) {
  if (!loaded[id]) { for (const k in loaded) delete loaded[k]; loaded[id] = bytes(id).then(b => new Promise((ok, no) => { ctx.decodeAudioData(b, ok, no); })).catch(() => { delete loaded[id]; return null; }); }
  return loaded[id];
}

/** Zerlegt Wörter und Zahlen in vorhandene Aufnahmen. „t20“ und „d16“ gibt es bei manchen Stimmen am Stück. */
export function parts(word, id = wanted) {
  const C = VOICES[id].clips; if (C[word]) return [String(word)];
  if (typeof word === 'number') return word > 100 && word < 200 ? ['100', ...parts(word - 100, id)] : [...String(word)];
  const m = /^([dt])(\d+)$/.exec(word); return m ? [m[1] === 'd' ? 'doppel' : 'triple', m[2]] : [];
}
/** Ein Pfeil in Worten. */
export const spoken = d => !d.n ? ['daneben'] : d.n === 25 ? (d.m === 2 ? ['bull'] : [25]) : [d.m === 1 ? d.n : `${'xsdt'[d.m]}${d.n}`];

/** Spielt Wörter und Zahlen nacheinander. '|' ist eine Pause. after: erst ausreden lassen, statt abzubrechen. */
export async function say(words, after = false, id = wanted) {
  if (!words.length || !ctx) return false; const asked = performance.now();
  if (ctx.state !== 'running') await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, 400))]).catch(() => {});
  if (!VOICES[id]) id = wanted; const voice = await load(id), CLIPS = VOICES[id].clips; if (!voice || ctx.state !== 'running' || performance.now() - asked > 4000) return false;
  const now = ctx.currentTime; if (!after) { for (const [s, g] of playing) { g.gain.setTargetAtTime(0, now, 0.01); s.stop(now + 0.06); } playing = []; free = 0; }
  let t = Math.max(now + 0.05, free);
  for (const w of words.flatMap(w => w === '|' ? [w] : parts(w, id))) {
    if (w === '|') { t += 0.16; continue; } const c = CLIPS[w];
    // Ringsum etwas Luft: Jedes Gerät entpackt MP3 um ein paar Millisekunden versetzt.
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = voice; g.gain.value = 1.5; s.connect(g).connect(ctx.destination); s.start(t, c[0] - 0.05, c[1] + 0.1); t += c[1] + 0.05;
    const entry = [s, g]; playing.push(entry); s.onended = () => { playing = playing.filter(p => p !== entry); };
  }
  free = t + 0.12; return true;
}
export function tone(kind) {
  if (!on.sound || !ctx) return;
  const notes = { hit: [[660, 0, 0.09]], good: [[660, 0, 0.1], [990, 0.09, 0.16]], bust: [[220, 0, 0.18], [160, 0.16, 0.28]], win: [[523, 0, 0.16], [659, 0.14, 0.16], [784, 0.28, 0.16], [1047, 0.42, 0.4]] }[kind];
  for (const [f, at, len] of notes) { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.25, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.05); }
}
