// Zu Besuch bei Freunden: ihre Wiese und ihre Capybaras auf einer eigenen Bühne über dem Spiel.

import { Stage } from '../stage.js';
import * as S from '../state.js';
import { h, toast } from '../ui.js';
import { guestState } from './book.js';

const FINE = { food: 90, fun: 90, clean: 100, energy: 100, sleeping: false };

/**
 * Öffnet den Besuch. foot() liefert die Knöpfe unten, petted(name) meldet gestreichelte Capybaras von Freunden,
 * quit() kommt beim Verlassen.
 */
export function visit(app, prof, name, { foot, petted, quit }) {
  const root = document.getElementById('visit'), k = () => h('canvas', { 'aria-hidden': 'true' }), bgs = [k(), k()], fg = h('canvas', { role: 'img', 'aria-label': `Wiese von ${name}` }), level = h('small', {}), bar = h('div', { class: 'visitfoot' });
  const top = h('div', { class: 'visittop' }, h('button', { class: 'round', 'aria-label': 'Zurück nach Hause', icon: 'back', onclick: () => end() }), h('div', { class: 'pill' }, h('b', { text: name }), level));
  root.replaceChildren(h('div', { class: 'yard' }, ...bgs, fg, h('div', { class: 'shade' })), top, bar); root.hidden = false; app.stage.stop(); document.getElementById('ui').hidden = true;

  /** Die Bande des Freundes. Ist noch Platz, steht das eigene Capybara vorne daneben. */
  const crowd = p => { const s = guestState(p, Date.now()), me = S.active(app.s); level.textContent = `Stufe ${s.level}`; if (me && s.capys.length < S.MAX_CAPYS) s.capys.unshift({ ...me, ...FINE, id: 'gast', outfit: { ...me.outfit } }); return s; };
  const guest = {
    s: crowd(prof), guest: true, toast: (text, sym) => app.toast(text, sym), earn: n => app.earn(n), go() {}, save() {}, touched() {}, refresh() {}, openGift() {},
    done() { Object.assign(S.active(this.s), FINE); }, seen(what) { const c = S.active(this.s); if (what === 'streicheln' && c.id !== 'gast') petted(c.name); },
    choose(id) { if (id === this.s.active) return; this.s.active = id; stage.switched(); toast(id === 'gast' ? `${S.active(this.s).name} ist mitgekommen.` : `Das ist ${S.active(this.s).name}!`, 'heart', 1500); },
  };
  const stage = new Stage(guest, ...bgs, fg);
  const fit = () => { const b = root.getBoundingClientRect(), t = top.getBoundingClientRect(), f = bar.getBoundingClientRect(), full = bar.childElementCount > 0 && f.height > 0; stage.resize({ top: t.bottom + 6, bottom: full ? b.height - f.top + 6 : 16, left: 0, right: 0 }); };
  const seen = () => { if (document.hidden) stage.stop(); else stage.start(); }, ro = new ResizeObserver(fit); document.addEventListener('visibilitychange', seen);
  let live = true; const end = () => { if (!live) return; live = false; stage.stop(); ro.disconnect(); document.removeEventListener('visibilitychange', seen); for (const q of [...bgs, fg]) q.width = q.height = 0; root.hidden = true; root.replaceChildren(); quit(); };
  const api = { stage, end,
    /** Der Freund hat gerade etwas geändert. */
    update(p) { const was = guest.s.active, s = crowd(p); if (s.capys.some(c => c.id === was)) s.active = was; guest.s = s; stage.resize(); },
    foot() { bar.replaceChildren(...foot()); fit(); } };
  ro.observe(root); fit(); stage.start(); stage.me.jump(420); stage.me.do('wave'); return api;
}
