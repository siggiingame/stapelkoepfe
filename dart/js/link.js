// Verbindet zwei Geräte: Das iPhone zählt, das iPad zeigt an.
//
// Beide treffen sich auf freien Servern des offenen Netzes „Nostr“. Der Code ist das Geheimnis: Aus ihm entstehen
// Treffpunkt und Schlüssel, die Server sehen nur Verschlüsseltes und heben diese Art von Nachricht nicht auf.

import { schnorr, utils } from './lib/secp256k1.js';

export const SERVERS = ['relay.primal.net', 'nos.lol', 'nostr.data.haus', 'offchain.pub', 'nostr.mom', 'nostr.bitcoiner.social'];
const KIND = 24785, BEAT = 8000, LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const te = new TextEncoder(), td = new TextDecoder(), hex = b => Array.from(b, v => v.toString(16).padStart(2, '0')).join(''), unhex = t => Uint8Array.from(t.match(/../g), x => parseInt(x, 16));

export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), v => LETTERS[v % 32]).join('');
export const cleanCode = t => { const c = t.toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === 8 && [...c].every(x => LETTERS.includes(x)) ? c : null; };

async function meet(code) {
  const base = await crypto.subtle.importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('dartblick/anzeige/1'), iterations: 200000 }, base, 384));
  return { room: hex(bits.slice(0, 16)), key: await crypto.subtle.importKey('raw', bits.slice(16), 'AES-GCM', false, ['encrypt', 'decrypt']) };
}

export class Link {
  /** role: 'host' zählt, 'view' zeigt an. got(data) bekommt Nachrichten der Gegenseite, change() jede Statusänderung. */
  constructor(code, role, { got, change = () => {}, Socket = globalThis.WebSocket, servers = SERVERS }) {
    Object.assign(this, { code, role, got, change, Socket, me: hex(crypto.getRandomValues(new Uint8Array(6))), seq: 0, seen: new Map(), lines: [], open: 0, peer: 0, live: true, queue: Promise.resolve(), pay: null });
    this.sk = utils.randomSecretKey(); this.pk = hex(schnorr.getPublicKey(this.sk));
    this.ready = meet(code).then(m => { Object.assign(this, m); if (this.live) for (const s of servers) this.dial(s, 0); });
    this.beat = setInterval(() => { if (this.role === 'host') { if (this.pay) this.send(this.pay); } else this.send({ hello: 1 }); this.change(); }, BEAT);
  }
  get online() { return this.open > 0; }
  /** Meldet sich die Gegenseite noch? */
  get together() { return Date.now() - this.peer < BEAT * 2.8; }
  dial(host, tries) {
    if (!this.live) return; let ws, up = false, over = false; try { ws = new this.Socket(`wss://${host}`); } catch { return; }
    const line = { ws, host }; this.lines.push(line); const slow = setTimeout(() => end(), 9000);
    const end = () => { if (over) return; over = true; clearTimeout(slow); if (up) this.open--; this.lines = this.lines.filter(l => l !== line); ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null; try { ws.close(); } catch { /* schon zu */ } this.change(); if (this.live) setTimeout(() => this.dial(host, tries + 1), Math.min(60e3, 1500 * 2 ** tries)); };
    line.end = end;
    ws.onopen = () => { clearTimeout(slow); up = true; tries = 0; this.open++; line.up = true; ws.send(JSON.stringify(['REQ', 'raum', { kinds: [KIND], '#d': [this.room], since: Math.floor(Date.now() / 1000) - 5 }])); this.change(); if (this.role === 'view') this.send({ hello: 1 }); else if (this.pay) this.send(this.pay); };
    ws.onmessage = e => this.hear(e.data); ws.onclose = ws.onerror = end;
  }
  async hear(raw) {
    if (typeof raw !== 'string' || raw.length > 60000) return; let m; try { m = JSON.parse(raw); } catch { return; }
    if (!Array.isArray(m) || m[0] !== 'EVENT' || typeof m[2]?.content !== 'string') return;
    let d; try { const all = Uint8Array.from(atob(m[2].content), c => c.charCodeAt(0)); d = JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12) }, this.key, all.slice(12)))); } catch { return; }
    // Eigenes, Doppeltes und Überholtes fällt weg. Dieselbe Nachricht kommt von mehreren Servern.
    if (d.me === this.me || d.role === this.role || !(d.seq > (this.seen.get(d.me) ?? 0))) return;
    this.seen.set(d.me, d.seq); const was = this.together; this.peer = Date.now(); if (!was) this.change();
    if (d.data.hello) { if (this.role === 'host' && this.pay) this.send(this.pay); } else this.got(d.data);
  }
  /** Der Zähler schickt immer den ganzen Stand. So holt die Anzeige nach einer Lücke von selbst auf. */
  show(data) { this.pay = data; this.send(data); }
  send(data) {
    const seq = ++this.seq;
    return this.queue = this.queue.then(async () => {
      await this.ready; if (!this.open) return;
      const iv = crypto.getRandomValues(new Uint8Array(12)), box = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, te.encode(JSON.stringify({ me: this.me, role: this.role, seq, data })))), all = new Uint8Array(12 + box.length); all.set(iv); all.set(box, 12);
      let t = ''; for (const b of all) t += String.fromCharCode(b);
      const e = { pubkey: this.pk, created_at: Math.floor(Date.now() / 1000), kind: KIND, tags: [['d', this.room]], content: btoa(t) };
      e.id = hex(new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content]))))); e.sig = hex(await schnorr.signAsync(unhex(e.id), this.sk));
      const text = JSON.stringify(['EVENT', e]); for (const l of this.lines) if (l.up) try { l.ws.send(text); } catch { /* Leitung weg */ }
    }).catch(() => {});
  }
  /** Nach einer Pause sind Leitungen oft tot, ohne es zu melden. */
  wake() { for (const l of [...this.lines]) l.end(); }
  close() { this.live = false; clearInterval(this.beat); for (const l of [...this.lines]) l.end(); }
}
