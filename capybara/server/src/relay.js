// Der eigene Nostr-Server: bewahrt die verschlüsselten Zettel der Freunde auf und reicht sie sofort weiter.
// Er kann nur, was die App braucht. Je Absender und Adresse bleibt nur der neueste Zettel liegen.
//
// Die Leitungen dürfen schlafen (Hibernation): Solange niemand etwas schickt, kostet eine offene Leitung nichts.
// Was eine Leitung hören will, steht deshalb an der Leitung selbst.

import { schnorr } from './lib/secp256k1.js';
import { isHex } from './check.js';
import { Buckets, guard, json, readJson } from './web.js';

export const KIND = 34785; const DAY = 86400, te = new TextEncoder();
export const MAX = { message: 131072, content: 64000, tags: 40, tag: 1024, subs: 20, filters: 10, list: 200, limit: 500, answer: 4e6, perIp: 40, all: 3000, perAuthor: 300, disk: 800e6, attach: 15000, future: 600, keep: 200 * DAY };
export const bytes = hex => Uint8Array.from(hex.match(/../g), x => parseInt(x, 16));
export const tag = (e, name) => e.tags.find(t => t[0] === name)?.[1];

/** Ist das überhaupt ein Zettel? Liefert ihn ohne fremdes Beiwerk oder null. */
export function shape(e) {
  if (!e || typeof e !== 'object' || !isHex(e.id, 64) || !isHex(e.pubkey, 64) || !isHex(e.sig, 128) || !Number.isSafeInteger(e.created_at) || e.created_at < 0 || !Number.isInteger(e.kind) || typeof e.content !== 'string') return null;
  if (!Array.isArray(e.tags) || e.tags.length > MAX.tags || !e.tags.every(t => Array.isArray(t) && t.length > 0 && t.length <= 10 && t.every(x => typeof x === 'string' && x.length <= MAX.tag))) return null;
  return { id: e.id, pubkey: e.pubkey, created_at: e.created_at, kind: e.kind, tags: e.tags, content: e.content, sig: e.sig };
}
/** Stimmt die Unterschrift, und wurde nichts verändert? */
export async function genuine(e) {
  try { const id = new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content])))); return id.every((b, i) => b === parseInt(e.id.slice(i * 2, i * 2 + 2), 16)) && await schnorr.verifyAsync(bytes(e.sig), id, bytes(e.pubkey)); } catch { return false; }
}

/** Prüft einen Filter. Liefert einen Grund als Text, wenn er nicht geht. */
export function filter(f) {
  if (!f || typeof f !== 'object' || Array.isArray(f)) return 'invalid: filter'; const out = {}, num = v => Number.isSafeInteger(v) && v >= 0;
  for (const [k, v] of Object.entries(f)) {
    if (k === 'kinds') { if (!Array.isArray(v) || v.length > 20 || !v.every(Number.isInteger)) return 'invalid: kinds'; out.kinds = v; }
    else if (k === 'ids' || k === 'authors') { if (!Array.isArray(v) || v.length > MAX.list || !v.every(x => isHex(x, 64))) return `invalid: ${k}`; out[k] = v; }
    else if (k === '#d') { if (!Array.isArray(v) || v.length > MAX.list || !v.every(x => typeof x === 'string' && x.length <= 100)) return 'invalid: #d'; out[k] = v; }
    else if (k === 'since' || k === 'until' || k === 'limit') { if (!num(v)) return `invalid: ${k}`; out[k] = v; }
    else return `unsupported: ${k}`;
  }
  // Niemand soll einfach alles absaugen können.
  return out.ids || out.authors || out['#d'] ? out : 'blocked: filter needs ids, authors or #d';
}
export const match = (e, f) => (!f.kinds || f.kinds.includes(e.kind)) && (!f.ids || f.ids.includes(e.id)) && (!f.authors || f.authors.includes(e.pubkey)) && (!f['#d'] || f['#d'].includes(tag(e, 'd') ?? '')) && !(e.created_at < f.since) && !(e.created_at > f.until);

/** Ein Weg nur für den Schiedsrichter. Von außen kommt niemand dorthin, denn der Eingang lässt hier nur Leitungen auf „/“ durch. */
const SHEETS = '/blaetter';
/** Die neuesten Zettel dieser Absender unter einer Adresse, null wo keiner liegt. Unterschriften sind schon beim Annehmen geprüft worden. */
export async function sheetsOf(env, authors, d) {
  const r = await env.RELAY.get(env.RELAY.idFromName('alle')).fetch(`https://relay${SHEETS}`, { method: 'POST', body: JSON.stringify({ authors, d }) }); if (!r.ok) throw new Error(`Zettel-Speicher: ${r.status}`);
  const list = await r.json(); return authors.map(pk => list.find(e => e.pubkey === pk) || null);
}

