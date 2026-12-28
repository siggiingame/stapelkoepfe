// Start mit: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, ROWS, blocks, collides, isPlayable, landingRow, newPiece, newState, showcase } from '../js/game.js';
import { SwipeReader } from '../js/swipe.js';

const [I, O, T] = [1, 2, 3];
/** Ein Spiel mit vorgegebenem Feld und Stein. */
function game(kind, rows = [], change = {}) {
  const state = { ...newState(), queue: [O, O, O, O, O, O, O], ...change };
  rows.forEach((line, i) => { state.grid[ROWS - rows.length + i] = [...line].map((c) => (c === '#' ? I : 0)); });
  state.piece = { ...newPiece(kind), y: 1, lowest: 1 };
  return Game.resume(state);
}
const times = (n, action) => { for (let i = 0; i < n; i++) action(i); };
const run = (g, seconds, rate = 60) => times(Math.round(seconds * rate), () => g.advance(1 / rate));
const land = (g) => { while (!g.isGrounded) g.softStep(); };
const where = (g) => blocks(g.state.piece).map(({ x, y }) => `${x},${y}`).sort();
const at = (...list) => list.sort();

test('alle sieben Steine kommen, bevor sich einer wiederholt', () => times(50, () => {
  const g = new Game(), kinds = new Set();
  times(7, () => { kinds.add(g.state.piece.kind); g.hardDrop(); });
  assert.equal(kinds.size, 7);
}));

test('vier Drehungen führen zurück zum Anfang', () => {
  for (const kind of [1, 2, 3, 4, 5, 6, 7]) {
    const g = game(kind);
    times(6, () => g.softStep());
    const before = where(g);
    times(4, () => g.rotate());
    assert.deepEqual(where(g), before);
  }
});

test('Drehen weicht Wand und Boden aus', () => {
  const left = game(T);
  times(5, () => left.softStep());
  left.rotate();
  times(10, () => left.move(-1));
  assert.deepEqual(where(left), at('0,6', '0,7', '1,7', '0,8'));
  left.rotate();
  assert.deepEqual(where(left), at('0,7', '1,7', '2,7', '1,8'));

  const right = game(T);
  times(5, () => right.softStep());
  times(3, () => right.rotate());
  times(10, () => right.move(1));
  right.rotate();
  assert.deepEqual(where(right), at('8,6', '7,7', '8,7', '9,7'));

  const floor = game(I);
  land(floor);
  floor.rotate();
  assert.deepEqual(where(floor), at('6,18', '6,19', '6,20', '6,21'));
});

test('Drehen weicht einem Block zur richtigen Seite aus', () => {
  // Der T-Stein steht bei x = 3 bis 5, seine Mitte bei x = 4.
  const below = game(T);
  below.state.grid[3][4] = I;
  below.rotate();
  assert.deepEqual(where(below), at('3,1', '3,2', '3,3', '4,2'));

  const above = game(T);
  times(2, () => above.rotate());
  above.state.grid[1][4] = I;
  above.rotate();
  assert.deepEqual(where(above), at('5,1', '4,2', '5,2', '5,3'));
});

test('ohne Platz keine Drehung', () => {
  const g = game(I, Array(8).fill('####.#####'));
  g.rotate();
  g.move(-1);
  land(g);
  const before = where(g);
  g.takeEvents();
  g.rotate();
  assert.deepEqual(where(g), before);
  assert.deepEqual(g.takeEvents(), []);
});

test('Drehen unter einen Überhang', () => {
  const g = game(T, ['###...####', '###....###', '####.#####']);
  g.rotate();
  land(g);
  g.rotate();
  assert.deepEqual(where(g), at('3,20', '4,20', '5,20', '4,21'));
  g.hardDrop();
  assert.deepEqual(g.state.clearing, [21]);
});

test('vier Reihen auf einmal', () => {
  const g = game(I, Array(4).fill('#########.'));
  g.rotate();
  times(9, () => g.move(1));
  const height = landingRow(g.state) - g.state.piece.y;
  g.hardDrop();
  assert.deepEqual(g.state.clearing, [18, 19, 20, 21]);
  assert.equal(g.state.score, 800 + 2 * height);
  run(g, 0.3);
  assert.equal(g.state.lines, 4);
  assert.ok(g.state.piece && g.state.grid.flat().every((c) => c === 0));
});

