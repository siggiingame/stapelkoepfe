// Spielstand und Spielregeln, ganz ohne Oberfläche.

import { FOOD } from './food.js';
import { WEAR } from './wear.js';
import { FUR } from './capy.js';
import { PLACES } from './rooms.js';
import { TIERS, SETS, fullSet } from './sets.js';
import { blankStats, STAT_KEYS, QUESTS, track, gameCoins, canBuy, eventNow, questsFor, stall, dayKey } from './econ.js';
export { track };

/** Version 2: neue Preise, Sets, Aufgaben und Tagesladen. Ältere Stände werden beim Laden übernommen. */
export const VERSION = 2;
export const MAX_CAPYS = 6;
/** Preis für das erste, zweite, dritte … Capybara. */
export const ADOPT_PRICE = [0, 50, 150, 300, 500, 800];
export const STATS = ['food', 'fun', 'clean', 'energy'];

/** So viel sinkt ein Wert pro Stunde. Es passiert nie etwas Schlimmes, die Capybaras werden nur unzufrieden. */
const PER_HOUR = { food: 7, fun: 8, clean: 5, energy: 6 };
/** Im Schlaf sinkt alles langsamer, und die Energie ist nach einer halben Stunde voll. */
const ASLEEP = 0.35, SLEEP_PER_HOUR = 200;
const HOUR = 3600e3, LONGEST = 24 * 14;
/** So viele Streicheleinheiten zählen am Stück für Freundschaft und Erfahrung. Alle drei Minuten kommt eine dazu. */
const CUDDLES = 24, CUDDLES_PER_HOUR = 20;

/** Fellfarben, die von Anfang an zur Auswahl stehen. Der Rest wird gekauft. */
export const FREE_FURS = ['klassisch', 'honig', 'schoko', 'vanille', 'nebel'];
export const FUR_PRICE = { erdbeer: 360, minze: 360, himmel: 360, lavendel: 360, panda: 600, melone: 750, galaxie: 1200 };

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

/** Heutiges Datum in der Zeitzone des Geräts. */
export function today(now) {
  const d = new Date(now), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function newCapy({ name, fur }, now, rnd = Math.random) {
  return {
    id: `c${Math.floor(now).toString(36)}${Math.floor(rnd() * 1e6).toString(36)}`,
    name: cleanName(name), fur: known(FUR, fur) ? fur : 'klassisch', born: now, love: 0,
    fav: pick(Object.keys(FOOD).filter(id => !FOOD[id].drink), rnd), favKnown: false,
    food: 55, fun: 60, clean: 48, energy: 85, sleeping: false, cuddle: CUDDLES,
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
    best: { regen: 0, huepfer: 0, turm: 0, memo: 0 }, plays: 0,
    gift: '', streak: 0,
    sound: true, music: true, seen: {},
    stats: blankStats(), sets: {}, q: null, w: null, earn: null, deals: {},
  };
}

export const active = s => s.capys.find(c => c.id === s.active) || s.capys[0] || null;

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
  const before = growth(c).name; c.love = Math.min(9999, c.love + n);
  return growth(c).name !== before;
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
  const grew = love(c, fav ? 6 : 3), quests = [...track(s, 'feed', 1, s.t), ...(fav ? track(s, 'fav', 1, s.t) : [])];
  return { ok: true, fav, discovered, grew, ups: addXp(s, fav ? 6 : 4), quests };
}

/** Freundschaft und Erfahrung fürs Kuscheln, solange noch etwas davon übrig ist. */
function cuddle(s, c) { if (c.cuddle < 1) return { grew: false, ups: [] }; c.cuddle--; return { grew: love(c, eventNow(s.t)?.id === 'liebe' ? 2 : 1), ups: addXp(s, 1) }; }

/** Streicheln: ein Herz. Macht etwas Freude und stärkt die Freundschaft. */
export function pet(s, c) { c.fun = clamp(c.fun + 0.7); return { ...cuddle(s, c), quests: track(s, 'pet', 1, s.t) }; }

/** Der Ball trifft das Capybara. */
export function bounce(s, c) {
  c.sleeping = false; c.fun = clamp(c.fun + 3); c.energy = clamp(c.energy - 0.4);
  return { ...cuddle(s, c), quests: track(s, 'ball', 1, s.t) };
}

