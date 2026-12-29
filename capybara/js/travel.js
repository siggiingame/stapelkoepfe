// Reisen: Ein Capybara geht für ein paar Stunden auf Reise und bringt eine Postkarte und seltene Fundstücke mit.

import * as S from './state.js';
import { track } from './econ.js';

import { DESTS, FINDS, TRADE } from './tripdata.js';
export { DESTS, FINDS, TRADE };
const HOUR = 3600e3;
export const maxTrips = s => (s.level >= 15 ? 3 : s.level >= 6 ? 2 : 1);
export const tripLeft = (t, now) => Math.max(0, t.end - now);

/** Wer kann reisen? Zu Hause muss immer jemand bleiben. Babys bleiben daheim. */
export function canTravel(s, id, dest, now) {
  const d = DESTS[dest]; if (!d) return { ok: false, why: 'Dieses Ziel gibt es nicht.' };
  if (s.level < d.need) return { ok: false, why: `Ab Stufe ${d.need}` };
  if ((s.trips || []).length >= maxTrips(s)) return { ok: false, why: 'Alle Reiseplätze sind belegt.' };
  const c = S.find(s, id); if (!c) return { ok: false, why: 'Wähl ein Capybara.' };
  if (S.growth(c).name === 'Baby') return { ok: false, why: 'Babys bleiben lieber zu Hause.' };
  if (s.capys.length < 2 && s.capys.includes(c)) return { ok: false, why: 'Einer muss zu Hause bleiben.' };
  return { ok: true };
}

export function startTrip(s, id, dest, now) {
  const can = canTravel(s, id, dest, now); if (!can.ok) return can; const c = S.find(s, id);
  s.capys = s.capys.filter(x => x !== c); s.herd = s.herd.filter(x => x !== c); if (s.active === id) s.active = s.capys[0].id;
  s.trips = [...(s.trips || []), { capy: c, dest, start: now, end: now + DESTS[dest].hours * HOUR }];
  return { ok: true };
}

/** Holt ein Capy heim, wenn die Reise vorbei ist. Es bringt eine Postkarte und zwei Fundstücke mit. */
export function finishTrip(s, i, now, rnd = Math.random) {
  const t = s.trips?.[i]; if (!t || tripLeft(t, now) > 0) return { ok: false };
  const d = DESTS[t.dest], c = t.capy; s.trips.splice(i, 1);
  const finds = [d.finds[Math.floor(rnd() * d.finds.length)], d.finds[Math.floor(rnd() * d.finds.length)]];
  s.finds ||= {}; for (const f of finds) s.finds[f] = (s.finds[f] || 0) + 1;
  s.cards ||= {}; const fresh = !s.cards[t.dest]; s.cards[t.dest] = (s.cards[t.dest] || 0) + 1;
  c.energy = Math.max(c.energy, 60); c.fun = Math.min(100, c.fun + 30); c.food = Math.max(c.food, 50); c.clean = Math.max(40, c.clean - 20);
  const home = S.moveIn(s, c); S.care(s, c, 'sport');
  const quests = track(s, 'trip', 1, now), ups = S.addXp(s, 10 + d.hours * 3);
  return { ok: true, capy: c, dest: t.dest, finds, fresh, home, quests, ups };
}

/** Drei gleiche Fundstücke gegen Münzen tauschen. */
export function trade(s, id) {
  const f = FINDS[id]; if (!f || (s.finds?.[id] || 0) < TRADE) return { ok: false };
  s.finds[id] -= TRADE; if (!s.finds[id]) delete s.finds[id]; s.coins += f.coins; return { ok: true, coins: f.coins };
}
