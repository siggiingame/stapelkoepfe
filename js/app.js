// Verbindet die Spielregeln mit dem Bildschirm: Zeit, Eingaben, Töne und Speichern.

import { Game, showcase } from './game.js';
import { ASLEEP, LOOK_DOWN, drawBackdrop, drawCrowd, drawFaces, drawPieces, drawWell, prepare } from './draw.js';
import { screenLayout } from './layout.js';
import { keepOffline } from './offline.js';
import { playSound, wakeSound } from './sound.js';
import { SwipeReader } from './swipe.js';

const TOP_START_LEVEL = 15;
const STORAGE = 'stapelkoepfe.';

const $ = (id) => document.getElementById(id);
const app = $('app'), menu = $('menu');
const [holdCanvas, nextCanvas, wellCanvas] = ['hold', 'next', 'well'].map((id) => $(id).querySelector('canvas'));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const isInstalled = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

const inGerman = (number) => number.toLocaleString('de-DE');

function read(key) {
  try { return JSON.parse(localStorage.getItem(STORAGE + key)); } catch { return null; }
}
function write(key, value) {
  try { localStorage.setItem(STORAGE + key, JSON.stringify(value)); } catch { /* Ohne Speicher geht nur der Rekord verloren. */ }
}
const readNumber = (key, fallback) => { const value = read(key); return Number.isSafeInteger(value) && value >= 0 ? value : fallback; };

let best = readNumber('rekord', 0);
let startLevel = Math.min(TOP_START_LEVEL, Math.max(1, readNumber('startlevel', 1)));
let isSoundOn = read('stumm') !== true;

let game = Game.resume(read('spielstand'));
let state = game?.state ?? showcase();
/** ready, playing, paused oder over */
let phase = game ? 'paused' : 'ready';
let isRecord = false;

let layout, request = 0, lastFrame = 0, swipe = null;
let drawnChange = -1, drawnBoxes = '', savedPiece = -1;

// Ablauf

function start() {
  keepBest();
  game = new Game(startLevel);
  state = game.state;
  savedPiece = -1;
  resume();
}

function resume() {
  phase = 'playing';
  swipe = null;
  if (isSoundOn) wakeSound();
  lastFrame = performance.now();
  cancelAnimationFrame(request);
  request = requestAnimationFrame(frame);
  drawnChange = -1;
  showPhase();
  update();
}

function pause() {
  if (phase !== 'playing') return;
  game.releaseAll();
  game.finishClearing();
  update();
  if (phase !== 'playing') return;
  phase = 'paused';
  write('spielstand', state);
  draw();
  showPhase();
}

function finish() {
  phase = 'over';
  isRecord = keepBest();
  write('spielstand', null);
  showPhase();
  // Wer gerade noch schnell tippt, soll nicht aus Versehen gleich neu starten.
  menu.inert = true;
  setTimeout(() => { menu.inert = false; }, 700);
}

function keepBest() {
  if (!game || state.score <= best) return false;
  best = state.score;
  write('rekord', best);
  return true;
}

function frame(now) {
  if (phase !== 'playing') return;
  request = requestAnimationFrame(frame);
  game.advance(Math.min(100, Math.max(0, now - lastFrame)) / 1000);
  lastFrame = now;
  update();
}

/** Führt einen Spielzug aus, aber nur solange gespielt wird. */
function play(change) {
  if (phase !== 'playing') return;
  change();
  update();
}

/** Nach jedem Schritt: Töne, Spielende, Speichern und Zeichnen. */
function update() {
  for (const event of game.takeEvents()) {
    if (isSoundOn) playSound(event);
    if (event[0] === 'over') finish();
  }
  // Mit jedem neuen Stein speichern, falls das iPhone die App ohne Vorwarnung beendet.
  if (phase === 'playing' && savedPiece !== game.pieceNumber) {
    savedPiece = game.pieceNumber;
    write('spielstand', state);
  }
  if (drawnChange !== game.changes) {
    drawnChange = game.changes;
    draw();
  }
}

// Anzeige

