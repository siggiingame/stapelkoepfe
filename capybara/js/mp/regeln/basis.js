// Was alle neuen Spiele für zwei gemeinsam haben: Grundstand, Aufgeben, Rangfolge und Remis-Angebote.

/** Der Stand am Anfang. `real` zählt echte Züge, ohne Würfel, Antworten der Geräte und Remis-Fragen. */
export const base = first => ({ n: 2, turn: first % 2, ply: 0, real: 0, over: false, draw: false, winner: -1, why: '', out: [], ev: [] });
/** Wer aufgibt oder zu lange weg ist, verliert. */
export function leave(st, seat) { if (st.over || st.out.includes(seat)) return; st.out.push(seat); st.winner = 1 - seat; st.over = true; st.why = 'aufgabe'; if (st.offer >= 0) st.offer = -1; }
/** Plätze vom ersten bis zum letzten. */
export const ranking = st => st.winner < 0 ? [0, 1] : [st.winner, 1 - st.winner];
/** Eine Kopie, auf der man einen Zug ausprobieren kann. */
export const copy = st => JSON.parse(JSON.stringify(st));
export const int = (v, most) => Number.isInteger(v) && v >= 0 && v < most;

/* ---------- Remis ---------- */

/** Besondere Züge: Remis anbieten, annehmen, ablehnen, fordern. */
export const ASK = 30001, YES = 30002, NO = 30003, CLAIM = 30004;
export const special = m => Number.isInteger(m) && m >= ASK && m <= CLAIM;
export const offers = () => ({ offer: -1, asked: [-1, -1] });
/** Anbieten darf, wer dran ist, und danach erst wieder nach fünf eigenen Zügen. */
export const mayAsk = st => !st.over && st.offer < 0 && st.real >= 2 && (st.asked[st.turn] < 0 || st.real - st.asked[st.turn] >= 10);
/** Führt Anbieten, Annehmen und Ablehnen aus. Solange ein Angebot offen ist, ist der andere mit der Antwort dran. */
export function talk(st, seat, m) {
  if (m === ASK) { if (!mayAsk(st)) return false; st.offer = seat; st.asked[seat] = st.real; st.turn = 1 - seat; st.ev = [{ k: 'frage', seat }]; }
  else if (st.offer !== 1 - seat) return false;
  else if (m === YES) { st.offer = -1; st.over = st.draw = true; st.why = 'einig'; st.ev = [{ k: 'einig', seat }]; }
  else if (m === NO) { st.turn = st.offer; st.offer = -1; st.ev = [{ k: 'nein', seat }]; }
  else return false; st.ply++; return true;
}
/** Merkt sich eine Stellung und sagt, wie oft sie schon da war. Nach unumkehrbaren Zügen fängt die Liste neu an. */
export function seenBefore(st, key, fresh) { if (fresh) st.reps = {}; return st.reps[key] = (st.reps[key] || 0) + 1; }
