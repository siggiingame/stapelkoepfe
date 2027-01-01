// Die Capy-Insel im Spiel: öffnen, laufen, Aufgaben, Gespräche, Bauen, zusammen spielen.

import { h, ico, pop, sheet, close, dialogOpen, toast } from '../ui.js';
import { play, musicMode } from '../sound.js';
import { buzz } from '../haptic.js';
import { holdGame } from '../games.js';
import { active } from '../state.js';
import { drawCapy } from '../capy.js';
import { at } from '../pen.js';
import { Spiel, FELDER, zoneName } from './spiel.js';
import { Welt, EINGANG } from './welt.js';
import { neueInsel, MAX_INSELN, putzName, get, set, add, sum, uhr, wetter, schlafBis, stufe, herzStufe, HERZEN, heute } from './stand.js';
import { KAPITEL, SCHRITTE } from './geschichte.js';
import { LEUTE, IDS } from './leute.js';
import { karte, stelle, FELD, BRUECKEN } from './karten.js';
import { BAU, QUELLE, FISCHE, nameVon } from './waren.js';
import { drawTier, muetze } from './tiere.js';
import { symbol, bild, fund, ware } from './bilder.js';
import { spiele } from './mini.js';
import { SZENEN, abspann } from './szenen.js';
import { gesicht } from './funk.js';
import * as F from './fenster.js';

const heuteTag = () => new Date().toLocaleDateString('sv'), fein = s => s.replace(/\*([^*]+)\*/g, '($1)');
/** Feste Einrichtung der Häuser: [Möbel, Feld x, Feld y]. Alles Weitere stellen die Spieler selbst auf. */
const ZIMMER = { huette: [['teppich', 6.5, 6.6]], werkstatt: [['regal', 2.6, 3.9], ['kiste', 10.4, 4.3], ['tisch', 6.5, 5.2], ['fass', 10.6, 8.6]], aquarium: [['aqua', 2.6, 4.2], ['aqua', 5.2, 4.2], ['aqua', 7.8, 4.2], ['aqua', 10.4, 4.2], ['bank', 6.5, 7.8]], hof: [['kiste', 2.4, 4.3], ['fass', 10.6, 4.3], ['kiste', 10.4, 8.4], ['teppich', 6.5, 7]], restaurant: [['ofen', 2.6, 4.4], ['tisch', 5.2, 6.2], ['tisch', 9.4, 6.2], ['stuhl', 4, 6.4], ['stuhl', 10.6, 6.4], ['regal', 9.8, 3.9], ['tisch', 7.3, 8.5]], nest: [['bett', 2.8, 4.8], ['bett', 10.2, 4.8], ['teppich', 6.5, 6.8], ['lampe', 6.5, 4.2]], museum: [['statue', 2.8, 4.6], ['kristalldeko', 5.6, 4.4], ['bild', 8, 4.1], ['statue', 10.4, 4.6], ['bank', 6.5, 8]], turm: [['regal', 3, 4], ['lampe', 9.8, 4.4], ['kiste', 10.4, 8.3]] };
const WOHNEN = [['bett', 2.9, 5.1], ['teppich', 6.8, 7], ['lampe', 5, 4.2]], EXTRA = ['regal', 'topf', 'tisch', 'fass', 'bild', 'sofa', 'kiste'];
const WETTER = { sonne: 'Sonnig', wind: 'Windig', regen: 'Regen', schnee: 'Schnee', sturm: 'Sturm', nebel: 'Nebel', drin: '' };
const SPRUCH = ['Komm her!', 'Schau mal!', 'Ich hab dich lieb', 'Danke!', 'Folge mir', 'Hunger!', 'Gute Nacht'];
/** Gesten: Name, ab welcher gemeinsamen Herzstufe, braucht den Partner in der Nähe */
const GESTEN = { wink: ['Winken', 1], jubel: ['Jubeln', 1], sitz: ['Hinsetzen', 1], tanz: ['Tanzen', 1], herz: ['Herz zeigen', 1], schlaf: ['Schlafen', 1], kuschel: ['Kuscheln', 2, 1], kuss: ['Küsschen', 3, 1] };

let offen = null;
export const inselOffen = () => !!offen;
/** Wird vom Spiel gerufen. ctx: { app, freunde() } */
export async function oeffne(app, freunde) {
  if (offen) return; const a = app.s.insel; offen = new Insel(app, freunde); if (!Object.keys(a.liste).length) return offen.gruenden(); return offen.betrete(a.aktiv);
}

class Insel {
  constructor(app, freunde) {
    this.app = app; this.freunde = freunde; this.root = document.getElementById('game'); holdGame(true); app.stage.stop(); close(true); document.getElementById('ui').hidden = true; this.root.hidden = false; this.root.replaceChildren(); this.box = h('div', { class: 'insel' }); this.root.append(this.box); musicMode('home'); this.beschaeftigt = 0; this.fertig = [];
    this.sicht = () => { if (document.hidden) { this.funk?.tschuess(this.id, this.eintrag); app.save(); cancelAnimationFrame(this.raf); this.raf = 0; } else if (this.welt) this.los(); }; document.addEventListener('visibilitychange', this.sicht);
  }
  get alle() { return this.besuch ? this.fremd : this.app.s.insel; }
  get funk() { return this.freunde()?.funk || null; }
  get eintrag() { return this.besuch || this.app.s.insel.liste[this.id]; }
  get look() { const c = active(this.app.s); return { fur: c.fur, genes: c.genes, form: c.form, hero: c.hero, outfit: { ...c.outfit } }; }
  get name() { return active(this.app.s)?.name || 'Capy'; }
  get st() { return this.eintrag.st; }
  get tag() { return heuteTag(); }
  muenzen(n, text) { if (!n) return; this.app.s.coins += n; this.app.save(); toast(text || `${n} Münzen`, 'coin', 2600); play('coin'); }

  ende() {
    if (!offen) return; offen = null; cancelAnimationFrame(this.raf); clearInterval(this.uhrwerk); document.removeEventListener('visibilitychange', this.sicht); if (this.eintrag && !this.besuch && this.welt) this.ort(); this.funk?.tschuess(this.id, this.eintrag); if (this.funk) { this.funk.hoerer = null; if (this.besuch) this.funk.besuchEnde(); }
    this.welt?.weg_(); close(true); this.root.hidden = true; this.root.replaceChildren(); holdGame(false); document.getElementById('ui').hidden = false; this.app.save(); this.app.done(); this.app.enter(this.app.stage.room); this.app.stage.start(); this.app.news();
  }

  /* ---------- Gründen, auswählen, laden ---------- */

