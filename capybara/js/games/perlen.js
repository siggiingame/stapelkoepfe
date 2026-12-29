// Perlenbad: Badeperlen nach Farben sortieren. Jede Flasche soll am Ende nur eine Farbe haben.

import { INK, P, E, R, ink, line, flat, inside, at, cel, starPath, HEART, clamp, button, hit, backdrop, say } from './kit.js';
import { perlenLevel, pour, sorted, pourable, TUBE, solvePerlen } from './levels.js';
import { play } from '../sound.js';
import { buzz } from '../haptic.js';

const COLS = ['#ff5d6c', '#ffb02e', '#ffe14d', '#5fcf6a', '#3fc6e0', '#4f7be8', '#a46ae8', '#ff8fc0', '#a0703f', '#f4f4f4'];
/** Jede Farbe hat ein eigenes Zeichen, damit man sie auch ohne Farben auseinanderhält. */
function mark(c, i) {
  const k = 'rgba(255,255,255,.85)', d = 'rgba(59,35,23,.55)';
  switch (i) {
    case 0: flat(c, E(0, 0, 5), k); break; case 1: line(c, E(0, 0, 6), 3, k); break; case 2: flat(c, starPath(7, 0.45), d); break;
    case 3: line(c, 'M-6 0 H6 M0 -6 V6', 3, k); break; case 4: flat(c, P('M0 -7 L7 0 L0 7 L-7 0Z'), k); break; case 5: at(c, 0, -1, () => flat(c, P(HEART), k), 0, 0.5); break;
    case 6: line(c, 'M-6 -4 L0 4 L6 -4', 3, k); break; case 7: flat(c, R(-5, -5, 10, 10, 2), k); break; case 8: line(c, 'M-6 6 L6 -6', 3, k); break; default: flat(c, E(0, 0, 4), d);
  }
}
const BALL = 40, GAP = 2;

