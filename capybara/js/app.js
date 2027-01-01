// Setzt alles zusammen: Kopfzeile, Räume, Läden, Fenster.

import { FUR, drawCapy } from './capy.js';
import { FOOD } from './food.js';
import { WEAR, SLOTS } from './wear.js';
import { ROOMS, PLACES } from './rooms.js';
import * as S from './state.js';
import { Stage } from './stage.js';
import { Actor } from './actor.js';
import { h, ico, money, sheet, pop, close, dialogOpen, toast, banner, bump } from './ui.js';
import * as T from './thumbs.js';
import { play, voice, wakeAudio, setSound, setMusic, setVoice, audioSleep, musicMode } from './sound.js';
import { load, write, soon, wipe, alsoSave } from './save.js';
import { setBuzz, buzz, canBuzz, iosVersion, isIOS, tapPad } from './haptic.js';
import { badge as setBadge } from './notify.js';
import { Center } from './center.js';
import { push } from './push.js';
import { upcoming } from './needs.js';
import { MODES } from './mp/view.js';
import { GAMES, GAME_LEVEL, GROUPS, startGame, gameOpen, pauseGame } from './games.js';
import { cloud, handover } from './cloud.js';
import { traitData } from './personality.js';
import { QUATSCH } from './quatsch.js';
import { installHint, installSteps, registerWorker, standalone, whenOffline } from './install.js';
import { SETS, TIERS } from './sets.js';
import * as E from './econ.js';
import { market } from './market.js';
import { boxSheet, reveal } from './boxview.js';
import { secret as secretMark } from './boxart.js';
import { familySheet } from './familyview.js';
import { mixName } from './genes.js';
import { nestLeft } from './family.js';
import { FORMS } from './forms.js';
import { photoSheet, keep } from './photo.js';
import { packSave, unpackSave } from './transfer.js';
import { HERO_OPTIONS, cleanHero, POWERS } from './costumes/herokit.js';

const $ = id => document.getElementById(id);
const pick = list => list[Math.floor(Math.random() * list.length)];
const GAUGE = { food: ['kueche', 'Satt'], fun: ['ball', 'Spaß'], clean: ['bad', 'Sauber'], energy: ['bett', 'Wach'] };
const STAT_ROOM = { food: 'kueche', fun: 'spiele', clean: 'bad', energy: 'bett' };
/** Der erste Hinweis, der noch nicht erledigt ist, wird im jeweiligen Raum gezeigt. */
const TIPS = {
  wiese: [['streicheln', n => `Streichel ${n} mit dem Finger.`], ['ball', () => 'Wirf den Ball in die Luft!']],
  kueche: [['fuettern', () => 'Zieh das Essen zum Mund.']], bad: [['waschen', () => 'Erst einseifen, dann abduschen.']],
  bett: [['schlafen', () => 'Licht aus, dann wird geschlafen.']], schrank: [['anziehen', n => `Such etwas Schönes für ${n} aus.`]], spiele: [],
};

