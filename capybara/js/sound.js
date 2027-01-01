// Töne und Musik. Fast alles wird im Gerät erzeugt. Nur drei kurze Capy-Laute und der Würfel liegen als Dateien in audio/
// (erzeugt mit ElevenLabs). Fehlen sie, quiekt das Capy mit erzeugten Tönen.

let ac = null, out, fxBus, musicBus, noiseBuf, timer = 0, shower = null;
const want = { sound: true, music: true, voice: true };
let mode = 'home';

/** Muss aus einer Berührung heraus gerufen werden, sonst bleibt das iPhone stumm. */
export function wakeAudio() {
  try {
    if (!ac) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // eigene Musik läuft weiter, Stummschalter gilt
      ac = new A(); build(ac, ac.destination); loadVoices();
    }
    if (ac.state !== 'running') ac.resume?.().catch(() => {});
    if (want.music) startMusic();
  } catch { /* ohne Ton geht es auch */ }
}
function build(ctx, dest) {
  out = ctx.createDynamicsCompressor(); out.threshold.value = -10; out.knee.value = 8; out.ratio.value = 14; out.attack.value = 0.002; const end = ctx.createGain(); end.gain.value = 0.82; out.connect(end).connect(dest);
  fxBus = ctx.createGain(); fxBus.gain.value = 2; fxBus.connect(out);
  musicBus = ctx.createGain(); musicBus.gain.value = 0.0001; musicBus.connect(out);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
export function setVoice(on) { want.voice = on; }
export function setSound(on) { want.sound = on; if (!on) showerSound(false); }
export function setMusic(on) { want.music = on; if (on) startMusic(); else stopMusic(); }
export function audioSleep(hidden) { if (!ac) return; if (hidden) { stopMusic(); showerSound(false); ac.suspend?.().catch(() => {}); } else { ac.resume?.().catch(() => {}); if (want.music) startMusic(); } }

function tone(f, dur, { type = 'triangle', vol = 0.12, at = 0, to = 0, bus = fxBus, attack = 0.006, vib = 0 } = {}) {
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  if (vib) { const l = ac.createOscillator(), q = ac.createGain(); l.frequency.value = 22; q.gain.value = vib; l.connect(q).connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.03);
}
function hiss(dur, { vol = 0.12, at = 0, f = 1200, to = 0, q = 1, type = 'bandpass', attack = 0.005 } = {}) {
  const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b).connect(g).connect(fxBus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03);
}
const r = (a, b) => a + Math.random() * (b - a);

