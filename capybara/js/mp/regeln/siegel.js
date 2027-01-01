// Versiegelte Werte. Ein Gerät legt für jeden Platz eine Prüfsumme auf den Tisch, ohne den Wert zu verraten.
// Beim Aufdecken zeigt es Wert und Salz dazu. Passt beides nicht zur Prüfsumme, ist es geschummelt.
// Das Salz kommt aus dem Geheimnis des Geräts und ist für jeden Platz ein anderes. So lässt sich nichts durchprobieren.

import { sha } from '../sha.js';

export const LEN = 32;
export const salt = (h, i) => sha(`${h}|salz|${i}`).slice(0, LEN);
const lock = (i, v, s) => sha(`${i}|${v}|${s}`).slice(0, LEN);
/** Alle Prüfsummen hintereinander, für die Werte 0, 1, 2 … */
export const locks = (h, values) => values.map((v, i) => lock(i, v, salt(h, i))).join('');
/** Passt ein aufgedeckter Wert zu seiner Prüfsumme? */
export const opens = (all, i, v, s) => all.slice(i * LEN, (i + 1) * LEN) === lock(i, v, s);
export const isLocks = (text, n) => text.length === n * LEN && /^[0-9a-f]+$/.test(text);
/** Eine geheime Reihenfolge der Zahlen 0 bis n - 1. */
export const shuffle = (h, n) => Array.from({ length: n }, (_, i) => [sha(`${h}|misch|${i}`), i]).sort((a, b) => a[0] < b[0] ? -1 : 1).map(x => x[1]);
