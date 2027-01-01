// Alle Spiele mit Freunden auf einen Blick: Name, Vorschaubild, Münzen und je Spiel eine kleine bebilderte Anleitung.
// Die Anleitung gibt es vor der Partie und mittendrin. Die Bilder kommen aus denselben Zeichnungen wie die Bretter.

import { h, ico, sheet } from '../ui.js';
import * as T from '../thumbs.js';
import { INK, P, E, R, ink, line, flat, at, inside } from '../pen.js';
import { drawCapy } from '../capy.js';
import { SEATS, THUMB, mark, stone, pawn, die } from './art.js';
import { RULES } from './rules.js';
import { mpPay, MP_LEAST } from '../rewards.js';
import * as schach from './bretter/schach.js';
import * as memory from './bretter/memory.js';
import * as vier from './bretter/vier.js';
import * as schiffe from './bretter/schiffe.js';
import * as dame from './bretter/dame.js';
import * as wiese from './bretter/wiese.js';

/** Die sechs Spiele für zwei: je Spiel { Brett, thumb }. Die beiden älteren haben ihr Feld in board.js. */
export const BOARDS = { schach, memory, vier, schiffe, dame, wiese };

/** Alle Spiele in der Reihenfolge der Auswahl. `tease` steht auf der Karte, solange man noch nicht gespielt hat. */
export const MODES = {
  schach: { who: '2 Freunde', tease: 'Setz den König matt!', how: 'Zieht abwechselnd und bringt den König des anderen in die Falle. Es gelten alle echten Schachregeln.' },
  memory: { who: '2 Freunde', tease: 'Wer merkt sich mehr?', how: 'Deckt abwechselnd zwei Karten auf. Wer ein Paar findet, behält es und ist gleich noch einmal dran.' },
  vier: { who: '2 Freunde', tease: 'Vier in eine Reihe!', how: 'Lasst abwechselnd Capys in die Spalten fallen. Wer zuerst vier in einer Reihe hat, gewinnt.' },
  schiffe: { who: '2 Freunde', tease: 'Finde die Flotte!', how: 'Versteck deine fünf Schiffe. Finde die Schiffe auf der anderen Seite, bevor deine gefunden werden.' },
  dame: { who: '2 Freunde', tease: 'Spring und schnapp zu!', how: 'Spring über die Steine des anderen und schnapp sie dir. Wer nicht mehr ziehen kann, verliert.' },
  wiese: { who: '2 Freunde', tease: 'Klau dir die Wiesen!', how: 'Setzt abwechselnd Zäune. Wer eine Wiese schließt, bekommt sie und ist gleich noch einmal dran.' },
  aergern: { who: '2 bis 4 Freunde', tease: '2 bis 4 Freunde', how: 'Bring deine vier Capys einmal um den Teich und ab ins warme Bad. Mit einer Sechs geht es aus dem Haus. Triffst du ein anderes Capy, muss es zurück nach Hause.', pay: 'Platz 1 bis 4: 300, 150, 100 und 50 Münzen. Zu zweit: 300 und 100.' },
  ttt: { who: '2 Freunde', tease: '2 Freunde', how: 'Drei gleiche Capys in einer Reihe gewinnen. Eins trägt eine Orange, das andere eine Quietscheente.' },
};
for (const [id, m] of Object.entries(MODES)) { m.name = RULES[id].name; m.thumb = BOARDS[id]?.thumb || THUMB[id]; }

/** Was es zu gewinnen gibt. */
export function payTable(t) {
  if (MODES[t].pay) return h('p', { class: 'note payline' }, ico('coin'), h('span', { text: MODES[t].pay }));
  const cell = (cls, name, n) => h('div', { class: cls }, h('span', { text: name }), h('b', {}, ico('coin'), String(n)));
  return h('div', { class: 'paytable', role: 'group', 'aria-label': 'Münzen' }, cell('won', 'Sieg', mpPay(t, 2, 0)), cell('even', 'Remis', mpPay(t, 2, 0, true)), cell('lost', 'Niederlage', mpPay(t, 2, 1)));
}

