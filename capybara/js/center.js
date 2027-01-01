// Die Mitteilungszentrale: Glocke, Liste, Einstellungen und Mitteilungen des Geräts.

import { h, ico, sheet, pop, close, toast, banner, dialogOpen } from './ui.js';
import * as T from './thumbs.js';
import * as N from './needs.js';
import { play } from './sound.js';
import { gameOpen } from './games.js';
import { canNotify, notify, notifyState, askNotify, unnotify } from './notify.js';
import { push } from './push.js';
import { isIOS } from './haptic.js';
import { standalone } from './install.js';

const ago = t => { const m = Math.floor((Date.now() - t) / 60e3); return m < 1 ? 'gerade eben' : m < 60 ? `vor ${m} ${m === 1 ? 'Minute' : 'Minuten'}` : m < 1440 ? `vor ${Math.floor(m / 60)} ${m < 120 ? 'Stunde' : 'Stunden'}` : `vor ${Math.floor(m / 1440)} ${m < 2880 ? 'Tag' : 'Tagen'}`; };

export class Center {
  constructor(app) { this.app = app; this.draw = null; }
  get s() { return this.app.s; }

  /* ---------- Neue Mitteilung ---------- */

  /**
   * Legt eine Mitteilung ab und zeigt sie. In der App als Banner, sonst auf dem Gerät.
   * `quiet`: In der App zeigt schon etwas anderes darauf. `sound`: Ton zum Banner.
   */
  notice(m, { quiet = false, sound = 'star', sym } = {}) {
    if (!N.wants(this.s, m.kind)) return; const { emoji = '', ...rest } = m; N.push(this.s, { t: Date.now(), ...rest }); this.changed();
    if (document.hidden) this.device(m); else if (!quiet && !gameOpen()) banner(m.title, m.text, sym || N.KINDS[m.kind].sym, () => play(sound));
  }
  device(m) { const { kind, title, text, emoji = '', go } = m; if (N.mayShow(this.s, kind, Date.now())) notify(title, `${emoji ? `${emoji} ` : ''}${text}`, this.tag(m), go); }
  /** Dasselbe Kennzeichen wie beim Server. Meldet sich beides, ersetzt eins das andere. */
  tag({ id, kind, pk }) { const b = pk && this.app.friends?.book, name = b && (b.mate(pk) || b.asks.find(a => a.pk === pk))?.name; return name ? `${kind}:${name.toLowerCase()}` : id; }
  /** Schaut nach den Bedürfnissen. Läuft oft, meldet aber jede Schwelle nur einmal. */
  check() {
    const { app } = this; if (!app.s.capys.length) return; const { fresh, gone } = N.checkNeeds(app.s, Date.now()); if (!fresh.length && !gone.length) return; for (const id of gone) unnotify(id); this.changed(); app.plan?.();
    if (!fresh.length) return; if (document.hidden) { if (!push.on) for (const m of fresh) this.device(m); return; } if (gameOpen() || dialogOpen()) return;
    if (fresh.length > 1) toast(`${fresh.length} neue Mitteilungen in der Glocke`, 'bell', 3000); else toast(fresh[0].text, N.KINDS[fresh[0].kind].sym, 3400);
  }
  /** Eine Spielanfrage ist erledigt. Mit `title` bleibt sie als verpasst stehen. */
  settle(pk, title = '') { const id = `spiel:${pk}`, m = this.s.inbox.find(q => q.id === id); unnotify(this.tag({ id, kind: 'einladung', pk })); if (!m) return; if (title) { m.title = title; m.ex = 0; } else N.drop(this.s, id); this.changed(); }
  /** Eine Mitteilung stimmt nicht mehr, zum Beispiel weil der Zug schon gemacht ist: aus der Glocke und vom Sperrbildschirm nehmen. */
  take(id, kind, pk) { unnotify(this.tag({ id, kind, pk })); if (N.drop(this.s, id)) this.changed(); }
  /** Post gelesen oder Anfrage beantwortet: passt die Liste an das Freundebuch an. */
  sync(book) { if (!book) return; let n = 0; for (const m of this.s.inbox) { if (m.read || !m.pk) continue; if (m.kind === 'post' && !book.mate(m.pk)?.fresh || m.kind === 'freund' && m.go === 'freunde' && !book.asks.some(a => a.pk === m.pk)) { m.read = true; n++; } } if (n) this.changed(false); }
  changed(news = true) { this.app.save(); this.draw?.(); if (news) this.app.news(); }
  get count() { return N.unread(this.s); }

