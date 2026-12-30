// Das Spielfeld einer Partie mit Freunden: zeigt jeden Zug als kleine Bewegung und nimmt Tipps entgegen.

import { h } from '../ui.js';
import { Effects } from '../fx.js';
import { play } from '../sound.js';
import { buzz } from '../haptic.js';
import { sprite } from '../games/kit.js';
import { E, ink, line, clamp } from '../pen.js';
import { pace } from '../pace.js';
import { TRACK, HOUSE } from './rules.js';
import * as A from './art.js';

const ease = t => t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;

export class Field {
  /** match: die Partie, move(zug): mein Zug, idle(): alles gezeigt, was da ist. */
  constructor(box, match, { move, idle }) {
    Object.assign(this, { box, match, move, idle }); this.k = h('canvas', { role: 'img', 'aria-label': 'Spielfeld' }); box.replaceChildren(this.k); this.c = this.k.getContext('2d'); this.fx = new Effects(); this.live = true; this.t = 0;
    this.ludo = match.t === 'aergern'; this.seat = match.seat; this.n = match.roster.length; this.turn = this.ludo ? A.turnFor(this.n, this.seat) : 0; this.queue = []; this.act = null; this.st = null; this.face = 0; this.roll = 0; this.keys = 0;
    this.k.addEventListener('pointerdown', e => this.tap(e)); this.ro = new ResizeObserver(() => this.size()); this.ro.observe(box); this.size(); requestAnimationFrame(t => this.frame(t));
  }
  end() { this.live = false; this.ro.disconnect(); this.k.width = this.k.height = 0; }
  size() {
    const b = this.box.getBoundingClientRect(); if (!b.width || !b.height) return; const d = Math.min(devicePixelRatio || 1, pace.quality); this.d = d; this.w = b.width; this.h = b.height; this.k.width = Math.round(b.width * d); this.k.height = Math.round(b.height * d);
    // Alles in eigenen Einheiten: Das Ärgern-Brett ist 11,5 Kästchen breit, das andere 340 Einheiten.
    this.z = this.ludo ? Math.min(b.width, b.height, 760) / 11.6 : Math.min(b.width, b.height, 560) / 340; const s = this.z * d;
    if (this.ludo) { const px = 11.6 * this.z; this.bg = sprite(px, px, d, c => A.board(c, this.z, this.n, this.turn), 0.8 * this.z, 0.8 * this.z); this.pawns = this.match.roster.map((p, i) => [{ open: 0.2 }, { eyes: 'happy', open: 0.7 }, { eyes: 'closed', mouth: 'o', brow: -1 }].map(pose => sprite(60, 90, s / 33, c => A.pawn(c, i, p.capy, 0.86, pose), 30, 76))); }
    else { this.bg = sprite(340, 340, s, A.grid); this.stones = [0, 1].map(i => [{}, { eyes: 'happy', open: 0.8 }, { eyes: 'closed', mouth: 'sad' }].map(p => sprite(100, 110, s, c => A.stone(c, i, 88, p), 50, 60))); }
  }
  /** Mitte des Bretts auf der Fläche. */
  get ox() { return this.w / 2 - (this.ludo ? 5 * this.z : 0); }
  get oy() { return this.h / 2 - (this.ludo ? 5 * this.z : 0); }

  /* ---------- Züge ---------- */

  /** Nimmt einen Zug in die Warteschlange. Kommen viele auf einmal, zum Beispiel nach dem Neuladen, wird vorgespult. */
  show(st, ev = []) { this.queue.push({ st, ev: [...ev] }); if (this.queue.length > 8) { const last = this.queue.pop(); this.queue = []; this.act = null; this.st = last.st; this.face = last.st.die || this.face; this.settle(); } }
  get busy() { return !!this.act || this.queue.length > 0; }
  settle() { if (!this.busy) this.idle(); }
  next() {
    const q = this.queue[0]; if (!q) return; const e = q.ev.shift(); if (!e) { this.queue.shift(); this.st = q.st; if (q.st.die) this.face = q.st.die; if (!this.queue.length) this.idle(); return; }
    this.act = { ...e, t: 0, ...{ wurf: { d: 0.75 }, zug: { d: e.from < 0 ? 0.45 : 0.17 * (e.to - e.from) }, raus: { d: 0.85 }, setzen: { d: 0.4 }, pech: { d: 0.55 }, weg: { d: 0.4 } }[e.k] };
    if (e.k === 'wurf') { play('wurf'); this.act.spin = 0; } if (e.k === 'setzen') play('pop'); if (e.k === 'pech' && e.seat === this.seat) play('no');
    if (e.k === 'raus') { play('boing'); const [x, y] = this.xy(e.seat, e.from, e.i); this.fx.word(['Hoppla!', 'Platsch!', 'Ab nach Hause!'][(e.from + e.i) % 3], clamp(x, 80, this.w - 80), y - 40, { size: 30, burst: true }); this.fx.drops(x, y, 9, 120, -200); if (e.seat === this.seat) buzz('over'); }
  }
  /** Ist eine Bewegung zu Ende, steht die Figur dort, wo sie hingehört. */
  apply(e) {
    const { st } = this; if (e.k === 'setzen') { st.cells = [...st.cells]; st.cells[e.i] = e.seat; const [x, y] = this.cell(e.i); this.fx.stars(x, y, 6, 90); }
    if (e.k === 'zug') { st.pos = st.pos.map(r => [...r]); st.pos[e.seat][e.i] = e.to; const [x, y] = this.xy(e.seat, e.to, e.i); if (e.to >= TRACK) { play('splash'); this.fx.bubbles(x, y, 8); if (e.seat === this.seat) this.fx.hearts(x, y - 20, 3); } else { play('land'); this.fx.add('dust', x, y, { life: 0.4, s: 0.8 }); } }
    if (e.k === 'raus') { st.pos = st.pos.map(r => [...r]); st.pos[e.seat][e.i] = HOUSE; } if (e.k === 'wurf') { this.face = e.die; if (e.die === 6) { play('star'); this.fx.stars(...this.dieAt(), 8, 110); } else play('click'); }
  }