test('nur volle Reihen verschwinden, der Rest rutscht nach', () => {
  const g = game(I, ['#.........', '#########.', '.#........', '#########.']);
  g.rotate();
  times(9, () => g.move(1));
  g.hardDrop();
  assert.deepEqual(g.state.clearing, [19, 21]);
  g.finishClearing();
  assert.deepEqual(g.state.grid.slice(-3).map((r) => r.map((c) => (c ? '#' : '.')).join('')), ['..........', '#........#', '.#.......#']);
  assert.equal(g.state.grid.length, ROWS);
});

test('alle zehn Reihen steigt das Level', () => {
  const g = game(I, ['#########.'], { lines: 9 });
  g.rotate();
  times(9, () => g.move(1));
  g.takeEvents();
  g.hardDrop();
  assert.equal(g.state.level, 2);
  assert.deepEqual(g.takeEvents(), [['dropped'], ['cleared', 1], ['levelUp']]);
});

test('Punkte zählen mal Level, Serien geben extra', () => {
  const g = game(I, Array(5).fill('#########.'), { level: 3, startLevel: 3, queue: [I, I, O, O, O, O] });
  const drop = () => {
    g.rotate();
    times(9, () => g.move(1));
    const before = g.state.score + 2 * (landingRow(g.state) - g.state.piece.y);
    g.hardDrop();
    g.finishClearing();
    return g.state.score - before;
  };
  assert.equal(drop(), 800 * 3);
  assert.equal(drop(), (100 + 50) * 3);
});

test('schnelles Sinken gibt einen Punkt pro Reihe', () => {
  const g = game(O);
  g.isSoftDropping = true;
  run(g, 0.5);
  assert.ok(g.state.score >= 10);
  assert.equal(g.state.score, g.state.piece.y - 1);
});

test('neue Steine kommen knapp über dem Feld ins Spiel, bei vollem Feld eine Reihe höher', () => {
  assert.equal(new Game().state.piece.y, 1);
  const g = game(O);
  g.state.grid[2][4] = I;
  g.hold();
  assert.equal(g.state.piece.y, 0);
});

test('Spielende, wenn ein Stein ganz über dem Feld liegen bleibt', () => {
  const g = game(O);
  g.state.grid[2][0] = g.state.grid[2][4] = I;
  g.hold();
  times(4, () => g.move(-1));
  g.takeEvents();
  g.hardDrop();
  assert.equal(g.isOver, true);
  assert.deepEqual(g.takeEvents(), [['dropped'], ['over']]);
});

test('Halten geht einmal pro Stein', () => {
  const g = game(T);
  g.hold();
  g.hold();
  assert.deepEqual([g.state.held, g.state.piece.kind], [T, O]);
  g.hardDrop();
  g.hold();
  assert.deepEqual([g.state.held, g.state.piece.kind], [O, T]);
});

test('Tempo stimmt und hängt nicht vom Bildschirm ab', () => {
  const slow = game(T);
  run(slow, 3.05);
  assert.equal(slow.state.piece.y, 4);
  for (const rate of [30, 60, 120]) {
    const g = game(T, [], { level: 5 });
    run(g, 2, rate);
    assert.equal(g.state.piece.y, 1 + Math.floor(2 / g.fallInterval));
  }
});

test('Steine setzen sich eine halbe Sekunde nach der Landung fest', () => {
  const g = game(O);
  land(g);
  run(g, 28 / 60);
  assert.equal(g.pieceNumber, 0);
  run(g, 4 / 60);
  assert.equal(g.pieceNumber, 1);
});

test('Zappeln zögert das Festsetzen nicht endlos hinaus', () => {
  const g = game(O);
  land(g);
  let seconds = 0;
  for (; g.pieceNumber === 0 && seconds < 60; seconds += 0.1) { g.move(Math.round(seconds * 10) % 2 ? -1 : 1); run(g, 0.1); }
  assert.ok(seconds < 3, `${seconds} s`);
});

