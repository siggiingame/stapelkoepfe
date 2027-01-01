// Mit Freunden spielen: wer da ist, Einladungen und laufende Partien. Ohne Oberfläche.
//
// Alles läuft über dieselben offenen Server wie die Freunde. Jeder ersetzt dabei nur seine eigenen Zettel:
// - „da“: ob man gerade in der App ist und ob man spielt, lesbar für alle, die den Freundesnamen kennen,
// - „spiel“: je Freund ein Zettel mit einer Einladung und der Antwort auf seine, lesbar nur für ihn,
// - „partie“: das eigene Blatt mit allen eigenen Zügen, lesbar nur für die Mitspieler.
// Weil auf dem Blatt immer alle Züge stehen, geht nach einem Abbruch oder Neuladen nichts verloren.
//
// Es gibt zwei Arten von Partien:
// - Tic-Tac-Toe und Ärgern: Die Einladung gilt eine Minute, alle treffen sich am Tisch, und wer geht, gibt auf.
// - Duelle (RULES[…].parked), also Schach, Memory und die anderen: Die Einladung gilt einen Tag. Beim Annehmen legen beide
//   Geräte sofort los. Ein Duell darf Pause machen, und mehrere laufen nebeneinander. Sie liegen alle auf dem Gerät.
// `match` ist die Partie auf dem Bildschirm, `matches` sind alle Duelle, auch fertige, die noch niemand angesehen hat.

import { KIND, Trouble, isHex, sane, tag, guestState, tidy, wrong } from '../friends/book.js';
import { Table, cleanSheet } from './table.js';
import { LEVEL, RULES } from './rules.js';
import { sha } from './sha.js';

/**
 * Zeiten in Millisekunden. Für Duelle: ask gilt eine Einladung, wait warten auf den Anfang, claim so lange muss der andere
 * weg sein, idle danach ist eine Partie vergessen, proof warten auf die aufgedeckte Flotte des Gewinners.
 */
export const TIMES = { invite: 60e3, beat: 60e3, here: 150e3, pulse: 20e3, gone: 50e3, start: 180e3, keep: 12 * 3600e3, ask: 24 * 3600e3, wait: 48 * 3600e3, claim: 24 * 3600e3, idle: 14 * 86400e3, proof: 6000 };
/** So viele Duelle dürfen gleichzeitig laufen. */
export const MOST = 10;
/** Lebensdauer der Zettel in Sekunden, erlaubter Unterschied zwischen zwei Uhren, und so viele Server gelten als Beweis. */
const LIFE = 2 * 86400, LONG = 14 * 86400, SLACK = 600, SURE = 2;
const copy = x => JSON.parse(JSON.stringify(x));
/** Ist das ein Duell? */
const duel = t => typeof t === 'string' && Object.hasOwn(RULES, t) && !!RULES[t].parked;
/** Die Auswahl vor dem Spiel, zum Beispiel wie viele Karten. null, wenn es nichts zu wählen gibt, undefined, wenn sie nicht stimmt. */
const optOf = (t, o) => !RULES[t].opts ? null : RULES[t].opts.includes(o) ? o : undefined;

export class Arena {
  /**
   * net, crypt, book: aus dem Freunde-Bereich. disk: { load, save } für die laufende Partie, { loadAll, saveAll } für die Duelle.
   * look(): mein Capybara. tell(was, …): Neuigkeiten für die Oberfläche. free(): Ist auf dem Bildschirm Platz für eine Partie?
   */
  constructor({ net, crypt, book, disk, look, tell = () => {}, free = () => true, now = Date.now, times = {} }) {
    Object.assign(this, { net, crypt, book, disk, look, tell, free, now, T: { ...TIMES, ...times } });
    this.on = false; this.here = new Map(); this.asked = new Map(); this.replies = new Map(); this.lobby = null; this.waiting = null; this.match = null;
    this.sent = new Map(); this.matches = new Map(); this.off = new Map(); this.levels = new Map(); this.last = {}; this.loading = null; this.loaded = false; this.front = '';
    this.posts = new Map(); this.newest = new Map(); this.known = new Set(); this.places = new Map(); this.timers = new Set(); this.queue = new Map();
    this.line = this.out = Promise.resolve(); net.guests.add(this);
  }
  get pk() { return this.book.b.pk; }
  get friends() { return this.book.b.mates.filter(m => m.st === 'ok'); }
  /** So viele Duelle laufen gerade, auf dem Bildschirm und in der Pause. */
  get running() { let n = 0; for (const m of this.matches.values()) if (!m.table.over) n++; return n; }
  after(ms, job) { const t = setTimeout(() => { this.timers.delete(t); job(); }, ms); this.timers.add(t); return t; }
  async place(what, id) { const k = `${what}|${id}`; if (!this.places.has(k)) this.places.set(k, await this.crypt.placeOf(what, id)); return this.places.get(k); }

  /* ---------- Ein- und Ausschalten ---------- */

  /** Fängt an zuzuhören. Eine Partie, die noch lief, geht weiter. */
  async start() {
    if (!this.book.name) return; const again = this.on; this.on = true; clearInterval(this.clock); this.clock = setInterval(() => this.pulse(), Math.min(5000, this.T.pulse / 2));
    // Erst nachsehen, was auf dem Gerät liegt. Sonst käme eine Zusage an, bevor die Einladung dazu wieder da ist.
    const first = !this.loading; await (this.loading ??= this.load()); await this.listen(); if (!again && !this.match) await this.resume(); if (first) this.wake(); this.beat();
  }
  /** Hört auf. Freunde sehen dann, dass man weg ist. */
  stop() { if (!this.on) return; this.on = false; clearInterval(this.clock); this.wave(false); }
  /** Schluss. Gibt es keinen Freundesnamen mehr, gehören auch die Duelle niemandem mehr. */
  end() {
    this.on = false; clearInterval(this.clock); for (const t of this.timers) clearTimeout(t); this.timers.clear(); this.posts.clear(); this.asked.clear(); this.replies.clear(); this.lobby = this.waiting = null; this.heard = '';
    if (this.book.name) return; for (const m of this.matches.values()) m.left = true; if (this.match?.duel) this.match = null; this.matches.clear(); this.sent.clear(); this.off.clear(); this.levels.clear(); this.loading = null; this.loaded = false; this.front = ''; this.disk.saveAll?.(null); this.tune();
  }

