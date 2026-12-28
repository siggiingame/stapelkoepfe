// Kurze Töne, direkt berechnet. So braucht das Spiel keine Tondateien.

const chord = (pitches, length, volume, gap) => pitches.map((pitch, i) => [pitch, length, volume, i * gap]);
const TONES = {
  moved: () => [[220, 0.03, 0.1, 0]],
  rotated: () => [[330, 0.04, 0.13, 0]],
  held: () => [[440, 0.05, 0.13, 0]],
  dropped: () => [[110, 0.09, 0.32, 0]],
  landed: () => [[150, 0.05, 0.2, 0]],
  cleared: (count) => chord([392, 494, 587, 784].slice(0, count), 0.1, 0.22, 0.05),
  levelUp: () => chord([523, 659, 784], 0.12, 0.22, 0.09),
  over: () => chord([330, 262, 196], 0.2, 0.25, 0.16),
};

let audio = null;

/** iOS erlaubt Töne erst nach einer Berührung und hält sie nach Anrufen an. Deshalb bei jedem Start aufrufen. */
export function wakeSound() {
  try {
    // Eigene Musik läuft weiter.
    if (navigator.audioSession) navigator.audioSession.type = 'ambient';
    audio ??= new (window.AudioContext ?? window.webkitAudioContext)();
    if (audio.state !== 'running') audio.resume().catch(() => {});
  } catch { /* Dann eben ohne Ton. */ }
}

export function playSound([name, count]) {
  if (audio?.state !== 'running') return;
  for (const [pitch, length, volume, delay] of TONES[name](count)) {
    const start = audio.currentTime + delay, tone = audio.createOscillator(), gain = audio.createGain();
    tone.type = 'triangle';
    tone.frequency.value = pitch;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0005, start + length);
    tone.connect(gain).connect(audio.destination);
    tone.start(start);
    tone.stop(start + length);
  }
}
