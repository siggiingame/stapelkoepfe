// Der Stand einer Capy-Insel. Ohne Oberfläche, damit sich alles prüfen lässt.
//
// Zwei Geräte ändern dieselbe Insel, auch ohne Internet. Darum besteht ein Stand nur aus zwei Sorten von Einträgen,
// die sich immer zusammenführen lassen: l = „der neueste Wert gilt“ (Schlüssel: [Wert, Zeit]) und
// c = Zähler, die jeder nur für sich selbst erhöht (Spieler: { Schlüssel: Zahl }). Gezählt wird die Summe.

export const MAX_INSELN = 4;
const KEY = /^[\w:.+\-äöüß]{1,48}$/i, ID = /^[0-9a-f]{32}$/, WHO = /^[0-9a-f]{12}$/, LANG = 1500, VIELE = 3000;
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const zahl = (v, max = 1e9) => Number.isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0;
const hex = n => Array.from(globalThis.crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');

export const leer = () => ({ l: {}, c: {} });
export const get = (st, k) => st.l[k]?.[0] ?? null;
export function set(st, k, v, now = Date.now()) { st.l[k] = [v, Math.max(now, (st.l[k]?.[1] || 0) + 1)]; }
export function add(st, wer, k, n = 1) { const c = st.c[wer] ??= {}; c[k] = (c[k] || 0) + n; }
export function sum(st, k) { let n = 0; for (const c of Object.values(st.c)) n += c[k] || 0; return n; }

/** Vorräte: was dazukam minus was verbraucht wurde. */
export const hat = (st, i) => Math.max(0, sum(st, `+${i}`) - sum(st, `-${i}`));
export const gib = (st, wer, i, n = 1) => add(st, wer, `+${i}`, n);
export const nimm = (st, wer, i, n = 1) => add(st, wer, `-${i}`, n);
export const reicht = (st, kosten) => Object.entries(kosten).every(([i, n]) => hat(st, i) >= n);
export function zahle(st, wer, kosten) { if (!reicht(st, kosten)) return false; for (const [i, n] of Object.entries(kosten)) nimm(st, wer, i, n); return true; }

const klein = v => { try { return JSON.stringify(v).length <= LANG; } catch { return false; } };
/** Prüft einen Stand, egal ob vom Gerät oder aus dem Netz. */
export function putz(raw, now = Date.now()) {
  const st = leer(); let n = 0; const top = now + 15 * 60e3;
  for (const [k, e] of Object.entries(obj(raw?.l))) if (n < VIELE && KEY.test(k) && Array.isArray(e) && e.length === 2 && Number.isFinite(e[1]) && e[1] > 0 && klein(e[0])) { st.l[k] = [e[0], Math.min(top, e[1])]; n++; }
  for (const [w, c] of Object.entries(obj(raw?.c)).slice(0, 6)) if (WHO.test(w)) { const q = st.c[w] = {}; for (const [k, v] of Object.entries(obj(c))) if (n < VIELE && KEY.test(k) && zahl(v)) { q[k] = zahl(v); n++; } }
  return st;
}
/** Führt b in a ein. Liefert die Schlüssel, die sich dadurch geändert haben. Reihenfolge und Wiederholung sind egal. */
export function misch(a, b) {
  const neu = new Set();
  for (const [k, e] of Object.entries(b.l)) { const o = a.l[k]; if (!o || e[1] > o[1] || (e[1] === o[1] && JSON.stringify(e[0]) > JSON.stringify(o[0]))) { if (JSON.stringify(o?.[0]) !== JSON.stringify(e[0])) neu.add(k); a.l[k] = e; } }
  for (const [w, c] of Object.entries(b.c)) { const o = a.c[w] ??= {}; for (const [k, v] of Object.entries(c)) if (v > (o[k] || 0)) { o[k] = v; neu.add(k); } }
  return neu;
}

/* ---------- Alle Inseln eines Spielers ---------- */

export const leereInseln = () => ({ v: 1, ich: hex(6), aktiv: null, liste: {}, geholt: {}, tag: null });
export function neueInsel(alle, name, now = Date.now()) {
  if (Object.keys(alle.liste).length >= MAX_INSELN) return null; const id = hex(16), st = leer();
  alle.liste[id] = { key: hex(32), st }; alle.aktiv = id; set(st, 'name', putzName(name), now); set(st, 'seit', now, now); schlafBis(st, now, 9); set(st, 'chef', alle.ich, now); return id;
}
/** Nimmt eine Einladung an: Die Insel kommt dazu, die eigene bleibt. */
export function fremdeInsel(alle, { id, key, name }, von, now = Date.now()) {
  if (!ID.test(id) || !/^[0-9a-f]{64}$/.test(key)) return null; if (!alle.liste[id]) { if (Object.keys(alle.liste).length >= MAX_INSELN) return null; alle.liste[id] = { key, st: leer(), von, warte: 1 }; alle.liste[id].name = putzName(name); } alle.aktiv = id; return id;
}
export const putzName = t => [...String(t ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069<>]/g, '').replace(/\s+/g, ' ').trim()].slice(0, 20).join('').trim() || 'Herzinsel';