  async listen() {
    if (!this.book.name) return; const list = this.friends, me = this.pk, box = await this.place('spiel', me), spots = await Promise.all(list.map(m => this.place('da', m.pk))); if (me !== this.pk) return;
    this.box = box; const key = JSON.stringify(list.map(m => m.pk)); if (this.heard === key) return; this.heard = key; this.beat(); if (!list.length) return this.net.unfollow('spiel');
    const authors = list.map(m => m.pk); this.net.follow('spiel', [{ kinds: [KIND], authors, '#d': [box] }, { kinds: [KIND], authors, '#d': spots }], e => this.arrive(e));
  }
  /** Freunde haben sich geändert. Einladungen gibt es nur unter Freunden, laufende Duelle gehen aber zu Ende. */
  changed() {
    if (!this.on) return; const ok = new Set(this.friends.map(m => m.pk)); for (const pk of [...this.sent.keys()]) if (!ok.has(pk)) this.recall(pk);
    for (const [pk, q] of [...this.asked]) if (duel(q.t) && !ok.has(pk)) { this.asked.delete(pk); this.store(); this.tell('einladungweg', q, 'zurückgezogen'); this.tell('laufend'); } this.listen();
  }

  /** Alle eigenen Zettel. Wer Freunde abschaltet, löscht sie mit. */
  get mine() { return [...new Set([...this.posts.keys(), ...[...this.matches.values()].map(m => m.d)])]; }

  /* ---------- Schicken ---------- */

  /**
   * Schreibt einen Zettel neu. `data` wird erst beim Schreiben gefragt, deshalb zählt immer der letzte Stand.
   * `more` hängt am Zettel: made(ev) nach dem Unterschreiben, sure(Zeit), sobald ihn zwei Server haben.
   */
  put(d, key, data, life = LIFE, more = {}) {
    const old = this.queue.get(d); this.queue.set(d, { key, data, life, more }); if (old) return this.out;
    return this.out = this.out.then(async () => {
      const q = this.queue.get(d); this.queue.delete(d); const secs = Math.floor(this.now() / 1000), at = Math.max(secs, (this.posts.get(d)?.ev.created_at || this.last[d] || 0) + 1);
      const ev = await this.crypt.sign(this.book.b, { kind: KIND, at, tags: [['d', d], ['expiration', String(secs + q.life)]], content: await this.crypt.seal(await q.key(), q.data()) });
      this.posts.set(d, { ev, ok: new Set(), no: new Map(), until: secs + q.life, ...q.more }); q.more.made?.(ev); for (const l of this.net.lines) l.say('EVENT', ev);
    }).catch(e => { console.error(e); });
  }
  up(line) { const secs = Math.floor(this.now() / 1000); for (const [d, p] of this.posts) if (p.until < secs) this.posts.delete(d); else if (!p.ok.has(line.host)) line.say('EVENT', p.ev); }
  answer(line, id, yes) {
    for (const p of this.posts.values()) if (p.ev.id === id) { if (yes) { const n = p.ok.size; p.ok.add(line.host); if (n < SURE && p.ok.size >= SURE) p.sure?.(p.ev.created_at); } else { const n = (p.no.get(line.host) || 0) + 1; p.no.set(line.host, n); if (n < 4) this.after(1500 * n, () => { if ([...this.posts.values()].includes(p)) line.say('EVENT', p.ev); }); } }
  }

  /* ---------- Empfangen ---------- */

  arrive(e) { if (!e || this.known.has(e.id) || !sane(e, Math.floor(this.now() / 1000))) return; this.known.add(e.id); if (this.known.size > 4000) this.known = new Set([...this.known].slice(-2000)); this.line = this.line.then(() => this.take(e)).catch(err => { this.known.delete(e.id); console.error(err); }); }
  async take(e) {
    const from = e.pubkey, d = tag(e, 'd'), k = `${from}|${d}`; if (from === this.pk || e.created_at <= (this.newest.get(k) || 0) || !await this.crypt.genuine(e)) return; this.newest.set(k, e.created_at);
    const { waiting } = this, match = this.match?.d === d ? this.match : [...this.matches.values()].find(m => m.d === d);
    if (match) { const seat = match.roster.findIndex(p => p.pk === from); if (seat >= 0) await this.sheet(match, seat, await this.crypt.unseal(await match.key(), e.content), e); return; }
    if (waiting && d === waiting.d && from === waiting.host) return this.seated(waiting, await this.crypt.unseal(await this.crypt.profileKey(waiting.k), e.content));
    const m = this.friends.find(q => q.pk === from); if (!m) return;
    if (d === this.box) return this.note(m, await this.crypt.unseal(await this.book.pair(from, true), e.content));
    const p = await this.crypt.unseal(await this.crypt.profileKey(m.key), e.content); if (p) { this.here.set(from, { st: p.w ? 'weg' : p.b ? 'spielt' : 'da', at: Math.min(this.now(), e.created_at * 1000) }); this.learn(from, Number.isInteger(p.l) && p.l > 0 ? p.l : 1); this.tell('lage', m); }
  }

  /* ---------- Wer ist da? ---------- */

  /** 'da', 'spielt' oder 'weg'. */
  state(pk) { const h = this.here.get(pk); return h && h.st !== 'weg' && this.now() - h.at < this.T.here ? h.st : 'weg'; }
  /** Welche Fassung der App hat ein Freund? 0 weiß ich nicht, 1 eine alte, ab 2 kennt sie die Duelle. */
  level(pk) { return this.levels.get(pk) || 0; }
  learn(pk, l) { if (this.levels.get(pk) === l) return; this.levels.set(pk, l); this.store(); }
  async wave(on) { if (!this.book.name || !this.friends.length) return; const d = await this.place('da', this.pk); this.lastBeat = this.now(); return this.put(d, () => this.crypt.profileKey(this.book.b.key), () => on ? { v: 1, b: this.match && !this.match.table.over ? 1 : 0, l: LEVEL } : { v: 1, w: 1, l: LEVEL }, Math.ceil(this.T.here / 1000) + 60); }
  beat() { if (this.on) this.wave(!this.asleep || !!this.match); }
  /** Die App ist im Hintergrund: Anfragen kommen noch an, aber Freunde sehen, dass man gerade nicht da ist. */
  rest(asleep) { if (!!this.asleep === asleep) return; this.asleep = asleep; this.beat(); }
  /** Läuft alle paar Sekunden: Lebenszeichen, Abgelaufenes wegräumen, und nachsehen, ob jemand weg ist. */
  pulse() {
    if (!this.on) return; const t = this.now(); if (t - (this.lastBeat || 0) >= this.T.beat) this.beat(); if (this.loaded) this.sweep(); const { match } = this;
    if (match && t - match.sent >= this.T.pulse) this.send(match); if (match) this.tell('puls', match);
  }

  /* ---------- Einladen ---------- */

