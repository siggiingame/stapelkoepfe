// Capybande als App: Offline-Speicher anmelden und zeigen, wie sie auf den Home-Bildschirm kommt.

import { h, ico } from './ui.js';

export const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
/** Nur auf der eigenen Seite möglich, nicht in einer eingebetteten Vorschau. */
const own = () => window.top === window && 'serviceWorker' in navigator && window.isSecureContext && !window.claude;
export const installHint = () => own();

let offer = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; });

export const ADDRESS = 'siggiingame.github.io/stapelkoepfe/capybara';
const GUIDES = {
  iphone: { name: 'iPhone mit Safari', steps: [
    ['Öffne Safari, den Kompass auf deinem iPhone. Geh dort auf die Adresse von Capybande.', 'search'],
    ['Tipp unten auf das Teilen-Zeichen: ein Kästchen mit einem Pfeil nach oben. Siehst du keine Leiste, tipp kurz auf die Seite oder unten auf die drei Punkte.', 'share'],
    ['Schieb die Liste nach oben, bis du „Zum Home-Bildschirm“ siehst, und tipp darauf.', 'addbox'],
    ['Lass „Als Web-App öffnen“ eingeschaltet und tipp oben rechts auf „Hinzufügen“.', 'check'],
    ['Jetzt ist Capybande auf deinem Home-Bildschirm. Öffne sie einmal mit Internet über das neue Symbol. Danach klappt es auch ohne.', 'heart'],
  ] },
  chrome: { name: 'iPhone mit Chrome', steps: [
    ['Öffne Capybande in Chrome.', 'search'],
    ['Tipp oben in der Adressleiste auf das Teilen-Zeichen.', 'share'],
    ['Wähl „Zum Home-Bildschirm“ und dann „Hinzufügen“. Fehlt der Punkt, nimm Safari.', 'addbox'],
    ['Öffne Capybande einmal mit Internet über das neue Symbol. Danach klappt es auch ohne.', 'heart'],
  ] },
  android: { name: 'Android', steps: [
    ['Öffne Capybande in Chrome.', 'search'],
    ['Tipp oben rechts auf die drei Punkte.', 'dots'],
    ['Wähl „App installieren“ oder „Zum Startbildschirm hinzufügen“ und bestätige.', 'addbox'],
    ['Öffne Capybande einmal mit Internet über das neue Symbol. Danach klappt es auch ohne.', 'heart'],
  ] },
};
const which = () => { const ua = navigator.userAgent, apple = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); return apple ? (/CriOS/.test(ua) ? 'chrome' : 'iphone') : /Android/.test(ua) ? 'android' : 'iphone'; };

/** Die Schritte für dieses Gerät, mit Knöpfen für die anderen. elsewhere: Die Seite läuft gerade nicht als eigene Webseite. */
export function installSteps(elsewhere = false) {
  const box = h('div', { class: 'guide' });
  const show = key => {
    const step = ([text, sym]) => h('li', {}, h('span', { text }), ico(sym));
    box.replaceChildren(...[
      h('div', { class: 'chips', role: 'group', 'aria-label': 'Gerät' }, Object.entries(GUIDES).map(([k, g]) => h('button', { class: 'chip', 'aria-pressed': String(k === key), onclick: () => show(k) }, g.name))),
      offer && key === 'android' ? h('button', { class: 'btn', onclick: () => offer.prompt() }, ico('addbox'), 'Jetzt installieren') : null,
      h('ol', { class: 'steps' }, ...GUIDES[key].steps.map(step)),
      h('p', { class: 'note addr' }, 'Adresse:', h('b', { text: ADDRESS }))].filter(Boolean));
  };
  show(which());
  if (elsewhere) box.prepend(h('p', { class: 'note', text: 'Hier in dieser Vorschau geht das nicht. Öffne dafür die Adresse unten im Browser deines Handys.' }));
  return box;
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
