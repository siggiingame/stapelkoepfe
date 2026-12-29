// Ansagen und Töne.
let ctx = null; const on = { voice: true, sound: true };
export const setSound = s => { on.voice = s.voice; on.sound = s.sound; };
/** iPhone und iPad erlauben Ton erst nach einem vollständigen Fingertipp. */
export function unlock() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); } catch { /* ohne Ton */ }
  if (!unlock.done && window.speechSynthesis) { unlock.done = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); speechSynthesis.getVoices(); }
}
let current = null; // festhalten, sonst verstummt Safari mitten im Satz
/** Sagt etwas an. after: erst ausreden lassen, statt die laufende Ansage abzubrechen. */
export function say(text, after = false) {
  const s = window.speechSynthesis; if (!on.voice || !text || !s) return;
  const u = new SpeechSynthesisUtterance(text); u.lang = 'de-DE'; u.rate = 1.05; const v = s.getVoices().find(x => x.lang.startsWith('de')); if (v) u.voice = v; current = u;
  if (s.paused) s.resume(); if (!after && (s.speaking || s.pending)) { s.cancel(); setTimeout(() => { if (current === u) s.speak(u); }, 70); } else s.speak(u); // Safari verschluckt Sätze direkt nach dem Abbrechen
}
/** Ein Pfeil in Worten. */
export const spoken = d => !d.n ? 'Daneben' : d.n === 25 ? (d.m === 2 ? 'Bull' : '25') : `${['', '', 'Doppel ', 'Triple '][d.m]}${d.n}`;
export function tone(kind) {
  if (!on.sound || !ctx) return;
  const notes = { hit: [[660, 0, 0.09]], good: [[660, 0, 0.1], [990, 0.09, 0.16]], bust: [[220, 0, 0.18], [160, 0.16, 0.28]], win: [[523, 0, 0.16], [659, 0.14, 0.16], [784, 0.28, 0.16], [1047, 0.42, 0.4]] }[kind];
  for (const [f, at, len] of notes) { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.25, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.05); }
}