  async note(m, data) {
    if (!data || typeof data !== 'object') return; const { inv, re } = data;
    if (re && this.lobby && re.g === this.lobby.g && re.n === this.lobby.guests.get(m.pk)?.n) this.replied(m.pk, re.a);
    const mine = this.sent.get(m.pk); if (re && mine && re.g === mine.g && re.n === mine.n) await this.said(mine, re.a);
    // Er hat zurückgezogen, als ich gerade zugesagt habe. Dann hat das Duell nie angefangen.
    if (Array.isArray(data.off)) for (const q of [...this.matches.values()]) if (!q.table.ready && !q.round && q.roster[0].pk === m.pk && data.off.includes(q.g)) this.scrap(q);
    const old = this.asked.get(m.pk), t = this.now();
    if (inv && duel(inv.t)) this.challenged(m, inv);
    else if (inv && isHex(inv.g, 32) && Number.isInteger(inv.n) && isHex(inv.k, 64) && Object.hasOwn(RULES, inv.t) && Number.isFinite(inv.ex)) {
      const said = this.replies.get(m.pk), same = q => q && q.g === inv.g && q.n === inv.n; if (same(old) || same(said)) return; const ex = Math.min(inv.ex, t + this.T.invite); if (ex <= t) return;
      // Laden sich beide gleichzeitig zum selben Spiel ein, gilt eine der beiden Einladungen als angenommen.
      const mine = this.lobby?.t === inv.t && this.lobby.guests.get(m.pk); this.asked.set(m.pk, { pk: m.pk, name: m.name, g: inv.g, n: inv.n, k: inv.k, t: inv.t, ex }); if (old && duel(old.t)) { this.store(); this.tell('laufend'); }
      if (this.match && !this.match.duel && !this.match.table.over) { this.reply(m.pk, 'besetzt'); return; } if (mine?.st === 'offen' && this.lobby.guests.size === 1 && this.pk > m.pk) { this.cancel(); this.accept(m.pk); return; } if (mine?.st === 'offen' && this.lobby.guests.size === 1) return;
      this.after(ex - t, () => { if (same(this.asked.get(m.pk))) { this.asked.delete(m.pk); this.tell('einladungweg', m, 'abgelaufen'); } }); this.tell('einladung', this.asked.get(m.pk)); return;
    } else if (old) { this.asked.delete(m.pk); if (!old.still) this.tell('einladungweg', m, 'zurückgezogen'); if (duel(old.t)) { this.store(); this.tell('laufend'); } }
    const { waiting } = this; if (waiting?.host === m.pk) this.after(8000, () => { if (this.waiting === waiting) this.fell(); });
  }
  /** Mein Zettel an einen Freund: meine Einladung an ihn, meine Antwort auf seine und welche Einladungen nicht mehr gelten. */
  async write(pk) {
    const s = this.sent.get(pk), r = this.replies.get(pk), long = s?.st === 'offen' || r?.duel || this.off.has(pk);
    return this.put(await this.place('spiel', pk), () => this.book.pair(pk, false), () => {
      const g = this.lobby?.guests.get(pk), s = this.sent.get(pk), r = this.replies.get(pk), off = this.off.get(pk);
      return { v: 1, inv: g?.st === 'offen' ? { g: this.lobby.g, n: g.n, k: this.lobby.k, t: this.lobby.t, ex: g.ex } : s?.st === 'offen' ? { g: s.g, n: s.n, k: s.k, t: s.t, ex: s.ex, o: s.opt, c: s.c } : null, re: r ? { g: r.g, n: r.n, a: r.a } : null, ...(off ? { off } : {}) };
    }, long ? LIFE : 3600);
  }

  /** Lädt einen Freund ein. Eine offene Einladung wird nicht noch einmal verschickt. `opt` ist die Auswahl bei Memory. */
  invite(pk, t, opt) {
    const m = this.friends.find(q => q.pk === pk); if (!m) throw new Trouble('fremd'); if (duel(t)) return this.challenge(m, t, opt); if (this.match && !this.match.table.over) throw new Trouble('spielt'); if (this.waiting) this.fell();
    if (this.lobby && this.lobby.t !== t) this.cancel(); const old = this.lobby?.guests.get(pk); if (old?.st === 'offen' || old?.st === 'ja') return false; this.recall(pk);
    if (!this.lobby) this.lobby = { g: this.crypt.random(16), k: this.crypt.random(32), t, guests: new Map() }; const lobby = this.lobby; const max = RULES[t].max - 1;
    if ([...lobby.guests.values()].filter(g => g.st === 'offen' || g.st === 'ja').length >= max) throw new Trouble('vollertisch');
    const g = { pk, name: m.name, st: 'offen', n: lobby.count = (lobby.count || 0) + 1, ex: this.now() + this.T.invite }; lobby.guests.set(pk, g); this.write(pk);
    this.after(this.T.invite + 1500, () => { if (this.lobby === lobby && lobby.guests.get(pk) === g && g.st === 'offen') { g.st = 'weg'; this.write(pk); this.tell('gast', g); } }); this.tell('gast', g); return true;
  }
  /** Zieht eine Einladung zurück. */
  withdraw(pk) { this.recall(pk); const g = this.lobby?.guests.get(pk); if (!g || g.st !== 'offen') return; this.lobby.guests.delete(pk); this.write(pk); if (!this.lobby.guests.size) this.lobby = null; this.tell('gast', { ...g, st: 'zurück' }); }
  /** Bricht die ganze Runde ab, bevor sie losgeht. */
  async cancel() {
    const { lobby } = this; if (!lobby) return; this.lobby = null; const said = [...lobby.guests.values()]; for (const g of said) if (g.st === 'offen' || g.st === 'ja') this.write(g.pk);
    if (said.some(g => g.st === 'ja')) this.put(await this.place('tisch', lobby.g), () => this.crypt.profileKey(lobby.k), () => ({ v: 1, off: 1 }), 3600);
  }
  replied(pk, a) {
    const { lobby } = this, g = lobby.guests.get(pk); if (!g || g.st !== 'offen' && !(g.st === 'weg' && this.now() - g.ex < 10e3)) return;
    if (a === 'ja') { g.st = 'ja'; this.tell('zusage', g); const yes = [...lobby.guests.values()].filter(x => x.st === 'ja').length; if (yes + 1 >= RULES[lobby.t].max) this.go(); }
    else { g.st = a === 'besetzt' ? 'besetzt' : 'nein'; this.write(pk); this.tell('absage', g); }
  }
  get table() { return this.lobby ? [...this.lobby.guests.values()].filter(g => g.st === 'ja') : []; }
  /** So stehen ich und ein Freund in der Liste der Mitspieler. */
  self() { return { pk: this.pk, n: this.book.name, c: this.look() }; }
  buddy(pk, name = '') { const m = this.book.mate(pk), s = m?.prof; return { pk, n: m?.name || name, c: s?.c?.[s.a] || s?.c?.[0] || null }; }

