// Bringt ein gezeichnetes Capybara zum Leben: atmen, blinzeln, schauen, hüpfen, reagieren.

import { drawCapy } from './capy.js';
import { INK, TAU, E, flat, line, ink, clamp, lerp, rand, pick } from './pen.js';
import { growth, need, mood } from './state.js';
import { looksOf } from './genes.js';
import { traitData } from './personality.js';

/** Kleine Aufführungen und wie lange sie dauern. */
const ACTS = { yay: 1.15, no: 0.85, love: 1.5, yawn: 1.7, dance: 2.6, surprise: 0.7, wave: 1.7, shake: 0.95, hungry: 1.8, giggle: 0.9, proud: 1.6, sneeze: 1.1,
  // Posen für komplette Sets
  twirl: 1.6, bow: 1.7, heroic: 1.9, float: 2.4, flex: 1.6, salute: 1.5, conduct: 2.2, peek: 1.8, cheer: 1.6, spell: 2.0 };
export const POSES = ['twirl', 'bow', 'heroic', 'float', 'flex', 'salute', 'conduct', 'peek', 'cheer', 'spell', 'dance', 'proud'];

export class Actor {
  constructor(capy) {
    this.capy = capy; this.t = rand(10);
    this.x = 0; this.y = 0; this.s = 1;
    this.lookX = 0; this.lookY = 0; this.aim = null; this.glance = [0, 0]; this.glanceIn = 1;
    this.squash = 0; this.squashV = 0; this.hop = 0; this.hopV = 0;
    this.blinkIn = rand(1, 4); this.blink = 0;
    this.act = null; this.actT = 0; this.idleIn = rand(4, 9);
    this.open = 0; this.wantOpen = 0; this.petted = 0; this.arms = 0; this.lid = 0; this.squint = 0;
    this.hold = 0; this.holding = null; this.chew = 0; this.chewing = false;
    this.foam = []; this.towel = false; this.bare = false; this.preview = null; this.previewFur = null; this.onLand = null; this.relaxed = false;
    this.grow = growth(capy).scale;
  }

  get size() { return this.s * this.grow; }
  /** Stelle am Körper in Raum-Einheiten umrechnen. */
  spot(x, y) { return [this.x + x * this.size, this.y + (y - this.hop) * this.size]; }
  get mouthAt() { return this.spot(this.lookX * 16, -170 + this.lookY * 10); }

  do(act) { if (!ACTS[act]) return; this.act = act; this.actT = 0; this.idleIn = rand(6, 12); if (act === 'yay') this.jump(330); if (act === 'surprise') this.jump(220); if (act === 'proud') this.jump(200); }
  jump(v = 320) { if (this.hop <= 0) { this.hopV = v; this.hop = 0.01; this.squashV += 4; } }
  /** Squishy-Fell wabbelt beim Antippen viel länger nach. */
  get wobbly() { return !this.previewFur && looksOf(this.capy).x === 'wabbel'; }
  poke(v = 5) { this.squashV -= this.wobbly ? v * 2.4 : v; }
  lookAt(x, y, secs = 0.4) { const [hx, hy] = this.spot(0, -215); this.aim = { x: clamp((x - hx) / 190, -1, 1), y: clamp((y - hy) / 210, -1, 1), t: secs }; }

  /** Trifft der Punkt das Capybara? Liefert 'kopf', 'bauch' oder null. */
  hit(x, y) {
    const px = (x - this.x) / this.size, py = (y - this.y) / this.size + this.hop;
    if (Math.abs(px) < 134 && py > -385 && py < -118) return 'kopf';
    if (Math.abs(px) < 142 && py >= -118 && py < 14) return 'bauch';
    return null;
  }