/** Ein Teil des Schaums ist abgespült. amount = gewonnene Sauberkeit. */
export function rinse(s, c, amount) {
  const before = c.clean; c.sleeping = false; c.clean = clamp(c.clean + amount);
  if (before < 99 && c.clean >= 99) { c.clean = 100; return { done: true, grew: love(c, 5), ups: addXp(s, 10), quests: track(s, 'bath', 1, s.t) }; }
  return { done: false, grew: false, ups: [] };
}

export function sleep(s, c, on) {
  const was = c.sleeping; c.sleeping = on;
  if (was && !on && c.energy >= 95 && !c.rested) { c.rested = true; return { rested: true, grew: love(c, 4), ups: addXp(s, 8), quests: track(s, 'rest', 1, s.t) }; }
  if (on) c.rested = c.energy >= 95;
  return { rested: false, grew: false, ups: [] };
}

/* ---------- Laden ---------- */

const SHELF = {
  food: { list: FOOD, price: id => FOOD[id].price, has: () => false, give: (s, id) => { s.pantry[id] = Math.min(99, (s.pantry[id] || 0) + 1); } },
  wear: { list: WEAR, price: id => WEAR[id].price, has: (s, id) => !!s.wear[id], give: (s, id) => { s.wear[id] = true; } },
  fur: { list: FUR, price: id => FUR_PRICE[id] ?? 0, has: (s, id) => !!s.furs[id], give: (s, id) => { s.furs[id] = true; } },
  place: { list: PLACES, price: id => PLACES[id].price, has: (s, id) => !!s.places[id], give: (s, id) => { s.places[id] = true; } },
};

export function buy(s, kind, id, deal = null) {
  const q = SHELF[kind];
  if (!q?.list[id]) return { ok: false, why: 'unbekannt' };
  if (q.has(s, id)) return { ok: false, why: 'schon da' };
  if (kind === 'food' && s.pantry[id] >= 99) return { ok: false, why: 'voll' };
  if (kind === 'wear' && !canBuy(s, id)) return { ok: false, why: 'gesperrt' };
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
  if (c.outfit[w.slot] === id) delete c.outfit[w.slot]; else { c.outfit[w.slot] = id; track(s, 'dress', 1, s.t); }
  return true;
}

/** Trägt das Capybara gerade ein komplettes Set? Beim ersten Mal zählt es für die Meilensteine. */
export function checkSet(s, c) {
  const set = fullSet(c.outfit); if (!set) return null;
  const first = !s.sets[set.id]; if (first) { s.sets[set.id] = true; track(s, 'sets', 1, s.t); }
  return { ...set, first };
}

export const adoptPrice = s => ADOPT_PRICE[s.capys.length] ?? null;

export function adopt(s, who, now, rnd = Math.random) {
  const price = adoptPrice(s);
  if (price === null) return { ok: false, why: 'voll' };
  if (s.coins < price) return { ok: false, why: 'münzen', missing: price - s.coins };
  if (!s.furs[who.fur]) return { ok: false, why: 'fell' };
  s.coins -= price;
  const c = newCapy(who, now, rnd); s.capys.push(c); s.active = c.id;
  return { ok: true, capy: c, ups: addXp(s, s.capys.length > 1 ? 20 : 0) };
}

/* ---------- Spiele und Geschenke ---------- */

/** So viele Münzen bringt ein Ergebnis. */
export const PAY = {
  regen: n => Math.round(n * 0.5),
  huepfer: n => Math.round(n / 5),
  turm: n => n * 2,
  memo: n => n * 2,
};

export const canPlay = c => c.energy >= 6;