  /** Der Gastgeber fängt an, sobald genug zugesagt haben. */
  async go() {
    const { lobby } = this, yes = this.table; if (!lobby || !yes.length || lobby.gone) return false; lobby.gone = true; const roster = [this.self(), ...yes.map(g => this.buddy(g.pk))];
    await this.put(await this.place('tisch', lobby.g), () => this.crypt.profileKey(lobby.k), () => ({ v: 1, t: lobby.t, p: roster })); if (this.lobby !== lobby) return false; this.lobby = null; for (const g of lobby.guests.values()) if (g.st !== 'nein') this.write(g.pk);
    await this.open({ g: lobby.g, k: lobby.k, t: lobby.t, roster: cleanRoster(roster, this.now()), round: 0, first: null }); return true;
  }

  /** Antwort auf eine Einladung. */
  reply(pk, a) { const q = this.asked.get(pk); if (!q) return null; this.asked.delete(pk); this.replies.set(pk, { g: q.g, n: q.n, a, ...(duel(q.t) ? { duel: true, at: this.now() } : {}) }); this.write(pk); if (duel(q.t)) { this.store(); this.tell('laufend'); } return q; }
  decline(pk) { const q = this.reply(pk, 'nein'); if (q) this.tell('einladungweg', q, 'abgelehnt'); }
  async accept(pk, front = true) {
    const q = this.asked.get(pk); if (!q || q.ex < this.now()) { this.asked.delete(pk); throw new Trouble('abgelaufen'); } if (this.match && !this.match.duel && !this.match.table.over) throw new Trouble('spielt'); if (duel(q.t)) return this.join(q, front); await this.cancel(); this.reply(pk, 'ja');
    const waiting = this.waiting = { host: pk, name: q.name, g: q.g, n: q.n, k: q.k, t: q.t, d: await this.place('tisch', q.g) }; this.net.follow('tisch', [{ kinds: [KIND], authors: [pk], '#d': [waiting.d] }], e => this.arrive(e));
    this.after(this.T.start, () => { if (this.waiting === waiting) this.fell(); }); this.tell('warten', waiting);
  }
  /** Die Runde kommt nicht zustande, oder man möchte nicht mehr warten. */
  fell(own = false) { const { waiting } = this; if (!waiting) return; this.waiting = null; this.net.unfollow('tisch'); if (own) { this.replies.set(waiting.host, { g: waiting.g, n: waiting.n, a: 'nein' }); this.write(waiting.host); } else this.tell('geplatzt', waiting); }
  async seated(waiting, data) {
    if (!data || this.waiting !== waiting) return; if (data.off) return this.fell(); const roster = cleanRoster(data.p, this.now()); if (data.t !== waiting.t || !roster || roster[0].pk !== waiting.host || !roster.some(p => p.pk === this.pk) || roster.length > RULES[data.t].max) return;
    this.waiting = null; this.net.unfollow('tisch'); await this.open({ g: waiting.g, k: waiting.k, t: waiting.t, roster, round: 0, first: null });
  }

  /* ---------- Einladungen zu Duellen ---------- */

  /** Lädt einen Freund zu einem Duell ein, auch wenn er gerade nicht da ist. Liefert 'ja', wenn er mich schon zum selben eingeladen hatte. */
  challenge(m, t, opt) {
    const { pk, name } = m, now = this.now(), o = optOf(t, opt ?? RULES[t].opts?.[0]), q = this.asked.get(pk), old = this.sent.get(pk); if (o === undefined) throw new Trouble('auswahl');
    if (old?.st === 'offen' && old.ex > now && old.t === t && old.opt === o) return false; if (this.running + [...this.sent.values()].filter(s => s.st === 'offen' && s.pk !== pk).length >= MOST) throw new Trouble('zuviele');
    if (q && q.t === t && q.opt === o && q.ex > now) { if (this.match && !this.match.duel && !this.match.table.over) throw new Trouble('spielt'); this.accept(pk).catch(e => console.error(e)); return 'ja'; }
    this.withdraw(pk); const secret = this.crypt.random(32), s = { pk, name, t, opt: o, g: this.crypt.random(16), n: 1, k: this.crypt.random(32), secret, c: sha(secret), st: 'offen', ex: now + this.T.ask };
    this.sent.set(pk, s); this.store(); this.write(pk); this.tell('gast', s); this.tell('laufend'); return true;
  }
  /** Nimmt eine Einladung zu einem Duell zurück. Der Freund erfährt, welche nicht mehr gilt, falls er gerade zugesagt hat. */
  recall(pk) {
    const s = this.sent.get(pk); if (!s) return; this.sent.delete(pk); if (s.st === 'offen' || s.st === 'weg') this.off.set(pk, [s.g, ...(this.off.get(pk) || [])].slice(0, 4)); this.store(); this.write(pk); this.tell('gast', { ...s, st: 'zurück' }); this.tell('laufend');
  }
  /** Ein Freund lädt mich zu einem Duell ein. */
  challenged(m, inv) {
    const { pk, name } = m, t = this.now(), opt = optOf(inv.t, inv.o), same = q => q && q.g === inv.g && q.n === inv.n; if (!isHex(inv.g, 32) || !Number.isInteger(inv.n) || !isHex(inv.k, 64) || !isHex(inv.c, 64) || opt === undefined || !Number.isFinite(inv.ex)) return;
    if (same(this.asked.get(pk)) || same(this.replies.get(pk)) || [...this.matches.values()].some(x => x.g === inv.g)) return; const ex = Math.min(inv.ex, t + this.T.ask); if (ex <= t) return;
    const q = { pk, name, g: inv.g, n: inv.n, k: inv.k, t: inv.t, opt, c: inv.c, ex }, mine = this.sent.get(pk); this.asked.set(pk, q);
    // Laden sich beide gleichzeitig zum selben Duell ein, gilt eine der beiden Einladungen als angenommen. Die andere steht nur still in der Liste.
    if (mine?.st === 'offen' && mine.t === q.t && mine.opt === opt) { if (this.pk > pk) { this.accept(pk, 'frei').then(() => this.recall(pk), () => { this.store(); this.tell('einladung', q); this.tell('laufend'); }); return; } q.still = true; }
    this.store(); if (!q.still) this.tell('einladung', q); this.tell('laufend');
  }
  /** Duell annehmen: Die Partie geht hier sofort auf, der Gastgeber zieht nach, sobald er die Zusage sieht. */
  async join(q, front) {
    if (this.running >= MOST) throw new Trouble('zuviele'); this.reply(q.pk, 'ja'); if (this.waiting) this.fell(true); this.cancel();
    return this.open({ g: q.g, k: q.k, t: q.t, opt: q.opt, c: q.c, roster: cleanRoster([this.buddy(q.pk, q.name), this.self()], this.now()), round: 0, first: null, front });
  }
  /** Antwort auf meine Einladung. Eine Zusage zählt auch noch, wenn ich sie erst am nächsten Tag sehe. */
  async said(s, a) {
    if (s.st !== 'offen' && !(a === 'ja' && s.st === 'weg' && this.now() < s.ex + this.T.ask)) return;
    if (a !== 'ja') { s.st = a === 'besetzt' ? 'besetzt' : 'nein'; this.store(); this.write(s.pk); this.tell('absage', s); this.tell('laufend'); return; }
    s.st = 'ja'; this.tell('zusage', s); await this.open({ g: s.g, k: s.k, t: s.t, opt: s.opt, secret: s.secret, roster: cleanRoster([this.self(), this.buddy(s.pk, s.name)], this.now()), round: 0, first: null, front: 'frei' });
    if (this.sent.get(s.pk) === s) this.sent.delete(s.pk); this.store(); this.write(s.pk); this.tell('laufend');
  }

