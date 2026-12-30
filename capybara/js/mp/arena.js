// Mit Freunden spielen: wer da ist, Einladungen und laufende Partien. Ohne Oberfläche.
//
// Alles läuft über dieselben offenen Server wie die Freunde. Jeder ersetzt dabei nur seine eigenen Zettel:
// - „da“: ob man gerade in der App ist und ob man spielt, lesbar für alle, die den Freundesnamen kennen,
// - „spiel“: je Freund ein Zettel mit einer Einladung und der Antwort auf seine, lesbar nur für ihn,
// - „partie“: das eigene Blatt mit allen eigenen Zügen, lesbar nur für die Mitspieler.
// Weil auf dem Blatt immer alle Züge stehen, geht nach einem Abbruch oder Neuladen nichts verloren.

import { KIND, Trouble, isHex, sane, tag, guestState, tidy, wrong } from '../friends/book.js';
import { Table, cleanSheet } from './table.js';
import { RULES } from './rules.js';

/** Zeiten in Millisekunden. */
export const TIMES = { invite: 60e3, beat: 60e3, here: 150e3, pulse: 20e3, gone: 50e3, start: 180e3, keep: 12 * 3600e3 };
const LIFE = 2 * 86400;

export class Arena {
  /**
   * net, crypt, book: aus dem Freunde-Bereich. disk: { load, save } für die laufende Partie. look(): mein Capybara.
   * tell(was, …): Neuigkeiten für die Oberfläche.
   */
  constructor({ net, crypt, book, disk, look, tell = () => {}, now = Date.now, times = {} }) {
    Object.assign(this, { net, crypt, book, disk, look, tell, now, T: { ...TIMES, ...times } });
    this.on = false; this.here = new Map(); this.asked = new Map(); this.replies = new Map(); this.lobby = null; this.waiting = null; this.match = null;
    this.posts = new Map(); this.newest = new Map(); this.known = new Set(); this.places = new Map(); this.timers = new Set(); this.queue = new Map();
    this.line = this.out = Promise.resolve(); net.guests.add(this);
  }
  get pk() { return this.book.b.pk; }
  get friends() { return this.book.b.mates.filter(m => m.st === 'ok'); }
  after(ms, job) { const t = setTimeout(() => { this.timers.delete(t); job(); }, ms); this.timers.add(t); return t; }
  async place(what, id) { const k = `${what}|${id}`; if (!this.places.has(k)) this.places.set(k, await this.crypt.placeOf(what, id)); return this.places.get(k); }

  /* ---------- Ein- und Ausschalten ---------- */

  /** Fängt an zuzuhören. Eine Partie, die noch lief, geht weiter. */
  async start() {
    if (!this.book.name) return; const again = this.on; this.on = true; clearInterval(this.clock); this.clock = setInterval(() => this.pulse(), Math.min(5000, this.T.pulse / 2));
    await this.listen(); if (!again && !this.match) await this.resume(); this.beat();
  }
  /** Hört auf. Freunde sehen dann, dass man weg ist. */
  stop() { if (!this.on) return; this.on = false; clearInterval(this.clock); this.wave(false); }
  end() { this.on = false; clearInterval(this.clock); for (const t of this.timers) clearTimeout(t); this.timers.clear(); this.posts.clear(); this.asked.clear(); this.replies.clear(); this.lobby = this.waiting = null; this.heard = ''; }

  async listen() {
    if (!this.book.name) return; const list = this.friends, me = this.pk, box = await this.place('spiel', me), spots = await Promise.all(list.map(m => this.place('da', m.pk))); if (me !== this.pk) return;
    this.box = box; const key = JSON.stringify(list.map(m => m.pk)); if (this.heard === key) return; this.heard = key; this.beat(); if (!list.length) return this.net.unfollow('spiel');
    const authors = list.map(m => m.pk); this.net.follow('spiel', [{ kinds: [KIND], authors, '#d': [box] }, { kinds: [KIND], authors, '#d': spots }], e => this.arrive(e));
  }
  /** Freunde haben sich geändert. */
  changed() { if (this.on) this.listen(); }

  /** Alle eigenen Zettel. Wer Freunde abschaltet, löscht sie mit. */
  get mine() { return [...this.posts.keys()]; }

  /* ---------- Schicken ---------- */