/* ---------- Bausteine für die kleinen Bilder. Der Nullpunkt ist die Mitte. ---------- */

const PW = 108, PH = 84, LIGHT = '#fff6e5', DARK = '#e3bd86', GO = '#7fd06b', NO = '#ff8a97', GOLD = '#ffd23f';
const ME = { fur: 'klassisch', outfit: {} }, YOU = { fur: 'honig', outfit: {} }, PINK = { fur: 'erdbeer', outfit: {} }, HAPPY = { eyes: 'happy', open: 0.5 };
const art = paint => T.canvas(PW, PH, (c, w, hh) => { c.translate(w / 2, hh / 2); paint(c); });
/** Ein Ausschnitt eines karierten Bretts. */
function tiles(c, cols, rows, z, odd = 0, light = LIGHT, dark = DARK) {
  const x0 = -cols * z / 2, y0 = -rows * z / 2, box = R(x0 - 3, y0 - 3, cols * z + 6, rows * z + 6, 8); flat(c, box, dark);
  inside(c, box, () => { for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { c.fillStyle = (x + y + odd) % 2 ? dark : light; c.fillRect(x0 + x * z - (x ? 0 : 3), y0 + y * z - (y ? 0 : 3), z + (x ? 0 : 3) + (x === cols - 1 ? 3 : 0), z + (y ? 0 : 3) + (y === rows - 1 ? 3 : 0)); } }); line(c, box, 3);
}
/** Ein Pfeil mit Rand. `bend` biegt ihn. */
function arrow(c, x1, y1, x2, y2, col = GO, bend = 0) {
  const mx = (x1 + x2) / 2 + (y2 - y1) * bend, my = (y1 + y2) / 2 - (x2 - x1) * bend, a = Math.atan2(y2 - my, x2 - mx), way = P(`M${x1} ${y1} Q${mx} ${my} ${x2 - Math.cos(a) * 5} ${y2 - Math.sin(a) * 5}`), tip = P('M8 0 L-5 -8 Q-2 0 -5 8Z');
  line(c, way, 8.5); at(c, x2, y2, () => ink(c, tip, col, 5), a); line(c, way, 4, col); at(c, x2, y2, () => flat(c, tip, col), a);
}
const dot = (c, x, y, col = GO, r = 5) => ink(c, E(x, y, r), col, 2.2);
/** Ein Spielstein mit dem Zeichen seines Platzes. Damen tragen eine Krone. */
const chip = (c, x, y, seat, r = 12, king) => at(c, x, y, () => {
  const S = SEATS[seat], rim = E(0, r * 0.3, r, r * 0.84); ink(c, rim, S.dark, 2.6); ink(c, E(0, 0, r, r * 0.84), S.col, 2.6); ink(c, E(0, 0, r * 0.66, r * 0.54), S.pale, 0); mark(c, seat, r / 21); if (king) at(c, 0, -r * 0.62, () => ink(c, P('M-10 3 L-12 -9 L-5 -4 L0 -13 L5 -4 L12 -9 L10 3 Q0 6 -10 3Z'), GOLD, 2.4), 0, r / 15);
});
const capy = (c, x, y, z, look = ME, pose = {}) => at(c, x, y, () => drawCapy(c, look, { eyes: 'open', open: 0.3, ...pose }), 0, z);
const star = (c, x, y, s = 1) => at(c, x, y, () => ink(c, P('M0 -11 L3.2 -3.6 L11 -3 L5 2.2 L7 10 L0 5.8 L-7 10 L-5 2.2 L-11 -3 L-3.2 -3.6Z'), GOLD, 2.4), 0, s);
const warn = (c, x, y) => at(c, x, y, () => { ink(c, E(0, 0, 10), GOLD, 2.8); line(c, 'M0 -5 V1', 3.6); flat(c, E(0, 5.4, 1.9), INK); });

/* ---------- Schach ---------- */