  /* ---------- Die Partie ---------- */

  async make({ g, k, t, opt = null, roster, round, first, wins, draws = 0, secret, sheet, last, c, priv, at }) {
    const seat = roster.findIndex(p => p.pk === this.pk), table = new Table({ game: t, n: roster.length, first, opt }), now = this.now(); if (seat < 0) return null;
    const match = { g, k, t, opt, roster, round, seat, table, duel: duel(t), wins: wins || roster.map(() => 0), draws, was: { wins: wins ? [...wins] : roster.map(() => 0), draws }, secret: secret || this.crypt.random(32), alive: roster.map(() => now), seen: roster.map(() => at || now), notes: roster.map(() => null), pause: roster.map(() => false), sent: 0, at: at || now, used: now, front: false, left: false, result: null, d: await this.place('partie', `${g}.${round}`), id: `${g.slice(0, 16)}.${round}`, key: () => match.box ??= this.crypt.profileKey(k) };
    // Nur für Duelle: was auf dem Gerät bleibt, ob ich am Zug bin und wann nachweislich etwas von mir auf den Servern lag.
    if (match.duel) Object.assign(match, { priv: priv || { h: this.crypt.random(32), ships: null }, due: false, got: null, mail: [], did: [], heard: 0 });
    if (last) this.last[match.d] = last; if (sheet) table.sheets[seat] = sheet; else table.sheets[seat].c = await this.crypt.digest(match.secret); if (c) table.sheets[1 - seat].c = c; return match;
  }
  /** `front`: true kommt auf den Bildschirm. 'frei' nur, wenn dort Platz ist, sonst wartet das Duell in der Liste. */
  async open({ front = true, ...data }) {
    const match = await this.make(data); if (!match) return null; const old = this.match, rival = match.roster.find(p => p.pk !== this.pk).pk;
    if (match.duel) { if (this.matches.has(match.id)) return this.matches.get(match.id); for (const [id, m] of [...this.matches]) if (m.g === match.g) { m.left = true; this.matches.delete(id); } this.matches.set(match.id, match); }
    const up = !match.duel || front === true || (old ? old.table.over && old.roster.some(p => p.pk === rival) : this.free()); if (up) { this.clear(match); this.match = match; match.front = true; } this.tune();
    // Wer zurückkommt, wartet erst kurz auf die Blätter der anderen und schickt dann sein eigenes.
    this.send(match); if (up) this.tell('partie', match); if (match.duel) { this.forward(match); this.tell('laufend'); } this.beat(); return match;
  }
  /** Macht den Bildschirm frei. Ein laufendes Duell macht Pause, sonst steht man vom alten Tisch auf, damit dort niemand auf eine Revanche wartet. */
  clear(next) {
    const old = this.match; if (!old || old === next) return; this.match = null; old.front = false;
    if (old.g === next.g) return; if (old.duel) { if (old.table.over) this.drop(old.id); else this.send(old); return; }
    old.table.sheets[old.seat].re = -1; this.send(old); old.left = true; if (next.duel) this.disk.save(null);
  }
  /** Ein Dauerauftrag für alle Partien: alles, was die Gegner an einen der Plätze legen. */
  tune() {
    const list = [...new Set([...this.matches.values(), ...(this.match ? [this.match] : [])])]; if (!list.length) return this.net.unfollow('partie');
    this.net.follow('partie', [{ kinds: [KIND], authors: [...new Set(list.flatMap(m => m.roster.filter(p => p.pk !== this.pk).map(p => p.pk)))], '#d': list.map(m => m.d) }], e => this.arrive(e));
  }
  /** Schickt mein Blatt an die Mitspieler und merkt es sich auf dem Gerät. */
  send(match, life = match.duel ? LONG : LIFE) {
    const now = this.now(); match.sent = now; if (match.front) match.used = now; this.keep(match); let tip = -1;
    const data = () => { const sheet = match.table.sheets[match.seat]; tip = sheet.m[sheet.m.length - 2] ?? -1; return { v: 1, ...sheet, b: Math.floor(this.now() / 1000), ...(match.duel && !match.front ? { p: 1 } : {}) }; };
    return this.put(match.d, match.key, data, life, { duel: match.duel, made: ev => { match.notes[match.seat] = ev; }, sure: match.duel ? at => this.proven(match, at, tip) : null }).then(() => { if (this.match === match || match.duel) this.keep(match); });
  }
  keep(match) { if (match.duel) return this.store(); if (!match.left) this.disk.save({ g: match.g, k: match.k, t: match.t, roster: match.roster.map(({ pk, n, c }) => ({ pk, n, c })), round: match.round, first: match.table.first, wins: match.was.wins, draws: match.was.draws, secret: match.secret, sheet: match.table.sheets[match.seat], last: this.posts.get(match.d)?.ev.created_at || this.last[match.d] || 0, at: this.now() }); }
  async resume() {
    const x = this.disk.load(); if (!x || typeof x !== 'object') return; const roster = cleanRoster(x.roster, this.now()), sheet = cleanSheet(x.sheet, x.t);
    if (this.now() - x.at > this.T.keep || !roster || !sheet || !Object.hasOwn(RULES, x.t) || duel(x.t) || !isHex(x.g, 32) || !isHex(x.k, 64) || !isHex(x.secret, 64) || !roster.some(p => p.pk === this.pk)) return this.disk.save(null);
    await this.open({ g: x.g, k: x.k, t: x.t, roster, round: x.round | 0, first: x.round ? x.first : null, wins: Array.isArray(x.wins) && x.wins.length === roster.length ? x.wins.map(v => v | 0) : null, draws: x.draws | 0, secret: x.secret, sheet, last: x.last | 0 }); if (this.match) this.match.back = true;
  }

