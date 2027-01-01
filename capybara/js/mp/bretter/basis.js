// Grundlage für die Bretter der sechs Spiele für zwei: Leinwand, Größe, Warteschlange für Züge, Tippen und Ziehen.
// Jedes Spiel erbt davon und füllt nur aus, was bei ihm anders ist. Alle Maße sind CSS-Pixel, der Nullpunkt ist oben links.

import { h } from '../../ui.js';
import { Effects } from '../../fx.js';
import { clamp } from '../../pen.js';
import { pace } from '../../pace.js';

const NONE = [];
export const ease = t => t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;

export class Brett {
  /** match: die Partie. move(zug): mein Zug. idle(): alles gezeigt, was da ist. news(): Texte oder Knöpfe haben sich geändert. */
  constructor(box, match, { move, idle = () => {}, news = () => {} }) {
    Object.assign(this, { box, match, move, idle, news }); this.seat = match.seat; this.k = h('canvas', { role: 'img', 'aria-label': 'Spielfeld' }); box.replaceChildren(this.k); this.c = this.k.getContext('2d');
    this.fx = new Effects(); this.live = true; this.t = 0; this.w = this.h = 0; this.queue = []; this.act = null; this.st = match.table.rules.start(2, 0, match.opt);
    const xy = e => { const b = this.k.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }; let down = false;
    this.k.addEventListener('pointerdown', e => { if (e.button) return; down = true; try { this.k.setPointerCapture(e.pointerId); } catch { /* geht auch ohne */ } this.press(...xy(e)); });
    this.k.addEventListener('pointermove', e => { if (down) this.drag(...xy(e)); else if (e.pointerType === 'mouse') this.hover(...xy(e)); });
    const up = lost => e => { if (!down) return; down = false; this.drop(...xy(e), lost); }; this.k.addEventListener('pointerup', up(false)); this.k.addEventListener('pointercancel', up(true)); this.k.addEventListener('pointerleave', () => { if (!down) this.hover(-1, -1); });
    // Die erste Größe kommt vom Beobachter. Dann ist auch das Spiel selbst fertig aufgebaut.
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(box); requestAnimationFrame(t => this.frame(t));
  }
  end() { this.live = false; this.ro.disconnect(); this.k.width = this.k.height = 0; }
  size() {
    const b = this.box.getBoundingClientRect(); if (!this.live || !b.width || !b.height) return; const d = Math.min(devicePixelRatio || 1, pace.quality); Object.assign(this, { d, w: b.width, h: b.height });
    this.k.width = Math.round(b.width * d); this.k.height = Math.round(b.height * d); this.layout();
  }

  /* ---------- Das füllt jedes Spiel selbst aus ---------- */

  /** So viele Sekunden dauert eine Bewegung, je Ereignis: Zahl oder e => Zahl. */
  get times() { return {}; }
  /** Größe hat sich geändert: Maße ausrechnen und Bilder vorbereiten (this.w, this.h, Schärfe this.d). */
  layout() {}
  /** Eine Bewegung fängt an. Hier gehören die Klänge hin. */
  begin(e) {}
  /** Eine Bewegung ist zu Ende. Hier wird this.st so geändert, wie es danach aussieht. */
  apply(e) {}
  /** Ein Zug ist ganz gezeigt, this.st ist der neue Stand. */
  after(st) {}
  /** Finger oder Maus. `lost`: Das Gerät hat abgebrochen. */
  press(x, y) {} drag(x, y) {} drop(x, y, lost) {} hover(x, y) {}
  /** Malt alles. */
  draw(c) {}
  /** Satz in der Fußzeile. Leer heißt: „Du bist dran!“ oder „Kim ist dran.“ */
  say(mine, name) { return ''; }
  /** Kleiner Text unter dem Namen, zum Beispiel „3 Paare“. */
  note(seat) { return ''; }
  /** Eigene Knöpfe unter dem Brett: { id, text, icon, cls, off, go }. */
  buttons() { return []; }
  /** So lange bleibt das fertige Brett stehen, bevor das Ergebnis kommt, in Millisekunden. */
  get rest() { return 1500; }

  /* ---------- Züge zeigen ---------- */

  /** Nimmt einen Zug in die Warteschlange. Kommen viele auf einmal, zum Beispiel nach dem Neuladen, wird vorgespult. */
  show(st, ev = []) { this.queue.push({ st, ev: [...ev] }); if (this.queue.length > 8) { const last = this.queue.at(-1); this.jump(last.st); this.settle(); } }
  /** Springt ohne Bewegung zu einem Stand. */
  jump(st) { this.queue = []; this.act = null; this.st = st; this.after(st); }
  get busy() { return !!this.act || this.queue.length > 0; }
  settle() { if (!this.busy) this.idle(); }
  next() {
    const q = this.queue[0]; if (!q) return; const e = q.ev.shift(); if (!e) { this.queue.shift(); this.st = q.st; this.after(q.st); if (!this.queue.length) this.idle(); return; }
    const d = this.times[e.k] ?? 0.3; this.act = { ...e, t: 0, d: typeof d === 'function' ? d(e) : d }; this.begin(this.act);
  }
  /** Wie weit ist die laufende Bewegung, von 0 bis 1? */
  get part() { return this.act ? clamp(this.act.t / this.act.d) : 0; }
  /** Welche Züge darf ich gerade machen? Erst wenn alles gezeigt ist. Remis-Fragen stehen nicht dabei. Je Zug nur einmal ausgerechnet. */
  get options() {
    const { table } = this.match, { st } = table; if (this.busy || table.over || !st || st.turn !== this.seat) return NONE; if (this.memo?.st !== st || this.memo.ply !== st.ply) this.memo = { st, ply: st.ply, list: table.rules.moves(st).filter(m => m < 30000) }; return this.memo.list;
  }
  /** Bin ich wirklich am Zug, und ist alles gezeigt? */
  get mine() { const { st, over } = this.match.table; return !this.busy && !over && !!st && (st.who ?? st.turn) === this.seat; }

  frame(ms) {
    if (!this.live) return; const dt = Math.min(0.05, this.last ? (ms - this.last) / 1000 : 0.016); this.last = ms; this.t += dt; this.fx.update(dt);
    // Liegt schon mehr bereit, geht es etwas flotter.
    if (this.act) { this.act.t += dt * (this.queue.length > 3 ? 2.4 : 1); if (this.act.t >= this.act.d) { const e = this.act; this.act = null; this.apply(e); } } if (!this.act && this.queue.length && this.w) this.next();
    if (this.w) { const { c } = this; c.setTransform(this.d, 0, 0, this.d, 0, 0); c.clearRect(0, 0, this.w, this.h); c.save(); this.draw(c); c.restore(); this.fx.draw(c); } requestAnimationFrame(t => this.frame(t));
  }
}