class Play {
  constructor(run) {
    this.run = run; this.t = 0; const lv = perlenLevel(run.seed, run.level); this.start = lv.tubes.map(t => [...t]); this.tubes = lv.tubes.map(t => [...t]);
    this.pick = -1; this.moves = []; this.bump = this.tubes.map(() => 0); this.done = false; this.hint = null; this.stuck = null; this.layout();
  }
  layout() {
    const { run } = this, n = this.tubes.length, wide = run.w > run.h * 1.1, per = wide ? n : Math.min(n, n > 6 ? Math.ceil(n / 2) : n), rows = Math.ceil(n / per);
    const th = TUBE * (BALL + GAP) + 30, room = run.h - run.top - run.bot - 110, z = Math.min(1.15, (run.fw - 16) / (per * 64), room / (rows * (th + 40)));
    this.z = z; this.spots = this.tubes.map((_, i) => { const r = Math.floor(i / per), inRow = Math.min(per, n - r * per), col = i - r * per; return { x: (col - (inRow - 1) / 2) * 64 * z, y: -run.h + run.top + 30 + (room - rows * (th + 40) * z) / 2 + (r + 1) * (th + 40) * z - 20 * z }; });
    const by = -run.bot - 50, bw = Math.min(118, (run.fw - 40) / 3); this.undoBtn = { x: -bw - 10, y: by, w: bw, h: 50, text: 'Zurück' }; this.tipBtn = { x: 0, y: by, w: bw, h: 50, text: 'Tipp' }; this.tipText(); this.resetBtn = { x: bw + 10, y: by, w: bw, h: 50, text: 'Neu' };
  }
  resize() { this.layout(); }
  /** Auf dem Knopf steht, wie viele Tipps angespart sind. */
  tipText() { if (this.tipBtn) this.tipBtn.text = `Tipp (${this.run.ctx.tips?.().n ?? 0})`; }
  paint(c) { backdrop(c, this.run, '#bfe9f5', '#fbe3f0'); }
  move() {}
  down(x, y) {
    if (this.done) return;
    if (hit(this.undoBtn, x, y)) { const m = this.moves.pop(); if (!m) return play('no'); this.tubes = m; this.pick = -1; this.hint = null; play('tap'); return this.judge(); }
    if (hit(this.resetBtn, x, y)) { this.tubes = this.start.map(t => [...t]); this.moves = []; this.pick = -1; this.hint = null; this.stuck = null; return play('whoosh'); }
    if (hit(this.tipBtn, x, y)) return this.tip();
    const z = this.z, i = this.spots.findIndex(s => Math.abs(x - s.x) < 32 * z && y < s.y + 16 * z && y > s.y - (TUBE * (BALL + GAP) + 60) * z); if (i < 0) { this.pick = -1; return; }
    if (this.pick < 0) { if (!this.tubes[i].length) return play('no'); this.pick = i; return play('tap'); }
    const a = this.pick; this.pick = -1; if (a === i) return;
    if (!pourable(this.tubes[a], this.tubes[i])) { this.bump[i] = 1; return play('no'); }
    this.moves.push(this.tubes.map(t => [...t])); if (this.moves.length > 40) this.moves.shift(); pour(this.tubes, a, i); this.bump[i] = 1; play('pop');
    const t = this.tubes[i]; if (t.length === TUBE && t.every(b => b === t[0])) { play('star'); const s = this.spots[i]; this.run.fx.stars(s.x, s.y - 100 * z, 8, 120); }
    this.hint = null;
    if (sorted(this.tubes)) { this.done = true; this.run.solve(); return; }
    this.judge();
  }
  /** Nach jedem Zug: Lässt sich die Stufe von hier aus überhaupt noch schaffen? Wenn nicht, ist sie verloren. */
  judge() {
    const path = solvePerlen(this.tubes, 200000); if (path || solvePerlen.ranOut) { this.stuck = null; return; }
    const was = this.stuck; this.stuck = this.options() ? 'sackgasse' : 'leer'; this.hint = null; if (was) return; play('over'); buzz('over');
    this.run.shake(5);
  }
  /** Gibt es noch einen sinnvollen Zug? Eine einfarbige Flasche in eine leere zu kippen zählt nicht. */
  options() {
    const ts = this.tubes;
    for (let a = 0; a < ts.length; a++) for (let b = 0; b < ts.length; b++) if (a !== b && pourable(ts[a], ts[b]) && !(ts[b].length === 0 && ts[a].every(x => x === ts[a][0]))) return true;
    return false;
  }
  /** Zeigt den nächsten guten Zug. Führt kein Weg mehr zum Ziel, steht da, dass die Runde verloren ist. */
  tip() {
    this.pick = -1; if (this.hint) return; const left = this.run.ctx.tips?.() || { n: 0, next: 4 };
    if (!left.n) { play('no'); buzz('tap'); return this.run.fx.word(`Kein Tipp mehr. Nächster in ${left.next} ${left.next === 1 ? 'Stufe' : 'Stufen'}.`, 0, -this.run.bot - 130, { size: 22, life: 1.6, rot: 0 }); }
    const path = solvePerlen(this.tubes, 200000);
    if (path?.length) { this.run.ctx.useTip?.(); this.tipText(); this.hint = { a: path[0][0], b: path[0][1], t: 0 }; this.stuck = null; return play('star'); }
    // Suche zu früh abgebrochen: nicht als verloren melden
    if (solvePerlen.ranOut && this.options()) { play('no'); return this.run.fx.word('Gerade kein Tipp, probier weiter!', 0, -this.run.h / 2, { size: 28, life: 1.4 }); }
    this.hint = null; this.stuck = this.options() ? 'sackgasse' : 'leer'; play('over');
    this.run.fx.word(this.stuck === 'leer' ? 'Keine Züge mehr!' : 'Sackgasse!', 0, -this.run.h / 2, { size: 40, life: 1.4 });
  }
  update(dt) { this.t += dt; this.bump = this.bump.map(b => Math.max(0, b - dt * 4)); if (this.hint) this.hint.t += dt; }
  draw(c) {
    const z = this.z;
    this.tubes.forEach((t, i) => {
      const s = this.spots[i], h = TUBE * (BALL + GAP) + 20, full = t.length === TUBE && t.every(b => b === t[0]);
      at(c, s.x, s.y + Math.sin(this.bump[i] * 9) * 4, () => {
        const glass = R(-28, -h - 10, 56, h + 10, 22); flat(c, glass, '#ffffff', 0.55); flat(c, R(-26, -h - 26, 52, 18, 7), full ? '#ffd23f' : '#ffb3c6');
        t.forEach((b, j) => { const lift = i === this.pick && j === t.length - 1 ? -34 - Math.sin(this.t * 8) * 3 : 0; at(c, 0, -BALL / 2 - 8 - j * (BALL + GAP) + lift, () => { cel(c, E(0, 0, BALL / 2 - 1), COLS[b], 'rgba(0,0,0,.18)', -3, -3, 3.5); flat(c, E(-6, -7, 6, 4, -0.5), '#fff', 0.6); mark(c, b); }); });
        line(c, glass, 4.5); line(c, R(-26, -h - 26, 52, 18, 7), 4); inside(c, glass, () => { c.globalAlpha = 0.5; line(c, `M-16 ${-h + 10} V-20`, 5, '#fff'); });
      }, 0, z);
    });
    // Tipp: Pfeil von der einen Flasche zur anderen, beide leuchten
    if (this.hint) {
      const A = this.spots[this.hint.a], B = this.spots[this.hint.b], top = s => s.y - (TUBE * (BALL + GAP) + 50) * z, glow = 0.5 + Math.sin(this.hint.t * 7) * 0.3;
      for (const s of [A, B]) { c.save(); c.globalAlpha = glow; line(c, R(s.x - 34 * z, top(s) - 4 * z, 68 * z, (TUBE * (BALL + GAP) + 64) * z, 26 * z), 6, '#ffd23f'); c.restore(); }
      const ax = A.x, ay = top(A) - 18, bx = B.x, by = top(B) - 18, mx = (ax + bx) / 2, my = Math.min(ay, by) - 60 - Math.abs(ax - bx) * 0.15, bob = Math.sin(this.hint.t * 6) * 4;
      line(c, `M${ax} ${ay + bob} Q${mx} ${my + bob} ${bx} ${by + bob}`, 9, INK); line(c, `M${ax} ${ay + bob} Q${mx} ${my + bob} ${bx} ${by + bob}`, 5, '#ffd23f');
      at(c, bx, by + bob, () => { flat(c, P('M0 10 L-13 -8 L13 -8Z'), INK); flat(c, P('M0 5 L-8 -5 L8 -5Z'), '#ffd23f'); });
      say(c, 'Von hier nach dort', 0, -this.run.bot - 100, 20);
    }
    // Verloren: Hinweis über den Flaschen
    if (this.stuck) {
      const y = -this.run.h / 2 + 40, w = Math.min(340, this.run.fw - 30);
      cel(c, R(-w / 2, y - 58, w, 116, 20), '#fff8ee', '#f0dcc8', 0, 0, 4);
      say(c, 'Verloren!', 0, y - 26, 30, '#d8434f');
      say(c, this.stuck === 'leer' ? 'Es gibt keine Züge mehr.' : 'Diese Stufe ist nicht mehr zu schaffen.', 0, y + 8, w < 330 ? 16 : 18);
      say(c, 'Nimm Züge zurück oder fang neu an.', 0, y + 34, 15, '#8a6a58');
    }
    button(c, this.undoBtn, this.moves.length > 0); button(c, this.tipBtn, !this.stuck && (this.run.ctx.tips?.().n ?? 0) > 0); button(c, this.resetBtn);
  }
}

export const perlen = {
  name: 'Perlenbad', unit: 'Stufen', short: 'Sortier die Badeperlen!', lives: 0, timed: false, puzzle: true, Play,
  how: 'Tipp eine Flasche an und dann eine andere: Die obersten Perlen rutschen hinüber, wenn dort Platz ist und die Farbe passt. Am Ende hat jede Flasche nur eine Farbe. Kommst du nicht weiter, zeigt dir ein Tipp den nächsten Zug. Du startest mit einem Tipp, alle vier geschafften Stufen kommt einer dazu, und du kannst sie ansparen.',
  thumb(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#bfe9f5'); g.addColorStop(1, '#fbe3f0'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    [[0, 3, 1], [1, 1, 4], [3, 0, 0]].forEach((t, i) => at(c, 48 + i * 42, 96, () => { const glass = R(-24, -88, 48, 88, 18); flat(c, glass, '#fff', 0.55); t.forEach((b, j) => at(c, 0, -16 - j * 26, () => { cel(c, E(0, 0, 12), COLS[b], 'rgba(0,0,0,.18)', -2, -2, 3); mark(c, b); })); line(c, glass, 4); }));
  },
};