  async sheet(match, seat, raw, e) {
    const x = cleanSheet(raw, match.t); if (!x) return; const t = this.now(), at = Math.min(t, e.created_at * 1000), was = match.alive[seat], { table } = match, old = table.sheets[seat];
    // Ein alter Zettel, der nach dem Neuladen vom Server kommt, heißt nicht, dass der andere gerade da ist.
    match.alive[seat] = match.duel && t - at > SLACK * 1000 ? Math.max(at, Math.min(was, t)) : t; match.seen[seat] = Math.max(match.seen[seat], at); match.pause[seat] = !!raw.p; match.notes[seat] = e; if (was < t - this.T.gone) this.tell('puls', match);
    const re = old.re, proof = x.s && !old.s ? await this.crypt.digest(x.s) : undefined; if (match.left) return;
    if (match.duel && !match.done && x.k.some(([s, ply]) => s === match.seat && !old.k.some(k => k[0] === s && k[1] === ply) && this.lied(match, ply, e.created_at))) table.bad = seat; else table.take(seat, x, proof);
    if (!match.duel && this.match !== match) return; this.forward(match);
    if (table.sheets[seat].re !== re) { this.tell('revanche', match, seat); this.again(match); }
  }
  /** Bringt die Partie auf den neuesten Stand. */
  forward(match) {
    const { table, seat } = match, mine = table.sheets[seat], news = st => this.tell('zug', match, st.ev, copy({ ...st, ev: [] })); if (table.sealed && !mine.s) { mine.s = match.secret; this.send(match); }
    const had = table.ready; table.run(news);
    if (match.duel) {
      // Karten und Schüsse beantwortet das Gerät von selbst, auch während der Pause. Nach dem Ende zeigt es seine Flotte vor.
      while (table.auto(seat, match.priv)) { this.send(match); table.run(news); }
      if (table.st?.over && table.rules.reveal && !mine.h && table.st.locks[seat]) { mine.h = table.rules.reveal(match.priv); this.send(match); table.run(); }
    }
    if (table.ready && !had && !(match.duel && table.over)) this.tell('los', match); if (match.duel) this.turn(match);
    if (!table.over || match.done) return; const { st } = table;
    // Der Verlierer wartet kurz, ob die Flotte des Gewinners ehrlich war.
    if (match.duel && table.bad < 0 && st?.over && !table.proved && !st.out.length && !match.late) { match.wait ??= this.after(this.T.proof, () => { match.late = true; if (!match.left) this.forward(match); }); return; }
    match.done = true; const r = match.result = table.result(seat); if (match.duel && (table.dead || r?.forfeit && !r.moves)) return this.scrap(match);
    if (r) { if (r.draw) match.draws++; else match.wins[r.order[0]]++; } this.beat(); this.tell('ende', match, r); if (match.duel) { this.store(); this.tell('laufend'); }
  }
  /** Bin ich in einem Duell am Zug? Kommt der Zug in der Pause zu mir, erfährt es die Oberfläche einmal. */
  turn(match) {
    const { table: { st, over }, seat } = match, due = !!st && !over && st.phase !== 'mischen' && (st.phase === 'setzen' ? !st.locks[seat] : (st.who ?? st.turn) === seat); if (due === match.due) return; match.due = due; this.store();
    if (due && this.match !== match) this.tell('dran', match); this.tell('laufend');
  }
  play(move) { const { match } = this; if (!match || !match.table.play(match.seat, move)) return false; this.send(match); this.forward(match); return true; }
  /** Aufgeben, auch aus der Liste heraus. Hat ein Duell noch gar nicht richtig angefangen, verschwindet es einfach. */
  giveUp(id) {
    const match = id ? this.matches.get(id) : this.match; if (!match || match.table.over) return; match.own = true; match.table.quit(match.seat);
    // Der Gastgeber hat die Zusage vielleicht noch gar nicht gesehen. Dann wird eine Absage daraus.
    const host = match.roster[0].pk, re = this.replies.get(host); if (match.duel && !match.table.ready && re?.g === match.g && re.a === 'ja') { re.a = 'nein'; this.write(host); } this.send(match); this.forward(match);
  }
  /** Ist ein Mitspieler gerade nicht verbunden? */
  away(match, seat) { return seat !== match.seat && !match.table.st?.out.includes(seat) && this.now() - match.alive[seat] > this.T.gone; }
  /** Darf ich ein Duell für mich beanspruchen? Nur wenn der andere dran ist und seit einem ganzen Tag nichts von ihm kam. */
  mayClaim(match = this.match) { const st = match?.table.st; return !!match?.duel && !!st && !match.table.over && st.turn !== match.seat && this.now() - match.seen[st.turn] > this.T.claim; }
  /** Nicht länger warten: geht erst, wenn der andere wirklich weg ist. */
  skip(id) { const match = id ? this.matches.get(id) : this.match, turn = match?.table.st?.turn; if (turn === undefined || !(match.duel ? this.mayClaim(match) : this.away(match, turn))) return false; match.table.skip(match.seat); this.send(match); this.forward(match); return true; }

  rematch(id) { const match = id ? this.matches.get(id) : this.match; if (!match?.table.over) return; match.table.sheets[match.seat].re = 1; this.send(match); this.again(match); }
  /** Wollen alle eine Revanche, geht es sofort weiter. */
  async again(match) {
    if (!match.duel && this.match !== match || match.left || match.next || !match.table.over || !match.table.sheets.every(x => x.re === 1)) return; match.next = true;
    const { g, k, t, opt, roster, wins, draws, table } = match; await this.open({ g, k, t, opt, roster, round: match.round + 1, first: table.nextFirst, wins, draws, front: this.match === match || 'frei' });
  }
  /** Verlässt den Tisch. Eine laufende Partie gilt als aufgegeben. */
  async leave() {
    const { match } = this; if (!match) return; if (!match.table.over) this.giveUp(); if (match.duel) { await this.drop(match.id); return; }
    match.table.sheets[match.seat].re = -1; const sent = this.send(match); match.left = true; this.disk.save(null); this.match = null; this.tune(); this.beat(); await sent; this.disk.save(null);
  }

