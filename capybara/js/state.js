// Spielstand und Spielregeln, ganz ohne Oberfläche.

import { FOOD } from './food.js';
import { WEAR } from './wear.js';
import { FUR } from './capy.js';
import { PLACES } from './rooms.js';
import { TIERS, SETS, fullSet } from './sets.js';
import { seeded, blankStats, STAT_KEYS, QUESTS, track, gameCoins, eventNow, questsFor, stall, dayKey, weekKey } from './econ.js';
import { SOCK_HP } from './games/socke.js';
import { cleanHero } from './costumes/herokit.js';
import { DESTS, FINDS } from './tripdata.js';
import { FORMS, CARE, FORM_CARE, formOf, careOfGame } from './forms.js';
import { VARIANTS, cleanGenes, looksOf, variantOf, geneKey, mixName } from './genes.js';
import { FREE_FURS, blankBoxes, cleanBoxes, cleanUnbox } from './boxes.js';
import { TRAIT_IDS, traitOf } from './personality.js';
import { QUATSCH, QUATSCH_IDS } from './quatsch.js';
import { EGGS } from './eggs.js';
import { cleanTrends } from './trends.js';
import { PAY, DAILY_COINS, BOSS_COINS, BONUS_MAX, GAME_FACTOR, roundPay, MP_GAMES, MP_DAY, isDuel, mpCoins } from './rewards.js';
import { cleanInbox, cleanNotify, blankNotify, cleanTold } from './needs.js';
import { leereInseln, putzInseln } from './insel/stand.js';
export { FREE_FURS };
export { track };

/** Version 2: neue Preise, Sets, Aufgaben und Tagesladen. Version 3: Erbanlagen, Mischen, große Weide, Album.
 * Version 4: Fell-Box und Kostüm-Box, Tagesladen mit zwölf Teilen, keine Direktkäufe mehr.
 * Ältere Stände werden beim Laden übernommen. */
export const VERSION = 4;
/** So viele Capybaras wohnen zu Hause. Alle weiteren grasen auf der großen Weide und können jederzeit tauschen. */
export const MAX_CAPYS = 6;
export const MAX_HERD = 60;
/** Preis für das erste, zweite, dritte … Capybara. Danach bleibt es beim letzten Preis. */
export const ADOPT_PRICE = [0, 25, 75, 150, 250, 400, 500, 600, 700, 800];
export const STATS = ['food', 'fun', 'clean', 'energy'];

/** So viel sinkt ein Wert pro Stunde. Es passiert nie etwas Schlimmes, die Capybaras werden nur unzufrieden. */
export const PER_HOUR = { food: 7, fun: 8, clean: 5, energy: 6 };
/** Im Schlaf sinkt alles langsamer, und die Energie ist nach einer halben Stunde voll. */
export const ASLEEP = 0.35;
const SLEEP_PER_HOUR = 200;
const HOUR = 3600e3, LONGEST = 24 * 14;
/** So viele Streicheleinheiten zählen am Stück für Freundschaft und Erfahrung. Alle drei Minuten kommt eine dazu. */
const CUDDLES = 24, CUDDLES_PER_HOUR = 20;

/** Seit Version 4 kommen Felle nur noch aus der Fell-Box (boxes.js). Wer ein Fell schon gekauft hat, behält es. */

/** Ab so vielen Freundschaftspunkten gibt es das nächste Herz. */
export const HEARTS = [0, 40, 130, 280, 500];
/** Babys werden mit etwas Pflege groß. */
const GROWN = [[130, 1, 'Groß'], [40, 0.9, 'Kind'], [0, 0.8, 'Baby']];

export const NAMES = ['Mochi', 'Yuzu', 'Keks', 'Knödel', 'Pancho', 'Bruno', 'Waffel', 'Toffee', 'Schnuffel', 'Nugget', 'Pudding', 'Carlos', 'Krümel', 'Mango', 'Kiwi', 'Bärchen', 'Momo', 'Lotte', 'Rosi', 'Paul'];

const clamp = v => Math.max(0, Math.min(100, v));
/** Gibt es das in der Liste wirklich? Schützt auch vor Wörtern wie „constructor“, die jedes Objekt kennt. */
const known = (list, id) => typeof id === 'string' && Object.prototype.hasOwnProperty.call(list, id);
const pick = (list, rnd) => list[Math.floor(rnd() * list.length) % list.length];

export function cleanName(text, fallback = 'Capy') {
  const t = String(text ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069<>]/g, '').replace(/\s+/g, ' ').trim();
  return [...t].slice(0, 12).join('').trim() || fallback;
}

/** Spielername: zwei Wörter und eine Zahl, etwa „Flauschbohne 27“. Man kann ihn später ändern. */
const PLAYER_A = ['Flausch', 'Knuddel', 'Sonnen', 'Wiesen', 'Pfützen', 'Mampf', 'Kuschel', 'Wuschel', 'Bade', 'Schnuffel', 'Plüsch', 'Purzel', 'Glitzer', 'Moos', 'Kicher', 'Wolken'];
const PLAYER_B = ['bohne', 'nase', 'pfote', 'keks', 'knolle', 'blume', 'beere', 'nudel', 'socke', 'wolke', 'mütze', 'rübe', 'hummel', 'kugel', 'melone', 'feder'];
export function playerName(seed) { const r = seeded(`spieler ${seed}`); return `${pick(PLAYER_A, r)}${pick(PLAYER_B, r)} ${10 + Math.floor(r() * 90)}`; }
export function cleanPlayer(text, fallback) { const t = String(text ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069<>]/g, '').replace(/\s+/g, ' ').trim(); return [...t].slice(0, 18).join('').trim() || fallback; }