function draw() {
  const isCalm = calm.matches;
  drawWell(wellCanvas, state, isCalm);
  drawCrowd($('crowd'), layout.well, state, { isAsleep: phase === 'paused', isCalm, largest: layout.kind === 'wide' ? 130 : 64 });

  const next = state.queue.slice(0, layout.nextCount), boxes = JSON.stringify([state.held, state.canHold, next]);
  if (drawnBoxes !== boxes) {
    drawnBoxes = boxes;
    drawPieces(holdCanvas, state.held ? [state.held] : [], state.canHold ? LOOK_DOWN : ASLEEP);
    drawPieces(nextCanvas, next);
    $('hold').classList.toggle('is-used', !state.canHold);
  }

  const score = inGerman(state.score), largest = layout.kind === 'wide' ? 50 : 36;
  $('score').textContent = score;
  $('score').style.fontSize = `${Math.min(largest, layout.stats.width / (score.length * 0.52))}px`;
  $('best').textContent = inGerman(Math.max(best, game ? state.score : 0));
  $('level').textContent = state.level;
  $('lines').textContent = inGerman(state.lines);
}

const TEXTS = {
  ready: { headline: 'Bereit?', button: 'Spielen' },
  paused: { headline: 'Pause', button: 'Weiter' },
  over: { headline: 'Spiel vorbei', button: 'Nochmal' },
};
const HOW_TO = matchMedia('(hover: hover) and (pointer: fine)').matches
  ? 'Pfeile bewegen und drehen.\nLeertaste lässt fallen.\nC hält den Stein.'
  : 'Wischen bewegt, Tippen dreht.\nSchnell nach unten: fallen lassen.\nNach oben: Stein halten.';

function message() {
  if (phase === 'ready') return HOW_TO;
  if (phase === 'paused') return 'Dein Spiel ist gespeichert.';
  return `${inGerman(state.score)} Punkte, ${state.lines === 1 ? '1 Reihe' : `${inGerman(state.lines)} Reihen`}`;
}

/** Zeigt das Menü, das zur Phase gehört, oder blendet es beim Spielen aus. */
function showPhase() {
  const isPlaying = phase === 'playing', isPaused = phase === 'paused';
  app.dataset.phase = phase;
  menu.hidden = isPlaying;
  $('pause').setAttribute('aria-label', isPaused ? 'Weiter' : 'Pause');
  $('hold').inert = $('pad').inert = !isPlaying;
  // Auf dem iPhone sind die Zuschauer nur beim Spielen da, quer fehlt der Platz für sie.
  $('crowd').hidden = layout.kind === 'flat' || (layout.kind === 'narrow' && !isPlaying);
  if (isPlaying) return;
  $('headline').textContent = phase === 'over' && isRecord ? 'Neuer Rekord!' : TEXTS[phase].headline;
  $('message').textContent = message();
  $('go').textContent = TEXTS[phase].button;
  $('levels').hidden = isPaused;
  $('restart').hidden = !isPaused;
  $('install').hidden = phase !== 'ready' || isInstalled || !(navigator.maxTouchPoints > 1 && 'standalone' in navigator);
  drawFaces($('faces'), isPaused ? ASLEEP : LOOK_DOWN);
}

function showSettings() {
  $('sound').setAttribute('aria-pressed', isSoundOn);
  $('start-level').textContent = startLevel;
  $('easier').disabled = startLevel === 1;
  $('harder').disabled = startLevel === TOP_START_LEVEL;
}

function place(element, box) {
  element.hidden = !box;
  if (box) for (const side of ['left', 'top', 'width', 'height']) element.style[side] = `${box[side]}px`;
}

/** Ordnet alles neu an, beim Start und wenn sich der Bildschirm ändert. */
function arrange() {
  layout = screenLayout(app.clientWidth, app.clientHeight);
  app.dataset.layout = layout.kind;
  app.classList.toggle('is-short', app.clientHeight < 600);
  for (const name of ['title', 'tools', 'hold', 'stats', 'next', 'well', 'pad']) place($(name), layout[name]);
  const { left, top, width, height } = layout.menu;
  Object.assign(menu.style, { left: `${left}px`, top: `${top + height / 2}px`, width: `${width}px`, minHeight: `${height}px` });
  const backdrop = prepare($('backdrop'));
  drawBackdrop(backdrop.ctx, backdrop.width, backdrop.height);
  drawnBoxes = '';
  showPhase();
  draw();
}

// Eingaben

