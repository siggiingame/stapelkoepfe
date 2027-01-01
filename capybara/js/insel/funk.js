// Die Verbindung zwischen den Inselpartnern: Einladungen, der gemeinsame Stand und wo jeder gerade ist.
//
// Alles geht verschlüsselt über dieselben Server wie Nachrichten. Den Schlüssel einer Insel kennen nur Eingeladene.
//   inselpost|<Empfänger>  Einladung oder Antwort, nur für diesen Freund lesbar
//   insel|<Insel>          der ganze Stand, von jedem Partner einer. Beide lassen sich in jeder Reihenfolge zusammenführen.
//   inselhier|<Insel>      wo jemand gerade steht, etwa jede Sekunde neu

import { KIND, sane, tag, profileOf, guestState } from '../friends/book.js';
import { putz, misch, get, set, putzName, fremdeInsel } from './stand.js';
import { karte } from './karten.js';

const TAGE = 86400, LANG = 60000, KEY = 'capybande-insel', HEX = /^[0-9a-f]{64}$/, ID = /^[0-9a-f]{32}$/;
/** Nach so vielen Millisekunden ohne Lebenszeichen gilt jemand als gegangen. */
export const WEG = 26000;
const kurz = pk => pk.slice(0, 40), b64 = u => { let t = ''; for (const b of u) t += String.fromCharCode(b); return btoa(t); }, roh = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
const strom = async (data, S, art) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new S(art))).arrayBuffer());
async function pack(st) { const text = JSON.stringify(st); return text.length > 16000 && globalThis.CompressionStream ? { z: b64(await strom(new TextEncoder().encode(text), CompressionStream, 'deflate-raw')) } : { st }; }
async function entpack(d) { if (typeof d?.z === 'string') return JSON.parse(new TextDecoder().decode(await strom(roh(d.z), DecompressionStream, 'deflate-raw'))); return d?.st; }

export class Funk {
  constructor(app, { book, net, crypt }) {
    this.app = app; this.book = book; this.net = net; this.crypt = crypt; this.orte = new Map(); this.schluessel = new Map(); this.raus = new Map(); this.da = new Map(); this.hoerer = null; this.gesehen = new Map(); this.reihe = Promise.resolve(); this.zeit = new Map();
    let p; try { p = JSON.parse(localStorage.getItem(KEY)); } catch { /* leer */ } this.post = { rein: {}, raus: {}, ...(p && typeof p === 'object' ? p : {}) }; net.guests.add(this);
  }
  get alle() { return this.app.s.insel; }
  get pk() { return this.book.b.pk; }
  get secs() { return Math.floor(Date.now() / 1000); }
  get bereit() { return !!this.book.name; }
  merk() { try { localStorage.setItem(KEY, JSON.stringify(this.post)); } catch { /* kein Platz */ } }
  async ort(was, id) { const k = `${was}|${id}`; if (!this.orte.has(k)) this.orte.set(k, await this.crypt.placeOf(was, id)); return this.orte.get(k); }
  schl(key) { if (!this.schluessel.has(key)) this.schluessel.set(key, this.crypt.profileKey(key)); return this.schluessel.get(key); }
  freund(pk) { return this.book.b.mates.find(m => m.pk === pk && m.st === 'ok'); }
  /** Meldet der Oberfläche etwas: 'post', 'stand', 'hier'. */
  sag(...x) { this.hoerer?.(...x); if (x[0] === 'post') this.app.news?.(); }

  /* ---------- Wer darf was ---------- */

  /** Nur Partner dürfen die Insel verändern. Dem, der eingeladen hat, wird von Anfang an geglaubt. */
  partner(i, pk) { return pk === this.pk || i.von === pk || !!get(i.st, `w:${kurz(pk)}`); }
  gastErlaubt(i, pk) { return !!get(i.st, `v:${kurz(pk)}`); }
  /** Der andere Partner dieser Insel: { pk, name, da } oder null. */
  zweiter(i) { if (i.von && this.freund(i.von)) return { pk: i.von, name: this.freund(i.von).name, st: 'ja' }; for (const m of this.book.b.mates) { const w = get(i.st, `w:${kurz(m.pk)}`); if (w && m.pk !== this.pk) return { pk: m.pk, name: m.name, st: w === 1 ? 'offen' : 'ja' }; } const e = Object.entries(i.st.l).find(([k, [v]]) => k.startsWith('i:') && k.slice(2) !== this.alle.ich && v?.name); return e ? { pk: '', name: String(e[1][0].name).slice(0, 20), st: 'ja' } : null; }