  /** Schreibt einen Zettel neu. `data` wird erst beim Schreiben gefragt, deshalb zählt immer der letzte Stand. */
  put(d, key, data, life = LIFE) {
    const old = this.queue.get(d); this.queue.set(d, { key, data, life }); if (old) return this.out;
    return this.out = this.out.then(async () => {
      const q = this.queue.get(d); this.queue.delete(d); const secs = Math.floor(this.now() / 1000), at = Math.max(secs, (this.posts.get(d)?.ev.created_at || this.last?.[d] || 0) + 1);
      const ev = await this.crypt.sign(this.book.b, { kind: KIND, at, tags: [['d', d], ['expiration', String(secs + q.life)]], content: await this.crypt.seal(await q.key(), q.data()) });
      this.posts.set(d, { ev, ok: new Set(), no: new Map(), until: secs + q.life }); for (const l of this.net.lines) l.say('EVENT', ev);
    }).catch(e => { console.error(e); });
  }
  up(line) { const secs = Math.floor(this.now() / 1000); for (const [d, p] of this.posts) if (p.until < secs) this.posts.delete(d); else if (!p.ok.has(line.host)) line.say('EVENT', p.ev); }
  answer(line, id, yes) {
    for (const p of this.posts.values()) if (p.ev.id === id) { if (yes) p.ok.add(line.host); else { const n = (p.no.get(line.host) || 0) + 1; p.no.set(line.host, n); if (n < 4) this.after(1500 * n, () => { if ([...this.posts.values()].includes(p)) line.say('EVENT', p.ev); }); } }
  }

  /* ---------- Empfangen ---------- */

  arrive(e) { if (!e || this.known.has(e.id) || !sane(e, Math.floor(this.now() / 1000))) return; this.known.add(e.id); if (this.known.size > 4000) this.known = new Set([...this.known].slice(-2000)); this.line = this.line.then(() => this.take(e)).catch(err => { this.known.delete(e.id); console.error(err); }); }
  async take(e) {
    const from = e.pubkey, d = tag(e, 'd'), k = `${from}|${d}`; if (from === this.pk || e.created_at <= (this.newest.get(k) || 0) || !await this.crypt.genuine(e)) return; this.newest.set(k, e.created_at);
    const { match, waiting } = this;
    if (match && d === match.d) { const seat = match.roster.findIndex(p => p.pk === from); if (seat >= 0) await this.sheet(match, seat, await this.crypt.unseal(await match.key(), e.content)); return; }
    if (waiting && d === waiting.d && from === waiting.host) return this.seated(waiting, await this.crypt.unseal(await this.crypt.profileKey(waiting.k), e.content));
    const m = this.friends.find(q => q.pk === from); if (!m) return;
    if (d === this.box) return this.note(m, await this.crypt.unseal(await this.book.pair(from, true), e.content));
    const p = await this.crypt.unseal(await this.crypt.profileKey(m.key), e.content); if (p) { this.here.set(from, { st: p.w ? 'weg' : p.b ? 'spielt' : 'da', at: Math.min(this.now(), e.created_at * 1000) }); this.tell('lage', m); }
  }

  /* ---------- Wer ist da? ---------- */

  /** 'da', 'spielt' oder 'weg'. */
  state(pk) { const h = this.here.get(pk); return h && h.st !== 'weg' && this.now() - h.at < this.T.here ? h.st : 'weg'; }
  async wave(on) { if (!this.book.name || !this.friends.length) return; const d = await this.place('da', this.pk); this.lastBeat = this.now(); return this.put(d, () => this.crypt.profileKey(this.book.b.key), () => on ? { v: 1, b: this.match && !this.match.table.over ? 1 : 0 } : { v: 1, w: 1 }, Math.ceil(this.T.here / 1000) + 60); }
  beat() { if (this.on) this.wave(!this.asleep || !!this.match); }
  /** Die App ist im Hintergrund: Anfragen kommen noch an, aber Freunde sehen, dass man gerade nicht da ist. */
  rest(asleep) { if (!!this.asleep === asleep) return; this.asleep = asleep; this.beat(); }
  /** Läuft alle paar Sekunden: Lebenszeichen, und nachsehen, ob jemand weg ist. */
  pulse() {
    if (!this.on) return; const t = this.now(); if (t - (this.lastBeat || 0) >= this.T.beat) this.beat(); const { match } = this;
    if (match && t - match.sent >= this.T.pulse) this.send(match); if (match) this.tell('puls', match);
  }

  /* ---------- Einladen ---------- */