  update(dt) {
    const c = this.capy, asleep = c.sleeping; this.t += dt;
    this.grow = lerp(this.grow, growth(c).scale, Math.min(1, dt * 2));
    // Federung und Sprung
    this.squashV += (-260 * this.squash - (this.wobbly ? 4.5 : 13) * this.squashV) * dt; this.squash = clamp(this.squash + this.squashV * dt, -0.32, 0.32);
    if (this.hop > 0) { this.hopV -= 1750 * dt; this.hop += this.hopV * dt; if (this.hop <= 0) { this.squashV += this.hopV * 0.0085; this.hop = 0; this.hopV = 0; this.onLand?.(); } }
    // Blick
    if (this.aim) { this.aim.t -= dt; if (this.aim.t <= 0) this.aim = null; }
    this.glanceIn -= dt; if (this.glanceIn <= 0) { this.glance = Math.random() < 0.45 ? [0, 0] : [rand(-0.7, 0.7), rand(-0.4, 0.35)]; this.glanceIn = rand(1.2, 3.8); }
    const [tx, ty] = asleep ? [0, 0.35] : this.aim ? [this.aim.x, this.aim.y] : this.glance, k = Math.min(1, dt * (this.aim ? 11 : 5));
    this.lookX = lerp(this.lookX, tx, k); this.lookY = lerp(this.lookY, ty, k);
    // Blinzeln
    this.blinkIn -= dt; if (this.blinkIn <= 0) { this.blink = 0.16; this.blinkIn = rand(1.8, 5.2); } if (this.blink > 0) this.blink -= dt;
    // Aufführung
    if (this.act) { this.actT += dt; if (this.actT >= ACTS[this.act]) this.act = null; }
    this.petted = Math.max(0, this.petted - dt);
    if (!asleep && !this.act && !this.petted && !this.hold && !this.wantOpen) {
      this.idleIn -= dt;
      if (this.idleIn <= 0) { this.idleIn = rand(6, 13); const w = need(c); if (this.setPose && !w && Math.random() < 0.45) this.do(this.setPose); else this.do(w === 'food' ? 'hungry' : w === 'energy' ? 'yawn' : mood(c) > 68 ? pick(traitData(c).idle) : pick(['wave', 'yawn', 'sneeze'])); }
    } else if (asleep) this.act = null;
    this.open = lerp(this.open, this.wantOpen, Math.min(1, dt * 14));
    this.lid = lerp(this.lid, asleep ? 1 : c.energy < 25 ? 0.5 : c.energy < 40 ? 0.26 : 0, Math.min(1, dt * 6));
    this.squint = lerp(this.squint, this.relaxed && !asleep ? 1 : 0, Math.min(1, dt * 5));
    if (this.chewing) this.chew += dt * 17;
  }