  gruenden() {
    const name = h('input', { type: 'text', maxlength: '20', value: 'Herzinsel', 'aria-label': 'Name der Insel', enterkeyhint: 'done' }), post = this.funk?.offen || [], k = h('canvas', { class: 'igrund' }); this.raf && cancelAnimationFrame(this.raf); const t0 = performance.now(), mal = () => { if (!k.isConnected) return; const W = k.clientWidth, H = k.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (k.width !== Math.round(W * d)) { k.width = Math.round(W * d); k.height = Math.round(H * d); } const c = k.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); SZENEN.post(c, W, H * 0.72, (performance.now() - t0) / 1000, { ich: this.look }); requestAnimationFrame(mal); };
    const los = () => { const id = neueInsel(this.app.s.insel, name.value); if (!id) return toast(`Mehr als ${MAX_INSELN} Inseln gehen nicht.`, 'close'); play('yay'); new Spiel(this.app.s.insel, id).start(); this.app.save(); this.funk?.start(); this.betrete(id); };
    this.welt?.weg_(); this.welt = null; this.box.replaceChildren(k, h('div', { class: 'ikopf' }, h('button', { class: 'round', icon: 'back', 'aria-label': 'Zurück zur Wiese', onclick: () => { play('tap'); this.ende(); } })), h('form', { class: 'istart', onsubmit: e => { e.preventDefault(); los(); } }, h('h2', { text: 'Eure Capy-Insel' }), h('p', { text: 'Eine eigene Insel zum Erkunden, Bauen und Träumen. Allein oder mit deinem Lieblingsmenschen.' }), h('label', {}, h('span', { text: 'Wie soll sie heißen?' }), name), h('button', { class: 'btn green wide', type: 'submit' }, ico('insel'), 'Insel gründen'), ...post.map(q => h('button', { class: 'btn wide', type: 'button', onclick: () => F.einladung(this, q) }, ico('heart'), `Einladung von ${q.m.name}`)), Object.keys(this.app.s.insel.liste).length ? h('button', { class: 'btn pale wide', type: 'button', onclick: () => this.betrete(this.app.s.insel.aktiv) }, 'Zurück zur Insel') : null)); mal();
  }
  /** Öffnet eine Insel. besuch: eine fremde, auf der man nur Gast ist. */
  async betrete(id, besuch) {
    if (this.welt) { if (!this.besuch) this.ort(); this.funk?.tschuess(this.id, this.eintrag); this.welt.weg_(); this.welt = null; cancelAnimationFrame(this.raf); } clearInterval(this.uhrwerk); close(true); if (this.besuch && !besuch) this.funk?.besuchEnde(); this.besuch = besuch || null; if (besuch) this.fremd = { ich: this.app.s.insel.ich, aktiv: besuch.id, liste: { [besuch.id]: besuch }, geholt: {}, tag: null }; else this.app.s.insel.aktiv = id; this.id = id; if (this.funk) { this.funk.hoerer = (...x) => this.funkt(...x); this.funk.start(); }
    if (!get(this.st, 'name')) return this.warten(id); const s = this.spiel = new Spiel(this.alle, id); if (!besuch) { s.lauf(); this.funk?.vorstellen(this.eintrag); } this.aufbauen();
  }
  warten(id) {
    const lang = h('p', { text: 'Die Insel wird geholt …' }); this.box.replaceChildren(h('div', { class: 'ikopf' }, h('button', { class: 'round', icon: 'back', 'aria-label': 'Zurück zur Wiese', onclick: () => this.ende() })), h('div', { class: 'istart' }, h('div', { class: 'iwarte' }, ico('insel')), h('h2', { text: this.eintrag.name || 'Gemeinsame Insel' }), lang, h('button', { class: 'btn pale wide', onclick: () => { const a = Object.keys(this.app.s.insel.liste).find(x => x !== id && get(this.app.s.insel.liste[x].st, 'name')); a ? this.betrete(a) : this.gruenden(); } }, 'Zu meiner eigenen Insel'))); this.wartet = id; setTimeout(() => { if (this.wartet === id) lang.textContent = 'Das dauert gerade etwas. Die Insel kommt an, sobald dein Freund online ist. Sie erscheint dann von selbst.'; }, 12000);
  }
  ort() { const w = this.welt; if (!w || !this.eintrag || this.besuch) return; const [x, y] = w.id === 'insel' ? [w.ich.x, w.ich.y] : this.zurueck || [48.5 * FELD, 72 * FELD]; this.eintrag.ort = ['insel', Math.round(x), Math.round(y)]; }

  aufbauen() {
    this.wartet = null; const k = h('canvas', { class: 'iwelt', role: 'img', 'aria-label': 'Die Insel. Tippe, um zu laufen.' }), rund = (icon, name, fn, cls = '') => h('button', { class: `round ${cls}`, 'aria-label': name, onclick: () => { if (this.beschaeftigt) return; play('tap'); fn(); } }, ico(icon), h('span', { class: 'badge new', hidden: true, text: '!' }));
    this.auftrag = h('button', { class: 'iauftrag', onclick: () => { if (this.beschaeftigt) return; play('tap'); F.aufgaben(this); } }); this.zeit = h('div', { class: 'izeit' }); this.tat = h('button', { class: 'btn green itat', hidden: true, onclick: () => { const o = this.nah; if (o && !this.beschaeftigt) this.aktion(o); } }); this.leiste = h('div', { class: 'isetz', hidden: true }); this.da = h('div', { class: 'ida' });
    this.kn = { karte: rund('karte', 'Karte', () => F.landkarte(this)), sack: rund('rucksack', 'Rucksack', () => F.rucksack(this)), bau: rund('hammer', 'Bauen und herstellen', () => F.werkbank(this)), leute: rund('leute', 'Bewohner', () => F.bewohner(this)), herz: rund('heart', 'Inselpartner und Album', () => F.partner(this)) };
    const gast = !!this.besuch; this.box.replaceChildren(k, h('div', { class: 'ikopf' }, h('button', { class: 'round', icon: 'back', 'aria-label': 'Zurück zur Wiese', onclick: () => { play('tap'); this.ende(); } }), gast ? h('div', { class: 'iauftrag' }, h('b', { text: get(this.st, 'name') }), h('small', { text: 'Du bist zu Besuch' })) : this.auftrag), h('div', { class: 'iseite' }, this.zeit, this.kn.karte, ...(gast ? [] : [this.kn.sack, this.kn.bau, this.kn.leute, this.kn.herz])), h('div', { class: 'iunten' }, rund('smile', 'Gesten', () => F.gesten(this), 'igeste'), this.tat), this.da, this.leiste); if (gast) this.auftrag = h('div');
    const w = this.welt = new Welt(k, this.spiel, this.look, { aktion: o => this.aktion(o), setzen: (x, y) => this.setzen(x, y), karte: id => this.karteNeu(id), wichtig: n => this.wichtig(n), marke: n => this.marke(n), schritt: b => this.schritte(b), geht: () => { this.welt.ich.sagt = null; } }); w.gast = gast; w.rand = { o: 130, u: 120, s: 40 }; w.ich.muetze = this.spiel.get(`k:${this.alle.ich}`); w.ich.key = 'ich';
    const o = this.eintrag.ort; this.zurueck = null; w.betritt('insel', o?.[1], o?.[2]); this.groesse?.disconnect(); this.groesse = new ResizeObserver(() => w.resize()); this.groesse.observe(k); window.__insel = this; this.uhrwerk = setInterval(() => this.sekunde(), 500); this.sekunde(); this.los(); if (!gast) this.weiter();
  }
  los() { if (this.raf) cancelAnimationFrame(this.raf); let alt = performance.now(); const lauf = now => { if (!offen) return; const dt = Math.min(0.05, (now - alt) / 1000); alt = now; if (!this.verdeckt) { this.takt(dt); this.welt?.takt(dt); } this.raf = requestAnimationFrame(lauf); }; this.raf = requestAnimationFrame(lauf); }
  takt() {
    const w = this.welt; if (!w) return; w.gesperrt = !!this.beschaeftigt || dialogOpen(); if (w.ich.geh > 0.1) this.ging = w.t; this.nr = (this.nr || 0) + 1; if (this.nr % 6) return; const o = w.gesperrt || w.setzt ? null : w.nah() || (w.baby && Math.hypot(w.baby.x - w.ich.x, w.baby.y - w.ich.y) < 74 && w.t - (this.ging || 0) > 2 ? { art: 'baby' } : null), l = o && this.wort(o); this.nah = l ? o : null; if (l !== this.tatWort) { this.tatWort = l; this.tat.hidden = !l; if (l) this.tat.replaceChildren(l); }
    if (this.nr % 12 === 0) { this.ankunft(); this.richtung(); this.mitspieler(); }
  }
  sekunde() {
    const st = this.st, w = this.welt; if (!w || !st) return; const u = uhr(st), text = `${String(Math.floor(u)).padStart(2, '0')}:${String(Math.floor(u % 1 * 6) * 10).padStart(2, '0')}`, wt = WETTER[w.wetter] || ''; const neu = `${text}${wt}`; if (neu !== this.zeitText) { this.zeitText = neu; this.zeit.replaceChildren(h('b', { text }), ...(wt ? [h('small', { text: wt })] : [])); } w.sturm = !this.besuch && !!this.spiel.schritt?.sturm;
    const voll = Object.keys(FELDER).some(i => this.spiel.feld(i)?.reif); this.reif = voll; this.abzeichen();
  }
  abzeichen() { const b = (k, an) => { const e = this.kn?.[k]?.querySelector('.badge'); if (e) e.hidden = !an; }; if (this.besuch) return; b('leute', this.spiel.leute.some(w => this.spiel.frei(w))); b('herz', !!this.funk?.offen.length); }

  /* ---------- Karten und Wege ---------- */

  karteNeu(id) {
    const w = this.welt; w.fest_ = null; w.ich.pfad = null; if (id.startsWith('i:')) { const q = id.slice(2), wer = q.startsWith('h_') ? q.slice(2) : null, n = wer ? IDS.indexOf(wer) : 0, l = wer ? [...WOHNEN, [EXTRA[n % EXTRA.length], 10.2, 4.3], [EXTRA[(n * 3 + 2) % EXTRA.length], 10.3, 8.4]] : ZIMMER[q] || []; w.fest_ = l.map(([a, x, y]) => ({ a, x: x * FELD, y: y * FELD })); } this.ziele();
  }
  gehe(id, x, y) { const w = this.welt; play('whoosh'); this.box.classList.add('dunkel'); setTimeout(() => { if (!this.welt) return; if (w.id === 'insel' && id !== 'insel') this.zurueck = [w.ich.x, w.ich.y]; if (id === 'insel') { const z = w.id.startsWith('i:') ? this.zurueck : EINGANG[w.id]?.map(v => v * FELD); w.betritt('insel', ...(x ? [x, y] : z || [])); } else w.betritt(id, x, y); w.folgt = w.folgt && this.folger(); this.box.classList.remove('dunkel'); }, 260); }
  /** Was es an der Stelle zu tun gibt, zum Beispiel kochen in der Küche. */
  stationen() {
    const s = this.spiel, w = this.welt, out = [], da = (tu, x, y, wort, weit = 74) => out.push({ art: 'fund', tu, x: x * FELD, y: y * FELD, wort, weit, mass: [44, 70] }); if (this.besuch) return out;
    if (w.id === 'i:restaurant') da('kochen', 2.6, 5.2, 'Kochen'); if (w.id === 'i:huette') da('schlafen', 6.5, 6.6, 'Ausruhen'); if (w.id === 'i:werkstatt') da('werken', 6.5, 5.8, 'Werkbank'); if (w.id === 'i:aquarium') da('fische', 6.5, 5, 'Fische ansehen', 130); if (w.id === 'i:museum') da('sammlung', 6.5, 5, 'Sammlung ansehen', 130); if (w.id === 'i:hof') da('eier', 10.4, 8.4, 'Eier suchen', 84); if (w.id === 'i:turm') da('ausblick', 6.5, 5, 'In die Ferne schauen', 120);
    if (w.id === 'insel' && s.offen('see') && s.hat('angel')) { const [, x, y] = stelle('see+4.1,1'); out.push({ art: 'fund', tu: 'angelnSee', x, y, wort: 'Angeln', weit: 74, mass: [40, 40] }); } return out;
  }
  ziele() {
    const w = this.welt, s = this.spiel; if (!w) return; const out = this.stationen(), setz = (ort, mehr) => { const [m, x, y] = stelle(ort); if (m === w.id) out.push({ art: 'ziel', x, y, weit: 84, mass: [44, 70], ...mehr }); };
    if (!this.besuch) for (const q of s.aktiv) { if (!q.geber && !this.gehoert(q)) continue; if (q.t === 'mini') setz(q.ort, { q, wort: TUN[q.g] || 'Los' }); else if (q.t === 'finde') q.ort.forEach((o, i) => { if (!s.get(`m:${q.id}:${i}`)) setz(o, { art: 'fund', bild: q.bild, q, i, wort: q.bild === 'huhn' ? 'Einfangen' : q.bild === 'notruf' ? 'Helfen' : 'Ansehen' }); }); else if (q.t === 'trag') { if (w.ich.traegt) setz(q.zu, { q, tu: 'ab', wort: 'Ablegen' }); else if (s.stand(q)[0] < (q.n || 1)) setz(q.von, { art: 'fund', bild: q.bild, q, tu: 'auf', wort: `${q.was} tragen` }); } else if (q.t === 'geh') setz(q.ort, { q, tu: 'da' }); }
    if (w.ich.traegt && !s.aktiv.some(q => q.t === 'trag' && q.bild === w.ich.traegt)) w.ich.traegt = null; w.ziele = out; this.abzeichen();
  }
  gehoert(q) { return !q.vor || !!this.app.s.insel.geholt[`${this.id}:v${q.id}`]; }
  wichtig(wer) { return !this.besuch && this.spiel.aktiv.some(q => q.wer === wer && (q.t === 'rede' || q.t === 'bring') && !(q.geber && q.t === 'bring')); }
  marke(wer) { if (this.besuch || this.beschaeftigt) return null; const s = this.spiel; for (const q of s.aktiv) if (q.wer === wer && (q.t === 'rede' || (q.t === 'bring' && s.hat(q.i) >= q.n))) return 'fertig'; return s.frei(wer) ? 'neu' : null; }
  get fokus() { const s = this.spiel; return s.neben.find(q => q.id === this.wahl) || s.schritt || s.neben[0] || null; }
  /** Wohin zeigt der Pfeil? */
  richtung() {
    const w = this.welt, s = this.spiel, q = this.besuch ? null : this.fokus; if (!q || w.setzt) { w.zeigeZu = null; return; } const zu = o => w.richtung(o), person = p => { const n = w.leute.get(p); return n?.da ? [n.x, n.y] : zu(s.treff(p)); }, bau = b => zu(`insel:${BAU[b].x},${BAU[b].y + 0.7}`), ware_ = i => { const d = w.quelleVon(i); if (d) return [d.x, d.y]; const kr = Object.entries(QUELLE).filter(([, v]) => v[0] === i).map(([k]) => k); for (const m of ['hoehle', 'meer', 'insel', 'palmen']) if ((m === 'insel' || s.offen(m)) && m !== w.id && karte(m).dinge.some(d => kr.includes(d.k))) return zu(m === 'insel' ? 'dorf' : m); return null; }; let z = null;
    if (['geh', 'mini'].includes(q.t)) z = zu(q.ort); else if (q.t === 'finde') { let d = 1e9; q.ort.forEach((o, i) => { if (s.get(`m:${q.id}:${i}`)) return; const p = zu(o); if (!p) return; const e = Math.hypot(p[0] - w.ich.x, p[1] - w.ich.y); if (e < d) { d = e; z = p; } }); } else if (q.t === 'trag') z = zu(w.ich.traegt ? q.zu : q.von); else if (q.t === 'rede') z = person(q.wer); else if (q.t === 'bring') z = s.hat(q.i) >= q.n ? person(q.wer) : ware_(q.i); else if (q.t === 'sammle') z = ware_(q.i); else if (q.t === 'bau') z = Object.entries(BAU[q.b].k).every(([i, n]) => s.hat(i) >= n) ? bau(q.b) : ware_(Object.entries(BAU[q.b].k).find(([i, n]) => s.hat(i) < n)[0]); else if (['pflanz', 'giess', 'ernte'].includes(q.t)) z = zu('insel:69,57'); else if (q.t === 'koch') z = s.gebaut('restaurant') && w.id === 'i:restaurant' ? [130, 260] : bau('feuer'); else if (q.t === 'arten') z = bau('steg'); else if (q.t === 'stell' && q.ort) z = zu(q.ort);
    w.zeigeZu = z;
  }
  /** Steht man dort, wo die Aufgabe hinführt? */
  ankunft() { const w = this.welt; if (this.beschaeftigt || this.besuch || dialogOpen()) return; for (const z of w.ziele) if (z.tu === 'da' && Math.hypot(z.x - w.ich.x, z.y - w.ich.y) < 96 && (!z.q.folgt || w.folgt === z.q.folgt || !this.spiel.da(z.q.folgt))) { w.ich.pfad = null; return this.melde({ t: 'geh', q: z.q.id }); } }
  folger() { return this.spiel.neben.find(q => q.folgt && q.t === 'geh')?.folgt || null; }
  schritte(b) { if ((this.fuss = (this.fuss || 0) + 1) % 4 === 0 && b >= 0) play('tick'); }

  /* ---------- Erzählen ---------- */

  /** Zeigt Dialogzeilen nacheinander. Liefert true, wenn alles gelesen wurde, auch bei „Überspringen“. */
  async erzaehl(zeilen, wahl) {
    this.beschaeftigt++; const b = h('div', { class: 'irede', role: 'dialog', 'aria-live': 'polite' }); this.box.append(b); this.box.classList.add('redet'); let weg = false, antwort = null; const baby = get(this.st, 'baby') || 'das Baby';
    const voll = zeilen.flatMap(z => z === '{erinnerungen}' ? this.erinnert() : [z]);
    for (const [nr, z] of voll.entries()) { if (weg || !offen) break; const m = /^(\w*):([\s\S]*)$/.exec(z) || [0, '', z], wer = m[1], text = fein(m[2].replaceAll('{baby}', baby)), letzte = nr === voll.length - 1, name = wer === 'ich' ? this.name : LEUTE[wer]?.name || ''; const p = h('p', {}), knopf = h('div', { class: 'iwahl' });
      const gesicht_ = wer ? bild(92, (c, W, H) => at(c, W / 2, H * (wer === 'ich' ? 1.52 : 1.42), () => wer === 'ich' ? drawCapy(c, this.look, { eyes: 'open', mouth: 'smile', open: 0.3 }) : drawTier(c, wer, { open: 0.35, eyes: /!$/.test(text) ? 'wide' : 'open' }), 0, wer === 'ich' ? 0.42 : 0.48)) : null; b.className = `irede${wer ? '' : ' still'}`; b.replaceChildren(...(gesicht_ ? [h('div', { class: 'ikopfbild' }, gesicht_)] : []), h('div', { class: 'itext' }, name ? h('b', { text: name }) : null, p), knopf, ...(voll.length > 2 && !letzte ? [h('button', { class: 'iweg', onclick: e => { e.stopPropagation(); weg = true; b.click(); } }, 'Überspringen')] : []));
      if (wer && wer !== 'ich') play('pop'); await new Promise(ok => { let i = 0, zu = false; const t0 = performance.now(), fertig = () => { i = text.length; p.textContent = text; if (letzte && wahl?.length && !knopf.childElementCount) knopf.replaceChildren(...wahl.map(([t, v, sym, cls]) => h('button', { class: `btn small ${cls || ''}`, onclick: e => { e.stopPropagation(); play('tap'); antwort = v; zu = true; raus(); } }, sym ? ico(sym) : null, t))); else if (!letzte || !wahl?.length) b.classList.add('bereit'); }, raus = () => { removeEventListener('keydown', taste); ok(); }, tick = () => { if (zu || i >= text.length || !b.isConnected) return; i = Math.min(text.length, Math.floor((performance.now() - t0) / 20)); p.textContent = text.slice(0, i); if (i >= text.length) fertig(); else requestAnimationFrame(tick); };
        b.classList.remove('bereit'); b.onclick = () => { if (performance.now() - t0 < 160 && !weg) return; if (i < text.length && !weg) return fertig(); if (letzte && wahl?.length && !weg) return; zu = true; play('tap'); raus(); }; const taste = e => { if ((e.key === ' ' || e.key === 'Enter') && e.target.tagName !== 'BUTTON') { e.preventDefault(); b.click(); } }; addEventListener('keydown', taste); if (matchMedia('(prefers-reduced-motion: reduce)').matches) fertig(); else tick(); }); }
    b.remove(); this.box.classList.remove('redet'); this.beschaeftigt--; return antwort;
  }
  erinnert() { const a = this.spiel.album; if (!a.length) return []; const w = [a[0], a[Math.floor(a.length / 3)], a[Math.floor(a.length * 2 / 3)], a.at(-2) || a[0]], d = t => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }); return [`:In den Blüten schimmern eure Erinnerungen: „${w[0].titel}“, damals am ${d(w[0].at)}.`, ...[...new Set(w.slice(1))].map(e => `:„${e.titel}“, am ${d(e.at)}.`), `:${this.spiel.album.length} Erinnerungen trägt der Baum inzwischen. Jede davon hat ihn ein Stück wachsen lassen.`]; }
  async szene(name, zeilen, o = {}) {
    this.beschaeftigt++; this.verdeckt = true; const k = h('canvas', { class: 'iszene' }); this.box.append(k); const c = k.getContext('2d'), t0 = performance.now(), z = this.funk?.zweiter(this.eintrag), v = Object.entries(this.st.l).find(([q]) => q.startsWith('i:') && q.slice(2) !== this.alle.ich)?.[1][0], du = v ? gesicht(v) : null, daten = { ich: this.look, du, baby: !!this.spiel.get('g:baby'), insel: get(this.st, 'name'), namen: [this.funk?.book.name || this.name, ...(z ? [z.name] : [])], album: this.spiel.album, leute: this.spiel.leute }; let credits = null, aus = null;
    const mal = () => { if (!k.isConnected) return; const W = k.clientWidth, H = k.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (k.width !== Math.round(W * d) || k.height !== Math.round(H * d)) { k.width = Math.round(W * d); k.height = Math.round(H * d); } c.setTransform(d, 0, 0, d, 0, 0); c.lineCap = c.lineJoin = 'round'; const t = (performance.now() - t0) / 1000; if (credits) { if (abspann(c, W, H, t - credits, daten)) aus?.(); } else SZENEN[name](c, W, H, t, daten); requestAnimationFrame(mal); }; mal(); play('star');
    await this.erzaehl(zeilen); if (o.abspann) { credits = (performance.now() - t0) / 1000; play('yay'); const kn = h('button', { class: 'btn small pale iabspann', onclick: () => aus?.() }, 'Abspann überspringen'); this.box.append(kn); await new Promise(ok => { aus = ok; }); kn.remove(); } k.remove(); this.verdeckt = false; this.beschaeftigt--;
  }

  /* ---------- Der rote Faden ---------- */

  /** Zeigt, was als Nächstes dran ist. Läuft, bis wieder der Spieler gefragt ist. */
  async weiter() {
    if (this.laeuft || this.besuch) return; this.laeuft = true; const a = this.app.s.insel; try {
      for (let n = 0; n < 40 && offen && this.welt; n++) {
        const s = this.spiel, q = s.schritt; this.neuZeichnen(); this.belohne(); if (!q) break; const k = `${this.id}:v${q.id}`; if (q.erste && !a.geholt[`${k}t`]) { a.geholt[`${k}t`] = 1; await this.titelbild(q.kap); }
        if (q.vor && !a.geholt[k]) { await this.erzaehl(q.vor); a.geholt[k] = 1; this.app.save(); this.ziele(); } if (!offen) break;
        if (q.t === 'szene') { await this.szene(q.bild, q.text, { abspann: q.abspann }); if (!offen) break; if (q.schlaf) schlafBis(this.st); this.fertige(s.melde({ t: 'szene', q: q.id })); await this.nach(); continue; }
        if (q.t === 'name') { const name = await F.babyName(this); if (!name) break; s.set('baby', name); this.fertige(s.melde({ t: 'name', q: q.id })); await this.nach(); continue; } if (q.t === 'brief') { const t = await F.brief(this); if (!t) break; s.set(`brief:${a.ich}`, t); s.merke('brief', 'Ein Brief von Herzen', 'brief'); this.fertige(s.melde({ t: 'brief', q: q.id })); await this.nach(); continue; }
        const f = s.pruef(); if (!f.length) break; this.fertige(f); await this.nach();
      } } finally { this.laeuft = false; this.neuZeichnen(); }
  }
  async titelbild(n) { const e = h('div', { class: 'ikapitel' }, h('small', { text: `Kapitel ${n}` }), h('b', { text: KAPITEL[n - 1].name })); this.beschaeftigt++; this.box.append(e); play('level'); await new Promise(ok => { const t = setTimeout(ok, 2600); e.onclick = () => { clearTimeout(t); ok(); }; }); e.remove(); this.beschaeftigt--; }
  fertige(list) { if (!list.length) return; this.fertig.push(...list); for (const q of list) if (q.id === this.wahl) this.wahl = null; this.geaendert(); this.funk?.stand(this.id, true); }
  /** Erzählt zu Ende, was gerade fertig geworden ist. */
  async nach() {
    while (this.fertig.length && offen) { const q = this.fertig.shift(); play('yay'); buzz('win'); this.welt?.herzen(this.welt.ich.x, this.welt.ich.y, 5); if (q.geber) { await this.erzaehl([`${q.geber}:${q.dank}`]); toast(`Geschafft: ${q.titel}`, 'star', 2600); if (this.welt) this.welt.folgt = this.folger(); await this.stufen(); } else { if (q.t === 'rede') await this.erzaehl(q.text); if (q.nach) await this.erzaehl(q.nach); toast(`Geschafft: ${q.titel}`, 'star', 2600); const l = Object.entries(q.lohn || {}); if (l.length) toast(`Geschenk: ${l.map(([i, n]) => `${n} ${nameVon(i)}`).join(', ')}`, 'gift', 3600); } this.neuZeichnen(); }
  }
  async melde(e) { const f = this.spiel.melde(e); this.geaendert(); if (!f.length) { this.neuZeichnen(); return; } this.fertige(f); if (this.laeuft) return; await this.nach(); return this.weiter(); }
  geaendert() { this.app.save(); this.funk?.stand(this.id); }
  belohne() { if (this.besuch) return; const n = this.spiel.kapitelLohn(); if (n) this.muenzen(n, `Kapitel geschafft: ${n} Münzen`); }
  neuZeichnen() { const w = this.welt; if (!w) return; w.neu(); this.ziele(); if (this.besuch) return; const q = this.fokus; if (!q) { this.auftrag.replaceChildren(h('b', { text: 'Die Insel gehört euch' }), h('small', { text: 'Besuche deine Freunde' })); return; } const [a, n] = this.spiel.stand(q); this.auftrag.replaceChildren(h('small', { text: q.geber ? LEUTE[q.geber].name : `Kapitel ${q.kap}` }), h('b', { text: q.titel }), ...(n > 1 ? [h('i', { text: `${a}/${n}` })] : [])); }
  /** Ist jemand eine Freundschaftsstufe höher gekommen? Dann gibt es etwas dafür. */
  async stufen() { const s = this.spiel, g = this.app.s.insel.geholt; for (const wer of s.leute) { const st = stufe(s.st, wer); for (let n = 2; n <= st; n++) { const k = `${this.id}:f${wer}${n}`; if (g[k]) continue; g[k] = 1; await F.stufe(this, wer, n); } } this.app.save(); }

  /* ---------- Etwas tun ---------- */

  /** Beschriftung des großen Knopfs. */
  wort(o) {
    const s = this.spiel, L = (i, t) => h('span', { class: 'iw' }, i ? symbol(i, 26) : null, t), k = t => this.worte?.[t] || ((this.worte ??= {})[t] = L(null, t)); if (o.art === 'baby') return k(`${s.get('baby') || 'Baby'} kraulen`); if (o.art === 'leute') return k(`Mit ${LEUTE[o.wer].name} reden`); if (o.art === 'andere') { const a = this.welt.andere.get(o.pk); return a ? k(a.emote === 'schlaf' && a.ruht ? `${a.name} ruht sich aus` : `Bei ${a.name}`) : null; }
    if (o.art === 'ziel' || o.art === 'fund') return o.tu === 'da' ? null : k(o.wort || 'Ansehen'); if (o.art === 'haus') { const g = o.g; if (g.haus) return g.steht ? k(`Zu ${LEUTE[g.haus].name}`) : this.besuch ? null : k(`Haus für ${LEUTE[g.haus].name}`); if (!g.steht) return this.besuch || s.kapitel < g.def.kap ? null : k(`${g.def.n} bauen`); if (g.def.innen) return k(`${g.def.n} betreten`); return this.besuch ? null : HAUS[g.bau] ? k(HAUS[g.bau]) : null; }
    if (o.art === 'feld') { const f = s.feld(o.i); return k(!f ? 'Säen' : f.reif ? 'Ernten' : f.nass ? 'Wächst …' : 'Gießen'); } if (o.art === 'tor') return o.nach === 'insel' ? k('Hinausgehen') : this.besuch ? null : k('Ins Waldlabyrinth'); if (o.art === 'quelle') return k(QUELLE[o.d.k][3]); if (o.art === 'sache') return k({ bank: 'Hinsetzen', schaukel: 'Schaukeln', rutsche: 'Rutschen', fernrohr: 'Sterne ansehen', brunnen: 'Wunschbrunnen', herzbaum: 'Herzbaum' }[o.d.k]); if (o.art === 'deko') return k(/^(bett|sofa|sessel|bank|stuhl|ofen|wippe)/.test(o.d.a) ? 'Benutzen' : 'Umstellen'); return null;
  }
  async aktion(o) {
    if (this.beschaeftigt || dialogOpen() || !this.welt) return; const w = this.welt, s = this.spiel; if (this.besuch && !['leute', 'andere', 'haus', 'tor', 'sache'].includes(o.art)) return; w.ich.pfad = null; play('tap'); buzz('tap');
    if (o.art === 'leute') return this.rede(o.wer); if (o.art === 'andere') return F.gesten(this, o.pk); if (o.art === 'baby') return this.kraulen(); if (o.q) return this.aufgabe(o); if (o.tu) return this.station(o.tu); if (o.art === 'haus') return this.haus(o.g); if (o.art === 'tor') return this.gehe(o.nach); if (o.art === 'feld') return this.acker(o.i); if (o.art === 'quelle') return this.pfluecken(o.d); if (o.art === 'sache') return this.sache(o.d); if (o.art === 'deko') return F.dekoMenue(this, o.d);
  }
  async aufgabe(o) {
    const w = this.welt, s = this.spiel, { q } = o; if (q.t === 'finde') { w.herzen(o.x, o.y, 3); play('coin'); return this.melde({ t: 'finde', q: q.id, i: o.i }); } if (q.t === 'mini') { const r = await this.mini(q.g, { ...q, wer: q.geber || q.wer, titel: q.titel }); if (r?.ok) { for (const f of r.fang || []) s.gib(f); return this.melde({ t: 'mini', q: q.id }); } return; }
    if (o.tu === 'auf') { w.ich.traegt = q.bild; play('pop'); this.ziele(); this.richtung(); toast(`Bring es zum Ziel.`, 'hand', 1800); return; } if (o.tu === 'ab') { w.ich.traegt = null; play('land'); buzz('heavy'); return this.melde({ t: 'trag', q: q.id }); }
  }
  async mini(g, o = {}) { this.beschaeftigt++; this.verdeckt = true; this.box.classList.add('spielt'); musicMode('game'); let r; try { r = await spiele(this.root, { g, look: this.look, nacht: this.welt.nacht > 0.5, ...o }); } finally { this.verdeckt = false; this.beschaeftigt--; this.box.classList.remove('spielt'); musicMode('home'); } return r; }

  async rede(wer) {
    const s = this.spiel, w = this.welt, l = LEUTE[wer], n = w.leute.get(wer); w.ich.blick = Math.sign((n?.x || 0) - w.ich.x); if (this.besuch) return this.erzaehl([`${wer}:${l.hallo[Math.floor(Math.random() * l.hallo.length)]}`]);
    for (const q of s.aktiv) { if (q.wer !== wer) continue; if (q.t === 'rede' && !q.geber) { await this.melde({ t: 'rede', q: q.id }); return; } if (q.t === 'rede') { await this.erzaehl([q.text]); return this.melde({ t: 'rede', q: q.id }); } if (q.t === 'bring' && s.hat(q.i) >= q.n) { const ja = await this.erzaehl([`${wer}:Hast du ${q.n} ${nameVon(q.i)} für mich?`], [[`${q.n} ${nameVon(q.i)} geben`, 1, 'gift', 'green'], ['Noch nicht', 0, null, 'pale']]); if (ja) return this.melde({ t: 'bring', q: q.id }); } }
    const e = n?.ev, frei = s.frei(wer), nacht = w.nachtRoh > 0.7, spruch = e ? e[3] : n?.tu === 'schlaf' || (nacht && Math.random() < 0.6) ? l.nacht : w.wetter === 'regen' && Math.random() < 0.6 ? l.regen : s.ende && Math.random() < 0.3 ? l.fertig : l.hallo[Math.floor(Math.random() * l.hallo.length)]; s.plausch(wer, this.tag); this.geaendert();
    const wahl = [...(frei ? [['Kann ich helfen?', 'frei', 'star', '']] : []), ...(l.spiel ? [[l.spiel[1], 'spiel', 'ball', 'green']] : []), ['Schenken', 'gib', 'gift', 'blue'], ...(wer === 'pip' ? [['Tagesaufgabe', 'tag', 'sun', '']] : []), ...(wer === 'fina' && s.gebaut('markt') ? [['Handeln', 'markt', 'coin', '']] : []), ...(wer === 'mathilda' ? [['Samen kaufen', 'saat', 'coin', '']] : []), ...(stufe(s.st, wer) >= 9 ? [['Erzähl von dir', 'gesch', 'heart', '']] : []), ['Tschüss', 0, null, 'pale']];
    const a = await this.erzaehl([`${wer}:${spruch}`], wahl); if (!offen) return; if (a === 'frei') { const ja = await this.erzaehl([`${wer}:${frei.bitte}`], [['Mach ich!', 1, 'check', 'green'], ['Später', 0, null, 'pale']]); if (ja) { s.nimmAn(frei); this.wahl = frei.id; if (frei.folgt) w.folgt = frei.folgt; play('yay'); this.geaendert(); this.neuZeichnen(); toast(`Neue Aufgabe: ${frei.was || F.auftragText(frei)}`, 'quest', 3600); if (s.pruef().length) this.neuZeichnen(); } return this.stufen(); }
    if (a === 'spiel') { const [g, , o] = l.spiel, r = await this.mini(g, { ...o, wer, titel: l.spiel[1] }); if (r?.ok) { for (const f of r.fang || []) s.gib(f); const i = o.lohn || (s.heute(`lohn:${wer}`, 2, this.tag) ? eins(['beere', 'blume', 'holz', 'stein', 'muschel', 'faser']) : null); if (i) { s.gib(i, o.lohn ? 1 : 3); toast(`${o.lohn ? 1 : 3} ${nameVon(i)} von ${l.name}`, 'gift', 2600); } s.spielt(wer, this.tag); w.herzen(n?.x || w.ich.x, n?.y || w.ich.y); await this.melde({ t: 'hab', i: i || 'holz', n: 0 }); } return this.stufen(); }
    if (a === 'gib') return F.schenken(this, wer); if (a === 'tag') return F.tagesaufgabe(this); if (a === 'markt') return F.markt(this); if (a === 'saat') return F.markt(this, 'saat'); if (a === 'gesch') { await this.erzaehl(l.gesch.match(/[^.!?…]+[.!?…]+["“]?\s*/g).reduce((z, t) => { if (z.length && (z.at(-1) + t).length < 130) z[z.length - 1] += t; else z.push(t); return z; }, []).map(t => `${wer}:${t.trim()}`)); return; } return this.stufen();
  }
  kraulen() { const w = this.welt, s = this.spiel; w.herzen(w.baby.x, w.baby.y, 6); play('heart'); buzz('heart'); if (s.heute('baby', 5, this.tag)) { add(s.st, s.ich, 'herz', 1); this.geaendert(); } toast(`${s.get('baby') || 'Das Baby'} gluckst vor Freude.`, 'heart', 1600); }

  pfluecken(d) {
    const w = this.welt, s = this.spiel, [i, n, werkzeug] = QUELLE[d.k]; if (werkzeug && s.hat(werkzeug) < 1) { play('no'); return toast(`Dafür brauchst du: ${nameVon(werkzeug)}. Die gibt es am Hammer-Knopf.`, 'hammer', 3000); } if (this.pflueckt) return; this.pflueckt = true; w.ruettel = { id: d.id, t: w.t }; play(['baum', 'tanne', 'treibholz', 'palme'].includes(d.k) ? 'holz' : ['findling', 'erz', 'kristall'].includes(d.k) ? 'schlag' : 'pop'); buzz('tap');
    setTimeout(() => { this.pflueckt = false; if (!offen || this.welt !== w) return; w.pflueck(d.id); s.gib(i, n); w.plopp(d.x, d.y, i, n); play('bubble'); const mehr = d.k === 'baum' && Math.random() < 0.22 ? 'apfel' : ['erz', 'kristall'].includes(d.k) && Math.random() < 0.12 ? 'edelstein' : null; if (mehr) { s.gib(mehr); w.plopp(d.x, d.y - 20, mehr, 1); toast(`Gefunden: ${nameVon(mehr)}`, 'star', 2000); } this.zaehler(i, n); this.melde({ t: 'hab', i, n }); }, 420);
  }
  zaehler(i, n) { const e = h('div', { class: 'iplus' }, symbol(i, 30), h('b', { text: `+${n}` }), h('small', { text: this.spiel.hat(i) })); this.da.append(e); while (this.da.childElementCount > 3) this.da.firstChild.remove(); setTimeout(() => e.remove(), 1700); }
  acker(i) { const s = this.spiel, f = s.feld(i); if (!f) return F.saeen(this, i); if (f.reif) { const r = s.ernte(i); play('munch'); this.zaehler(r.art, r.n); this.welt.plopp((FELDER[i][0] + 0.5) * FELD, (FELDER[i][1] + 0.5) * FELD, r.art, r.n); this.geaendert(); this.fertige(r.fertig); this.neuZeichnen(); if (r.fertig.length && !this.laeuft) this.nach().then(() => this.weiter()); return; } if (f.nass) return toast(`Noch etwa ${F.dauer(s, i)}.`, 'sun', 1800); const e = s.giess(i); play('splash'); this.geaendert(); this.neuZeichnen(); if (e?.length) { this.fertige(e); this.nach().then(() => this.weiter()); } }
  async haus(g) {
    const s = this.spiel; if (g.haus) return g.steht ? this.gehe(`i:h_${g.haus}`) : F.baue(this, null, g.haus); if (!g.steht) return F.baue(this, g.bau); if (g.def.innen) return this.gehe(`i:${g.bau}`);
    return { feuer: () => F.kochen(this), zelt: () => this.station('schlafen'), steg: () => this.angeln('steg'), glocke: () => this.gehe('meer'), mine: () => this.gehe('hoehle'), markt: () => F.markt(this), buehne: () => this.mini('tanz', { n: 24, wer: s.da('rosa') ? 'rosa' : 'pip', titel: 'Tanz auf der Bühne' }).then(r => r?.ok && this.zuZweit('tanz')), wetter: () => this.erzaehl([`${s.da('fridolin') ? 'fridolin' : ''}:Gerade: ${WETTER[wetter()]}. In ein paar Minuten: ${WETTER[wetter(Date.now() + 480e3)]}. Danach: ${WETTER[wetter(Date.now() + 960e3)]}.`]), boot: () => F.segeln(this), pavillon: () => { this.geste('sitz'); this.zuZweit('sitz'); } }[g.bau]?.();
  }
  async angeln(platz) { const s = this.spiel; if (s.hat('angel') < 1) return toast('Dafür brauchst du eine Angel. Die baust du am Hammer-Knopf.', 'hammer', 3000); const q = s.aktiv.find(q => q.t === 'mini' && q.g === 'angeln' && (q.platz || 'steg') === platz), r = await this.mini('angeln', { platz, n: 3, titel: 'Angeln' }); const f = r?.fang || []; for (const i of f) { s.gib(i); this.zaehler(i, 1); } if (f.length) { if (q && r.ok) await this.melde({ t: 'mini', q: q.id }); await this.melde({ t: 'hab', i: f[0], n: 1 }); } }
  async station(tu) {
    const s = this.spiel, w = this.welt; if (tu === 'kochen') return F.kochen(this); if (tu === 'werken') return F.werkbank(this); if (tu === 'angelnSee') return this.angeln('see'); if (tu === 'fische') return F.sammlung(this, 'fische'); if (tu === 'sammlung') return F.sammlung(this, 'museum'); if (tu === 'ausblick') { const r = await this.mini('sterne', { form: 'baer', titel: 'Sterne über dem Meer' }); return r?.ok && this.zuZweit('sterne'); }
    if (tu === 'eier') { if (!s.gebaut('hof')) return; if (!s.heute('eier', 2, this.tag)) return toast('Heute liegen keine Eier mehr im Stroh.', 'sun', 2200); s.gib('ei', 3); this.zaehler('ei', 3); play('coin'); return this.melde({ t: 'hab', i: 'ei', n: 3 }); }
    if (tu === 'schlafen') { const u = uhr(s.st); this.geste('schlaf'); if (u > 6.5 && u < 18.5) { toast('Ein kleines Nickerchen. Schlafen kannst du ab 18:30 Uhr Inselzeit.', 'bett', 2600); return this.zuZweit('schlaf'); } const ja = await this.erzaehl([':Die Kissen sind warm. Bis zum Morgen schlafen?'], [['Schlafen', 1, 'bett', 'green'], ['Noch nicht', 0, null, 'pale']]); if (!ja) { w.ich.emote = null; return; } this.box.classList.add('dunkel'); play('snore'); await new Promise(r => setTimeout(r, 1400)); schlafBis(s.st); this.geaendert(); this.box.classList.remove('dunkel'); w.ich.emote = null; play('yawn'); toast('Guten Morgen!', 'sun', 2000); this.zuZweit('schlaf'); }
  }
  async sache(d) {
    const s = this.spiel; if (d.k === 'bank') { this.geste('sitz'); return this.zuZweit('sitz'); } if (d.k === 'schaukel' || d.k === 'rutsche') { this.geste('jubel'); play('yay'); return this.zuZweit(d.k); } if (this.besuch) return this.geste('wink');
    if (d.k === 'fernrohr') { const r = await this.mini('sterne', { form: 'krone', n: 3, titel: 'Sterne ansehen' }); return r?.ok && this.zuZweit('sterne'); } if (d.k === 'brunnen') { if (!s.heute('wunsch', 1, this.tag)) return toast('Der Brunnen gluckert nur leise. Morgen hört er wieder zu.', 'star', 2400); const i = eins(['brett', 'seil', 'stoff', 'glas', 'perle', 'honig', 'milch', 'apfel']), n = i === 'brett' ? 4 : 2; await this.erzaehl([':Du wünschst dir etwas. Der Brunnen gluckert. Dann schwappt etwas über den Rand!']); s.gib(i, n); this.zaehler(i, n); play('splash'); return this.melde({ t: 'hab', i, n }); } if (d.k === 'herzbaum') return F.partner(this, 'baum');
  }

  /* ---------- Möbel aufstellen ---------- */

  aufstellen(a, id) { const w = this.welt; if (w.id !== 'insel' && !w.id.startsWith('i:')) return toast('Hier kann man nichts aufstellen.', 'close'); const d = id ? s_(this, id) : null; w.setzt = { a, x: d ? d.x : w.ich.x, y: d ? d.y : w.ich.y + 40, ok: false, id }; w.zeigt = id || null; this.pruefPlatz(); this.leiste.hidden = false; this.box.classList.add('setzt'); this.leiste.replaceChildren(h('p', { text: 'Tippe dorthin, wo es stehen soll.' }), h('button', { class: 'btn green', onclick: () => this.stelleHin() }, ico('check'), 'Aufstellen'), h('button', { class: 'btn pale', onclick: () => this.setzEnde() }, 'Abbrechen')); }
  pruefPlatz() { const w = this.welt, s = w.setzt; s.ok = w.fest(s.x, s.y) && !w.dinge().some(o => ['haus', 'tor'].includes(o.art) && Math.hypot(o.x - s.x, o.y - s.y) < 46) && !w.deko.some(d => d.id !== s.id && !['teppich', 'picknick'].includes(d.a) && !['teppich', 'picknick'].includes(s.a) && Math.hypot(d.x - s.x, d.y - s.y) < 30); }
  setzen(x, y) { const w = this.welt; if (!w.setzt) return false; w.setzt.x = Math.round(x / 10) * 10; w.setzt.y = Math.round(y / 10) * 10; this.pruefPlatz(); play('tick'); return true; }
  async stelleHin() { const w = this.welt, z = w.setzt, s = this.spiel; if (!z.ok) { play('no'); return toast('Da ist kein Platz.', 'close', 1500); } if (z.id) { s.rueck(z.id, z.x, z.y); this.setzEnde(); this.geaendert(); play('land'); return this.neuZeichnen(); } const zone = w.id === 'insel' ? w.m.zonen[w.m.zone[Math.floor(z.y / FELD) * w.m.w + Math.floor(z.x / FELD)]] : w.id, r = s.stell(z.a, w.id, z.x, z.y, zone); if (!r) { play('no'); return toast('Dafür reicht das Material nicht.', 'close'); } play('land'); buzz('heavy'); w.herzen(z.x, z.y, 4); this.geaendert(); const k = s.dekoKosten(z.a); if (!Object.entries(k).every(([i, n]) => s.hat(i) >= n)) this.setzEnde(); else { w.setzt = { ...z, x: z.x + 50, ok: false }; this.pruefPlatz(); } this.neuZeichnen(); if (r.fertig.length) { this.setzEnde(); this.fertige(r.fertig); await this.nach(); this.weiter(); } }
  setzEnde() { const w = this.welt; w.setzt = null; w.zeigt = null; this.leiste.hidden = true; this.box.classList.remove('setzt'); }

  /* ---------- Gesten und Zweisamkeit ---------- */

  geste(e, text) { const i = this.welt.ich; i.pfad = null; i.emote = e; if (text) i.sagt = { text, bis: this.welt.t + 4 }; this.sagNr = (this.sagNr || 0) + 1; if (e === 'herz' || e === 'kuss') this.welt.herzen(i.x, i.y, 5); }
  get partnerNah() { const w = this.welt; for (const [pk, a] of w.andere) if (!a.ruht && a.m === w.id && Math.hypot(a.x - w.ich.x, a.y - w.ich.y) < 150) return { pk, ...a }; return null; }
  /** Etwas zusammen erlebt: das zählt für die gemeinsamen Herzen. */
  zuZweit(was) { const p = this.partnerNah, s = this.spiel; if (!p || this.besuch || p.gast) return; const w = this.welt, vor = herzStufe(s.st); w.herzen((p.x + w.ich.x) / 2, (p.y + w.ich.y) / 2, 9); play('heart'); buzz('heart'); if (s.heute(`z:${was}`, 3, this.tag)) { add(s.st, s.ich, 'herz', 3); s.merke(`zwei:${was}`, { tanz: 'Der erste gemeinsame Tanz', sitz: 'Zusammen auf der Bank', sterne: 'Sterne zu zweit', kuss: 'Das erste Küsschen', kuschel: 'Kuscheln auf der Insel', schlaf: 'Gute Nacht zu zweit', schaukel: 'Um die Wette geschaukelt', rutsche: 'Zusammen gerutscht', herz: 'Ein Herz für dich' }[was] || 'Ein Moment zu zweit', 'herz'); this.geaendert(); if (herzStufe(s.st) > vor) toast(`Herzstufe ${herzStufe(s.st)} erreicht!`, 'heart', 3200); } }
  mitspieler() {
    const w = this.welt, f = this.funk, e = this.eintrag; if (!f || !e) return; const da = f.anwesend(this.id), dort = new Set(da.map(q => q.pk)); for (const q of da) { let a = w.andere.get(q.pk); if (!a || a.ruht) { w.andere.set(q.pk, a = { x: q.x, y: q.y }); if (!this.begruesst?.has(q.pk)) { (this.begruesst ??= new Set()).add(q.pk); toast(`${q.name} ist da!`, 'heart', 2400); play('yay'); } } const sprung = a.m !== q.m || Math.hypot(a.x - q.x, a.y - q.y) > 700; Object.assign(a, { m: q.m, zx: q.x, zy: q.y, name: q.name, emote: q.e, traegt: q.t, muetze: q.mu, ruht: false, gast: q.gast }); if (sprung) { a.x = q.x; a.y = q.y; } if (a.lk !== q.lk) { a.lk = q.lk; a.look = q.look; a.key = `a${q.pk.slice(0, 6)}`; a.nr = `${a.key}_${a.z = (a.z || 0) + 1}`; } if (q.sn !== a.sn) { if (a.sn !== undefined && q.s) { a.sagt = { text: q.s, bis: w.t + 4 }; play('pop'); } if (['kuss', 'herz', 'kuschel'].includes(q.e) && a.sn !== undefined) { w.herzen(q.x, q.y, 6); if (Math.hypot(q.x - w.ich.x, q.y - w.ich.y) < 150) play('heart'); } a.sn = q.sn; } }
    for (const [pk, a] of w.andere) if (!dort.has(pk) && !a.ruht) { w.andere.delete(pk); this.begruesst?.delete(pk); toast(`${a.name} ist gerade gegangen.`, 'hand', 2000); }
    const z = f.zweiter(e), v = z && Object.entries(e.st.l).find(([q]) => q.startsWith('i:') && q.slice(2) !== this.alle.ich)?.[1][0]; if (v && ![...w.andere.values()].some(a => !a.ruht && !a.gast) && !w.andere.has('ruht')) { const look = gesicht(v), heim = this.spiel.gebaut('huette') ? [39.9, 51.4] : this.spiel.gebaut('zelt') ? [41, 53.2] : null; if (look && heim) w.andere.set('ruht', { m: 'insel', x: heim[0] * FELD, y: heim[1] * FELD, zx: heim[0] * FELD, zy: heim[1] * FELD, name: v.name || z.name, look, key: 'ruht', emote: 'schlaf', ruht: true }); } else if (w.andere.has('ruht') && [...w.andere.values()].some(a => !a.ruht && !a.gast)) w.andere.delete('ruht');
    if (z || this.besuch || Object.keys(e.st.l).some(k => k.startsWith('v:') && e.st.l[k][0])) { const i = w.ich; if (da.length || Date.now() - (f.hierAt || 0) > 9000) f.ichBin(this.id, e, { m: w.id, x: Math.round(i.x), y: Math.round(i.y), ...(i.emote ? { e: i.emote } : {}), ...(i.traegt ? { t: i.traegt } : {}), ...(i.sagt?.text ? { s: i.sagt.text } : {}), ...(i.muetze ? { mu: i.muetze } : {}), sn: this.sagNr || 0 }); }
  }
  /** Nachrichten vom anderen Gerät. */
  async funkt(was, ...x) {
    if (was === 'post') { this.abzeichen(); const [art, m, q] = x; if (art === 'einladung' && q.st === 'neu') { toast(`${m.name} lädt dich auf die Insel „${q.name}“ ein.`, 'heart', 4200); play('yay'); if (!this.welt) this.gruenden(); } if (art === 'antwort') toast(q.a === 'ja' ? `${m.name} hat deine Einladung angenommen!` : `${m.name} möchte gerade nicht.`, 'heart', 4000); return; }
    if (was !== 'stand' || x[0] !== this.id) return; if (!this.welt) { if (get(this.st, 'name')) this.betrete(this.id, this.besuch); return; } const neu = [...x[1]], s = this.spiel, q = this.besuch ? [] : SCHRITTE.filter(q => neu.includes(`q:${q.id}`)), von = this.funk.zweiter(this.eintrag)?.name || 'Dein Partner'; if (!this.besuch) s.lauf(); this.neuZeichnen();
    if (q.length) { toast(`${von} hat geschafft: ${q.at(-1).titel}`, 'star', 3600); play('yay'); if (q.length === 1 && !this.beschaeftigt && !this.laeuft && !dialogOpen()) { const e = q[0]; if (e.t === 'szene') await this.szene(e.bild, e.text, { abspann: e.abspann }); else if (e.t === 'rede') await this.erzaehl([...e.text, ...(e.nach || [])]); else if (e.nach) await this.erzaehl(e.nach); } else if (q.length > 1) toast(`${q.length} Aufgaben sind erledigt. Nachlesen kannst du sie im Album.`, 'heart', 4200); this.weiter(); } const b = neu.find(k => k.startsWith('u:')); if (b && !q.length) toast(`${von} hat gebaut: ${BAU[b.slice(2)]?.n}`, 'hammer', 3000); if (neu.some(k => k.startsWith('brief:'))) toast(`${von} hat dir einen Brief geschrieben. Er liegt im Album.`, 'heart', 4000); if (!this.besuch && !this.laeuft && !this.beschaeftigt) this.weiter();
  }
}
const eins = l => l[Math.floor(Math.random() * l.length)], s_ = (i, id) => i.spiel.deko.find(d => d.id === id);
const HAUS = { feuer: 'Kochen', zelt: 'Ausruhen', steg: 'Angeln', glocke: 'Abtauchen', mine: 'In die Höhle', markt: 'Markt', buehne: 'Tanzen', wetter: 'Wetter ablesen', boot: 'Lossegeln', pavillon: 'Hinsetzen' };
const TUN = { angeln: 'Angeln', puzzle: 'Zusammensetzen', sterne: 'Sterne verbinden', spiegel: 'Spiegel drehen', lauf: 'Los geht es', tanz: 'Tanzen', gaeste: 'Gäste bedienen', simon: 'Zuhören', quiz: 'Mitraten', takt: 'Anpacken', suche: 'Suchen', fang: 'Fangen' };
export { GESTEN, SPRUCH };
