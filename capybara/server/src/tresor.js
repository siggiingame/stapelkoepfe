// Der Tresor: bewahrt das Schlüsselpaar des Servers auf. Es entsteht beim ersten Gebrauch von selbst.
// Nur die anderen Teile des Servers können ihn fragen, von außen gibt es keinen Weg hinein.

import { newVapid } from './push.js';
import { json } from './web.js';

export class Tresor {
  constructor(ctx) { this.ctx = ctx; this.pair = null; }
  /** Zwei Anfragen zugleich dürfen nicht zwei Paare erzeugen, sonst passt die Anmeldung der Geräte nicht mehr. */
  get() { return this.pair ||= this.ctx.blockConcurrencyWhile(async () => { let v = await this.ctx.storage.get('vapid'); if (!v) { v = await newVapid(); await this.ctx.storage.put('vapid', v); } return v; }).catch(e => { this.pair = null; throw e; }); }
  async fetch() { return json(await this.get()); }
}
export const askTresor = async env => (await env.TRESOR.get(env.TRESOR.idFromName('vapid')).fetch('https://tresor/')).json();