/** Was die Tasten beim Drücken und beim Loslassen tun. */
const ACTIONS = {
  left: [() => game.press(-1), () => game.release(-1)],
  right: [() => game.press(1), () => game.release(1)],
  down: [() => { game.isSoftDropping = true; }, () => { game.isSoftDropping = false; }],
  rotate: [() => game.rotate()],
  drop: [() => game.hardDrop()],
  hold: [() => game.hold()],
};
const SWIPES = {
  left: () => game.move(-1),
  right: () => game.move(1),
  softStep: () => game.softStep(),
  rotate: () => game.rotate(),
  hardDrop: () => game.hardDrop(),
  hold: () => game.hold(),
};
const KEYS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'down', ArrowUp: 'rotate', KeyX: 'rotate', Space: 'drop', KeyC: 'hold',
};

const press = (name) => play(ACTIONS[name][0]);
const release = (name) => { if (ACTIONS[name][1]) play(ACTIONS[name][1]); };

// Tasten reagieren schon beim Berühren, nicht erst beim Loslassen.
for (const button of document.querySelectorAll('[data-action]')) {
  const { action } = button.dataset;
  const letGo = () => {
    if (!button.classList.contains('is-down')) return;
    button.classList.remove('is-down');
    release(action);
  };
  button.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || button.classList.contains('is-down')) return;
    button.classList.add('is-down');
    press(action);
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) button.addEventListener(type, letGo);
  // Klick ohne Zeiger, zum Beispiel von einer Bedienungshilfe.
  button.addEventListener('click', (event) => { if (event.detail === 0) { press(action); release(action); } });
}

// Wischen und Tippen geht überall, nicht nur genau auf dem Feld.
document.body.addEventListener('pointerdown', (event) => {
  if (phase !== 'playing' || swipe || event.button !== 0 || event.target.closest('button')) return;
  const reader = new SwipeReader(event.clientX, event.clientY, event.timeStamp, layout.cell);
  swipe = { reader, finger: event.pointerId, piece: game.pieceNumber };
  // So kommt das Loslassen auch dann an, wenn der Finger inzwischen über einer Taste ist.
  document.body.setPointerCapture(event.pointerId);
});
document.body.addEventListener('pointermove', (event) => {
  if (event.pointerId !== swipe?.finger) return;
  for (const action of swipe.reader.move(event.clientX, event.clientY, event.timeStamp)) swipeTo(action);
});
document.body.addEventListener('pointerup', (event) => {
  if (event.pointerId !== swipe?.finger) return;
  const action = swipe.reader.end(event.clientX, event.clientY, event.timeStamp);
  if (action) swipeTo(action);
  swipe = null;
});
document.body.addEventListener('pointercancel', (event) => { if (event.pointerId === swipe?.finger) swipe = null; });

function swipeTo(action) {
  // Fällt inzwischen ein neuer Stein, galt der Wisch noch dem alten.
  if (swipe?.piece === game.pieceNumber) play(SWIPES[action]);
}

// Verhindert beim schnellen Tippen die Lupe und das Vergrößern.
document.addEventListener('touchstart', (event) => {
  if (phase === 'playing' && !event.target.closest('#tools')) event.preventDefault();
}, { passive: false });
document.addEventListener('contextmenu', (event) => event.preventDefault());

document.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const isPauseKey = event.code === 'KeyP' || event.code === 'Escape';
  if (isPauseKey && !event.repeat) {
    if (phase === 'paused') resume(); else pause();
  } else if (phase === 'playing' && KEYS[event.code]) {
    event.preventDefault();
    if (!event.repeat) press(KEYS[event.code]);
  }
});
document.addEventListener('keyup', (event) => {
  if (phase !== 'playing' || !KEYS[event.code]) return;
  event.preventDefault();
  release(KEYS[event.code]);
});

$('go').addEventListener('click', () => { if (phase === 'paused') resume(); else start(); });
$('restart').addEventListener('click', start);
$('pause').addEventListener('click', () => { if (phase === 'paused') resume(); else pause(); });
$('sound').addEventListener('click', () => {
  isSoundOn = !isSoundOn;
  write('stumm', !isSoundOn);
  if (isSoundOn) wakeSound();
  showSettings();
});
for (const [id, step] of [['easier', -1], ['harder', 1]]) {
  $(id).addEventListener('click', () => {
    startLevel += step;
    write('startlevel', startLevel);
    showSettings();
  });
}

document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
addEventListener('pagehide', pause);
addEventListener('blur', pause);

// Start

showSettings();
arrange();
new ResizeObserver(arrange).observe(app);
if (isInstalled) navigator.storage?.persist?.().catch(() => {});
keepOffline(() => phase !== 'playing');
