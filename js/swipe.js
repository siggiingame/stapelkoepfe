// Übersetzt einen Finger auf dem Spielfeld in Spielzüge.

export class SwipeReader {
  #start; #anchor; #step; #axis = null; #hasActed = false;

  /** Punkte in Pixeln, Zeiten in Millisekunden, cell ist die Größe eines Felds. */
  constructor(x, y, time, cell) {
    this.#start = { x, y, time };
    this.#anchor = { x, y };
    this.#step = Math.min(34, Math.max(18, cell * 0.95));
  }

  /** Gibt die Züge zurück, die der Finger seit dem letzten Mal ausgelöst hat. */
  move(x, y, time) {
    const start = this.#start, anchor = this.#anchor, step = this.#step, actions = [];
    const dx = Math.abs(x - start.x), dy = Math.abs(y - start.y);
    if (!this.#axis && Math.max(dx, dy) > 12) this.#axis = dx > dy ? 'sideways' : 'down';

    if (this.#axis === 'sideways') {
      while (Math.abs(x - anchor.x) >= step) {
        const right = x > anchor.x;
        actions.push(right ? 'right' : 'left');
        anchor.x += right ? step : -step;
        anchor.y = y;
      }
    }
    // Erst nach einem Moment sinken, damit ein schneller Wisch als Fallenlassen zählt.
    if (y - anchor.y > step * (this.#axis === 'sideways' ? 2 : 1) && time - start.time > 160) {
      this.#axis = 'down';
      for (; y - anchor.y >= step; anchor.y += step) actions.push('softStep');
    } else if (this.#axis === 'down' && Math.abs(x - anchor.x) >= step * 1.5) {
      this.#axis = 'sideways';
    }
    if (actions.length) this.#hasActed = true;
    return actions;
  }

  end(x, y, time) {
    const dx = Math.abs(x - this.#start.x), dy = y - this.#start.y, duration = time - this.#start.time;
    if (dy > 40 && dy > dx * 1.3 && duration < 280) return 'hardDrop';
    if (dy < -50 && -dy > dx * 1.3 && duration < 350) return 'hold';
    if (!this.#hasActed && Math.hypot(dx, dy) < 14 && duration < 350) return 'rotate';
    return null;
  }
}
