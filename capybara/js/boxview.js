// Das Fenster mit Fell-Box und Kostüm-Box und die Animation beim Öffnen.
// Das Ergebnis steht schon fest und ist gespeichert, bevor die Animation startet (siehe boxes.js).

import * as B from './boxes.js';
import { BOX_LOOK, TIER_GLOW, TIER_COL, drawBox, rays, twinkles } from './boxart.js';
import { TIERS } from './sets.js';
import { FUR } from './capy.js';
import { WEAR } from './wear.js';
import { h, ico, money, sheet, close, toast } from './ui.js';
import * as T from './thumbs.js';
import { play } from './sound.js';
import { buzz, tapPad } from './haptic.js';
import { write } from './save.js';
import { at, starPath, flat } from './pen.js';

const de = n => n.toLocaleString('de-DE');
const pct = x => `${de(Math.round(x * 1000) / 10)} %`;
const ORDER = ['normal', 'selten', 'episch', 'legendaer'];
const nameOf = (kind, id) => kind === 'fur' ? `Fell ${FUR[id].name}` : WEAR[id].name;

/** Eine Kiste, die sanft schwebt und leuchtet. */
function idleBox(kind, w, hgt) {
  const k = T.canvas(w, hgt); k.classList.add('boxart'); let run = true, t0 = performance.now();
  const g = k.getContext('2d');
  const frame = now => {
    if (!run || !k.isConnected && now - t0 > 1000) return; const t = (now - t0) / 1000, d = Math.min(3, devicePixelRatio || 1);
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, hgt); g.translate(w / 2, hgt * 0.56); const z = Math.min(w / 380, hgt / 330); g.scale(z, z);
    rays(g, t, BOX_LOOK[kind].glow, 210, 0.42); twinkles(g, t); g.translate(0, Math.sin(t * 2) * 5); g.rotate(Math.sin(t * 1.3) * 0.02); drawBox(g, kind);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame); k.stop = () => { run = false; }; return k;
}

