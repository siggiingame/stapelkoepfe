// Was jeden Tag neu ist: der Tagesladen, drei Tagesaufgaben, eine Wochenaufgabe und die Feste im Jahr.
// Kein Echtgeld. Kostümteile gibt es nur hier im Tagesladen oder aus der Kostüm-Box (boxes.js).
// Wer einen Tag auslässt, verliert nichts.

import { WEAR } from './wear.js';

const p2 = n => String(n).padStart(2, '0');
export const dayKey = now => { const d = new Date(now); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
/** Montag der Woche, als Schlüssel für die Wochenaufgabe. */
export const weekKey = now => { const d = new Date(now); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return dayKey(d.getTime()); };

/** Zufall, der für denselben Text immer gleich ausfällt. So hat jeder am selben Tag denselben Laden. */
export function seeded(text) {
  let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h += 0x6d2b79f5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const shuffled = (list, rnd) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- Zähler und Meilensteine ---------- */

export const STAT_KEYS = ['play', 'bath', 'feed', 'quests', 'weeks', 'records', 'pet', 'mix', 'trip', 'sets'];
export const blankStats = () => Object.fromEntries(STAT_KEYS.map(k => [k, 0]));

/** Seit Version 4 gibt es keine Stufen- oder Aufgabensperren mehr: Alles kommt aus Boxen oder dem Laden. */
export const canBuy = id => !!WEAR[id];

/* ---------- Feste im Jahr ---------- */

/** Monat und Tag, beide Grenzen eingeschlossen. Ein Fest kommt jedes Jahr wieder. */
export const EVENTS = {
  winter: { name: 'Winterzauber', from: [12, 1], to: [1, 6], text: 'Schnee auf der Wiese und warme Sachen im Tagesladen.', items: ['muetze', 'schal', 'norweger', 'santa'], fall: 'snow' },
  liebe: { name: 'Herzchenwoche', from: [2, 7], to: [2, 14], text: 'Rosa Blüten überall, und Streicheln zählt doppelt für die Freundschaft.', items: ['herz', 'kleid', 'schleife'], fall: 'petal' },
  fruehling: { name: 'Frühlingsfest', from: [3, 20], to: [4, 20], text: 'Blumen und Schmetterlinge auf der Wiese.', items: ['kranz', 'lei', 'schmetter'], fall: 'petal' },
  sommer: { name: 'Sommerferien', from: [6, 21], to: [8, 31], text: 'Ab an den Strand! Strandsachen gibt es öfter im Tagesladen.', items: ['stroh', 'sonne', 'ring', 'taucher'], fall: null },
  grusel: { name: 'Gruselnacht', from: [10, 20], to: [11, 3], text: 'Kürbisse und Fledermäuse, aber nur ganz süße.', items: ['zauber', 'umhang', 'pirat'], fall: 'leaf' },
  geburtstag: { name: 'Capybande hat Geburtstag', from: [12, 28], to: [12, 31], text: 'Partyhut und Konfetti zum Geburtstag der App.', items: ['party', 'glocke'], fall: 'confetti' },
};
const md = now => { const d = new Date(now); return (d.getMonth() + 1) * 100 + d.getDate(); };
const inRange = (n, [fm, fd], [tm, td]) => { const a = fm * 100 + fd, b = tm * 100 + td; return a <= b ? n >= a && n <= b : n >= a || n <= b; };
/** Die Feste, die gerade laufen. Der Geburtstag geht vor, weil er im Winter liegt. */
export function eventsNow(now) { const n = md(now); return Object.entries(EVENTS).filter(([, e]) => inRange(n, e.from, e.to)).map(([id, e]) => ({ id, ...e })).sort((a, b) => (b.id === 'geburtstag') - (a.id === 'geburtstag')); }
export const eventNow = now => eventsNow(now)[0] || null;

/* ---------- Tagesladen ---------- */

/** Jeden Tag genau so viele Teile je Stufe, für alle gleich. */
export const STALL_MIX = { legendaer: 2, episch: 2, selten: 3, normal: 5 };
export const STALL = Object.values(STALL_MIX).reduce((a, n) => a + n, 0);
export const DEAL = 0.3;
const MIX_ORDER = ['legendaer', 'episch', 'selten', 'normal'];
/** Laufende Tage seit 1970, nach dem Datum des Geräts. */
const dayNum = now => { const d = new Date(now); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
let halves = null, halvesFor = 0;
/**
 * Jede Stufe ist fest in zwei Hälften geteilt. Gerade Tage nehmen die eine, ungerade die andere.
 * So kommt nichts an zwei Tagen hintereinander.
 */
function split() {
  const n = Object.keys(WEAR).length; if (halves && halvesFor === n) return halves;
  halves = {}; halvesFor = n;
  for (const t of MIX_ORDER) { const list = shuffled(Object.keys(WEAR).filter(id => WEAR[id].tier === t && id !== 'yuzu').sort(), seeded(`haelften|${t}`)); halves[t] = [list.filter((_, i) => i % 2 === 0), list.filter((_, i) => i % 2 === 1)]; }
  return halves;
}
/**
 * Der Laden von heute: 2 legendäre, 2 epische, 3 seltene und 5 normale Teile, für alle gleich.
 * Das Angebot des Tages kostet 30 Prozent weniger und ist nie legendär. Während eines Festes kommen Fest-Sachen zuerst.
 * Das erste Argument (früher der Spielstand) wird nicht mehr gebraucht: Der Laden hängt nur vom Tag ab.
 */
export function stall(_s, now) {
  const day = dayKey(now), rnd = seeded(`laden|${day}`), ev = eventNow(now), half = dayNum(now) % 2, parts = split(), out = [];
  for (const t of MIX_ORDER) {
    const mine = parts[t][half], other = parts[t][1 - half], fest = ev ? mine.filter(id => ev.items.includes(id)) : [];
    const pool = [...new Set([...shuffled(fest, rnd), ...shuffled(mine, rnd), ...shuffled(other, rnd)])];
    for (const id of pool.slice(0, STALL_MIX[t])) out.push({ id, tier: t, fest: fest.includes(id) });
  }
  const can = out.filter(o => o.tier !== 'legendaer'), festy = can.filter(o => o.fest), deal = (festy.length ? festy : can)[Math.floor(rnd() * (festy.length || can.length))];
  return out.map(o => ({ ...o, deal: o === deal, full: WEAR[o.id].price, price: o === deal ? Math.max(5, Math.round(WEAR[o.id].price * (1 - DEAL) / 5) * 5) : WEAR[o.id].price }));
}
/** Wann der Laden wechselt: um Mitternacht auf dem Gerät. */
export const nextStall = now => { const d = new Date(now); d.setHours(24, 0, 0, 0); return d.getTime(); };

/* ---------- Aufgaben ---------- */

/** Tagesaufgaben. key = was gezählt wird, n = wie oft, coins = Belohnung. */
export const QUESTS = {
  futter: { text: 'Füttere 3-mal', key: 'feed', n: 3, coins: 40 },
  liebling: { text: 'Gib einem Capybara sein Lieblingsessen', key: 'fav', n: 1, coins: 50 },
  bad: { text: 'Bade ein Capybara blitzblank', key: 'bath', n: 1, coins: 45 },
  kuscheln: { text: 'Streichle 20-mal', key: 'pet', n: 20, coins: 40 },
  ball: { text: 'Triff 5-mal mit dem Ball', key: 'ball', n: 5, coins: 40 },
  spiele: { text: 'Spiel 2 Minispiele', key: 'play', n: 2, coins: 50 },
  muenzen: { text: 'Verdiene 80 Münzen in Minispielen', key: 'gamecoins', n: 80, coins: 60 },
  schlaf: { text: 'Lass ein Capybara ausschlafen', key: 'rest', n: 1, coins: 45 },
  anziehen: { text: 'Zieh einem Capybara etwas an', key: 'dress', n: 1, coins: 35 },
  rekord: { text: 'Stell einen Rekord auf', key: 'records', n: 1, coins: 70 },
};
export const DAILY = 3, WEEK_GOAL = 12, WEEK_COINS = 500, QUEST_XP = 15, WEEK_XP = 60;

/** Bringt die Aufgaben auf den heutigen Tag. Alte Aufgaben verfallen ohne Strafe. */
export function questsFor(s, now) {
  const day = dayKey(now), week = weekKey(now);
  if (s.q?.day !== day) { const rnd = seeded(`aufgaben|${day}`); s.q = { day, list: shuffled(Object.keys(QUESTS), rnd).slice(0, DAILY).map(id => ({ id, n: 0, got: false })) }; }
  if (s.w?.week !== week) s.w = { week, n: 0, got: false };
  return s.q;
}

/** Zählt etwas für die Aufgaben und die Meilensteine. Liefert die Aufgaben, die dadurch gerade fertig wurden. */
export function track(s, key, amount = 1, now = Date.now()) {
  if (!(amount > 0)) return [];
  if (s.stats && Object.prototype.hasOwnProperty.call(s.stats, key)) s.stats[key] += amount;
  const q = questsFor(s, now), done = [];
  for (const x of q.list) { const spec = QUESTS[x.id]; if (spec.key !== key || x.n >= spec.n) continue; x.n = Math.min(spec.n, x.n + amount); if (x.n >= spec.n) done.push(x.id); }
  return done;
}

/** Holt die Belohnung einer fertigen Tagesaufgabe ab. */
export function claim(s, id, now = Date.now()) {
  const q = questsFor(s, now), x = q.list.find(e => e.id === id), spec = QUESTS[id];
  if (!x || x.got || x.n < spec.n) return null;
  x.got = true; s.coins += spec.coins; s.stats.quests++; s.w.n++;
  return { coins: spec.coins, xp: QUEST_XP };
}
/** Die Wochenaufgabe: zwölf Tagesaufgaben in einer Woche. */
export function claimWeek(s, now = Date.now()) {
  questsFor(s, now); if (s.w.got || s.w.n < WEEK_GOAL) return null;
  s.w.got = true; s.coins += WEEK_COINS; s.stats.weeks++; return { coins: WEEK_COINS, xp: WEEK_XP };
}
/** Wie viel gerade abgeholt werden kann, für den Punkt am Knopf. */
export function ready(s, now = Date.now()) { const q = questsFor(s, now); return q.list.filter(x => !x.got && x.n >= QUESTS[x.id].n).length + (!s.w.got && s.w.n >= WEEK_GOAL ? 1 : 0); }

/* ---------- Münzen aus Spielen ---------- */

/** Spiele bringen pro Tag bis 500 Münzen voll, danach die Hälfte, ab 900 ein Fünftel und ab 1200 fast nichts mehr. */
export const GAME_SOFT = [[1200, 0.05], [900, 0.2], [500, 0.5], [0, 1]];
export function gameCoins(s, coins, now = Date.now()) {
  const day = dayKey(now); if (s.earn?.day !== day) s.earn = { day, coins: 0 };
  let left = coins, got = 0;
  while (left > 0) { const had = s.earn.coins + got, [edge, k] = GAME_SOFT.find(([e]) => had >= e), next = GAME_SOFT.map(([e]) => e).filter(e => e > had).pop() ?? Infinity, part = Math.min(left, (next - had) / k); got += part * k; left -= part; }
  got = Math.round(got); s.earn.coins += got; return got;
}
