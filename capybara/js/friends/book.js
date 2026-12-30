// Das Freundebuch: wer ich bin, wer meine Freunde sind und was wir uns schicken. Ohne Oberfläche.
//
// Jeder legt auf den Servern zwei Arten von Zetteln ab und ersetzt sie immer wieder durch neue:
// - ein Profil unter der Adresse seines Freundesnamens,
// - je Freund einen Brief in dessen Briefkasten. Darin steht alles, was der andere noch nicht bestätigt hat.
// So geht nichts verloren, auch wenn einer lange offline ist, und es sammelt sich nichts an.

import { OLD_FURS, looksOf, nearestOld, cleanGenes } from '../genes.js';
import { cleanHero } from '../costumes/herokit.js';
import { FORMS } from '../forms.js';
import { restore, hearts, today, cleanName, HEARTS, MAX_CAPYS, PAY } from '../state.js';

/** Eigene Zettelart im Nostr-Netz. Je Absender und Adresse bleibt nur der neueste liegen. */
export const KIND = 34785;
const DAY = 86400, KEEP = 180 * DAY, RENEW = 14 * DAY, HEX = /^[0-9a-f]+$/;
/** So viele Server müssen geantwortet haben, damit „gibt es nicht“ glaubhaft ist. */
const NEED = 3;
/** Adresse der öffentlichen Spielerliste. Dort steht nur, wer mitmachen will: Name und Stufe, unverschlüsselt. */
export const LIST = 'capybande-spielerliste';
export const LIMIT = { mates: 30, asks: 12, text: 200, pending: 30, chat: 80, gifts: 5, got: 10 };

/** Etwas, das der Oberfläche in Worten gesagt werden muss. */
export class Trouble extends Error { constructor(code, text = '') { super(text || code); this.code = code; } }

/* ---------- Namen ---------- */

