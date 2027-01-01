// Ein Gerät: seine Anmeldung für Mitteilungen, der Plan der nächsten Meldungen und ein Wecker dafür.
// Jedes Gerät hat ein eigenes Fach (Durable Object). Alles steht in einem einzigen Eintrag, das spart Schreibvorgänge.
//
// Wichtig: Zwischen Laden und Speichern wird nie auf etwas anderes gewartet. So kommt nichts durcheinander,
// wenn zwei Anfragen gleichzeitig eintreffen oder der Wecker klingelt, während ein neuer Plan ankommt.

import { DAY, OLD, isHex, same, cleanPlan, cleanQuiet, cleanOff, pokeNote, quietAt } from './check.js';
import { RULES } from './mp/rules.js';
import { cleanSub, push } from './push.js';
import { askTresor } from './tresor.js';
import { Nope, guard, json, readJson } from './web.js';

const IDLE = 60 * DAY, MIN = 60e3;
/** Wie oft ein Gerät angestupst werden darf: [so oft, in dieser Zeit]. */
const LIMITS = { poke: [[6, MIN], [40, 60 * MIN], [150, DAY]], knock: [[1, 10 * MIN], [10, DAY]] };
/** Wie lange der Mitteilungsdienst es versuchen darf, in Sekunden. Eine Einladung gilt nur eine Minute, außer bei Spielen, die warten können. */
const TTL = { einladung: 60, zusage: 60, zug: 86400, post: 86400, freund: 86400 }, PARKED = 6 * 3600, NEED = 3600;
const ttlOf = ({ kind, game }) => (kind === 'einladung' || kind === 'zusage') && game && RULES[game]?.parked ? PARKED : TTL[kind];
/** Diese kommen sofort an, auch wenn das Gerät gerade Strom spart. */
const URGENT = ['einladung', 'zusage', 'zug'];
const hash = async text => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))), b => b.toString(16).padStart(2, '0')).join('');
const token = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');