export function putzInseln(raw, now = Date.now()) {
  const s = leereInseln(); if (!raw || typeof raw !== 'object') return s; if (WHO.test(raw.ich)) s.ich = raw.ich;
  for (const [id, i] of Object.entries(obj(raw.liste)).slice(0, MAX_INSELN)) if (ID.test(id) && /^[0-9a-f]{64}$/.test(i?.key)) s.liste[id] = { key: i.key, st: putz(i.st, now), ...(Array.isArray(i.ort) && i.ort.length === 3 && typeof i.ort[0] === 'string' && Number.isFinite(i.ort[1]) && Number.isFinite(i.ort[2]) ? { ort: i.ort } : {}), ...(/^[0-9a-f]{64}$/.test(i.von) ? { von: i.von } : {}), ...(i.warte === 1 ? { warte: 1 } : {}) };
  s.aktiv = s.liste[raw.aktiv] ? raw.aktiv : Object.keys(s.liste)[0] || null;
  for (const [k, v] of Object.entries(obj(raw.geholt))) if (v === 1 && k.length < 100) s.geholt[k] = 1;
  if (raw.tag && typeof raw.tag.tag === 'string') s.tag = { tag: raw.tag.tag.slice(0, 10), muenzen: zahl(raw.tag.muenzen), n: Object.fromEntries(Object.entries(obj(raw.tag.n)).filter(([k, v]) => KEY.test(k) && zahl(v)).slice(0, 200)) };
  return s;
}
/** Zähler, die jeden Tag neu anfangen, zum Beispiel Geschenke an Bewohner. */
export function heute(alle, tag) { if (alle.tag?.tag !== tag) alle.tag = { tag, muenzen: 0, n: {} }; return alle.tag; }

/* ---------- Zeit und Wetter ---------- */

/** Ein Inseltag dauert 24 Minuten. Beide Spieler sehen dieselbe Uhr, weil sie aus der echten Zeit entsteht. */
export const TAG = 24 * 60e3;
export const uhr = (st, now = Date.now()) => ((now + (get(st, 'zeit') || 0)) % TAG) / TAG * 24;
export const tagNr = (st, now = Date.now()) => Math.floor((now + (get(st, 'zeit') || 0)) / TAG);
/** Schlafen: Die Uhr springt auf sieben Uhr morgens. */
export function schlafBis(st, now = Date.now(), ziel = 7) { const jetzt = uhr(st, now), vor = ((ziel - jetzt + 24) % 24) / 24 * TAG; set(st, 'zeit', ((get(st, 'zeit') || 0) + Math.round(vor)) % (TAG * 1e5), now); }
export function wuerfel(text) { let h = 2166136261; for (const ch of String(text)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }
/** Das Wetter wechselt alle acht Minuten: sonne, wind, regen und im Winter schnee. */
export function wetter(now = Date.now()) { const r = wuerfel(`w${Math.floor(now / 480e3)}`), m = new Date(now).getMonth(), winter = m === 11 || m < 2; return r < 0.56 ? 'sonne' : r < 0.74 ? 'wind' : winter && r > 0.82 ? 'schnee' : 'regen'; }

/* ---------- Freundschaft ---------- */

export const STUFEN = [0, 10, 25, 45, 70, 100, 135, 175, 220, 270];
export const punkte = (st, wer) => sum(st, `f:${wer}`);
export const stufe = (st, wer) => STUFEN.filter(n => punkte(st, wer) >= n).length;
/** Gemeinsame Herzen der beiden Inselpartner. */
export const HERZEN = [0, 20, 50, 95, 155, 230, 320, 430, 560, 720];
export const herzStufe = st => HERZEN.filter(n => sum(st, 'herz') >= n).length;