/** Heutiges Datum in der Zeitzone des Geräts. */
export function today(now) {
  const d = new Date(now), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function newCapy({ name, fur, genes }, now, rnd = Math.random) {
  const g = genes && cleanGenes(genes);
  return {
    id: `c${Math.floor(now).toString(36)}${Math.floor(rnd() * 1e6).toString(36)}`,
    name: cleanName(name), fur: known(FUR, fur) || (fur === 'eigen' && g) ? fur : 'klassisch', ...(g ? { genes: g } : {}), born: now, love: 0,
    fav: pick(Object.keys(FOOD).filter(id => !FOOD[id].drink), rnd), favKnown: false, trait: pick(TRAIT_IDS, rnd),
    food: 55, fun: 60, clean: 48, energy: 85, sleeping: false, cuddle: CUDDLES, told: {},
    outfit: {},
  };
}

export function newGame(now) {
  return {
    v: VERSION, t: now, started: now, rev: 0, savedAt: 0,
    coins: 100, xp: 0, level: 1,
    capys: [], active: null,
    pantry: { gras: 4, karotte: 2, melone: 2, yuzu: 1, apfel: 2 },
    wear: { yuzu: true }, furs: Object.fromEntries(FREE_FURS.map(f => [f, true])),
    places: { wiese: true }, place: 'wiese',
    player: playerName(now), best: { regen: 0, huepfer: 0, turm: 0, memo: 0 }, bestBy: {}, plays: 0,
    gift: '', streak: 0,
    sound: true, music: true, voice: true, buzz: true, notifyAsked: false, tips: TIP_START, tipStep: 0, seen: {},
    stats: blankStats(), sets: {}, boxes: blankBoxes(), unbox: null, q: null, w: null, earn: null, deals: {}, daily: null, boss: null, trips: [], finds: {}, cards: {},
    herd: [], bonds: {}, fed: null, nest: null, album: { v: Object.fromEntries(FREE_FURS.map(f => [f, true])), m: {} },
    quatsch: { got: {}, cur: null, next: now + 10 * 60e3 }, eggs: {}, trends: {},
    mp: blankMp(), inbox: [], notify: blankNotify(), insel: leereInseln(),
  };
}

/* ---------- Quatsch-Besuch ---------- */
export const QUATSCH_STAY = 25 * 60e3;
/** Schaut gerade jemand vorbei? Alle zwei bis fünf Stunden kommt ein Besuch und bleibt eine Weile. Noch nicht gesehene kommen zuerst. */
export function quatschTick(s, now) {
  const q = s.quatsch; if (q.cur && now > q.cur.until) { q.cur = null; q.next = Math.max(q.next, now + 60 * 60e3); return 'weg'; }
  if (q.cur || now < q.next) return null;
  const rnd = seeded(`quatsch ${Math.floor(now / 60e3)}`), fresh = QUATSCH_IDS.filter(id => !q.got[id]), list = fresh.length ? fresh : QUATSCH_IDS;
  q.cur = { id: pick(list, rnd), until: now + QUATSCH_STAY }; q.next = now + (2 + rnd() * 3) * 3600e3; return 'da';
}
/** Antippen: Der Besuch kommt ins Album. Beim ersten Mal gibt es mehr Münzen. */
export function catchQuatsch(s, now) {
  const q = s.quatsch; if (!q.cur || now > q.cur.until) return null; const id = q.cur.id, first = !q.got[id];
  q.got[id] = Math.min(999, (q.got[id] || 0) + 1); q.cur = null; const coins = first ? 40 : 10; s.coins += coins; return { id, first, coins };
}

export const active = s => s.capys.find(c => c.id === s.active) || s.capys[0] || null;
/** Alle Capybaras, zu Hause und auf der Weide. */
export const everyone = s => [...s.capys, ...(s.herd || [])];
/** Alle, auch wer gerade auf Reisen ist. Danach richtet sich, ob noch Platz ist. */
export const headcount = s => everyone(s).length + (s.trips?.length || 0);
export const find = (s, id) => everyone(s).find(c => c.id === id) || null;

/* ---------- Album ---------- */

/** Trägt ein Aussehen ins Album ein. Gibt true zurück, wenn es neu war. */
export function discover(s, c, now = s.t) {
  const g = looksOf(c), id = variantOf(g);
  if (id) { if (s.album.v[id]) return false; s.album.v[id] = true; return true; }
  const k = geneKey(g); if (s.album.m[k]) return false;
  s.album.m[k] = { n: mixName(g), t: now }; return true;
}

/* ---------- Freundschaft unter Capybaras ---------- */

/** Capybaras werden Freunde, wenn sie am selben Tag gefüttert werden. Ab so vielen Tagen sind sie gute Freunde. */
export const GOOD_FRIENDS = 3;
export const pairKey = (a, b) => [a, b].sort().join('|');
export const bond = (s, a, b) => s.bonds[pairKey(a, b)] || 0;
function fedToday(s, c) {
  const day = today(s.t); if (s.fed?.day !== day) s.fed = { day, ids: [] };
  if (s.fed.ids.includes(c.id)) return;
  for (const id of s.fed.ids) if (s.capys.some(x => x.id === id)) { const k = pairKey(id, c.id); s.bonds[k] = Math.min(99, (s.bonds[k] || 0) + 1); }
  s.fed.ids.push(c.id);
}

/** Lässt die Zeit bis jetzt vergehen, auch die, in der die App zu war. */
export function tick(s, now) {
  const hours = Math.min((now - s.t) / HOUR, LONGEST);
  s.t = now;
  if (!(hours > 0)) return;
  for (const c of s.capys) {
    const k = c.sleeping ? ASLEEP : 1;
    for (const id of ['food', 'fun', 'clean']) c[id] = clamp(c[id] - PER_HOUR[id] * k * hours);
    c.energy = clamp(c.energy + (c.sleeping ? SLEEP_PER_HOUR : -PER_HOUR.energy) * hours);
    c.cuddle = Math.min(CUDDLES, c.cuddle + CUDDLES_PER_HOUR * hours);
  }
}

/** Was fehlt dem Capybara gerade am meisten? null, wenn alles gut ist. */
/** Wie hoch ein Capy klingt: Babys höher, jedes Fell etwas anders. */
export function pitchOf(c) { const g = growth(c).scale, id = String(c.genes ? Object.values(c.genes).join('') : c.fur); let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 997; return (1.8 - g) * (0.94 + (h % 13) / 100); }

export function need(c, limit = 35) {
  if (c.sleeping) return null;
  const [id, v] = STATS.map(k => [k, c[k]]).sort((a, b) => a[1] - b[1])[0];
  return v < limit ? id : null;
}

export const mood = c => (c.food + c.fun + c.clean + c.energy) / 4;
export const hearts = c => HEARTS.filter(n => c.love >= n).length;
export function growth(c) { const [, scale, name] = GROWN.find(([n]) => c.love >= n); return { scale, name }; }

/* ---------- Erfahrung ---------- */

export const xpFor = level => 30 + (level - 1) * 20;
export const levelCoins = level => 20 + level * 5;

/** Gibt Erfahrung und liefert die neu erreichten Stufen mit ihrer Belohnung. */
export function addXp(s, n) {
  const ups = [];
  s.xp += n;
  while (s.xp >= xpFor(s.level)) {
    s.xp -= xpFor(s.level); s.level++;
    const coins = levelCoins(s.level); s.coins += coins;
    ups.push({ level: s.level, coins });
  }
  return ups;
}

/** Freundschaftspunkte. Meldet, ob das Capybara dadurch gewachsen ist. */
function love(c, n) {
  const before = growth(c).name; c.love = Math.min(9999, c.love + n); evolve(c);
  return growth(c).name !== before;
}

/** Zählt Pflege, solange das Capy noch keine Form hat. */
export const CARE_PER_DAY = 6;
export function care(s, c, kind) {
  if (c.form) return; const day = today(s.t); if (c.careDay?.day !== day) c.careDay = { day, n: {} };
  // Höchstens sechs je Art und Tag: Wer nur dauernd streichelt oder umzieht, bestimmt die Form nicht allein.
  if ((c.careDay.n[kind] || 0) >= CARE_PER_DAY) return; c.careDay.n[kind] = (c.careDay.n[kind] || 0) + 1;
  c.care ||= {}; c.care[kind] = Math.min(9999, (c.care[kind] || 0) + 1); evolve(c);
}
/** Ist es groß und genug gepflegt, entscheidet sich seine Form. evolved merkt sich die App, um es zu feiern. */
export function evolve(c) {
  if (c.form || growth(c).name !== 'Groß') return false; const total = CARE.reduce((a, k) => a + (c.care?.[k] || 0), 0); if (total < FORM_CARE) return false;
  c.form = formOf(c.care); c.evolved = true; return true;
}

/* ---------- Pflege ---------- */

export function feed(s, c, id) {
  const f = FOOD[id];
  if (!f || !(s.pantry[id] > 0)) return { ok: false, why: 'leer' };
  const full = c.food >= 96, rested = c.energy >= 97;
  if (f.drink ? full && rested : full) return { ok: false, why: 'satt' };
  s.pantry[id]--; if (!s.pantry[id]) delete s.pantry[id];
  const fav = c.fav === id;
  c.sleeping = false;
  c.food = clamp(c.food + f.fill); c.fun = clamp(c.fun + f.fun + (fav ? 12 : 0));
  c.energy = clamp(c.energy + f.wake); c.clean = clamp(c.clean - 1.5);
  const discovered = fav && !c.favKnown; if (fav) c.favKnown = true;
  fedToday(s, c); care(s, c, 'essen');
  const grew = love(c, fav ? 6 : 3), quests = [...track(s, 'feed', 1, s.t), ...(fav ? track(s, 'fav', 1, s.t) : [])];
  return { ok: true, fav, discovered, grew, ups: addXp(s, fav ? 6 : 4), quests };
}

/** Freundschaft und Erfahrung fürs Kuscheln, solange noch etwas davon übrig ist. */
function cuddle(s, c, kind) { if (c.cuddle < 1) return { grew: false, ups: [] }; c.cuddle--; care(s, c, kind); return { grew: love(c, eventNow(s.t)?.id === 'liebe' ? 2 : 1), ups: addXp(s, 1) }; }

/** Streicheln: ein Herz. Macht etwas Freude und stärkt die Freundschaft. */
export function pet(s, c) { c.fun = clamp(c.fun + 0.7); return { ...cuddle(s, c, 'kuscheln'), quests: track(s, 'pet', 1, s.t) }; }

/** Der Ball trifft das Capybara. */
export function bounce(s, c) {
  c.sleeping = false; c.fun = clamp(c.fun + 3); c.energy = clamp(c.energy - 0.4);
  return { ...cuddle(s, c, 'sport'), quests: track(s, 'ball', 1, s.t) };
}

/** Ein Teil des Schaums ist abgespült. amount = gewonnene Sauberkeit. */
export function rinse(s, c, amount) {
  const before = c.clean; c.sleeping = false; c.clean = clamp(c.clean + amount);
  if (before < 99 && c.clean >= 99) { c.clean = 100; care(s, c, 'baden'); return { done: true, grew: love(c, 5), ups: addXp(s, 10), quests: track(s, 'bath', 1, s.t) }; }
  return { done: false, grew: false, ups: [] };
}

export function sleep(s, c, on) {
  const was = c.sleeping; c.sleeping = on;
  if (was && !on && c.energy >= 95 && !c.rested) { c.rested = true; care(s, c, 'schlafen'); return { rested: true, grew: love(c, 4), ups: addXp(s, 8), quests: track(s, 'rest', 1, s.t) }; }
  if (on) c.rested = c.energy >= 95;
  return { rested: false, grew: false, ups: [] };
}

/* ---------- Laden ---------- */

const SHELF = {
  food: { list: FOOD, price: id => FOOD[id].price, has: () => false, give: (s, id) => { s.pantry[id] = Math.min(99, (s.pantry[id] || 0) + 1); } },
  wear: { list: WEAR, price: id => WEAR[id].price, has: (s, id) => !!s.wear[id], give: (s, id) => { s.wear[id] = true; } },
  place: { list: PLACES, price: id => PLACES[id].price, has: (s, id) => !!s.places[id], give: (s, id) => { s.places[id] = true; } },
};

export function buy(s, kind, id, deal = null) {
  const q = SHELF[kind];
  if (!q?.list[id]) return { ok: false, why: 'unbekannt' };
  if (q.has(s, id)) return { ok: false, why: 'schon da' };
  if (kind === 'food' && s.pantry[id] >= 99) return { ok: false, why: 'voll' };
  // Kostümteile gibt es nur im Tagesladen (mit dessen Preis) oder aus der Kostüm-Box.
  if (kind === 'wear' && deal === null) return { ok: false, why: 'laden' };
  const price = deal ?? q.price(id);
  if (s.coins < price) return { ok: false, why: 'münzen', missing: price - s.coins };
  s.coins -= price; q.give(s, id);
  return { ok: true, ups: addXp(s, kind === 'food' ? 0 : 5), quests: track(s, 'buy', 1, s.t) };
}

/** Kauft im Tagesladen. Der Preis kommt aus dem Laden von heute, nicht vom Gerät, das ihn zeigt. */
export function buyDeal(s, id, now) {
  const offer = stall(s, now).find(o => o.id === id); if (!offer) return { ok: false, why: 'weg' };
  const r = buy(s, 'wear', id, offer.price); if (r.ok) { const day = dayKey(now); s.deals = { [day]: [...(s.deals?.[day] || []), id] }; } return r;
}

/** Zieht ein Teil an, oder aus, wenn es schon getragen wird. */
export function dress(s, c, id) {
  const w = WEAR[id];
  if (!w || !s.wear[id]) return false;
  if (c.outfit[w.slot] === id) delete c.outfit[w.slot]; else { c.outfit[w.slot] = id; track(s, 'dress', 1, s.t); care(s, c, 'mode'); }
  return true;
}

/** Trägt das Capybara gerade ein komplettes Set? Beim ersten Mal zählt es für die Meilensteine. */
/** Stellt den Heldenbaukasten eines Capybaras um. Nur bekannte Teile werden übernommen. */
export function setHero(c, part, value) { c.hero = cleanHero({ ...c.hero, [part]: value }); return c.hero; }

export function checkSet(s, c) {
  const set = fullSet(c.outfit); if (!set) return null;
  const first = !s.sets[set.id]; if (first) { s.sets[set.id] = true; track(s, 'sets', 1, s.t); }
  return { ...set, first };
}

export const adoptPrice = s => { const n = headcount(s); return n >= MAX_CAPYS + MAX_HERD ? null : ADOPT_PRICE[Math.min(n, ADOPT_PRICE.length - 1)]; };

export function adopt(s, who, now, rnd = Math.random) {
  const price = adoptPrice(s);
  if (price === null) return { ok: false, why: 'voll' };
  if (s.coins < price) return { ok: false, why: 'münzen', missing: price - s.coins };
  if (!s.furs[who.fur]) return { ok: false, why: 'fell' };
  s.coins -= price;
  const c = newCapy(who, now, rnd), home = moveIn(s, c); if (home) s.active = c.id; discover(s, c, now);
  return { ok: true, capy: c, home, ups: addXp(s, everyone(s).length > 1 ? 20 : 0) };
}
/** Ein neues Capybara zieht ein: nach Hause, wenn Platz ist, sonst auf die Weide. */
export function moveIn(s, c) { if (s.capys.length < MAX_CAPYS) { s.capys.push(c); return true; } s.herd.push(c); return false; }

/** Schickt ein Capybara auf die große Weide. Eins bleibt immer zu Hause. */
export function toHerd(s, id) {
  const i = s.capys.findIndex(c => c.id === id); if (i < 0 || s.capys.length < 2 || s.herd.length >= MAX_HERD) return false;
  const [c] = s.capys.splice(i, 1); c.sleeping = false; s.herd.push(c); if (s.active === id) s.active = s.capys[0].id; return true;
}
/** Holt ein Capybara von der Weide nach Hause. swap: wer dafür auf die Weide geht, wenn zu Hause alles voll ist. */
export function fromHerd(s, id, swap = null) {
  const i = s.herd.findIndex(c => c.id === id); if (i < 0) return false;
  if (s.capys.length >= MAX_CAPYS) { if (!swap || !s.capys.some(c => c.id === swap)) return false; const j = s.capys.findIndex(c => c.id === swap), [out] = s.capys.splice(j, 1); out.sleeping = false; s.herd.push(out); }
  const [c] = s.herd.splice(s.herd.findIndex(x => x.id === id), 1);
  // Auf der Weide ging es dem Capybara gut: Es kommt satt, sauber und munter zurück.
  Object.assign(c, { food: Math.max(c.food, 80), fun: Math.max(c.fun, 80), clean: Math.max(c.clean, 80), energy: Math.max(c.energy, 80) });
  s.capys.push(c); s.active = c.id; return true;
}

/* ---------- Spiele und Geschenke ---------- */

export const PUZZLES = ['perlen', 'pfeile', 'aufraeumen', 'paare'];
export { PAY, DAILY_COINS, BOSS_COINS };

/** Das Tagesrätsel: einmal am Tag je Rätsel ein Extra. */
export const dailyOpen = (s, game, now = s.t) => PUZZLES.includes(game) && !(s.daily?.day === dayKey(now) && s.daily.done[game]);
function claimDaily(s, game, now) { const day = dayKey(now); if (!dailyOpen(s, game, now)) return 0; if (s.daily?.day !== day) s.daily = { day, done: {} }; s.daily.done[game] = true; return DAILY_COINS; }

/** Die Riesensocke der Woche. Wer sie sauber bekommt, kriegt einmal eine große Belohnung. */
export function bossOf(s, now = s.t) { const week = weekKey(now); if (s.boss?.week !== week) s.boss = { week, hp: SOCK_HP, max: SOCK_HP, done: false }; return s.boss; }
function bossHit(s, dmg, now) { const b = bossOf(s, now), before = b.hp; b.hp = Math.max(0, b.hp - Math.min(dmg, 2000)); if (before > 0 && !b.hp && !b.done) { b.done = true; return BOSS_COINS; } return 0; }

export const canPlay = c => c.energy >= 6;

/** Perlenbad: ein Tipp zum Start, dann einer alle vier geschafften Stufen. Tipps lassen sich ansparen. */
export const TIP_START = 1, TIP_EVERY = 4, TIP_MAX = 99;
/** Einen Tipp verbrauchen. Gibt false zurück, wenn keiner da ist. */
export function useTip(s) { if (!(s.tips > 0)) return false; s.tips--; return true; }

export function finishGame(s, c, game, score, bonus = 0, extra = {}) {
  score = Math.max(0, Math.floor(score) || 0); bonus = Math.max(0, Math.min(BONUS_MAX, Math.floor(bonus) || 0)) * GAME_FACTOR;
  if (PUZZLES.includes(game)) { bonus = 0; if (extra.daily) { bonus = claimDaily(s, game, s.t); score = 0; } }
  if (game === 'perlen' && (score > 0 || extra.daily) && ++s.tipStep >= TIP_EVERY) { s.tipStep = 0; s.tips = Math.min(TIP_MAX, s.tips + 1); extra.tip = true; }
  if (game === 'socke') bonus += bossHit(s, score, s.t);
  // Eierklau: bemalte Eier kommen ins Album, mehr nicht
  const eggs = []; if (game === 'eierklau') for (const id of (Array.isArray(extra.eggs) ? extra.eggs : []).slice(0, 60)) if (known(EGGS, id)) { if (!s.eggs[id]) eggs.push(id); s.eggs[id] = Math.min(999, (s.eggs[id] || 0) + 1); }
  const raw = roundPay(game, score) + bonus, coins = gameCoins(s, raw, s.t), less = coins < raw;
  const record = score > (s.best[game] || 0) && score > 0; if (record) { s.best[game] = score; s.bestBy[game] = c.name; }
  s.coins += coins; s.plays++;
  c.fun = clamp(c.fun + 18); c.energy = clamp(c.energy - 6); c.food = clamp(c.food - 3); c.clean = clamp(c.clean - 4);
  care(s, c, careOfGame(game));
  const quests = [...track(s, 'play', 1, s.t), ...track(s, 'gamecoins', coins, s.t), ...(record ? track(s, 'records', 1, s.t) : [])];
  return { coins, less, record, grew: love(c, 4), ups: addXp(s, 6 + Math.min(14, Math.floor(coins / GAME_FACTOR / 4))), quests, tip: !!extra.tip, eggs };
}

/* ---------- Partien mit Freunden ---------- */

/** So viele Partien merkt sich der Spielstand als ausgezahlt, und so viele Freunde stehen im Vergleich. */
const MP_KEEP = 400, MP_RIVALS = 60, MP_WHY = ['schon', 'kurz', 'aufgegeben', 'genug'];
/**
 * paid: schon ausgezahlte Partien, day und n: wie viele heute Münzen brachten, wins: je Spiel [gewonnen, unentschieden, verloren],
 * run: je Spiel [Siege in Folge, beste Serie], earned: verdiente Münzen, vs: je Freund (Anfang seines Schlüssels) dasselbe wie wins.
 */
const blankMp = () => ({ paid: [], day: '', n: {}, wins: {}, run: {}, earned: {}, vs: {} });
/** Trägt ein Ergebnis in die Statistik ein. `way`: 0 gewonnen, 1 unentschieden, 2 verloren. */
function tally(s, game, way, rival) {
  const { mp } = s; (mp.wins[game] ||= [0, 0, 0])[way]++; const run = mp.run[game] ||= [0, 0]; run[0] = way ? 0 : run[0] + 1; run[1] = Math.max(run[1], run[0]);
  if (typeof rival !== 'string' || !/^[0-9a-f]{16}/.test(rival)) return; const k = rival.slice(0, 16), own = mp.vs[k] || {}; (own[game] ||= [0, 0, 0])[way]++;
  // Wer zuletzt gespielt hat, steht hinten. Wird es zu voll, fällt vorn heraus, wer am längsten nicht dabei war.
  delete mp.vs[k]; mp.vs[k] = own; for (const old of Object.keys(mp.vs).slice(0, -MP_RIVALS)) delete mp.vs[old];
}
/**
 * Zahlt eine Partie mit Freunden aus, jede nur einmal. `res`: { id, game, n Spieler, place ab 0, draw, moves gespielte Züge,
 * quit hat selbst aufgegeben, forfeit endete durch Aufgabe, rival Schlüssel des Gegners, judged Antwort des Servers }.
 * Liefert { coins, why }. `why` ist leer, wenn es Münzen gab, sonst: schon, kurz, aufgegeben, genug, ungueltig, unbekannt.
 */
export function payMatch(s, res, now = s.t) {
  const { id, game, n, place, draw, rival, judged } = res, { mp } = s; if (!MP_GAMES.includes(game) || typeof id !== 'string' || !id) return { coins: 0, why: 'unbekannt' };
  if (mp.paid.includes(id)) return { coins: 0, why: 'schon' };
  const day = dayKey(now); if (mp.day !== day) { mp.day = day; mp.n = {}; }
  mp.paid.push(id); if (mp.paid.length > MP_KEEP) mp.paid.shift();
  // Der Server hat nachgerechnet und Falsches gefunden: Diese Partie zählt gar nicht.
  if (judged?.ok === false && judged.why === 'geschummelt') return { coins: 0, why: 'ungueltig' };
  const { coins, why } = mpCoins(res);
  // Ein Spiel für zwei, das gleich wieder abgebrochen wurde, zählt auch nicht für die Statistik.
  if (!(isDuel(game) && why === 'kurz')) tally(s, game, draw ? 1 : place === 0 ? 0 : 2, n === 2 ? rival : null);
  if (why) return { coins: 0, why }; if ((mp.n[game] || 0) >= MP_DAY[game]) return { coins: 0, why: 'genug' };
  // Hat der Server entschieden, gilt sein Betrag, aber nie mehr als der eigene.
  const said = judged?.ok === true && Number.isFinite(judged.coins) ? Math.max(0, Math.min(coins, Math.floor(judged.coins))) : coins;
  if (!said) return { coins: 0, why: MP_WHY.includes(judged?.why) ? judged.why : '' };
  mp.n[game] = (mp.n[game] || 0) + 1; mp.earned[game] = (mp.earned[game] || 0) + said; s.coins += said; return { coins: said, why: '' };
}
/** Die eigene Statistik für ein Spiel. */
export function mpStats(s, game) {
  const [won, drawn, lost] = s.mp.wins[game] || [0, 0, 0], [streak, best] = s.mp.run[game] || [0, 0]; return { won, drawn, lost, played: won + drawn + lost, streak, best, coins: s.mp.earned[game] || 0 };
}
/** Der direkte Vergleich mit einem Freund: alle Partien zu zweit zusammen und je Spiel, jeweils [gewonnen, unentschieden, verloren]. */
export function mpAgainst(s, pk) {
  const own = s.mp.vs[String(pk).slice(0, 16)] || {}, games = Object.fromEntries(MP_GAMES.filter(g => own[g]).map(g => [g, [...own[g]]])); return { all: [0, 1, 2].map(i => Object.values(games).reduce((a, w) => a + w[i], 0)), games };
}
/** Prüft, was von den Partien gespeichert war. Ältere Spielstände kennen Serien, Verdienst und Vergleich noch nicht. */
function cleanMp(raw) {
  const mp = raw && typeof raw === 'object' ? raw : {}, s = blankMp(), count = (v, most = 1e6) => Math.floor(num(v, 0, 0, most)), three = v => [0, 1, 2].map(i => count(v[i]));
  s.paid = (Array.isArray(mp.paid) ? mp.paid : []).filter(x => typeof x === 'string' && x.length < 80).slice(-MP_KEEP); s.day = typeof mp.day === 'string' ? mp.day.slice(0, 10) : '';
  for (const g of MP_GAMES) {
    if (count(mp.n?.[g])) s.n[g] = count(mp.n[g]); if (Array.isArray(mp.wins?.[g])) s.wins[g] = three(mp.wins[g]); if (count(mp.earned?.[g], 1e9)) s.earned[g] = count(mp.earned[g], 1e9);
    if (Array.isArray(mp.run?.[g])) { const [a, b] = mp.run[g].map(v => count(v)); s.run[g] = [a || 0, Math.max(a || 0, b || 0)]; }
  }
  for (const [k, v] of Object.entries(mp.vs && typeof mp.vs === 'object' ? mp.vs : {}).filter(([k, v]) => /^[0-9a-f]{16}$/.test(k) && v && typeof v === 'object').slice(-MP_RIVALS)) { const own = {}; for (const g of MP_GAMES) if (Array.isArray(v[g])) own[g] = three(v[g]); if (Object.keys(own).length) s.vs[k] = own; }
  return s;
}

export const giftReady = (s, now) => s.gift !== today(now);

export function openGift(s, now, rnd = Math.random) {
  if (!giftReady(s, now)) return null;
  s.streak = s.gift === today(now - 24 * HOUR) ? s.streak + 1 : 1; s.gift = today(now);
  const coins = 20 + Math.min(s.streak, 7) * 10; s.coins += coins;
  const id = pick(['melone', 'beere', 'yuzu', 'muffin', 'eis', 'ananas', 'saft', 'torte'], rnd);
  s.pantry[id] = Math.min(99, (s.pantry[id] || 0) + 1);
  return { coins, food: id, streak: s.streak };
}

/* ---------- Geschenke unter Freunden ---------- */

/** Kleidung, die jeder von Anfang an hat. Sie lässt sich nicht verschenken. */
export const isBasic = id => id === 'yuzu';

/** Gibt Essen aus der Speisekammer her. Kleidung aus dem eigenen Schrank lässt sich seit Version 4 nicht mehr verschenken. */
export function giveAway(s, kind, id) {
  if (kind !== 'food' || !known(FOOD, id) || !(s.pantry[id] > 0)) return false;
  s.pantry[id]--; if (!s.pantry[id]) delete s.pantry[id]; return true;
}
/** Nur Normales und Seltenes darf verschenkt werden, sonst ließen sich Boxen und Laden mit Freunden umgehen. */
export const giftable = id => known(WEAR, id) && !isBasic(id) && TIERS[WEAR[id].tier]?.gift !== false;
/** Was man heute für Freunde kaufen kann: normale und seltene Teile aus dem heutigen Laden, zum vollen Preis. */
export const giftShop = now => stall(null, now).filter(o => giftable(o.id)).map(o => ({ id: o.id, tier: o.tier, price: o.full }));
/** Bezahlt ein Kleidungsgeschenk aus dem heutigen Laden. Es landet nicht im eigenen Schrank. */
export function payGift(s, id, now) {
  const o = giftShop(now).find(x => x.id === id); if (!o) return { ok: false, why: 'weg' };
  if (s.coins < o.price) return { ok: false, why: 'münzen', missing: o.price - s.coins };
  s.coins -= o.price; return { ok: true, price: o.price };
}
/** Bekommt etwas. Was schon da ist, wird zu wenigen Münzen, damit nichts doppelt im Schrank liegt.
 *  null, wenn diese Version das Geschenk noch nicht kennt oder es nicht verschenkt werden darf. */
export function receive(s, kind, id) {
  const list = { food: FOOD, wear: WEAR }[kind]; if (!list || !known(list, id) || (kind === 'wear' && !giftable(id))) return null;
  const full = kind === 'food' ? s.pantry[id] >= 99 : !!s.wear[id], coins = full ? Math.ceil(list[id].price / 4) : 0;
  if (full) s.coins += coins; else SHELF[kind].give(s, id); return { coins };
}

/* ---------- Laden eines gespeicherten Spiels ---------- */

const num = (v, d, lo = 0, hi = 1e9) => typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d;
const flags = (v, list, base) => ({ ...base, ...Object.fromEntries(Object.keys(v && typeof v === 'object' ? v : {}).filter(k => known(list, k) && v[k]).map(k => [k, true])) });

/** Prüft einen gespeicherten Stand und ergänzt, was fehlt. null, wenn er nicht zu retten ist. */
export function restore(raw, now) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.capys)) return null;
  const base = newGame(now), s = { ...base };
  s.t = num(raw.t, now, 0, now); s.started = num(raw.started, now, 0, now); s.rev = num(raw.rev, 0); s.savedAt = num(raw.savedAt, 0, 0, now);
  s.coins = Math.floor(num(raw.coins, base.coins)); s.level = Math.floor(num(raw.level, 1, 1, 999)); s.xp = num(raw.xp, 0, 0, xpFor(s.level) - 1);
  s.pantry = {}; for (const [k, n] of Object.entries(raw.pantry || {})) if (known(FOOD, k) && num(n, 0) >= 1) s.pantry[k] = Math.floor(num(n, 0, 0, 99));
  s.wear = flags(raw.wear, WEAR, base.wear); s.furs = flags(raw.furs, FUR, base.furs); s.places = flags(raw.places, PLACES, base.places);
  s.place = known(s.places, raw.place) ? raw.place : 'wiese';
  // Rekorde aller Spiele, auch der neuen. Bei Rätseln ist es die erreichte Stufe.
  for (const k of new Set([...Object.keys(s.best), ...Object.keys(PAY)])) { const v = Math.floor(num(raw.best?.[k], 0)); if (v > 0 || k in s.best) s.best[k] = v; }
  // Wer welchen Rekord hält. Ältere Spielstände kennen das noch nicht.
  s.bestBy = {}; for (const k of Object.keys(s.best)) if (s.best[k] > 0 && typeof raw.bestBy?.[k] === 'string') s.bestBy[k] = cleanName(raw.bestBy[k]);
  s.player = cleanPlayer(raw.player, playerName(s.started));
  s.trends = cleanTrends(raw.trends);
  s.mp = cleanMp(raw.mp); s.insel = putzInseln(raw.insel, now);
  s.inbox = cleanInbox(raw.inbox, now); s.notify = cleanNotify(raw.notify);
  s.eggs = {}; for (const [id, n] of Object.entries(raw.eggs || {})) if (known(EGGS, id) && num(n, 0) >= 1) s.eggs[id] = Math.floor(num(n, 1, 1, 999));
  // Quatsch-Besuch: gesammelte und der gerade da ist
  const rq = raw.quatsch && typeof raw.quatsch === 'object' ? raw.quatsch : {}; s.quatsch = { got: {}, cur: null, next: num(rq.next, now + 5 * 60e3, 0, now + 6 * 3600e3) };
  for (const [id, n] of Object.entries(rq.got || {})) if (known(QUATSCH, id) && num(n, 0) >= 1) s.quatsch.got[id] = Math.floor(num(n, 1, 1, 999));
  if (rq.cur && known(QUATSCH, rq.cur.id)) s.quatsch.cur = { id: rq.cur.id, until: num(rq.cur.until, 0, 0, now + QUATSCH_STAY) };
  s.plays = num(raw.plays, 0); s.gift = typeof raw.gift === 'string' ? raw.gift : ''; s.streak = Math.floor(num(raw.streak, 0));
  s.sound = raw.sound !== false; s.music = raw.music !== false; s.voice = raw.voice !== false; s.buzz = raw.buzz !== false; s.notifyAsked = raw.notifyAsked === true;
  // Perlenbad-Tipps: angespart, alle TIP_EVERY geschafften Stufen kommt einer dazu
  s.tips = 'tips' in raw ? Math.max(0, Math.min(TIP_MAX, Math.floor(num(raw.tips, 0)))) : TIP_START; s.tipStep = Math.max(0, Math.min(TIP_EVERY - 1, Math.floor(num(raw.tipStep, 0))));
  s.seen = Object.fromEntries(Object.entries(raw.seen && typeof raw.seen === 'object' ? raw.seen : {}).filter(([, v]) => v === true));
  // Ab Version 2: Zähler, fertige Sets, Aufgaben, Münzen aus Spielen. Alte Stände haben davon nichts und fangen bei null an.
  s.stats = blankStats(); for (const k of STAT_KEYS) s.stats[k] = Math.floor(num(raw.stats?.[k], 0));
  if (!(raw.v >= 2)) s.stats.play = Math.floor(num(raw.plays, 0));
  s.sets = flags(raw.sets, SETS, {});
  // Ab Version 4: Boxen. Ein Ergebnis, das noch nicht angesehen wurde, bleibt erhalten.
  s.boxes = cleanBoxes(raw.boxes); s.unbox = cleanUnbox(raw.unbox);
  const day = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
  s.q = raw.q && day(raw.q.day) && Array.isArray(raw.q.list) ? { day: raw.q.day, list: raw.q.list.filter(x => x && typeof x.id === 'string').slice(0, 3).map(x => ({ id: x.id, n: Math.floor(num(x.n, 0)), got: x.got === true })) } : null;
  if (s.q && !s.q.list.every(x => known(QUESTS, x.id))) s.q = null;
  s.w = raw.w && day(raw.w.week) ? { week: raw.w.week, n: Math.floor(num(raw.w.n, 0, 0, 99)), got: raw.w.got === true } : null;
  s.daily = raw.daily && day(raw.daily.day) && raw.daily.done && typeof raw.daily.done === 'object' ? { day: raw.daily.day, done: Object.fromEntries(PUZZLES.filter(g => raw.daily.done[g] === true).map(g => [g, true])) } : null;
  s.boss = raw.boss && day(raw.boss.week) ? { week: raw.boss.week, hp: Math.floor(num(raw.boss.hp, SOCK_HP, 0, SOCK_HP)), max: SOCK_HP, done: raw.boss.done === true } : null;
  s.earn = raw.earn && day(raw.earn.day) ? { day: raw.earn.day, coins: num(raw.earn.coins, 0) } : null;
  s.deals = {}; for (const [k, v] of Object.entries(raw.deals || {})) if (day(k) && Array.isArray(v)) s.deals[k] = v.filter(id => known(WEAR, id));
  const ids = new Set();
  // Ab Version 3: Capys auf Reisen. Sie werden genauso geprüft wie alle anderen.
  const away = (Array.isArray(raw.trips) ? raw.trips : []).filter(t => t && known(DESTS, t.dest) && t.capy && typeof t.capy === 'object').slice(0, 3);
  const listed = [...raw.capys, ...(Array.isArray(raw.herd) ? raw.herd : [])].filter(c => c && typeof c === 'object').slice(0, MAX_CAPYS + MAX_HERD - away.length);
  const all = [...listed, ...away.map(t => t.capy)].map((c, i) => {
    const n = newCapy({ name: c.name, fur: c.fur, genes: c.genes }, num(c.born, now, 0, now));
    n.id = typeof c.id === 'string' && c.id && !ids.has(c.id) ? c.id : `${n.id}${i}`; ids.add(n.id);
    if (c.fur === 'eigen' && !n.genes) n.fur = 'klassisch';
    for (const k of STATS) n[k] = num(c[k], n[k], 0, 100);
    n.love = num(c.love, 0, 0, 9999); n.cuddle = num(c.cuddle, CUDDLES, 0, CUDDLES); n.sleeping = c.sleeping === true; n.rested = c.rested === true; n.told = cleanTold(c.told);
    if (known(FOOD, c.fav)) n.fav = c.fav; n.favKnown = c.favKnown === true; n.trait = traitOf(c);
    for (const [slot, id] of Object.entries(c.outfit || {})) if (known(WEAR, id) && WEAR[id].slot === slot && s.wear[id]) n.outfit[slot] = id;
    if (c.hero) n.hero = cleanHero(c.hero);
    if (known(FORMS, c.form)) n.form = c.form; else { n.care = {}; for (const k of CARE) if (c.care?.[k] > 0) n.care[k] = Math.floor(num(c.care[k], 0, 0, 9999)); }
    if (n.form && c.evolved === true) n.evolved = true;
    if (!n.form && c.careDay && day(c.careDay.day)) n.careDay = { day: c.careDay.day, n: Object.fromEntries(CARE.filter(k => c.careDay.n?.[k] > 0).map(k => [k, Math.floor(num(c.careDay.n[k], 0, 0, CARE_PER_DAY))])) };
    return n;
  });
  // Niemand geht verloren: Wer zu Hause keinen Platz hat, grast auf der Weide.
  const home = Math.min(MAX_CAPYS, raw.capys.filter(c => c && typeof c === 'object').length || 1), gone = all.splice(listed.length);
  s.capys = all.slice(0, home); s.herd = all.slice(home);
  s.trips = away.map((t, i) => { const start = num(t.start, now, 0, now), end = num(t.end, start, start, start + 24 * HOUR); return { capy: gone[i], dest: t.dest, start, end }; });
  for (const [k, n] of Object.entries(raw.finds || {})) if (known(FINDS, k) && n > 0) s.finds[k] = Math.floor(num(n, 0, 0, 999));
  for (const [k, n] of Object.entries(raw.cards || {})) if (known(DESTS, k) && n > 0) s.cards[k] = Math.floor(num(n, 0, 0, 9999));
  if (!s.capys.length) return null;
  s.active = s.capys.some(c => c.id === raw.active) ? raw.active : s.capys[0].id;
  // Ab Version 3: Freundschaften, Nest, Album.
  for (const [k, n] of Object.entries(raw.bonds || {})) { const [a, b] = k.split('|'); if (ids.has(a) && ids.has(b) && a !== b) s.bonds[pairKey(a, b)] = Math.floor(num(n, 0, 0, 99)); }
  s.fed = raw.fed && day(raw.fed.day) && Array.isArray(raw.fed.ids) ? { day: raw.fed.day, ids: raw.fed.ids.filter(id => ids.has(id)) } : null;
  const nest = raw.nest, g = nest && cleanGenes(nest.genes);
  s.nest = g && ids.has(nest.a) && ids.has(nest.b) ? { a: nest.a, b: nest.b, genes: g, mutation: typeof nest.mutation === 'string' ? nest.mutation : null, ready: num(nest.ready, now, 0, now + 864e5), started: num(nest.started, now, 0, now) } : null;
  for (const id of Object.keys(raw.album?.v || {})) if (known(VARIANTS, id) && raw.album.v[id] === true) s.album.v[id] = true;
  for (const [k, m] of Object.entries(raw.album?.m || {})) { const [b, p, e, x] = k.split('.'), gg = cleanGenes({ b, p, e, x }); if (gg && geneKey(gg) === k && m && typeof m === 'object') s.album.m[k] = { n: mixName(gg), t: num(m.t, now, 0, now) }; }
  for (const id of Object.keys(s.furs)) s.album.v[id] = true;
  for (const c of everyone(s)) discover(s, c, now);
  s.v = VERSION; questsFor(s, now);
  return s;
}
