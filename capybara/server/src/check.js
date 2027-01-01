// Prüft alles, was von draußen kommt. Zu lang, zu viel oder falsch geformt wird abgelehnt.

import { Nope } from './web.js';

export const DAY = 24 * 3600e3, OLD = 2 * 3600e3;
const CTRL = /[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069]/;
export const isHex = (v, n) => typeof v === 'string' && v.length === n && /^[0-9a-f]+$/.test(v);
/** Gleich lange Texte vergleichen, ohne durch die Dauer zu verraten, wie viel stimmt. */
export function same(a, b) { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; }
const text = (v, most, what) => { if (typeof v !== 'string' || !v.trim() || [...v].length > most || CTRL.test(v)) throw new Nope(400, `${what} fehlt oder ist zu lang.`); return v; };
const word = (v, what) => { if (typeof v !== 'string' || !/^[a-z]{1,20}$/.test(v)) throw new Nope(400, `${what} stimmt nicht.`); return v; };

/** Dieselbe Regel wie im Freundebuch der App: 3 bis 16 Zeichen, nur Buchstaben, Zahlen, Punkt, Strich, Unterstrich. */
export function goodName(name) { return typeof name === 'string' && name.length < 40 && [...name].length >= 3 && [...name].length <= 16 && /^[a-z0-9äöüß][a-z0-9äöüß._-]*$/i.test(name); }

/** Der Plan: höchstens 60 Mitteilungen in den nächsten 14 Tagen, die früheste zuerst. Was schon vorbei ist, fällt weg. */
export function cleanPlan(raw, now) {
  if (!Array.isArray(raw) || raw.length > 60) throw new Nope(400, 'Der Plan fehlt oder ist zu lang.');
  return raw.map(p => {
    if (!Number.isFinite(p?.at) || p.at > now + 14 * DAY) throw new Nope(400, 'Eine Uhrzeit im Plan stimmt nicht.');
    return { at: Math.round(p.at), kind: word(p.kind, 'Die Art'), tag: text(p.tag, 80, 'Das Kennzeichen'), title: text(p.title, 40, 'Der Titel'), body: text(p.body, 160, 'Der Text'), go: p.go ? text(p.go, 80, 'Das Ziel') : '' };
  }).filter(p => p.at > now - OLD).sort((a, b) => a.at - b.at);
}

export function cleanQuiet(q) {
  const hour = v => Number.isInteger(v) && v >= 0 && v < 24; if (!q || typeof q !== 'object' || typeof q.on !== 'boolean' || !hour(q.from) || !hour(q.to) || typeof q.tz !== 'string' || q.tz.length > 60) throw new Nope(400, 'Die Ruhezeit stimmt nicht.');
  try { hourIn(q.tz, 0); } catch { throw new Nope(400, 'Diese Zeitzone gibt es nicht.'); } return { on: q.on, from: q.from, to: q.to, tz: q.tz };
}
const hourIn = (tz, now) => Number(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hourCycle: 'h23' }).format(now));
/** Ist auf dem Gerät gerade Ruhezeit? Sie darf über Mitternacht gehen. Gleiche Uhrzeiten heißen: keine. */
export function quietAt(q, now) { if (!q?.on || q.from === q.to) return false; const h = hourIn(q.tz, now); return q.from < q.to ? h >= q.from && h < q.to : h >= q.from || h < q.to; }

export function cleanOff(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || Object.keys(raw).length > 30) throw new Nope(400, 'Die Liste der abgeschalteten Arten stimmt nicht.');
  return Object.fromEntries(Object.entries(raw).filter(([, v]) => v === true).map(([k]) => [word(k, 'Die Art'), true]));
}

/** Die Spiele mit Freunden, so wie sie in einer Mitteilung heißen. */
export const GAMES = { ttt: 'Capy Tic-Tac-Toe', aergern: 'Capy ärgere dich nicht', schach: 'Capy-Schach', memory: 'Capy-Memory', vier: 'Capy-Viererreihe', schiffe: 'Capy-Schiffe versenken', dame: 'Capy-Dame', wiese: 'Capy-Wiesenklau' };
/** Baut den Text für einen Stups. Der Absender liefert nur seinen Namen, nie eigene Worte. */
export function pokeNote({ kind, name, game }) {
  if (!goodName(name)) throw new Nope(400, 'Der Name geht nicht.'); const tag = `${kind}:${name.toLowerCase()}`;
  const known = typeof game === 'string' && Object.hasOwn(GAMES, game); if ((kind === 'einladung' || kind === 'zug') && !known) throw new Nope(400, 'Dieses Spiel gibt es nicht.');
  if (kind === 'einladung') return { title: 'Spielanfrage', body: `${name} möchte mit dir ${GAMES[game]} spielen!`, kind, tag, go: 'spiele', game };
  if (kind === 'zusage') return { title: 'Es geht los!', body: `${name} ist dabei! Euer Spiel geht los.`, kind, tag, go: 'spiele', ...(known ? { game } : {}) };
  // Je Gegner und Spiel eine Mitteilung. Eine neue ersetzt die alte, statt sich darüber zu stapeln.
  if (kind === 'zug') return { title: 'Du bist dran!', body: `${name} hat gezogen. Du bist dran bei ${GAMES[game]}!`, kind, tag: `${tag}:${game}`, go: 'spiele', game };
  if (kind === 'post') return { title: 'Neue Post', body: `Neue Post von ${name}`, kind, tag, go: 'freunde' };
  if (kind === 'freund') return { title: 'Freundschaftsanfrage', body: `${name} möchte dein Freund sein!`, kind, tag, go: 'freunde' };
  throw new Nope(400, 'Diese Art gibt es nicht.');
}