const app = {
  s: null, stage: null, nestTick: 0, slot: 'hat', dark: 0, trying: null, shelfKey: '', idle: 0,
  openFriends: () => openFriends(),
  get friends() { return friends; }, // für die Fehlersuche

  /* ---------- Mitteilungen ---------- */

  /** Meldet dem eigenen Server, wann welches Bedürfnis fällig wird. Ohne Server passiert nichts. */
  async plan(now = false) {
    clearTimeout(this.planning); if (!push.ready || !this.s.capys.length) return; const go = async () => { const ok = await push.sync(this.needs()); friends?.book.setTokens(push.tokens); return ok; };
    // Ist das Gerät noch nicht angemeldet, geht es gleich los. Sonst werden mehrere Änderungen gesammelt.
    if (now) return go(); this.planning = setTimeout(go, push.on || push.why ? 20000 : 1500);
  },
  needs() { return { plan: upcoming(this.s, Date.now(), S.PER_HOUR, S.ASLEEP), notify: this.s.notify }; },
  /** Klopft beim Gerät eines Freundes an, falls seine App geschlossen ist. */
  poke(m, kind, game) {
    const h = friends.party.arena.here.get(m.pk), go = () => push.poke(m.push, kind, friends.name, game); if (!h || h.st === 'weg' || Date.now() - h.at >= 70e3) return go();
    // Er scheint da zu sein, kann die App aber gerade geschlossen haben. Bestätigt sein Gerät die Post nicht gleich, wird doch geklopft.
    if (kind !== 'post') return; clearTimeout(this.doubts.get(m.pk)?.timer); const ask = () => { clearTimeout(this.doubts.get(m.pk)?.timer); this.doubts.delete(m.pk); if (m.out.length) go(); }; this.doubts.set(m.pk, { ask, timer: setTimeout(ask, 6000) });
  },
  doubts: new Map(),
  installGuide: () => installGuide(),
  /** Führt zu dem Bereich, um den es in einer Mitteilung geht, zum Beispiel „kueche:abc“ oder „freunde:…“. */
  async open(go) {
    const [what, id] = String(go || '').split(':'); if (!this.s.capys.length || gameOpen()) return; if (friends?.visiting) friends.view.guest.end(); close(true);
    if (what === 'glocke') return this.center.open(); if (what === 'freunde') { const f = await loadFriends(); if (!f) return openFriends(); return id && f.book.mate(id) ? f.view.chat(id, () => f.view.list()) : openFriends(); }
    if (what === 'spiele' && !id) { this.gameTab = 'freunde'; if (this.stage.room === 'spiele') this.gameList(); else this.go('spiele'); loadFriends(); return; }
    if (!Object.hasOwn(ROOMS, what)) return; if (id && id !== this.s.active && this.s.capys.some(c => c.id === id)) this.choose(id); if (this.stage.room !== what) this.go(what);
  },

  /* ---------- Rückmeldungen aus Bühne und Spielen ---------- */

  toast(text, sym) { toast(text, sym === 'herz' ? 'heart' : sym); },
  save() { soon(() => this.s); friends?.peek(); },
  /** Zeigt neue Stufen und Wachstum an und speichert. */
  done(r) {
    for (const c of S.everyone(this.s)) if (c.evolved) { delete c.evolved; const f = FORMS[c.form]; if (f) banner(`${c.name} ist jetzt ein ${f.name}!`, f.text, 'star', () => { play('level'); this.party(); }); }
    if (r?.grew) { const c = S.active(this.s), g = S.growth(c); banner(g.name === 'Groß' ? `${c.name} ist jetzt groß!` : `${c.name} ist gewachsen!`, 'Danke für deine gute Pflege.', 'heart', () => { play('yay'); voice('jubel', S.pitchOf(c)); this.party(); }); }
    for (const u of r?.ups || []) banner(`Stufe ${u.level}!`, `Du bekommst ${u.coins} Münzen.`, 'star', () => { play('level'); this.party(); this.pay(); });
    for (const id of r?.quests || []) { toast(`Aufgabe geschafft: ${E.QUESTS[id].text}`, 'quest', 2600); play('star'); }
    if (r?.quests?.length) this.news();
    this.center.check(); this.plan(); this.refresh(); this.save();
  },
  party() { const v = this.stage?.v; if (v && !gameOpen()) this.stage.fx.confetti(v.l, v.r, v.t + 60, 46); },
  pay() { bump($('coins')); },
  earn(n) { this.s.coins += n; play('coin'); this.pay(); this.refresh(); this.save(); },
  seen(key) { if (this.s.seen[key]) return; this.s.seen[key] = true; this.tip(); this.save(); },
  touched() { this.idle = 0; },

  /* ---------- Kopfzeile ---------- */

  build() {
    $('top').append(
      h('button', { class: 'pill who', id: 'who', 'aria-label': 'Deine Bande', onclick: () => { play('tap'); bandSheet(); } }, h('canvas', { id: 'face' }), h('span', {}, h('b', { id: 'name' }), h('span', { class: 'level' }, h('span', { id: 'lvl' }), h('span', { class: 'xp' }, h('i', { id: 'xp' }))))),
      h('button', { class: 'pill coins', id: 'coins', onclick: () => { this.go('spiele'); toast('Münzen verdienst du mit den Minispielen.', 'coin'); } }, ico('coin'), h('span', { id: 'cash' })),
      h('button', { class: 'round', id: 'bell', 'aria-label': 'Mitteilungen', onclick: () => { play('tap'); this.center.open(); } }, ico('bell'), h('span', { class: 'badge new', hidden: true })),
      h('button', { class: 'round', 'aria-label': 'Einstellungen', icon: 'gear', onclick: () => { play('tap'); settings(); } }),
      h('div', { class: 'gauges' }, S.STATS.map(k => h('button', { class: 'gauge', id: `g-${k}`, onclick: () => this.go(STAT_ROOM[k]) }, ico(GAUGE[k][0]), h('span', {}, h('i', {}))))),
    );
    $('tabs').append(...Object.entries(ROOMS).map(([id, r]) => h('button', { class: 'tab', id: `t-${id}`, onclick: e => this.go(id, e.currentTarget) }, ico(id), r.name)));
  },

  refresh() {
    const s = this.s, c = S.active(s); if (!c) return;
    $('name').textContent = c.name; $('lvl').textContent = `Stufe ${s.level}`; $('xp').style.width = `${Math.max(12, s.xp / S.xpFor(s.level) * 100)}%`;
    $('cash').textContent = s.coins; $('coins').setAttribute('aria-label', `${s.coins} Münzen`);
    const need = S.need(c);
    for (const k of S.STATS) { const g = $(`g-${k}`), v = Math.round(c[k]); g.querySelector('i').style.width = `${v}%`; g.classList.toggle('low', v < 25); g.setAttribute('aria-label', `${GAUGE[k][1]}: ${v} von 100`); if (k !== 'fun') $(`t-${STAT_ROOM[k]}`).classList.toggle('alarm', need === k); }
    const face = JSON.stringify([c.id, c.fur, c.outfit, c.sleeping]); if (face !== this.face) { this.face = face; T.portrait($('face'), c, 44, c.sleeping ? { lid: 1 } : { open: 0.25 }); }
    $('fg').setAttribute('aria-label', `${c.name}, ${c.sleeping ? 'schläft' : need ? { food: 'hat Hunger', fun: 'möchte spielen', clean: 'möchte baden', energy: 'ist müde' }[need] : 'ist zufrieden'}`);
    if (this.stage.room === 'kueche') this.shelf(); if (this.stage.room === 'bett') this.bedbar();
  },

  /* ---------- Räume ---------- */

  go(room, from) {
    if (room === this.stage.room) { this.stage.me?.do('wave'); return; }
    this.trying = null; const r = from?.getBoundingClientRect(); this.enter(room);
    this.stage.go(room, r ? r.left + r.width / 2 : undefined, r ? r.top + r.height / 2 : undefined);
  },
  /** Baut die Werkzeuge des Raums auf und misst den freien Platz für die Bühne. */
  enter(room) {
    for (const id of Object.keys(ROOMS)) { const t = $(`t-${id}`); if (id === room) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); }
    const tools = $('tools'), side = $('side'); tools.replaceChildren(); side.replaceChildren(); this.shelfKey = ''; this.bedKey = '';
    if (room === 'wiese') side.append(h('button', { class: 'round inselbtn', id: 'inselbtn', 'aria-label': 'Capy-Insel', onclick: () => { play('whoosh'); openInsel(); } }, ico('insel'), h('span', { class: 'badge new', hidden: true, text: '!' })), h('button', { class: 'round', 'aria-label': 'Landschaft wechseln', icon: 'hill', onclick: () => { play('tap'); placeSheet(); } }), h('button', { class: 'round', id: 'nestbtn', hidden: !this.s.nest, 'aria-label': 'Nest', onclick: () => { play('tap'); familySheet(this, 'mischen'); } }, ico('nest'), h('span', { class: 'badge new', hidden: true, text: '!' })), h('button', { class: 'round', 'aria-label': 'Fotomodus', icon: 'camera', onclick: () => { play('tap'); photoSheet(this); } }), h('button', { class: 'round', id: 'dancebtn', 'aria-label': 'Tanzparty', icon: 'note', onclick: () => { if (this.stage.party()) { play('yay'); buzz('combo'); } } }), h('button', { class: 'round', id: 'tripbtn', hidden: !this.s.trips?.length, 'aria-label': 'Reisen', onclick: () => { play('tap'); familySheet(this, 'reisen'); } }, ico('trip'), h('span', { class: 'badge new', hidden: true, text: '!' })), h('button', { class: 'round', 'aria-label': 'Boxen', icon: 'box', onclick: () => { play('tap'); boxSheet(this); } }), h('button', { class: 'round', id: 'questbtn', 'aria-label': 'Aufgaben und Laden', onclick: () => { play('tap'); market(this); } }, ico('quest'), h('span', { class: 'badge new', hidden: true })), h('button', { class: 'round', id: 'friendsbtn', 'aria-label': 'Freunde', onclick: () => openFriends() }, ico('friends'), h('span', { class: 'badge new', hidden: true })));
    if (room === 'kueche') { tools.append(h('div', { class: 'shelf', id: 'shelf' })); this.shelf(); dragFood($('shelf')); }
    if (room === 'bett') { tools.append(h('div', { class: 'bedbar', id: 'bedbar' })); this.bedbar(room); }
    if (room === 'schrank') { tools.append(h('div', { class: 'closet', id: 'closet' })); this.closet(); side.append(h('button', { class: 'round', 'aria-label': 'Boxen', icon: 'box', onclick: () => { play('tap'); boxSheet(this, this.slot === 'fur' ? 'fur' : 'wear'); } }), h('button', { class: 'round', 'aria-label': 'Zufälliges Outfit', icon: 'dice', onclick: () => this.surprise() }), h('button', { class: 'round', 'aria-label': 'Alles ausziehen', icon: 'naked', onclick: () => this.undress() })); }
    if (room === 'spiele') { tools.append(h('div', { class: 'gamebox', id: 'gamebox' })); this.gameList(); }
    this.measure(room); this.tip(room); this.news();
  },
  measure(room = this.stage.room) {
    const side = matchMedia('(orientation: landscape) and (max-height: 520px)').matches, W = $('app').clientWidth, H = $('app').clientHeight;
    const top = $('top').getBoundingClientRect(), nav = $('tabs').getBoundingClientRect(), tools = $('tools').firstElementChild?.getBoundingClientRect(), th = tools && !side ? tools.height : 0, tw = tools && side ? W - tools.left : 0;
    document.documentElement.style.setProperty('--nav', `${side ? 0 : nav.height}px`); document.documentElement.style.setProperty('--tool', `${room === 'spiele' ? 0 : th}px`); document.documentElement.style.setProperty('--toolw', `${tw}px`);
    this.stage.insets = side ? { top: top.bottom + 4, bottom: 8, left: nav.right, right: room === 'spiele' ? 0 : tw } : { top: top.bottom + 6, bottom: nav.height + (room === 'spiele' ? th + 14 : th), left: 0, right: 0 };
    return H;
  },
  tip(room = this.stage.room) {
    const c = S.active(this.s), t = c && TIPS[room].find(([k]) => !this.s.seen[k]), el = $('tip'); el.hidden = !t; if (t) el.replaceChildren(ico(room === 'bett' ? 'bett' : 'hand'), t[1](c.name));
  },

  /* ---------- Küche ---------- */

  shelf() {
    const s = this.s, c = S.active(s), el = $('shelf'); if (!el) return; const ids = Object.keys(FOOD).filter(id => s.pantry[id] > 0), key = JSON.stringify([ids, c.favKnown && c.fav]);
    if (key !== this.shelfKey) {
      this.shelfKey = key; const x = el.scrollLeft;
      el.replaceChildren(h('button', { class: 'shop', onclick: () => { play('tap'); foodSheet(); } }, ico('bag'), 'Laden'), ...ids.map(id => h('button', { class: `food${c.favKnown && c.fav === id ? ' fav' : ''}`, 'data-id': id, 'aria-label': FOOD[id].name }, T.foodThumb(id, 54), h('span', { class: 'badge' }))), ...(ids.length ? [] : [h('p', { class: 'empty', text: 'Nichts mehr da. Kauf etwas ein!' })]));
      el.scrollLeft = x;
    }
    for (const b of el.querySelectorAll('.food')) { const n = s.pantry[b.dataset.id]; const g = b.querySelector('.badge'); if (g.textContent !== String(n)) g.textContent = n; }
  },

  /* ---------- Bett ---------- */

  bedbar() {
    const c = S.active(this.s), el = $('bedbar'); if (!el || !c) return; const min = Math.ceil((100 - c.energy) / 200 * 60), text = !c.sleeping ? (c.energy > 94 ? `${c.name} ist hellwach.` : '') : c.energy >= 100 ? `${c.name} ist ausgeschlafen!` : `Noch ${min} ${min === 1 ? 'Minute' : 'Minuten'} bis ausgeschlafen`, key = `${c.sleeping}|${text}`;
    if (key === this.bedKey) return; this.bedKey = key;
    el.replaceChildren(...(text ? [h('p', { text })] : []), h('button', { class: `btn ${c.sleeping ? '' : 'blue'}`, onclick: () => this.toggleSleep() }, ico(c.sleeping ? 'sun' : 'bett'), c.sleeping ? 'Aufwecken' : 'Licht aus'));
  },
  toggleSleep() {
    const c = S.active(this.s), me = this.stage.me; play('click');
    if (c.sleeping) { const r = S.sleep(this.s, c, false); me.do(r.rested ? 'yay' : 'yawn'); play(r.rested ? 'yay' : 'yawn'); if (r.rested) toast(`${c.name} ist ausgeschlafen und topfit!`, 'heart'); this.done(r); }
    else { S.sleep(this.s, c, true); me.act = null; play('yawn'); voice('muede', S.pitchOf(c)); this.seen('schlafen'); this.done(); toast(`Gute Nacht, ${c.name}! Schlafen klappt auch, wenn die App zu ist.`, 'bett', 3000); }
    this.bedbar();
  },

  /* ---------- Kleiderschrank ---------- */

  closet() {
    const el = $('closet'); if (!el) return; const s = this.s, c = S.active(s), old = el.querySelector('.grid'), x = old && el.dataset.slot === this.slot ? old.scrollLeft : 0; el.dataset.slot = this.slot;
    const today = new Set(E.stall(s, Date.now()).map(o => o.id));
    // Was fehlt, steht grau da. Ein Tipp probiert es an und zeigt, wo es das gibt: Kostüm-Box oder Tagesladen.
    const cell = (kind, id, name, mine, on, art, tier = 'normal', hint = '') => h('button', { class: `cell t-${tier}${mine ? ' mine' : ' missing'}${on ? ' on' : ''}${this.trying?.id === id ? ' try' : ''}`, 'aria-label': `${name}${mine ? on ? ', angezogen' : '' : hint ? `, ${hint}` : ''}`, 'aria-pressed': on ? 'true' : 'false', onclick: () => this.wear(kind, id) }, art, mine ? null : h('span', { class: 'price' }, ico(today.has(id) ? 'stall' : 'box')));
    // Was man nicht hat, bleibt geheim. Nur was heute im Tagesladen liegt, ist zu sehen, denn dort steht es ohnehin.
    const secret = (id, tier, kind = 'fur') => { const b = h('button', { class: `cell t-${tier} missing secret${this.trying?.id === id ? ' try' : ''}`, 'aria-label': kind === 'fur' ? `Geheimes Fell, ${TIERS[tier].name}. Kommt aus der Fell-Box.` : `Geheimes Teil, ${TIERS[tier].name}. Kommt aus der Kostüm-Box.`, onclick: () => this.wear(kind, id) }, T.canvas(52, 52, g => { g.translate(26, 26); secretMark(g, tier, 21); })); return b; };
    const furs = Object.keys(FUR), got = furs.filter(id => s.furs[id]).length;
    const cells = this.slot === 'sets' ? this.setCells(cell) : this.slot === 'fur' ? [...(c.genes ? [cell('fur', 'eigen', `Eigenes Fell: ${mixName(c.genes)}`, true, c.fur === 'eigen', T.portrait(document.createElement('canvas'), { fur: 'eigen', genes: c.genes, outfit: {} }, 62), 'normal')] : []),
      ...furs.filter(id => s.furs[id]).map(id => cell('fur', id, FUR[id].name, true, c.fur === id, T.portrait(document.createElement('canvas'), { fur: id, outfit: {} }, 62), FUR[id].tier)),
      ...furs.filter(id => !s.furs[id]).map(id => secret(id, FUR[id].tier))]
      : Object.values(WEAR).filter(w => w.slot === this.slot).sort((a, b) => !!s.wear[b.id] - !!s.wear[a.id]).sort((a, b) => today.has(b.id) - today.has(a.id)).sort((a, b) => !!s.wear[b.id] - !!s.wear[a.id]).map(w => { const mine = !!s.wear[w.id]; return mine || today.has(w.id) ? cell('wear', w.id, w.name, mine, c.outfit[w.slot] === w.id, T.wearThumb(w.id, 64, mine ? 70 : 52), w.tier, 'heute im Tagesladen') : secret(w.id, w.tier, 'wear'); });
    const t = this.trying, set = t?.kind === 'set' && SETS[t.id], missing = set ? set.parts.filter(p => !s.wear[p]) : [];
    const hidden = t?.kind === 'wear' && !s.wear[t.id] && !today.has(t.id), name = t && (t.kind === 'fur' ? `Geheimes Fell (${TIERS[FUR[t.id].tier].name})` : set ? `${set.parts.some(p => s.wear[p] || today.has(p)) ? set.name : 'Geheimes Set'}: ${missing.length} ${missing.length === 1 ? 'Teil fehlt' : 'Teile fehlen'}` : hidden ? `Geheimes Teil (${TIERS[WEAR[t.id].tier].name})` : WEAR[t.id].name);
    const shop = t && t.kind === 'wear' && today.has(t.id), wantShop = shop || (set && missing.some(p => today.has(p)));
    if (t) $('tip').hidden = true; else this.tip('schrank');
    el.replaceChildren(...[t && h('div', { class: `buybar${this.slot === 'body' || set ? ' up' : ''}` }, h('span', { text: name }),
      h('div', { class: 'where' }, wantShop ? h('button', { class: 'btn small green', onclick: () => { play('tap'); market(this, 'laden'); } }, ico('stall'), shop ? 'Heute im Laden' : 'Laden') : null,
        h('button', { class: 'btn small', onclick: () => { play('tap'); boxSheet(this, t.kind === 'fur' ? 'fur' : 'wear'); } }, ico('box'), t.kind === 'fur' ? 'Fell-Box' : 'Kostüm-Box'))),
      h('div', { class: 'chips', role: 'group', 'aria-label': 'Fächer' }, [...SLOTS, { id: 'sets', name: 'Sets' }, { id: 'fur', name: `Fell ${got}/${furs.length}` }].map(q => h('button', { class: 'chip', 'aria-pressed': q.id === this.slot ? 'true' : 'false', onclick: () => { play('tap'); this.slot = q.id; this.stopTry(); this.closet(); } }, q.name))),
      h('div', { class: 'grid' }, cells)].filter(Boolean));
    el.querySelector('.grid').scrollLeft = x;
    const hero = SETS.held.parts.some(p => s.wear[p]) && (this.slot === 'sets' || Object.values(c.outfit).some(p => SETS.held.parts.includes(p)));
    let hb = $('herobtn'); if (!hb) { hb = h('button', { class: 'round', id: 'herobtn', 'aria-label': 'Held bauen', icon: 'hero', onclick: () => this.heroSheet() }); $('side').prepend(hb); } hb.hidden = !hero;
  },
  /** Die Sets im Schrank: ein Bild mit allen Teilen, wie viele schon da sind, und was sie freischalten. */
  setCells(cell) {
    const s = this.s, c = S.active(s), worn = new Set(Object.values(c.outfit));
    const order = Object.keys(TIERS);
    return Object.entries(SETS).sort((a, b) => order.indexOf(a[1].tier) - order.indexOf(b[1].tier)).map(([id, set]) => {
      const have = set.parts.filter(p => s.wear[p]).length, all = have === set.parts.length, on = set.parts.every(p => worn.has(p)), outfit = Object.fromEntries(set.parts.filter(p => this.visible(p)).map(p => [WEAR[p].slot, p]));
      // Ein Set, von dem man nichts hat und nichts heute im Laden liegt, bleibt geheim. Sonst sieht man nur, was man hat oder heute kaufen kann.
      const known = Object.keys(outfit).length > 0, art = known ? T.portrait(document.createElement('canvas'), { fur: c.fur, genes: c.genes, hero: c.hero, outfit }, 52, { open: 0.3 }) : T.canvas(52, 52, g => { g.translate(26, 26); secretMark(g, set.tier, 21); });
      const b = cell('set', id, known ? set.name : 'Geheimes Set', all, on, art, set.tier);
      b.querySelector('.price')?.remove(); b.classList.add('setcell');
      b.prepend(h('small', { class: 'setname', text: known ? set.name : '?' })); b.append(h('span', { class: 'price' }, ico('set'), `${have}/${set.parts.length}`));
      b.setAttribute('aria-label', `${known ? `Set ${set.name}` : 'Geheimes Set'}, ${TIERS[set.tier].name}, ${have} von ${set.parts.length} Teilen${on ? ', angezogen' : ''}`);
      return b;
    });
  },
  /** Ob man ein Kostümteil sehen darf: Man hat es, oder es liegt heute im Tagesladen. */
  visible(id) { return !!this.s.wear[id] || E.stall(this.s, Date.now()).some(o => o.id === id); },
  stopTry() { this.trying = null; const me = this.stage.me; if (me) { me.preview = null; me.previewFur = null; } },
  wear(kind, id) {
    const s = this.s, c = S.active(s), me = this.stage.me; if (c.sleeping) S.sleep(s, c, false);
    if (kind === 'set') return this.wearSet(id);
    if (kind === 'fur' ? s.furs[id] || (id === 'eigen' && c.genes) : s.wear[id]) {
      this.stopTry(); if (kind === 'fur') { if (c.fur !== id) { c.fur = id; this.stage.dressed(true); } } else { S.dress(s, c, id); if (c.outfit[this.slot] === id) this.dressedSet(); else { play('pop'); me.poke(4); } } this.seen('anziehen'); this.done();
    } else if (this.trying?.id === id) { this.stopTry(); play('pop'); } else { this.stopTry(); this.trying = { kind, id }; if (kind !== 'fur' && this.visible(id)) { me.preview = { [WEAR[id].slot]: id }; me.poke(5); me.do('surprise'); } play('pop'); }
    this.closet();
  },
  /** Ein Set antippen: Hat man alle Teile, wird es angezogen (oder wieder ausgezogen), sonst anprobiert. */
  wearSet(id) {
    const s = this.s, c = S.active(s), set = SETS[id], me = this.stage.me, outfit = Object.fromEntries(set.parts.map(p => [WEAR[p].slot, p]));
    if (set.parts.every(p => s.wear[p])) {
      this.stopTry(); const on = set.parts.every(p => c.outfit[WEAR[p].slot] === p);
      if (on) { for (const p of set.parts) delete c.outfit[WEAR[p].slot]; play('whoosh'); me.do('giggle'); } else { Object.assign(c.outfit, outfit); S.track(s, 'dress', 1, s.t); this.dressedSet(); }
      this.done(); return this.closet();
    }
    if (this.trying?.id === id) { this.stopTry(); play('pop'); } else { this.stopTry(); this.trying = { kind: 'set', id }; me.preview = Object.fromEntries(Object.entries(outfit).filter(([, p]) => this.visible(p))); play('pop'); me.poke(5); me.do('surprise'); }
    this.closet();
  },
  /** Prüft nach dem Anziehen, ob ein Set komplett ist, und feiert das. */
  /** Heldenbaukasten: Maske, Umhang, Zeichen, Farben und Superkraft auswählen und gleich sehen. */
  heroSheet() {
    const c = S.active(this.s), art = h('canvas', { class: 'heroart', width: 300, height: 360 }), g = art.getContext('2d');
    const paint = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 300, 360); g.translate(150, 340); g.scale(0.62, 0.62); drawCapy(g, { fur: c.fur, genes: c.genes, hero: c.hero, outfit: Object.fromEntries(SETS.held.parts.map(p => [WEAR[p].slot, p])) }, { open: 0.3, t: 1 }); };
    const rows = Object.entries(HERO_OPTIONS).map(([part, opt]) => h('div', { class: 'herorow' }, h('b', { text: opt.name }), h('div', { class: 'chips', role: 'group', 'aria-label': opt.name }, Object.entries(opt.list).map(([v, name]) => h('button', {
      class: 'chip', 'aria-pressed': cleanHero(c.hero)[part] === v ? 'true' : 'false',
      onclick: e => { play('tap'); S.setHero(c, part, v); for (const b of e.currentTarget.parentNode.children) b.setAttribute('aria-pressed', b === e.currentTarget ? 'true' : 'false'); paint(); this.save(); if (part === 'k' && S.checkSet(this.s, c)?.hero) { this.stage.me.do(POWERS[v].pose); this.stage.aura({ fx: POWERS[v].fx }, 26); } },
    }, name)))));
    paint(); sheet('Heldenbaukasten', h('div', { class: 'herokit' }, art, h('p', { class: 'muted', text: 'Stell deinen eigenen Helden zusammen. Die Superkraft bestimmt Effekt und Pose.' }), ...rows));
  },
  dressedSet() {
    const c = S.active(this.s); let r = S.checkSet(this.s, c); this.stage.dressed(!r); if (!r) return;
    if (r.hero) r = { ...r, ...POWERS[cleanHero(c.hero).k] };
    if (r.transform) return this.transform(r);
    this.stage.me.do(r.pose); this.stage.aura(r, 26); play('level');
    if (r.first) banner(`${r.name} komplett!`, 'Dein Capybara zeigt jetzt einen eigenen Effekt und eine eigene Pose.', 'set', () => this.party()); else toast(`${r.name} komplett!`, 'set', 1600);
  },
  /** Die große Verwandlung: ein heller Blitz, eine Drehung und ein Funkenregen. */
  transform(r) {
    const stage = document.getElementById('stage') || document.body, flash = h('div', { class: 'flash', 'aria-hidden': 'true' });
    stage.append(flash); setTimeout(() => flash.remove(), 1200); play('level');
    this.stage.me.do('twirl'); this.stage.aura(r, 60); setTimeout(() => this.stage.aura(r, 40), 500);
    if (r.first) banner(`Verwandlung: ${r.name}!`, 'Dein Capybara verwandelt sich mit Funkeln und einer Drehung.', 'set', () => this.party()); else toast(`Verwandlung: ${r.name}!`, 'set', 1800);
  },
  surprise() {
    const s = this.s, c = S.active(s), own = Object.keys(s.wear); this.stopTry(); const before = JSON.stringify(c.outfit); for (let i = 0; i < 8 && JSON.stringify(c.outfit) === before; i++) { c.outfit = {}; for (const { id } of SLOTS) { const list = own.filter(w => WEAR[w].slot === id); if (list.length && Math.random() < (id === 'hat' ? 0.9 : 0.6)) c.outfit[id] = pick(list); } }
    if (own.length < 3) toast('Hol dir Sachen aus der Kostüm-Box oder dem Tagesladen, dann wird es bunter!', 'schrank'); this.stage.dressed(true); this.done(); this.closet();
  },
  undress() { const c = S.active(this.s); this.stopTry(); c.outfit = {}; play('whoosh'); this.stage.me.do('giggle'); this.done(); this.closet(); },

  /* ---------- Die Bande ---------- */

  choose(id) {
    if (id === this.s.active) return; this.stopTry(); this.s.active = id; this.stage.switched(); this.shelfKey = this.bedKey = ''; this.done(); if (this.stage.room === 'schrank') this.closet(); this.tip(); toast(`Hallo, ${S.active(this.s).name}!`, 'heart', 1500);
  },
  openGift() {
    if (!S.giftReady(this.s, Date.now())) return friends?.openGift(); const g = S.openGift(this.s, Date.now()); if (!g) return; play('yay'); this.party();
    pop('Geschenk', [h('h2', { text: 'Dein Tagesgeschenk' }), h('div', { class: 'row' }, T.foodThumb(g.food, 104)), h('div', { class: 'reward' }, ico('coin'), `+${g.coins}`), h('p', { text: `Dazu gibt es: ${FOOD[g.food].name}. ${g.streak > 1 ? `Schon ${g.streak} Tage in Folge!` : 'Morgen wartet das nächste Geschenk.'}` }), h('button', { class: 'btn green', onclick: () => close() }, 'Danke!')], { onclose: () => { play('coin'); this.pay(); this.refresh(); this.save(); } });
  },

  /* ---------- Freunde ---------- */

  /** Von wem das Päckchen auf der Wiese ist, wenn eins da ist. */
  parcel() { return friends?.parcel() || ''; },
  /** Zeigt an, wie viel Neues bei den Freunden wartet. */
  news() {
    const n = friends?.count || 0, un = this.center.count, bell = $('bell')?.querySelector('.badge'); setBadge(Math.max(n, un)); if (bell) { bell.textContent = un > 9 ? '9+' : un; bell.hidden = !un; $('bell').setAttribute('aria-label', un ? `Mitteilungen, ${un} neu` : 'Mitteilungen'); } const b = $('friendsbtn'), qn = this.s?.capys.length ? E.ready(this.s) : 0, qb = $('questbtn'); $('t-wiese')?.classList.toggle('post', n + qn > 0);
    const tb = $('tripbtn'); if (tb) { const back = (this.s?.trips || []).some(t => t.end <= Date.now()); tb.hidden = !this.s?.trips?.length; tb.querySelector('.badge').hidden = !back; tb.setAttribute('aria-label', back ? 'Reisen, jemand ist zurück' : 'Reisen'); }
    const nb = $('nestbtn'); if (nb) { const ready = !!this.s?.nest && !nestLeft(this.s, Date.now()); nb.hidden = !this.s?.nest; nb.querySelector('.badge').hidden = !ready; nb.setAttribute('aria-label', ready ? 'Nest, das Baby ist da' : 'Nest'); }
    if (qb) { const g = qb.querySelector('.badge'); g.textContent = qn; g.hidden = !qn; qb.setAttribute('aria-label', qn ? `Aufgaben und Laden, ${qn} zum Abholen` : 'Aufgaben und Laden'); }
    const ib = $('inselbtn')?.querySelector('.badge'); if (ib) ib.hidden = !friends?.funk?.offen.length;
    if (!b) return;
    const badge = b.querySelector('.badge'); badge.textContent = n > 9 ? '9+' : n; badge.hidden = !n; b.setAttribute('aria-label', n ? `Freunde, ${n} neu` : 'Freunde');
  },
  /** Zurück vom Besuch. */
  home() { $('ui').hidden = false; this.measure(); this.stage.resize(); this.stage.start(); this.refresh(); this.news(); },

  /* ---------- Minispiele ---------- */

  /** Die Spieleauswahl: drei Fächer, neue Spiele kommen mit den Stufen dazu. */
  /** Partien oder Einladungen haben sich geändert. */
  duels() { if (this.gameTab === 'freunde' && this.stage?.room === 'spiele' && !gameOpen()) this.gameList(); },
  gameList() {
    const el = $('gamebox'); if (!el) return; const s = this.s; this.gameTab ||= 'action'; const group = GROUPS.find(g => g.id === this.gameTab), x = el.querySelector('.games')?.scrollLeft || 0;
    const fresh = id => s.level >= GAME_LEVEL[id] && !s.best[id] && GAME_LEVEL[id] > 0;
    const card = id => {
      const g = GAMES[id], need = GAME_LEVEL[id], lock = s.level < need, boss = id === 'socke' && S.bossOf(s, Date.now()).done, daily = S.dailyOpen(s, id, Date.now());
      const note = lock ? `Ab Stufe ${need}` : boss ? 'Diese Woche schon sauber' : g.puzzle ? (s.best[id] ? `Geschafft: Stufe ${s.best[id]}` : g.short) : s.best[id] ? `Rekord: ${s.best[id]} ${g.unit}` : g.short;
      return h('button', { class: `card${lock || boss ? ' locked' : ''}`, 'aria-disabled': lock || boss ? 'true' : null, 'aria-label': `${g.name}, ${note}`, onclick: () => { if (lock) { play('no'); return toast(`${g.name} kommt ab Stufe ${need}.`, 'lock'); } if (boss) { play('no'); return toast('Die Socke ist sauber. Nächste Woche kommt eine neue.', 'star'); } this.playGame(id); } },
        T.canvas(180, 104, g.thumb), h('span', {}, h('b', { text: g.name }), h('small', {}, lock ? ico('lock') : null, note)), fresh(id) ? h('i', { class: 'new', text: 'Neu' }) : daily && !lock ? h('i', { class: 'new', text: 'Tagesrätsel' }) : null);
    };
    const tabs = [{ id: 'freunde', name: 'Mit Freunden', games: [] }, ...GROUPS, { id: 'alle', name: 'Alle Spiele', games: [] }];
    const chips = () => h('div', { class: 'chips', role: 'group', 'aria-label': 'Spiele' }, tabs.map(g => h('button', { class: `chip${g.id === 'freunde' ? ' mates' : ''}`, 'aria-pressed': g.id === this.gameTab ? 'true' : 'false', onclick: () => { play('tap'); this.gameTab = g.id; this.gameList(); if (g.id === 'freunde') loadFriends(); } }, g.name, g.games.some(fresh) || g.id === 'freunde' && friends?.party.waiting > 0 ? h('i', { class: 'dot' }) : null)));
    if (this.gameTab === 'freunde') {
      const wins = id => { const w = s.mp.wins[id]; return w ? `${w[0]} gewonnen, ${w[0] + w[1] + w[2]} gespielt` : MODES[id].tease; };
      const y = el.querySelector('.mpscroll')?.scrollTop || 0, chip = el.querySelector('.chips')?.scrollLeft || 0; el.replaceChildren(chips(), h('div', { class: 'mpscroll' }, ...[h('div', { class: 'mpline' }, h('p', { class: 'mphint' }, ico('friends'), h('span', { text: 'Spiel aussuchen, Freund einladen, los!' })), h('button', { class: 'btn small pale', onclick: async () => { play('tap'); const f = canFriends() ? await loadFriends() : null; if (f) f.party.stats(); else openFriends(); } }, ico('stats'), 'Statistik')), friends?.party.overview(), h('div', { class: 'games two' }, Object.entries(MODES).map(([id, m]) => h('button', { class: 'card', 'aria-label': `${m.name}, ${wins(id)}`, onclick: () => playTogether(id) }, T.canvas(180, 104, m.thumb), h('span', {}, h('b', { text: m.name }), h('small', { text: wins(id) })))))].filter(Boolean))); el.querySelector('.mpscroll').scrollTop = y; el.querySelector('.chips').scrollLeft = chip; return;
    }
    if (this.gameTab === 'alle') {
      // Übersicht: alle Spiele mit Rekord und dem Capy, das ihn geholt hat
      const row = id => { const g = GAMES[id], need = GAME_LEVEL[id], lock = s.level < need, by = s.bestBy[id], rec = s.best[id] ? (g.puzzle ? `Stufe ${s.best[id]}` : `${s.best[id]} ${g.unit}`) : '';
        return h('button', { class: `gamerow${lock ? ' locked' : ''}`, 'aria-label': `${g.name}. ${lock ? `Ab Stufe ${need}` : rec ? `Rekord ${rec}${by ? ` von ${by}` : ''}` : 'Noch kein Rekord'}`, onclick: () => { if (lock) { play('no'); return toast(`${g.name} kommt ab Stufe ${need}.`, 'lock'); } this.playGame(id); } },
          T.canvas(64, 38, g.thumb), h('span', { class: 'gname' }, h('b', { text: g.name }), h('small', { text: GROUPS.find(x => x.games.includes(id)).name })),
          h('span', { class: 'grec' }, lock ? h('small', {}, ico('lock'), `Ab Stufe ${need}`) : rec ? [h('b', { text: rec }), h('small', { text: by ? `von ${by}` : 'Rekord' })] : h('small', { text: 'Noch kein Rekord' }))); };
      el.replaceChildren(chips(),
        h('div', { class: 'allgames' }, h('button', { class: 'player', onclick: () => playerSheet(() => this.gameList()) }, ico('paw'), h('span', {}, h('small', { text: 'Spielername' }), h('b', { text: s.player })), ico('pencil')),
          ...GROUPS.flatMap(g => g.games).map(row)));
      return;
    }
    el.replaceChildren(chips(),
      h('div', { class: 'games' }, group.games.map(card)));
    el.querySelector('.games').scrollLeft = x;
  },
  /** Quatsch-Besuch angetippt: er kommt ins Album. */
  meetQuatsch() {
    const r = S.catchQuatsch(this.s, Date.now()); if (!r) return; const q = QUATSCH[r.id], [x, y] = this.stage.visitorAt();
    play('star'); buzz('combo'); this.stage.fx.stars(x, y - 60, 16, 200); this.stage.fx.word(q.text, Math.max(-110, Math.min(110, x - 60)), y - 170, { size: 26, col: '#fff', life: 2.6, rot: 0 });
    toast(`${q.name}${r.first ? ' ist neu im Album' : ' war wieder da'}. +${r.coins} Münzen`, 'star'); this.save(); this.refresh();
  },
  playGame(id) {
    const c = S.active(this.s); play('tap'); if (c.sleeping) S.sleep(this.s, c, false);
    if (!S.canPlay(c)) return tooTired(c);
    this.stage.stop(); $('ui').hidden = true; musicMode('game');
    startGame(id, $('game'), { capy: c, band: this.s.capys, place: this.s.place, best: this.s.best[id] || 0,
      finish: (score, bonus, extra) => { const r = S.finishGame(this.s, c, id, score, bonus, extra); this.save(); return r; },
      top: () => friends?.book?.top(id, this.s.best[id] || 0) || [],
      tips: () => ({ n: this.s.tips, next: S.TIP_EVERY - this.s.tipStep }), useTip: () => { const ok = S.useTip(this.s); if (ok) this.save(); return ok; },
      dailyOpen: () => S.dailyOpen(this.s, id, Date.now()), boss: () => ({ ...S.bossOf(this.s, Date.now()) }),
      again: () => S.canPlay(c),
      quit: r => { $('ui').hidden = false; musicMode('home'); this.enter('spiele'); this.stage.resize(); this.stage.start(); for (const x of r) this.done(x); this.refresh(); if (r.length) this.pay(); if (!S.canPlay(c)) tooTired(c); } });
  },
};

