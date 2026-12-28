// Rechnet aus, wo auf dem Bildschirm was steht. Das Spielfeld wird immer so groß wie möglich.

import { COLS, HIDDEN, ROWS } from './game.js';

export const BORDER = 6;
const MARGIN = 16, TOOLS = 96, HEAD = 48;

const rect = (left, top, width, height) => ({ left, top, width, height });

export function screenLayout(width, height) {
  if (width > height && height < 500) return flat(width, height);
  return width >= 600 ? wide(width, height) : narrow(width, height);
}

/** Das größte Feld mit ganzen Pixeln pro Block, mittig in der angegebenen Fläche. */
function fitWell(left, top, width, height) {
  const lines = ROWS - HIDDEN;
  const cell = Math.max(6, Math.floor(Math.min((width - 2 * BORDER) / COLS, (height - 2 * BORDER) / lines)));
  const w = cell * COLS + 2 * BORDER, h = cell * lines + 2 * BORDER;
  return { cell, well: rect(Math.round(left + (width - w) / 2), Math.round(top + (height - h) / 2), w, h) };
}

function placePad(width, height) {
  const padWidth = Math.min(width - 2 * MARGIN, 620), padHeight = height < 620 ? 54 : 64;
  return rect((width - padWidth) / 2, height - padHeight - 14, padWidth, padHeight);
}

/** iPhone hochkant: Kästen über dem Feld, Tasten darunter. */
function narrow(width, height) {
  const inner = width - 2 * MARGIN, pad = placePad(width, height);
  const box = width < 350 ? 78 : 92, row = 58, rowHeight = 84, top = row + rowHeight + 12;
  const { cell, well } = fitWell(MARGIN, top, inner, pad.top - 18 - top);
  return {
    kind: 'narrow', nextCount: 1, cell, well, pad,
    title: rect(MARGIN, 4, inner - TOOLS - 8, HEAD),
    tools: rect(width - MARGIN - TOOLS, 4, TOOLS, HEAD),
    hold: rect(MARGIN, row, box, rowHeight),
    stats: rect(MARGIN + box + 8, row, inner - 2 * box - 16, rowHeight),
    next: rect(width - MARGIN - box, row, box, rowHeight),
    menu: rect(MARGIN, well.top, inner, well.height),
  };
}

/** iPad und Computer: Kästen neben dem Feld, Tasten darunter. */
function wide(width, height) {
  const pad = placePad(width, height), top = 66, side = 150 + 2 * MARGIN;
  const { cell, well } = fitWell(side, top, width - 2 * side, pad.top - 18 - top);
  const column = Math.min(190, well.left - 2 * MARGIN), left = well.left - MARGIN - column;
  return {
    kind: 'wide', nextCount: 3, cell, well, pad,
    title: rect(MARGIN, 4, width - 2 * MARGIN - TOOLS - 8, HEAD),
    tools: rect(width - MARGIN - TOOLS, 4, TOOLS, HEAD),
    hold: rect(left, well.top, column, 124),
    stats: rect(left, well.top + 144, column, 190),
    next: rect(well.left + well.width + MARGIN, well.top, column, Math.min(340, well.height)),
    menu: well,
  };
}

/** iPhone quer: zu flach für die Tasten, gespielt wird mit Wischen. */
function flat(width, height) {
  const { cell, well } = fitWell(0, 8, width, height - 22);
  const column = Math.min(190, well.left - 2 * MARGIN), top = 60, menuWidth = Math.min(330, width - 2 * MARGIN);
  return {
    kind: 'flat', nextCount: 3, cell, well, pad: null,
    title: rect(MARGIN, 4, column, HEAD),
    tools: rect(width - MARGIN - TOOLS, 4, TOOLS, HEAD),
    hold: rect(MARGIN, top, column, 84),
    stats: rect(MARGIN, top + 96, column, height - top - 110),
    next: rect(width - MARGIN - column, top, column, Math.min(240, height - top - 18)),
    menu: rect((width - menuWidth) / 2, 8, menuWidth, height - 16),
  };
}
