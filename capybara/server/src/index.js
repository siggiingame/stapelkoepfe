// Der Eingang des Capybande-Servers. Er prüft, wer fragt, und reicht die Anfrage an den richtigen Teil weiter:
// geraet.js (Mitteilungen), relay.js (Zettel der Freunde), richter.js (Partien nachrechnen), tresor.js (Schlüssel des Servers).
//
// Ein neuer Teil bekommt eine eigene Datei mit seiner Klasse und seinen Wegen. Hier kommen nur der Export der Klasse und
// eine Zeile in ROUTES dazu, in wrangler.jsonc das Binding und eine neue Migration.

import { GAMES } from './check.js';
import { PUSH } from './geraet.js';
import { LEVEL } from './mp/rules.js';
import { JUDGE } from './richter.js';
import { page } from './seite.js';
import { Buckets, Nope, allowed, cors, guard, json, whence } from './web.js';

export { Geraet } from './geraet.js';
export { Tresor } from './tresor.js';
export { Relay } from './relay.js';
export { Schiedsrichter } from './richter.js';

const ROUTES = {
  /** `regeln`: Die App lässt nur nachrechnen, wenn der Server dieselbe Fassung der Regeln hat wie sie. */
  'GET /health': (_, env) => json({ ok: true, v: 2, spiele: Object.keys(GAMES), richter: !!env.SCHIEDSRICHTER, regeln: LEVEL }),
  'GET /': request => page(new URL(request.url).host),
  ...PUSH,
  ...JUDGE,
};
/** Je Anschluss höchstens 120 Anfragen auf einmal, danach eine pro Sekunde. */
const calls = new Buckets(120, 1);

export default {
  async fetch(request, env) {
    const url = new URL(request.url), origin = request.headers.get('origin'), ok = !origin || allowed(origin, env.ALLOWED_ORIGINS);
    if (request.headers.get('upgrade')?.toLowerCase() === 'websocket') {
      if (url.pathname !== '/') return json({ ok: false, error: 'Das gibt es hier nicht.' }, 404); if (!ok) return json({ ok: false, error: 'Diese Seite darf den Server nicht benutzen.' }, 403); if (!calls.take(whence(request))) return json({ ok: false, error: 'Zu viele Anfragen.' }, 429);
      const headers = new Headers(request.headers); headers.set('x-woher', whence(request)); return env.RELAY.get(env.RELAY.idFromName('alle')).fetch(new Request(request, { headers }));
    }
    const r = await guard(async () => {
      if (!ok) throw new Nope(403, 'Diese Seite darf den Server nicht benutzen.'); if (request.method === 'OPTIONS') return new Response(null, { status: 204 });
      const route = `${request.method} ${url.pathname}`; if (!Object.hasOwn(ROUTES, route)) throw new Nope(404, 'Das gibt es hier nicht.');
      if (!calls.take(whence(request))) throw new Nope(429, 'Zu viele Anfragen. Bitte kurz warten.'); return ROUTES[route](request, env);
    });
    if (!origin || !ok) return r; const out = new Response(r.body, r); for (const [k, v] of Object.entries(cors(origin))) out.headers.set(k, v); return out;
  },
};
