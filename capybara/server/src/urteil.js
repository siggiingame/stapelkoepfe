// Das Urteil über eine Partie mit Freunden. Reine Rechnung: Hier wird nichts gespeichert und niemand gefragt.
//
// Jeder Spieler hat sein Blatt mit allen eigenen Zügen verschlossen und unterschrieben. Wer ein Urteil möchte, legt beide
// Blätter vor und den Schlüssel des Tisches dazu. Dann wird die ganze Partie nachgespielt, mit denselben Regeln wie in der
// App (mp/ ist eine Kopie davon). So zählt nur, was beide unterschrieben haben, und nicht, was jemand behauptet.

import { isHex } from './check.js';
import { mpCoins } from './mp/rewards.js';
import { RULES } from './mp/rules.js';
import { sha } from './mp/sha.js';
import { Table, cleanSheet } from './mp/table.js';
import { KIND, MAX, bytes, genuine, shape, tag } from './relay.js';
import { Nope } from './web.js';

const MIN = 60, HOUR = 60 * MIN, DAY = 24 * HOUR, td = new TextDecoder();
/** Die Art des Rufs. Sie ist eine andere als bei den Zetteln, damit nie das eine für das andere durchgeht. */
export const CALL = 27235;
/** In Sekunden: wie alt ein Ruf und das Blatt des anderen sein dürfen, wie weit eine Uhr vorgehen darf, ab wann jemand als weg gilt. */
export const TIME = { call: 10 * MIN, sheet: 45 * DAY, ahead: MAX.future, away: 24 * HOUR - 10 * MIN };

/** Prüft die Form der Anfrage und ob Ruf und Zettel zu genau dieser Partie gehören. `secs` ist die Uhr des Servers. */
export function cleanCase(m, secs) {
  const bad = what => new Nope(400, `${what} stimmt nicht.`), { g, k, t, round, pks } = m, rules = typeof t === 'string' && Object.hasOwn(RULES, t) ? RULES[t] : null; if (!rules?.parked) throw bad('Das Spiel');
  if (!isHex(g, 32) || !isHex(k, 64) || !Number.isInteger(round) || round < 0 || round > 9999) throw bad('Die Partie'); if (!Array.isArray(pks) || pks.length !== 2 || !pks.every(p => isHex(p, 64)) || pks[0] === pks[1]) throw bad('Die Reihenfolge der Spieler');
  // Wer anfängt, ergibt sich aus den Geheimnissen. Nur bei einer Revanche muss man es dazusagen.
  const opt = m.opt ?? null, first = round ? m.first : null; if (opt !== null && !rules.opts?.includes(opt)) throw bad('Die Auswahl'); if (round && first !== 0 && first !== 1) throw bad('Der Anfang');
  const name = `${g}.${round}`, d = sha(`capybande/partie/1|${name}`).slice(0, 32), ruf = shape(m.ruf); if (!ruf || ruf.kind !== CALL || tag(ruf, 'partie') !== name) throw bad('Der Ruf');
  const me = pks.indexOf(ruf.pubkey); if (me < 0) throw new Nope(403, 'Das ist nicht deine Partie.'); if (Math.abs(secs - ruf.created_at) > TIME.call) throw new Nope(403, 'Der Ruf ist zu alt.');
  if (!Array.isArray(m.notes) || m.notes.length !== 2) throw bad('Die Blätter');
  const notes = m.notes.map((raw, s) => { if (raw == null) return null; const e = shape(raw); if (!e || e.kind !== KIND || e.pubkey !== pks[s] || tag(e, 'd') !== d || e.content.length > MAX.content || e.created_at > secs + TIME.ahead) throw bad('Ein Blatt'); return e; });
  return { g, k, t, round, pks, opt, first, d, id: `${g.slice(0, 16)}.${round}`, ruf, me, notes };
}

/** Öffnet ein Blatt, so wie `unseal` in js/friends/crypt.js. Liefert null, wenn der Schlüssel nicht passt oder Unsinn darin steht. */
async function read(key, e, game) {
  try { const all = Uint8Array.from(atob(e.content), x => x.charCodeAt(0)); return cleanSheet(JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12) }, key, all.slice(12)))), game); } catch { return null; }
}
const core = x => JSON.stringify([x.c, x.s, x.m, x.q, x.k, x.h]);

