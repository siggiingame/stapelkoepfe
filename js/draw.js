// Zeichnet Blöcke, Gesichter, Spielfeld und Hintergrund.

import { COLS, ROWS, HIDDEN, SHAPES, blocks, landingRow } from './game.js';

const PLUM = '#2b1033';
const COLORS = [null, '4cc9f0', 'ffd166', 'c77dff', '80ed99', 'ff5d6c', '5b8cff', 'ff9f45'];

function mix(color, other, share) {
  const part = (hex, i) => parseInt(hex.slice(i, i + 2), 16);
  return `rgb(${[0, 2, 4].map((i) => Math.round(part(color, i) * (1 - share) + part(other, i) * share)).join(' ')})`;
}
/** Die drei Töne eines Blocks: Fläche, Licht von oben, Schatten unten. */
const PAINT = COLORS.map((c) => c && { base: `#${c}`, light: mix(c, 'ffffff', 0.5), shade: mix(c, '2b1033', 0.32) });

export const LOOK_DOWN = { dx: 0, dy: 0.7 };
export const ASLEEP = 'asleep';

/** Passt die Auflösung einer Zeichenfläche an ihre Größe auf dem Bildschirm an. */
export function prepare(canvas) {
  const scale = window.devicePixelRatio || 1, { clientWidth: width, clientHeight: height } = canvas;
  if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, width, height);
  return { ctx, width, height };
}

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBlock(ctx, kind, x, y, size, face = null) {
  const inset = size * 0.035, side = size - 2 * inset, left = x + inset, top = y + inset, paint = PAINT[kind];
  // Drei versetzte Flächen übereinander ergeben Schatten unten und Licht oben.
  for (const [color, from, height] of [[paint.shade, 0, 1], [paint.light, 0, 0.85], [paint.base, 0.1, 0.75]]) {
    ctx.fillStyle = color;
    rounded(ctx, left, top + side * from, side, side * height, side * 0.25);
    ctx.fill();
  }
  if (face) drawFace(ctx, x, y, size, face);
}

function drawFace(ctx, x, y, size, face) {
  const px = (v) => x + v * size, py = (v) => y + v * size;
  const dot = (cx, cy, r, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px(cx), py(cy), r * size, 0, Math.PI * 2);
    ctx.fill();
  };
  const curve = (x1, x2, cy, bend) => {
    ctx.beginPath();
    ctx.moveTo(px(x1), py(cy));
    ctx.quadraticCurveTo(px((x1 + x2) / 2), py(bend), px(x2), py(cy));
    ctx.stroke();
  };
  ctx.strokeStyle = PLUM;
  ctx.lineWidth = size * 0.065;
  ctx.lineCap = 'round';
  for (const eye of [0.3, 0.7]) {
    if (face === ASLEEP) {
      curve(eye - 0.1, eye + 0.1, 0.43, 0.57);
    } else {
      dot(eye, 0.43, 0.17, '#fff');
      dot(eye + face.dx * 0.07, 0.43 + face.dy * 0.07, 0.095, PLUM);
    }
  }
  if (face !== ASLEEP) curve(0.42, 0.58, 0.65, 0.77);
}

/** Steine untereinander, für „Halten“ und „Nächste“. */
export function drawPieces(canvas, kinds, face = LOOK_DOWN) {
  const { ctx, width, height } = prepare(canvas);
  const slot = height / Math.max(1, kinds.length), cell = Math.min(width / 4.6, slot / 2.5);
  kinds.forEach((kind, i) => {
    const rows = SHAPES[kind].filter((row) => row.some(Boolean));
    const left = width / 2 - (rows[0].length * cell) / 2, top = (i + 0.5) * slot - (rows.length * cell) / 2;
    rows.forEach((row, y) => row.forEach((value, x) => {
      if (value) drawBlock(ctx, kind, left + x * cell, top + y * cell, cell, value === 2 ? face : null);
    }));
  });
}

