// Kleine Helfer für Anfragen und Antworten.

/** Ein Fehler, den der Anfragende sehen darf. */
export class Nope extends Error { constructor(status, text) { super(text); this.status = status; } }
export const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
/** Führt etwas aus und macht aus jedem Fehler eine ordentliche Antwort. */
export async function guard(run) {
  try { return await run(); } catch (e) { if (e instanceof Nope) return json({ ok: false, error: e.message }, e.status); console.error(e?.stack || e); return json({ ok: false, error: 'Da ist etwas schiefgegangen.' }, 500); }
}

/** Darf diese Seite den Server benutzen? `list` ist die Liste aus der Einstellung ALLOWED_ORIGINS. */
export function allowed(origin, list) {
  return String(list || '').split(',').map(x => x.trim().replace(/\/$/, '')).filter(Boolean).some(x => x.endsWith(':*') ? origin.startsWith(x.slice(0, -1)) && /^\d{1,5}$/.test(origin.slice(x.length - 1)) : origin === x);
}
export const cors = origin => ({ 'access-control-allow-origin': origin, 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400', vary: 'Origin' });

const MOST = 96 * 1024;
/** Liest eine Anfrage und hört auf, sobald sie zu groß wird. */
export async function readJson(request, most = MOST) {
  const big = () => new Nope(413, 'Die Anfrage ist zu groß.'); if (Number(request.headers.get('content-length')) > most) throw big();
  const parts = []; let size = 0;
  if (request.body) for (const r = request.body.getReader(); ;) { const { done, value } = await r.read(); if (done) break; size += value.byteLength; if (size > most) { r.cancel().catch(() => {}); throw big(); } parts.push(value); }
  const all = new Uint8Array(size); let at = 0; for (const p of parts) { all.set(p, at); at += p.byteLength; }
  let data; try { data = JSON.parse(new TextDecoder().decode(all)); } catch { throw new Nope(400, 'Das ist kein gültiges JSON.'); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Nope(400, 'Erwartet wird ein Objekt.'); return data;
}

/** Ein Eimer, der sich langsam wieder füllt: erlaubt kurze Stöße, aber kein Dauerfeuer. */
export class Buckets {
  constructor(size, perSecond, now = Date.now) { this.size = size; this.rate = perSecond / 1000; this.now = now; this.all = new Map(); }
  take(who) {
    const t = this.now(), b = this.all.get(who) || { n: this.size, t }; b.n = Math.min(this.size, b.n + (t - b.t) * this.rate); b.t = t; const ok = b.n >= 1; if (ok) b.n--;
    this.all.delete(who); this.all.set(who, b); if (this.all.size > 5000) this.all.delete(this.all.keys().next().value); return ok;
  }
}
/** Woher eine Anfrage kommt. Bei IPv6 zählt der ganze Anschluss. Wird nur im Arbeitsspeicher gezählt, nie gespeichert. */
export function whence(request) {
  const ip = request.headers.get('cf-connecting-ip') || 'hier'; if (!ip.includes(':')) return ip;
  const [head, tail] = ip.split('::'), a = head.split(':'), b = tail ? tail.split(':') : [], full = tail === undefined ? a : [...a.filter(Boolean), ...Array(Math.max(0, 8 - a.filter(Boolean).length - b.length)).fill('0'), ...b];
  return full.slice(0, 4).join(':');
}
