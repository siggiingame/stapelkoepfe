// Nachgebaute Cloudflare-Teile für die Tests, ohne Internet und ohne Pakete.

import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import worker, { Geraet, Relay, Schiedsrichter, Tresor } from '../src/index.js';
import { b64, unb64 } from '../src/push.js';

export const T0 = Date.UTC(2026, 11, 30, 12, 0), MIN = 60e3, HOUR = 60 * MIN, DAY = 24 * HOUR, APP = 'https://siggiingame.github.io';

/** Speicher eines Fachs. Alles wird kopiert, wie beim echten. */
export class Storage {
  constructor() {
    this.map = new Map(); this.at = null; const db = new DatabaseSync(':memory:');
    this.sql = { databaseSize: 0, exec: (sql, ...v) => { const q = db.prepare(sql), rows = /^SELECT/.test(sql) ? q.all(...v) : (q.run(...v), []); return { toArray: () => rows, [Symbol.iterator]: () => rows[Symbol.iterator]() }; } };
  }
  async get(k) { return structuredClone(this.map.get(k)); }
  async put(k, v) { this.map.set(k, structuredClone(v)); }
  async deleteAll() { this.map.clear(); for (const { name } of this.sql.exec('SELECT name FROM sqlite_master WHERE type = \'table\'').toArray()) this.sql.exec(`DROP TABLE ${name}`); }
  async setAlarm(t) { this.at = t; } async getAlarm() { return this.at; } async deleteAlarm() { this.at = null; }
}
export function context(id = 'a'.repeat(64)) { const socks = new Map(); return { id: { toString: () => id }, storage: new Storage(), blockConcurrencyWhile: f => f(), socks, getWebSockets: t => [...socks.keys()].filter(w => !t || socks.get(w) === t), getTags: w => [socks.get(w)] }; }

/** Jede Anfrage kommt von einem anderen Anschluss, wenn nichts dabeisteht. Sonst bremst der Server die Tests aus. */
let ip = 0;
/** Ein ganzer Server mit eigener Uhr. `mail` sammelt alles, was an Mitteilungsdienste geht. */
export function server() {
  const w = { t: T0, mail: [], status: 201, boxes: new Map() };
  const space = Class => ({
    idFromName: n => createHash('sha256').update(Class.name + n).digest('hex'), idFromString: s => { if (!/^[0-9a-f]{64}$/.test(s)) throw new TypeError('id'); return s; },
    get: id => { if (!w.boxes.has(id)) { const o = new Class(context(id), w.env); o.now = () => w.t; o.post = async (url, init) => { w.mail.push({ url, ...init }); await w.during?.(); return new Response(null, { status: w.status }); }; w.boxes.set(id, o); } return { fetch: (url, init) => w.boxes.get(id).fetch(new Request(url, init)) }; },
  });
  w.env = { ALLOWED_ORIGINS: `${APP}, http://localhost:*`, APP_URL: `${APP}/stapelkoepfe/capybara/`, GERAET: space(Geraet), TRESOR: space(Tresor), RELAY: space(Relay), SCHIEDSRICHTER: space(Schiedsrichter) };
  w.call = async (path, data, { origin = APP, method = data === undefined ? 'GET' : 'POST', body = data === undefined ? undefined : JSON.stringify(data), from = `10.0.${++ip >> 8}.${ip & 255}` } = {}) => {
    const r = await worker.fetch(new Request(`https://server.test${path}`, { method, body, headers: { 'cf-connecting-ip': from, ...(origin ? { origin } : {}) } }), w.env); return { status: r.status, headers: r.headers, ...(r.headers.get('content-type')?.includes('json') ? await r.json() : { text: await r.text() }) };
  };
  w.box = token => w.boxes.get(token.slice(0, 64));
  /** Das Fach eines Spielers beim Schiedsrichter und der Zettel-Speicher. */
  w.judge = pk => w.boxes.get(w.env.SCHIEDSRICHTER.idFromName(pk)); w.relay = () => { const id = w.env.RELAY.idFromName('alle'); w.env.RELAY.get(id); return w.boxes.get(id); };
  /** Stellt die Uhr vor und lässt unterwegs jeden Wecker klingeln. */
  w.until = async (token, t) => { const o = w.box(token), s = o.ctx.storage; for (let i = 0; i < 100 && s.at !== null && s.at <= t; i++) { w.t = Math.max(w.t, s.at); s.at = null; await o.alarm(); } w.t = t; };
  return w;
}

/** Ein Handy, das Mitteilungen wirklich öffnen kann. */
export async function phone(n = 1) {
  const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), pub = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)), auth = crypto.getRandomValues(new Uint8Array(16));
  return { id: String(n).repeat(32).slice(0, 32), secret: String(n).repeat(64).slice(0, 64), sub: { endpoint: `https://web.push.apple.com/Q${n}`, keys: { p256dh: b64(pub), auth: b64(auth) } }, open: body => decrypt({ pair, pub, auth }, body) };
}
/** Der Gegenweg zu encrypt(), eigens geschrieben mit node:crypto statt mit dem Code des Servers. */
export async function decrypt({ pair, pub, auth }, body) {
  const { hkdfSync, createDecipheriv } = await import('node:crypto'), all = Buffer.from(body), salt = all.subarray(0, 16), n = all[20], theirs = all.subarray(21, 21 + n), box = all.subarray(21 + n);
  const shared = Buffer.from(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', theirs, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, pair.privateKey, 256));
  const ikm = Buffer.from(hkdfSync('sha256', shared, auth, Buffer.concat([Buffer.from('WebPush: info\0'), pub, theirs]), 32)), key = Buffer.from(hkdfSync('sha256', ikm, salt, 'Content-Encoding: aes128gcm\0', 16)), iv = Buffer.from(hkdfSync('sha256', ikm, salt, 'Content-Encoding: nonce\0', 12));
  const open = createDecipheriv('aes-128-gcm', key, iv); open.setAuthTag(box.subarray(-16)); const text = Buffer.concat([open.update(box.subarray(0, -16)), open.final()]); if (text.at(-1) !== 2) throw new Error('Ende fehlt'); return text.subarray(0, -1).toString();
}
export { b64, unb64 };