  /* ---------- Orte ---------- */

  xy(seat, pos, i) { const [x, y] = A.placeOf(this.n, seat, this.turn, pos, i); return [this.ox + x * this.z, this.oy + y * this.z]; }
  cell(i) { return [this.ox + (i % 3 - 1) * 100 * this.z, this.oy + (Math.floor(i / 3) - 1) * 100 * this.z]; }
  dieAt() { return [this.ox + 5 * this.z, this.oy + 5 * this.z]; }
  /** Welche Züge gehen gerade? Erst wenn alles gezeigt ist. */
  get options() { const { table } = this.match; return this.busy || table.over || !table.st || table.st.turn !== this.seat ? [] : table.rules.moves(table.st); }

  tap(e) {
    const b = this.k.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, list = this.options; if (!list.length) return; let best = null, near = Infinity;
    if (!this.ludo) for (const i of list) { const [cx, cy] = this.cell(i), d = Math.max(Math.abs(x - cx), Math.abs(y - cy)); if (d < 50 * this.z && d < near) { near = d; best = i; } }
    if (this.ludo) {
      if (list[0] === 'w') { const [cx, cy] = this.dieAt(); if (Math.hypot(x - cx, y - cy) < this.z * 1.5) best = 'w'; }
      else for (const i of list) { const pos = this.st.pos[this.seat][i], to = this.match.table.rules.to(this.match.table.st, i); for (const [p, r] of [[pos, 1.15], [to, 0.75]]) { const [cx, cy] = this.xy(this.seat, p, i), d = Math.hypot(x - cx, y - (cy - (p === pos ? this.z * 0.35 : 0))); if (d < this.z * r && d < near) { near = d; best = i; } } }
    }
    if (best !== null) { this.move(best); buzz('tap'); }
  }

  /* ---------- Malen ---------- */

