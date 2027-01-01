// Mitteilungen bei geschlossener App. Dafür braucht es den eigenen Server aus dem Ordner server/.
// Das Gerät meldet sich dort an und schickt nur mit, wann welches Bedürfnis fällig wird. Nach der Pflege ersetzt
// ein neuer Plan den alten, deshalb kommt nichts Veraltetes an.

import { OWN_SERVER } from './config.js';

const KEY = 'capybande-geraet', url = OWN_SERVER && `https://${OWN_SERVER}`;
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function call(path, body) {
  const r = await fetch(url + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), keepalive: document.hidden } : {}); if (!r.ok) throw Object.assign(new Error(`Server: ${r.status}`), { status: r.status }); return r.json();
}
/** Kennt der Server dieses Spiel? Ein älterer nennt gar keine. Antwortet er nicht, bringt auch ein zweiter Versuch nichts. */
const knows = game => call('/health').then(r => Array.isArray(r.spiele) && r.spiele.includes(game), () => true);

export const push = {
  /** Gibt es einen Server, und kann das Gerät es? */
  ready: !!url && typeof window !== 'undefined' && 'PushManager' in window && 'serviceWorker' in navigator && !window.claude,
  on: false, last: '', at: 0,
  /** Warum die letzte Anmeldung nicht ging. Leer heißt: ging oder lief noch nicht. `changed` ruft das offene Fenster. */
  why: '', changed() {}, probe: null, line: Promise.resolve(),
  me() { let d; try { d = JSON.parse(localStorage.getItem(KEY)); } catch { d = null; } if (!d?.id) { d = { id: hex(16), secret: hex(32) }; localStorage.setItem(KEY, JSON.stringify(d)); } return d; },
  get tokens() { try { const d = JSON.parse(localStorage.getItem(KEY)); return this.ready && d?.poke ? { poke: d.poke, knock: d.knock } : null; } catch { return null; } },
  /** Schickt den Plan und die Einstellungen. Ohne Änderung passiert nichts. Immer eins nach dem anderen, sonst meldet sich das Gerät doppelt an. */
  sync(what) {
    const run = async () => { const was = `${this.on}${this.why}`, ok = await this.send(what); if (`${this.on}${this.why}` !== was) this.changed(); return ok; };
    return this.line = this.line.then(run, run);
  },
  /** Der Server schickt in ein paar Sekunden eine Probe, damit man die App vorher schließen kann. */
  async test(what) { this.probe = { at: Date.now() + 15e3, kind: 'probe', tag: 'probe', title: 'Es klappt!', body: 'So meldet sich Capybande, auch wenn die App zu ist.', go: '' }; const ok = await this.sync(what); if (!ok) this.probe = null; return ok; },
  async send({ plan, notify }, again = false) {
    if (!this.ready || Notification.permission !== 'granted') return false;
    if (this.probe?.at > Date.now()) plan = [this.probe, ...plan].slice(0, 60); else this.probe = null;
    try {
      const reg = await navigator.serviceWorker.getRegistration(); if (!reg) throw new Error('Die App ist noch nicht fertig geladen'); const me = this.me(); let sub = await reg.pushManager.getSubscription();
      if (!notify.all) { if (sub && me.poke) { await call('/device/delete', { id: me.id, secret: me.secret }); delete me.poke; delete me.knock; localStorage.setItem(KEY, JSON.stringify(me)); } this.on = false; this.last = ''; this.why = ''; return true; }
      // Wechselt der Server, passt die alte Anmeldung nicht mehr zu seinem Schlüssel.
      if (sub && me.host !== OWN_SERVER) { await sub.unsubscribe(); sub = null; }
      if (!sub) { const { key } = await call('/key'); me.host = OWN_SERVER; sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) }); localStorage.setItem(KEY, JSON.stringify(me)); }
      const body = { sub: sub.toJSON(), plan, quiet: { ...notify.quiet, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }, off: notify.off }, key = JSON.stringify([body.sub.endpoint, notify, plan.map(p => [Math.round(p.at / 3e5), p.tag, p.body])]);
      if (key === this.last && Date.now() - this.at < 6 * 3600e3) return true; const r = await call('/device', { id: me.id, secret: me.secret, ...body }); Object.assign(me, { poke: r.poke, knock: r.knock }); localStorage.setItem(KEY, JSON.stringify(me));
      // Der Zustelldienst kennt die Anmeldung nicht mehr: gleich eine neue holen, aber nur einmal.
      if (r.sub === false) { await sub.unsubscribe(); this.on = false; this.last = ''; if (again) throw new Error('Der Mitteilungsdienst kennt das Gerät nicht'); return this.send({ plan, notify }, true); }
      this.last = key; this.at = Date.now(); this.on = true; this.why = ''; return true;
    } catch (e) { console.warn('Mitteilungen:', e); this.why = `${e?.name || 'Fehler'}: ${e?.message || e}`.slice(0, 160); return false; }
  },
  /** Neue Klopfzeichen, damit ein entfernter Freund nicht weiter anklopfen kann. */
  async renew() { if (!this.tokens) return; const me = this.me(); try { await call('/device/delete', { id: me.id, secret: me.secret }); } catch { return; } delete me.poke; delete me.knock; localStorage.setItem(KEY, JSON.stringify(me)); this.last = ''; },
  /**
   * Klopft beim Gerät eines Freundes an. Den Text dazu schreibt der Server selbst. Kennt ein älterer Server das Spiel noch nicht,
   * klopft es ein einziges Mal mit einem alten an. Beim Freund steht dann kein Spiel in der Mitteilung (siehe sw.js).
   */
  async poke(to, kind, name, game) {
    if (!url || !to) return; const m = { to, kind, name, ...(game ? { game } : {}) };
    try { await call('/poke', m); } catch (e) { if (e.status === 400 && kind === 'einladung' && game && !await knows(game)) await call('/poke', { ...m, game: 'ttt' }).catch(() => {}); }
  },
  knock(to, name) { if (url && to) call('/knock', { to, name }).catch(() => {}); },
};