export class Geraet {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; this.now = () => Date.now(); this.post = (...a) => fetch(...a); }
  load() { return this.ctx.storage.get('d'); }
  /** Speichert und stellt den Wecker auf die nächste Meldung, spätestens auf das Aufräumen nach 60 Tagen. */
  async save(d) { const at = Math.min(d.used + IDLE, d.sub && d.plan.length ? d.plan[0].at : Infinity); await Promise.all([this.ctx.storage.put('d', d), this.ctx.storage.setAlarm(at)]); }
  async forget() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }

  fetch(request) { return guard(async () => { const m = await readJson(request), run = { '/device': 'enter', '/device/delete': 'leave', '/poke': 'poke', '/knock': 'poke' }[new URL(request.url).pathname]; return json(await this[run](m, new URL(request.url).pathname.slice(1))); }); }

  async enter(m) {
    const now = this.now(), mine = await hash(m.secret), sub = m.sub == null ? null : await cleanSub(m.sub); if (m.sub != null && !sub) throw new Nope(400, 'Diese Anmeldung für Mitteilungen geht nicht.');
    const plan = m.plan == null ? null : cleanPlan(m.plan, now), quiet = m.quiet == null ? null : cleanQuiet(m.quiet), off = m.off == null ? null : cleanOff(m.off);
    let d = await this.load(); if (d && !same(d.hash, mine)) throw new Nope(403, 'Das Geheimnis stimmt nicht.');
    if (!d) { if (!sub) throw new Nope(400, 'Beim ersten Mal muss die Anmeldung dabei sein.'); d = { hash: mine, sub: null, plan: [], quiet: null, off: {}, poke: token(), knock: token(), times: { poke: [], knock: [] } }; }
    if (sub) d.sub = sub; if (plan) d.plan = plan; if (quiet) d.quiet = quiet; if (off) d.off = off; d.used = now; await this.save(d);
    const id = this.ctx.id.toString(); return { ok: true, poke: id + d.poke, knock: id + d.knock, sub: !!d.sub };
  }
  async leave(m) { const mine = await hash(m.secret), d = await this.load(); if (d && !same(d.hash, mine)) throw new Nope(403, 'Das Geheimnis stimmt nicht.'); if (d) await this.forget(); return { ok: true }; }

  /** Ein Stups von einem Freund (poke) oder eine Freundschaftsanfrage (knock). */
  async poke(m, way) {
    const note = pokeNote(way === 'knock' ? { kind: 'freund', name: m.name } : { kind: m.kind === 'freund' ? '' : m.kind, name: m.name, game: m.game }), now = this.now(), d = await this.load();
    if (!d || !same(d[way], m.to.slice(64))) throw new Nope(404, 'Dieses Gerät gibt es nicht.');
    if (!d.sub || d.off[note.kind] || quietAt(d.quiet, now)) return { ok: true, sent: false };
    const times = d.times[way].filter(t => t > now - DAY); if (LIMITS[way].some(([n, span]) => times.filter(t => t > now - span).length >= n)) throw new Nope(429, 'Das war zu oft. Bitte später noch einmal.');
    d.times[way] = [...times, now]; await this.ctx.storage.put('d', d); return { ok: true, sent: await this.tell(d.sub, note, ttlOf(note), URGENT.includes(note.kind)) };
  }

  /** Schickt eine Mitteilung. Kennt der Dienst das Gerät nicht mehr, wird die Anmeldung vergessen. */
  async tell(sub, note, ttl, urgent) {
    const status = await push({ sub, vapid: this.vapid ||= await askTresor(this.env), from: this.env.APP_URL, note, ttl, urgent, now: this.now(), post: this.post });
    // Inzwischen kann sich das Gerät neu angemeldet haben. Dann bleibt die neue Anmeldung.
    if (status === 404 || status === 410) { const d = await this.load(); if (d?.sub?.endpoint === sub.endpoint) { d.sub = null; d.plan = []; await this.save(d); } }
    return status >= 200 && status < 300;
  }

  /** Der Wecker. Erst wird gestrichen, dann geschickt: So kommt jede Meldung höchstens einmal, auch wenn unterwegs etwas schiefgeht. */
  async alarm() {
    const now = this.now(), d = await this.load(); if (!d) return; if (now >= d.used + IDLE) return this.forget();
    const due = d.plan.filter(p => p.at < now + MIN); d.plan = d.plan.filter(p => p.at >= now + MIN); await this.save(d); if (!d.sub) return;
    await Promise.all(due.filter(p => p.at > now - OLD && !d.off[p.kind]).map(({ at, ...note }) => this.tell(d.sub, note, NEED).catch(e => console.error(e?.stack || e))));
  }
}

/** Die Wege von außen zu einem Gerät. */
export const PUSH = {
  'GET /key': async (_, env) => json({ key: (await askTresor(env)).key }),
  'POST /device': (request, env) => toDevice(request, env, '/device'),
  'POST /device/delete': (request, env) => toDevice(request, env, '/device/delete'),
  'POST /poke': (request, env) => toToken(request, env, '/poke'),
  'POST /knock': (request, env) => toToken(request, env, '/knock'),
};
const pass = (stub, path, m) => stub.fetch(`https://geraet${path}`, { method: 'POST', body: JSON.stringify(m) });
async function toDevice(request, env, path) {
  const m = await readJson(request); if (!isHex(m.id, 32) || !isHex(m.secret, 64)) throw new Nope(400, 'Kennung oder Geheimnis fehlt.');
  return pass(env.GERAET.get(env.GERAET.idFromName(m.id)), path, m);
}
/** Das Kärtchen besteht aus der Adresse des Fachs (64 Zeichen) und einem Zufallsteil (32). Kennung und Geheimnis stecken nicht darin. */
async function toToken(request, env, path) {
  const m = await readJson(request, 2048), gone = () => new Nope(404, 'Dieses Gerät gibt es nicht.'); if (!isHex(m.to, 96)) throw gone();
  let id; try { id = env.GERAET.idFromString(m.to.slice(0, 64)); } catch { throw gone(); } return pass(env.GERAET.get(id), path, { to: m.to, kind: m.kind, name: m.name, game: m.game });
}
