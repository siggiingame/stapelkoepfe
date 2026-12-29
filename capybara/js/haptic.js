// Vibration. Android kann navigator.vibrate. Safari auf dem iPhone kann das nicht,
// gibt aber ab iOS 18 ein kurzes Klicken, wenn ein Schalter (input switch) umgelegt wird.
// Mehrere Klicks hintereinander ergeben ein stärkeres Rütteln.

let on = true, sw = null;
export function setBuzz(v) { on = v !== false; }

function tick() {
  if (!sw) {
    const label = document.createElement('label'), box = document.createElement('input');
    box.type = 'checkbox'; box.setAttribute('switch', ''); box.tabIndex = -1; label.setAttribute('aria-hidden', 'true');
    label.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden';
    label.append(box); document.body.append(label); sw = label;
  }
  sw.click();
}

/** Muster in Millisekunden: Vibrieren, Pause, Vibrieren ... */
const KINDS = { tap: [8], place: [14], clear: [22, 40, 22], big: [30, 40, 30, 40, 45], combo: [18, 30, 18, 30, 18, 30, 40], over: [90, 60, 140] };

export function buzz(kind = 'tap') {
  if (!on || typeof document === 'undefined') return; const pat = KINDS[kind] || KINDS.tap;
  try {
    if (navigator.vibrate) { navigator.vibrate(pat); return; }
    // iPhone: ein Klick pro Vibrieren im Muster
    let t = 0; pat.forEach((ms, i) => { if (i % 2 === 0) { if (t === 0) tick(); else setTimeout(tick, t); } t += ms; });
  } catch { /* ohne Vibration weiter */ }
}