  /* ---------- Mehrere Duelle ---------- */

  /** Holt ein Duell auf den Bildschirm. Ist es schon zu Ende, kommt gleich danach noch einmal das Ergebnis. */
  show(id) {
    const match = this.matches.get(id), old = this.match; if (!match || old && old !== match && !old.duel && !old.table.over) return false; if (old === match) return true;
    this.clear(match); this.match = match; match.front = true; this.tune(); this.send(match); this.tell('partie', match); if (match.done) this.tell('ende', match, match.result); this.beat(); this.tell('laufend'); return true;
  }
  /** Legt das Duell auf dem Bildschirm weg. Es geht weiter, sobald man es wieder holt. */
  park() { const { match } = this; if (!match?.duel) return false; this.match = null; match.front = false; match.used = this.now(); this.send(match); this.beat(); this.tell('laufend'); return true; }
  /** Nimmt ein fertiges Duell aus der Liste. Der andere sieht, dass man vom Tisch aufgestanden ist. */
  async drop(id) { const match = this.matches.get(id); if (!match?.table.over) return false; match.table.sheets[match.seat].re = -1; const sent = this.send(match, LIFE); this.remove(match); this.tell('laufend'); await sent; return true; }
  /** Ein Duell, das nie richtig angefangen hat, verschwindet ohne Ergebnis. */
  scrap(match) { if (match.left) return; if (match.own) this.send(match, LIFE); this.remove(match); this.tell('geplatzt', match, !!match.own); this.tell('laufend'); }
  remove(match) { match.left = true; match.front = false; clearTimeout(match.wait); this.matches.delete(match.id); if (this.match === match) { this.match = null; this.beat(); } this.tune(); this.store(); }
  /** Räumt weg, was abgelaufen ist: Einladungen nach einem Tag, Duelle ohne Anfang nach zwei Tagen, alle anderen nach zwei Wochen ohne Regung. */
  sweep() {
    const t = this.now(); let fresh = false;
    for (const [pk, q] of [...this.asked]) if (duel(q.t) && q.ex <= t) { this.asked.delete(pk); fresh = true; if (!q.still) this.tell('einladungweg', q, 'abgelaufen'); }
    for (const [pk, s] of [...this.sent]) if (s.st === 'offen' && s.ex <= t) { s.st = 'weg'; fresh = true; this.write(pk); this.tell('gast', s); } else if (s.st !== 'offen' && s.st !== 'ja' && s.ex + this.T.ask <= t) { this.sent.delete(pk); fresh = true; }
    for (const m of [...this.matches.values()]) if (!m.table.ready && !m.table.over && t - m.at > this.T.wait) this.scrap(m); else if (t - Math.max(m.used, m.at, ...m.seen) > this.T.idle) { this.remove(m); fresh = true; }
    if (fresh) { this.store(); this.tell('laufend'); }
  }

  /** Mindestens zwei Server haben mein Blatt: der Beweis, dass ich da war und welche Züge schon auf dem Tisch lagen. */
  proven(match, at, tip) {
    if (at - (match.mail[match.mail.length - 1] || 0) >= 1800) match.mail = [...match.mail, at].slice(-60); match.heard = at; const { m } = match.table.sheets[match.seat], top = match.did.length ? match.did[match.did.length - 1][0] : -1;
    for (let i = 0; i < m.length; i += 2) if (m[i] > top && m[i] <= tip) match.did.push([m[i], at]); match.did = match.did.slice(-12); this.store();
  }
  /** Der andere behauptet, ich sei einen ganzen Tag weg gewesen. Ist das nachweislich gelogen? Zehn Minuten Unterschied zwischen den Uhren sind erlaubt. */
  lied(match, ply, at) {
    const far = this.T.claim / 1000; if ([...match.mail, match.heard].some(s => s < at - SLACK && s > at - far + SLACK)) return true;
    // Oder er war selbst dran: Mein Zug mit dieser Nummer lag schon lange auf den Servern.
    const { m } = match.table.sheets[match.seat], done = match.did.find(d => d[0] === ply); return m.some((v, i) => i % 2 === 0 && v === ply) && (done ? done[1] < at - SLACK : match.did.length > 0 && ply < match.did[0][0]);
  }

  /* ---------- Speichern ---------- */