  note(m, data) {
    if (!data || typeof data !== 'object') return; const { inv, re } = data;
    if (re && this.lobby && re.g === this.lobby.g && re.n === this.lobby.guests.get(m.pk)?.n) this.replied(m.pk, re.a);
    const old = this.asked.get(m.pk), t = this.now();
    if (inv && isHex(inv.g, 32) && Number.isInteger(inv.n) && isHex(inv.k, 64) && Object.hasOwn(RULES, inv.t) && Number.isFinite(inv.ex)) {
      const said = this.replies.get(m.pk), same = q => q && q.g === inv.g && q.n === inv.n; if (same(old) || same(said)) return; const ex = Math.min(inv.ex, t + this.T.invite); if (ex <= t) return;
      // Laden sich beide gleichzeitig zum selben Spiel ein, gilt eine der beiden Einladungen als angenommen.
      const mine = this.lobby?.t === inv.t && this.lobby.guests.get(m.pk); this.asked.set(m.pk, { pk: m.pk, name: m.name, g: inv.g, n: inv.n, k: inv.k, t: inv.t, ex });
      if (this.match && !this.match.table.over) { this.reply(m.pk, 'besetzt'); return; } if (mine?.st === 'offen' && this.lobby.guests.size === 1 && this.pk > m.pk) { this.cancel(); this.accept(m.pk); return; } if (mine?.st === 'offen' && this.lobby.guests.size === 1) return;
      this.after(ex - t, () => { if (same(this.asked.get(m.pk))) { this.asked.delete(m.pk); this.tell('einladungweg', m, 'abgelaufen'); } }); this.tell('einladung', this.asked.get(m.pk)); return;
    }
    if (old) { this.asked.delete(m.pk); this.tell('einladungweg', m, 'zurückgezogen'); }
    const { waiting } = this; if (waiting?.host === m.pk) this.after(8000, () => { if (this.waiting === waiting) this.fell(); });
  }
  /** Mein Zettel an einen Freund: meine Einladung an ihn und meine Antwort auf seine. */
  async write(pk) { return this.put(await this.place('spiel', pk), () => this.book.pair(pk, false), () => { const g = this.lobby?.guests.get(pk); return { v: 1, inv: g?.st === 'offen' ? { g: this.lobby.g, n: g.n, k: this.lobby.k, t: this.lobby.t, ex: g.ex } : null, re: this.replies.get(pk) || null }; }, 3600); }

  /** Lädt einen Freund ein. Eine offene Einladung wird nicht noch einmal verschickt. */
  invite(pk, t) {
    const m = this.friends.find(q => q.pk === pk); if (!m) throw new Trouble('fremd'); if (this.match && !this.match.table.over) throw new Trouble('spielt'); if (this.waiting) this.fell();
    if (this.lobby && this.lobby.t !== t) this.cancel(); const old = this.lobby?.guests.get(pk); if (old?.st === 'offen' || old?.st === 'ja') return false;
    if (!this.lobby) this.lobby = { g: this.crypt.random(16), k: this.crypt.random(32), t, guests: new Map() }; const lobby = this.lobby; const max = RULES[t].max - 1;
    if ([...lobby.guests.values()].filter(g => g.st === 'offen' || g.st === 'ja').length >= max) throw new Trouble('vollertisch');
    const g = { pk, name: m.name, st: 'offen', n: lobby.count = (lobby.count || 0) + 1, ex: this.now() + this.T.invite }; lobby.guests.set(pk, g); this.write(pk);
    this.after(this.T.invite + 1500, () => { if (this.lobby === lobby && lobby.guests.get(pk) === g && g.st === 'offen') { g.st = 'weg'; this.write(pk); this.tell('gast', g); } }); this.tell('gast', g); return true;
  }
  /** Zieht eine Einladung zurück. */
  withdraw(pk) { const g = this.lobby?.guests.get(pk); if (!g || g.st !== 'offen') return; this.lobby.guests.delete(pk); this.write(pk); if (!this.lobby.guests.size) this.lobby = null; this.tell('gast', { ...g, st: 'zurück' }); }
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

  /** Der Gastgeber fängt an, sobald genug zugesagt haben. */
  async go() {
    const { lobby } = this, yes = this.table; if (!lobby || !yes.length || lobby.gone) return false; lobby.gone = true; const roster = [{ pk: this.pk, n: this.book.name, c: this.look() }, ...yes.map(g => { const m = this.book.mate(g.pk), s = m.prof; return { pk: g.pk, n: m.name, c: s?.c?.[s.a] || s?.c?.[0] || null }; })];
    await this.put(await this.place('tisch', lobby.g), () => this.crypt.profileKey(lobby.k), () => ({ v: 1, t: lobby.t, p: roster })); if (this.lobby !== lobby) return false; this.lobby = null; for (const g of lobby.guests.values()) if (g.st !== 'nein') this.write(g.pk);
    await this.open({ g: lobby.g, k: lobby.k, t: lobby.t, roster: cleanRoster(roster, this.now()), round: 0, first: null }); return true;
  }

