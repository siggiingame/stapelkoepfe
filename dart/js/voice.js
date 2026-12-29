// Ansagen und Töne.
let ctx = null; const on = { voice: true, sound: true };
export const setSound = s => { on.voice = s.voice; on.sound = s.sound; };
/** iPhone und iPad erlauben Ton erst nach einem Fingertipp. */
export function unlock() {
  try { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); } catch { /* ohne Ton */ }
  if (!unlock.done && window.speechSynthesis) { unlock.done = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); }
}
export function say(text) {
  if (!on.voice || !text || !window.speechSynthesis) return; speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = 'de-DE'; u.rate = 1.05; const v = speechSynthesis.getVoices().find(x => x.lang.startsWith('de')); if (v) u.voice = v; speechSynthesis.speak(u);
}
export function tone(kind) {
  if (!on.sound || !ctx) return;
  const notes = { hit: [[660, 0, 0.09]], good: [[660, 0, 0.1], [990, 0.09, 0.16]], bust: [[220, 0, 0.18], [160, 0.16, 0.28]], win: [[523, 0, 0.16], [659, 0.14, 0.16], [784, 0.28, 0.16], [1047, 0.42, 0.4]] }[kind];
  for (const [f, at, len] of notes) { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.25, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.05); }
}