  /* ---------- Fenster ---------- */

  open() {
    const { app, s } = this, list = h('div', { class: 'notes' }), all = h('button', { class: 'btn small pale', onclick: () => { play('tap'); N.readAll(s); this.changed(); } }, ico('check'), 'Alle gelesen');
    const go = m => { play('tap'); m.read = true; this.draw = null; close(); this.changed(); app.open(m.go); };
    const acts = m => {
      const party = app.friends?.party, book = app.friends?.book;
      if (m.kind === 'einladung') return party?.arena.asked.has(m.pk) ? [h('button', { class: 'btn small pale', onclick: () => party.refuse(m.pk) }, 'Ablehnen'), h('button', { class: 'btn small green', onclick: () => { this.draw = null; close(); party.join(m.pk); } }, 'Annehmen')] : [];
      if (m.kind === 'freund' && book?.asks.some(a => a.pk === m.pk)) return [h('button', { class: 'btn small pale', onclick: () => { play('tap'); book.decline(m.pk); m.read = true; this.changed(); } }, 'Ablehnen'), h('button', { class: 'btn small green', onclick: () => { play('yay'); try { book.accept(m.pk); } catch { toast('Deine Freundesliste ist voll.'); } m.read = true; this.changed(); } }, 'Annehmen')];
      if (m.stat) return [h('button', { class: 'btn small green', onclick: () => go(m) }, N.NEEDS[m.stat].act)]; return m.go ? [h('button', { class: 'btn small', onclick: () => go(m) }, { post: 'Lesen', zug: 'Weiterspielen' }[m.kind] || 'Ansehen')] : [];
    };
    const row = m => { const c = m.capy && s.capys.find(q => q.id === m.capy); return h('article', { class: `noterow${m.read ? '' : ' new'}` }, c ? T.portrait(h('canvas', { 'aria-hidden': 'true' }), c, 48, { mouth: 'sad', brow: -1 }) : h('span', { class: 'sym' }, ico(N.KINDS[m.kind].sym)),
      h('div', {}, h('h3', { text: m.title }), h('p', { text: m.text }), h('small', { text: ago(m.t) })), h('button', { class: 'round', 'aria-label': 'Mitteilung löschen', icon: 'close', onclick: () => { play('pop'); N.drop(s, m.id); this.changed(); } }),
      h('div', { class: 'row' }, ...acts(m), m.read ? null : h('button', { class: 'link', onclick: () => { play('tap'); m.read = true; this.changed(); } }, 'Gelesen'))); };
    const draw = () => { all.hidden = !N.unread(s); list.replaceChildren(...(s.inbox.length ? s.inbox.map(row) : [h('p', { class: 'note', text: 'Alles erledigt! Hier landen Spielanfragen, Freundschaftsanfragen und was deine Capys brauchen.' })])); };
    sheet('Mitteilungen', h('div', {}, h('div', { class: 'notehead' }, all, h('button', { class: 'btn small pale', onclick: () => { play('tap'); this.settings(() => this.open()); } }, ico('gear'), 'Einstellen')), list), { onclose: () => { if (this.draw === draw) this.draw = null; } }); this.draw = draw; draw();
  }