  /** Antwort auf eine Einladung. */
  reply(pk, a) { const q = this.asked.get(pk); if (!q) return null; this.asked.delete(pk); this.replies.set(pk, { g: q.g, n: q.n, a }); this.write(pk); return q; }
  decline(pk) { const q = this.reply(pk, 'nein'); if (q) this.tell('einladungweg', q, 'abgelehnt'); }
  async accept(pk) {
    const q = this.asked.get(pk); if (!q || q.ex < this.now()) { this.asked.delete(pk); throw new Trouble('abgelaufen'); } if (this.match && !this.match.table.over) throw new Trouble('spielt'); await this.cancel(); this.reply(pk, 'ja');
    const waiting = this.waiting = { host: pk, name: q.name, g: q.g, n: q.n, k: q.k, t: q.t, d: await this.place('tisch', q.g) }; this.net.follow('tisch', [{ kinds: [KIND], authors: [pk], '#d': [waiting.d] }], e => this.arrive(e));
    this.after(this.T.start, () => { if (this.waiting === waiting) this.fell(); }); this.tell('warten', waiting);
  }
  /** Die Runde kommt nicht zustande, oder man möchte nicht mehr warten. */
  fell(own = false) { const { waiting } = this; if (!waiting) return; this.waiting = null; this.net.unfollow('tisch'); if (own) { this.replies.set(waiting.host, { g: waiting.g, n: waiting.n, a: 'nein' }); this.write(waiting.host); } else this.tell('geplatzt', waiting); }
  async seated(waiting, data) {
    if (!data || this.waiting !== waiting) return; if (data.off) return this.fell(); const roster = cleanRoster(data.p, this.now()); if (data.t !== waiting.t || !roster || roster[0].pk !== waiting.host || !roster.some(p => p.pk === this.pk) || roster.length > RULES[data.t].max) return;
    this.waiting = null; this.net.unfollow('tisch'); await this.open({ g: waiting.g, k: waiting.k, t: waiting.t, roster, round: 0, first: null });
  }

  /* ---------- Die Partie ---------- */

  async open({ g, k, t, roster, round, first, wins, draws = 0, secret, sheet, last }) {
    const seat = roster.findIndex(p => p.pk === this.pk), table = new Table({ game: t, n: roster.length, first }); if (seat < 0) return null;
    const match = { g, k, t, roster, round, seat, table, wins: wins || roster.map(() => 0), draws, was: { wins: wins ? [...wins] : roster.map(() => 0), draws }, secret: secret || this.crypt.random(32), alive: roster.map(() => this.now()), sent: 0, d: await this.place('partie', `${g}.${round}`), id: `${g.slice(0, 16)}.${round}`, key: () => match.box ??= this.crypt.profileKey(k) };
    if (last) this.last = { [match.d]: last }; if (sheet) table.sheets[seat] = sheet; else table.sheets[seat].c = await this.crypt.digest(match.secret);
    // Vom Ergebnis direkt in eine andere Runde: Der alte Tisch soll nicht auf eine Revanche warten.
    const old = this.match; if (old && old.g !== g) { old.table.sheets[old.seat].re = -1; this.send(old); old.left = true; }
    this.match = match; this.net.follow('partie', [{ kinds: [KIND], authors: roster.filter(p => p.pk !== this.pk).map(p => p.pk), '#d': [match.d] }], e => this.arrive(e));
    // Wer zurückkommt, wartet erst kurz auf die Blätter der anderen und schickt dann sein eigenes.
    this.send(match); this.tell('partie', match); this.beat(); return match;
  }
  /** Schickt mein Blatt an die Mitspieler und merkt es sich auf dem Gerät. */
  send(match) {
    match.sent = this.now(); this.keep(match);
    return this.put(match.d, match.key, () => ({ v: 1, ...match.table.sheets[match.seat], b: Math.floor(this.now() / 1000) })).then(() => { if (this.match === match) this.keep(match); });
  }
  keep(match) { if (!match.left) this.disk.save({ g: match.g, k: match.k, t: match.t, roster: match.roster.map(({ pk, n, c }) => ({ pk, n, c })), round: match.round, first: match.table.first, wins: match.was.wins, draws: match.was.draws, secret: match.secret, sheet: match.table.sheets[match.seat], last: this.posts.get(match.d)?.ev.created_at || this.last?.[match.d] || 0, at: this.now() }); }
  async resume() {
    const x = this.disk.load(); if (!x || typeof x !== 'object') return; const roster = cleanRoster(x.roster, this.now()), sheet = cleanSheet(x.sheet);
    if (this.now() - x.at > this.T.keep || !roster || !sheet || !Object.hasOwn(RULES, x.t) || !isHex(x.g, 32) || !isHex(x.k, 64) || !isHex(x.secret, 64) || !roster.some(p => p.pk === this.pk)) return this.disk.save(null);
    await this.open({ g: x.g, k: x.k, t: x.t, roster, round: x.round | 0, first: x.round ? x.first : null, wins: Array.isArray(x.wins) && x.wins.length === roster.length ? x.wins.map(v => v | 0) : null, draws: x.draws | 0, secret: x.secret, sheet, last: x.last | 0 }); if (this.match) this.match.back = true;
  }