/**
 * Spielt die Partie nach. `c` kommt aus cleanCase, der Ruf darin muss schon geprüft sein. `known` sind die Fassungen beider
 * Blätter aus dem eigenen Zettel-Speicher, oder null.
 *
 * Liefert { ok: true, place, draw, coins, why } für den Rufenden oder { ok: false, why }:
 *   geschummelt   dazu in `bad` der Platz, dessen Blatt nicht stimmt
 *   laeuft        die Partie ist noch nicht zu Ende
 *   zufrueh       der andere ist noch keinen Tag lang weg
 *   offen         der Gewinner hat seine Aufstellung noch nicht aufgedeckt
 *   fehlt, alt, unklar   ein Blatt fehlt oder lässt sich nicht öffnen, ist zu lange her, passt nicht zum anderen
 */
export async function verdict(c, known, secs) {
  const { me } = c, key = await crypto.subtle.importKey('raw', bytes(c.k), 'AES-GCM', false, ['decrypt']), table = new Table({ game: c.t, n: 2, first: c.first, opt: c.opt }), seen = [0, 0];
  for (const s of [0, 1]) {
    const here = known[s], sent = c.notes[s]?.id === here?.id ? null : c.notes[s], a = here && await read(key, here, c.t), b = sent && await read(key, sent, c.t);
    // Steht im eigenen Speicher schon dasselbe, muss die Unterschrift nicht noch einmal geprüft werden. Das spart die meiste Rechenzeit.
    const twice = a && b && core(a) === core(b) && (s === me || sent.created_at <= here.created_at); if (b && !twice && !await genuine(sent)) throw new Nope(403, 'Die Unterschrift stimmt nicht.');
    // Ein Blatt darf nur länger werden. Beim anderen gilt wie in der App, was zuerst da war. Beim eigenen Blatt gilt die Fassung aus
    // dem Speicher zuerst: Wer nachträglich etwas ändert, kann sich nicht selbst mit einem alten oder neuen Stand herausreden.
    const list = [[here, a], [sent, twice ? null : b]].filter(([, x]) => x); if (!list.length) return { ok: false, why: 'fehlt' }; if (s !== me) list.sort((p, q) => p[0].created_at - q[0].created_at);
    for (const [e, x] of list) { table.take(s, x, x.s ? sha(x.s) : undefined); seen[s] = Math.max(seen[s], e.created_at); }
  }
  const { sheets } = table, gone = secs - seen[1 - me]; if (gone > TIME.sheet) return { ok: false, why: 'alt' };
  // Den anderen abmelden darf nur, wer wirklich einen Tag lang nichts von ihm gehört hat. Das misst die Uhr des Servers.
  const early = sheets[me].k.length > 0 && gone < TIME.away, theirs = sheets[1 - me].k; if (early) sheets[me].k = []; sheets[1 - me].k = []; table.run();
  // Hat der andere mich abgemeldet, gilt das nur, wenn die Partie sonst noch liefe. Dann gebe ich es mit meinem Ruf selbst zu.
  if (!table.over && theirs.length) { sheets[1 - me].k = theirs; table.run(); }
  if (table.bad >= 0) return { ok: false, why: 'geschummelt', bad: table.bad }; const r = table.result(me); if (!r) return { ok: false, why: early ? 'zufrueh' : 'laeuft' };
  // Haben beide zur selben Zeit aufgegeben, hat jeder auf seinem Gerät verloren.
  if (r.forfeit && sheets.every(x => x.q)) Object.assign(r, { place: 1, quit: true }); const won = !r.draw && r.place === 0; if (won && !table.proved) return { ok: false, why: 'offen' };
  // Hat der andere nach dem Ende noch gezogen, kannte er einen anderen Stand. Dann steht hier nicht die ganze Wahrheit.
  if ((won || r.draw) && !r.forfeit && table.at[1 - me] < sheets[1 - me].m.length) return { ok: false, why: 'unklar' };
  return { ok: true, place: r.place, draw: r.draw, ...mpCoins(r) };
}
