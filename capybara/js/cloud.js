// Zweite Ablage für die Fassung in der Claude-App. Dort vergisst der Browser Gespeichertes manchmal,
// deshalb liegt der Spielstand zusätzlich im privaten Bereich des eigenen Kontos.
// Auf der eigenen Seite und in der App auf dem Home-Bildschirm passiert hier nichts.

import { restore } from './state.js';

const GAP = 4000;
const pause = ms => new Promise(r => setTimeout(r, ms));
const parse = data => { try { const s = restore(JSON.parse(data.json), Date.now()); return s; } catch { return null; } };

let doc = null, ready = false, skip = false, busy = null, timer = 0, next = null, last = 0, fails = 0, round = 0;

async function find() {
  const { claude } = window; if (!claude?.use) return null;
  const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), id = db && user ? await user.id() : null;
  return id ? db.doc(`data/users/${id}/spielstand`) : null;
}

/** Liest so lange, bis eine frische Antwort da ist. Vorher wird nie geschrieben, sonst ginge ein alter Stand verloren. */
async function read(found) {
  for (let n = 0; ; n++) {
    try {
      const snap = await doc.get(), fresh = !snap.metadata?.fromCache;
      found(snap.exists ? parse(snap.data()) : null, fresh); if (fresh) return;
    } catch { /* gleich noch einmal */ }
    await pause(Math.min(60000, 2000 * 2 ** n));
  }
}

/** Lässt immer nur einen Zugriff auf einmal laufen. */
async function alone(job) { const before = busy, mine = busy = (async () => { await before; await job(); })(); await mine; if (busy === mine) busy = null; if (next) plan(); }
function send() {
  timer = 0; const s = next, mine = round; if (!s || !ready) return; next = null;
  alone(async () => { try { await doc.set({ savedAt: s.savedAt, json: JSON.stringify(s) }); fails = 0; } catch { fails++; if (mine === round) next ??= s; } last = Date.now(); });
}
function plan() { if (ready && !busy && !timer) timer = setTimeout(send, Math.max(0, last + Math.min(120000, GAP * 2 ** fails) - Date.now())); }

/** Wird die Seite in der Claude-App gegen eine neue Fassung getauscht, reicht sie den laufenden Stand direkt weiter. */
export function handover(current) {
  const hot = window.claude?.hot; if (!hot) return Promise.resolve(null);
  return new Promise(resolve => {
    const take = data => { try { resolve(restore(data?.s, Date.now())); } catch { resolve(null); } };
    try { hot.snapshot?.(() => ({ s: current() })); if (hot.ready) { hot.ready(take); setTimeout(resolve, 1500, null); } else take(hot.data); } catch { resolve(null); }
  });
}

export const cloud = {
  /** Liegt der Spielstand auch im Konto? */
  get on() { return ready; },

  /**
   * Fragt nach einem neueren Spielstand und wartet darauf höchstens `limit` Millisekunden.
   * Kommt er später, geht er an `late`.
   */
  start(local, late, limit = local.capys.length ? 2500 : 7000) {
    if (!window.claude?.use) return Promise.resolve(null);
    const mine = local.savedAt || 0;
    return new Promise(resolve => {
      let waiting = true; const done = s => { if (waiting) { waiting = false; resolve(s); } }; setTimeout(done, limit, null);
      find().then(async found => {
        if (!found) return done(null); doc = found; let best = mine;
        await read((s, fresh) => {
          if (s && !skip && s.savedAt > best) { best = s.savedAt; if (waiting) done(s); else late(s); }
          if (fresh) { ready = true; done(null); plan(); }
        });
      }).catch(() => done(null));
    });
  },

  /** Nimmt den aktuellen Stand entgegen. Verschickt wird höchstens alle paar Sekunden, beim Verlassen der App sofort. */
  push(s) { next = s; if (document.hidden && ready && !busy && !fails) { clearTimeout(timer); send(); } else plan(); },

  /** Neu anfangen: Der alte Stand kommt nicht wieder. */
  wipe() { skip = true; round++; next = null; clearTimeout(timer); timer = 0; if (ready) alone(() => doc.delete().catch(() => {})); },
};