/** Drei Figuren für das Menü. */
export function drawFaces(canvas, face) {
  const { ctx, width, height } = prepare(canvas);
  [3, 1, 7].forEach((kind, i) => drawBlock(ctx, kind, width / 2 + (i - 1) * (height + 6) - height / 2, 0, height, face));
}

export function drawWell(canvas, state, isCalm) {
  const { ctx, width, height } = prepare(canvas), cell = width / COLS;
  const top = (y) => (y - HIDDEN) * cell;
  ctx.fillStyle = 'rgb(255 255 255 / 0.045)';
  for (let x = 0; x < COLS; x += 2) ctx.fillRect(x * cell, 0, cell, height);

  for (let y = HIDDEN; y < ROWS; y++) {
    const isClearing = state.clearing.includes(y);
    state.grid[y].forEach((value, x) => {
      if (!value) return;
      if (!isClearing) {
        drawBlock(ctx, value % 10, x * cell, top(y), cell, value > 10 ? ASLEEP : null);
        return;
      }
      const inset = cell * (isCalm ? 0.1 : state.progress / 2), side = cell - 2 * inset;
      if (side <= 0) return;
      ctx.fillStyle = '#fff';
      rounded(ctx, x * cell + inset, top(y) + inset, side, side, side * 0.25);
      ctx.fill();
    });
  }

  const { piece } = state;
  if (!piece) return;
  const landing = landingRow(state);
  if (landing > piece.y) {
    // Umriss, der zeigt, wo der Stein landet.
    ctx.strokeStyle = PAINT[piece.kind].base;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = Math.max(1.5, cell * 0.07);
    for (const { x, y } of blocks(piece, landing)) {
      rounded(ctx, (x + 0.1) * cell, top(y) + 0.1 * cell, cell * 0.8, cell * 0.8, cell * 0.2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  for (const { x, y, face } of blocks(piece)) drawBlock(ctx, piece.kind, x * cell, top(y), cell, face ? LOOK_DOWN : null);
}

/** Zuschauer neben dem Feld. Sie verfolgen den fallenden Stein und hüpfen, wenn Reihen verschwinden. */
export function drawCrowd(canvas, well, state, { isAsleep, isCalm, largest }) {
  const { ctx, width } = prepare(canvas), gap = well.left, size = Math.min(gap * 0.76, largest);
  if (size <= 26) return;
  const cell = well.width / COLS, { piece } = state;
  const target = piece
    ? { x: well.left + (piece.x + 1.5) * cell, y: well.top + (piece.y - HIDDEN + 1) * cell }
    : { x: well.left + well.width / 2, y: well.top + well.height / 2 };
  const hop = isCalm ? 0 : size * 0.35 * Math.sin(state.progress * Math.PI);
  for (const [kind, middle, row] of [[1, gap / 2, 1], [2, gap / 2, 2], [3, width - gap / 2, 1]]) {
    const x = middle - size / 2, y = well.top + well.height + 6 - row * (size + hop);
    const dx = target.x - middle, dy = target.y - (y + size / 2), distance = Math.max(1, Math.hypot(dx, dy));
    drawBlock(ctx, kind, x, y, size, isAsleep ? ASLEEP : { dx: dx / distance, dy: dy / distance });
  }
}

/** Hintergrund: Abendhimmel, Sonne und Hügel. */
export function drawBackdrop(ctx, width, height) {
  const sky = ctx.createLinearGradient(0, 0, 0, height * 0.8);
  sky.addColorStop(0, '#ff7a59');
  sky.addColorStop(1, '#ffa568');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  const radius = Math.min(width, height) * 0.36;
  for (const [scale, opacity] of [[1.3, 0.25], [1, 1]]) {
    ctx.fillStyle = `rgb(255 209 102 / ${opacity})`;
    ctx.beginPath();
    ctx.arc(width * 0.8, height * 0.3, radius * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [color, start, bend1, bend2, end] of [['#f2604c', 0.66, 0.55, 0.74, 0.62], ['#d9483f', 0.86, 0.78, 0.92, 0.84]]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, height * start);
    ctx.bezierCurveTo(width * 0.33, height * bend1, width * 0.67, height * bend2, width, height * end);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.fill();
  }
}