/** Macht aus einer Eingabe einen Freundesnamen. Ein geteilter Link geht auch. */
export function tidy(text) {
  let t = String(text ?? ''); const link = t.match(/[#?&]freund=([^&\s]+)/); if (link) { try { t = decodeURIComponent(link[1]); } catch { t = link[1]; } }
  return t.normalize('NFC').trim().replace(/^@/, '').replace(/[.,!?]+$/, '').replace(/\s+/g, '_');
}
/** Was stimmt an dem Namen nicht? Leer, wenn alles gut ist. */
export function wrong(name) {
  const n = [...name].length; if (n < 3) return 'Der Name braucht mindestens 3 Zeichen.'; if (n > 16) return 'Der Name darf höchstens 16 Zeichen haben.';
  return /^[a-z0-9äöüß][a-z0-9äöüß._-]*$/i.test(name) ? '' : 'Bitte nur Buchstaben, Zahlen, Punkt, Strich und Unterstrich.';
}
const plain = name => name.toLowerCase();

/* ---------- Prüfen, was von draußen kommt ---------- */

const whole = v => Number.isSafeInteger(v) && v > 0 ? v : 0;
export const cleanText = text => [...String(text ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069]+/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, LIMIT.text).join('').trim();

/** So sehen andere meine Bande: Namen, Fell, Kleidung und Herzen, sonst nichts. */
export const profileOf = (s, name) => ({ v: 1, n: name, l: s.level, p: s.place, a: Math.max(0, s.capys.findIndex(c => c.id === s.active)), c: s.capys.map(c => ({ i: c.id, n: c.name, ...furFor(c), o: { ...c.outfit }, ...(c.hero ? { k: { ...c.hero } } : {}), ...(c.form ? { e: c.form } : {}), h: hearts(c), b: c.born })), ...recordsOf(s) });
/** Rekorde für die Rangliste der Freunde. Ältere Versionen schicken keine. */
function recordsOf(s) { const r = {}; for (const k of Object.keys(PAY)) if (whole(s.best?.[k])) r[k] = s.best[k]; return Object.keys(r).length ? { r } : {}; }
/** Alte Versionen kennen nur die ersten zwölf Felle: Sie bekommen das ähnlichste davon, neue Versionen zusätzlich die Erbanlagen. */
function furFor(c) { if (OLD_FURS.includes(c.fur)) return { f: c.fur }; const g = looksOf(c); return { f: nearestOld(g), g: { ...g } }; }

/** Macht aus einem Profil einen Spielstand, den die Bühne zeigen kann. Unbekanntes fällt dabei weg. */
export function guestState(p, now) {
  if (!p || typeof p !== 'object' || !Array.isArray(p.c)) return null; const wear = {};
  const capys = p.c.slice(0, MAX_CAPYS).filter(c => c && typeof c === 'object').map(c => {
    const o = c.o && typeof c.o === 'object' ? c.o : {}; for (const id of Object.values(o)) if (typeof id === 'string') wear[id] = true;
    const g = cleanGenes(c.g); return { id: typeof c.i === 'string' ? c.i.slice(0, 24) : '', name: c.n, fur: g ? 'eigen' : c.f, ...(g ? { genes: g } : {}), ...(c.k ? { hero: cleanHero(c.k) } : {}), ...(typeof c.e === 'string' && Object.hasOwn(FORMS, c.e) ? { form: c.e } : {}), outfit: o, born: c.b, love: HEARTS[Math.min(HEARTS.length, whole(c.h) || 1) - 1], food: 90, fun: 90, clean: 100, energy: 100 };
  });
  const s = restore({ capys, wear, places: { [p.p]: true }, place: p.p, level: p.l, best: p.r && typeof p.r === 'object' ? p.r : {}, t: now }, now); if (!s) return null;
  s.gift = today(now); s.active = (s.capys[p.a] || s.capys[0]).id; return s;
}
/** Prüft ein Profil. `name` ist der Name, unter dem es gefunden wurde. */
function cleanProfile(p, name, now) {
  const n = tidy(p?.n), s = guestState(p, now); if (!s || wrong(n) || plain(n) !== plain(name)) return null;
  return { ...profileOf(s, n), s: whole(p.s), ...(token(p.kn) ? { kn: p.kn } : {}) };
}
/** Klopfzeichen für Mitteilungen bei geschlossener App. Nur mit eigenem Server, sonst leer. */
const token = v => typeof v === 'string' && /^[\w.-]{16,200}$/.test(v);
const giftId = v => typeof v === 'string' && /^[a-z0-9]{1,20}$/i.test(v) ? v : '';
/** Ein Eintrag im Brief: x Text, g Essen, w Kleidung, v Besuch. Die Nummer i ist zugleich die Uhrzeit. */
function cleanEntry(e) {
  const i = whole(e?.i); if (!i) return null;
  if (typeof e.x === 'string') { const x = cleanText(e.x); return x ? { i, x } : null; }
  if (giftId(e.g)) return { i, g: e.g }; if (giftId(e.w)) return { i, w: e.w }; if (typeof e.v === 'string') return { i, v: cleanName(e.v) }; return null;
}
function cleanLetter(m) {
  if (!m || typeof m !== 'object' || !['ask', 'ok', 'bye'].includes(m.s)) return null; const n = tidy(m.n); if (wrong(n)) return null;
  return { s: m.s, n, a: whole(m.a), ...(token(m.u) ? { u: m.u } : {}), m: (Array.isArray(m.m) ? m.m : []).slice(0, LIMIT.pending * 2).map(cleanEntry).filter(Boolean).sort((a, b) => a.i - b.i) };
}
export const tag = (e, name) => { const t = e.tags.find(q => Array.isArray(q) && q[0] === name); return typeof t?.[1] === 'string' ? t[1] : ''; };
export const isHex = (v, n) => typeof v === 'string' && v.length === n && HEX.test(v);
/** Sieht der Zettel überhaupt richtig aus? Erst danach lohnt es sich, die Unterschrift zu prüfen. */
export const sane = (e, now) => isHex(e.id, 64) && isHex(e.pubkey, 64) && isHex(e.sig, 128) && e.kind === KIND && Number.isSafeInteger(e.created_at) && e.created_at < now + DAY && Array.isArray(e.tags) && e.tags.length < 20 && typeof e.content === 'string' && e.content.length < 64000 && !(Number(tag(e, 'expiration') || Infinity) < now);

/* ---------- Das Buch ---------- */

const blank = () => ({ v: 1, sk: '', pk: '', box: '', name: '', since: 0, addr: '', key: '', mates: [], asks: [], no: [], seen: {}, post: {}, looked: {}, listed: false, listAsked: false, tokens: null });
function revive(raw) {
  const b = blank(); if (!raw || typeof raw !== 'object' || !isHex(raw.sk, 64) || !isHex(raw.pk, 64) || !isHex(raw.box, 32) || raw.name && wrong(raw.name)) return b;
  for (const k of Object.keys(b)) if (raw[k] !== undefined && raw[k] !== null && typeof raw[k] === typeof b[k] && Array.isArray(raw[k]) === Array.isArray(b[k])) b[k] = raw[k]; b.tokens = raw.tokens && token(raw.tokens.poke) && token(raw.tokens.knock) ? { poke: raw.tokens.poke, knock: raw.tokens.knock } : null;
  b.mates = b.mates.filter(m => isHex(m?.pk, 64) && isHex(m.key, 64)).map(m => ({ ...newMate(m), ...m })); b.asks = b.asks.filter(a => isHex(a?.pk, 64) && a.prof); return b;
}
const newMate = ({ pk, name, addr, key, prof, at }, seen) => ({ pk, name, addr, key, prof, profAt: at || 0, st: 'ask', inAt: 0, inN: seen || 0, out: [], outN: 0, ack: 0, chat: [], fresh: 0, day: '', given: 0, visit: '', gotDay: '', got: 0 });
/** Geschenke, die in der Schwebe sind: noch nicht ausgepackt oder noch nicht angekommen. */
const loose = m => [...m.chat.filter(q => !q.me && !q.open), ...m.out].filter(q => q.g || q.w);
/** Kurze Prüfzahl, um Änderungen am Profil zu bemerken. */
const sum = text => { let n = 7; for (let i = 0; i < text.length; i++) n = (n * 31 + text.charCodeAt(i)) >>> 0; return `${text.length}.${n}`; };

export class Book {
  /**
   * net: Leitungen, crypt: Verschlüsselung, disk: { load, save }, snapshot(name): mein Profil,
   * tell(was, freund, einträge): Neuigkeiten für die Oberfläche, rest: so lange wird gesammelt, bevor etwas bestätigt wird.
   */
  constructor({ net, crypt, disk, snapshot, tell = () => {}, now = Date.now, rest = 1200 }) {
    Object.assign(this, { net, crypt, disk, snapshot, tell, now, rest }); this.b = revive(disk.load());
    this.known = new Set(); this.pairs = new Map(); this.stale = new Set(); this.refused = new Map(); this.watchers = new Map();
    this.line = this.side = Promise.resolve(); this.busy = this.timed = false; this.timers = new Set(); this.soon = new Set();
    net.up = l => this.joined(l); net.event = e => this.arrive(e); net.answer = (...a) => this.answered(...a);
  }
  get name() { return this.b.name; }
  get secs() { return Math.floor(this.now() / 1000); }
  get day() { return today(this.now()); }
  mate(pk) { return this.b.mates.find(m => m.pk === pk); }
  /** Freunde für die Liste: Neues zuerst, dann nach der letzten Nachricht. */
  get mates() { const last = m => m.chat[m.chat.length - 1]?.t || 0; return this.b.mates.filter(m => m.st !== 'weg').sort((a, b) => (b.fresh > 0) - (a.fresh > 0) || last(b) - last(a) || a.name.localeCompare(b.name)); }
  get asks() { return this.b.asks; }
  /**
   * Rangliste eines Spiels: alle Freunde mit Rekord und ich selbst, die Besten zuerst.
   * Nur angenommene Freunde zählen. Wer eine alte Version hat, schickt keine Rekorde und fehlt.
   */
  top(game, mine) {
    const list = this.b.mates.filter(m => m.st === 'ok' && whole(m.prof?.r?.[game])).map(m => ({ name: m.name, score: m.prof.r[game] }));
    if (this.name && whole(mine)) list.push({ name: this.name, score: mine, me: true });
    return list.sort((a, b) => b.score - a.score || !!b.me - !!a.me || a.name.localeCompare(b.name, 'de'));
  }
  get count() { return this.b.asks.length + this.mates.reduce((n, m) => n + m.fresh, 0); }
  /** Noch nicht ausgepackte Geschenke, das älteste zuerst. */
  get gifts() { return this.mates.flatMap(m => m.chat.filter(q => !q.me && !q.open && (q.g || q.w)).map(q => ({ m, q }))).sort((a, b) => a.q.t - b.q.t); }
  save() { this.disk.save(this.b); }
  /** Liest das Buch neu ein, weil ein anderes Fenster es geändert hat. */
  reload() { this.b = revive(this.disk.load()); this.pairs.clear(); this.stale.clear(); if (this.name) this.subscribe(); else this.stop(); }

  after(ms, job) { const t = setTimeout(() => { this.timers.delete(t); job(); }, ms); this.timers.add(t); }

  /* ---------- Ein- und Ausschalten ---------- */

  start() {
    if (!this.name) return; const { post, mates } = this.b;
    for (const m of [...mates]) if (m.st === 'weg' && (!post[m.pk] || post[m.pk].ok.length >= NEED && this.secs - post[m.pk].ev.created_at > 2 * DAY)) { mates.splice(mates.indexOf(m), 1); delete post[m.pk]; }
    if (post.alt && this.secs - post.alt.ev.created_at > RENEW) delete post.alt;
    if (this.b.listed && (!post.liste || post.liste.ev.kind !== KIND || this.secs - post.liste.ev.created_at > RENEW)) this.stale.add('liste');
    if (!this.b.listed && post.liste && this.secs - post.liste.ev.created_at > RENEW) delete post.liste;
    for (const who of ['ich', ...mates.map(m => m.pk)]) if (!post[who] || this.secs - post[who].ev.created_at > RENEW || (post[who].a || 0) < (this.mate(who)?.inN || 0)) this.stale.add(who);
    this.subscribe(); this.net.refresh(); this.work();
  }
  stop() { this.net.close(); for (const t of this.timers) clearTimeout(t); this.timers.clear(); this.soon.clear(); this.timed = false; }

  subscribe() {
    const list = this.b.mates.filter(m => m.st !== 'weg'), f = [{ kinds: [KIND], '#d': [this.b.box], limit: 100 }]; this.known.clear();
    if (list.length) f.push({ kinds: [KIND], authors: list.map(m => m.pk), '#d': [this.b.box, ...list.map(m => m.addr)] });
    this.net.watch(f);
  }

  /** Eine Leitung steht. Einmal am Tag wird nachgesehen, ob dort noch alles liegt. */
  async joined(l) {
    if (!this.name) return;
    if (this.b.looked[l.host] !== this.day) {
      const { events, answers } = await this.net.ask([{ kinds: [KIND], authors: [this.b.pk] }], { lines: [l], enough: 1, settle: 0, ms: 8000 }); if (!this.name) return;
      if (answers) { this.b.looked[l.host] = this.day; for (const p of Object.values(this.b.post)) if (p.ev.kind === KIND && !events.some(e => e.id === p.ev.id)) p.ok = p.ok.filter(h => h !== l.host); this.save(); }
    }
    for (const p of Object.values(this.b.post)) this.send(l, p);
  }
  send(l, p) { if (!p.ok.includes(l.host) && !(this.refused.get(l.host + p.ev.id) > 2)) l.say('EVENT', p.ev); }

  answered(l, id, yes, why) {
    this.watchers.get(id)?.(l.host, yes); const p = Object.values(this.b.post).find(q => q.ev.id === id); if (!p) return;
    if (yes) { if (!p.ok.includes(l.host)) { p.ok.push(l.host); this.save(); if (p.ok.length === 1) this.tell('change'); } return; }
    const k = l.host + id, n = (this.refused.get(k) || 0) + 1; this.refused.set(k, n);
    if (/created_at|too (far|much)|future/i.test(why)) this.tell('clock'); if (n < 3) this.after(20000 * n, () => this.send(l, p));
  }

  /* ---------- Schreiben ---------- */

  /** Zeitstempel für einen neuen Zettel. Er muss neuer sein als der letzte, sonst nehmen ihn die Server nicht. */
  stamp(who) { const p = this.b.post[who], last = p?.ev.created_at || 0; return last > this.secs + 600 && !p.ok.length ? this.secs : Math.max(this.secs, last + 1); }
  tags(d) { return [['d', d], ['expiration', String(this.secs + KEEP)]]; }

  async profileNote({ name, addr, key, since }, at) {
    const data = this.shown(name, since), content = await this.crypt.seal(await this.crypt.profileKey(key), data);
    return { sum: sum(JSON.stringify(data)), ok: [], ev: await this.crypt.sign(this.b, { kind: KIND, at, tags: this.tags(addr), content }) };
  }
  shown(name, since) { return { ...this.snapshot(name), ...(this.tokens?.knock ? { kn: this.tokens.knock } : {}), s: since }; }
  /** Neue Klopfzeichen gehen an alle Freunde. Es zählt, was sie zuletzt bekommen haben (b.tokens), nicht was dieses Gerät schon weiß. */
  setTokens(t) { const was = this.b.tokens; this.tokens = t; if (!this.name || JSON.stringify(was) === JSON.stringify(t)) return; this.b.tokens = t; for (const m of this.b.mates) if (m.st !== 'weg') this.stale.add(m.pk); this.stale.add('ich'); this.save(); this.work(); }
  /** Eintrag in der Spielerliste: nur Name und Stufe, für alle lesbar. */
  listData() { return { v: 1, n: this.name, l: this.snapshot(this.name).l || 1 }; }
  async listNote(at) {
    const data = this.listData();
    return { sum: sum(JSON.stringify(data)), ok: [], ev: await this.crypt.sign(this.b, { kind: KIND, at, tags: this.tags(LIST), content: JSON.stringify(data) }) };
  }
  async letterNote(m, at) {
    const bye = m.st === 'weg' || m.st === 'bye', data = { v: 1, n: this.name, s: bye ? 'bye' : m.st, a: m.inN, m: bye ? [] : m.out.map(q => ({ ...q })), ...(!bye && this.tokens?.poke ? { u: this.tokens.poke } : {}) }, top = m.outN;
    const content = await this.crypt.seal(await this.pair(m.pk, false), data);
    return { a: data.a, top, ok: [], ev: await this.crypt.sign(this.b, { kind: KIND, at, tags: this.tags(await this.crypt.boxOf(m.pk)), content }) };
  }
  async pair(pk, incoming) {
    const id = pk + incoming; if (!this.pairs.has(id)) this.pairs.set(id, await this.crypt.letterKey(this.b.sk, pk, incoming ? pk : this.b.pk, incoming ? this.b.pk : pk)); return this.pairs.get(id);
  }

  /** Schreibt alles neu, woran sich etwas geändert hat, und schickt es an alle Server. */
  async work() {
    if (this.busy || !this.name) return; this.busy = true;
    try {
      while (this.stale.size) {
        const who = this.stale.values().next().value; this.stale.delete(who); const m = this.mate(who); if (who === 'liste' && !this.b.listed) continue; if (who !== 'ich' && who !== 'liste' && !m) continue;
        const p = who === 'ich' ? await this.profileNote(this.b, this.stamp(who)) : who === 'liste' ? await this.listNote(this.stamp(who)) : await this.letterNote(m, this.stamp(who)); if (!this.name) return;
        // Wer sich inzwischen aus der Liste genommen hat, bekommt keinen neuen Eintrag mehr.
        if (who === 'liste' && !this.b.listed) continue;
        this.b.post[who] = p; this.save(); for (const l of this.net.lines) this.send(l, p);
        // Neue Stufe oder neuer Name: Der Eintrag in der Spielerliste zieht nach.
        if (who === 'ich' && this.b.listed && this.b.post.liste?.sum !== sum(JSON.stringify(this.listData()))) this.stale.add('liste');
      }
    } finally { this.busy = false; }
  }
  touch(who) { this.stale.add(who); this.work(); }
  /** Bestätigt in Kürze, was angekommen ist. */
  thank(pk) { if (this.soon.has(pk)) return; this.soon.add(pk); this.after(this.rest, () => { this.soon.delete(pk); if (this.mate(pk)?.inN > (this.b.post[pk]?.a || 0)) this.touch(pk); }); }

  /** Meldet, dass sich am Spiel etwas geändert haben könnte. Nur echte Änderungen gehen raus, und nicht zu oft. */
  peek(now = false) {
    if (!this.name || !this.b.post.ich) return; const fresh = () => sum(JSON.stringify(this.shown(this.name, this.b.since))) !== this.b.post.ich.sum;
    if (now) { if (fresh()) this.touch('ich'); return; }
    if (this.timed || !fresh()) return; this.timed = true; const age = this.now() - this.b.post.ich.ev.created_at * 1000; this.after(Math.max(12000, 45000 - Math.max(0, age)), () => { this.timed = false; if (fresh()) this.touch('ich'); });
  }

  /* ---------- Freundesname ---------- */

  /** Sucht Profile unter einer Adresse. Kennt mehr als einer den Namen, können dort mehrere liegen. */
  async search(name, { addr, key }, pk) {
    const f = [{ kinds: [KIND], '#d': [addr], limit: 20 }]; if (pk) f.push({ kinds: [KIND], authors: [pk], '#d': [addr] });
    const { events, answers } = await this.net.ask(f), open = await this.crypt.profileKey(key), best = new Map();
    for (const e of events.filter(q => sane(q, this.secs) && tag(q, 'd') === addr).sort((a, b) => b.created_at - a.created_at)) {
      if (best.has(e.pubkey) || !await this.crypt.genuine(e)) continue; const prof = cleanProfile(await this.crypt.unseal(open, e.content), name, this.now()); if (prof) best.set(e.pubkey, { pk: e.pubkey, name: prof.n, addr, key, prof, at: e.created_at });
    }
    return { list: [...best.values()].sort((a, b) => a.prof.s - b.prof.s), answers };
  }
  /** Schickt einen Zettel los und wartet, bis ihn genug Server angenommen haben. */
  publish(ev, need = 2, ms = 7000) {
    return new Promise(done => {
      const ok = [], no = new Set(), end = () => { clearTimeout(late); this.watchers.delete(ev.id); done(ok); }, late = setTimeout(end, ms);
      this.watchers.set(ev.id, (host, yes) => { if (yes) ok.push(host); else no.add(host); if (ok.length >= need || ok.length + no.size >= this.net.lines.length) end(); });
      for (const l of this.net.lines) l.say('EVENT', ev);
    });
  }
  /** Nimmt einen Freundesnamen, wenn er noch frei ist. Geht auch, um ihn zu ändern. */
  async claim(text) {
    const name = tidy(text), bad = wrong(name); if (bad) throw new Trouble('name', bad); const k = await this.crypt.nameKey(plain(name));
    const { list, answers } = await this.search(name, k); if (answers < NEED) throw new Trouble('netz'); if (list.some(x => x.pk !== this.b.pk)) throw new Trouble('vergeben');
    const old = this.name && this.b.addr !== k.addr ? this.b.addr : ''; if (!this.b.sk) { const mine = this.crypt.newKeys(), box = await this.crypt.boxOf(mine.pk); Object.assign(this.b, mine, { box }); this.save(); }
    const me = { name, ...k, since: this.b.since || this.secs }, p = await this.profileNote(me, this.stamp('ich')); p.ok = await this.publish(p.ev); if (p.ok.length < 2) throw new Trouble('netz');
    Object.assign(this.b, me); this.b.post.ich = p;
    if (old) { this.b.post.alt = { ok: [], ev: await this.erase([old]) }; for (const l of this.net.lines) this.send(l, this.b.post.alt); for (const m of this.b.mates) this.stale.add(m.pk); this.work(); }
    if (this.b.listed) this.stale.add('liste');
    this.save(); this.subscribe(); this.tell('change'); this.work();
  }
  erase(list, at = this.secs) { return this.crypt.sign(this.b, { kind: 5, at, tags: [...list.map(d => ['a', `${KIND}:${this.b.pk}:${d}`]), ['k', String(KIND)]] }); }

  /** Schaltet den Freunde-Bereich ab: Abschied an alle Freunde, Profil löschen, hier alles vergessen. Liefert offene Geschenke. */
  async leave() {
    if (!await this.reach()) throw new Trouble('netz'); const jobs = [];
    for (const m of this.b.mates) jobs.push(this.publish((await this.letterNote({ ...m, st: 'weg' }, this.stamp(m.pk))).ev, 3));
    jobs.push(this.publish(await this.erase([this.b.addr, ...(this.b.listed ? [LIST] : []), ...(this.places?.() || [])]), 3)); const got = await Promise.all(jobs); if (got[got.length - 1].length < 1) throw new Trouble('netz');
    const back = this.b.mates.flatMap(loose); this.stop(); this.b = blank(); this.stale.clear(); this.pairs.clear(); this.known.clear(); this.net.filters = null; this.save(); this.tell('change'); return back;
  }
  /** Wartet kurz, bis Leitungen stehen. */
  async reach(ms = 5000) { this.net.open(); for (let t = 0; t < ms && this.net.live < 2; t += 100) await new Promise(r => setTimeout(r, 100)); return this.net.live > 0; }

  /* ---------- Freunde finden und verwalten ---------- */

  /** In der Spielerliste stehen oder nicht. */
  async listMe(on) {
    if (!this.name) throw new Trouble('name');
    // Eintragen klappt auch ohne Netz: Der Zettel geht raus, sobald ein Server erreichbar ist.
    if (on) { this.b.listed = true; this.save(); this.touch('liste'); }
    else {
      if (!await this.reach()) throw new Trouble('netz');
      // Das Löschen bleibt gespeichert und geht wie jeder andere Zettel an jeden Server, der später wieder erreichbar ist.
      this.b.listed = false; const ev = await this.erase([LIST], this.stamp('liste')), ok = await this.publish(ev, 2);
      if (!ok.length) { this.b.listed = true; throw new Trouble('netz'); }
      this.b.post.liste = { ok, ev }; this.save();
    }
    this.tell('change');
  }
  /** Alle, die in der Spielerliste stehen, die neuesten zuerst. Ich selbst nicht. */
  async players() {
    await this.reach(); const { events, answers } = await this.net.ask([{ kinds: [KIND], '#d': [LIST], limit: 300 }]), seen = new Map();
    for (const e of events.filter(q => sane(q, this.secs) && tag(q, 'd') === LIST).sort((a, b) => b.created_at - a.created_at)) {
      if (seen.has(e.pubkey) || e.pubkey === this.b.pk || !await this.crypt.genuine(e)) continue; seen.set(e.pubkey, null);
      let d = null; try { d = JSON.parse(e.content); } catch { continue; } const n = tidy(d?.n); if (wrong(n)) continue;
      seen.set(e.pubkey, { pk: e.pubkey, name: n, level: Math.min(999, whole(d.l) || 1), at: e.created_at });
    }
    const list = [...seen.values()].filter(Boolean); if (!list.length && answers < 1) throw new Trouble('netz'); return list;
  }
  get listed() { return !!this.b.listed; }
  /** Wer schon vor der Spielerliste einen Namen hatte, wird einmal gefragt. */
  get askList() { return !!this.name && !this.b.listed && !this.b.listAsked; }
  listAnswered() { this.b.listAsked = true; this.save(); }
  /** Sucht jemanden. Liefert eine Liste, weil zwei Leute denselben Namen haben können. */
  async find(text) {
    const name = tidy(text), bad = wrong(name); if (bad) throw new Trouble('name', bad); if (plain(name) === plain(this.name)) throw new Trouble('ich');
    const { list, answers } = await this.search(name, await this.crypt.nameKey(plain(name))), other = list.filter(x => x.pk !== this.b.pk).slice(0, 4);
    if (!other.length) throw new Trouble(answers >= NEED ? 'fehlt' : 'netz'); return other;
  }
  /** Nimmt jemanden auf. Hat er schon selbst gefragt, sind beide sofort Freunde. */
  add(x) {
    const asked = this.b.asks.find(a => a.pk === x.pk); let m = this.mate(x.pk); if (m && m.st !== 'weg' && m.st !== 'bye') return m;
    if (!m && this.mates.length >= LIMIT.mates) throw new Trouble('voll');
    if (m) Object.assign(m, newMate(x, m.inN), { outN: m.outN, chat: m.st === 'bye' ? m.chat : [] }); else this.b.mates.push(m = newMate(x, this.b.seen[x.pk]));
    m.st = asked ? 'ok' : 'ask'; this.b.asks = this.b.asks.filter(a => a.pk !== x.pk); this.b.no = this.b.no.filter(p => p !== x.pk);
    this.save(); this.subscribe(); this.touch(m.pk); this.tell('change'); return m;
  }
  accept(pk) { const a = this.b.asks.find(q => q.pk === pk); return a && this.add(a); }
  decline(pk) { this.b.asks = this.b.asks.filter(a => a.pk !== pk); this.refuse(pk); this.save(); this.tell('change'); }
  refuse(pk) { if (!this.b.no.includes(pk)) this.b.no.push(pk); if (this.b.no.length > 300) this.b.no.shift(); }
  /** Beendet eine Freundschaft. Liefert die Geschenke, die noch nicht ausgepackt oder noch nicht angekommen sind. */
  remove(pk) {
    const m = this.mate(pk); if (!m) return []; const back = loose(m);
    this.b.seen[pk] = m.inN; Object.assign(m, { st: 'weg', out: [], chat: [], fresh: 0 }); this.refuse(pk); this.save(); this.subscribe(); this.touch(pk); this.tell('change'); return back;
  }

  /* ---------- Schreiben und Schenken ---------- */

  log(m, entry) { m.chat.push(entry); while (m.chat.length > LIMIT.chat) { const i = m.chat.findIndex(q => q.me || q.open || !(q.g || q.w)); m.chat.splice(Math.max(0, i), 1); } }
  put(m, what) {
    if (!m || m.st !== 'ok') throw new Trouble('fremd'); if (m.out.length >= LIMIT.pending) throw new Trouble('stau');
    const i = Math.max(this.now(), m.outN + 1), e = { i, ...what }; m.outN = i; m.out.push(e); this.log(m, { me: 1, t: i, ...e }); this.save(); this.touch(m.pk); this.tell('change', m); return e;
  }
  say(pk, text) { const x = cleanText(text); return x ? this.put(this.mate(pk), { x }) : null; }
  /** Wie viele Geschenke darf dieser Freund heute noch von mir bekommen? */
  left(pk) { const m = this.mate(pk); return m ? LIMIT.gifts - (m.day === this.day ? m.given : 0) : 0; }
  give(pk, kind, id) {
    const m = this.mate(pk); if (m && this.left(pk) < 1) throw new Trouble('genug'); const e = this.put(m, { [kind === 'food' ? 'g' : 'w']: id });
    if (m.day !== this.day) { m.day = this.day; m.given = 0; } m.given++; this.save(); return e;
  }
  /** Sagt dem Freund, dass ich da war. Höchstens einmal am Tag. */
  visited(pk, capy) { const m = this.mate(pk); if (!m || m.st !== 'ok' || m.visit === this.day || m.out.length > LIMIT.pending - 5) return false; m.visit = this.day; this.put(m, { v: capy }); return true; }
  /** Wo ist mein Eintrag? 0 noch hier, 1 abgeschickt, 2 angekommen. */
  way(m, q) { const p = this.b.post[m.pk]; return q.i <= m.ack ? 2 : p?.ok.length && p.top >= q.i ? 1 : 0; }
  read(pk) { const m = this.mate(pk); if (m?.fresh) { m.fresh = 0; this.save(); this.tell('change', m); } }
  /** Packt ein Geschenk aus. `take` nimmt es entgegen und meldet, ob es geklappt hat. */
  unwrap(pk, i, take) { const m = this.mate(pk), q = m?.chat.find(e => e.i === i && !e.me && !e.open && (e.g || e.w)); if (!q) return false; if (!take(q.g ? 'food' : 'wear', q.g || q.w)) return false; q.open = 1; this.save(); this.tell('change', m); return true; }

  /* ---------- Empfangen ---------- */

  arrive(e) { if (this.known.has(e.id) || !sane(e, this.secs)) return; this.known.add(e.id); this.line = this.line.then(() => this.take(e)).catch(() => { this.known.delete(e.id); }); }
  async take(e) {
    if (!this.name || e.pubkey === this.b.pk || this.b.no.includes(e.pubkey)) return; const d = tag(e, 'd'), m = this.mate(e.pubkey);
    if (d === this.b.box) { if (m && e.created_at <= m.inAt) return; if (await this.crypt.genuine(e)) await this.letter(e); }
    else if (m && d === m.addr && e.created_at > m.profAt && await this.crypt.genuine(e)) await this.portrait(m, e);
  }
  async portrait(m, e) {
    const prof = cleanProfile(await this.crypt.unseal(await this.crypt.profileKey(m.key), e.content), m.name, this.now()); if (!prof || e.created_at <= m.profAt) return;
    m.prof = prof; m.profAt = e.created_at; m.name = prof.n; this.save(); this.tell('profile', m);
  }
  async letter(e) {
    const pk = e.pubkey, data = cleanLetter(await this.crypt.unseal(await this.pair(pk, true), e.content)); if (!data || !this.name || this.b.no.includes(pk)) return; const m = this.mate(pk);
    if (!m) { if (data.s === 'ask') this.side = this.side.then(() => this.asked(pk, data, e)).catch(() => {}); else if (this.b.asks.some(a => a.pk === pk)) { this.b.asks = this.b.asks.filter(a => a.pk !== pk); this.save(); this.tell('change'); } return; }
    if (e.created_at <= m.inAt) return; m.inAt = e.created_at; if ((data.u || '') !== (m.push || '')) m.push = data.u || '';
    // Abschied: Was noch nicht angekommen ist, kommt zurück. Bei einer offenen Anfrage ist es nur ein alter Brief.
    if (data.s === 'bye') { if (m.st === 'ok') { const back = m.out.filter(q => (q.g || q.w) && q.i > data.a); m.st = 'bye'; m.out = []; this.touch(pk); this.tell('bye', m, back); } this.save(); return; }
    if (m.st !== 'ok') { m.st = 'ok'; this.touch(pk); this.tell('friend', m); }
    if (data.a > m.ack) { m.ack = data.a; m.outN = Math.max(m.outN, data.a); m.out = m.out.filter(q => q.i > data.a); }
    const fresh = [];
    for (const q of data.m) {
      if (q.i <= m.inN) continue; m.inN = q.i; if (q.g || q.w) { if (m.gotDay !== this.day) { m.gotDay = this.day; m.got = 0; } if (++m.got > LIMIT.got) continue; }
      this.log(m, { t: Math.max(Math.min(q.i, this.now()), m.chat[m.chat.length - 1]?.t || 0), ...q }); fresh.push(q); if (!q.v) m.fresh++;
    }
    if (plain(data.n) !== plain(m.name)) { const k = await this.crypt.nameKey(plain(data.n)); Object.assign(m, k, { name: data.n, profAt: 0 }); this.subscribe(); }
    if (m.inN > (this.b.post[pk]?.a || 0)) this.thank(pk); this.save(); if (fresh.length) this.tell('post', m, fresh); else this.tell('change', m);
  }
  /** Jemand Neues möchte befreundet sein. Vorher wird nachgesehen, ob ihm der Name wirklich gehört. */
  async asked(pk, data, e) {
    const there = () => !this.name || this.mate(pk) || this.b.no.includes(pk) || this.b.asks.some(a => a.pk === pk) || this.b.asks.length >= LIMIT.asks; if (there()) return;
    const { list, answers } = await this.search(data.n, await this.crypt.nameKey(plain(data.n)), pk), x = list.find(q => q.pk === pk); if (there()) return;
    if (!x) { if (answers < NEED) this.known.delete(e.id); return; }
    x.twin = list.length > 1 || this.mates.some(m => plain(m.name) === plain(x.name)); this.b.asks.push(x); this.save(); this.tell('ask', x);
  }
}
