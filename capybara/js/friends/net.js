// Leitungen zu freien Servern im offenen Netz „Nostr“. Alle bekommen dasselbe, und es genügt, wenn einige antworten.

import { OWN_SERVER } from '../config.js';

export const SERVERS = [...(OWN_SERVER ? [OWN_SERVER] : []), 'relay.primal.net', 'relay.ditto.pub', 'nostr.data.haus', 'nos.lol', 'nostr.bitcoiner.social', 'offchain.pub', 'nostr.mom'];
const SLOW = 9000, LONGEST = 5 * 60e3, HUGE = 200e3;

/** Eine Leitung. Reißt sie ab, wird sie in wachsenden Abständen neu aufgebaut. */
class Line {
  /** Der Wecker `timer` begrenzt den Verbindungsaufbau und danach die Pause bis zum nächsten Versuch. */
  constructor(net, host) { this.net = net; this.host = host; this.ws = null; this.ready = false; this.tries = 0; this.timer = 0; }
  open() {
    if (this.ws || !this.net.on) return; clearTimeout(this.timer);
    let ws; try { ws = new this.net.Socket(`wss://${this.host}`); } catch { return this.later(); }
    this.ws = ws; this.timer = setTimeout(() => this.lost(ws), SLOW);
    ws.onopen = () => { if (this.ws !== ws) return; clearTimeout(this.timer); this.ready = true; this.net.joined(this); };
    ws.onmessage = e => { if (this.ws === ws) this.net.heard(this, e.data); };
    ws.onclose = ws.onerror = () => this.lost(ws);
  }
  lost(ws) { if (this.ws !== ws) return; this.cut(); this.net.left(this); if (this.net.on) this.later(); }
  later() { const wait = Math.min(LONGEST, this.net.first * 2 ** this.tries++) * (0.75 + Math.random() / 2); clearTimeout(this.timer); this.timer = setTimeout(() => this.open(), wait); }
  cut() { clearTimeout(this.timer); const ws = this.ws; this.ws = null; this.ready = false; if (!ws) return; ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null; try { ws.close(); } catch { /* schon zu */ } }
  close() { this.tries = 0; this.cut(); }
  say(...message) { if (!this.ready) return false; try { this.ws.send(JSON.stringify(message)); return true; } catch { return false; } }
}

export class Net {
  /** `Socket` und die beiden Wartezeiten in Millisekunden lassen sich für Tests austauschen. */
  constructor({ servers = SERVERS, Socket = globalThis.WebSocket, first = 1500, settle = 350 } = {}) {
    this.Socket = Socket; this.first = first; this.settle = settle; this.on = false; this.lines = servers.map(host => new Line(this, host)); this.asks = new Map(); this.count = 0; this.filters = null; this.subs = new Map(); this.guests = new Set();
    /** Diese vier setzt das Freundebuch ein: Leitung steht, Zettel kommt an, Dauerauftrag ist auf dem Laufenden, Server hat geantwortet. */
    this.up = this.event = this.synced = this.answer = () => {};
  }
  get live() { return this.lines.filter(l => l.ready).length; }

  open() { this.on = true; for (const l of this.lines) l.open(); }
  close() { this.on = false; for (const l of this.lines) l.close(); for (const q of [...this.asks.values()]) q.stop(); }
  /** Nach einer Pause sind Leitungen oft tot, ohne dass es jemand merkt. Deshalb alle neu. */
  refresh() { for (const l of this.lines) l.close(); this.open(); }

  /** Dauerauftrag: Alles, was auf diese Filter passt, kommt sofort bei `event` an. */
  watch(filters) { this.filters = filters; for (const l of this.lines) l.say('REQ', 'post', ...filters); }

  /** Weitere Daueraufträge neben dem Freundebuch, zum Beispiel für Partien. Dieselbe Nummer ersetzt den alten Auftrag. */
  follow(id, filters, event) { this.subs.set(id, { filters, event }); for (const l of this.lines) l.say('REQ', id, ...filters); }
  unfollow(id) { if (this.subs.delete(id)) for (const l of this.lines) l.say('CLOSE', id); }

  /**
   * Fragt einmal nach, auf Wunsch nur bei bestimmten Servern. Fertig, sobald `enough` geantwortet haben und kurz
   * nichts mehr dazukommt, oder nach `ms`. Liefert die gefundenen Zettel und wie viele Server geantwortet haben.
   */
  ask(filters, { lines = this.lines, enough = 4, ms = 6500, settle = this.settle, most = 80 } = {}) {
    const id = `frage${++this.count}`, found = new Map(), done = new Map();
    return new Promise(resolve => {
      let calm = 0; const answers = () => [...done.values()].filter(Boolean).length;
      const stop = () => { if (!this.asks.delete(id)) return; clearTimeout(late); clearTimeout(calm); for (const l of lines) l.say('CLOSE', id); resolve({ events: [...found.values()], answers: answers() }); };
      const late = setTimeout(stop, ms);
      this.asks.set(id, { lines, filters, stop, got: e => { if (found.size < most) found.set(e.id, e); },
        end: (line, ok) => { done.set(line.host, ok); if (done.size >= lines.length) stop(); else if (answers() >= enough && !calm) calm = setTimeout(stop, settle); } });
      this.open(); for (const l of lines) l.say('REQ', id, ...filters);
    });
  }

  /* ---------- Rückmeldungen der Leitungen ---------- */

  joined(line) { if (this.filters) line.say('REQ', 'post', ...this.filters); for (const [id, q] of this.subs) line.say('REQ', id, ...q.filters); for (const [id, q] of this.asks) if (q.lines.includes(line)) line.say('REQ', id, ...q.filters); this.up(line); for (const g of this.guests) g.up(line); }
  left(line) { for (const q of [...this.asks.values()]) if (q.lines.includes(line)) q.end(line, false); }
  heard(line, data) {
    if (typeof data !== 'string' || data.length > HUGE) return; let m; try { m = JSON.parse(data); } catch { return; } if (!Array.isArray(m)) return;
    const [type, id, x, why] = m, q = this.asks.get(id);
    if (type === 'EVENT') { if (!x || typeof x !== 'object') return; if (q) q.got(x); else if (id === 'post') this.event(x, line); else this.subs.get(id)?.event(x, line); return; }
    line.tries = 0;
    if (type === 'EOSE' || type === 'CLOSED') { if (q) q.end(line, type === 'EOSE'); else if (id === 'post' && type === 'EOSE') this.synced(line); }
    // „duplicate“ und „replaced“ heißen: Der Server hat schon diesen oder einen neueren Stand.
    if (type === 'OK') { const yes = x === true || /^(duplicate|replaced)/.test(why); this.answer(line, id, yes, String(why || '')); for (const g of this.guests) g.answer(line, id, yes); }
  }
}