/* ---------- Freunde ---------- */

/** Der Freunde-Bereich wird erst geladen, wenn er gebraucht wird. In Claude gibt es keine Verbindung nach draußen. */
let friends = null, loading = null, invite = '';
const canFriends = () => !window.claude && typeof WebSocket === 'function' && !!window.crypto?.subtle;
function loadFriends() {
  if (!canFriends()) return Promise.resolve(null);
  return loading ??= import('./friends/main.js').then(m => { friends = m.start(app); app.news(); return friends; }).catch(e => { console.error(e); loading = null; return null; });
}
async function openFriends(name) {
  play('tap');
  if (!canFriends()) return pop('Freunde', [h('h2', { text: 'Freunde gibt es in der App' }), h('p', { text: 'Hier in Claude kann Capybande keine Verbindung zu anderen aufbauen. Öffne Capybande als App auf deinem Handy, dort findest du die Freunde auf der Wiese.' }), h('button', { class: 'btn green', onclick: () => close() }, 'Okay')]);
  const f = await loadFriends(); if (!f) return toast('Freunde klappt auf diesem Gerät gerade nicht.', 'friends', 3000); if (!gameOpen()) f.open(name);
}
/** Mit Freunden spielen: öffnet die Auswahl, wen man einladen möchte. */
async function playTogether(id) {
  if (!canFriends()) return openFriends(); play('tap'); const f = await loadFriends(); if (!f) return toast('Freunde klappt auf diesem Gerät gerade nicht.', 'friends', 3000); if (!gameOpen()) f.party.open(id);
}
/** Ein geteilter Link wie …/capybara/#freund=mochi führt direkt zu diesem Freund. */
let going = '';
function readInvite() {
  const g = location.hash.match(/geh=([^&]+)/); if (g) { try { going = decodeURIComponent(g[1]); } catch { going = ''; } history.replaceState(null, '', location.pathname + location.search); return; }
  const m = location.hash.match(/freund=([^&]+)/); if (!m) return; try { invite = decodeURIComponent(m[1]); } catch { invite = m[1]; }
  history.replaceState(null, '', location.pathname + location.search);
}
let inselLaeuft = false;
/** Die Insel wird erst geladen, wenn sie gebraucht wird. Die Freunde dürfen danach dazukommen. */
async function openInsel() {
  if (inselLaeuft || gameOpen() || !app.s.capys.length) return; inselLaeuft = true; try { const m = await import('./insel/insel.js'); if (localStorage.getItem('capybande-freunde')) await Promise.race([loadFriends(), new Promise(r => setTimeout(r, 2500))]); if (!gameOpen()) await m.oeffne(app, () => friends); } catch (e) { console.error(e); toast('Die Insel lässt sich gerade nicht öffnen.', 'close', 3000); } finally { inselLaeuft = false; }
}
function useInvite() { if (going && app.s.capys.length) { const g = going; going = ''; app.open(g); return; } if (!invite || !app.s.capys.length || gameOpen()) return; const name = invite; invite = ''; openFriends(name); }
addEventListener('hashchange', () => { readInvite(); useInvite(); });
// Tipp auf eine Mitteilung, während die App schon offen ist
navigator.serviceWorker?.addEventListener('message', e => { if (typeof e.data?.go === 'string' && app.stage) app.open(e.data.go); });