const GAIT = [
  [6, 'König', 'Ein Feld in jede Richtung. Pass gut auf ihn auf!'], [5, 'Dame', 'So weit sie will, gerade und schräg.'], [4, 'Turm', 'So weit er will, aber nur gerade.'],
  [3, 'Läufer', 'So weit er will, aber nur schräg.'], [2, 'Springer', 'Zwei Felder und eins zur Seite. Er darf über andere hinweg.'], [1, 'Bauer', 'Ein Feld nach vorn, beim ersten Mal auch zwei. Er schlägt schräg (rote Punkte).'],
];
const STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]], DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], JUMP = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]], far = list => list.flatMap(([x, y]) => [[x, y], [x * 2, y * 2]]);
/** Wohin eine Figur aus der Mitte von fünf mal fünf Feldern darf. */
const REACH = { 6: [...STRAIGHT, ...DIAG], 5: far([...STRAIGHT, ...DIAG]), 4: far(STRAIGHT), 3: far(DIAG), 2: JUMP, 1: [[0, -1], [0, -2]] };
const figure = (c, x, y, id, white, size, pose) => at(c, x, y, () => schach.figur?.(c, id, white, size, pose));
const gait = id => T.canvas(66, 66, (c, w) => {
  const z = (w - 8) / 5; c.translate(w / 2, w / 2); tiles(c, 5, 5, z, 1); ink(c, E(0, 0, z * 0.4), SEATS[0].col, 2.2); mark(c, 0, 0.32); for (const [x, y] of REACH[id]) dot(c, x * z, y * z, GO, z * 0.25); if (id === 1) for (const x of [-1, 1]) dot(c, x * z, -z, NO, z * 0.25);
});
const gaits = () => h('ul', { class: 'gaits' }, GAIT.map(([id, name, text]) => h('li', {}, T.canvas(66, 66, (c, w) => figure(c, w / 2, w * 0.6, id, true, w * 0.86)), h('p', {}, h('b', { text: name }), text), gait(id))));

/* ---------- Memory, Viererreihe, Schiffe, Wiesen ---------- */

/** Eine Karte. Mit `fn` liegt sie offen, sonst zeigt sie den Rücken. */
const card = (c, x, y, w, fn, tilt = 0) => at(c, x, y, () => { ink(c, R(-w / 2, -w * 0.62, w, w * 1.24, w * 0.2), fn ? '#fffaf0' : SEATS[2].col, 3); if (fn) return inside(c, R(-w / 2 + 1.5, -w * 0.62 + 1.5, w - 3, w * 1.24 - 3, w * 0.16), fn); line(c, R(-w / 2 + 4, -w * 0.62 + 4, w - 8, w * 1.24 - 8, w * 0.12), 1.8, SEATS[2].pale); ink(c, E(0, 0, w * 0.26), SEATS[2].pale, 2.2); mark(c, 0, w / 58); }, tilt);
const face = (look, z = 0.105) => c => capy(c, 0, z * 262, z, look, HAPPY);
/** Ein Stück der Viererreihe, von unten nach oben. `o` und `b` sind Steine, der Punkt ist leer. */
function rack(c, rows, hot = [], z = 19) {
  const n = rows[0].length, x0 = -(n - 1) * z / 2, y0 = (rows.length - 1) * z / 2; ink(c, R(x0 - z * 0.68, -y0 - z * 0.68, (n - 1) * z + z * 1.36, 2 * y0 + z * 1.36, 9), '#8ec9f0', 3);
  rows.forEach((row, r) => [...row].forEach((ch, i) => at(c, x0 + i * z, y0 - r * z, () => { const seat = 'ob'.indexOf(ch); if (hot.some(([a, b]) => a === i && b === r)) flat(c, E(0, 0, z * 0.6), '#fff1a6'); ink(c, E(0, 0, z * 0.42), seat < 0 ? '#e4f4ff' : SEATS[seat].col, 2.2); if (seat >= 0) mark(c, seat, z / 46); })));
}
const sea = (c, fn) => { const q = R(-51, -39, 102, 78, 12); flat(c, q, '#7fdce6'); inside(c, q, () => { for (let i = 1; i < 5; i++) line(c, `M${-51 + i * 20.4} -40 V40`, 1.6, '#b9eef3'); for (let i = 1; i < 4; i++) line(c, `M-52 ${-39 + i * 19.5} H52`, 1.6, '#b9eef3'); fn(); }); line(c, q, 3); };
const ship = (c, x, y, nr, size, up, mood) => at(c, x, y, () => schiffe.schiff?.(c, nr, size, up, mood));
const splash = (c, x, y) => { ink(c, E(x, y, 6.6), '#e6fbff', 2.2, '#2b8aa3'); flat(c, E(x - 1.6, y - 1.8, 2), '#fff'); };
const hit = (c, x, y) => at(c, x, y, () => { ink(c, E(0, 0, 8), '#ff6b5e', 2.4); line(c, 'M-3 -3 L3 3 M3 -3 L-3 3', 2.8, '#fff'); });
/** Ein Stück Wiese mit vier mal drei Pfosten. `fences`: [Spalte, Reihe, senkrecht, Platz], `own`: [Spalte, Reihe, Platz]. */
function meadow(c, fences, own = []) {
  const z = 28, X = i => (i - 1.5) * z, Y = i => (i - 1) * z + 1; ink(c, R(-52, -40, 104, 81, 14), '#a3e27d', 3); for (const [x, y, seat] of own) { flat(c, R(X(x) + 1, Y(y) + 1, z - 2, z - 2, 3), SEATS[seat].pale); at(c, X(x) + z / 2, Y(y) + z / 2, () => mark(c, seat, 0.68)); }
  for (const [x, y, up, seat] of fences) { const d = `M${X(x)} ${Y(y)} L${X(x + (up ? 0 : 1))} ${Y(y + (up ? 1 : 0))}`; line(c, d, 8.5); line(c, d, 4.4, SEATS[seat].col); } for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) ink(c, R(X(x) - 3.8, Y(y) - 7, 7.6, 12.5, 3), '#d9a066', 2.3);
}

