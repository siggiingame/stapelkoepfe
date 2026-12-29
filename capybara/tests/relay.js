// Nachgebaute Server für die Tests des Freunde-Bereichs. Sie verhalten sich wie echte Nostr-Server, nur ohne Internet.

const match = (e, f) => (!f.kinds || f.kinds.includes(e.kind)) && (!f.authors || f.authors.includes(e.pubkey)) && (!f['#d'] || e.tags.some(t => t[0] === 'd' && f['#d'].includes(t[1])));
const dOf = e => e.tags.find(t => t[0] === 'd')?.[1] ?? '';

export class Relay {
  constructor() { this.events = new Map(); this.subs = new Map(); this.down = false; this.refuse = null; this.mute = false; this.seen = 0; }
  put(e) {
    if (this.refuse) { const why = this.refuse(e); if (why) return [false, why]; }
    if (e.kind === 5) { for (const [, a] of e.tags.filter(t => t[0] === 'a')) { const [k, pk, d] = a.split(':'), id = `${k}:${pk}:${d}`, old = this.events.get(id); if (pk === e.pubkey && old && old.created_at <= e.created_at) this.events.delete(id); } return [true, '']; }
    const id = `${e.kind}:${e.pubkey}:${dOf(e)}`, old = this.events.get(id); if (old && (old.created_at > e.created_at || old.created_at === e.created_at && old.id <= e.id)) return [old.id === e.id, old.id === e.id ? 'duplicate: gibt es schon' : 'replaced: have newer event'];
    this.events.set(id, e); this.seen++; for (const [sock, subs] of this.subs) for (const [s, filters] of subs) if (filters.some(f => match(e, f))) sock.tell(['EVENT', s, e]); return [true, ''];
  }
  find(filters) { const out = new Map(); for (const f of filters) for (const e of [...this.events.values()].filter(q => match(q, f)).sort((a, b) => b.created_at - a.created_at).slice(0, f.limit ?? 500)) out.set(e.id, e); return [...out.values()]; }
}

/** Baut eine Socket-Klasse, die nur die angegebenen Server kennt. `wire` schaltet das Internet eines Geräts an und aus. */
export function sockets(relays, wire = { on: true }) {
  const all = new Set();
  return Object.assign(class {
    constructor(url) {
      this.relay = relays[url.replace('wss://', '')]; this.open = false; all.add(this);
      setTimeout(() => { if (!wire.on || !this.relay || this.relay.down) return this.onerror?.(); this.open = true; this.relay.subs.set(this, new Map()); this.onopen?.(); }, 1);
    }
    tell(m) { const text = JSON.stringify(m); setTimeout(() => { if (this.open) this.onmessage?.({ data: text }); }, 1); }
    send(text) {
      if (!this.open || !wire.on) throw new Error('zu'); const [type, a, ...rest] = JSON.parse(text), r = this.relay;
      setTimeout(() => {
        if (!this.open || r.mute) return;
        if (type === 'EVENT') { const [yes, why] = r.put(a); this.tell(['OK', a.id, yes, why]); }
        if (type === 'REQ') { r.subs.get(this).set(a, rest); for (const e of r.find(rest)) this.tell(['EVENT', a, e]); this.tell(['EOSE', a]); }
        if (type === 'CLOSE') r.subs.get(this).delete(a);
      }, 1);
    }
    close() { this.open = false; this.relay?.subs.delete(this); all.delete(this); }
  }, { cut() { for (const s of [...all]) { s.open = false; s.relay?.subs.delete(s); all.delete(s); s.onclose?.(); } } });
}
