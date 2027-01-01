// Fragt den Schiedsrichter auf dem eigenen Server, ob das Ergebnis eines Duells stimmt und wie viele Münzen es dafür gibt.
// Die App braucht ihn nicht: Ohne Antwort zählt, was beide Geräte selbst nachgerechnet haben.

import { OWN_SERVER } from '../config.js';
import { LEVEL } from './rules.js';

/** Art des Rufs, dieselbe wie in server/src/urteil.js. */
const CALL = 27235, WAIT = 5000, AGAIN = 300e3;
const base = OWN_SERVER && !globalThis.window?.claude && typeof fetch === 'function' ? `https://${OWN_SERVER}` : '';

export function makeRichter(url = base, ask = (...a) => fetch(...a)) {
  let known = null, next = 0;
  const call = async (path, body) => { const r = await ask(url + path, { signal: AbortSignal.timeout(WAIT), ...(body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}) }); if (!r.ok) throw new Error(`Server: ${r.status}`); return r.json(); };
  return {
    /** Kann der Server Partien nachrechnen, und mit denselben Regeln? Nach einer Absage wird frühestens in fünf Minuten wieder gefragt. */
    async ready(now = Date.now()) {
      if (!url || known) return !!known; if (now < next) return false; next = now + AGAIN;
      try { const h = await call('/health'); known = h?.richter === true && h.regeln === LEVEL; } catch { known = false; } return known;
    },
    /** `sign(zettel)` unterschreibt mit meinem Schlüssel. null heißt: Der Server kann nichts dazu sagen. */
    async judge(match, { sign, now = Date.now() }) {
      try {
        if (!await this.ready(now)) return null; const { g, k, t, round, opt, table, roster, notes } = match, ruf = await sign({ kind: CALL, at: Math.floor(now / 1000), tags: [['partie', `${g}.${round}`]], content: '' });
        const r = await call('/partie/ergebnis', { g, k, t, round, opt, first: table.first, pks: roster.map(p => p.pk), notes, ruf }); return r?.ok === true && Number.isFinite(r.coins) || r?.why === 'geschummelt' ? r : null;
      } catch { return null; }
    },
  };
}
export const richter = makeRichter();