const broke = r => { play('no'); toast(`Dir fehlen noch ${r.missing} Münzen. Spiel ein Minispiel!`, 'coin'); };

function tooTired(c) {
  play('yawn'); const others = app.s.capys.some(o => o !== c && S.canPlay(o));
  pop('Zu müde', [h('h2', { text: `${c.name} ist zu müde` }), T.figure(document.createElement('canvas'), c, 150, 170, { lid: 0.55, mouth: 'o' }), h('p', { text: 'Nach einer halben Stunde Schlaf ist die Energie wieder voll. Fruchtsaft und Kakao helfen auch.' }),
    h('div', { class: 'row' }, h('button', { class: 'btn blue', onclick: () => { close(); app.go('bett'); } }, ico('bett'), 'Ins Bett'), others && h('button', { class: 'btn', onclick: () => bandSheet() }, ico('paw'), 'Wechseln'), h('button', { class: 'btn pale', onclick: () => close() }, 'Okay'))]);
}

/** Essen aus der Leiste ziehen: hoch zum Mund, seitlich wird geblättert. */
function dragFood(el) {
  let d = null, skip = false; const st = () => app.stage;
  el.addEventListener('pointerdown', e => { const b = e.target.closest('.food'); skip = false; d = b && !d ? { id: b.dataset.id, b, x: e.clientX, y: e.clientY, pid: e.pointerId, on: false } : d; });
  el.addEventListener('pointermove', e => {
    if (!d || e.pointerId !== d.pid) return; const [x, y] = st().point(e);
    if (!d.on) { const dx = Math.abs(e.clientX - d.x), dy = d.y - e.clientY, side = st().insets.right > 0; if (side ? d.x - e.clientX > 12 && dx > Math.abs(dy) : dy > 10 && dy > dx * 0.7) { d.on = skip = true; try { d.b.setPointerCapture(d.pid); } catch { /* egal */ } st().beginFood(d.id, x, y, 'shelf'); app.touched(); } else return; }
    st().moveFood(x, y);
  });
  const end = e => { if (!d || e.pointerId !== d.pid) return; const on = d.on; d = null; if (on) { if (e.type === 'pointerup') st().dropFood(); else { st().drag = null; if (st().me) st().me.wantOpen = 0; } } };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.addEventListener('click', e => { const b = e.target.closest('.food'); if (!b || skip) { skip = false; return; } st().serve(b.dataset.id); });
}

