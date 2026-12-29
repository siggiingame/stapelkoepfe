// Bausteine für die Oberfläche: Elemente, Fenster, kurze Meldungen.

import { icon } from './icons.js';

/** Baut ein Element. Texte landen immer als reiner Text auf der Seite. */
export function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k === 'icon') e.innerHTML = icon(v);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(3).filter(x => x !== null && x !== undefined && x !== false)); return e;
}
/** Symbol als Element. */
export function ico(name) { const t = document.createElement('template'); t.innerHTML = icon(name); return t.content.firstChild; }
export const money = n => h('span', { class: 'money' }, ico('coin'), String(n));

/* ---------- Fenster ---------- */

let open = null;
export const dialogOpen = () => !!open;

function show(cls, label, box, { onclose, locked } = {}) {
  close(true);
  const d = h('dialog', { class: cls, 'aria-label': label }, box);
  // Der Tipp, der das Fenster öffnet, kommt kurz danach noch einmal als Klick an. Der zählt nicht.
  const born = performance.now(); d.addEventListener('click', e => { if (e.detail && performance.now() - born < 280) { e.stopPropagation(); e.preventDefault(); } }, true);
  d.addEventListener('cancel', e => { e.preventDefault(); if (!locked) close(); });
  d.addEventListener('click', e => { if (e.target === d && !locked) close(); });
  document.body.append(d); if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  open = { d, onclose }; home(); return d;
}
/** Großes Fenster von unten. `back` zeigt einen Zurück-Knopf, `head` ersetzt die ganze Kopfzeile. */
export function sheet(title, body, opts = {}) {
  return show(`sheet ${opts.cls || ''}`, title, h('div', { class: 'box', tabindex: '-1', autofocus: true }, h('header', {}, opts.head || [opts.back && h('button', { class: 'round', 'aria-label': 'Zurück', icon: 'back', onclick: opts.back }), h('h2', { text: title }), opts.extra, h('button', { class: 'round', 'aria-label': 'Schließen', icon: 'close', onclick: () => close() })]), h('div', { class: 'body' }, body)), opts);
}
/** Kleines Fenster in der Mitte. */
export function pop(label, kids, opts = {}) { return show('pop', label, h('div', { class: 'box', tabindex: '-1', autofocus: true }, kids), opts); }

export function close(now) {
  if (!open) return; const { d, onclose } = open; open = null;
  const end = () => { try { d.close?.(); } catch { /* schon zu */ } home(); d.remove(); };
  if (now) end(); else { d.classList.add('bye'); d.style.pointerEvents = 'none'; setTimeout(end, 180); }
  onclose?.();
}

/**
 * Solange getippt wird, nimmt das Fenster nur den Platz über der Tastatur ein. Das iPhone legt die Tastatur
 * sonst einfach darüber und schiebt die Seite hoch, sodass die Überschrift verschwindet.
 */
const view = window.visualViewport;
function fit() {
  if (!open || !view) return; const { d } = open, on = document.activeElement?.tagName === 'INPUT' && d.contains(document.activeElement) && Math.abs(view.scale - 1) < 0.05 && document.documentElement.clientHeight - view.height > 90;
  d.style.top = on ? `${view.offsetTop}px` : ''; d.style.bottom = on ? 'auto' : ''; d.style.height = on ? `${view.height}px` : ''; d.classList.toggle('typing', on);
}
view?.addEventListener('resize', fit); view?.addEventListener('scroll', fit);
document.addEventListener('focusout', e => { if (e.target.tagName === 'INPUT') setTimeout(() => { fit(); if (document.activeElement?.tagName !== 'INPUT') scrollTo(0, 0); }, 60); });

/* ---------- Meldungen ---------- */

let toasts = null;
const box = () => toasts ??= document.getElementById('toasts');
/** Fenster liegen über der ganzen Seite. Damit Meldungen sichtbar bleiben, ziehen sie mit um. */
function home() { const t = box(), to = open ? open.d : document.body; if (t.parentNode !== to) to.append(t); }

let lastText = '', lastAt = 0;
export function toast(text, sym, ms = 2300) {
  if (text === lastText && Date.now() - lastAt < 1200) return; lastText = text; lastAt = Date.now();
  const b = box(); while (b.querySelectorAll('.toast').length > 1) b.querySelector('.toast').remove();
  const e = h('div', { class: 'toast' }, sym && ico(sym), h('span', { text })); b.append(e); bye(e, ms);
}
const queue = []; let busy = false;
/** Größere Meldung für besondere Momente, eine nach der anderen. */
export function banner(title, text, sym, onshow) { queue.push({ title, text, sym, onshow }); if (!busy) next(); }
function next() {
  const q = queue.shift(); if (!q) { busy = false; return; } busy = true;
  const e = h('div', { class: 'banner' }, ico(q.sym), h('div', {}, h('b', { text: q.title }), h('span', { text: q.text }))); box().prepend(e); q.onshow?.(); bye(e, 2400); setTimeout(next, 2700);
}
/** Nimmt große Meldungen weg, wenn sie nicht mehr passen, zum Beispiel weil das Geschenk schon ausgepackt wird. */
export function hush() { queue.length = 0; for (const e of box().querySelectorAll('.banner')) e.remove(); }
function bye(e, ms) { setTimeout(() => { e.classList.add('bye'); setTimeout(() => e.remove(), 300); }, ms); }

/** Lässt eine Zahl kurz hüpfen. */
export function bump(e) { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
