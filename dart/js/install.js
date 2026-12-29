// Dartblick als App: Offline-Speicher anmelden und zeigen, wie sie auf den Home-Bildschirm kommt.

import { h, ico } from './dom.js';

export const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
/** Nur auf der eigenen Seite möglich, nicht in einer eingebetteten Vorschau. */
const own = () => window.top === window && 'serviceWorker' in navigator && window.isSecureContext && !window.claude;
export const installHint = () => own();

let offer = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; });

export function installSteps() {
  if (offer) return h('button', { class: 'btn', onclick: () => offer.prompt() }, ico('addbox'), 'Jetzt installieren');
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const step = (text, sym) => h('li', {}, h('span', { text }), ico(sym));
  return h('ol', { class: 'steps' }, ...(apple
    ? [step('Tipp in Safari auf Teilen. Siehst du es nicht, tipp erst auf die drei Punkte.', 'share'), step('Wähl „Zum Home-Bildschirm“ und dann „Hinzufügen“.', 'addbox')]
    : [step('Öffne das Menü deines Browsers.', 'dots'), step('Wähl „App installieren“ oder „Zum Startbildschirm hinzufügen“.', 'addbox')]),
  step('Öffne Dartblick einmal mit Internet über das neue Symbol. Danach klappt es auch ohne.', 'heart'));
}

/**
 * Meldet den Offline-Speicher an. Eine neue Version wird im Hintergrund geladen und erst benutzt,
 * wenn die App gerade nicht zu sehen ist und isIdle() stimmt.
 */
export function registerWorker(isIdle) {
  if (!own()) return;
  const { serviceWorker } = navigator; let swapping = false;
  serviceWorker.addEventListener('controllerchange', () => { if (swapping) location.reload(); });
  serviceWorker.register('sw.js').then(reg => {
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) reg.update().catch(() => {}); else if (reg.waiting && isIdle()) { swapping = true; reg.waiting.postMessage('activate'); }
    });
  }).catch(() => { /* dann eben nur mit Internet */ });
}
/** Ruft `then`, sobald alles für den Betrieb ohne Internet auf dem Gerät liegt. */
export function whenOffline(then) { if (own()) navigator.serviceWorker.ready.then(then).catch(() => {}); }