  pose() {
    const c = this.capy, t = this.t, asleep = c.sleeping, br = Math.sin(t * (asleep ? 1.5 : 2.3)), q = this.squash, w = asleep ? null : need(c), happy = mood(c);
    const p = {
      t, hop: this.hop, sx: 1 - br * (asleep ? 0.014 : 0.008) - q * 0.75, sy: 1 + br * (asleep ? 0.022 : 0.012) + q,
      lookX: this.lookX, lookY: this.lookY, tilt: Math.sin(t * 0.9) * 0.016, headY: br * 1.6,
      lid: this.lid, squint: this.squint, open: this.open, mouth: 'smile', arm: br * 0.03, ear: Math.max(0, Math.sin(t * 0.7 + c.born % 7) - 0.93) * Math.sin(t * 42) * 4,
      blush: 0.55 + clamp((happy - 40) / 60) * 0.45, dirt: clamp((62 - c.clean) / 62), towel: this.towel, hold: this.hold,
    };
    if (w === 'food') { p.mouth = 'sad'; p.brow = -1; } else if (w === 'fun') { p.mouth = 'flat'; p.brow = -0.7; } else if (w === 'clean') p.mouth = 'flat';
    else if (happy > 72 && !this.wantOpen) p.open = Math.max(p.open, 0.22);
    if (this.blink > 0 && !this.petted) p.lid = 1;
    if (this.wantOpen > 0.05) { p.mouth = 'smile'; p.brow = 0; }
    if (this.petted) { p.eyes = 'happy'; p.mouth = 'smile'; p.brow = 0; p.blush = 1; p.open = Math.max(p.open, 0.3); p.tilt += Math.sin(t * 7) * 0.05; }
    if (this.chewing) { p.mouth = 'chew'; p.chew = this.chew; p.headY += Math.sin(this.chew) * 3; p.brow = 0; p.eyes = 'happy'; }
    if (asleep) { p.tilt = 0.07 + Math.sin(t * 0.75) * 0.012; p.mouth = 'smile'; p.open = 0; p.lid = 1; p.brow = 0; if (this.petted) { p.eyes = 'closed'; p.blush = 1; } return p; }

    const a = this.act, k = this.actT / (ACTS[a] || 1), s = Math.sin(k * Math.PI), soft = clamp(s * 3);
    if (a) p.brow = 0;
    switch (a) {
      case 'yay': p.eyes = 'happy'; p.mouth = 'smile'; p.open = Math.max(p.open, 0.75 * soft); p.arm = soft * (2.6 + Math.sin(t * 22) * 0.16); p.blush = 1; break;
      case 'proud': p.eyes = 'star'; p.mouth = 'smile'; p.open = 0.6 * soft; p.arm = soft * 1.0; p.blush = 1; break;
      case 'love': p.eyes = 'heart'; p.mouth = 'smile'; p.open = 0.4 * soft; p.tilt += Math.sin(t * 6) * 0.07; p.blush = 1; break;
      case 'no': p.eyes = 'squeeze'; p.mouth = 'flat'; p.open = 0; p.lookX += Math.sin(k * TAU * 2.5) * 0.9 * s; break;
      case 'yawn': p.lid = Math.max(p.lid, s > 0.35 ? 1 : 0.4); p.mouth = 'smile'; p.open = s * 1.15; p.tilt += s * -0.08; p.headY -= s * 5; if (k > 0.2 && k < 0.85) p.armR = 0.2 - 2.35 * soft * 0.9; break;
      case 'dance': p.lean = Math.sin(t * 8.5) * 0.075 * soft; p.tilt += Math.sin(t * 8.5 + 1) * 0.09 * soft; p.armL = -0.44 + soft * (1.5 + Math.sin(t * 8.5) * 0.9); p.armR = -0.44 + soft * (1.5 - Math.sin(t * 8.5) * 0.9); p.eyes = 'happy'; p.mouth = 'smile'; p.open = 0.45 * soft; p.hop += Math.abs(Math.sin(t * 8.5)) * 9 * soft; break;
      case 'surprise': p.eyes = 'wide'; p.mouth = 'o'; p.arm = soft * 1.5; break;
      case 'wave': p.armR = -0.44 + soft * (2.75 + Math.sin(t * 13) * 0.32); p.tilt += 0.06 * soft; p.mouth = 'smile'; p.open = Math.max(p.open, 0.35 * soft); break;
      case 'shake': p.eyes = 'squeeze'; p.lean = Math.sin(t * 46) * 0.07 * s; p.tilt = Math.sin(t * 46 + 1.4) * 0.16 * s; p.mouth = 'smile'; break;
      case 'hungry': p.mouth = 'sad'; p.brow = -1; p.armL = lerp(-0.44, -1.0, soft); p.armR = lerp(-0.44, -1.0 + Math.sin(t * 7) * 0.12, soft); p.lookY = 0.7 * soft; break;
      case 'giggle': p.eyes = 'happy'; p.mouth = 'smile'; p.open = 0.6 * soft; p.lean = Math.sin(t * 26) * 0.035 * s; p.arm = -0.5 * soft; p.blush = 1; break;
      case 'twirl': p.sx *= 1 - 0.32 * Math.abs(Math.sin(k * Math.PI * 2)) * soft; p.tilt += Math.sin(k * Math.PI * 4) * 0.12 * soft; p.armL = -0.44 + soft * 1.6; p.armR = -0.44 + soft * 1.6; p.eyes = 'happy'; p.open = 0.4 * soft; p.hop += s * 26; break;
      case 'bow': p.tilt += 0.32 * soft; p.headY += 16 * soft; p.lean = 0.05 * soft; p.armR = -0.44 - soft * 0.9; p.eyes = 'closed'; p.mouth = 'smile'; break;
      case 'heroic': p.armR = -0.44 + soft * 3.0; p.armL = -0.44 - soft * 0.5; p.eyes = 'star'; p.mouth = 'smile'; p.open = 0.5 * soft; p.lean = -0.04 * soft; p.hop += s * 40; p.blush = 1; break;
      case 'float': p.hop += soft * (46 + Math.sin(t * 3) * 10); p.armL = -0.44 + soft * 1.2; p.armR = -0.44 + soft * 1.2; p.eyes = 'closed'; p.mouth = 'smile'; p.tilt += Math.sin(t * 2) * 0.05; break;
      case 'flex': p.armL = -0.44 + soft * 2.2; p.armR = -0.44 + soft * 2.2; p.eyes = 'squeeze'; p.mouth = 'smile'; p.open = 0.3; p.sx *= 1 + 0.04 * soft; break;
      case 'salute': p.armR = -0.44 + soft * 2.55; p.eyes = 'happy'; p.mouth = 'smile'; p.tilt -= 0.05 * soft; break;
      case 'conduct': p.armR = -0.44 + soft * (2 + Math.sin(t * 9) * 0.7); p.armL = -0.44 + soft * (1.6 - Math.sin(t * 9) * 0.6); p.eyes = 'closed'; p.mouth = 'smile'; p.tilt += Math.sin(t * 4.5) * 0.08 * soft; break;
      case 'peek': p.lookX = Math.sin(k * TAU) * 0.9; p.armL = -0.44 + soft * 2.3; p.armR = -0.44 + soft * 2.3; p.eyes = 'wide'; p.mouth = 'o'; break;
      case 'cheer': p.armL = -0.44 + soft * (2.7 + Math.sin(t * 16) * 0.2); p.armR = -0.44 + soft * (2.7 - Math.sin(t * 16) * 0.2); p.eyes = 'happy'; p.open = 0.8 * soft; p.hop += Math.abs(Math.sin(t * 8)) * 22 * soft; break;
      case 'spell': p.armR = -0.44 + soft * (2.2 + Math.sin(t * 12) * 0.25); p.armL = -0.44 + soft * 1.1; p.eyes = k > 0.6 ? 'star' : 'closed'; p.mouth = k > 0.6 ? 'o' : 'smile'; break;
      case 'sneeze': if (k < 0.55) { p.lid = 0.5; p.open = k * 0.9; p.headY -= k * 14; } else { p.eyes = 'squeeze'; p.mouth = 'o'; p.headY += 13 * (1 - k) * 2; p.lookY = 0.7; } break;
    }
    return p;
  }