/* ---------- Die Anleitungen ---------- */

const GUIDE = {
  schach: { top: gaits, steps: [
    [c => { tiles(c, 4, 3, 25, 1); dot(c, -12.5, -25); dot(c, -12.5, 0); figure(c, -12.5, 23, 1, true, 30); figure(c, 37.5, -25, 1, false, 30); }, 'Tipp auf eine Figur. Du siehst dann, wohin sie darf. Tipp auf ein Feld, und sie zieht dorthin.'],
    [c => { tiles(c, 4, 3, 25, 1); arrow(c, -24, 14, 22, -12, NO); figure(c, -36, 20, 3, true, 34); figure(c, 37, -18, 6, false, 38, { eyes: 'wide', mouth: 'o' }); }, 'Schach heißt: Der König wird angegriffen. Dann muss er sofort in Sicherheit.'],
    [c => { tiles(c, 4, 3, 25, 1); figure(c, 37, -20, 6, false, 38, { eyes: 'closed', mouth: 'sad', brow: -1 }); figure(c, -37, -20, 4, true, 34); figure(c, 11, 8, 5, true, 40, HAPPY); }, 'Schachmatt: Der König kann nirgends mehr hin. Damit ist die Partie gewonnen.'],
    [c => { tiles(c, 4, 3, 25, 1); figure(c, -36.5, 24, 6, true, 34); figure(c, 37.5, 24, 4, true, 32); arrow(c, -36, 0, 11, 8, GO, 0.36); arrow(c, 37, 4, -11, 20, SEATS[0].col, -0.02); }, 'Rochade: König und Turm ziehen zusammen, wenn beide noch nie gezogen haben und der Weg frei ist. Tipp auf den König und dann zwei Felder weiter.'],
    [c => { figure(c, -32, 6, 1, true, 52); arrow(c, -12, 6, 4, 6); figure(c, 31, 4, 5, true, 60, HAPPY); star(c, 6, -26, 0.8); star(c, 46, -30, 0.6); }, 'Kommt ein Bauer ganz hinten an, verwandelst du ihn in eine Dame oder eine andere Figur.'],
    [c => { tiles(c, 4, 3, 25, 1); figure(c, -12.5, 0, 1, true, 30); figure(c, 12.5, 0, 1, false, 30); arrow(c, -8, -10, 11, -27, GO, -0.1); dot(c, 12.5, -25); }, 'Zieht ein Bauer zwei Felder und landet direkt neben deinem, darfst du ihn im nächsten Zug im Vorbeigehen schlagen.'],
    [c => { figure(c, -25, 6, 6, true, 54, HAPPY); figure(c, 25, 6, 6, false, 54, HAPPY); }, 'Unentschieden: bei Patt, wenn zu wenige Figuren übrig sind, wenn dreimal dieselbe Stellung kommt oder wenn ihr euch auf ein Remis einigt.'],
  ] },
  memory: { steps: [
    [c => { card(c, -33, 0, 30, null, -0.07); card(c, 0, -2, 32, face(ME, 0.1)); card(c, 33, 0, 30, null, 0.07); }, 'Tipp auf eine Karte und dann auf eine zweite. Beide drehen sich um.'],
    [c => { card(c, -20, 2, 38, face(PINK), -0.06); card(c, 20, 2, 38, face(PINK), 0.06); star(c, 0, -30, 1); }, 'Zwei gleiche Bilder? Das Paar gehört dir, und du bist gleich noch einmal dran.'],
    [c => { card(c, -20, 2, 38, face(ME), -0.06); card(c, 20, 2, 38, face(YOU), 0.06); }, 'Zwei verschiedene? Merk sie dir gut! Sie drehen sich wieder um, und der andere ist dran.'],
    [c => { for (let i = 0; i < 5; i++) card(c, -36 + i * 7, 14 - i * 6, 28, i === 4 ? () => mark(c, 0, 1) : () => {}, -0.08); card(c, 26, 16, 28, () => {}, 0.05); card(c, 33, 10, 28, () => mark(c, 1, 1), 0.08); }, 'Sind alle Karten weg, gewinnt, wer mehr Paare hat.'],
  ] },
  vier: { steps: [
    [c => { rack(c, ['obo.b', '.b...', '.....'], [], 18); chip(c, 18, -33, 0, 9); arrow(c, 18, -21, 18, 12); }, 'Tipp auf eine Spalte. Dein Capy fällt ganz nach unten.'],
    [c => rack(c, ['obob.', '.oob.', '..ob.', '...o.'], [[0, 0], [1, 1], [2, 2], [3, 3]], 18), 'Vier gleiche nebeneinander, übereinander oder schräg gewinnen.'],
    [c => { rack(c, ['obbb.', '.oo..', '.....'], [], 18); warn(c, 36, -24); arrow(c, 36, -11, 36, 12, GOLD); }, 'Hat der andere schon drei? Dann setz deinen Stein schnell davor.'],
    [c => rack(c, ['oboob', 'bobbo', 'oboob', 'bobbo'], [], 18), 'Ist das Brett voll und niemand hat vier, endet es unentschieden.'],
  ] },
  schiffe: { steps: [
    [c => sea(c, () => { ship(c, -10, -9.75, 1, 19.5); ship(c, 21, 29, 4, 19.5); ship(c, -31, 29, 4, 19.5); }), 'Verteil deine fünf Schiffe. Sie dürfen sich nicht berühren, auch nicht an den Ecken.'],
    [c => sea(c, () => { splash(c, -20.4, -9.75); splash(c, 40.8, -29); flat(c, R(-10.2, 0, 20.4, 19.5, 4), '#fff1a6'); arrow(c, 36, 30, 6, 13, GOLD, 0.12); }), 'Such dir auf dem Meer des anderen ein Feld aus. Danach ist immer der andere dran.'],
    [c => sea(c, () => { splash(c, -40.8, -9.75); splash(c, -20.4, 29); hit(c, 0, 9.75); hit(c, 20.4, 9.75); splash(c, 40.8, -29); }), 'Blauer Kreis: nur Wasser. Rotes Kreuz: getroffen! Such dann direkt daneben weiter.'],
    [c => sea(c, () => { ship(c, 0, 0, 2, 22, false, 2); for (const x of [-22, 0, 22]) hit(c, x, 0); }), 'Sind alle Felder eines Schiffs getroffen, geht es unter. Rundherum ist dann bestimmt nur Wasser.'],
    [c => { capy(c, -22, 40, 0.19, ME, { eyes: 'happy', open: 0.8, arm: 2.3 }); ship(c, 26, 16, 4, 24); star(c, 20, -24, 1); star(c, 42, -14, 0.7); }, 'Wer zuerst die ganze Flotte versenkt hat, gewinnt.'],
  ] },
  dame: { steps: [
    [c => { tiles(c, 4, 3, 25, 1, '#fff0d6', '#c98f5a'); chip(c, -12.5, 24, 0, 10.5); dot(c, -37.5, 0, GO, 6); dot(c, 12.5, 0, GO, 6); }, 'Steine ziehen schräg nach vorn, ein Feld weit. Gespielt wird nur auf den dunklen Feldern.'],
    [c => { tiles(c, 4, 3, 25, 1, '#fff0d6', '#c98f5a'); chip(c, -12.5, -1, 1, 10.5); chip(c, -37.5, 24, 0, 10.5); arrow(c, -36, 8, 10, -26, GO, 0.32); }, 'Steht ein Stein des anderen vor dir und dahinter ist frei, musst du ihn schlagen: Spring einfach darüber.'],
    [c => { tiles(c, 6, 5, 15, 1, '#fff0d6', '#c98f5a'); chip(c, -22.5, 14.5, 1, 6.8); chip(c, 7.5, -15.5, 1, 6.8); chip(c, 37.5, 14.5, 1, 6.8); chip(c, -37.5, 29.5, 0, 6.8); arrow(c, -37, 18, -10, 0, GO, 0.3); arrow(c, -7, -11, 20, -30, GO, 0.3); }, 'Kannst du danach noch einmal schlagen, springst du gleich weiter.'],
    [c => { tiles(c, 5, 5, 15, 1, '#fff0d6', '#c98f5a'); for (const [x, y] of DIAG) for (const i of [1, 2]) dot(c, x * i * 15, y * i * 15, GO, 3.8); chip(c, 0, 1, 0, 9, true); }, 'Kommt ein Stein ganz hinten an, wird er zur Dame. Sie zieht und schlägt in alle Richtungen, so weit sie will.'],
    [c => { chip(c, -30, 14, 0, 18, true); chip(c, 4, 18, 0, 14); at(c, 36, 20, () => { c.globalAlpha = 0.5; chip(c, 0, 0, 1, 13); }); star(c, -6, -20, 1); star(c, 20, -12, 0.7); }, 'Wer keine Steine mehr hat oder nicht mehr ziehen kann, verliert.'],
  ] },
  wiese: { steps: [
    [c => { meadow(c, [[0, 0, 0, 0], [2, 1, 0, 1], [2, 0, 1, 0]]); arrow(c, -14, 22, -14, 6, GOLD); }, 'Tipp zwischen zwei Pfosten. Dort steht dann dein Zaun.'],
    [c => meadow(c, [[1, 0, 0, 1], [1, 1, 0, 1], [1, 0, 1, 0], [2, 0, 1, 0]], [[1, 0, 0]]), 'Wer den vierten Zaun um eine Wiese setzt, bekommt sie und ist gleich noch einmal dran.'],
    [c => { meadow(c, [[1, 0, 0, 1], [1, 1, 0, 1], [1, 0, 1, 0]]); warn(c, 0, -13); }, 'Vorsicht beim dritten Zaun: Danach schnappt sich der andere die Wiese!'],
    [c => meadow(c, [], [[0, 0, 0], [1, 0, 0], [2, 0, 1], [0, 1, 0], [1, 1, 1], [2, 1, 0]]), 'Sind alle Wiesen verteilt, gewinnt, wer mehr hat.'],
  ] },
  aergern: { steps: [
    [c => { at(c, -24, -4, () => die(c, 6, 42, -0.12)); at(c, 26, 28, () => pawn(c, 0, ME, 1, HAPPY)); }, 'Mit einer Sechs hüpft ein Capy aus dem Haus. Sind alle noch zu Hause, hast du drei Versuche.'],
    [c => { for (let i = 0; i < 4; i++) ink(c, E(-39 + i * 26, 26, 11.5), i ? LIGHT : SEATS[0].col, 2.8); mark(c, 0, 0.7, c.save()); c.restore(); at(c, 13, 24, () => pawn(c, 0, ME, 0.92, { open: 0.3 })); arrow(c, -38, 8, -10, 2, GO, 0.25); }, 'Danach läuft es so viele Felder weit, wie der Würfel zeigt, einmal rund um den Teich.'],
    [c => { at(c, -20, 30, () => pawn(c, 0, ME, 1, { eyes: 'happy', open: 0.7 })); at(c, 22, 12, () => pawn(c, 1, YOU, 0.86, { eyes: 'closed', mouth: 'o', brow: -1 }), 0.55); }, 'Landest du auf einem anderen Capy, muss es zurück nach Hause.'],
    [c => { at(c, -20, 2, () => die(c, 6, 46, -0.1)); arrow(c, 14, 16, 40, -10, GO, -0.5); }, 'Nach einer Sechs darfst du gleich noch einmal würfeln.'],
    [c => { for (let i = 0; i < 4; i++) at(c, -39 + i * 26, 18, () => { ink(c, R(-12, -12, 24, 24, 7), SEATS[0].col, 2.6); flat(c, R(-8, -8, 16, 16, 5), '#c9f3f8'); }); for (const x of [-39, -13, 13]) at(c, x, 24, () => pawn(c, 0, ME, 0.62, HAPPY)); star(c, 39, -14, 1); }, 'Wer zuerst alle vier Capys im warmen Bad hat, gewinnt.'],
  ] },
  ttt: { steps: [
    [c => { at(c, -25, 2, () => stone(c, 0, 48)); at(c, 25, 2, () => stone(c, 1, 48)); }, 'Ihr setzt abwechselnd ein Capy auf ein freies Feld.'],
    [c => { for (const x of [-34, 0, 34]) at(c, x, 2, () => stone(c, 0, 34, { eyes: 'happy', open: 0.8 })); line(c, 'M-47 21 H47', 8.5); line(c, 'M-47 21 H47', 4.4, GOLD); }, 'Drei gleiche in einer Reihe gewinnen: waagerecht, senkrecht oder schräg.'],
    [c => { for (let i = 0; i < 6; i++) at(c, (i % 3 - 1) * 34, i < 3 ? -18 : 18, () => stone(c, [0, 1, 0, 1, 0, 1][i], 33)); }, 'Ist alles voll und niemand hat drei, endet es unentschieden.'],
  ] },
};

/** Die Anleitung als Element. */
export function guide(t) {
  const { top, steps } = GUIDE[t], duel = RULES[t].parked;
  return h('div', { class: 'howto' }, h('p', { class: 'lead', text: MODES[t].how }), top?.(), h('ol', {}, steps.map(([paint, text]) => h('li', {}, art(paint), h('p', { text })))), h('h3', { text: 'Münzen' }), payTable(t),
    duel ? h('p', { class: 'note', text: `Gibt jemand schon vor dem ${MP_LEAST[t]}. Zug auf, bekommt noch niemand Münzen.${RULES[t].start(2, 0).offer === undefined ? '' : ' Das gilt auch für ein so frühes Remis.'}` }) : null, duel ? h('p', { class: 'note', text: 'Keine Zeit mehr? Mit dem X machst du eine Pause. Eure Partie wartet dann unter „Laufende Partien“.' }) : null);
}
/** Öffnet die Anleitung. Eine laufende Partie geht dahinter weiter. */
export const showGuide = (t, opts = {}) => sheet(`So geht’s: ${MODES[t].name}`, guide(t), { cls: 'help', ...opts });