export class Relay {
  constructor(ctx, env) {
    this.ctx = ctx; this.env = env; this.now = () => Date.now(); this.subs = new Map(); this.writes = new Buckets(200, 1, () => this.now()); this.reads = new Buckets(200, 4, () => this.now()); this.sql = ctx.storage.sql;
    // raw ist der Zettel. Ist raw leer, hat der Absender ihn gelöscht, und ältere Fassungen dürfen nicht zurückkommen.
    this.sql.exec('CREATE TABLE IF NOT EXISTS zettel (pubkey TEXT NOT NULL, d TEXT NOT NULL, at INTEGER NOT NULL, id TEXT NOT NULL, ex INTEGER NOT NULL, raw TEXT NOT NULL, PRIMARY KEY (pubkey, d)) WITHOUT ROWID');
    this.sql.exec('CREATE INDEX IF NOT EXISTS nach_d ON zettel (d)'); this.sql.exec('CREATE INDEX IF NOT EXISTS nach_id ON zettel (id)');
  }
  get secs() { return Math.floor(this.now() / 1000); }
  rows(sql, ...values) { return this.sql.exec(sql, ...values).toArray(); }

  /* ---------- Zettel ---------- */

  /** Nimmt einen Zettel an. Liefert [ja oder nein, Grund] wie im Nostr-Netz üblich. */
  async put(raw) {
    const e = shape(raw), now = this.secs; if (!e) return [false, 'invalid: event']; if (e.kind !== KIND && e.kind !== 5) return [false, 'blocked: kind not accepted here'];
    if (e.content.length > MAX.content) return [false, 'invalid: content too long']; if (e.created_at > now + MAX.future) return [false, 'invalid: created_at too far in the future'];
    const end = tag(e, 'expiration'), ex = end === undefined ? Infinity : Number(end); if (end !== undefined && !(Number.isSafeInteger(ex) && ex > now)) return [false, 'invalid: event expired'];
    const d = tag(e, 'd') ?? ''; if (d.length > 100) return [false, 'invalid: d too long'];
    if (e.kind === KIND) { const no = this.older(e, d); if (no) return no; }
    if (!await genuine(e)) return [false, 'invalid: bad signature'];
    if (e.kind === 5) return this.erase(e);
    // Während der Prüfung kann etwas Neueres gekommen sein.
    const no = this.older(e, d); if (no) return no; if (this.sql.databaseSize > MAX.disk) return [false, 'error: relay is full'];
    if (!this.rows('SELECT 1 FROM zettel WHERE pubkey = ? AND d = ?', e.pubkey, d).length && this.rows('SELECT COUNT(*) AS n FROM zettel WHERE pubkey = ? AND ex > ?', e.pubkey, now)[0].n >= MAX.perAuthor) return [false, 'blocked: too many events'];
    this.write(e.pubkey, d, e.created_at, e.id, Math.min(ex, now + MAX.keep), JSON.stringify(e)); this.spread(e); await this.wake(); return [true, ''];
  }
  older(e, d) {
    const [old] = this.rows('SELECT at, id, raw <> \'\' AS da FROM zettel WHERE pubkey = ? AND d = ?', e.pubkey, d); if (!old) return null;
    if (!old.da) return e.created_at < old.at ? [false, 'replaced: deleted by author'] : null; if (old.id === e.id) return [true, 'duplicate: already have this event'];
    return old.at > e.created_at || old.at === e.created_at && old.id < e.id ? [false, 'replaced: have newer event'] : null;
  }
  /** Beim Ersetzen bleibt die Zeile stehen. Das spart Schreibvorgänge, denn davon gibt es pro Tag nur eine bestimmte Menge umsonst. */
  write(...row) { this.sql.exec('INSERT INTO zettel (pubkey, d, at, id, ex, raw) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET at = excluded.at, id = excluded.id, ex = excluded.ex, raw = excluded.raw', ...row); }
  /** Löschen darf nur, wer den Zettel geschrieben hat. */
  async erase(e) {
    const ds = new Set(); for (const [k, v] of e.tags) {
      if (k === 'a') { const [kind, pk, ...rest] = String(v).split(':'), d = rest.join(':'); if (kind === String(KIND) && pk === e.pubkey && d.length <= 100) ds.add(d); }
      if (k === 'e' && isHex(v, 64)) for (const r of this.rows('SELECT d FROM zettel WHERE id = ? AND pubkey = ? AND raw <> \'\'', v, e.pubkey)) ds.add(r.d);
    }
    for (const d of ds) { const [old] = this.rows('SELECT at, raw <> \'\' AS da FROM zettel WHERE pubkey = ? AND d = ?', e.pubkey, d); if (old && (old.da ? old.at <= e.created_at : old.at < e.created_at)) this.write(e.pubkey, d, e.created_at, e.id, this.secs + MAX.keep, ''); }
    return [true, ''];
  }
  find(filters) {
    const out = new Map(); let size = 0;
    for (const f of filters) {
      if (f.kinds && !f.kinds.includes(KIND)) continue; const where = ['raw <> \'\'', 'ex > ?'], values = [this.secs];
      for (const [k, col] of [['ids', 'id'], ['authors', 'pubkey'], ['#d', 'd']]) if (f[k]) { where.push(`${col} IN (SELECT value FROM json_each(?))`); values.push(JSON.stringify(f[k])); }
      if (f.since !== undefined) { where.push('at >= ?'); values.push(f.since); } if (f.until !== undefined) { where.push('at <= ?'); values.push(f.until); }
      for (const r of this.sql.exec(`SELECT id, raw FROM zettel WHERE ${where.join(' AND ')} ORDER BY at DESC, id LIMIT ?`, ...values, Math.min(MAX.limit, f.limit ?? MAX.limit))) { if (out.has(r.id)) continue; size += r.raw.length; if (size > MAX.answer) return out.values(); out.set(r.id, r.raw); }
    }
    return out.values();
  }
  /** Einmal am Tag wird Abgelaufenes weggeräumt. */
  async wake() { if (this.waking ||= await this.ctx.storage.getAlarm() !== null) return; this.waking = true; await this.ctx.storage.setAlarm(this.now() + DAY * 1000); }
  async alarm() { this.waking = false; this.sql.exec('DELETE FROM zettel WHERE ex <= ?', this.secs); if (this.rows('SELECT 1 FROM zettel LIMIT 1').length) await this.wake(); }

