// Ansagen und Töne. Beides läuft über denselben Weg (Web Audio) mit fertigen Aufnahmen: Die eingebaute
// Vorlesestimme bleibt in Apps auf dem Home-Bildschirm oft stumm.

import { CLIPS } from './clips.js';

let ctx = null, voice = null, loading = null, playing = [], free = 0; const on = { voice: 'all', sound: true };
export const setSound = s => { on.voice = s.voice; on.sound = s.sound; };

/** iPhone, iPad und Fernseher erlauben Ton erst nach einem vollständigen Tippen. */
export function unlock() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback'; // auch bei Stummschaltung hörbar
    ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume();
    load();
  } catch { /* ohne Ton */ }
}
/** Die alte Rückruf-Form von decodeAudioData versteht jedes Gerät. */
function load() {
  return loading ??= fetch(new URL('../audio/ansage.mp3', import.meta.url)).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => { ctx.decodeAudioData(b, ok, no); })).then(b => { voice = b; return b; }).catch(() => { loading = null; return null; });
}

/** Zahl in vorhandene Aufnahmen zerlegen. */
export const number = n => CLIPS[n] ? [n] : n > 100 && n < 200 ? [100, ...number(n - 100)] : [...String(n)].map(Number);
/** Ein Pfeil in Worten. */
export const spoken = d => !d.n ? ['daneben'] : d.n === 25 ? (d.m === 2 ? ['bull'] : [25]) : [...[[], [], ['doppel'], ['triple']][d.m], d.n];

/** Spielt Wörter und Zahlen nacheinander. '|' ist eine Pause. after: erst ausreden lassen, statt abzubrechen. */
export async function say(words, after = false) {
  if (!words.length || !ctx) return false; const asked = performance.now();
  if (ctx.state !== 'running') await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, 400))]).catch(() => {});
  if (!voice) await load(); if (!voice || ctx.state !== 'running' || performance.now() - asked > 4000) return false;
  const now = ctx.currentTime; if (!after) { for (const [s, g] of playing) { g.gain.setTargetAtTime(0, now, 0.01); s.stop(now + 0.06); } playing = []; free = 0; }
  let t = Math.max(now + 0.05, free);
  for (const w of words.flatMap(w => typeof w === 'number' ? number(w) : [w])) {
    if (w === '|') { t += 0.16; continue; } const c = CLIPS[w]; if (!c) continue;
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