  outfit() { return this.bare ? {} : { ...this.capy.outfit, ...this.preview }; }

  draw(c, opts) { const z = this.size; c.save(); c.translate(this.x, this.y); c.scale(z, z); this.paint(c, opts); c.restore(); }

  /** Sparsame Fassung für den Hintergrund: Das Bild wird nur alle paar Augenblicke neu gemalt. px = Bildpunkte je Raum-Einheit. */
  stamp(c, px) {
    const z = this.size * px, w = Math.ceil(490 * z), h = Math.ceil(580 * z), foot = Math.round(h * 0.94), k = this.k ??= document.createElement('canvas');
    if (k.width !== w || k.height !== h) { k.width = w; k.height = h; this.due = -1; }
    if (this.t >= this.due || this.due > this.t + 1) { this.due = this.t + 0.07; const q = k.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, w, h); q.setTransform(z, 0, 0, z, w / 2, foot); this.paint(q); }
    c.drawImage(k, this.x - w / 2 / px, this.y - foot / px, w / px, h / px);
  }

  /** Malt das Capybara in seinen eigenen Einheiten, Nullpunkt zwischen den Füßen. */
  paint(c, { shadow = true } = {}) {
    const p = this.pose(); c.save();
    if (shadow) { const k = 1 - Math.min(0.55, this.hop / 300); flat(c, E(0, 2, 138 * k, 17 * k), '#2b1a10', 0.2); }
    if (this.holding) p.holding = q => this.holding(q);
    drawCapy(c, this.previewFur ? { fur: this.previewFur, hero: this.capy.hero, outfit: this.outfit() } : { fur: this.capy.fur, genes: this.capy.genes, form: this.capy.form, hero: this.capy.hero, outfit: this.outfit() }, p);
    c.translate(0, -this.hop);
    if (this.foam.length) {
      c.fillStyle = '#6fb9d6'; for (const b of this.foam) { c.beginPath(); c.arc(b.x, b.y, b.r + 2.6, 0, TAU); c.fill(); }
      c.fillStyle = '#ffffff'; for (const b of this.foam) { c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); }
      c.fillStyle = '#d6f1fb'; for (const b of this.foam) { c.beginPath(); c.arc(b.x + b.r * 0.2, b.y + b.r * 0.26, b.r * 0.55, 0, TAU); c.fill(); }
      c.fillStyle = '#ffffff'; for (const b of this.foam) { c.beginPath(); c.arc(b.x - b.r * 0.16, b.y - b.r * 0.12, b.r * 0.62, 0, TAU); c.fill(); }
    }
    if (this.capy.sleeping) { const r = 9 + 11 * (0.5 + 0.5 * Math.sin(this.t * 1.5)); flat(c, E(30 + r * 0.6, -196 + r * 0.4, r), '#d6f1fb', 0.75); line(c, E(30 + r * 0.6, -196 + r * 0.4, r), 3, '#5fa9c6'); flat(c, E(30 + r * 0.3, -196, r * 0.25), '#fff'); }
    if (this.capy.clean < 24 && !this.towel && !this.foam.length) for (let i = 0; i < 3; i++) { const a = this.t * (2.4 + i * 0.6) + i * 2.1, x = Math.cos(a) * (120 + i * 16), y = -250 - i * 34 + Math.sin(a * 1.7) * 26; ink(c, E(x, y, 4.6, 3.8), INK, 0); const f = Math.sin(this.t * 60 + i) * 2; flat(c, E(x - 4, y - 5 + f * 0.4, 4.6, 2.6, -0.6), '#dff2fb', 0.9); flat(c, E(x + 4, y - 5 - f * 0.4, 4.6, 2.6, 0.6), '#dff2fb', 0.9); }
    c.restore();
  }
}