  /* ---------- Zuhören ---------- */

  async start() {
    if (!this.bereit || !this.app.s?.insel) return; const a = this.alle, ids = Object.keys(a.liste), box = await this.ort('inselpost', this.pk), f = [{ kinds: [KIND], '#d': [box], since: this.secs - 21 * TAGE }], g = this.besuch;
    for (const id of new Set([...ids, ...(g ? [g.id] : [])])) f.push({ kinds: [KIND], '#d': [await this.ort('insel', id)] }, { kinds: [KIND], '#d': [await this.ort('inselhier', id)], since: this.secs - 60 });
    const sig = JSON.stringify([ids, g?.id, this.pk]); if (sig === this.sig && this.net.subs.has('insel')) return; this.sig = sig; this.net.follow('insel', f.slice(0, 10), e => this.arrive(e)); for (const [pk, p] of Object.entries(this.post.raus)) if (this.freund(pk) && p.bis > Date.now() && !p.da) this.schick(pk);
  }
  arrive(e) { if (this.gesehen.has(e.id) || !sane(e, this.secs) || e.pubkey === this.pk) return; this.gesehen.set(e.id, 1); if (this.gesehen.size > 800) this.gesehen.delete(this.gesehen.keys().next().value); this.reihe = this.reihe.then(() => this.nimm(e)).catch(() => {}); }
  async nimm(e) {
    const d = tag(e, 'd'), pk = e.pubkey, alt = this.zeit.get(pk + d) || 0; if (e.created_at < alt) return; if (!await this.crypt.genuine(e)) return; this.zeit.set(pk + d, e.created_at);
    if (d === await this.ort('inselpost', this.pk)) { const m = this.freund(pk); if (!m) return; const q = await this.crypt.unseal(await this.book.pair(pk, true), e.content); if (q) this.brief(m, q, e.created_at); return; }
    for (const [id, i] of [...Object.entries(this.alle.liste), ...(this.besuch ? [[this.besuch.id, this.besuch]] : [])]) {
      if (d === await this.ort('insel', id)) { if (!this.partner(i, pk) && i !== this.besuch) return; if (i === this.besuch && pk !== i.von && !get(i.st, `w:${kurz(pk)}`)) return; const q = await entpack(await this.crypt.unseal(await this.schl(i.key), e.content)); if (!q) return; const neu = misch(i.st, putz(q)); if (i.warte && get(i.st, 'name')) { delete i.warte; this.vorstellen(i); } if (get(i.st, `w:${kurz(pk)}`) === 1 && i.st.l[`w:${kurz(pk)}`] && !i.von) set(i.st, `w:${kurz(pk)}`, 2); if (neu.size) { this.app.save(); this.sag('stand', id, neu); } return; }
      if (d === await this.ort('inselhier', id)) { if (!this.partner(i, pk) && !this.gastErlaubt(i, pk) && !(i === this.besuch && pk === i.von)) return; const q = await this.crypt.unseal(await this.schl(i.key), e.content); this.hier(id, pk, q, i); return; }
    }
  }
  hier(id, pk, q, i) {
    if (!q || typeof q.m !== 'string') return; if (q.weg) { this.da.delete(pk); return this.sag('hier', id); } if (!/^([a-z]+|i:[\w]{1,30})$/.test(q.m) || !karte(q.m) || !Number.isFinite(q.x) || !Number.isFinite(q.y)) return; const alt = this.da.get(pk), name = this.freund(pk)?.name || putzName(q.n), key = JSON.stringify(q.l); let look = alt?.look;
    if (key !== alt?.lk) { const s = guestState({ v: 1, n: 'x', c: [q.l] }, Date.now()); look = s?.capys[0]; } if (!look) return;
    this.da.set(pk, { id, pk, name, look, lk: key, m: q.m, x: q.x, y: q.y, e: typeof q.e === 'string' ? q.e.slice(0, 12) : null, t: typeof q.t === 'string' ? q.t.slice(0, 20) : null, s: typeof q.s === 'string' ? [...q.s].slice(0, 80).join('') : '', sn: +q.sn || 0, mu: typeof q.mu === 'string' ? q.mu.slice(0, 20) : null, at: Date.now(), gast: !this.partner(i, pk) }); this.sag('hier', id);
  }
  /** Wer ist gerade auf dieser Insel? */
  anwesend(id) { const t = Date.now(); return [...this.da.values()].filter(q => q.id === id && t - q.at < WEG); }

