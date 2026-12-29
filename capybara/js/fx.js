// Herzen, Krümel, Blasen und Comic-Wörter.

import { INK, TAU, P, E, ink, line, flat, at, starPath, HEART, rand, pick, clamp, glow } from './pen.js';

export class Effects {
  constructor() { this.list = []; this.words = []; }
  clear() { this.list.length = 0; this.words.length = 0; }

  add(kind, x, y, o = {}) {
    if (this.list.length > 220) this.list.shift();
    this.list.push({ kind, x, y, vx: 0, vy: 0, g: 0, t: 0, life: 1, s: 1, rot: 0, vr: 0, ...o });
  }
  hearts(x, y, n = 1) { for (let i = 0; i < n; i++) this.add('heart', x + rand(-34, 34), y + rand(-16, 16), { vx: rand(-26, 26), vy: rand(-120, -70), life: rand(0.9, 1.4), s: rand(0.8, 1.5), sway: rand(TAU) }); }
  crumbs(x, y, cols, n = 9) { for (let i = 0; i < n; i++) this.add('crumb', x + rand(-24, 24), y + rand(-10, 10), { vx: rand(-130, 130), vy: rand(-190, -40), g: 760, life: rand(0.5, 0.85), s: rand(3, 7), col: pick(cols), vr: rand(-9, 9) }); }
  stars(x, y, n = 10, r = 150) { for (let i = 0; i < n; i++) { const a = rand(TAU); this.add('star', x + Math.cos(a) * 30, y + Math.sin(a) * 30, { vx: Math.cos(a) * rand(r * 0.6, r * 1.5), vy: Math.sin(a) * rand(r * 0.6, r * 1.5), g: 90, life: rand(0.6, 1.1), s: rand(6, 13), col: pick(['#ffd23f', '#fff3b0', '#ff8fab', '#7fe0d2']), vr: rand(-5, 5) }); } }
  drops(x, y, n = 6, spread = 170, up = -160) { for (let i = 0; i < n; i++) this.add('drop', x + rand(-12, 12), y, { vx: rand(-spread, spread), vy: rand(up, up * 0.2), g: 820, life: rand(0.45, 0.8), s: rand(4, 8) }); }
  bubbles(x, y, n = 3) { for (let i = 0; i < n; i++) this.add('bubble', x + rand(-22, 22), y + rand(-12, 12), { vx: rand(-24, 24), vy: rand(-80, -32), life: rand(0.8, 1.8), s: rand(6, 15), sway: rand(TAU) }); }
  zzz(x, y) { this.add('z', x, y, { vx: 16, vy: -34, life: 2.4, s: rand(0.8, 1.25), sway: rand(TAU) }); }
  notes(x, y) { this.add('note', x + rand(-30, 30), y, { vx: rand(-20, 20), vy: -56, life: 1.5, s: 1, sway: rand(TAU) }); }
  confetti(l, r, y, n = 60) { for (let i = 0; i < n; i++) this.add('confetti', rand(l, r), y - rand(0, 220), { vx: rand(-40, 40), vy: rand(60, 200), g: 90, life: rand(1.8, 3), s: rand(6, 11), col: pick(['#ff6f91', '#ffd23f', '#5cc8f2', '#8fd96a', '#c79bff']), vr: rand(-8, 8), rot: rand(TAU) }); }

  /** Schimmer um ein Capybara mit komplettem Set. kind ist eine der Teilchenarten von oben. */
  aura(kind, x, y, w, h, n = 1, col) {
    for (let i = 0; i < n; i++) {
      const o = { x: x + rand(-w, w), y: y - rand(0, h) }, up = { vx: rand(-18, 18), vy: rand(-70, -30), life: rand(1.1, 1.9), s: rand(0.7, 1.2), sway: rand(TAU), col };
      if (kind === 'snow' || kind === 'petal' || kind === 'leaf') this.add(kind, o.x, y - h - rand(0, 40), { vx: rand(-20, 20), vy: rand(30, 60), life: rand(2, 3), s: rand(5, 9), vr: rand(-2, 2), sway: rand(TAU), col: col || (kind === 'leaf' ? pick(['#ff9f45', '#e2722a', '#ffd06a']) : '#ffc2d8') });
      else if (kind === 'heart') this.hearts(o.x, o.y, 1);
      else if (kind === 'star') this.add('star', o.x, o.y, { ...up, s: rand(6, 10), col: col || pick(['#ffd23f', '#fff1a6', '#ffb020']) });
      else if (kind === 'bubble') this.bubbles(o.x, o.y, 1);
      else if (kind === 'note') this.notes(o.x, o.y);
      else if (kind === 'confetti') this.add('confetti', o.x, y - h, { vx: rand(-40, 40), vy: rand(40, 120), g: 60, life: rand(1.4, 2.2), s: rand(6, 10), vr: rand(-6, 6), col: pick(['#ff6f91', '#ffd23f', '#6fe0d2', '#b67cff', '#7ccf5f']) });
      else if (kind === 'bat') this.add('bat', o.x, o.y, { ...up, vx: rand(-60, 60), s: rand(0.7, 1.1) });
      else if (kind === 'pixel') this.add('pixel', o.x, o.y, { ...up, s: rand(6, 11), col: col || pick(['#4fb3ff', '#7ccf5f', '#ffd23f', '#ff6f91']) });
      else this.add(kind, o.x, o.y, up);
    }
  }