  /** Einstellungen: jede Art einzeln, alles aus, Ruhezeiten und die Erlaubnis des Geräts. */
  settings(back) {
    const { app } = this, n = app.s.notify, box = h('div', { class: 'opts' }), save = () => { play('tap'); app.save(); app.plan?.(); draw(); };
    const sw = (sym, text, on, flip, dim) => h('button', { class: `opt${dim ? ' dim' : ''}`, role: 'switch', 'aria-checked': String(on), disabled: dim, onclick: () => { flip(); save(); } }, ico(sym), h('span', { text }), h('i', { class: 'switch' }));
    const hour = (label, key) => h('label', {}, h('span', { text: label }), h('select', { 'aria-label': `Ruhezeit ${label}`, onchange: e => { n.quiet[key] = +e.target.value; save(); } }, Array.from({ length: 24 }, (_, i) => h('option', { value: i, selected: n.quiet[key] === i }, `${i} Uhr`))));
    const phone = () => {
      const st = notifyState(); if (st === 'granted' && push.ready && n.all) {
        if (push.on) return h('div', {}, h('p', { class: 'note devline' }, ico('check'), h('span', { text: 'Dieses Gerät zeigt Mitteilungen, auch wenn Capybande geschlossen ist.' })), h('button', { class: 'btn small pale wide', onclick: async () => { play('tap'); toast(await push.test(app.needs()) ? 'Schließe jetzt die App. Die Probe kommt in etwa 15 Sekunden.' : 'Das ging gerade nicht. Bitte noch einmal versuchen.', 'bell', 5000); } }, ico('bell'), 'Probe schicken'));
        if (push.why) return h('div', {}, h('p', { class: 'note devline' }, ico('close'), h('span', { text: `Die Anmeldung für die geschlossene App hat nicht geklappt. (${push.why})` })), h('button', { class: 'btn small wide', onclick: () => { play('tap'); push.why = ''; draw(); app.plan(true); } }, 'Noch einmal versuchen'));
        return h('p', { class: 'note devline' }, ico('bell'), h('span', { text: 'Die Verbindung für die geschlossene App wird gerade eingerichtet …' }));
      }
      if (st === 'granted') return h('p', { class: 'note devline' }, ico('check'), h('span', { text: push.ready ? 'Dieses Gerät darf Mitteilungen zeigen. Du hast sie hier ausgeschaltet.' : 'Dieses Gerät zeigt Mitteilungen, solange Capybande offen oder gerade erst im Hintergrund ist. Bei ganz geschlossener App kommt noch nichts an.' }));
      if (st === 'default') return h('button', { class: 'btn green wide', onclick: async () => { await askNotify(); app.s.notifyAsked = true; app.save(); await app.plan?.(true); draw(); } }, ico('bell'), 'Auf diesem Gerät erlauben');
      if (st === 'denied') return h('p', { class: 'note devline' }, ico('close'), h('span', { text: 'Dieses Gerät blockiert Mitteilungen. Erlauben kannst du sie in den Einstellungen des Handys unter Mitteilungen, Capybande.' }));
      return h('div', {}, h('p', { class: 'note', text: isIOS && !standalone() ? 'Auf dem iPhone gehen Mitteilungen nur, wenn Capybande als App auf dem Home-Bildschirm liegt (ab iOS 16.4).' : 'Dieses Gerät kann hier keine Mitteilungen auf dem Sperrbildschirm zeigen. In der Glocke siehst du trotzdem alles.' }), isIOS && !standalone() ? h('button', { class: 'btn wide', onclick: () => app.installGuide() }, ico('addbox'), 'So geht es') : null);
    };
    const draw = () => box.replaceChildren(phone(), sw('bell', 'Alle Mitteilungen', n.all, () => { n.all = !n.all; }), ...Object.entries(N.KINDS).map(([k, v]) => sw(v.sym, v.name, n.all && !n.off[k], () => { if (n.off[k]) delete n.off[k]; else n.off[k] = true; }, !n.all)),
      sw('bett', 'Ruhezeiten', n.quiet.on, () => { n.quiet.on = !n.quiet.on; }), h('div', { class: 'hours', hidden: !n.quiet.on }, hour('von', 'from'), hour('bis', 'to')), h('p', { class: 'note', text: 'In der Ruhezeit bleibt dein Gerät still. Jede Schwelle meldet sich nur einmal, bis es deinem Capy wieder gut geht.' }));
    draw(); sheet('Benachrichtigungen', box, { back: back && (() => { play('tap'); back(); }), onclose: () => { if (push.changed === draw) push.changed = () => {}; } }); push.changed = draw; if (n.all && !push.on) app.plan?.(true);
  }
  /** Einmal am Anfang fragen. Erst nach dem Ja kommt die Frage des Geräts. */
  ask() {
    const { app } = this; if (!canNotify() || notifyState() !== 'default' || app.s.notifyAsked) return;
    pop('Mitteilungen', [h('h2', { text: 'Bescheid sagen?' }), T.portrait(document.createElement('canvas'), app.s.capys.find(c => c.id === app.s.active) || app.s.capys[0], 110, { eyes: 'happy', open: 0.5 }), h('p', { text: 'Soll Capybande dir Bescheid sagen, wenn ein Freund schreibt oder spielen möchte, oder wenn dein Capy etwas braucht?' }),
      h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: () => { app.s.notifyAsked = true; app.save(); close(); } }, 'Nein, danke'), h('button', { class: 'btn green', onclick: async () => { app.s.notifyAsked = true; app.save(); const st = await askNotify(); close(); if (st === 'granted') { toast('Alles klar, du bekommst Bescheid!', 'bell', 2600); app.plan?.(true); } else toast('Du kannst es später in den Einstellungen anschalten.', 'bell', 3000); } }, 'Ja, gerne'))]);
  }
}