  /* ---------- Einladungen ---------- */

  brief(m, q, at) {
    const { inv, re } = q, p = this.post; if (re && typeof re === 'object' && ID.test(re.id)) { const r = p.raus[m.pk], key = `${re.id}${re.a}${re.n}`; if (r && r.inv?.id === re.id && r.antwort !== key) { r.antwort = key; r.a = re.a === 'ja' ? 'ja' : 'nein'; r.da = 1; const i = this.alle.liste[re.id]; if (i && r.inv.art === 'partner') { set(i.st, `w:${kurz(m.pk)}`, re.a === 'ja' ? 2 : null); this.app.save(); this.stand(re.id); } if (i && r.inv.art === 'gast' && re.a !== 'ja') set(i.st, `v:${kurz(m.pk)}`, null); this.merk(); this.sag('post', 'antwort', m, r); } }
    if (inv && typeof inv === 'object' && ID.test(inv.id) && HEX.test(inv.key) && ['partner', 'gast'].includes(inv.art) && Number.isFinite(inv.n)) { const alt = p.rein[m.pk]; if (alt?.n >= inv.n) return; if (this.alle.liste[inv.id] && inv.art === 'partner') return; p.rein[m.pk] = { id: inv.id, key: inv.key, art: inv.art, name: putzName(inv.name), n: inv.n, at: at * 1000, st: inv.zu ? 'weg' : 'neu' }; this.merk(); this.sag('post', 'einladung', m, p.rein[m.pk]); }
  }
  /** Offene Einladungen: [{ m, ...Einladung }] */
  get offen() { return Object.entries(this.post.rein).filter(([pk, q]) => q.st === 'neu' && this.freund(pk) && Date.now() - q.at < 21 * TAGE * 1000).map(([pk, q]) => ({ ...q, m: this.freund(pk) })); }
  lade(pk, art, id = this.alle.aktiv) {
    const m = this.freund(pk), i = this.alle.liste[id]; if (!m || !i) return false; set(i.st, `${art === 'partner' ? 'w' : 'v'}:${kurz(pk)}`, 1); this.app.save(); const re = this.post.raus[pk]?.re; this.post.raus[pk] = { inv: { art, id, key: i.key, name: get(i.st, 'name'), n: Date.now() }, ...(re ? { re } : {}), bis: Date.now() + 21 * TAGE * 1000 }; this.merk(); this.schick(pk); this.stand(id); if (m.push) this.app.poke?.(m, 'post'); return true;
  }
  /** Zieht eine Einladung oder die Erlaubnis zum Besuchen zurück. */
  ausladen(pk, id = this.alle.aktiv) { const i = this.alle.liste[id], r = this.post.raus[pk]; if (i) { set(i.st, `v:${kurz(pk)}`, null); if (get(i.st, `w:${kurz(pk)}`) === 1) set(i.st, `w:${kurz(pk)}`, null); this.app.save(); this.stand(id); } if (r?.inv) { r.inv = { ...r.inv, zu: 1, n: Date.now() }; r.a = null; r.da = 0; this.merk(); this.schick(pk); } }
  async antworte(pk, ja) {
    const q = this.post.rein[pk]; if (!q) return null; if (ja && q.art === 'partner' && !fremdeInsel(this.alle, q, pk)) return 'voll'; q.st = ja ? 'ja' : 'nein'; const r = this.post.raus[pk] ??= { bis: 0 }; r.re = { id: q.id, a: ja ? 'ja' : 'nein', n: q.n }; r.bis = Date.now() + 21 * TAGE * 1000; r.da = 0; this.merk(); this.app.save(); if (ja && q.art === 'gast') this.besuch = { id: q.id, key: q.key, st: putz({}), von: pk, name: q.name, gast: 1 }; this.sig = ''; await this.start(); this.schick(pk); const m = this.freund(pk); if (m?.push) this.app.poke?.(m, 'post'); return q;
  }
  besuche(pk) { const q = this.post.rein[pk]; if (!q || q.art !== 'gast' || q.st !== 'ja') return null; this.besuch = { id: q.id, key: q.key, st: putz({}), von: pk, name: q.name, gast: 1 }; this.sig = ''; this.start(); return this.besuch; }
  besuchEnde() { this.besuch = null; this.sig = ''; this.start(); }
  async schick(pk) { const r = this.post.raus[pk]; if (!r || !this.bereit) return; const { inv, re } = r; await this.sende(await this.ort('inselpost', pk), await this.crypt.seal(await this.book.pair(pk, false), { ...(inv ? { inv } : {}), ...(re ? { re } : {}) }), 21 * TAGE); }