  async sheet(match, seat, raw) {
    const x = cleanSheet(raw); if (!x) return; const was = match.alive[seat], { table } = match; match.alive[seat] = this.now(); const old = table.sheets[seat]; if (was < this.now() - this.T.gone) this.tell('puls', match);
    const re = old.re; table.take(seat, x, x.s && !old.s ? await this.crypt.digest(x.s) : undefined); if (this.match !== match) return; this.forward(match);
    if (table.sheets[seat].re !== re) { this.tell('revanche', match, seat); this.again(match); }
  }
  /** Bringt die Partie auf den neuesten Stand. */
  forward(match) {
    const { table } = match, mine = table.sheets[match.seat]; if (table.sealed && !mine.s) { mine.s = match.secret; this.send(match); }
    const had = table.ready; table.run(st => this.tell('zug', match, st.ev, JSON.parse(JSON.stringify({ ...st, ev: [] })))); if (table.ready && !had) this.tell('los', match);
    if (table.over && !match.done) { match.done = true; const r = table.result(match.seat); if (r) { if (r.draw) match.draws++; else match.wins[r.order[0]]++; } this.beat(); this.tell('ende', match, r); }
  }
  play(move) { const { match } = this; if (!match || !match.table.play(match.seat, move)) return false; this.send(match); this.forward(match); return true; }
  giveUp() { const { match } = this; if (!match || match.table.over) return; match.table.quit(match.seat); this.send(match); this.forward(match); }
  /** Ist ein Mitspieler gerade nicht verbunden? */
  away(match, seat) { return seat !== match.seat && !match.table.st?.out.includes(seat) && this.now() - match.alive[seat] > this.T.gone; }
  /** Nicht länger warten: geht erst, wenn der andere wirklich weg ist. */
  skip() { const { match } = this, turn = match?.table.st?.turn; if (turn === undefined || !this.away(match, turn)) return false; match.table.skip(match.seat); this.send(match); this.forward(match); return true; }

  rematch() { const { match } = this; if (!match?.table.over) return; match.table.sheets[match.seat].re = 1; this.send(match); this.again(match); }
  /** Wollen alle eine Revanche, geht es sofort weiter. */
  async again(match) {
    if (this.match !== match || match.next || !match.table.over || !match.table.sheets.every(x => x.re === 1)) return; match.next = true;
    const { g, k, t, roster, wins, draws, table } = match; await this.open({ g, k, t, roster, round: match.round + 1, first: table.nextFirst, wins, draws }); 
  }
  /** Verlässt den Tisch. Eine laufende Partie gilt als aufgegeben. */
  async leave() {
    const { match } = this; if (!match) return; if (!match.table.over) this.giveUp(); match.table.sheets[match.seat].re = -1; const sent = this.send(match); match.left = true; this.disk.save(null); this.match = null; this.net.unfollow('partie'); this.beat(); await sent; this.disk.save(null);
  }
}

/** Prüft die Mitspieler, die der Gastgeber nennt. Fremde Aussehen gehen durch dieselbe Kontrolle wie bei Besuchen. */
function cleanRoster(list, now) {
  if (!Array.isArray(list) || list.length < 2 || list.length > 4) return null; const out = [], seen = new Set();
  for (const p of list) { const n = tidy(p?.n); if (!isHex(p?.pk, 64) || seen.has(p.pk) || wrong(n)) return null; seen.add(p.pk); const s = p.c && guestState({ c: [p.c], p: 'wiese', l: 1 }, now); out.push({ pk: p.pk, n, c: p.c || null, capy: s?.capys[0] || { fur: 'klassisch', name: 'Capy', outfit: {} } }); }
  return out;
}