/* ---------- Fenster ---------- */

function foodSheet() {
  const cash = h('span', { class: 'money' }), c = S.active(app.s), upd = () => cash.replaceChildren(ico('coin'), String(app.s.coins)); upd();
  sheet('Leckereien', h('div', { class: 'goods' }, Object.entries(FOOD).map(([id, f]) => {
    const n = h('span', { class: 'badge' }), show = () => { const k = app.s.pantry[id] || 0; n.textContent = k; n.classList.toggle('zero', !k); }; show();
    const fav = c.favKnown && c.fav === id; return h('div', { class: `good${fav ? ' fav' : ''}` }, fav && h('span', { class: 'love', role: 'img', 'aria-label': `Lieblingsessen von ${c.name}`, icon: 'heart' }), n, T.foodThumb(id, 62), h('b', {}, f.name), h('small', { text: f.wake >= 20 ? `+${f.wake} wach` : `+${f.fill} satt` }), h('button', { class: 'btn small', 'aria-label': `${f.name} kaufen, ${f.price} Münzen`, onclick: () => { const r = S.buy(app.s, 'food', id); if (!r.ok) return r.why === 'voll' ? toast('Davon hast du schon genug.') : broke(r); play('coin'); show(); bump(n); upd(); app.done(r); } }, money(f.price)));
  })), { extra: cash, onclose: () => app.refresh() });
}