  /* ---------- Leitungen ---------- */

  /** `ip` kommt vom Eingang. Sie hängt nur an der offenen Leitung und wird nirgends aufgeschrieben. */
  async fetch(request) {
    if (new URL(request.url).pathname === SHEETS) return guard(async () => { const { authors, d } = await readJson(request); return new Response(`[${[...this.find([{ kinds: [KIND], authors, '#d': [d] }])].join(',')}]`, { headers: { 'content-type': 'application/json' } }); });
    const ip = request.headers.get('x-woher') || 'hier'; if (this.ctx.getWebSockets(ip).length >= MAX.perIp || this.ctx.getWebSockets().length >= MAX.all) return json({ ok: false, error: 'Zu viele Leitungen.' }, 429);
    const { 0: theirs, 1: ours } = new WebSocketPair(); this.ctx.acceptWebSocket(ours, [ip]); return new Response(null, { status: 101, webSocket: theirs });
  }
  /** Was diese Leitung hören will: Name des Auftrags → Filter. */
  wishes(ws) { let s = this.subs.get(ws); if (!s) this.subs.set(ws, s = new Map(ws.deserializeAttachment() || [])); return s; }
  say(ws, ...m) { try { ws.send(JSON.stringify(m)); } catch { /* schon zu */ } }
  /** Reicht einen neuen Zettel an alle weiter, die darauf warten. */
  spread(e) { for (const ws of this.ctx.getWebSockets()) for (const [name, filters] of this.wishes(ws)) if (filters.some(f => match(e, f))) this.say(ws, 'EVENT', name, e); }

  async webSocketMessage(ws, data) {
    if (typeof data !== 'string' || data.length > MAX.message) return this.say(ws, 'NOTICE', 'invalid: message too long'); let m; try { m = JSON.parse(data); } catch { m = null; } if (!Array.isArray(m)) return this.say(ws, 'NOTICE', 'invalid: not a message');
    const [type, x, ...rest] = m, ip = this.ctx.getTags(ws)[0];
    if (type === 'EVENT') {
      const id = isHex(x?.id, 64) ? x.id : ''; if (!this.writes.take(ip)) return this.say(ws, 'OK', id, false, 'rate-limited: slow down');
      let r; try { r = await this.put(x); } catch (e) { console.error(e?.stack || e); r = [false, 'error: could not save']; } return this.say(ws, 'OK', id, ...r);
    }
    if (type !== 'REQ' && type !== 'CLOSE') return this.say(ws, 'NOTICE', 'unsupported: message'); if (typeof x !== 'string' || !x || x.length > 64) return this.say(ws, 'NOTICE', 'invalid: subscription id');
    const s = this.wishes(ws); if (type === 'CLOSE') { if (s.delete(x)) ws.serializeAttachment([...s]); return; }
    // Ein neuer Auftrag mit demselben Namen ersetzt den alten, auch wenn er abgelehnt wird.
    const no = why => { if (s.delete(x)) ws.serializeAttachment([...s]); this.say(ws, 'CLOSED', x, why); };
    if (!this.reads.take(ip)) return no('rate-limited: slow down'); if (!rest.length || rest.length > MAX.filters) return no('invalid: number of filters'); if (!s.has(x) && s.size >= MAX.subs) return no('blocked: too many subscriptions');
    const filters = rest.map(filter), bad = filters.find(f => typeof f === 'string'); if (bad) return no(bad); const list = [...new Map(s).set(x, filters)]; if (JSON.stringify(list).length > MAX.attach) return no('blocked: filters too long');
    s.set(x, filters); ws.serializeAttachment(list); try { for (const raw of this.find(filters)) ws.send(`["EVENT",${JSON.stringify(x)},${raw}]`); } catch (e) { console.error(e?.stack || e); return no('error: could not read'); } this.say(ws, 'EOSE', x);
  }
  webSocketClose(ws) { this.subs.delete(ws); try { ws.close(); } catch { /* schon zu */ } }
  webSocketError(ws) { this.subs.delete(ws); }
}