  /** Merkt sich Duelle und Einladungen auf dem Gerät, dazu letzte Zettel, die noch bei keinem Server sicher angekommen sind. */
  store() {
    if (!this.disk.saveAll || !this.loaded) return; const list = [...this.matches.values()], spots = new Set(list.map(m => m.d));
    this.disk.saveAll({ v: 1, front: this.match?.duel ? this.match.id : '', sent: [...this.sent.values()], asked: [...this.asked.values()].filter(q => duel(q.t)), said: [...this.replies].filter(([, r]) => r.duel).map(([pk, r]) => ({ pk, ...r })), off: [...this.off], levels: [...this.levels],
      out: [...this.posts].filter(([d, p]) => p.duel && p.ok.size < SURE && !spots.has(d)).map(([, p]) => p.ev),
      list: list.map(m => ({ g: m.g, k: m.k, t: m.t, opt: m.opt, roster: m.roster.map(({ pk, n, c }) => ({ pk, n, c })), round: m.round, first: m.table.first, wins: m.was.wins, draws: m.was.draws, secret: m.secret, priv: m.priv, sheets: m.table.sheets, last: this.posts.get(m.d)?.ev.created_at || this.last[m.d] || 0, at: m.at, used: m.used, seen: m.seen, mail: m.mail, did: m.did, heard: m.heard, due: m.due, end: m.done ? 1 : 0, got: m.got })) });
  }
  /** Holt alles wieder vom Gerät. Was nicht stimmt, fällt weg. */
  async load() {
    let x = null; try { x = this.disk.loadAll?.(); } catch { /* unlesbar */ } const me = this.pk, now = this.now(), list = (v, most = 60) => Array.isArray(v) ? v.slice(0, most).filter(q => q && typeof q === 'object') : [], mate = pk => this.friends.some(m => m.pk === pk);
    const asks = q => mate(q.pk) && isHex(q.g, 32) && Number.isInteger(q.n) && isHex(q.k, 64) && isHex(q.c, 64) && duel(q.t) && optOf(q.t, q.opt) !== undefined && Number.isFinite(q.ex) && typeof q.name === 'string';
    if (x?.v === 1) {
      for (const q of list(x.asked)) if (asks(q) && !this.asked.has(q.pk)) this.asked.set(q.pk, { pk: q.pk, name: q.name, g: q.g, n: q.n, k: q.k, t: q.t, opt: q.opt ?? null, c: q.c, ex: q.ex, ...(q.still ? { still: true } : {}) });
      // Eine Zusage, bei der die App mittendrin zuging, wird einfach noch einmal gelesen.
      for (const q of list(x.sent)) if (asks(q) && isHex(q.secret, 64) && sha(q.secret) === q.c && ['offen', 'ja', 'nein', 'besetzt', 'weg'].includes(q.st) && !this.sent.has(q.pk)) this.sent.set(q.pk, { pk: q.pk, name: q.name, t: q.t, opt: q.opt ?? null, g: q.g, n: q.n, k: q.k, secret: q.secret, c: q.c, st: q.st === 'ja' ? 'offen' : q.st, ex: q.ex });
      for (const r of list(x.said)) if (mate(r.pk) && isHex(r.g, 32) && Number.isInteger(r.n) && ['ja', 'nein', 'besetzt'].includes(r.a) && now - r.at < LIFE * 1000 && !this.replies.has(r.pk)) this.replies.set(r.pk, { g: r.g, n: r.n, a: r.a, duel: true, at: r.at });
      for (const [pk, gs] of list(x.off)) if (mate(pk) && Array.isArray(gs) && gs.every(g => isHex(g, 32)) && !this.off.has(pk)) this.off.set(pk, gs.slice(0, 4)); for (const [pk, l] of list(x.levels)) if (mate(pk) && Number.isInteger(l) && !this.levels.has(pk)) this.levels.set(pk, l);
      for (const e of list(x.out, 20)) { const d = e.pubkey === me && Array.isArray(e.tags) ? tag(e, 'd') : ''; if (d && sane(e, Math.floor(now / 1000)) && !this.posts.has(d)) { this.posts.set(d, { ev: e, ok: new Set(), no: new Map(), until: Number(tag(e, 'expiration')) || 0, duel: true, sure: () => this.store() }); for (const l of this.net.lines) l.say('EVENT', e); } }
      for (const q of list(x.list, 40)) { const m = await this.revive(q).catch(() => null); if (me !== this.pk) return; if (m && !this.matches.has(m.id)) this.matches.set(m.id, m); }
      for (const [pk, s] of [...this.sent]) if ([...this.matches.values()].some(m => m.g === s.g)) this.sent.delete(pk); if (typeof x.front === 'string') this.front = x.front;
    }
    this.loaded = true;
  }
  /** Baut ein gespeichertes Duell wieder auf und spielt es still bis zum letzten Stand nach. */
  async revive(q) {
    const now = this.now(), num = (v, most = now) => Number.isFinite(v) && v > 0 ? Math.min(v, most) : 0, roster = cleanRoster(q.roster, now), seat = roster ? roster.findIndex(p => p.pk === this.pk) : -1;
    if (seat < 0 || roster.length !== 2 || !duel(q.t) || optOf(q.t, q.opt) === undefined || !isHex(q.g, 32) || !isHex(q.k, 64) || !isHex(q.secret, 64) || !isHex(q.priv?.h, 64) || !Number.isInteger(q.round) || q.round < 0 || q.round && q.first !== 0 && q.first !== 1 || !Array.isArray(q.sheets)) return null;
    const mine = cleanSheet(q.sheets[seat], q.t), his = cleanSheet(q.sheets[1 - seat], q.t), { ships } = q.priv; if (!mine || mine.c !== sha(q.secret)) return null;
    const match = await this.make({ g: q.g, k: q.k, t: q.t, opt: optOf(q.t, q.opt), roster, round: q.round, first: q.round ? q.first : null, wins: Array.isArray(q.wins) && q.wins.length === 2 ? q.wins.map(v => v | 0) : null, draws: q.draws | 0, secret: q.secret, sheet: mine, last: num(q.last, now / 1000 + LONG) | 0, at: num(q.at) || now,
      priv: { h: q.priv.h, ships: Array.isArray(ships) && ships.length < 10 && ships.every(v => v === null || Number.isInteger(v) && v >= 0 && v < 200) ? ships : null } }), { table } = match;
    if (his && (!his.s || sha(his.s) === his.c)) table.sheets[1 - seat] = his; table.run(); const secs = v => Array.isArray(v) ? v.filter(Number.isFinite).slice(-60) : [];
    Object.assign(match, { back: true, used: num(q.used) || match.at, seen: [0, 1].map(i => num(q.seen?.[i]) || match.at), alive: [0, 0], mail: secs(q.mail), heard: num(q.heard, Infinity), did: Array.isArray(q.did) ? q.did.filter(d => Array.isArray(d) && d.length === 2 && d.every(Number.isFinite)).slice(-12) : [], due: !!q.due, got: q.got && Number.isFinite(q.got.coins) ? { coins: q.got.coins, why: String(q.got.why || '').slice(0, 20) } : null });
    if (q.end && table.over) { match.done = true; const r = match.result = table.result(seat); if (r) { if (r.draw) match.draws++; else match.wins[r.order[0]]++; } } return match;
  }
  /** Nach dem Start: Das Duell vom Bildschirm kommt von selbst zurück. Jedes Blatt und jede Antwort geht einmal neu raus, falls es beim letzten Mal nicht ankam. */
  wake() {
    const m = this.matches.get(this.front); this.front = ''; if (m && !this.match && this.now() - m.used < this.T.keep) this.show(m.id); if (this.matches.size) this.tune(); this.sweep();
    for (const [pk, s] of this.sent) if (s.st === 'offen') this.write(pk); for (const [pk, r] of this.replies) if (r.duel && !this.sent.has(pk)) this.write(pk);
    for (const q of [...this.matches.values()]) { if (q !== this.match) this.send(q); this.forward(q); } if (this.matches.size || this.sent.size || this.asked.size) this.tell('laufend');
  }
}

/** Prüft die Mitspieler, die der Gastgeber nennt. Fremde Aussehen gehen durch dieselbe Kontrolle wie bei Besuchen. */
function cleanRoster(list, now) {
  if (!Array.isArray(list) || list.length < 2 || list.length > 4) return null; const out = [], seen = new Set();
  for (const p of list) { const n = tidy(p?.n); if (!isHex(p?.pk, 64) || seen.has(p.pk) || wrong(n)) return null; seen.add(p.pk); const s = p.c && guestState({ c: [p.c], p: 'wiese', l: 1 }, now); out.push({ pk: p.pk, n, c: p.c || null, capy: s?.capys[0] || { fur: 'klassisch', name: 'Capy', outfit: {} } }); }
  return out;
}