function placeSheet() {
  const s = app.s, list = h('div', { class: 'views' }), cash = h('span', { class: 'money' });
  const draw = () => { cash.replaceChildren(ico('coin'), String(s.coins)); list.replaceChildren(...Object.entries(PLACES).map(([id, p]) => { const on = s.place === id, mine = s.places[id];
    return h('div', { class: `view${on ? ' on' : ''}` }, T.placeThumb(id, 170, 112), h('div', {}, h('b', { text: p.name }), h('button', { class: `btn small ${on ? 'green' : mine ? 'pale' : ''}`, 'aria-label': on ? `${p.name}, ausgewählt` : mine ? `${p.name} auswählen` : `${p.name} kaufen, ${p.price} Münzen`, onclick: () => { if (on) return close(); if (!mine) { const r = S.buy(s, 'place', id); if (!r.ok) return broke(r); play('buy'); app.done(r); } else play('pop'); s.place = id; app.stage.resize(); app.save(); draw(); } }, on ? 'Hier seid ihr' : mine ? 'Hingehen' : money(p.price)))); })); };
  draw(); sheet('Landschaften', list, { extra: cash });
}

function bandSheet() {
  const s = app.s, price = S.adoptPrice(s);
  const row = c => { const n = S.hearts(c), f = h('canvas', {}); T.portrait(f, c, 74, c.sleeping ? { lid: 1 } : S.need(c) ? { mouth: 'sad', brow: -1 } : { open: 0.3 });
    return h('div', { class: `petrow${c.id === s.active ? ' on' : ''}` }, f, h('button', { class: 'pick', 'aria-label': `${c.name} auswählen`, onclick: () => { close(); app.choose(c.id); } }),
      h('div', {}, h('h3', { text: c.name }), h('div', { class: 'hearts', 'aria-label': `Freundschaft ${n} von 5` }, [1, 2, 3, 4, 5].map(i => ico(i <= n ? 'heart' : 'heart0')), h('span', { text: c.sleeping ? 'schläft' : FORMS[c.form]?.name || S.growth(c).name })),
        h('div', { class: 'minis' }, S.STATS.map(k => { const i = h('i', { class: c[k] < 25 ? 'low' : null }); i.style.width = `${Math.max(6, c[k])}%`; return h('span', { 'aria-label': `${GAUGE[k][1]} ${Math.round(c[k])}` }, ico(GAUGE[k][0]), h('em', {}, i)); })),
        h('div', { class: 'trait', title: traitData(c).text }, ico('star'), `${traitData(c).name}: ${traitData(c).text}`),
        c.favKnown && h('div', { class: 'fav' }, T.foodThumb(c.fav, 20), `Liebt ${FOOD[c.fav].name}`)),
      h('button', { class: 'round', 'aria-label': `${c.name} umbenennen`, icon: 'pencil', onclick: () => rename(c) })); };
  const fam = tab => () => { play('tap'); familySheet(app, tab, () => bandSheet()); };
  sheet('Deine Bande', h('div', { class: 'pets' }, s.capys.map(row),
    h('div', { class: 'famrow' }, h('button', { class: 'btn small pale', onclick: fam('weide') }, ico('hill'), s.herd.length ? `Weide (${s.herd.length})` : 'Weide'), h('button', { class: 'btn small pale', onclick: fam('mischen') }, ico('heart'), s.nest ? (nestLeft(s, Date.now()) ? 'Nest' : 'Baby da!') : 'Mischen'), h('button', { class: 'btn small pale', onclick: fam('reisen') }, ico('trip'), s.trips?.length ? `Reisen (${s.trips.length})` : 'Reisen'), h('button', { class: 'btn small pale', onclick: fam('album') }, ico('set'), 'Album')),
    price === null ? h('p', { class: 'note', text: 'Deine Bande ist komplett. Mehr Platz ist auch auf der großen Weide nicht.' }) : h('button', { class: 'btn wide newpet', onclick: () => { if (s.coins < price) return broke({ missing: price - s.coins }); adoptBox(false); } }, ico('plus'), 'Neues Capybara', money(price)),
    h('button', { class: 'btn wide blue', onclick: () => openFriends() }, ico('friends'), 'Freunde besuchen')));
}

function nameField(value) {
  const input = h('input', { type: 'text', maxlength: 12, value, 'aria-label': 'Name', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: 'done' }); input.addEventListener('keydown', e => { if (e.key === 'Enter') input.blur(); });
  const free = () => S.NAMES.filter(n => n !== input.value && !app.s.capys.some(c => c.name === n));
  return { input, box: h('div', { class: 'namebox' }, input, h('button', { class: 'round', 'aria-label': 'Anderer Vorschlag', icon: 'dice', onclick: () => { input.value = pick(free()); play('tap'); input.dispatchEvent(new Event('input')); } })) };
}
/** Spielername ändern. Er steht in der Spieleübersicht und bei Rekorden. */
function playerSheet(back) {
  const input = h('input', { type: 'text', maxlength: 18, value: app.s.player, 'aria-label': 'Spielername', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: 'done' }); input.addEventListener('keydown', e => { if (e.key === 'Enter') input.blur(); });
  pop('Spielername', [h('h2', { text: 'Dein Spielername' }), h('p', { text: 'So heißt du in Capybande. Deine Capys haben ihre eigenen Namen.' }),
    h('div', { class: 'namebox' }, input, h('button', { class: 'round', 'aria-label': 'Anderer Vorschlag', icon: 'dice', onclick: () => { input.value = S.playerName(Math.random()); play('tap'); } })),
    h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: () => { close(); back?.(); } }, 'Zurück'), h('button', { class: 'btn green', onclick: () => { app.s.player = S.cleanPlayer(input.value, app.s.player); play('star'); app.save(); close(); back?.(); } }, 'Fertig'))]);
}
/** Ausführliche Anleitung, wie Capybande als App auf den Home-Bildschirm kommt. */
function installGuide() {
  pop('Als App ablegen', [h('h2', { text: standalone() ? 'Schon erledigt' : 'Auf den Home-Bildschirm' }),
    standalone() ? h('p', { text: 'Du hast Capybande schon als App geöffnet. Sie läuft jetzt auch ohne Internet.' }) : installSteps(!installHint()),
    h('button', { class: 'btn green', onclick: () => close() }, 'Verstanden')]);
}
function rename(c) {
  const f = nameField(c.name); pop('Umbenennen', [h('h2', { text: 'Wie soll es heißen?' }), T.portrait(document.createElement('canvas'), c, 110, { open: 0.3 }), f.box, h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: () => bandSheet() }, 'Zurück'), h('button', { class: 'btn green', onclick: () => { c.name = S.cleanName(f.input.value, c.name); play('star'); app.done(); app.tip(); bandSheet(); } }, 'Fertig'))]);
}

