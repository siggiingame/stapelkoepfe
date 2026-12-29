// Die Bühne: malt Raum und Capybaras und reagiert auf Finger.
//
// Es gibt zwei Hintergrund-Leinwände, damit der neue Raum über den alten wischen kann,
// und eine Leinwand davor für alles, was sich bewegt.

import { traitData } from './personality.js';
import { QUATSCH, drawVisitor } from './quatsch.js';
import { trendLines, danceMoves } from './trends.js';
import { INK, TAU, E, flat, line, at, starPath, clamp, lerp, rand, pick, glow } from './pen.js';
import { ROOMS, PLACES, dayPart, drawLamp } from './rooms.js';
import { FOOD } from './food.js';
import { Actor } from './actor.js';
import { Effects } from './fx.js';
import { drawBall, drawSoap, drawShower, drawGift, drawCloud, drawButterfly, drawWish } from './props.js';
import { play, voice, showerSound, musicMode } from './sound.js';
import { pace } from './pace.js';
import * as S from './state.js';
import { fullSet } from './sets.js';
import { POWERS, cleanHero } from './costumes/herokit.js';
import { eventNow } from './econ.js';

/** Je Raum: Größe des Capybaras, freier Platz darunter und wie viel Höhe es mindestens braucht. */
const VIEW = { wiese: [0.86, 46, 400], kueche: [1, 84, 400], bad: [0.96, 150, 400], bett: [0.96, 66, 400], schrank: [1, 52, 478], spiele: [0.86, 26, 430] };
/** Plätze der übrigen Bande auf der Wiese: x, y, Größe, wie weit das Namensschild zur Seite rückt, ob es über dem Kopf steht. */
const SEATS = [[-166, -196, 0.43, -26], [168, -206, 0.43, 26], [-104, -342, 0.35, 0], [112, -348, 0.35, 0], [4, -398, 0.3, 0, true]];
const WISH_ROOM = { food: 'kueche', clean: 'bad', energy: 'bett', fun: 'wiese' };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Stage {
  constructor(app, bgA, bgB, fg) {
    this.app = app; this.bg = [bgA, bgB]; this.cur = 0; this.fg = fg; this.c = fg.getContext('2d');
    this.room = 'wiese'; this.fx = new Effects(); this.actors = new Map();
    this.cam = null; this.t = 0; this.last = 0; this.running = false;
    this.insets = { top: 120, bottom: 160, left: 0, right: 0 };
    this.front = 1; this.dark = 0; this.cover = 0;
    this.drag = null; this.rub = 0; this.meal = null; this.plate = null;
    this.ball = { x: 142, y: 10, vx: 0, vy: 0, r: 33, rot: 0.4, hits: 0, cool: 0 };
    this.clouds = [[-170, 0.75, 7], [40, 0.95, 5], [210, 0.62, 9]].map(([x, s, v], i) => ({ x, s, v, y: i }));
    this.ambient = 0; this.snooze = 0; this.soapStep = 0;
    fg.addEventListener('pointerdown', e => this.down(e)); fg.addEventListener('pointermove', e => this.move(e));
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) fg.addEventListener(k, e => this.up(e));
  }

  /* ---------- Aufbau ---------- */

  get env() { return { part: dayPart(new Date().getHours() + new Date().getMinutes() / 60), place: this.app.s.place, up: this.cover }; }
  get me() { const c = S.active(this.app.s); return c && this.actor(c); }
  actor(c) { let a = this.actors.get(c.id); if (!a) this.actors.set(c.id, a = new Actor(c)); a.capy = c; return a; }

  layout(room = this.room) {
    const { W, H, insets: i } = this, [size, lift, tall] = VIEW[room], zoom = room === 'wiese' && this.app.s.capys.length > 1 ? 0.75 : size, w = W - i.left - i.right, space = H - i.top - i.bottom;
    const u = clamp(Math.min(w / 400, space / (tall + lift)) * zoom, 0.3, 1.9);
    return { u, x: i.left + w / 2, y: H - i.bottom - lift * u };
  }
  /** Bildschirmränder in Raum-Einheiten. sl und sr sind die Ränder ohne Leisten daneben. */
  bounds(l) { const { W, H, insets: i } = this; return { l: -l.x / l.u, r: (W - l.x) / l.u, t: -l.y / l.u, b: (H - l.y) / l.u, sl: (i.left - l.x) / l.u, sr: (W - i.right - l.x) / l.u }; }

  resize(insets) {
    if (insets) this.insets = insets;
    const box = this.fg.parentNode.getBoundingClientRect(), W = Math.max(200, box.width), H = Math.max(200, box.height), d = Math.min(devicePixelRatio || 1, pace.quality);
    this.W = W; this.H = H; this.d = d;
    for (const k of [...this.bg, this.fg]) { const w = Math.round(W * d), h = Math.round(H * d); if (k.width !== w || k.height !== h) { k.width = w; k.height = h; } }
    this.cam = this.layout(); this.v = this.bounds(this.cam); this.paint(this.bg[this.cur], this.room); this.bg[1 - this.cur].style.visibility = 'hidden';
    if (this.room === 'wiese') this.seat(true);
  }
  paint(k, room) {
    const c = k.getContext('2d'), l = this.layout(room); c.setTransform(this.d, 0, 0, this.d, 0, 0); c.clearRect(0, 0, this.W, this.H);
    c.save(); c.translate(l.x, l.y); c.scale(l.u, l.u); ROOMS[room].back(c, this.bounds(l), this.env); c.restore();
    this.painted = `${this.env.part}|${this.env.place}`;
  }

  /** Wechselt den Raum. Der neue Hintergrund öffnet sich kreisförmig von (x, y) aus. */
  go(room, x = this.W / 2, y = this.H) {
    if (room === this.room) return;
    const old = this.bg[this.cur], next = this.bg[this.cur = 1 - this.cur];
    this.leave(); this.room = room; this.paint(next, room);
    next.style.visibility = 'visible'; next.style.zIndex = 1; old.style.zIndex = 0;
    this.front = 0; this.fx.clear();
    if (!calm() && next.animate) {
      const R = Math.hypot(Math.max(x, this.W - x), Math.max(y, this.H - y));
      next.animate([{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${R}px at ${x}px ${y}px)` }], { duration: 430, easing: 'cubic-bezier(.3,.7,.4,1)' }).onfinish = () => { if (this.bg[this.cur] === next) old.style.visibility = 'hidden'; };
    } else { old.style.visibility = 'hidden'; this.cam = this.layout(); this.front = 1; }
    const me = this.me; if (me) { me.move = null; me.x = me.y = 0; me.s = 1; me.aim = null; if (!me.capy.sleeping) me.jump(380); me.towel = me.bare = room === 'bad'; me.relaxed = room === 'bad'; }
    if (room === 'wiese') this.seat(true);
    play('whoosh');
  }
  leave() {
    this.finishMeal(); this.drag = null; showerSound(false); this.plate = null;
    for (const a of this.actors.values()) { a.wantOpen = 0; a.preview = null; a.previewFur = null; a.foam = []; a.towel = a.bare = a.relaxed = false; }
  }

  /** Weist den anderen ihre Plätze zu. */
  seat(now) {
    const s = this.app.s, k = this.bounds(this.layout('wiese')).r / 232, me = S.active(s);
    s.capys.filter(c => c !== me).forEach((c, i) => { const a = this.actor(c), [x, y, z, ...sign] = SEATS[i], q = [x * clamp(k, 0.82, 1.5), y, z]; a.sign = sign; if (now || a.fresh === undefined) { [a.x, a.y, a.s] = q; a.move = null; } else this.send(a, ...q); a.fresh = false; });
    if (me) { const a = this.actor(me); if (now) { a.x = a.y = 0; a.s = 1; a.move = null; } else this.send(a, 0, 0, 1); a.fresh = false; }
  }
  send(a, x, y, s) { a.move = { x0: a.x, y0: a.y, s0: a.s, x, y, s, k: 0 }; }

  /** Ein anderes Capybara ist dran. */
  switched() {
    this.finishMeal(); const me = this.me; this.drag = null;
    for (const a of this.actors.values()) { a.wantOpen = 0; a.preview = null; a.previewFur = null; a.foam = []; a.towel = a.bare = a.relaxed = false; }
    me.towel = me.bare = me.relaxed = this.room === 'bad';
    if (this.room === 'wiese') this.seat(false); else { me.x = me.y = 0; me.s = 1; me.move = null; if (!me.capy.sleeping) { me.hop = 360; me.hopV = -40; } }
    this.cover = me.capy.sleeping ? 1 : 0; play('pop');
  }

  /* ---------- Schleife ---------- */

  start() { if (this.running) return; this.running = true; this.last = 0; pace.pause(); const id = this.loop = (this.loop || 0) + 1; requestAnimationFrame(t => this.frame(t, id)); }
  stop() { this.running = false; }
  /** id verhindert zwei Schleifen, wenn schnell angehalten und wieder gestartet wird. */
  frame(ms, id) {
    if (!this.running || id !== this.loop) return;
    const raw = this.last ? (ms - this.last) / 1000 : 0.016, dt = Math.min(0.05, raw); this.last = ms;
    this.update(dt); this.draw(); pace.frame(raw, this.d, () => this.resize());
    requestAnimationFrame(t => this.frame(t, id));
  }

  update(dt) {
    this.t += dt; const me = this.me, l = this.layout(), k = 1 - Math.pow(0.0004, dt);
    this.cam ??= l; for (const q of ['u', 'x', 'y']) this.cam[q] = lerp(this.cam[q], l[q], k);
    this.front = Math.min(1, this.front + dt * 2.6); this.v = this.bounds(this.cam);
    this.ambient -= dt; if (this.ambient <= 0) { this.ambient = 20; if (this.painted !== `${this.env.part}|${this.env.place}`) this.paint(this.bg[this.cur], this.room); }
    const asleep = !!me?.capy.sleeping; this.dark = lerp(this.dark, asleep && this.room === 'bett' ? 1 : 0, Math.min(1, dt * 3.4)); this.cover = lerp(this.cover, asleep ? 1 : 0, Math.min(1, dt * 4));
    musicMode(asleep && this.room === 'bett' ? 'sleep' : 'home');
    for (const c of this.cast()) {
      const a = this.actor(c);
      if (a.move) { const m = a.move; m.k = Math.min(1, m.k + dt / 0.55); const e = m.k < 0.5 ? 2 * m.k * m.k : 1 - Math.pow(-2 * m.k + 2, 2) / 2; a.x = lerp(m.x0, m.x, e); a.y = lerp(m.y0, m.y, e) - Math.sin(m.k * Math.PI) * 70; a.s = lerp(m.s0, m.s, e); if (m.k >= 1) { a.move = null; a.poke(5); } }
      a.update(dt);
      // Komplettes Set: eigener Effekt ab und zu, und die eigene Pose kommt öfter dran.
      const key = JSON.stringify(a.outfit()) + JSON.stringify(c.hero || ''); if (key !== a.setKey) { a.setKey = key; const set = fullSet(a.outfit()); a.set = set?.hero ? { ...set, ...POWERS[cleanHero(c.hero).k] } : set; a.setPose = a.set?.pose || null; }
      if (a.set && !c.sleeping && Math.random() < dt * 2.2 * pace.quality) { const [x, y] = a.spot(0, 0); this.fx.aura(a.set.fx, x, y, 140 * a.size, 340 * a.size, 1); }
      if (c.sleeping) { a.z = (a.z || 0) - dt; if (a.z <= 0) { a.z = 1.5; this.fx.zzz(...a.spot(86, -330)); if (a === me && this.room === 'bett') { this.snooze = (this.snooze + 1) % 2; if (this.snooze) play('snore'); } } }
    }
    // Ab und zu sagt das Capy etwas, das zu seinem Wesen passt.
    if (me && !me.capy.sleeping && !this.drag && !this.meal && this.room !== 'spiele') { this.chat = (this.chat ?? 14) - dt; if (this.chat <= 0) { this.chat = rand(22, 38); if (!S.need(me.capy)) this.fx.word(pick(Math.random() < 0.35 && trendLines(this.app.s).length ? trendLines(this.app.s) : traitData(me.capy).chat), clamp(me.x, this.v.sl + 120, this.v.sr - 120), -390 * me.grow, { size: 26, col: '#fff', life: 2.4, rot: 0 }); } }
    this.updateParty(dt);
    if (me) this[`update_${this.room}`]?.(dt, me);
    this.updateMeal(dt, me); this.fx.update(dt);
  }

  /** Wer ist im aktuellen Raum zu sehen? Weiter hinten zuerst. */
  cast() { const s = this.app.s, me = S.active(s); if (!me) return []; if (this.room !== 'wiese') return [me]; return [...s.capys].sort((a, b) => this.actor(a).y + (a === me ? 999 : 0) - this.actor(b).y - (b === me ? 999 : 0)); }

  draw() {
    const { c, cam, v } = this; if (!v) return; c.setTransform(this.d, 0, 0, this.d, 0, 0); c.clearRect(0, 0, this.W, this.H);
    c.save(); c.translate(cam.x, cam.y); c.scale(cam.u, cam.u);
    this[`behind_${this.room}`]?.(c, v);
    for (const p of this.cast()) { const a = this.actor(p); if (p.id !== this.app.s.active && !a.move) a.stamp(c, cam.u * this.d); else a.draw(c, { shadow: this.room !== 'bad' && this.room !== 'bett' }); }
    this[`mid_${this.room}`]?.(c, v);
    if (ROOMS[this.room].front) { c.save(); c.translate(0, (1 - this.front) * (1 - this.front) * 300); ROOMS[this.room].front(c, { ...v, b: v.b + 300 }, this.env, this.t); c.restore(); }
    if (this.dark > 0.01) this.night(c, v);
    this[`over_${this.room}`]?.(c, v); this.wish(c); this.dragged(c); this.fx.draw(c); c.restore();
  }

  night(c, v) {
    c.fillStyle = `rgba(20,16,62,${0.66 * this.dark})`; c.fillRect(v.l - 4, v.t - 4, v.r - v.l + 8, v.b - v.t + 8);
    for (let i = 0; i < 24; i++) { const x = v.l + ((i * 97) % 100) / 100 * (v.r - v.l), y = v.t + 60 + ((i * 61) % 100) / 100 * 330, s = 3.5 + (i % 3) * 2, a = (0.45 + 0.45 * Math.sin(this.t * 1.6 + i * 2.1)) * this.dark; at(c, x, y, () => flat(c, starPath(s + 2, 0.42, i % 2 ? 4 : 5), '#fff3a8', Math.max(0, a)), i); }
  }

  /* ---------- Tanzparty ---------- */

  /** Die ganze Bande tanzt eine Weile. Mit gekauften Trend-Tänzen wird die Party bunter. */
  party() {
    if (this.room !== 'wiese' || this.partyT > 0) return false; const all = danceMoves(this.app.s);
    this.partyT = 9; this.beatIn = 0; this.partyMoves = all; this.partyStep = 0; return true;
  }
  updateParty(dt) {
    if (!(this.partyT > 0)) return; this.partyT -= dt; this.beatIn -= dt;
    if (this.beatIn <= 0) { this.beatIn = 1.5; const set = this.partyMoves[Math.floor(this.partyStep / 4) % this.partyMoves.length], mv = set[this.partyStep % set.length]; this.partyStep++;
      for (const c of this.cast()) { if (c.sleeping) continue; const a = this.actor(c); a.do(mv); const [x, y] = a.spot(0, -300); this.fx.notes(x, y); } play('pop'); }
    if (Math.random() < dt * 6) this.fx.add('confetti', rand(this.v.l, this.v.r), this.v.t + 60, { vx: rand(-30, 30), vy: rand(60, 120), life: 4, s: rand(5, 9), vr: rand(-3, 3), rot: rand(TAU), col: pick(['#ff8ac0', '#7ad0ff', '#ffd84a', '#9be070']) });
  }

  /* ---------- Gedankenblase ---------- */

  wishFor() { const me = this.me; if (!me || this.drag || this.meal || this.room === 'spiele' || this.room === 'schrank') return null; const n = S.need(me.capy); if (!n || (WISH_ROOM[n] === this.room && n !== 'fun')) return null; return n; }
  wishAt() { const me = this.me, x = Math.min(this.v.sr - 50, 128 * me.grow + 14); return [x, -342 * me.grow - 24]; }
  wish(c) { const n = this.wishFor(); if (n) drawWish(c, ...this.wishAt(), n, this.t); }

  /* ---------- Finger ---------- */

  point(e) { return [(e.clientX - this.cam.x) / this.cam.u, (e.clientY - this.cam.y) / this.cam.u]; }
  down(e) {
    if (this.pid !== undefined || !this.me || e.button > 0) return;
    this.pid = e.pointerId; try { this.fg.setPointerCapture(e.pointerId); } catch { /* egal */ }
    const [x, y] = this.point(e); this.px = x; this.py = y; this.sx = x; this.sy = y; this.t0 = this.t; this.rub = 0; this.path = [[x, y, e.timeStamp]]; this.grab = null;
    this.app.touched?.(); const n = this.wishFor(); if (n) { const [a, b] = this.wishAt(); if (Math.hypot(x - a, y - b) < 52) { this.grab = 'wish'; return; } }
    if (this[`down_${this.room}`]?.(x, y)) return;
    if (this.me.hit(x, y)) this.grab = 'capy';
    this.me.lookAt(x, y, 1.2);
  }
  move(e) {
    if (e.pointerId !== this.pid) return; const [x, y] = this.point(e), dx = x - this.px, dy = y - this.py; this.px = x; this.py = y;
    this.path.push([x, y, e.timeStamp]); while (this.path.length > 2 && e.timeStamp - this.path[0][2] > 90) this.path.shift();
    this.me?.lookAt(x, y, 1);
    if (this[`move_${this.room}`]?.(x, y, dx, dy)) return;
    if (!this.grab && this.me.hit(x, y)) this.grab = 'capy';
    if (this.grab === 'capy' && this.me.hit(x, y)) { this.rub += Math.hypot(dx, dy); if (this.rub > 34) this.stroke(x, y); }
  }
  up(e) {
    if (e.pointerId !== this.pid) return; this.pid = undefined; const [x, y] = [this.px, this.py], tap = Math.hypot(x - this.sx, y - this.sy) < 14 && this.t - this.t0 < 0.45 && e.type === 'pointerup', g = this.grab; this.grab = null;
    if (g === 'wish') { const n = this.wishFor(); if (tap && n) { if (WISH_ROOM[n] !== this.room) this.app.go(WISH_ROOM[n]); else this.app.toast('Wirf den Ball oder spiel ein Minispiel!'); } return; }
    if (this[`up_${this.room}`]?.(x, y, tap, g)) return;
    if (tap && this.room === 'wiese') { const o = this.cast().reverse().find(c => c !== this.me.capy && this.actor(c).hit(x, y)); if (o && !this.me.hit(x, y)) return this.app.choose(o.id); }
    if (tap && g === 'capy') this.poked(x, y);
  }
  speed() { const p = this.path, a = p[0], b = p[p.length - 1], t = Math.max(12, b[2] - a[2]) / 1000; return [(b[0] - a[0]) / t, (b[1] - a[1]) / t]; }

  /** Streicheln. */
  stroke(x, y) {
    const me = this.me; me.petted = 0.55; if (this.t - (this.lastPurr || 0) > 0.3) { this.lastPurr = this.t; play('purr'); }
    if (this.t - (this.lastVoice || 0) > 3) { this.lastVoice = this.t; voice('schnurr', S.pitchOf(me.capy)); }
    if (this.t - (this.lastHeart || 0) < 0.42) return; this.lastHeart = this.t; this.fx.hearts(x, y - 14, 1); this.rub = 0; play('heart'); this.app.done(S.pet(this.app.s, me.capy)); this.app.seen('streicheln');
  }
  /** Antippen. */
  poked(x, y) {
    const me = this.me; if (me.capy.sleeping) { me.petted = 0.8; this.fx.hearts(x, y, 1); play('purr'); return; }
    me.poke(5.5); const belly = me.hit(x, y) === 'bauch', sad = S.need(me.capy); if (belly) { me.do('giggle'); voice(sad ? 'traurig' : 'freude', S.pitchOf(me.capy)); if (Math.random() < 0.6) this.fx.word(pick(traitData(me.capy).belly), me.x + rand(-60, 60), -300 * me.grow, { size: 34, col: '#fff' }); } else { me.do(pick(traitData(me.capy).tap)); voice(sad ? 'traurig' : 'freude', S.pitchOf(me.capy)); if (Math.random() < 0.5) this.fx.word(pick(traitData(me.capy).head), me.x + rand(-60, 60), -372 * me.grow, { size: 36 }); }
  }

  /* ---------- Wiese ---------- */

  update_wiese(dt, me) {
    const b = this.ball, v = this.v, floor = 14, held = this.grab === 'ball';
    for (const k of this.clouds) { k.x += k.v * dt; if (k.x > v.r + 110) k.x = v.l - 110; }
    b.cool -= dt;
    if (!held) {
      b.vy += 1500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vx * dt / b.r;
      if (b.y > floor) { if (b.vy > 260) play('land'); b.y = floor; b.vy = b.vy > 90 ? -b.vy * 0.62 : 0; b.vx *= b.vy ? 0.86 : Math.pow(0.12, dt); if (b.hits > 2) this.endRally(); b.hits = 0; }
      if (b.x < v.sl + b.r) { b.x = v.sl + b.r; b.vx = Math.abs(b.vx) * 0.72; } if (b.x > v.sr - b.r) { b.x = v.sr - b.r; b.vx = -Math.abs(b.vx) * 0.72; } if (b.y < v.t + b.r) { b.y = v.t + b.r; b.vy = Math.abs(b.vy) * 0.5; }
      const [hx, hy] = me.spot(0, -212), R = 112 * me.size + b.r, dx = b.x - hx, dy = b.y - hy, q = Math.hypot(dx, dy), fast = Math.hypot(b.vx, b.vy) > 60 || b.y < floor - 2;
      if (fast && b.y < -70 && q < R && b.cool <= 0) this.header(me, dx / q, dy / q, hx, hy, R);
      if (fast) me.lookAt(b.x, b.y, 0.4);
      // Kommt der Ball von oben, springt das Capybara ihm entgegen.
      if (!me.capy.sleeping && b.vy > 120 && b.y < hy - R - 10 && b.y > hy - R - 90 && Math.abs(dx) < 120 && me.hop <= 0) me.jump(300);
    }
    this.qt = (this.qt ?? 1) - dt; if (this.qt <= 0) { this.qt = 3; if (!this.app.guest && S.quatschTick(this.app.s, Date.now())) this.app.save(); }
    // Was gerade durch die Luft fliegt
    const fall = PLACES[this.app.s.place]?.fall || (!this.app.guest && eventNow(Date.now())?.fall); if (fall && Math.random() < dt * (fall === 'snow' ? 9 : 2.4)) this.fx.add(fall, rand(v.l, v.r), v.t + rand(90, 180), { vx: rand(-26, 26), vy: rand(38, 70), life: 7, s: rand(5, 11), vr: rand(-1.4, 1.4), rot: rand(TAU), sway: rand(TAU), col: fall === 'leaf' ? pick(['#ff9f45', '#e2722a', '#ffd06a']) : '#ffc2d8' });
  }
  header(me, nx, ny, hx, hy, R) {
    const b = this.ball; b.cool = 0.3; b.x = hx + nx * (R + 1); b.y = hy + ny * (R + 1); const sp = clamp(Math.hypot(b.vx, b.vy) * 0.7, 420, 820); b.vx = nx * sp * 0.62 + rand(-60, 60); b.vy = Math.min(-560, ny * sp - 260); b.hits++;
    const woke = me.capy.sleeping; me.poke(7); me.do('surprise'); play('boing'); this.fx.stars(b.x, b.y + b.r, 5, 100); this.fx.word(b.hits > 1 ? `${b.hits} x!` : 'Boing!', clamp(b.x, -110, 110), b.y - 54, { size: 36 + Math.min(18, b.hits * 3), col: b.hits > 1 ? '#fff' : '#ffd23f' });
    this.app.done(S.bounce(this.app.s, me.capy)); if (woke) this.app.toast(`${me.capy.name} ist aufgewacht.`);
  }
  endRally() { const n = Math.min(10, this.ball.hits - 1); this.app.earn(n); this.app.toast(`${this.ball.hits} Kopfbälle! +${n} Münzen`); this.me.do('yay'); play('yay'); }
  /** Quatsch-Besuch: steht rechts auf der Wiese, solange er da ist. Bei Freunden zu Besuch nicht. */
  visitor() { if (this.app.guest) return null; const q = this.app.s.quatsch; return q?.cur && Date.now() < q.cur.until ? q.cur.id : null; }
  visitorAt() { return [Math.min(this.v.sr - 80, 190), 24]; }
  giftAt() { return [this.v.sl + 62, 26]; }
  /** Was steht am Geschenkplatz? Erst das Tagesgeschenk, danach Päckchen von Freunden. Bei anderen zu Besuch nichts. */
  parcel() { if (this.app.guest) return null; if (S.giftReady(this.app.s, Date.now())) return { from: '' }; const from = this.app.parcel?.(); return from ? { from } : null; }
  behind_wiese(c, v) {
    const night = this.env.part === 'night'; if (!night) for (const k of this.clouds) drawCloud(c, k.x, Math.max(v.t + 40, -560) - k.y * 34 + 40, k.s); c.save(); if (night) for (let i = 0; i < 9; i++) { const x = Math.sin(this.t * 0.3 + i * 2) * 0.46 * (v.r - v.l), y = -90 - i * 28 + Math.cos(this.t * 0.7 + i) * 24, a = 0.5 + 0.5 * Math.sin(this.t * 2.4 + i * 1.7); glow(c, x, y, 17, '255,240,138', 0.6 * a); flat(c, E(x, y, 4), '#fffbd0', a); } c.restore();
    if (!night && !['winter'].includes(this.app.s.place)) for (const [i, col] of [[0, '#ff8ac0'], [1, '#7ad0ff']]) { const a = this.t * 0.32 + i * 3; drawButterfly(c, Math.sin(a) * (v.r - 40), -250 + Math.sin(a * 2.3 + i) * 70, this.t + i, col); }
  }
  mid_wiese(c) {
    const b = this.ball, me = this.me; for (const q of this.app.s.capys) { const a = this.actor(q); if (a !== me && !a.move) this.tag(c, a); }
    flat(c, E(b.x, 34, b.r * clamp(1 + b.y / 900, 0.4, 1), 7), INK, 0.2 * clamp(1 + b.y / 700, 0.2, 1)); c.save(); c.translate(b.x, b.y); drawBall(c, b.r, b.rot); c.restore();
    const vq = this.visitor(); if (vq) { const [x, y] = this.visitorAt(); at(c, x, y, () => drawVisitor(c, vq, this.t), 0, 0.36); }
    const p = this.parcel(); if (p) { const [x, y] = this.giftAt(); c.save(); c.translate(x, y); drawGift(c, this.t, !!p.from); c.restore(); if (p.from) this.label(c, `von ${p.from}`, x, y - 112, 0.86); }
  }
  /** Schrift auf der Wiese. Sie rutscht nie über den Rand. */
  label(c, text, x, y, s) {
    c.save(); c.font = '400 25px "Lilita One", sans-serif'; const w = (c.measureText(text).width / 2 + 7) * s; c.translate(clamp(x, this.v.sl + w, Math.max(this.v.sl + w, this.v.sr - w)), y); c.scale(s, s);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 8; c.strokeStyle = INK; c.strokeText(text, 0, 0); c.fillStyle = '#fff6e5'; c.fillText(text, 0, 0); c.restore();
  }
  /** Name und Wunsch der Capybaras, die gerade nicht dran sind. */
  tag(c, a) {
    const s = 0.8 + a.s * 0.5, [dx, up] = a.sign || [0]; this.label(c, a.capy.name, a.x + dx, up ? a.y - 446 * a.size : a.y + 26 * s, s);
    const n = S.need(a.capy); if (n) { c.save(); c.translate(a.x + (up ? 190 : 88) * a.size, a.y - (up ? 300 : 356) * a.size); c.scale(0.62, 0.62); drawWish(c, 0, 0, n, this.t); c.restore(); }
  }
  down_wiese(x, y) {
    const vq = this.visitor(); if (vq) { const [a, b] = this.visitorAt(); if (Math.abs(x - a) < 90 && y > b - 200 && y < b + 20) { this.app.meetQuatsch(); return true; } }
    if (this.parcel()) { const [a, b] = this.giftAt(); if (Math.abs(x - a) < 58 && y > b - 100 && y < b + 22) { this.grab = 'gift'; return true; } }
    const b = this.ball; if (Math.hypot(x - b.x, y - b.y) < b.r + 20) { this.grab = 'ball'; b.vx = b.vy = 0; b.hits = 0; play('tap'); return true; }
  }
  move_wiese(x, y) { if (this.grab === 'gift') return true; if (this.grab !== 'ball') return false; const b = this.ball; b.x = clamp(x, this.v.sl + b.r, this.v.sr - b.r); b.y = clamp(y, this.v.t + b.r, 14); return true; }
  up_wiese(x, y, tap, g) {
    if (g === 'gift') { if (tap) this.app.openGift(); return true; } if (g !== 'ball') return false; const b = this.ball; let [vx, vy] = this.speed(); if (tap) { vx = rand(-160, 160) - b.x * 1.1; vy = -1050; } b.vx = clamp(vx, -1300, 1300); b.vy = clamp(vy, -1500, 1200); b.cool = 0.12; if (Math.hypot(vx, vy) > 200) { play('jump'); this.app.seen('ball'); } return true;
  }

  /* ---------- Küche ---------- */

  over_kueche(c) { if (this.plate && !(this.drag?.from === 'plate')) { c.save(); c.translate(0, 14 + Math.sin(this.t * 2.4) * 2); FOOD[this.plate].draw(c); c.restore(); } }
  serve(id) { this.plate = id; play('pop'); this.fx.bubbles(0, 0, 0); this.me.lookAt(0, 20, 1.4); }
  down_kueche(x, y) { if (this.plate && Math.hypot(x, y - 14) < 74) { this.beginFood(this.plate, x, y, 'plate'); this.grab = 'food'; return true; } }
  move_kueche(x, y) { if (this.grab !== 'food') return false; this.moveFood(x, y); return true; }
  up_kueche(x, y, tap, g) { if (g !== 'food') return false; if (tap) { this.drag = null; this.eat(this.plate); } else this.dropFood(); return true; }

  beginFood(id, x, y, from) { this.drag = { id, x, y, from }; play('tap'); }
  moveFood(x, y) { const d = this.drag; if (!d) return; d.x = x; d.y = y; const [mx, my] = this.me.mouthAt, q = Math.hypot(x - mx, y - my); this.me.wantOpen = this.me.capy.sleeping ? 0 : clamp(1.15 - (q - 50) / 210, 0, 1); this.me.lookAt(x, y, 0.8); }
  dropFood() { const d = this.drag; if (!d) return; this.drag = null; this.me.wantOpen = 0; const [mx, my] = this.me.mouthAt; if (Math.hypot(d.x - mx, d.y - my) < 118 || this.me.hit(d.x, d.y) === 'kopf') this.eat(d.id); else if (d.from !== 'plate') this.serve(d.id); }
  dragged(c) { const d = this.drag; if (d?.id) { c.save(); c.translate(d.x, d.y); c.scale(1.12, 1.12); FOOD[d.id].draw(c); c.restore(); } }

  /** Lässt das Capybara essen oder trinken. */
  eat(id) {
    if (!id) return; this.finishMeal(); const me = this.me, slept = me.capy.sleeping, r = S.feed(this.app.s, me.capy, id);
    if (!r.ok) { me.wantOpen = 0; me.do('no'); play('no'); this.app.toast(r.why === 'satt' ? `${me.capy.name} ist pappsatt.` : 'Davon ist nichts mehr da.'); return; }
    if (!(this.app.s.pantry[id] > 0) && this.plate === id) this.plate = null; if (this.plate === id && this.app.s.pantry[id] > 0) this.plate = null;
    const k = document.createElement('canvas'); k.width = k.height = 240; const q = k.getContext('2d'); q.translate(120, 120); q.scale(2, 2); FOOD[id].draw(q);
    this.meal = { id, r, k, q, t: 0, bites: 0, me }; me.act = null; me.hold = 1; me.wantOpen = 0; me.open = 0; const drink = FOOD[id].drink;
    me.holding = c => { const m = this.meal; if (!m) return; const s = drink ? 1 : 1 - 0.05 * m.bites; at(c, me.lookX * 14, (drink ? -128 : -136) + Math.sin(this.t * 17) * 1.5, () => c.drawImage(k, -60, -60, 120, 120), drink ? -0.12 : 0, s); };
    if (r.fav) setTimeout(() => voice('jubel', S.pitchOf(me.capy)), 350);
    if (slept) this.app.toast(`${me.capy.name} ist aufgewacht.`); this.app.refresh(); this.app.seen('fuettern');
  }
  updateMeal(dt) {
    const m = this.meal; if (!m) return; m.t += dt; const f = FOOD[m.id], me = m.me, [mx, my] = me.mouthAt; me.chewing = m.t > 0.18;
    const due = Math.floor((m.t - 0.12) / 0.42) + 1;
    if (m.t > 0.12 && due > m.bites && m.bites < 4) {
      m.bites++;
      if (f.drink) { if (m.bites === 1) this.fx.word('Schlürf!', rand(-70, 70), my - 180 * me.grow, { size: 40, col: '#8fe3ff' }); play('slurp'); } else {
        m.q.save(); m.q.setTransform(1, 0, 0, 1, 0, 0); m.q.globalCompositeOperation = 'destination-out';
        const y = [44, 92, 140, 200][m.bites - 1]; for (const x of [18, 54, 90, 126, 162, 198, 230]) { m.q.beginPath(); m.q.arc(x, y - 6 + ((x * 7) % 3) * 5, 30, 0, TAU); m.q.fill(); } m.q.fillRect(0, 0, 240, y - 8); m.q.restore();
        play('munch'); this.fx.crumbs(mx, my + 26, f.crumb, 8); me.poke(1.6); if (m.bites === 1 || m.bites === 3) this.fx.word(m.bites === 3 ? pick(traitData(me.capy).fed) : pick(['Mampf!', 'Schmatz!', 'Knusper!', 'Njam!']), rand(-90, 90), my - rand(150, 200) * me.grow, { size: 42 });
      }
    }
    if (m.t > (f.drink ? 1.6 : 1.85)) this.finishMeal(true);
  }
  finishMeal(show) {
    const m = this.meal; if (!m) return; this.meal = null; const me = m.me; me.hold = 0; me.holding = null; me.chewing = false; this.app.refresh(); if (!show) { this.app.done(m.r); return; }
    play('gulp'); const [mx, my] = me.mouthAt; this.fx.hearts(mx, my - 60, m.r.fav ? 7 : 3); me.do(m.r.fav ? 'love' : 'yay');
    if (m.r.discovered) this.app.toast(`Lieblingsessen entdeckt: ${FOOD[m.id].name}!`, 'herz'); else if (m.r.fav) this.app.toast('Lieblingsessen!', 'herz'); this.app.done(m.r);
  }

  /* ---------- Heiße Quelle ---------- */

  homeSoap() { return [Math.max(this.v.sl + 78, -128), 92]; }
  homeShower() { return [Math.min(this.v.sr - 70, 128), 84]; }
  update_bad(dt, me) {
    if (Math.random() < dt * 2.2) this.fx.add('steam', rand(this.v.l, this.v.r), rand(-90, 10), { vx: rand(-10, 10), vy: rand(-52, -26), life: rand(2.6, 4.2), s: rand(34, 66) });
    const d = this.drag; if (!d) return;
    if (d.tool === 'shower') {
      showerSound(true); if (Math.random() < dt * 60) this.fx.add('drop', d.x + rand(-38, 38), d.y - 2, { vx: rand(-14, 14), vy: 420, g: 700, life: 0.42, s: 5 });
      const wet = me.foam.filter(b => { const [x, y] = me.spot(b.x, b.y); return Math.abs(x - d.x) < 60 && y > d.y - 30 && y < d.y + 300; });
      if (wet.length) { this.rinseIn = (this.rinseIn || 0) + dt * 34; while (this.rinseIn >= 1 && wet.length) { this.rinseIn--; const b = wet.splice(Math.floor(rand(wet.length)), 1)[0]; me.foam.splice(me.foam.indexOf(b), 1); const [x, y] = me.spot(b.x, b.y); this.fx.drops(x, y, 2, 90, -90); if (Math.random() < 0.3) this.fx.bubbles(x, y, 1); const r = S.rinse(this.app.s, me.capy, 2.4); if (r.done) this.clean = r; this.app.refresh(); } if (!me.foam.length) this.spotless(me); }
      else if (me.hit(d.x, d.y + 120) && !me.foam.length && me.capy.clean < 96 && this.t - (this.lastTip || 0) > 6) { this.lastTip = this.t; this.app.toast('Erst einseifen, dann abduschen.'); }
      if (me.hit(d.x, d.y + 90)) { me.aim = null; me.petted = 0.2; }
    } else showerSound(false);
  }
  spotless(me) { me.do('shake'); const [x, y] = me.spot(0, -200); for (let i = 0; i < 3; i++) this.fx.drops(x, y, 9, 420, -330); play('splash'); if (this.clean) { const r = this.clean; this.clean = null; this.fx.stars(x, y, 16, 200); this.fx.word('Blitzblank!', 0, -390 * me.grow, { size: 44, col: '#8fe3ff', life: 1.5 }); setTimeout(() => { play('yay'); this.app.done(r); if (this.room === 'bad') me.do('yay'); }, 900); } else this.app.done({ ups: [] }); this.app.seen('waschen'); }
  over_bad(c, v) {
    for (const [x, y, k] of [[Math.max(v.l + 36, -186), -2, 0], [Math.min(v.r - 34, 178), 8, 1.7], [40, 62, 3.1]]) { const b = Math.sin(this.t * 1.5 + k) * 4; c.save(); c.translate(x + Math.sin(this.t * 0.6 + k) * 7, y + b); c.rotate(Math.sin(this.t + k) * 0.12); c.beginPath(); c.rect(-60, -70, 120, 82); c.clip(); c.scale(0.56, 0.56); FOOD.yuzu.draw(c); c.restore(); line(c, E(x + Math.sin(this.t * 0.6 + k) * 7, y + 12, 26, 5), 3, 'rgba(255,255,255,.7)'); }
    const d = this.drag, put = (tool, [x, y], f) => { c.save(); if (d?.tool === tool) { c.translate(d.x, d.y); f(true); } else { c.translate(x, y); f(false); } c.restore(); };
    put('soap', this.homeSoap(), h => drawSoap(c, h)); put('shower', this.homeShower(), h => drawShower(c, h, h));
  }
  down_bad(x, y) { for (const [tool, [a, b]] of [['soap', this.homeSoap()], ['shower', this.homeShower()]]) if (Math.hypot(x - a, y - b + 8) < 66) { this.drag = { tool, x, y }; this.grab = 'tool'; play('tap'); return true; } }
  move_bad(x, y, dx, dy) {
    if (this.grab !== 'tool') return false; const d = this.drag, me = this.me; d.x = x; d.y = y - (d.tool === 'shower' ? 10 : 0);
    if (d.tool === 'soap' && me.hit(x, y)) {
      this.soapStep += Math.hypot(dx, dy); if (this.soapStep > 11 && me.foam.length < 66) { this.soapStep = 0; for (let i = 0; i < 2; i++) me.foam.push(this.lather((x - me.x) / me.size + rand(-34, 34), (y - me.y) / me.size + rand(-30, 26))); this.fx.bubbles(x, y, 1); if (Math.random() < 0.6) play('bubble'); me.petted = 0.4; if (me.capy.sleeping) { S.sleep(this.app.s, me.capy, false); this.app.toast(`${me.capy.name} ist aufgewacht.`); } }
      if (me.foam.length > 40 && !this.app.s.seen.waschen && this.t - (this.lastTip || 0) > 6) { this.lastTip = this.t; this.app.toast('Schön schaumig! Jetzt abduschen.'); }
    }
    return true;
  }
  /** Eine Schaumblase auf dem Fell. Augen und Nase bleiben frei, so entstehen Schaumbart und Schaumfrisur. */
  lather(x, y) {
    x = clamp(x, -118, 118); y = clamp(y, -322, -62); const dx = x / 104, dy = (y + 236) / 52, q = Math.hypot(dx, dy); if (q < 1) { const a = q < 0.05 ? -Math.PI / 2 : Math.atan2(dy, dx); x = Math.cos(a) * 106; y = -236 + Math.sin(a) * 54; }
    return { x, y, r: rand(11, 23) };
  }
  up_bad(x, y, tap, g) { if (g !== 'tool') return false; const d = this.drag; this.drag = null; showerSound(false); if (tap) this.app.toast(d.tool === 'soap' ? 'Zieh die Seife über das Fell.' : 'Zieh die Dusche über das Fell.'); return true; }

  /* ---------- Schlafzimmer ---------- */

  lampAt() { return [Math.min(this.v.sr - 44, 172), -118]; }
  mid_bett(c) { const on = !this.me?.capy.sleeping; c.save(); c.translate(...this.lampAt()); if (on) glow(c, 0, -76, 170, '255,233,160', 0.6); drawLamp(c, on); c.restore(); }
  down_bett(x, y) { const [a, b] = this.lampAt(); if (Math.abs(x - a) < 54 && y > b - 124 && y < b + 20) { this.grab = 'lamp'; return true; } }
  move_bett() { return this.grab === 'lamp'; }
  up_bett(x, y, tap, g) { if (g !== 'lamp') return false; if (tap) this.app.toggleSleep(); return true; }

  /* ---------- Kleiderschrank ---------- */

  /** Ein Schwall vom Set-Effekt, zum Feiern. */
  aura(set, n = 20) { const me = this.me; if (!me) return; const [x, y] = me.spot(0, 0); this.fx.aura(set.fx, x, y, 160 * me.size, 380 * me.size, n); }
  dressed(word) { const me = this.me, [x, y] = me.spot(0, -200); me.do(pick(['proud', 'yay', 'dance'])); this.fx.stars(x, y, 14, 190); play('star'); if (word) this.fx.word(pick(['Schick!', 'Wow!', 'Süß!', 'Todschick!']), rand(-90, 90), -330 * me.grow, { size: 44, col: '#ff8fab' }); }
}
