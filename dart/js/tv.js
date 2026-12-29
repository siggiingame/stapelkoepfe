// Dartblick auf dem Fernseher: zeigt an, was das iPhone zählt.
// Läuft im Browser von LG-Fernsehern ab webOS 22 (Chromium 87). Deshalb hier nichts Neueres benutzen.

import { h, de } from './dom.js';
import { label } from './games.js';
import { spot } from './vision/board.js';
import { dartboard } from './dartboard.js';
import { Link, cleanCode, newCode } from './link.js';
import { say, unlock } from './voice.js';

const KEY = 'dartblick.tv', root = document.getElementById('tv'), full = document.getElementById('voll'), film = document.getElementById('wach');
// Der Code bleibt gleich, damit iPhone und Fernseher nur einmal gekoppelt werden müssen.
let code = null; try { code = cleanCode(localStorage.getItem(KEY) || ''); } catch { /* kein Speicher */ }
if (!code) { code = newCode(); try { localStorage.setItem(KEY, code); } catch { /* dann jedes Mal neu */ } }
let data = null, fresh = Date.now(), drawn = '';

function mark(n) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24');
  const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', ['', 'M18 6L6 18', 'M18 6L6 18M6 6l12 12', 'M16.500 7.500l-9 9M7.500 7.500l9 9M12 1.500a10.500 10.500 0 100 21 10.500 10.500 0 000-21z'][Math.min(3, n)]); s.append(p); return s;
}
const cricket = X => h('table', { class: 'cricket' }, h('thead', {}, h('tr', {}, h('th'), X.players.map(p => h('th', { text: p.name })))), h('tbody', {}, X.fields.map(f => h('tr', { class: X.players.every(p => p.marks[f] >= 3) ? 'shut' : '' }, h('th', { text: f === 25 ? 'Bull' : f }), X.players.map(p => h('td', { class: p.on ? 'on' : '' }, mark(p.marks[f])))))));

function game(X) {
  const V = X.visit, n = X.players.length, hits = V.darts.filter(d => d.n).map(d => { const [x, y] = typeof d.x === 'number' ? [d.x, d.y] : spot(d.n, d.m); return { x, y }; });
  const line = X.win || (V.bust ? 'Überworfen' : V.set ? 'Satz gewonnen' : V.leg ? 'Leg gewonnen' : X.wait ? 'Pfeile ziehen' : X.note || X.hint);
  return h('div', { class: `play n${Math.min(4, n)}` },
    h('header', { class: 'top' }, h('h1', { text: X.name }), h('span', { text: link.together ? X.sub : link.online ? 'Das iPhone meldet sich gerade nicht' : 'Kein Internet, ich versuche es weiter' })),
    h('div', { class: 'left' }, X.fields ? cricket(X) : dartboard({ hits, size: 7 })),
    h('div', { class: 'players' }, X.players.map(p => h('section', { class: `player${p.on ? ' on' : ''}${p.out ? ' out' : ''}${p.on && V.bust ? ' bust' : ''}` },
      h('div', { class: 'who' }, h('b', { text: p.name }), p.sub && h('span', { text: p.sub }), h('dl', { class: 'avgs' }, h('div', {}, h('dt', { text: 'Ø Match' }), h('dd', { text: de(p.avg) })), h('div', {}, h('dt', { text: 'Ø Overall' }), h('dd', { text: p.over === null ? '–' : de(p.over) })))),
      h('div', { class: `main${p.main.length > 4 ? ' long' : ''}`, text: p.main })))),
    h('div', { class: 'visit' }, h('div', { class: 'darts' }, V.darts[0] && V.darts[0].v !== undefined ? h('div', { class: 'dart whole', text: 'Summe' }) : [0, 1, 2].map(i => { const d = V.darts[i]; return h('div', { class: d ? `dart m${d.m}${d.n ? '' : ' miss'}${d.ask ? ' ask' : ''}` : 'dart free', text: d ? label(d) : '' }); }), h('div', { class: `sum${V.bust ? ' bust' : ''}`, text: V.darts.length ? V.points : '' })),
      h('p', { class: `hint${X.win || V.bust || V.leg || V.set ? ' loud' : ''}`, text: line || '\u00a0' })));
}
function pair() {
  const here = data && link.together;
  return h('div', { class: 'pair' }, dartboard({}), h('div', {}, h('h1', { text: here ? 'Verbunden' : 'Dartblick' }),
    here ? h('p', { text: 'Starte auf dem iPhone ein Spiel. Der Spielstand erscheint dann hier.' }) : [h('ol', {}, h('li', { text: 'Öffne Dartblick auf dem iPhone.' }), h('li', { text: 'Tipp auf „Fernseher verbinden“.' }), h('li', { text: 'Gib dort diesen Code ein:' })), h('div', { class: 'code', text: `${code.slice(0, 4)} ${code.slice(4)}` })],
    h('p', { class: 'state', text: here ? '' : link.online ? 'Der Fernseher ist bereit. Der Code gilt dauerhaft.' : 'Ich verbinde mich mit dem Internet.' })));
}
function draw() {
  // Nur neu zeichnen, wenn sich etwas geändert hat. Das iPhone meldet sich alle paar Sekunden mit demselben Stand.
  const now = JSON.stringify([data && data.play ? Object.assign({}, data.play, { said: 0 }) : data, link.online, link.together]); if (now === drawn) return; drawn = now; root.replaceChildren(data && data.play ? game(data.play) : pair());
}
// Ansagen: nur neue und nur, was nach dem Öffnen kam.
let heard = null;
function speak(d) {
  const list = (d.play ? d.play.said : d.said) || []; if (heard === null) { heard = list.length ? list[list.length - 1].i : 0; return; }
  for (const s of list) if (s.i > heard) { heard = s.i; say(s.w, s.a, s.v); }
}
const link = new Link(code, 'view', { got(d) { speak(d); if (JSON.stringify(d) !== JSON.stringify(data)) { fresh = Date.now(); root.classList.remove('ruht'); } data = d; draw(); }, change() { draw(); } });
draw();

/* ---------- Schonung und Dauerbetrieb ---------- */

// Ein OLED mag keine Bilder, die stundenlang still stehen: alles wandert minütlich ein wenig, nach zehn Minuten Ruhe wird es dunkler.
let step = 0;
setInterval(() => { step++; const a = step * 2.4; root.style.transform = `translate(${(Math.cos(a) * 0.5).toFixed(2)}vw,${(Math.sin(a) * 0.7).toFixed(2)}vh)`; if (Date.now() - fresh > 600e3) root.classList.add('ruht'); }, 60e3);
// Ein laufender, unsichtbar kleiner Film hält den Bildschirmschoner auf.
const awake = () => { const p = film.play(); if (p) p.catch(() => {}); if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {}); };
awake(); document.addEventListener('visibilitychange', () => { if (!document.hidden) { awake(); link.wake(); } });

const whole = () => { const e = document.documentElement, f = e.requestFullscreen || e.webkitRequestFullscreen; if (f) { const p = f.call(e); if (p) p.catch(() => {}); } awake(); };
const isWhole = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
full.onclick = whole; const shown = () => { full.hidden = isWhole(); }; document.addEventListener('fullscreenchange', shown); document.addEventListener('webkitfullscreenchange', shown); full.focus();
// OK auf der Fernbedienung: weiter zum nächsten Spieler.
for (const type of ['click', 'keydown']) document.addEventListener(type, unlock, { capture: true });
document.addEventListener('keydown', e => { root.classList.remove('ruht'); if (e.key === 'Enter' && e.target !== full && data && data.play && data.play.wait) link.send({ cmd: 'next' }); });