/** Das Fenster „Boxen“. kind wählt die Box, die zuerst gezeigt wird. */
export function boxSheet(app, kind = 'fur') {
  const s = app.s, body = h('div', { class: 'boxes' }), cash = h('span', { class: 'cash' }); let busy = false;
  const draw = () => {
    const b = B.BOXES[kind], have = B.owned(s, kind), left = B.pityLeft(s, kind);
    cash.replaceChildren(money(s.coins));
    body.querySelector('.boxart')?.stop?.();
    const open = n => {
      if (busy) return; busy = true;
      const r = B.openBoxes(s, kind, n, Date.now());
      if (!r.ok) { busy = false; play('no'); return toast(r.why === 'münzen' ? `Dir fehlen noch ${de(r.missing)} Münzen.` : 'Erst das letzte Ergebnis ansehen.', 'coin'); }
      write(s); play('buy'); app.pay(); app.refresh(); close(true); reveal(app, () => boxSheet(app, kind));
    };
    body.replaceChildren(
      h('div', { class: 'chips', role: 'group', 'aria-label': 'Box' }, Object.entries(B.BOXES).map(([id, x]) => h('button', { class: 'chip', 'aria-pressed': id === kind ? 'true' : 'false', onclick: () => { play('tap'); kind = id; draw(); } }, x.name))),
      h('div', { class: `boxcard k-${kind}` }, idleBox(kind, 300, 230),
        h('h3', { text: b.name }),
        h('p', { class: 'muted', text: `${have.have} von ${have.all} ${b.what} gesammelt. Doppeltes wird zu Münzen.` }),
        h('div', { class: 'row' },
          h('button', { class: 'btn', 'aria-label': `1 ${b.name} öffnen, ${B.BOX_PRICE} Münzen`, 'aria-disabled': s.coins < B.BOX_PRICE ? 'true' : null, onclick: () => open(1) }, '1 öffnen', money(de(B.BOX_PRICE))),
          h('button', { class: 'btn green', 'aria-label': `5 ${b.name}en öffnen, ${de(B.BOX_PRICE * B.MULTI)} Münzen`, 'aria-disabled': s.coins < B.BOX_PRICE * B.MULTI ? 'true' : null, onclick: () => open(B.MULTI) }, '5 öffnen', money(de(B.BOX_PRICE * B.MULTI))))),
      h('h3', { text: 'Chancen pro Box' }),
      h('table', { class: 'odds' }, h('tbody', {}, ORDER.slice().reverse().map(t => h('tr', {},
        h('td', {}, h('span', { class: `tier ${t}`, text: TIERS[t].name })), h('td', { class: 'pct', text: pct(B.ODDS[t]) }),
        h('td', { class: 'have', text: `${have.per[t].have}/${have.per[t].all}` }), h('td', { class: 'dupe' }, 'doppelt ', money(de(B.DUPE[kind][t]))))))),
      h('div', { class: 'pity' },
        h('div', {}, h('b', { text: `Spätestens in ${left.epic} ${left.epic === 1 ? 'Box' : 'Boxen'}` }), h('small', { text: 'kommt etwas Episches oder Besseres' }), meter(B.PITY_EPIC - left.epic, B.PITY_EPIC, 'episch')),
        h('div', {}, h('b', { text: `Spätestens in ${left.leg} ${left.leg === 1 ? 'Box' : 'Boxen'}` }), h('small', { text: 'kommt etwas Legendäres' }), meter(B.PITY_LEG - left.leg, B.PITY_LEG, 'legendaer'))),
      h('p', { class: 'note', text: `Boxen gibt es nur für Münzen aus dem Spiel, nie für echtes Geld. Der Glücksschutz zählt für jede Box getrennt. ${kind === 'fur' ? 'Felle, die du noch nicht hast, bleiben geheim, bis du sie ziehst.' : 'Kostümteile gibt es auch im Tagesladen.'}` }));
  };
  draw(); sheet('Boxen', body, { extra: cash, onclose: () => body.querySelector('.boxart')?.stop?.() });
}
const meter = (n, all, tier) => h('span', { class: 'meter', role: 'img', 'aria-label': `${n} von ${all}` }, h('i', { style: `width:${Math.min(100, n / all * 100)}%;background:${TIER_COL[tier]}` }));

/* ---------- Öffnen ---------- */

const SHAKE = { normal: 0.9, selten: 1.15, episch: 1.5, legendaer: 2.3 };
const POP = 0.55;
const FEEL = { normal: ['pop', 'place'], selten: ['star', 'clear'], episch: ['yay', 'big'], legendaer: ['level', 'combo'] };