/** Lebendige Vorschau in einem Fenster. */
function livePreview(w, ht, look) {
  const k = document.createElement('canvas'), a = new Actor({ id: 'x', name: '', born: 3, love: 999, food: 90, fun: 90, clean: 100, energy: 100, sleeping: false, outfit: {}, fur: 'klassisch', ...look }); let last = 0;
  const f = t => { if (!k.isConnected && last) return; const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016); last = t; a.update(dt); const d = Math.min(3, devicePixelRatio || 1); if (k.width !== Math.round(w * d)) { k.width = Math.round(w * d); k.height = Math.round(ht * d); k.style.width = `${w}px`; k.style.height = `${ht}px`; } const c = k.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, ht); c.translate(w / 2, ht - 12); const z = Math.min(w / 330, ht / 430); c.scale(z, z); a.draw(c); requestAnimationFrame(f); };
  requestAnimationFrame(f); return { k, a };
}

/** Ein neues Capybara aussuchen. first = ganz am Anfang, geschenkt. */
function adoptBox(first) {
  const s = app.s, price = S.adoptPrice(s), used = S.everyone(s).map(c => c.fur), furs = Object.keys(FUR).filter(f => s.furs[f]); let fur = furs.find(f => !used.includes(f)) || furs[0];
  const live = livePreview(210, innerHeight < 480 ? 104 : innerHeight < 640 ? 170 : 230, { fur }), free = S.NAMES.filter(n => !S.everyone(s).some(c => c.name === n)), f = nameField(pick(free.length ? free : S.NAMES)), dots = h('div', { class: 'furs', role: 'group', 'aria-label': 'Fellfarbe' });
  const paint = () => dots.replaceChildren(...furs.map(id => { const b = h('button', { class: 'fur', 'aria-label': FUR[id].name, 'aria-pressed': id === fur ? 'true' : 'false', onclick: () => { fur = id; live.a.capy.fur = id; live.a.do(pick(['yay', 'wave', 'surprise'])); play('pop'); paint(); } }); b.style.setProperty('--b', FUR[id].base); b.style.setProperty('--l', FUR[id].light); return b; })); paint(); setTimeout(() => live.a.do('wave'), 500);
  const go = () => { const r = S.adopt(s, { name: f.input.value, fur }, Date.now()); if (!r.ok) return broke(r); write(s); close(); play('yay'); if (first) return begin(true); if (!r.home) { app.done(r); return toast(`${r.capy.name} grast auf der großen Weide. Unter „Deine Bande“ kannst du tauschen.`, 'hill', 3200); } app.enter('wiese'); app.stage.room === 'wiese' ? app.stage.seat(true) : app.stage.go('wiese'); app.stage.me.do('yay'); app.party(); app.done(r); app.tip(); toast(`Willkommen in der Bande, ${r.capy.name}!`, 'heart', 2600); };
  pop('Neues Capybara', [h('h2', { text: first ? 'Such dir ein Capybara aus!' : 'Neues Capybara' }), live.k, dots, f.box, first ? null : h('p', { class: 'note', text: 'Mehr Fellfarben gibt es im Schrank.' }), h('div', { class: 'row' }, first ? null : h('button', { class: 'btn pale', onclick: () => bandSheet() }, 'Zurück'), h('button', { class: 'btn green', onclick: go }, first ? 'Los geht’s!' : 'Aufnehmen', first ? null : money(price)))], { locked: first });
}

/** Knopf "Vibration testen". Auf dem iPhone tippt der Finger dabei selbst einen echten Schalter an. */
function testBuzz(run) {
  const el = isIOS ? tapPad('opt tick', ico('hand'), h('span', { text: 'Vibration testen' })) : h('button', { class: 'opt' }, ico('hand'), h('span', { text: 'Vibration testen' }));
  if (!isIOS) { el.addEventListener('click', run); return el; }
  // Nur der Klick auf den Schalter selbst zählt. Ist die Vibration aus, ist der Schalter gesperrt und es kommt nur der Hinweis.
  const box = el.querySelector('input'); el.addEventListener('click', e => { if (e.target === box) run(); });
  el.addEventListener('pointerup', () => { if (box.disabled) run(); }); return el;
}

/** Spielstand als Code sichern oder einen Code einfügen, zum Beispiel von Safari in die App auf dem Home-Bildschirm. */
function moveSheet() {
  S.tick(app.s, Date.now()); write(app.s);
  const friendsRaw = () => { try { return JSON.parse(localStorage.getItem('capybande-freunde')); } catch { return null; } };
  const hasFriends = !!friendsRaw()?.name, take = h('input', { type: 'checkbox', checked: hasFriends });
  const code = () => packSave(app.s, take.checked ? friendsRaw() : null);
  const copy = h('button', { class: 'btn green', onclick: async () => { play('tap'); try { await navigator.clipboard.writeText(code()); toast('Code kopiert. Füg ihn auf dem anderen Gerät unter „Spielstand übertragen“ ein.', 'check', 3600); } catch { area.value = code(); area.select(); toast('Kopieren ging nicht. Der Code steht unten im Feld, halte den Finger darauf und wähle Kopieren.', 'share', 4200); } } }, ico('check'), 'Code kopieren');
  const file = h('button', { class: 'btn pale', onclick: async () => { play('tap'); const day = new Date().toISOString().slice(0, 10); await keep(new File([code()], `capybande-spielstand-${day}.txt`, { type: 'text/plain' })); } }, ico('share'), 'Als Datei');
  const area = h('textarea', { class: 'field code', rows: 4, placeholder: 'Code hier einfügen', 'aria-label': 'Code zum Einfügen', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'none', spellcheck: 'false' }), error = h('p', { class: 'error', role: 'alert', hidden: true });
  const pick = h('input', { type: 'file', accept: '.txt,text/plain,application/json', hidden: true, onchange: async () => { const f = pick.files?.[0]; pick.value = ''; if (!f) return; try { area.value = await f.text(); } catch { area.value = ''; } use(); } });
  const use = () => {
    error.hidden = true; let got; try { got = unpackSave(area.value, Date.now()); } catch (e) { error.textContent = e.message; error.hidden = false; play('no'); return; }
    const names = got.s.capys.map(c => c.name).slice(0, 3).join(', ') + (got.s.capys.length > 3 ? ' und mehr' : '');
    pop('Einfügen', [h('h2', { text: 'Diesen Spielstand nehmen?' }), h('p', { text: `Stufe ${got.s.level}, ${got.s.coins} Münzen, ${got.s.capys.length} ${got.s.capys.length === 1 ? 'Capybara' : 'Capybaras'}: ${names}.${got.f ? ' Dein Freundesname und deine Freunde kommen mit.' : ''}` }),
      h('p', { class: 'note', text: 'Dein jetziger Spielstand auf diesem Gerät wird dabei ersetzt.' }),
      h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: () => moveSheet() }, 'Zurück'), h('button', { class: 'btn green', onclick: () => {
        if (friends?.book) { friends.book.stop(); friends.book.save = () => {}; } late = null; app.s = got.s; app.s.t = Date.now(); write(app.s); try { if (got.f) localStorage.setItem('capybande-freunde', JSON.stringify(got.f)); } catch { /* kein Platz */ }
        play('yay'); close(); toast('Spielstand übernommen. Capybande startet neu.', 'check', 2000); setTimeout(() => location.reload(), 900);
      } }, 'Ja, übernehmen'))]);
  };
  sheet('Spielstand übertragen', h('div', { class: 'move' },
    h('h3', { text: 'Von diesem Gerät mitnehmen' }),
    h('p', { class: 'note', text: 'Kopier den Code oder speichere ihn als Datei. Auf dem anderen Gerät oder in der App auf dem Home-Bildschirm öffnest du dann auch dieses Fenster und fügst ihn unten ein.' }),
    hasFriends && h('label', { class: 'check' }, take, h('span', { text: 'Freundesname und Freunde mitnehmen. Spiel dann nur noch auf dem neuen Gerät, sonst kommt Post durcheinander.' })),
    h('div', { class: 'row' }, copy, file),
    h('h3', { text: 'Hierher holen' }),
    area, error,
    h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: () => { play('tap'); pick.click(); } }, 'Datei wählen'), h('button', { class: 'btn green', onclick: () => { play('tap'); use(); } }, 'Einfügen')), pick,
    h('p', { class: 'note', text: 'Der Code ist dein ganzer Spielstand. Gib ihn nur weiter, wenn der andere deine Bande übernehmen soll.' })));
}