test('Bewegungen in der Luft verbrauchen die Bedenkzeit nicht', () => {
  const g = game(O);
  times(40, (i) => g.move(i % 2 ? -1 : 1));
  land(g);
  run(g, 0.4);
  g.move(1);
  run(g, 0.4);
  assert.equal(g.pieceNumber, 0);
});

test('fällt ein Stein von einer Kante, beginnt die Bedenkzeit neu', () => {
  const g = game(O, ['....##....', ...Array(9).fill('..........')]);
  land(g);
  times(20, (i) => g.move(i % 2 ? -1 : 1));
  run(g, 0.3);
  times(2, () => g.move(1));
  assert.equal(g.isGrounded, false);
  land(g);
  run(g, 0.4);
  g.move(1);
  run(g, 0.4);
  assert.equal(g.pieceNumber, 0);
});

test('gehaltener Pfeil wiederholt sich, der zuletzt gedrückte gewinnt', () => {
  const g = game(O);
  g.press(-1);
  run(g, 0.15);
  assert.equal(g.state.piece.x, 3);
  run(g, 0.35);
  assert.equal(g.state.piece.x, 0);
  g.press(1);
  g.release(-1);
  run(g, 0.7);
  assert.equal(g.state.piece.x, 8);
  g.release(1);
  g.move(-1);
  run(g, 0.3);
  assert.equal(g.state.piece.x, 7);
});

test('gespeicherte Spiele gehen weiter, kaputte werden abgelehnt', () => {
  const g = new Game(4);
  times(5, () => { g.rotate(); g.hardDrop(); });
  const saved = JSON.parse(JSON.stringify(g.state));
  assert.deepEqual(Game.resume(saved).state, g.state);
  for (const bad of [null, 7, {}, newState(), showcase(), { ...saved, grid: saved.grid.slice(1) }, { ...saved, queue: [9] },
    { ...saved, piece: { ...saved.piece, x: -9 } }, { ...saved, score: 'viel' }]) assert.equal(isPlayable(bad), false);
});

test('zufällige Partien bleiben gültig und enden', () => times(40, () => {
  const g = new Game(1 + Math.floor(Math.random() * 20));
  const moves = [() => g.move(-1), () => g.move(1), () => g.rotate(), () => g.hold(), () => g.hardDrop(), () => g.softStep(), () => { g.isSoftDropping = !g.isSoftDropping; }];
  let steps = 0;
  for (; !g.isOver && steps < 20000; steps++) {
    moves[Math.floor(Math.random() * moves.length)]();
    g.advance(Math.random() * 0.1);
    if (g.state.piece && !g.isOver) assert.ok(!collides(g.state, g.state.piece));
    assert.equal(g.state.grid.length, ROWS);
  }
  assert.ok(g.isOver);
}));

/** Fährt einen Finger gleichmäßig über das Feld und sammelt alle Züge. */
function swipe(dx, dy, ms) {
  const reader = new SwipeReader(200, 300, 0, 26), actions = [], count = Math.max(1, Math.floor(ms * 0.06));
  times(count, (i) => { const part = (i + 1) / count; actions.push(...reader.move(200 + dx * part, 300 + dy * part, ms * part)); });
  return [...actions, reader.end(200 + dx, 300 + dy, ms)].filter(Boolean);
}

test('Wischgesten', () => {
  assert.deepEqual(swipe(2, 3, 80), ['rotate']);
  assert.deepEqual(swipe(0, 2, 800), []);
  assert.deepEqual(swipe(80, 6, 300), ['right', 'right', 'right']);
  assert.deepEqual(swipe(-55, -4, 200), ['left', 'left']);
  assert.deepEqual(swipe(8, 160, 140), ['hardDrop']);
  assert.deepEqual(swipe(5, 130, 900), Array(5).fill('softStep'));
  assert.deepEqual(swipe(-6, -120, 180), ['hold']);
});

test('Hin und zurück wischen dreht nicht', () => {
  const reader = new SwipeReader(200, 300, 0, 26);
  assert.deepEqual([...reader.move(230, 300, 80), ...reader.move(199, 300, 160)], ['right', 'left']);
  assert.equal(reader.end(199, 300, 200), null);
});