/** Spielt das gespeicherte Ergebnis ab. then: wohin es danach geht. */
export function reveal(app, then) {
  const s = app.s, u = s.unbox; if (!u) return;
  const root = tapPad('unbox'), k = h('canvas', { 'aria-hidden': 'true' }), say = h('p', { class: 'sr', 'aria-live': 'polite' });
  const skip = h('button', { class: 'btn small pale skip', onclick: e => { e.stopPropagation(); play('tap'); summary(); } }, 'Überspringen');
  root.append(k, say, ...(u.list.length > 1 ? [skip] : [])); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', `${B.BOXES[u.kind].name} öffnen`);
  document.body.append(root);
  const art = u.list.map(x => u.kind === 'fur' ? T.portrait(document.createElement('canvas'), { fur: x.id, outfit: {} }, 260) : T.wearThumb(x.id, 240));
  let i = 0, stage = 'shake', t0 = performance.now(), last = t0, parts = [], run = true, flash = 0, ticks = 0;
  const g = k.getContext('2d');
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); k.width = innerWidth * d; k.height = innerHeight * d; k.style.width = `${innerWidth}px`; k.style.height = `${innerHeight}px`; };
  size(); addEventListener('resize', size);
  const item = () => u.list[i];
  const burst = (n, cols) => { for (let j = 0; j < n; j++) { const a = Math.random() * Math.PI * 2, v = 200 + Math.random() * 520; parts.push({ x: 0, y: -60, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 260, r: 5 + Math.random() * 7, c: cols[j % cols.length], s: Math.random() < 0.4, life: 1.6 + Math.random() }); } };
  const pop = () => {
    stage = 'pop'; t0 = performance.now(); const x = item(), [snd, feel] = FEEL[x.tier]; play(snd); buzz(feel);
    if (x.tier === 'episch' || x.tier === 'legendaer') flash = x.tier === 'legendaer' ? 1 : 0.6;
    burst(x.tier === 'legendaer' ? 120 : x.tier === 'episch' ? 60 : 24, x.tier === 'legendaer' ? ['#ffd23f', '#fff6c0', '#ff9f2e', '#fff'] : [TIER_COL[x.tier], '#fff', '#ffd23f']);
    say.textContent = `${TIERS[x.tier].name}: ${nameOf(u.kind, x.id)}. ${x.dupe ? `Doppelt, dafür ${de(x.coins)} Münzen.` : 'Neu!'}`;
  };
  const next = () => {
    if (stage === 'shake') return pop();
    if (stage === 'pop') { stage = 'show'; return; }
    if (stage === 'show') { if (i + 1 < u.list.length) { i++; stage = 'shake'; t0 = performance.now(); ticks = 0; play('tap'); } else summary(); }
  };
  root.addEventListener('pointerup', e => { if (e.target.closest('button')) return; next(); });
  // Auch mit der Tastatur: Leertaste, Enter oder Pfeil rechts geht weiter, Escape springt zur Übersicht.
  const keys = e => { if (e.target?.closest?.('button')) return; if (e.key === 'Escape') { e.preventDefault(); summary(); } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); if (!e.repeat) next(); } };
  addEventListener('keydown', keys);
  const end = () => { run = false; removeEventListener('resize', size); removeEventListener('keydown', keys); B.ackBoxes(s); write(s); app.refresh(); };
  function summary() {
    if (!run) return; end(); const kind = u.kind;
    const sum = u.list.reduce((a, x) => a + x.coins, 0), fresh = u.list.filter(x => !x.dupe).length;
    const box = h('div', { class: 'unboxsum' }, h('h2', { text: u.list.length > 1 ? 'Deine Funde' : 'Dein Fund' }),
      h('div', { class: 'finds' }, u.list.map(x => h('div', { class: `find t-${x.tier}` }, kind === 'fur' ? T.portrait(document.createElement('canvas'), { fur: x.id, outfit: {} }, 70) : T.wearThumb(x.id, 66),
        h('b', { text: kind === 'fur' ? FUR[x.id].name : WEAR[x.id].name }), h('span', { class: `tier ${x.tier}`, text: TIERS[x.tier].name }),
        x.dupe ? h('small', {}, 'doppelt ', money(`+${de(x.coins)}`)) : h('small', { class: 'neu', text: 'Neu!' })))),
      h('p', { class: 'muted', text: `${fresh} neu${sum ? `, ${de(sum)} Münzen für Doppeltes` : ''}.` }),
      h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: () => { play('tap'); root.remove(); app.refresh(); } }, 'Fertig'), h('button', { class: 'btn green', onclick: () => { play('tap'); root.remove(); then?.(); } }, 'Zu den Boxen')));
    root.replaceChildren(...[root.firstChild].filter(n => n?.tagName === 'INPUT'), box); if (sum) app.pay();
    box.querySelector('.btn.green').focus?.();
  }
  const frame = now => {
    if (!run) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = (now - t0) / 1000, x = item(), d = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#2a0f55'); bg.addColorStop(1, '#4b1a85'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.translate(W / 2, H * 0.5); const z = Math.min(W / 420, H / 640); g.scale(z, z);
    const shake = SHAKE[x.tier];
    if (stage === 'shake') {
      const p = Math.min(1, t / shake), lit = Math.max(0, (p - 0.35) / 0.65);
      rays(g, now / 1000, lit > 0 ? TIER_GLOW[x.tier] : BOX_LOOK[u.kind].glow, 230 + lit * 120, 0.25 + lit * 0.45);
      twinkles(g, now / 1000);
      const wob = Math.sin(t * (18 + p * 14)) * (0.04 + p * 0.12), hop = Math.abs(Math.sin(t * 9)) * p * 14;
      const n = Math.floor(t * 6); if (n > ticks) { ticks = n; play('tick'); }
      at(g, 0, 40 - hop, () => drawBox(g, u.kind, { open: 0 }), wob);
      if (t >= shake) pop();
    } else {
      const p = stage === 'pop' ? Math.min(1, t / POP) : 1, e = 1 - Math.pow(1 - p, 3);
      rays(g, now / 1000, TIER_GLOW[x.tier], 300 + (x.tier === 'legendaer' ? 140 : 0), x.tier === 'legendaer' ? 0.85 : 0.6, x.tier === 'legendaer' ? 18 : 12);
      twinkles(g, now / 1000);
      at(g, 0, 230, () => drawBox(g, u.kind, { open: e }), 0, 0.5);
      const y = 200 - e * 330 + (stage === 'show' ? Math.sin(now / 400) * 6 : 0), sc = (0.25 + e * 0.75) * (x.tier === 'legendaer' ? 1.08 : 1);
      g.save(); g.translate(0, y); g.scale(sc, sc);
      const disc = new Path2D(); disc.arc(0, 0, 128, 0, Math.PI * 2);
      g.fillStyle = '#fff8ee'; g.fill(disc); g.save(); g.clip(disc); g.fillStyle = TIER_COL[x.tier]; g.globalAlpha = 0.28; g.fill(disc); g.globalAlpha = 1;
      const a = art[i], q = Math.min(3, devicePixelRatio || 1), aw = a.width / q, ah = a.height / q, f = u.kind === 'fur' ? 250 / aw : 200 / Math.max(aw, ah);
      g.drawImage(a, -aw * f / 2, u.kind === 'fur' ? -ah * f / 2 + 18 : -ah * f / 2, aw * f, ah * f); g.restore();
      g.lineWidth = 12; g.strokeStyle = TIER_COL[x.tier]; g.stroke(disc); g.lineWidth = 5; g.strokeStyle = '#2b1050'; g.stroke(disc); g.restore();
      if (p >= 1 && stage === 'pop') stage = 'show';
      if (stage === 'show') {
        label(g, x.tier === 'legendaer' ? 'LEGENDÄR!' : TIERS[x.tier].name, 0, -300, x.tier === 'legendaer' ? 54 : 38, TIER_COL[x.tier]);
        label(g, nameOf(u.kind, x.id), 0, 50, 34, '#fff');
        label(g, x.dupe ? `Doppelt: +${de(x.coins)} Münzen` : 'Neu!', 0, 98, 28, x.dupe ? '#ffd23f' : '#9ff07a');
        label(g, i + 1 < u.list.length ? `Tippen für die nächste (${i + 2} von ${u.list.length})` : 'Tippen zum Weiter', 0, 330, 19, '#e8dcff');
      }
    }
    for (const q of parts) { q.vy += 900 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt; if (q.life > 0) at(g, q.x, q.y, () => q.s ? flat(g, starPath(q.r * 1.4, 0.45), q.c) : flat(g, new Path2D(`M${-q.r} ${-q.r / 2}h${q.r * 2}v${q.r}h${-q.r * 2}Z`), q.c), q.life * 4); }
    parts = parts.filter(q => q.life > 0);
    if (flash > 0) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(255,255,240,${flash})`; g.fillRect(0, 0, k.width, k.height); flash = Math.max(0, flash - dt * 1.6); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame); play('whoosh');
}

function label(c, text, x, y, size, col) {
  c.font = `400 ${size}px "Lilita One", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.lineWidth = size * 0.28; c.strokeStyle = '#2b1050'; c.strokeText(text, x, y); c.fillStyle = col; c.fillText(text, x, y);
}