  /** Ein Wort wie im Comic: MAMPF! */
  word(text, x, y, { col = '#ffd23f', size = 40, life = 0.95, rot = rand(-0.16, 0.16), burst = false } = {}) { if (this.words.length > 5) this.words.shift(); this.words.push({ text, x, y, col, size, life, rot, burst, t: 0 }); }

  update(dt) {
    for (const p of this.list) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; if (p.sway !== undefined) p.x += Math.sin(p.t * 5 + p.sway) * 22 * dt; }
    this.list = this.list.filter(p => p.t < p.life);
    for (const w of this.words) w.t += dt; this.words = this.words.filter(w => w.t < w.life);
  }

  draw(c) {
    for (const p of this.list) {
      const k = p.t / p.life, a = k > 0.7 ? (1 - k) / 0.3 : 1;
      c.save(); c.globalAlpha = p.kind === 'steam' ? 1 : clamp(a); c.translate(p.x, p.y); if (p.rot) c.rotate(p.rot);
      switch (p.kind) {
        case 'heart': { const s = p.s * Math.min(1, p.t * 7); c.scale(s, s); ink(c, P(HEART), '#ff5d7e', 3.4); flat(c, E(-5, -5, 2.4, 1.8, -0.6), '#fff'); break; }
        case 'crumb': c.fillStyle = p.col; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.rect(-p.s / 2, -p.s / 2, p.s, p.s); c.fill(); c.stroke(); break;
        case 'star': ink(c, starPath(p.s), p.col, 3); break;
        case 'drop': ink(c, P('M0 -9 C5 -1 6 3 0 7 C-6 3 -5 -1 0 -9Z'), '#8fe3ff', 2.6, '#2b8aa3'); break;
        case 'bubble': flat(c, E(0, 0, p.s), '#e6fbff', 0.55); line(c, E(0, 0, p.s), 2.4, '#7fc9dd'); flat(c, E(-p.s * 0.35, -p.s * 0.35, p.s * 0.24), '#fff'); break;
        case 'confetti': c.scale(1, Math.cos(p.t * 9 + p.x)); c.fillStyle = p.col; c.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66); break;
        case 'note': { const s = p.s; c.scale(s, s); line(c, 'M-4 6 V-14 L8 -18 V2', 4); flat(c, E(-8, 7, 5.5, 4.4, -0.3), INK); flat(c, E(4, 3, 5.5, 4.4, -0.3), INK); break; }
        case 'z': { const s = p.s * (0.5 + Math.min(1, p.t) * 0.7); c.scale(s, s); c.rotate(-0.12); const z = 'M-9 -10 H9 L-9 10 H9'; line(c, z, 10, '#fff'); line(c, z, 4.6, '#5b4bb5'); break; }
        case 'puff': flat(c, E(0, 0, p.s * (1 + k)), '#fff', 0.7 * (1 - k)); break;
        case 'steam': glow(c, 0, 0, p.s * (1 + k * 0.9), '255,255,255', 0.5 * Math.sin(k * Math.PI)); break;
        case 'leaf': case 'petal': case 'snow':
          if (p.kind === 'snow') flat(c, E(0, 0, p.s * 0.5), '#fff', 0.95);
          else ink(c, P('M0 0 C4 -8 12 -8 16 0 C12 6 4 6 0 0Z'), p.col, 2, p.kind === 'leaf' ? '#8a4a1a' : '#d9709a');
          break;
        case 'spark': { const k = p.s * (0.6 + 0.4 * Math.sin(p.t * 14)); c.scale(k, k); flat(c, starPath(9, 0.28), p.col || '#fff6b0'); flat(c, E(0, 0, 2.4), '#fff'); break; }
        case 'ember': { flat(c, E(0, 0, p.s * 1.8), '#ff7b2e', 0.35); flat(c, E(0, 0, p.s), p.col || '#ffd23f'); break; }
        case 'bat': { c.scale(p.s, p.s * (0.7 + 0.3 * Math.abs(Math.sin(p.t * 16)))); flat(c, P('M0 4 C-6 -2 -12 -8 -22 -6 C-18 -2 -18 2 -20 6 C-14 4 -8 6 0 10 C8 6 14 4 20 6 C18 2 18 -2 22 -6 C12 -8 6 -2 0 4Z'), '#3b3346'); break; }
        case 'pixel': c.fillStyle = p.col || '#4fb3ff'; c.fillRect(-p.s / 2, -p.s / 2, p.s, p.s); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(-p.s / 2, -p.s / 2, p.s, p.s); break;
        // Effekte der Popkultur-Sets
        case 'wheel': c.rotate(p.t * 8); ink(c, E(0, 0, 9 * p.s), '#f4f1ff', 3); line(c, 'M-5 0 H5 M0 -5 V5', 2.5); break;
        case 'chat': c.scale(p.s, p.s); ink(c, P('M-14 -10 H14 Q18 -10 18 -6 V6 Q18 10 14 10 H-2 L-8 16 L-7 10 H-14 Q-18 10 -18 6 V-6 Q-18 -10 -14 -10Z'), '#ffffff', 2.6); at(c, 0, 0, () => flat(c, P(HEART), '#ff6f91'), 0, 0.55); break;
        case 'zigzag': line(c, 'M-14 6 L-6 -6 L2 6 L10 -6 L18 6', 5 * p.s, Math.floor(p.t * 6) % 2 ? '#ff4fa3' : '#3ff2ff'); break;
        case 'firefly': { const k = 0.5 + 0.5 * Math.sin(p.t * 9 + p.x); glow(c, 0, 0, 16 * p.s, '255,240,140', 0.7 * k); flat(c, E(0, 0, 3.5 * p.s), '#fff6b0'); break; }
        case 'bean': c.rotate(p.t * 3); ink(c, E(0, 0, 7 * p.s, 9 * p.s), '#6b4229', 2.4); line(c, `M-2 ${-7 * p.s} Q3 0 -1 ${7 * p.s}`, 2, '#a8774f'); break;
        case 'ball': c.rotate(p.t * 5); c.scale(p.s, p.s); ink(c, E(0, 0, 11), '#ffffff', 2.6); flat(c, P('M0 -4 L4 -1 L2.5 4 H-2.5 L-4 -1Z'), INK); break;
        case 'smoke': flat(c, E(0, 0, (10 + k * 18) * p.s), '#d8d6e2', 0.55 * (1 - k)); break;
        case 'ghost': c.scale(p.s, p.s); ink(c, P('M-12 12 V-4 C-12 -18 12 -18 12 -4 V12 L6 8 L0 12 L-6 8Z'), '#ffffff', 2.4); flat(c, E(-4, -4, 2, 3), INK); flat(c, E(4, -4, 2, 3), INK); break;
        case 'rune': line(c, 'M0 -12 V12 M0 -12 L8 -4 M0 0 L8 8', 4 * p.s, '#6fb8ff'); break;
        case 'dust': flat(c, E(0, 0, (8 + k * 14) * p.s), '#d9b98a', 0.6 * (1 - k)); break;
        case 'check': { c.scale(p.s, p.s); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#2a2a36' : '#ffffff'; c.fillRect(-12 + i * 8, -8 + j * 8, 8, 8); } c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(-12, -8, 24, 16); break; }
        case 'code': c.font = `400 ${16 * p.s}px "Lilita One", sans-serif`; c.textAlign = 'center'; c.fillStyle = Math.floor(p.x) % 2 ? '#45eaff' : '#ff4fd8'; c.fillText(Math.floor(p.x) % 3 ? '</>' : '{ }', 0, 0); break;
        case 'comet': line(c, `M0 0 L${-26 * p.s} ${18 * p.s}`, 5, 'rgba(95,240,200,.6)'); flat(c, starPath(8 * p.s, 0.42), '#fff6c0'); break;
        case 'shadow': flat(c, E(0, 0, (12 + k * 10) * p.s, (18 + k * 14) * p.s), '#1a1830', 0.7 * (1 - k)); flat(c, E(-3, -4, 2, 3), '#f0c95a', 1 - k); flat(c, E(3, -4, 2, 3), '#f0c95a', 1 - k); break;
        case 'coin': { c.scale(Math.cos(p.t * 9) * p.s, p.s); ink(c, E(0, 0, 12), '#ffd23f', 3.4); flat(c, E(0, 0, 6), '#ffb52e'); break; }
      }
      c.restore();
    }
    for (const w of this.words) {
      const k = w.t / w.life, pop = k < 0.18 ? 0.4 + k / 0.18 * 0.78 : k < 0.3 ? 1.18 - (k - 0.18) / 0.12 * 0.18 : 1;
      c.save(); c.translate(w.x, w.y - k * 20); c.rotate(w.rot); c.scale(pop, pop); c.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1;
      c.font = `400 ${w.size}px "Lilita One", "Nunito", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      if (w.burst) { const r = c.measureText(w.text).width * 0.62 + 16; c.save(); c.scale(1, 0.62); ink(c, starPath(r, 0.78, 14), '#fff', 6); c.restore(); }
      c.lineJoin = 'round'; c.lineWidth = w.size * 0.24; c.strokeStyle = INK; c.strokeText(w.text, 0, 0); c.fillStyle = w.col; c.fillText(w.text, 0, 0);
      c.restore();
    }
  }
}