  frame(ms) {
    if (!this.live) return; const dt = Math.min(0.05, this.last ? (ms - this.last) / 1000 : 0.016); this.last = ms; this.t += dt; this.fx.update(dt);
    // Liegt schon mehr bereit, geht es etwas flotter.
    if (this.act) { this.act.t += dt * (this.queue.length > 3 ? 2.4 : 1); if (this.act.k === 'zug' && this.act.from >= 0) { const k = Math.floor(this.act.t / 0.17); if (k !== this.act.step) { this.act.step = k; if (this.act.t < this.act.d) play('jump'); } } if (this.act.t >= this.act.d) { const e = this.act; this.act = null; this.apply(e); } } if (!this.act && this.queue.length && this.st) this.next();
    const { c } = this; c.setTransform(this.d, 0, 0, this.d, 0, 0); c.clearRect(0, 0, this.w, this.h); if (this.st) { c.save(); if (this.ludo) this.drawLudo(c); else this.drawTtt(c); c.restore(); } this.fx.draw(c); requestAnimationFrame(t => this.frame(t));
  }
  drawTtt(c) {
    const { st, z, act } = this, win = st.line, on = this.options, pulse = Math.sin(this.t * 4) * 0.5 + 0.5; c.translate(this.ox, this.oy); c.scale(z, z); this.bg.draw(c, 0, 0);
    st.cells.forEach((who, i) => {
      const x = (i % 3 - 1) * 100, y = (Math.floor(i / 3) - 1) * 100; if (who < 0) { if (on.includes(i)) { c.globalAlpha = 0.35 + pulse * 0.4; line(c, E(x, y, 15 + pulse * 3), 4, this.seat ? '#2b8fc0' : '#e07f12'); c.globalAlpha = 1; } return; }
      const hot = win?.includes(i), hop = hot ? Math.abs(Math.sin(this.t * 5 + win.indexOf(i) * 0.8)) * 14 : 0; if (hot) { c.globalAlpha = 0.9; ink(c, E(x, y, 47), '#fff1a6', 4); c.globalAlpha = 1; } this.stones[who][win ? hot ? 1 : 2 : 0].draw(c, x, y - hop, hot ? Math.sin(this.t * 5 + i) * 0.08 : 0);
    });
    if (act?.k === 'setzen') { const k = act.t / act.d, x = (act.i % 3 - 1) * 100, y = (Math.floor(act.i / 3) - 1) * 100, s = k < 0.6 ? 1.35 - k * 0.6 : 0.99 + Math.sin(k * 9) * 0.05; this.stones[act.seat][1].draw(c, x, y - (1 - ease(Math.min(1, k * 1.5))) * 70, 0, s); }
    if (win) { const k = clamp((this.t - (this.won ??= this.t)) * 2.4), p = i => [(i % 3 - 1) * 100, (Math.floor(i / 3) - 1) * 100], [a, b] = [p(win[0]), p(win[2])]; c.lineCap = 'round'; for (const [w, col] of [[15, '#3b2317'], [8, '#ffd23f']]) { c.lineWidth = w; c.strokeStyle = col; c.globalAlpha = 0.8; c.beginPath(); c.moveTo(...a); c.lineTo(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k); c.stroke(); } c.globalAlpha = 1; } else this.won = null;
  }
  drawLudo(c) {
    const { st, z, act, seat } = this, on = this.options, pulse = Math.sin(this.t * 5) * 0.5 + 0.5; c.save(); c.translate(this.ox, this.oy); this.bg.draw(c, 0, 0); c.restore();
    // Mögliche Ziele leuchten.
    if (on.length && on[0] !== 'w') for (const i of on) { const [x, y] = this.xy(seat, this.match.table.rules.to(this.match.table.st, i), i); c.globalAlpha = 0.5 + pulse * 0.5; line(c, E(x, y, z * (0.36 + pulse * 0.1)), 4, '#fff'); line(c, E(x, y, z * (0.42 + pulse * 0.1)), 2.5, '#3b2317'); c.globalAlpha = 1; }
    const all = []; st.pos.forEach((row, s) => row.forEach((pos, i) => { if (st.out.includes(s) && !(act?.seat === s)) return; let [x, y] = this.xy(s, pos, i), hop = 0, mood = st.over && st.winner === s ? 1 : 0, rot = 0;
      if (act?.k === 'zug' && act.seat === s && act.i === i) { const k = act.from < 0 ? act.t / act.d : (act.t % 0.17) / 0.17, step = act.from < 0 ? 0 : Math.floor(act.t / 0.17), a = this.xy(s, act.from < 0 ? HOUSE : act.from + step, i), b = this.xy(s, act.from < 0 ? 0 : Math.min(act.to, act.from + step + 1), i); x = a[0] + (b[0] - a[0]) * k; y = a[1] + (b[1] - a[1]) * k; hop = Math.sin(k * Math.PI) * z * (act.from < 0 ? 1.1 : 0.45); mood = 1; }
      if (act?.k === 'raus' && act.seat === s && act.i === i) { const k = act.t / act.d, b = this.xy(s, HOUSE, i); x += (b[0] - x) * ease(k); y += (b[1] - y) * ease(k); hop = Math.sin(k * Math.PI) * z * 2.6; rot = k * Math.PI * 4; mood = 2; }
      if (st.over && st.winner === s) hop = Math.abs(Math.sin(this.t * 5 + i)) * z * 0.35; if (s === seat && on.includes(i)) hop = pulse * z * 0.22; all.push([y, x, hop, s, i, mood, rot]);
    })); all.sort((a, b) => a[0] - b[0]); for (const [y, x, hop, s, , mood, rot] of all) { const k = z / 33; if (rot) { c.save(); c.translate(x, y - hop - z * 0.6); c.rotate(rot); this.pawns[s][mood].draw(c, 0, z * 0.6, 0, k); c.restore(); } else this.pawns[s][mood].draw(c, x, y - hop, 0, k); }
    // Der Würfel liegt in der Mitte.
    const [dx, dy] = this.dieAt(), rolling = act?.k === 'wurf', wait = on[0] === 'w', shown = rolling ? 1 + Math.floor(act.t * 17) % 6 : this.face || 1; if (act?.k === 'wurf' && act.t > act.d * 0.72) this.face = act.die;
    c.save(); c.translate(dx, dy - (rolling ? Math.abs(Math.sin(act.t / act.d * Math.PI * 2)) * z * 0.9 : wait ? pulse * z * 0.14 : 0)); if (wait) { c.globalAlpha = 0.6; line(c, E(0, 0, z * (0.85 + pulse * 0.12)), 5, '#fff'); c.globalAlpha = 1; } A.die(c, rolling && act.t > act.d * 0.72 ? act.die : shown, z * (wait || rolling ? 1.25 : 1.05), rolling ? (1 - act.t / act.d) * 9 : 0.08); c.restore();
  }
}
