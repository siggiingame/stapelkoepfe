// Der Schiedsrichter: rechnet beendete Partien mit Freunden nach und führt Buch, was es dafür schon gab.
//
// Jeder Spieler hat ein eigenes Fach (Durable Object) mit seinem Buch. Darin stehen nur die Kennung der Partie, das Spiel, der
// Platz, die Münzen und der Tag. Namen, Züge und die Zettel selbst werden nirgends aufgeschrieben. Das Buch entsteht erst mit
// dem ersten gültigen Eintrag: Wer nur Unsinn schickt, hinterlässt nichts.

import { DAY } from './check.js';
import { MP_DAY } from './mp/rewards.js';
import { genuine, shape, sheetsOf } from './relay.js';
import { cleanCase, verdict } from './urteil.js';
import { Buckets, Nope, guard, json, readJson, whence } from './web.js';

/** So lange bleibt ein Eintrag. Länger als ein Blatt alt sein darf (TIME.sheet), sonst gäbe es für alte Partien noch einmal Münzen. */
export const KEEP = 60 * DAY;
/** Zwei Zettel mit je höchstens 64000 Zeichen und etwas Drumherum. */
const MOST = 160 * 1024;
const dayOf = now => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(now);

export class Schiedsrichter {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; this.now = () => Date.now(); this.sql = ctx.storage.sql; }
  rows(sql, ...values) { return this.sql.exec(sql, ...values).toArray(); }
  fetch(request) { return guard(async () => json(await this.judge(await readJson(request, MOST)))); }

  async judge(m) {
    const now = this.now(), secs = Math.floor(now / 1000), c = cleanCase(m, secs); if (!await genuine(c.ruf)) throw new Nope(403, 'Die Unterschrift stimmt nicht.');
    const old = this.find(c.id); if (old) return old; const r = await verdict(c, await sheetsOf(this.env, c.pks, c.d), secs); if (!r.ok) return r;
    const out = this.enter(c, r, dayOf(now)); if (await this.ctx.storage.getAlarm() === null) await this.ctx.storage.setAlarm(due(dayOf(now))); return out;
  }

  /* ---------- Das Buch ---------- */

  get empty() { return !this.rows('SELECT name FROM sqlite_master WHERE type = \'table\' AND name = \'buch\'').length; }
  find(id) { const [r] = this.empty ? [] : this.rows('SELECT platz, remis, muenzen, grund FROM buch WHERE partie = ?', id); return r ? { ok: true, place: r.platz, draw: !!r.remis, coins: r.muenzen, why: r.grund, schon: true } : null; }
  /** Trägt eine Partie ein. Hier wird auf nichts gewartet, deshalb kann nichts dazwischenkommen, wenn zwei Rufe zugleich eintreffen. */
  enter({ id, t }, r, day) {
    const old = this.find(id); if (old) return old; this.sql.exec('CREATE TABLE IF NOT EXISTS buch (partie TEXT PRIMARY KEY, tag TEXT NOT NULL, spiel TEXT NOT NULL, platz INTEGER NOT NULL, remis INTEGER NOT NULL, muenzen INTEGER NOT NULL, grund TEXT NOT NULL) WITHOUT ROWID');
    if (r.coins && this.rows('SELECT COUNT(*) AS n FROM buch WHERE tag = ? AND spiel = ? AND muenzen > 0', day, t)[0].n >= MP_DAY[t]) r = { ...r, coins: 0, why: 'genug' };
    this.sql.exec('INSERT INTO buch (partie, tag, spiel, platz, remis, muenzen, grund) VALUES (?, ?, ?, ?, ?, ?, ?)', id, day, t, r.place, r.draw ? 1 : 0, r.coins, r.why); return r;
  }
  /** Der Wecker räumt alte Einträge weg. Ist nichts mehr da, verschwindet das ganze Fach. */
  async alarm() {
    if (this.empty) return; const now = this.now(); this.sql.exec('DELETE FROM buch WHERE tag < ?', dayOf(now - KEEP)); const [{ tag }] = this.rows('SELECT MIN(tag) AS tag FROM buch');
    if (tag) await this.ctx.storage.setAlarm(Math.max(due(tag), now + DAY)); else await this.ctx.storage.deleteAll();
  }
}
/** Wann ein Eintrag von diesem Tag weg kann. */
const due = day => Date.parse(day) + KEEP + DAY;

/** Je Anschluss höchstens 20 Partien auf einmal, danach alle zehn Sekunden eine. Nachrechnen kostet mehr als andere Anfragen. */
const calls = new Buckets(20, 0.1);
/** Der Weg von außen. Er führt in das Fach des Spielers, der den Ruf unterschrieben hat. */
export const JUDGE = {
  'POST /partie/ergebnis': async (request, env) => {
    if (!calls.take(whence(request))) throw new Nope(429, 'Zu viele Anfragen. Bitte kurz warten.'); const m = await readJson(request, MOST), ruf = shape(m.ruf); if (!ruf) throw new Nope(400, 'Der Ruf stimmt nicht.');
    return env.SCHIEDSRICHTER.get(env.SCHIEDSRICHTER.idFromName(ruf.pubkey)).fetch('https://richter/', { method: 'POST', body: JSON.stringify(m) });
  },
};
