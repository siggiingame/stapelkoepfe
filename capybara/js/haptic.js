// Vibration. Android kann navigator.vibrate. Safari auf dem iPhone kann das nicht,
// klickt aber ab iOS 18 spürbar, wenn ein Schalter (input switch) umgelegt wird.
// Das klappt nur während eines echten Tippens. Kommt der Wunsch zu früh (beim Aufsetzen
// des Fingers zählt Safari noch nicht) oder aus der Spielschleife, wartet er kurz auf das
// nächste Loslassen des Fingers.

let on = true, waiting = null;
export function setBuzz(v) { on = v !== false; }

const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;
const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && typeof document !== 'undefined' && 'ontouchend' in document);
/** iOS-Version aus der Browserkennung, 0 wenn unbekannt */
export const iosVersion = () => { const m = ua.match(/OS (\d+)[._]\d/); return ios && m ? +m[1] : 0; };
export const canBuzz = () => typeof navigator !== 'undefined' && (!!navigator.vibrate || (ios && iosVersion() >= 18));

function tick() {
  const label = document.createElement('label'), box = document.createElement('input');
  box.type = 'checkbox'; box.setAttribute('switch', ''); label.setAttribute('aria-hidden', 'true'); label.style.display = 'none';
  label.append(box); document.head.append(label); label.click(); label.remove();
}
/** Klicks fürs iPhone: einer sofort, die übrigen kurz danach */
function ticks(n) { tick(); for (let i = 1; i < n; i++) setTimeout(tick, i * 70); }

/** Muster in Millisekunden: Vibrieren, Pause, Vibrieren ... */
const KINDS = { tap: [8], place: [14], clear: [22, 40, 22], big: [30, 40, 30, 40, 45], combo: [18, 30, 18, 30, 18, 30, 40], over: [90, 60, 140] };

function flush() { if (waiting && performance.now() - waiting.at < 600) ticks(waiting.n); waiting = null; }
if (ios && typeof window !== 'undefined') for (const ev of ['touchend', 'click']) window.addEventListener(ev, flush, { capture: true, passive: true });

export function buzz(kind = 'tap') {
  if (!on || typeof document === 'undefined') return; const pat = KINDS[kind] || KINDS.tap;
  try {
    if (navigator.vibrate) { navigator.vibrate(pat); return; }
    if (!ios) return; const n = Math.ceil(pat.length / 2);
    if (navigator.userActivation && !navigator.userActivation.isActive) { if (!waiting || n > waiting.n) waiting = { n, at: performance.now() }; return; }
    ticks(n);
  } catch { /* ohne Vibration weiter */ }
}
