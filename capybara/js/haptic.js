// Vibration. Android kann navigator.vibrate. Safari auf dem iPhone kann das nicht,
// klickt aber ab iOS 18 spürbar, wenn ein Schalter (input switch) umgelegt wird.
// Seit iOS 26.5 klickt es nur noch, wenn der Finger selbst den Schalter antippt (WebKit-Fehler 309082).
// Deshalb liegt über dem Spielfeld ein unsichtbarer echter Schalter (tapPad), den jedes Tippen umlegt.
// Ältere iOS-Versionen klicken auch, wenn das Programm den Schalter umlegt.
// Das klappt nur während eines echten Tippens. Kommt der Wunsch zu früh (beim Aufsetzen
// des Fingers zählt Safari noch nicht) oder aus der Spielschleife, wartet er kurz auf das
// nächste Loslassen des Fingers.

let on = true, waiting = null, padAt = -1e9; const pads = new Set();
export const buzzOn = () => on;
export function setBuzz(v) { on = v !== false; for (const b of pads) if (!b.isConnected) pads.delete(b); else b.disabled = !on; }

const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;
const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && typeof document !== 'undefined' && 'ontouchend' in document);
/** iOS-Version aus der Browserkennung, 0 wenn unbekannt */
export const iosVersion = () => { const m = ua.match(/OS (\d+)[._]\d/); return ios && m ? +m[1] : 0; };
export const isIOS = ios;
/** Unsichtbarer echter Schalter, den der Finger beim Tippen selbst umlegt: das einzige, was ab iOS 26.5 klickt. */
export function tapPad(cls, ...kids) {
  const box = document.createElement('input'), label = document.createElement('label');
  box.type = 'checkbox'; box.setAttribute('switch', ''); box.tabIndex = -1; box.disabled = !on; box.setAttribute('aria-hidden', 'true');
  label.className = cls; label.append(box, ...kids); pads.add(box);
  label.addEventListener('pointerdown', () => { padAt = performance.now(); }, { capture: true });
  return label;
}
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
    // Ein kurzes Tippen hat der echte Schalter unter dem Finger schon geklickt
    if ((kind === 'tap' || kind === 'place') && performance.now() - padAt < 600) return;
    if (navigator.userActivation && !navigator.userActivation.isActive) { if (!waiting || n > waiting.n) waiting = { n, at: performance.now() }; return; }
    ticks(n);
  } catch { /* ohne Vibration weiter */ }
}