export function finishGame(s, c, game, score, bonus = 0) {
  score = Math.max(0, Math.floor(score) || 0);
  const raw = Math.min(200, Math.max(score > 0 ? 3 : 0, PAY[game](score)) + bonus), coins = gameCoins(s, raw, s.t), less = coins < raw;
  const record = score > (s.best[game] || 0) && score > 0; if (record) s.best[game] = score;
  s.coins += coins; s.plays++;
  c.fun = clamp(c.fun + 18); c.energy = clamp(c.energy - 6); c.food = clamp(c.food - 3); c.clean = clamp(c.clean - 4);
  const quests = [...track(s, 'play', 1, s.t), ...track(s, 'gamecoins', coins, s.t), ...(record ? track(s, 'records', 1, s.t) : [])];
  return { coins, less, record, grew: love(c, 4), ups: addXp(s, 6 + Math.min(14, Math.floor(coins / 4))), quests };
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

/** Gibt etwas her. kind: 'food' aus der Speisekammer oder 'wear' aus dem Schrank. */
export function giveAway(s, kind, id) {
  if (kind === 'food') { if (!known(FOOD, id) || !(s.pantry[id] > 0)) return false; s.pantry[id]--; if (!s.pantry[id]) delete s.pantry[id]; return true; }
  if (kind !== 'wear' || !known(WEAR, id) || !s.wear[id] || !giftable(id)) return false;
  const { slot } = WEAR[id]; delete s.wear[id]; for (const c of s.capys) if (c.outfit[slot] === id) delete c.outfit[slot]; return true;
}
/** Episches und Legendäres bleibt beim Besitzer, sonst ließen sich die Preise mit Freunden umgehen. */
export const giftable = id => known(WEAR, id) && !isBasic(id) && TIERS[WEAR[id].tier]?.gift !== false;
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
  for (const k of Object.keys(s.best)) s.best = { ...s.best, [k]: Math.floor(num(raw.best?.[k], 0)) };
  s.plays = num(raw.plays, 0); s.gift = typeof raw.gift === 'string' ? raw.gift : ''; s.streak = Math.floor(num(raw.streak, 0));
  s.sound = raw.sound !== false; s.music = raw.music !== false;
  s.seen = Object.fromEntries(Object.entries(raw.seen && typeof raw.seen === 'object' ? raw.seen : {}).filter(([, v]) => v === true));
  // Ab Version 2: Zähler, fertige Sets, Aufgaben, Münzen aus Spielen. Alte Stände haben davon nichts und fangen bei null an.
  s.stats = blankStats(); for (const k of STAT_KEYS) s.stats[k] = Math.floor(num(raw.stats?.[k], 0));
  if (!(raw.v >= 2)) s.stats.play = Math.floor(num(raw.plays, 0));
  s.sets = flags(raw.sets, SETS, {});
  const day = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
  s.q = raw.q && day(raw.q.day) && Array.isArray(raw.q.list) ? { day: raw.q.day, list: raw.q.list.filter(x => x && typeof x.id === 'string').slice(0, 3).map(x => ({ id: x.id, n: Math.floor(num(x.n, 0)), got: x.got === true })) } : null;
  if (s.q && !s.q.list.every(x => known(QUESTS, x.id))) s.q = null;
  s.w = raw.w && day(raw.w.week) ? { week: raw.w.week, n: Math.floor(num(raw.w.n, 0, 0, 99)), got: raw.w.got === true } : null;
  s.earn = raw.earn && day(raw.earn.day) ? { day: raw.earn.day, coins: num(raw.earn.coins, 0) } : null;
  s.deals = {}; for (const [k, v] of Object.entries(raw.deals || {})) if (day(k) && Array.isArray(v)) s.deals[k] = v.filter(id => known(WEAR, id));
  const ids = new Set();
  s.capys = raw.capys.filter(c => c && typeof c === 'object').slice(0, MAX_CAPYS).map((c, i) => {
    const n = newCapy({ name: c.name, fur: c.fur }, num(c.born, now, 0, now));
    n.id = typeof c.id === 'string' && c.id && !ids.has(c.id) ? c.id : `${n.id}${i}`; ids.add(n.id);
    for (const k of STATS) n[k] = num(c[k], n[k], 0, 100);
    n.love = num(c.love, 0, 0, 9999); n.cuddle = num(c.cuddle, CUDDLES, 0, CUDDLES); n.sleeping = c.sleeping === true; n.rested = c.rested === true;
    if (known(FOOD, c.fav)) n.fav = c.fav; n.favKnown = c.favKnown === true;
    for (const [slot, id] of Object.entries(c.outfit || {})) if (known(WEAR, id) && WEAR[id].slot === slot && s.wear[id]) n.outfit[slot] = id;
    return n;
  });
  if (!s.capys.length) return null;
  s.active = ids.has(raw.active) ? raw.active : s.capys[0].id;
  s.v = VERSION; questsFor(s, now);
  return s;
}
