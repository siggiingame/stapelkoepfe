// Alle Belohnungen aus Spielen an einer Stelle. Wer etwas ändern will, ändert es nur hier.

/** So oft wird die Grundbelohnung eines Minispiels ausgezahlt. 1 = wie früher, 2 = doppelt. */
export const GAME_FACTOR = 2;

/** Grundbelohnung je Minispiel: aus den Punkten werden Münzen. Dazu kommt noch GAME_FACTOR. */
export const PAY = {
  regen: n => Math.round(n * 0.5),
  huepfer: n => Math.round(n / 5),
  turm: n => n * 2,
  memo: n => n * 2,
  plumps: n => Math.round(n / 6),
  kroko: n => Math.round(n / 5),
  kiste: n => Math.round(n / 14), // Kombis bringen viele Punkte
  werkstatt: n => Math.round(n / 10),
  modenschau: n => n * 3,
  socke: n => Math.round(n / 10),
  // Rätsel: Die Zahl ist die geschaffte Stufe. Nicht geschafft bringt nichts.
  perlen: n => n ? 8 + Math.min(20, Math.floor(n / 2)) : 0,
  pfeile: n => n ? 8 + Math.min(20, Math.floor(n / 2)) : 0,
  aufraeumen: n => n ? 8 + Math.min(20, Math.floor(n / 2)) : 0,
  paare: n => n ? 8 + Math.min(20, Math.floor(n / 2)) : 0,
  // Seit den Trends
  eierklau: n => Math.round(n * 0.6),
  therme: n => Math.round(n / 6),
  posen: n => n * 3,
  wald: n => n * 4,
};
/** Grenzen und Extras vor der Verdopplung: höchstens und mindestens je Runde, Sammel-Extras, Tagesrätsel, Riesensocke. */
export const ROUND_MAX = 200, ROUND_MIN = 3, BONUS_MAX = 40;
export const DAILY_COINS = 40 * GAME_FACTOR, BOSS_COINS = 150 * GAME_FACTOR;
/** Grundbelohnung einer Runde, schon mit Faktor. */
export const roundPay = (game, score) => Math.min(ROUND_MAX, Math.max(score > 0 ? ROUND_MIN : 0, PAY[game](score))) * GAME_FACTOR;
/** Pro Tag gibt es bis zur ersten Grenze alles, danach die Hälfte, dann ein Fünftel und zuletzt fast nichts mehr. */
export const GAME_SOFT = [[1200, 0.05], [900, 0.2], [500, 0.5], [0, 1]].map(([edge, k]) => [edge * GAME_FACTOR, k]);

/* ---------- Mit Freunden ---------- */

/** Endgültige Beträge. Hier gilt GAME_FACTOR nicht. Die Liste geht vom ersten bis zum letzten Platz. */
export const MP_PAY = {
  aergern: { 2: [300, 100], 3: [300, 150, 100], 4: [300, 150, 100, 50] },
  ttt: { 2: [50, 10], draw: 25 },
};
/** Ab so vielen Zügen zählt eine Partie, wenn jemand aufgibt. Vorher gibt es für niemanden etwas. */
export const MP_LEAST = { aergern: 40, ttt: 4 };
/** So viele Partien am Tag bringen Münzen. Weiterspielen geht immer. */
export const MP_DAY = { aergern: 12, ttt: 40 };