const FX = {
  tap: () => tone(560, 0.05, { vol: 0.07, to: 700 }),
  pop: () => tone(r(320, 420), 0.09, { type: 'sine', vol: 0.2, to: r(760, 900) }),
  bubble: () => tone(r(420, 700), 0.07, { type: 'sine', vol: 0.09, to: r(900, 1500) }),
  munch: () => { hiss(0.07, { vol: 0.28, f: r(800, 1100), q: 1.4 }); hiss(0.06, { vol: 0.2, f: 1700, at: 0.07, q: 1.2 }); tone(170, 0.06, { vol: 0.12, to: 110 }); },
  gulp: () => { tone(420, 0.15, { type: 'sine', vol: 0.22, to: 150 }); tone(300, 0.1, { type: 'sine', vol: 0.12, to: 520, at: 0.15 }); },
  slurp: () => { for (let i = 0; i < 5; i++) hiss(0.08, { vol: 0.2, f: r(1300, 2300), to: r(700, 1200), at: i * 0.1, q: 3 }); },
  coin: () => { tone(988, 0.08, { type: 'square', vol: 0.07 }); tone(1319, 0.26, { type: 'square', vol: 0.07, at: 0.07 }); },
  buy: () => { tone(784, 0.08, { vol: 0.12 }); tone(1047, 0.1, { vol: 0.12, at: 0.08 }); tone(1568, 0.24, { vol: 0.1, at: 0.16 }); },
  squeak: (p = 1) => { const f = r(1050, 1300) * p; tone(f, 0.11, { type: 'sine', vol: 0.14, to: f * 1.35, vib: 30 }); tone(f * 1.3, 0.13, { type: 'sine', vol: 0.12, to: f * 0.95, at: 0.1, vib: 40 }); },
  purr: () => { for (let i = 0; i < 5; i++) tone(r(135, 150), 0.035, { type: 'triangle', vol: 0.11, at: i * 0.045 }); },
  heart: () => { tone(880, 0.1, { type: 'sine', vol: 0.09 }); tone(1175, 0.14, { type: 'sine', vol: 0.08, at: 0.07 }); },
  no: () => { tone(330, 0.12, { vol: 0.12, to: 290 }); tone(262, 0.2, { vol: 0.12, to: 220, at: 0.14 }); },
  boing: () => { tone(170, 0.12, { type: 'sine', vol: 0.26, to: 470 }); tone(420, 0.2, { type: 'sine', vol: 0.12, to: 240, at: 0.1, vib: 26 }); },
  jump: () => tone(330, 0.13, { vol: 0.13, to: 720 }),
  land: () => { tone(150, 0.12, { type: 'sine', vol: 0.3, to: 70 }); hiss(0.06, { vol: 0.08, f: 500 }); },
  hurt: () => { tone(300, 0.22, { type: 'sawtooth', vol: 0.07, to: 110 }); hiss(0.12, { vol: 0.12, f: 700 }); },
  splash: () => { hiss(0.34, { vol: 0.24, f: 1600, to: 380, q: 0.8 }); FX.bubble(); },
  whoosh: () => hiss(0.24, { vol: 0.09, f: 500, to: 1900, q: 0.9, attack: 0.08 }),
  yay: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, { vol: 0.12, at: i * 0.07 })),
  star: () => [1319, 1568, 2093].forEach((f, i) => tone(f, 0.18, { type: 'sine', vol: 0.07, at: i * 0.05 })),
  level: () => [[523, 0], [523, 0.12], [523, 0.24], [698, 0.36], [880, 0.52], [1047, 0.68]].forEach(([f, t]) => { tone(f, 0.26, { vol: 0.13, at: t }); tone(f / 2, 0.26, { type: 'sine', vol: 0.09, at: t }); }),
  over: () => [523, 440, 349, 262].forEach((f, i) => tone(f, 0.24, { vol: 0.12, at: i * 0.15 })),
  yawn: () => tone(520, 0.85, { type: 'sine', vol: 0.09, to: 210, attack: 0.25, vib: 6 }),
  snore: () => { hiss(0.9, { vol: 0.035, f: 240, to: 160, q: 2, attack: 0.4 }); tone(620, 0.4, { type: 'sine', vol: 0.016, to: 420, at: 1.15, attack: 0.12 }); },
  flip: () => { hiss(0.05, { vol: 0.1, f: 2400 }); tone(480, 0.06, { type: 'sine', vol: 0.09, to: 640 }); },
  click: () => { hiss(0.025, { vol: 0.2, f: 3200, q: 2 }); tone(220, 0.03, { vol: 0.12 }); },
  /** Ein Würfel kullert über Holz. Fehlt die Datei, klackert es mit erzeugten Tönen. */
  wurf: () => {
    const d = clip('wurf'); if (!d) return [0, 0.09, 0.2, 0.28, 0.35].forEach(at => { hiss(0.03, { vol: 0.16, f: 1500, q: 2, at }); tone(r(240, 320), 0.04, { vol: 0.1, at }); });
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = d; s.playbackRate.value = r(0.94, 1.08); g.gain.value = 0.55; s.connect(g).connect(fxBus); s.start();
  },
  tick: () => tone(700, 0.07, { type: 'sine', vol: 0.12 }),

  // Spiele mit Freunden
  /** Figur auf dem Holzbrett. */
  holz: () => { tone(r(290, 330), 0.08, { type: 'sine', vol: 0.2, to: 175 }); hiss(0.03, { vol: 0.12, f: 1400, q: 1.6 }); tone(680, 0.03, { vol: 0.06, to: 500 }); },
  /** Figur geschlagen: Klopfen, und sie hüpft vom Brett. */
  schlag: () => { FX.holz(); tone(300, 0.12, { type: 'sine', vol: 0.17, to: 690, at: 0.07 }); tone(760, 0.1, { type: 'sine', vol: 0.07, to: 520, at: 0.17, vib: 20 }); },
  /** Achtung, Schach! */
  schach: () => { tone(740, 0.1, { vol: 0.11 }); tone(740, 0.1, { vol: 0.11, at: 0.13 }); tone(988, 0.24, { vol: 0.12, at: 0.26 }); tone(494, 0.24, { type: 'sine', vol: 0.07, at: 0.26 }); },
  /** Eine Krone wird aufgesetzt. */
  krone: () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.16, { vol: 0.09, at: i * 0.07 })); [2093, 2637].forEach((f, i) => tone(f, 0.2, { type: 'sine', vol: 0.045, at: 0.3 + i * 0.07 })); },
  karte: () => { hiss(0.1, { vol: 0.13, f: 1700, to: 3300, q: 0.9, attack: 0.02 }); tone(430, 0.06, { type: 'sine', vol: 0.1, to: 650, at: 0.05 }); },
  /** Zwei gleiche Karten. */
  paar: () => { tone(880, 0.12, { vol: 0.1 }); tone(1319, 0.24, { vol: 0.1, at: 0.1 }); tone(1760, 0.22, { type: 'sine', vol: 0.05, at: 0.12 }); },
  /** Ein Stein rutscht durch den Schacht … */
  fallen: () => { tone(560, 0.28, { type: 'sine', vol: 0.11, to: 210 }); hiss(0.24, { vol: 0.05, f: 1100, to: 420, attack: 0.02 }); },
  /** … und kommt unten an, mit einem kleinen Nachhüpfer. */
  klack: () => { for (const [at, k] of [[0, 1], [0.09, 0.45]]) { tone(360, 0.06, { type: 'sine', vol: 0.22 * k, to: 205, at }); hiss(0.025, { vol: 0.16 * k, f: 2100, q: 2, at }); } },
  /** Der Hammer klopft einen Pfosten in die Erde. */
  zaun: () => { for (const [at, f] of [[0, 300], [0.12, 345]]) { tone(f, 0.06, { vol: 0.17, to: f * 0.6, at }); hiss(0.035, { vol: 0.14, f: 1000, q: 1.8, at }); } },
  /** Eine Wiese gehört jetzt dir. */
  wiese: () => { [523, 659, 880].forEach((f, i) => tone(f, 0.17, { vol: 0.1, at: i * 0.07 })); hiss(0.3, { vol: 0.045, f: 2900, to: 5000, q: 0.7, attack: 0.08 }); },
  /** Plopp! Es fliegt nur eine Wasserbombe. */
  kanone: () => { tone(220, 0.16, { type: 'sine', vol: 0.23, to: 520 }); hiss(0.12, { vol: 0.1, f: 520, to: 1000, q: 0.9 }); tone(1180, 0.34, { type: 'sine', vol: 0.035, to: 640, at: 0.12, attack: 0.05 }); },
  /** Holz knackt, und es federt nach. */
  treffer: () => { hiss(0.05, { vol: 0.22, f: 900, q: 1.2 }); hiss(0.045, { vol: 0.17, f: 1700, at: 0.055, q: 1.6 }); tone(230, 0.13, { type: 'sine', vol: 0.2, to: 120 }); tone(390, 0.22, { type: 'sine', vol: 0.1, to: 235, at: 0.1, vib: 24 }); },
  /** Ein Schiff geht blubbernd unter. */
  blubb: () => { for (let i = 0; i < 7; i++) { const f = r(0.94, 1.06) * (560 - i * 52); tone(f, 0.09, { type: 'sine', vol: 0.14, to: f * 1.75, at: i * 0.105 }); } hiss(0.7, { vol: 0.07, f: 780, to: 220, q: 0.8, attack: 0.08 }); },
  /** Zweimal schniefen und leise fiepen. */
  schnief: () => { hiss(0.11, { vol: 0.09, f: 2300, to: 3300, q: 1.4, attack: 0.05 }); hiss(0.13, { vol: 0.1, f: 2100, to: 3500, at: 0.18, q: 1.4, attack: 0.06 }); tone(780, 0.46, { type: 'sine', vol: 0.1, to: 470, at: 0.36, vib: 14, attack: 0.06 }); },
  /** Kurze Fanfare für den Gewinner. */
  jubel: () => [[523, 0, 0.12], [523, 0.13, 0.1], [784, 0.25, 0.2], [659, 0.45, 0.12], [1047, 0.58, 0.42]].forEach(([f, at, d]) => { tone(f, d, { vol: 0.12, at }); tone(f / 2, d, { type: 'sine', vol: 0.08, at }); tone(f * 1.5, d, { type: 'sine', vol: 0.035, at }); }),
  /** Leiser Hinweis: Du bist dran. */
  dran: () => { tone(659, 0.14, { type: 'sine', vol: 0.1 }); tone(880, 0.22, { type: 'sine', vol: 0.09, at: 0.12 }); },
};
/* ---------- Capy-Stimmen ---------- */
const CLIPS = { freude: ['happy1', 'happy2'], jubel: ['chirp'] };
const clips = {};
function clip(name) {
  if (clips[name] !== undefined) return clips[name]; clips[name] = null;
  fetch(`audio/${name}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then(d => { clips[name] = d; }).catch(() => { clips[name] = false; });
  return null;
}
/** Laute ohne Datei, und als Ersatz, wenn eine Datei fehlt. */
const SYNTH = {
  freude: p => FX.squeak(p),
  jubel: p => { const f = 1100 * p; tone(f, 0.09, { type: 'sine', vol: 0.13, to: f * 1.5, vib: 40 }); tone(f * 1.2, 0.09, { type: 'sine', vol: 0.12, to: f * 1.7, at: 0.1, vib: 40 }); tone(f * 1.4, 0.16, { type: 'sine', vol: 0.11, to: f * 1.1, at: 0.2, vib: 50 }); },
  traurig: p => { tone(900 * p, 0.42, { type: 'sine', vol: 0.11, to: 560 * p, vib: 18, attack: 0.05 }); tone(640 * p, 0.3, { type: 'sine', vol: 0.06, to: 480 * p, at: 0.36, vib: 12 }); },
  muede: p => tone(560 * p, 0.8, { type: 'sine', vol: 0.09, to: 230 * p, attack: 0.25, vib: 6 }),
  schnurr: p => { for (let i = 0; i < 6; i++) tone(r(130, 150) * p, 0.04, { type: 'triangle', vol: 0.12, at: i * 0.05 }); tone(1150 * p, 0.1, { type: 'sine', vol: 0.06, to: 1450 * p, at: 0.3, vib: 30 }); },
};
export const VOICES = Object.keys(SYNTH);
/** Ein Capy-Laut. pitch macht jedes Capy etwas anders: kleine höher, große tiefer. */
export function voice(kind, pitch = 1) {
  if (!want.sound || !want.voice || !ac || ac.state === 'suspended' || !SYNTH[kind]) return;
  try {
    const list = CLIPS[kind], name = list?.[Math.floor(Math.random() * list.length)], d = name && clip(name);
    if (!d) return SYNTH[kind](pitch);
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = d; s.playbackRate.value = pitch * r(0.96, 1.04); g.gain.value = 0.5; s.connect(g).connect(fxBus); s.start();
  } catch { /* egal */ }
}
/** Lädt die Laute vor, damit der erste nicht fehlt. */
export function loadVoices() { if (!ac) return; clip('wurf'); for (const l of Object.values(CLIPS)) l.forEach(clip); }

export function play(name) { if (!want.sound || !ac || ac.state === 'suspended') return; try { FX[name]?.(); } catch { /* egal */ } }

/** Wasserrauschen der Dusche, solange sie läuft. */
export function showerSound(on) {
  if (!ac) return;
  if (on && !shower && want.sound) {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loop = true; b.type = 'bandpass'; b.frequency.value = 2600; b.Q.value = 0.5; g.gain.value = 0.0001; g.gain.exponentialRampToValueAtTime(0.06, ac.currentTime + 0.12);
    s.connect(b).connect(g).connect(fxBus); s.start(); shower = { s, g };
  } else if (!on && shower) { const { s, g } = shower; shower = null; g.gain.cancelScheduledValues(ac.currentTime); g.gain.setTargetAtTime(0.0001, ac.currentTime, 0.05); s.stop(ac.currentTime + 0.3); }
}

/* ---------- Musik ---------- */

const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = n => 440 * Math.pow(2, (N[n[0]] + (+n[1] + 1) * 12 - 69) / 12);
const CHORDS = [['C3', 'G3', 'C4', 'E4'], ['A2', 'E3', 'A3', 'C4'], ['F2', 'C3', 'F3', 'A3'], ['G2', 'D3', 'G3', 'B3'], ['C3', 'G3', 'C4', 'E4'], ['A2', 'E3', 'A3', 'C4'], ['D3', 'A3', 'D4', 'F4'], ['G2', 'D3', 'G3', 'B3']];
const TUNE = [
  'E5 . G5 . A5 G5 E5 .', 'C5 . E5 . D5 C5 A4 .', 'A4 . C5 . D5 C5 A4 .', 'G4 . B4 . D5 . . .',
  'E5 . G5 . A5 G5 E5 G5', 'A5 . G5 . E5 . C5 .', 'D5 . F5 . E5 D5 A4 .', 'B4 . D5 . C5 . . .',
].map(b => b.split(' '));
const PLAN = { home: { bpm: 92, vol: 0.9 }, sleep: { bpm: 60, vol: 0.6 }, game: { bpm: 124, vol: 0.8 } };
let step = 0, next = 0;

function pluck(f, t, vol, dur, bright = 0.3) {
  for (const [m, v, d] of [[1, 1, dur], [4, bright * 0.35, dur * 0.25]]) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f * m;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(musicBus); o.start(t); o.stop(t + d + 0.02);
  }
}
function schedule(t, i) {
  const bar = Math.floor(i / 8) % 8, e = i % 8, round = Math.floor(i / 64) % 4, chord = CHORDS[bar], sleep = mode === 'sleep', game = mode === 'game';
  if (e % 2 === 0 || game) pluck(hz(chord[[0, 1, 2, 3, 2, 1, 3, 2][e]]) * (e === 0 ? 1 : 1), t, e === 0 ? 0.2 : 0.09, sleep ? 1.5 : 0.7, 0.15);
  const n = TUNE[bar][e];
  // Jede zweite Runde schweigt die Melodie halb, damit sie nicht nervt.
  if (n !== '.' && !(round === 1 && bar % 2) && !(round === 3 && bar < 4)) pluck(hz(n) * (sleep ? 0.5 : 1), t, sleep ? 0.1 : 0.13, sleep ? 1.4 : 0.55, sleep ? 0.1 : 0.4);
  if (game && e % 2 === 1 && want.sound) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; b.type = 'highpass'; b.frequency.value = 6000; g.gain.setValueAtTime(0.03, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); s.connect(b).connect(g).connect(musicBus); s.start(t, Math.random() * 0.5, 0.06); }
}
function pump() {
  if (!ac || ac.state !== 'running') return;
  if (next < ac.currentTime) next = ac.currentTime + 0.08;
  const beat = 30 / PLAN[mode].bpm;
  while (next < ac.currentTime + 0.35) { schedule(next, step); next += beat * (step % 2 ? 0.88 : 1.12); step++; }
}
function startMusic() { if (!ac || timer) return; next = 0; timer = setInterval(pump, 110); musicBus.gain.setTargetAtTime(PLAN[mode].vol, ac.currentTime, 0.4); }
function stopMusic() { clearInterval(timer); timer = 0; if (ac) musicBus.gain.setTargetAtTime(0.0001, ac.currentTime, 0.12); }
export function musicMode(m) { if (m === mode) return; mode = m; if (ac && timer) musicBus.gain.setTargetAtTime(PLAN[m].vol, ac.currentTime, 0.5); }

/** Nur für Prüfungen: rechnet Klänge ohne Lautsprecher durch. Sie beginnen nach einer Sekunde, weil der Kompressor erst einschwingen muss. */
export async function renderForTest(seconds, fn) {
  const off = new OfflineAudioContext(1, 44100 * (seconds + 1), 44100), keep = [ac, out, fxBus, musicBus, noiseBuf];
  ac = off; build(off, off.destination);
  off.suspend(1).then(() => { fn({ play: n => FX[n](), song: (m, count) => { mode = m; musicBus.gain.value = PLAN[m].vol; let t = 1.05; for (let i = 0; i < count; i++) { schedule(t, i); t += 30 / PLAN[m].bpm * (i % 2 ? 0.88 : 1.12); } } }); off.resume(); });
  const buf = await off.startRendering(); [ac, out, fxBus, musicBus, noiseBuf] = keep; mode = 'home'; return buf.getChannelData(0).slice(44100);
}
export const soundNames = Object.keys(FX);
