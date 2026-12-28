// Die Spielregeln, ganz ohne Oberfläche. Dieselben wie in der iPhone-App.

export const COLS = 10, ROWS = 22;
/** Die obersten Reihen sind unsichtbar, dort erscheinen neue Steine. */
export const HIDDEN = 2;

const LOCK_DELAY = 0.5, CLEAR_TIME = 0.24, MAX_DELAYS = 15;
// Ein gehaltener Pfeil wiederholt sich nach REPEAT_DELAY alle REPEAT Sekunden.
const REPEAT_DELAY = 0.17, REPEAT = 0.042, SOFT_DROP = 0.045;

/** Steine 1 bis 7: I, O, T, S, Z, J, L. In der Form steht 1 für einen Block, 2 für den Block mit Gesicht. */
export const SHAPES = [
  null,
  [[0, 0, 0, 0], [1, 2, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
  [[1, 2], [1, 1]],
  [[0, 1, 0], [1, 2, 1], [0, 0, 0]],
  [[0, 1, 1], [1, 2, 0], [0, 0, 0]],
  [[1, 1, 0], [0, 2, 1], [0, 0, 0]],
  [[1, 0, 0], [1, 2, 1], [0, 0, 0]],
  [[0, 0, 1], [1, 2, 1], [0, 0, 0]],
];

// Ausweichschritte beim Drehen an Wand und Stapel („Super Rotation System“).
// Eine Zeile pro Ausgangslage, y zeigt nach oben. Der erste Schritt, der passt, gilt.
const KICKS = [
  [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
];
const LONG_KICKS = [
  [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
];

const emptyRow = () => Array(COLS).fill(0);

/** Im Feld steht 0 für leer, 1 bis 7 für einen Block und 11 bis 17 für einen Block mit Gesicht. */
export function newState() {
  return {
    grid: Array.from({ length: ROWS }, emptyRow),
    piece: null, held: 0, canHold: true, queue: [],
    score: 0, lines: 0, level: 1, startLevel: 1, combo: -1,
    clearing: [], progress: 0,
  };
}

/** Kleiner Stapel, der hinter dem Startbildschirm liegt. */
export function showcase() {
  const state = newState();
  state.queue = [3, 1, 7];
  state.held = 6;
  ['5500000077', '5550001127', '6166003327', '6661103344'].forEach((line, i) => {
    state.grid[ROWS - 4 + i] = [...line].map((c, x) => (+c ? +c + ((x + i) % 4 === 1 ? 10 : 0) : 0));
  });
  return state;
}

export function newPiece(kind) {
  const shape = SHAPES[kind];
  return { kind, shape, turn: 0, x: (COLS - shape.length) >> 1, y: 0, lowest: 0, delays: 0 };
}

export const blocks = (piece, row = piece.y) => piece.shape.flatMap((line, dy) =>
  line.flatMap((value, dx) => (value ? [{ x: piece.x + dx, y: row + dy, face: value === 2 }] : [])));

export const collides = (state, piece, row = piece.y) => blocks(piece, row).some(({ x, y }) =>
  x < 0 || x >= COLS || y >= ROWS || (y >= 0 && state.grid[y][x] !== 0));

/** Reihe, in der der Stein landen würde. */
export function landingRow(state) {
  let row = state.piece.y;
  while (!collides(state, state.piece, row + 1)) row++;
  return row;
}

/** Prüft einen gespeicherten Stand, bevor er weitergespielt wird. */
export function isPlayable(state) {
  try {
    const { grid, piece, queue } = state, whole = Number.isInteger;
    const isKind = (k) => whole(k) && k >= 1 && k <= 7;
    return grid.length === ROWS && grid.every((row) => row.length === COLS && row.every((c) => c === 0 || isKind(c % 10) && c < 20))
      && isKind(piece.kind) && piece.shape.length === SHAPES[piece.kind].length
      && piece.shape.every((row) => row.length === piece.shape.length)
      && [0, 1, 2, 3].includes(piece.turn) && whole(piece.x) && whole(piece.y) && piece.y >= 0
      && whole(piece.lowest) && whole(piece.delays)
      && queue.every(isKind) && (state.held === 0 || isKind(state.held))
      && [state.score, state.lines, state.combo].every(whole) && state.level >= 1 && state.startLevel >= 1
      && state.clearing.length === 0 && !collides(state, piece);
  } catch {
    return false;
  }
}

export class Game {
  isOver = false;
  isSoftDropping = false;
  /** Zählt jede sichtbare Änderung, damit nur dann neu gezeichnet wird. */
  changes = 0;
  /** Zählt die Steine. So merkt eine Wischgeste, dass inzwischen ein neuer Stein fällt. */
  pieceNumber = 0;

  #events = [];
  #fallTime = 0;
  #lockTime = 0;
  #direction = 0;
  #repeatTime = 0;

  constructor(startLevel = 1, saved = null) {
    this.state = saved ?? newState();
    if (saved) return;
    this.state.level = this.state.startLevel = startLevel;
    this.#spawn(this.#nextKind());
  }

  /** Setzt einen gespeicherten Stand fort, oder gibt null zurück. */
  static resume(saved) {
    return isPlayable(saved) ? new Game(1, saved) : null;
  }

  /** Sekunden, die ein Stein im aktuellen Level pro Reihe braucht. */
  get fallInterval() {
    const level = Math.min(this.state.level, 20) - 1;
    return (0.8 - level * 0.007) ** level;
  }

  get isGrounded() {
    const { piece } = this.state;
    return !!piece && collides(this.state, piece, piece.y + 1);
  }

  takeEvents() {
    return this.#events.splice(0);
  }

  // Eingaben

  move(dx) {
    const { piece } = this.state;
    if (!piece) return;
    const moved = { ...piece, x: piece.x + dx };
    if (collides(this.state, moved)) return;
    this.#place(moved);
    this.#events.push(['moved']);
  }

  rotate() {
    const { piece } = this.state;
    if (!piece || piece.kind === 2) return;
    const n = piece.shape.length;
    const shape = piece.shape.map((row, y) => row.map((_, x) => piece.shape[n - 1 - x][y]));
    for (const [dx, dy] of (piece.kind === 1 ? LONG_KICKS : KICKS)[piece.turn]) {
      const turned = { ...piece, shape, turn: (piece.turn + 1) % 4, x: piece.x + dx, y: piece.y - dy };
      if (collides(this.state, turned)) continue;
      this.#place(turned);
      this.#events.push(['rotated']);
      return;
    }
  }

  /** Eine Reihe nach unten, für das langsame Ziehen mit dem Finger. */
  softStep() {
    if (!this.state.piece || this.isGrounded) return;
    this.#descend();
    this.#fallTime = 0;
    this.state.score += 1;
  }

  hardDrop() {
    const { piece } = this.state;
    if (!piece) return;
    const row = landingRow(this.state);
    this.state.score += 2 * (row - piece.y);
    piece.y = row;
    this.#events.push(['dropped']);
    this.#lock(true);
  }

  hold() {
    const { state } = this;
    if (!state.piece || !state.canHold) return;
    const previous = state.held;
    state.held = state.piece.kind;
    this.#events.push(['held']);
    this.#spawn(previous || this.#nextKind());
    state.canHold = false;
  }

  /** Pfeil gedrückt: sofort ein Schritt, danach übernimmt advance() die Wiederholung. */
  press(direction) {
    this.#direction = direction;
    this.#repeatTime = -REPEAT_DELAY;
    this.move(direction);
  }

  release(direction) {
    if (this.#direction === direction) this.#direction = 0;
  }

  releaseAll() {
    this.#direction = 0;
    this.isSoftDropping = false;
  }

  // Zeit

  advance(seconds) {
    const { state } = this;
    if (this.isOver) return;
    if (state.clearing.length) {
      state.progress = Math.min(1, state.progress + seconds / CLEAR_TIME);
      this.changes++;
      if (state.progress >= 1) this.finishClearing();
      return;
    }
    if (this.#direction) {
      this.#repeatTime += seconds;
      for (; this.#repeatTime >= 0; this.#repeatTime -= REPEAT) this.move(this.#direction);
    }
    if (this.isGrounded) {
      this.#fallTime = 0;
      this.#lockTime += seconds;
      if (this.#lockTime >= LOCK_DELAY) this.#lock();
      return;
    }
    this.#fallTime += seconds;
    const interval = this.isSoftDropping ? Math.min(SOFT_DROP, this.fallInterval) : this.fallInterval;
    while (this.#fallTime >= interval && !this.isGrounded) {
      this.#descend();
      this.#fallTime -= interval;
      if (this.isSoftDropping) state.score += 1;
    }
  }

  /** Räumt volle Reihen sofort weg, ohne die Animation abzuwarten. */
  finishClearing() {
    const { state } = this;
    if (!state.clearing.length) return;
    state.grid = state.grid.filter((_, y) => !state.clearing.includes(y));
    while (state.grid.length < ROWS) state.grid.unshift(emptyRow());
    state.clearing = [];
    state.progress = 0;
    this.#spawn(this.#nextKind());
  }

  // Ablauf

  #place(piece) {
    const wasGrounded = this.isGrounded;
    this.state.piece = piece;
    this.changes++;
    // Am Boden zögert jede Bewegung das Festsetzen hinaus, aber nicht endlos.
    if ((wasGrounded || this.isGrounded) && piece.delays < MAX_DELAYS) {
      piece.delays++;
      this.#lockTime = 0;
    }
  }

  #descend() {
    const { piece } = this.state;
    piece.y++;
    this.changes++;
    if (piece.y > piece.lowest) {
      piece.lowest = piece.y;
      piece.delays = 0;
      this.#lockTime = 0;
    }
  }

  #nextKind() {
    const { queue } = this.state;
    // Alle sieben Steine kommen gemischt, bevor sich einer wiederholt.
    if (queue.length < 5) {
      const bag = [1, 2, 3, 4, 5, 6, 7];
      for (let i = 6; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      queue.push(...bag);
    }
    return queue.shift();
  }

  #spawn(kind) {
    const { state } = this, piece = newPiece(kind);
    this.#fallTime = this.#lockTime = 0;
    this.pieceNumber++;
    this.changes++;
    state.canHold = true;
    state.piece = piece;
    if (collides(state, piece)) return this.#finish();
    if (!collides(state, piece, 1)) piece.y = piece.lowest = 1;
  }

  #lock(quietly = false) {
    const { state } = this, { piece } = state, parts = blocks(piece);
    for (const { x, y, face } of parts) if (y >= 0) state.grid[y][x] = piece.kind + (face ? 10 : 0);
    state.piece = null;
    this.changes++;
    if (!parts.some(({ y }) => y >= HIDDEN)) return this.#finish();

    const full = state.grid.flatMap((row, y) => (row.every(Boolean) ? [y] : []));
    if (!full.length) {
      state.combo = -1;
      if (!quietly) this.#events.push(['landed']);
      return this.#spawn(this.#nextKind());
    }
    state.combo++;
    state.score += ([0, 100, 300, 500, 800][full.length] + 50 * state.combo) * state.level;
    state.lines += full.length;
    state.clearing = full;
    this.#events.push(['cleared', full.length]);
    const level = state.startLevel + Math.floor(state.lines / 10);
    if (level > state.level) this.#events.push(['levelUp']);
    state.level = level;
  }

  #finish() {
    this.isOver = true;
    this.releaseAll();
    this.#events.push(['over']);
  }
}