  /* ---------- Senden ---------- */

  async sende(d, content, leben, wenige) {
    const at = Math.max(this.secs, (this.raus.get(d)?.ev.created_at || 0) + 1), ev = await this.crypt.sign(this.book.b, { kind: KIND, at, tags: [['d', d], ['expiration', String(at + leben)]], content }); this.raus.set(d, { ev, ok: new Set(), no: 0, wenige }); const bereit = this.net.lines.filter(l => l.ready); for (const l of wenige ? bereit.slice(0, bereit[0]?.host === this.net.lines[0].host ? 1 : 2) : bereit) l.say('EVENT', ev); return bereit.length;
  }
  up(line) { const t = this.secs; for (const [d, p] of this.raus) if (Number(tag(p.ev, 'expiration')) < t) this.raus.delete(d); else if (!p.wenige && !p.ok.has(line.host)) line.say('EVENT', p.ev); }
  answer(line, id, yes) { for (const p of this.raus.values()) if (p.ev.id === id && !p.wenige) { if (yes) p.ok.add(line.host); else if (p.no++ < 8) setTimeout(() => { if ([...this.raus.values()].includes(p)) line.say('EVENT', p.ev); }, 2500 * p.no); } }
  /** Der Stand hat sich geändert. Gesammelt alle paar Sekunden schicken. */
  stand(id = this.alle.aktiv, gleich) { if (!this.bereit) return; this.faellig ??= new Map(); if (this.faellig.has(id)) { if (!gleich) return; clearTimeout(this.faellig.get(id)); } this.faellig.set(id, setTimeout(() => { this.faellig.delete(id); this.standRaus(id).catch(() => {}); }, gleich ? 0 : 3500)); }
  async standRaus(id) { const i = this.alle.liste[id]; if (!i || i.warte || !this.zweiter(i) && !Object.keys(i.st.l).some(k => k.startsWith('v:') && i.st.l[k][0])) return; let st = i.st, c = await this.crypt.seal(await this.schl(i.key), await pack(st)); if (c.length > LANG) { const l = Object.fromEntries(Object.entries(st.l).filter(([k, [v]]) => v !== null && !/^[am]:/.test(k))); c = await this.crypt.seal(await this.schl(i.key), await pack({ l, c: st.c })); } if (c.length <= 64000) await this.sende(await this.ort('insel', id), c, 180 * TAGE); }
  get aussehen() { const s = this.app.s, p = profileOf(s, 'x'); return p.c[p.a]; }
  /** Name und Aussehen für den Partner, auch wenn man nicht da ist. */
  vorstellen(i) { if (i.gast) return; const v = { name: this.book.name || '', l: this.aussehen }, k = `i:${this.alle.ich}`; if (JSON.stringify(get(i.st, k)) !== JSON.stringify(v)) { set(i.st, k, v); const id = Object.keys(this.alle.liste).find(x => this.alle.liste[x] === i); if (id && !i.warte) this.stand(id); } }
  /** Die eigene Stelle. Höchstens einmal je Sekunde, und nur wenn jemand sie sehen kann. */
  async ichBin(id, i, q) {
    if (!this.bereit || this.laeuft) return; const t = Date.now(), key = JSON.stringify(q), warten = key !== this.hierKey ? 1150 : 9000; if (t - (this.hierAt || 0) < warten) return; this.hierKey = key; this.hierAt = t; this.laeuft = true; try { await this.sende(await this.ort('inselhier', id), await this.crypt.seal(await this.schl(i.key), { ...q, n: this.book.name, l: this.aussehen }), 60, true); } finally { this.laeuft = false; }
  }
  async tschuess(id, i) { if (!this.bereit || !i) return; this.hierKey = ''; await this.sende(await this.ort('inselhier', id), await this.crypt.seal(await this.schl(i.key), { m: 'insel', weg: 1 }), 60, true); if (!i.gast) this.stand(id, true); }
}
export const gesicht = v => { const s = v?.l && guestState({ v: 1, n: 'x', c: [v.l] }, Date.now()); return s?.capys[0] || null; };