function settings() {
  const s = app.s, opt = (sym, text, key, set) => h('button', { class: 'opt', role: 'switch', 'aria-checked': String(s[key]), onclick: e => { s[key] = !s[key]; set(s[key]); e.currentTarget.setAttribute('aria-checked', String(s[key])); wakeAudio(); play('tap'); app.save(); } }, ico(sym), h('span', { text }), h('i', { class: 'switch' }));
  sheet('Einstellungen', h('div', { class: 'opts' }, opt('speaker', 'Töne', 'sound', setSound), opt('note', 'Musik', 'music', setMusic), opt('heart', 'Capy-Stimmen', 'voice', setVoice), opt('hand', 'Vibration', 'buzz', setBuzz),
    testBuzz(() => { buzz('combo'); if (!s.buzz) toast('Die Vibration ist ausgeschaltet.', 'hand'); else if (!canBuzz()) pop('Vibration', [h('h2', { text: 'Vibration' }), h('p', { text: iosVersion() ? `Auf dem iPhone geht Vibration in einer Webseite erst ab iOS 18. Dein iPhone hat iOS ${iosVersion()}.` : 'Dieses Gerät kann aus einer Webseite heraus nicht vibrieren.' }), h('button', { class: 'btn green', onclick: () => close() }, 'Verstanden')]); else if (iosVersion()) toast('Gespürt? Sonst: Einstellungen, Töne & Haptik, System-Haptik einschalten.', 'hand'); }),
    h('button', { class: 'opt', onclick: () => { play('tap'); app.center.settings(settings); } }, ico('bell'), h('span', { text: 'Benachrichtigungen' })),
    h('button', { class: 'opt', onclick: () => moveSheet() }, ico('share'), h('span', { text: 'Spielstand übertragen' })),
    h('button', { class: 'opt', onclick: () => playerSheet(settings) }, ico('paw'), h('span', { text: `Spielername: ${s.player}` })),
    h('button', { class: 'opt', onclick: () => installGuide() }, ico('addbox'), h('span', { text: standalone() ? 'Capybande ist schon als App da' : 'Als App auf den Home-Bildschirm' })),
    h('button', { class: 'opt', onclick: () => pop('Neu anfangen', [h('h2', { text: 'Ganz von vorne?' }), h('p', { text: `Deine Bande, alle Münzen und alle Sachen sind dann für immer weg.${friends?.name ? ' Deinen Freundesnamen und deine Freunde behältst du.' : ''}` }), h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: () => close() }, 'Lieber nicht'), h('button', { class: 'btn', onclick: () => restart() }, 'Alles löschen'))]) }, ico('close'), h('span', { text: 'Neu anfangen' })),
    h('p', { class: 'note', text: `${cloud.on ? 'Dein Spielstand liegt privat in deinem Claude-Konto.' : 'Dein Spielstand liegt nur auf diesem Gerät.'} Schriften: Lilita One und Nunito (freie Lizenz OFL).` })));
}
/** Setzt einen anderen Spielstand ein und räumt die Bühne. */
function swap(s) { app.s = s; close(true); $('ui').hidden = true; const st = app.stage; st.stop(); st.actors.clear(); st.room = 'wiese'; st.meal = st.plate = st.drag = null; st.fx.clear(); app.trying = null; }
function restart() { const { sound, music, voice: v, buzz } = app.s; late = null; swap({ ...S.newGame(Date.now()), sound, music, voice: v, buzz }); setBuzz(buzz); wipe(); cloud.wipe(); app.stage.resize(); adoptBox(true); }
/** Ein neuerer Spielstand aus dem Konto kam erst nach dem Start an. */
let late = null;
function arrive() { if (!late || gameOpen() || friends?.visiting) return; const s = late; late = null; S.tick(s, Date.now()); setSound(s.sound); setMusic(s.music); setVoice(s.voice); setBuzz(s.buzz); swap(s); begin(false); app.save(); toast('Dein Spielstand ist wieder da!', 'heart'); }

/* ---------- Start ---------- */

function begin(fresh) {
  const st = app.stage; $('ui').hidden = false; app.enter('wiese'); st.room = 'wiese'; app.refresh(); st.resize(); st.seat(true); st.start(); st.me.jump(420); st.me.do(fresh ? 'yay' : S.need(S.active(app.s)) ? 'wave' : 'yay');
  if (fresh) { app.party(); st.fx.word('Hallo!', 0, -400, { size: 56, life: 1.6 }); }
  // Wurde beim Öffnen einer Box neu geladen, kommt dasselbe Ergebnis noch einmal, ohne neue Kosten.
  if (app.s.unbox) { const kind = app.s.unbox.kind; setTimeout(() => reveal(app, () => boxSheet(app, kind)), 700); }
  if (invite || localStorage.getItem('capybande-freunde')) loadFriends().then(() => setTimeout(useInvite, fresh ? 1400 : 500)); else if (going) setTimeout(useInvite, 500);
  app.center.check(); app.plan(); setTimeout(() => app.center.sync(friends?.book), 4000);
  if (!app.s.seen.offline) whenOffline(() => setTimeout(() => { if (app.s.seen.offline) return; app.seen('offline'); toast('Läuft jetzt auch ohne Internet!', 'heart', 3200); }, 5000));
}

function measureAll() { if (!app.stage) return; if (!$('ui').hidden) app.measure(); app.stage.resize(); }

async function boot() {
  readInvite(); const now = Date.now(), saved = load(now), kept = await handover(() => app.s);
  app.s = [saved, kept].filter(Boolean).sort((a, b) => b.savedAt - a.savedAt)[0] || S.newGame(now); S.tick(app.s, now); setSound(app.s.sound); setMusic(app.s.music); setVoice(app.s.voice); setBuzz(app.s.buzz); setBuzz(app.s.buzz);
  await Promise.race([Promise.all(['400 30px "Lilita One"', '900 16px "Nunito"', '700 16px "Nunito"'].map(f => document.fonts.load(f))).catch(() => {}), new Promise(r => setTimeout(r, 2500))]);
  app.center = new Center(app); app.build(); app.stage = new Stage(app, $('bga'), $('bgb'), $('fg')); app.stage.resize();
  for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, wakeAudio, { capture: true, passive: true });
  for (const e of ['gesturestart', 'contextmenu']) document.addEventListener(e, q => { if (q.target?.tagName !== 'INPUT') q.preventDefault(); });
  new ResizeObserver(() => measureAll()).observe($('app')); addEventListener('orientationchange', () => setTimeout(measureAll, 250));
  document.addEventListener('visibilitychange', () => { const off = document.hidden; audioSleep(off); if (off) { S.tick(app.s, Date.now()); write(app.s); app.stage.stop(); pauseGame(true); friends?.hide(); for (const d of [...app.doubts.values()]) d.ask(); app.plan(true); } else { S.tick(app.s, Date.now()); app.refresh(); if (!$('ui').hidden) app.stage.start(); pauseGame(false); friends?.show(); app.center.check(); app.center.draw?.(); } });
  addEventListener('pagehide', () => write(app.s));
  setInterval(() => { arrive(); if (!app.s.capys.length) return; if (document.hidden) { if (++app.dark % 30 === 0) { S.tick(app.s, Date.now()); app.center.check(); } return; } if (++app.dark % 5 === 0) app.center.check(); S.tick(app.s, Date.now()); if (!gameOpen()) app.refresh(); if ((app.s.nest || app.s.trips?.length) && ++app.nestTick % 20 === 0) app.news(); }, 1000); setInterval(() => { if (!document.hidden) app.save(); }, 15000);
  registerWorker(() => !gameOpen() && !dialogOpen() && !friends?.visiting); navigator.storage?.persist?.().catch(() => {});
  const other = await cloud.start(app.s, s => { late = s; }); if (other) { app.s = other; S.tick(app.s, Date.now()); setSound(app.s.sound); setMusic(app.s.music); setVoice(app.s.voice); setBuzz(app.s.buzz); } alsoSave(s => cloud.push(s));
  // Kurz nach dem Start einmal nach Mitteilungen fragen, sobald kein anderes Fenster offen ist.
  if (app.s.capys.length) setTimeout(function later(n = 0) { if (dialogOpen() || gameOpen()) { if (n < 20) setTimeout(() => later(n + 1), 4000); return; } app.center.ask(); }, 3000);
  if (app.s.capys.length) begin(false); else if (installHint() && !standalone() && matchMedia('(pointer: coarse)').matches) welcome(); else adoptBox(true);
  $('splash').classList.add('bye'); setTimeout(() => $('splash').remove(), 500);
}
/** Auf dem Telefon im Browser: erst zeigen, wie Capybande zur App wird. */
function welcome() { pop('Capybande als App', [h('h2', { text: 'Hol dir Capybande als App!' }), innerHeight < 480 ? null : T.canvas(300, 146, (c, w, hh) => { for (const [x, z, look, pose] of [[-92, 0.27, { fur: 'honig', outfit: { hat: 'stroh' } }, { eyes: 'happy', open: 0.5, lookX: 0.4 }], [94, 0.27, { fur: 'erdbeer', outfit: { neck: 'fliege' } }, { open: 0.4, lookX: -0.4 }], [0, 0.33, { fur: 'klassisch', outfit: { hat: 'yuzu' } }, { eyes: 'happy', open: 0.7, arm: 2.4 }]]) { c.save(); c.translate(w / 2 + x, hh - 4); c.scale(z, z); drawCapy(c, look, pose); c.restore(); } }), installSteps(), invite ? h('p', { class: 'note', text: `Dein Freund heißt „${invite.trim().slice(0, 16)}“. Such in der App auf der Wiese unter „Freunde“ nach diesem Namen.` }) : null, h('button', { class: 'btn pale', onclick: () => { close(); adoptBox(true); } }, 'Erst mal hier spielen')], { locked: true }); }

window.capybande = app; // für die Fehlersuche
boot();
