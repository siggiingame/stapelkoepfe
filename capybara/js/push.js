// Mitteilungen bei geschlossener App. Dafür braucht es den eigenen Server aus dem Ordner server/.
// Das Gerät meldet sich dort an und schickt nur mit, wann welches Bedürfnis fällig wird. Nach der Pflege ersetzt
// ein neuer Plan den alten, deshalb kommt nichts Veraltetes an.

import { OWN_SERVER } from './config.js';

const KEY = 'capybande-geraet', url = OWN_SERVER && `https://${OWN_SERVER}`;
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function call(path, body) {
  const r = await fetch(url + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), keepalive: true } : {}); if (!r.ok) throw new Error(`Server: ${r.status}`); return r.json();
}

export const push = {
  /** Gibt es einen Server, und kann das Gerät es? */
  ready: !!url && typeof window !== 'undefined' && 'PushManager' in window && 'serviceWorker' in navigator && !window.claude,
  on: false, last: '', at: 0,
  me() { let d; try { d = JSON.parse(localStorage.getItem(KEY)); } catch { d = null; } if (!d?.id) { d = { id: hex(16), secret: hex(32) }; localStorage.setItem(KEY, JSON.stringify(d)); } return d; },
  get tokens() { try { const d = JSON.parse(localStorage.getItem(KEY)); return this.ready && d?.poke ? { poke: d.poke, knock: d.knock } : null; } catch { return null; } },
  /** Schickt den Plan und die Einstellungen. Ohne Änderung passiert nichts. */
  async sync({ plan, notify }, again = false) {
    if (!this.ready || Notification.permission !== 'granted') return false;
    try {
      const reg = await navigator.serviceWorker.getRegistration(); if (!reg) return false; const me = this.me(); let sub = await reg.pushManager.getSubscription();
      if (!notify.all) { if (sub && me.poke) { await call('/device/delete', { id: me.id, secret: me.secret }); delete me.poke; delete me.knock; localStorage.setItem(KEY, JSON.stringify(me)); } this.on = false; this.last = ''; return true; }
      // Wechselt der Server, passt die alte Anmeldung nicht mehr zu seinem Schlüssel.
      if (sub && me.host !== OWN_SERVER) { await sub.unsubscribe(); sub = null; }
      if (!sub) { const { key } = await call('/key'); me.host = OWN_SERVER; sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) }); }
      const body = { sub: sub.toJSON(), plan, quiet: { ...notify.quiet, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }, off: notify.off }, key = JSON.stringify([body.sub.endpoint, notify, plan.map(p => [Math.round(p.at / 3e5), p.tag, p.body])]);
      if (key === this.last && Date.now() - this.at < 6 * 3600e3) return true; const r = await call('/device', { id: me.id, secret: me.secret, ...body }); Object.assign(me, { poke: r.poke, knock: r.knock }); localStorage.setItem(KEY, JSON.stringify(me));
      // Der Zustelldienst kennt die Anmeldung nicht mehr: gleich eine neue holen, aber nur einmal.
      if (r.sub === false) { await sub.unsubscribe(); this.on = false; this.last = ''; return again ? false : this.sync({ plan, notify }, true); }
      this.last = key; this.at = Date.now(); this.on = true; return true;
    } catch (e) { console.warn('Mitteilungen:', e); return false; }
  },
  /** Neue Klopfzeichen, damit ein entfernter Freund nicht weiter anklopfen kann. */
  async renew() { if (!this.tokens) return; const me = this.me(); try { await call('/device/delete', { id: me.id, secret: me.secret }); } catch { return; } delete me.poke; delete me.knock; localStorage.setItem(KEY, JSON.stringify(me)); this.last = ''; },
  /** Klopft beim Gerät eines Freundes an. Den Text dazu schreibt der Server selbst. */
  poke(to, kind, name, game) { if (url && to) call('/poke', { to, kind, name, ...(game ? { game } : {}) }).catch(() => {}); },
  knock(to, name) { if (url && to) call('/knock', { to, name }).catch(() => {}); },
};
