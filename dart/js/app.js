// Verbindet alles: Bildschirme, Match, Kamera, zweites Gerät.

import { h, ico, de, sheet, toast } from './dom.js';
import { GAMES, KINDS, avg, board, checkout, configure, customGame, hint, label, play, possible, ranking, sumWorks, targetName } from './games.js';
import { Store, pack, unpack } from './store.js';
import { Camera } from './camera.js';
import { Link, cleanCode, newCode } from './link.js';
import { pad, playview, sumpad } from './playview.js';
import { dartboard } from './dartboard.js';
import { say, setSound, setVoice, voiceNow, voices, spoken, tone, unlock } from './voice.js';
import { installHint, installSteps, registerWorker, standalone } from './install.js';
import { qrcode } from './lib/qrcode.js';

const app = document.getElementById('app'), store = new Store(); let screen = 'home', M = null, link = null, tv = null, camState = 'off', camTrouble = '', paintNow = null, awake = null;
setSound(store.d.set); for (const type of ['touchend', 'click']) document.addEventListener(type, unlock, { capture: true });
const show = (name, node) => { screen = name; paintNow = null; app.replaceChildren(node); node.scrollTop = 0; };
const bar = (title, back, ...more) => h('header', { class: 'bar' }, h('button', { class: 'round', 'aria-label': 'Zurück', onclick: back }, ico('back')), h('h1', { text: title }), more);
const games = () => [...GAMES, ...store.d.custom.map(customGame)];
async function stayAwake(on) { try { if (on) { if (!awake || awake.released) awake = await navigator.wakeLock?.request('screen'); } else { await awake?.release(); awake = null; } } catch { /* Gerät erlaubt es gerade nicht */ } }

/* ---------- Kamera ---------- */

let fallen = 0;
const cam = new Camera({
  state(s) { if (s === camState) return; camState = s; if (s !== 'off') camTrouble = ''; status(); },
  dart(d) { if (screen !== 'play' || !M || M.S.winner !== null) return; if (M.wait) return; throwDart({ n: d.n, m: d.m, x: Math.round(d.x), y: Math.round(d.y), ask: !d.sure }); },
  takeout() { clearTimeout(fallen); if (screen !== 'play' || !M || M.S.winner !== null) return; pulled(); },
  // Beim Ziehen verschwinden die Pfeile nacheinander. Erst wenn die anderen stecken bleiben, ist wirklich einer gefallen.
  fell() { clearTimeout(fallen); fallen = setTimeout(() => { if (M && !M.wait && M.S.darts.length) toast('Ein Pfeil ist herausgefallen. Tipp ihn an, falls er 0 zählen soll.'); }, 3500); },
  calib(c) { store.d.calib = c; store.save(); if (screen === 'cam') camera(); },
  trouble(t) { camTrouble = t; camState = 'off'; status(); if (screen === 'cam') camera(); },
}, store.d.calib);
setInterval(() => { if (!document.hidden) paintNow?.(); }, 110);
const STATE = { off: ['Kamera ist aus', ''], seek: ['Ich suche die Scheibe', 'Sie muss ganz im Bild sein'], start: ['Einen Moment', 'Ich merke mir die leere Scheibe'], ready: ['Bereit', 'Wirf deinen Pfeil'], motion: ['Bewegung', 'Ich warte, bis es ruhig ist'], wait: ['Pfeile ziehen', 'Dann ist der Nächste dran'] };
let statusBox = null;
function status() { if (!statusBox?.isConnected) return; const [a, b] = STATE[camState] ?? STATE.off; statusBox.replaceChildren(h('i', { class: `dot ${camState}` }), camTrouble || a, h('small', { text: camTrouble ? '' : b })); }

/* ---------- Start ---------- */

function home() {
  if (!M) { cam.stop(); stayAwake(false); }
  const L = store.d.live, node = h('div', { class: 'screen home' },
    h('div', { class: 'hero' }, dartboard({ label: '' }), h('h1', { text: 'Dartblick' }), h('div', { class: 'tools' }, h('button', { class: 'round', 'aria-label': 'Durchschnitt und Werte', onclick: () => stats() }, ico('chart')), h('button', { class: 'round', 'aria-label': 'Einstellungen', onclick: settings }, ico('gear')))),
    h('div', { class: 'wrap' },
      L && h('button', { class: 'btn resume', onclick: resume }, h('span', { text: `${L.cfg.name} weiterspielen` }), ico('right')),
      h('div', { class: 'games' }, games().map((g, i) => h('button', { class: `game${i === 0 ? ' first' : ''}${g.own ? ' own' : ''}`, onclick: () => setup(g) }, h('b', { text: g.name }), h('span', { text: g.text }))), h('button', { class: 'game add', onclick: () => builder() }, h('b', { text: 'Eigenes Spiel' }), h('span', { text: 'Regeln selbst bestimmen' }))),
      h('div', { class: 'row' }, h('button', { class: 'btn quiet', onclick: () => stats() }, ico('chart'), 'Durchschnitt'), h('button', { class: 'btn quiet', onclick: joinSheet }, ico('link'), 'Als Anzeige nutzen'), h('button', { class: 'btn quiet', onclick: tvSheet }, ico('tv'), store.d.tv ? 'Fernseher' : 'Fernseher verbinden')),
      installHint() && !standalone() && h('button', { class: 'btn quiet', onclick: () => sheet('Auf den Home-Bildschirm', () => installSteps()) }, ico('addbox'), 'Als App aufs iPhone holen')));
  show('home', node);
}

function settings() {
  const s = store.d.set, flip = (key, text) => h('div', { class: 'opt' }, h('span', { text }), seg([[true, 'An'], [false, 'Aus']], s[key], v => { s[key] = v; setSound(s); store.save(); }));
  sheet('Einstellungen', close => [
    h('div', { class: 'opt' }, h('span', { text: 'Punkte ansagen' }), seg([['all', 'Jeden Pfeil'], ['sum', 'Nur die Summe'], [false, 'Aus']], s.voice, v => { s.voice = v; setSound(s); store.save(); sample(); })), voices.length > 1 ? h('div', { class: 'opt' }, h('span', { text: 'Stimme' }), seg(voices, voiceNow(), v => { s.who = v; setVoice(v); store.save(); sample(); })) : '',
    store.d.tv ? h('div', { class: 'opt' }, h('span', { text: 'Ansage kommt aus' }), seg([['phone', 'iPhone'], ['tv', 'Fernseher']], s.speaker ?? 'phone', v => { s.speaker = v; store.save(); sample(); })) : '',
    h('button', { class: 'btn quiet', onclick: sample }, 'Ansage testen'), flip('sound', 'Töne'),
    h('div', { class: 'opt' }, h('span', { text: 'Beim Selbst-Eintippen' }), seg([['one', 'Jeden Pfeil'], ['sum', 'Summe je Runde']], s.entry, v => { s.entry = v; store.save(); })),
    h('button', { class: 'btn quiet', onclick: () => { close(); camera(true); } }, ico('cam'), 'Kamera einrichten'),
    h('div', { class: 'row' }, h('button', { class: 'btn quiet', text: 'Daten sichern', onclick: backup }), h('button', { class: 'btn quiet', text: 'Sicherung laden', onclick: () => { const f = h('input', { type: 'file', accept: '.json,application/json' }); f.onchange = async () => { const ok = f.files[0] && store.restore(await f.files[0].text()); toast(ok ? 'Sicherung geladen' : 'Das ist keine Sicherung von Dartblick'); if (ok) { close(); home(); } }; f.click(); } })),
    h('p', { class: 'note', text: 'Bilder der Kamera verlassen das Gerät nie. Spieler und Ergebnisse liegen nur hier.' })]);
}
async function backup() {
  const file = new File([store.backup()], 'dartblick-sicherung.json', { type: 'application/json' });
  try { if (navigator.canShare?.({ files: [file] })) return void await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; }
  const a = h('a', { href: URL.createObjectURL(file), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function seg(choices, value, pick) { const b = choices.map(([v, t]) => h('button', { text: t, 'aria-pressed': String(v === value), onclick: () => { b.forEach((x, i) => x.setAttribute('aria-pressed', String(choices[i][0] === v))); pick(v); } })); return h('div', { class: 'seg' }, b); }

/* ---------- Match vorbereiten ---------- */

/** Kamera, einzelne Pfeile oder Summe. Die Summe gibt es nur, wo sie genügt. */
function counter(g) {
  const s = store.d.set, able = sumWorks(configure(g, store.d.picks[g.id])); const list = [['cam', 'Kamera'], ['one', 'Ich tippe jeden Pfeil'], able && ['sum', 'Ich tippe die Summe']].filter(Boolean);
  return [seg(list, s.input === 'cam' ? 'cam' : able ? s.entry : 'one', v => { s.input = v === 'cam' ? 'cam' : 'keys'; if (v !== 'cam') s.entry = v; store.save(); }), !able && h('p', { class: 'note', text: 'Bei diesem Spiel kommt es auf jeden Pfeil an, darum gibt es hier keine Eingabe als Summe.' })];
}

function setup(g) {
  const picks = { ...store.d.picks[g.id] }, chosen = store.d.chosen.filter(id => store.player(id) && !store.player(id).gone), least = g.least ?? 1;
  const list = h('div', { class: 'names' }), go = h('button', { class: 'btn green', onclick: start }), field = h('input', { type: 'text', id: 'neu', placeholder: 'Name', maxlength: 16, autocomplete: 'off', 'aria-label': 'Neuer Spieler' });
  const draw = () => {
    list.replaceChildren(...store.d.players.filter(p => !p.gone).map(p => { const i = chosen.indexOf(p.id); return h('button', { class: 'name', 'aria-pressed': String(i >= 0), onclick: () => { if (i >= 0) chosen.splice(i, 1); else if (chosen.length < 8) chosen.push(p.id); draw(); } }, i >= 0 && h('i', { text: i + 1 }), p.name); }));
    go.disabled = chosen.length < least; go.textContent = chosen.length < least ? (least > 1 ? 'Mindestens zwei Spieler wählen' : 'Spieler wählen') : 'Los geht’s';
  };
  const add = e => { e.preventDefault(); const p = store.addPlayer(field.value); if (p && !chosen.includes(p.id) && chosen.length < 8) chosen.push(p.id); field.value = ''; draw(); };
  function start() { if (field.value.trim()) add(new Event('x')); store.d.picks[g.id] = picks; store.d.chosen = chosen; begin(configure(g, picks), chosen); }
  draw();
  show('setup', h('div', { class: 'screen' }, h('div', { class: 'wrap' }, bar(g.name, home, g.own && h('button', { class: 'round', 'aria-label': 'Spiel ändern', onclick: () => builder(store.d.custom.find(c => c.id === g.id)) }, ico('edit'))), h('p', { class: 'note', text: g.text }),
    g.options.length > 0 && h('div', { class: 'opts' }, g.options.map(o => h('div', { class: 'opt' }, h('span', { text: o.name }), seg(o.choices, o.choices.some(([v]) => v === picks[o.key]) ? picks[o.key] : o.value, v => { picks[o.key] = v; })))),
    h('div', { class: 'opt' }, h('span', { text: 'Wer spielt? Die Reihenfolge ist, wie du tippst.' }), list), h('form', { class: 'add', onsubmit: add }, field, h('button', { class: 'btn quiet', type: 'submit' }, ico('plus'), 'Neu')),
    h('div', { class: 'opt' }, h('span', { text: 'Wer zählt?' }), counter(g)), go)));
}

/* ---------- Match ---------- */

function begin(cfg, ids, throws = []) {
  store.d.chosen = [...ids]; const names = ids.map(id => store.player(id)?.name ?? '?');
  M = { cfg, ids, names, throws, wait: false, saved: null, base: ids.map(id => { const t = store.stats(id); return [t.s, t.d]; }) }; M.S = play(cfg, names, throws); keep(); stayAwake(true); startTv();
  if (store.d.set.input === 'cam') { cam.empty(); cam.hold(false); cam.start(); if (!store.d.calib) { camera(); return; } }
  match(); if (!throws.length) { announce(['beginnt']); need(); }
}
function resume() { const L = store.d.live; if (!L?.ids?.every(id => store.player(id))) { store.d.live = null; store.save(); return home(); } begin(L.cfg, L.ids, unpack(L.throws)); }
function keep() { store.d.live = M && M.S.winner === null ? { cfg: M.cfg, ids: M.ids, throws: pack(M.throws) } : null; store.save(); }

/** Alles, was auf dem Bildschirm steht, auch für das zweite Gerät. */
function model() {
  const S = M.S, L = S.last, showLast = (M.wait || S.winner !== null) && L, darts = showLast ? L.darts : S.darts, from = showLast ? L.from : M.throws.length - S.darts.length, who = showLast ? L.player : S.turn;
  const players = board(S).map((p, i) => { const q = S.p[i], live = M.cfg.average ? q.scored + (i === S.turn && S.winner === null ? S.darts.reduce((s, d) => s + d.points, 0) : 0) : 0, [s, d] = M.base[i], n = d + (M.cfg.average ? q.thrown : 0); return { ...p, on: i === who, over: n ? avg(s + live, n) : null }; });
  const c = M.cfg, sub = c.rule === 'x01' && (c.legs > 1 || c.sets > 1) ? `Leg ${S.leg}` : c.rule === 'rounds' ? `Runde ${Math.min(S.p[S.turn].visits + 1, c.list.length)} von ${c.list.length}` : '';
  return { name: c.name, sub, players, fields: c.rule === 'cricket' ? c.fields : null, wait: M.wait, canBust: c.rule !== 'collect', note: S.note || (showLast ? L.note : ''), hint: M.wait ? '' : hint(S),
    visit: { darts: darts.map((d, i) => ({ n: d.n, m: d.m, v: d.v, ask: !!M.throws[from + i]?.ask, x: M.throws[from + i]?.x, y: M.throws[from + i]?.y })), points: darts.reduce((s, d) => s + (c.average || c.rule === 'cricket' ? d.points : d.v ?? d.n * d.m), 0), bust: !!showLast && L.bust, leg: !!showLast && L.leg, set: !!showLast && L.set, from },
    said, lastSum: L && L.darts[0]?.v !== undefined ? L.from : null, last: L && !L.bust ? `${S.p[L.player].name}: ${L.darts.map(label).join(' ')}` : L ? `${S.p[L.player].name}: überworfen` : '', win: S.winner === null ? null : S.winner === 'draw' ? 'Unentschieden' : S.p.length > 1 ? `${S.p[S.winner].name} gewinnt` : 'Geschafft' };
}
const acts = {
  fix(i, d) { if (!M || !M.throws[i]) return; M.throws[i] = d; again(); },
  undo() { if (!M?.throws.length) return; M.throws.pop(); M.wait = false; cam.hold(false); again(); },
  next() { if (M) pulled(true); },
  /** Summe einer Runde. i: Stelle einer früheren Eingabe, die ersetzt wird. */
  total(v, bust = false, i = null) {
    if (!M || (i === null && (M.S.winner !== null || M.S.darts.length))) return false; if (!possible(v)) { toast(`${v} geht mit drei Pfeilen nicht`); return false; }
    const put = k => { const d = { n: 0, m: 0, v, k, ...(bust && { b: true }) }; if (i === null) throwDart(d); else acts.fix(i, d); };
    const S = i === null ? M.S : play(M.cfg, M.names, M.throws.slice(0, i)), rest = S.p[S.turn].rest;
    if (M.cfg.rule !== 'x01' || bust || v !== rest) { put(3); return true; }
    const ks = [1, 2, 3].filter(k => checkout(rest, k, M.cfg.out)); if (!ks.length) { toast(`${rest} lässt sich mit drei Pfeilen nicht ausmachen`); return false; }
    if (ks.length === 1) put(3); else sheet('Mit welchem Pfeil war es aus?', close => h('div', { class: 'row' }, ks.map(k => h('button', { class: 'btn', text: `Mit dem ${k}.`, onclick: () => { close(); put(k); } }))));
    return true;
  },
  throw(d) { if (M && M.S.winner === null) { M.wait = false; cam.hold(false); throwDart(d); } },
};
/** Nach einer Änderung neu rechnen. Ein schon gewertetes Ende wird zurückgenommen, wenn es nicht mehr stimmt. */
function again() {
  const S = M.S = play(M.cfg, M.names, M.throws); if (S.count < M.throws.length) M.throws.length = S.count;
  if (M.saved) { store.dropMatch(M.saved); M.saved = null; }
  if (S.darts.length) { M.wait = false; cam.hold(false); } if (S.winner !== null) return finish(); keep(); match();
}
function throwDart(d) {
  M.throws.push(d); const S = M.S = play(M.cfg, M.names, M.throws); keep();
  if (S.winner !== null) return finish();
  const each = store.d.set.voice === 'all' && d.v === undefined ? spoken(d) : [];
  if (S.darts.length) { tone(S.darts.at(-1).hit ? 'good' : 'hit'); announce([...each, '|', ...noteWords(S.note)]); return match(); }
  const L = S.last; tone(L.bust ? 'bust' : 'hit'); M.wait = cam.running && cam.mode === 'watch' && d.x !== undefined; cam.hold(M.wait);
  const end = L.bust ? ['ueberworfen'] : L.set ? ['satz'] : L.leg ? ['leg'] : L.note ? noteWords(L.note) : M.cfg.average ? [...(each.length ? ['zusammen'] : []), L.points] : [];
  announce([...each, '|', ...end]); if (!M.wait) setTimeout(need, 1300); match();
}
/** Sagt an, was der nächste Spieler noch braucht, sobald es 180 oder weniger sind. */
function need() { const S = M?.S; if (!S || S.winner !== null || S.darts.length || M.cfg.rule !== 'x01') return; const p = S.p[S.turn]; if (p.rest <= 180) announce(['brauchst', p.rest], true); }
/** Die Pfeile sind gezogen. Fehlen welche, gingen sie daneben. */
function pulled(byHand = false) {
  const S = M.S; cam.hold(false); if (M.wait) { M.wait = false; match(); need(); return; }
  if (!S.darts.length || byHand) return match();
  const missing = 3 - S.darts.length; for (let i = 0; i < missing; i++) M.throws.push({ n: 0, m: 0 }); M.S = play(M.cfg, M.names, M.throws); keep(); if (M.S.winner !== null) return finish();
  toast(missing === 1 ? 'Ein Pfeil war nicht auf der Scheibe und zählt 0' : `${missing} Pfeile waren nicht auf der Scheibe und zählen 0`); announce(M.cfg.average ? [M.S.last.points] : []); setTimeout(need, 1300); match();
}

function match() {
  const X = model(), keys = store.d.set.input === 'keys', canvas = h('canvas', { 'aria-hidden': 'true' }); statusBox = h('p', { role: 'status' });
  const swap = () => { store.d.set.input = keys ? 'cam' : 'keys'; store.save(); if (keys) { if (store.d.calib) { cam.start(); match(); } else camera(true); } else { cam.stop(); M.wait = false; match(); } };
  const able = sumWorks(M.cfg), entry = v => () => { store.d.set.entry = v; store.save(); match(); };
  const typing = () => able && store.d.set.entry === 'sum' && !M.S.darts.length ? sumpad((v, b) => acts.total(v, b), { undo: acts.undo, single: entry('one'), bust: M.cfg.rule !== 'collect' }) : pad(acts.throw, { undo: acts.undo, sum: able && !M.S.darts.length ? entry('sum') : null });
  const foot = keys ? h('div', { class: 'foot' }, typing()) : h('div', { class: 'foot' }, h('div', { class: 'live' }, canvas, statusBox, h('div', { class: 'row' }, h('button', { class: 'round', 'aria-label': 'Letzten Pfeil zurücknehmen', onclick: acts.undo, disabled: !M.throws.length }, ico('undo')))),
    h('div', { class: 'row' }, h('button', { class: 'btn quiet', onclick: () => sheet('Pfeil eintragen', close => pad(d => { close(); acts.throw(d); })) }, ico('plus'), 'Pfeil'), camState === 'off' ? h('button', { class: 'btn quiet', onclick: () => cam.start() }, ico('cam'), 'Einschalten') : h('button', { class: 'btn quiet', onclick: () => camera() }, ico('cam'), 'Kamera')));
  show('play', h('div', { class: 'match' }, h('header', { class: 'bar' }, h('button', { class: 'round', 'aria-label': 'Match beenden', onclick: quit }, ico('close')), h('div', {}, h('b', { text: X.name }), X.sub && h('span', { text: X.sub })), h('button', { class: 'round', 'aria-label': keys ? 'Kamera zählen lassen' : 'Selbst eintippen', onclick: swap }, ico(keys ? 'cam' : 'keys')), h('button', { class: `round${linked() ? ' linked' : ''}`, id: 'linkbtn', 'aria-label': 'iPad oder Fernseher als Anzeige verbinden', onclick: linkSheet }, ico('link'))), playview(X, acts), foot));
  if (!keys) { status(); paintNow = () => cam.running && cam.paint(canvas, { zoom: true }); } cast({ play: X });
}
function quit() {
  if (!M.throws.length) return leave();
  sheet('Match beenden?', close => [h('button', { class: 'btn', text: 'Weiterspielen', onclick: close }), h('button', { class: 'btn quiet', text: 'Pause, später weiter', onclick: () => { close(); leave(true); } }), h('button', { class: 'btn quiet', text: 'Beenden und in den Schnitt zählen', onclick: () => { close(); store.addMatch(M.S, M.ids, M.throws); leave(); } }), h('button', { class: 'btn red', text: 'Verwerfen', onclick: () => { close(); leave(); } })]);
}
function leave(pause = false) { if (!pause) store.d.live = null; store.save(); M = null; cam.hold(false); cast({ idle: 1 }); home(); }

function finish() {
  const S = M.S; M.wait = false; cam.hold(false); if (!M.saved) M.saved = store.addMatch(S, M.ids, M.throws).id; keep(); tone('win');
  const L = S.last, lastDart = M.throws.at(-1), each = store.d.set.voice === 'all' && lastDart.v === undefined ? [...spoken(lastDart), '|'] : []; announce([...each, S.winner === 'draw' ? 'remis' : S.p.length > 1 ? 'sieg' : 'geschafft']); const X = model();
  const order = ranking(S), P = order.map(p => ({ p, t: store.stats(M.ids[p.i]) })), row = (name, f) => h('tr', {}, h('th', { text: name }), P.map(x => h('td', { text: f(x) }))), pct = (a, b) => b ? `${Math.round(a / b * 100)} %` : '–', x01 = M.cfg.rule === 'x01';
  show('end', h('div', { class: 'screen' }, h('div', { class: 'wrap' }, h('div', { class: 'winner' }, h('p', { text: M.cfg.name }), h('h1', { text: X.win })),
    h('div', { class: 'scroll' }, h('table', { class: 'end' }, h('thead', {}, h('tr', {}, h('th'), P.map(x => h('th', { text: x.p.name })))), h('tbody', {}, row('Stand', x => X.players[x.p.i].main), row('Ø Match', x => de(X.players[x.p.i].avg)), row('Ø Overall', x => x.t.d ? de(x.t.avg) : '–'), x01 && row('Ø erste 9 Pfeile', x => de(avg(...x.p.first))), M.cfg.average && row('Beste Aufnahme', x => x.p.best), M.cfg.average && row('100+ / 140+ / 180', x => `${x.p.n100} / ${x.p.n140} / ${x.p.n180}`), x01 && row('Checkout-Quote', x => pct(x.p.outs, x.p.tries)), x01 && row('Höchstes Finish', x => x.p.high || '–'), row('Pfeile', x => x.p.thrown)))),
    h('button', { class: 'btn green', text: 'Revanche', onclick: () => { const { cfg, ids } = M, g = games().find(g => g.id === cfg.game); begin(g && cfg.rule === 'killer' ? configure(g, store.d.picks[g.id]) : cfg, ids.length > 1 ? [...ids.slice(1), ids[0]] : ids); } }),
    h('div', { class: 'row' }, h('button', { class: 'btn quiet', onclick: acts.undo }, ico('undo'), 'Letzter Pfeil falsch'), h('button', { class: 'btn quiet', text: 'Fertig', onclick: () => leave() })))));
  cast({ play: X });
}

/* ---------- Kamera einrichten ---------- */

function camera(fresh = false) {
  if (!cam.running && !camTrouble) cam.start(); if (fresh && cam.running) cam.seek();
  const canvas = h('canvas'), box = h('div', { class: 'view' }, canvas), side = h('div', { class: 'camside' }), back = () => M ? match() : home(); let grips = null, pts = null, t = null, before = '';
  const leaveHand = () => { grips?.forEach(g => g.remove()); grips = pts = null; };
  const byHand = () => {
    cam.mode = 'hand'; pts = cam.handles(); cam.byHand(pts);
    grips = pts.map((_, i) => { const g = h('div', { class: 'grip', role: 'slider', 'aria-label': ['Ecke zwischen 5 und 20', 'Ecke zwischen 13 und 6', 'Ecke zwischen 17 und 3', 'Ecke zwischen 8 und 11'][i] }); g.onpointerdown = e => { g.setPointerCapture(e.pointerId); e.preventDefault(); }; g.onpointermove = e => { if (!g.hasPointerCapture(e.pointerId) || !t) return; const r = box.getBoundingClientRect(); pts[i] = [(e.clientX - r.left - t.ox) / t.s, (e.clientY - r.top - t.oy) / t.s]; cam.byHand(pts); }; box.append(g); return g; }); draw();
  };
  const draw = () => {
    const mode = camTrouble ? 'trouble' : grips ? 'hand' : cam.mode; before = mode; const angle = cam.angle, tip = angle < 15 ? 'Stell das iPhone weiter seitlich auf. Von vorn verdecken die Flights die Spitzen.' : angle > 58 ? 'Stell das iPhone etwas weiter nach vorn. So flach sind die Felder schwer zu trennen.' : 'Gute Position. Das iPhone jetzt nicht mehr bewegen.';
    side.replaceChildren(...{
      trouble: () => [h('p', { class: 'big', text: camTrouble }), h('button', { class: 'btn', text: 'Noch einmal versuchen', onclick: () => { camTrouble = ''; cam.start(); draw(); } }), M && h('button', { class: 'btn quiet', text: 'Selbst eintippen', onclick: () => { store.d.set.input = 'keys'; store.save(); match(); } })],
      seek: () => [h('p', { class: 'big', text: 'Ich suche die Scheibe' }), h('p', { class: 'note', text: 'Stell das iPhone auf ein Stativ, schräg von der Seite, ein bis anderthalb Meter entfernt. Die ganze Scheibe muss im Bild sein, ohne Pfeile.' }), h('button', { class: 'btn quiet', text: 'Von Hand einstellen', onclick: byHand })],
      hand: () => [h('p', { class: 'big', text: 'Zieh die vier Kreise auf die Drahtecken' }), h('p', { class: 'note', text: 'Außen am Doppelring, zwischen 5 und 20, 13 und 6, 17 und 3, 8 und 11.' }), h('button', { class: 'btn green', text: 'Passt', onclick: () => { const H = cam.H; leaveHand(); cam.blocked = false; cam.accept(H); draw(); } }), h('button', { class: 'btn quiet', text: 'Automatisch suchen', onclick: () => { leaveHand(); cam.seek(); draw(); } })],
      watch: () => [h('p', { class: 'big', text: tip }), h('p', { class: 'note', text: 'Das Netz muss genau auf den Drähten liegen und die 20 oben stehen.' }), h('button', { class: 'btn green', text: M ? 'Spielen' : 'Fertig', onclick: () => { cam.empty(); back(); if (M && !M.throws.length) { announce(['beginnt']); need(); } } }), h('div', { class: 'row' }, h('button', { class: 'btn quiet', text: 'Neu suchen', onclick: () => { cam.blocked = false; cam.seek(); draw(); } }), h('button', { class: 'btn quiet', text: '20 drehen', onclick: () => cam.turn(2) }), h('button', { class: 'btn quiet', text: 'Von Hand', onclick: byHand }))],
      off: () => [h('p', { class: 'big', text: 'Kamera startet' }), h('p', { class: 'note', text: 'Bitte den Zugriff auf die Kamera erlauben.' })],
    }[mode]().filter(Boolean));
  };
  draw(); show('cam', h('div', { class: 'setcam' }, bar('Kamera', back), box, side));
  paintNow = () => { const mode = camTrouble ? 'trouble' : grips ? 'hand' : cam.mode; if (mode !== before) { if (mode === 'seek') leaveHand(); draw(); } t = cam.running ? cam.paint(canvas) ?? t : t; if (grips && t) grips.forEach((g, i) => { g.style.left = `${pts[i][0] * t.s + t.ox}px`; g.style.top = `${pts[i][1] * t.s + t.oy}px`; }); };
}

/* ---------- Zweites Gerät ---------- */

/* ---------- Ansage ---------- */

let said = [], saidId = Date.now();
/** Spricht hier oder auf dem Fernseher. Der Fernseher bekommt die letzten Ansagen mit dem Spielstand und erkennt neue an der Nummer. */
function announce(words, after = false) {
  if (!store.d.set.voice || !words.some(w => w !== '|')) return;
  if (store.d.set.speaker !== 'tv' || !tv?.together) return say(words, after);
  said = [...said, { i: ++saidId, w: words, a: after, v: voiceNow() }].slice(-3); cast(M ? { play: model() } : { idle: 1, said }); return Promise.resolve('tv');
}
const noteWords = t => !t ? [] : /^Shanghai/.test(t) ? ['shanghai'] : /ist Killer$/.test(t) ? ['killer'] : /ein Leben$/.test(t) ? ['leben'] : /ist raus$/.test(t) ? ['raus'] : /auf 0$/.test(t) ? ['null'] : [];
async function sample() {
  if (!store.d.set.voice) return toast('Die Ansage ist aus'); unlock();
  const r = await announce(store.d.set.voice === 'all' ? ['t20', '|', 'zusammen', 100] : [100]);
  toast(r === 'tv' ? 'Der Fernseher spricht jetzt' : r ? 'Die Ansage läuft. Hörst du nichts, dreh das iPhone lauter.' : 'Der Ton startet nicht. Schließ die App ganz und öffne sie neu.');
}

const linked = () => !!(link?.together || tv?.together), cast = data => { link?.show(data); tv?.show(data); };
/** Befehle von iPad oder Fernseher. */
function obey(d) { if (!M) return; if (d.cmd === 'fix' && validDart(d.d)) acts.fix(+d.i, { n: d.d.n, m: d.d.m }); else if (d.cmd === 'total' && M.throws[d.i]?.v !== undefined && possible(d.v)) acts.fix(+d.i, { n: 0, m: 0, v: d.v, k: 3, ...(d.b === true && { b: true }) }); else if (d.cmd === 'next') { if (M.wait) acts.next(); } else if (d.cmd === 'undo') acts.undo(); }

/** Verbindet den Fernseher, dessen Code einmal eingegeben wurde. */
function startTv() {
  const code = cleanCode(store.d.tv ?? ''); if (!code || tv) return;
  tv = new Link(code, 'host', { got: obey, change: () => { document.getElementById('linkbtn')?.classList.toggle('linked', linked()); tvPaint?.(); } }); tv.show(M ? { play: model() } : { idle: 1 });
}
let tvPaint = null;
function tvSheet() {
  startTv(); const close = sheet('Fernseher', close => {
    if (store.d.tv) { const line = h('p', { class: 'note', role: 'status' }); tvPaint = () => { line.textContent = tv?.together ? 'Verbunden. Der Spielstand erscheint auf dem Fernseher.' : tv?.online ? 'Der Fernseher meldet sich nicht. Ist Dartblick dort offen?' : 'Ich verbinde mich mit dem Internet.'; }; tvPaint();
      return [h('p', { text: 'Dein Fernseher ist gekoppelt. Öffne dort nur Dartblick, der Rest geht von selbst.' }), line, h('button', { class: 'btn quiet', text: 'Fernseher entfernen', onclick: () => { tv?.close(); tv = null; delete store.d.tv; store.save(); close(); if (M && screen === 'play') match(); } })]; }
    const f = h('input', { type: 'text', id: 'tvcode', placeholder: 'ABCD 2345', autocomplete: 'off', autocapitalize: 'characters', maxlength: 9, 'aria-label': 'Code vom Fernseher' });
    return [h('p', { text: 'Öffne im Browser des Fernsehers diese Adresse:' }), h('p', { class: 'address', text: `${location.host}${location.pathname.replace(/index\.html$/, '')}tv` }), h('p', { text: 'Dort steht ein Code. Gib ihn hier einmal ein, danach verbinden sich beide von selbst.' }),
      h('form', { class: 'add', onsubmit: e => { e.preventDefault(); const c = cleanCode(f.value); if (!c) return toast('Der Code hat acht Zeichen'); store.d.tv = c; store.save(); close(); tvSheet(); } }, f, h('button', { class: 'btn', type: 'submit', text: 'Verbinden' })), h('p', { class: 'note', text: 'Beide Geräte brauchen Internet. Namen, Punkte und Treffer laufen verschlüsselt über freie Server, Kamerabilder nie.' })];
  }, () => { tvPaint = null; }); return close;
}

function linkSheet() {
  startTv(); if (!link) { link = new Link(newCode(), 'host', { got: obey }); link.show({ play: model() }); }
  const url = `${location.origin}${location.pathname}#zeige=${link.code}`, q = qrcode(0, 'M'); q.addData(url); q.make(); const code = h('div', { class: 'qr' }); code.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); // nur Rechtecke aus eigener Adresse
  const line = h('p', { class: 'note', role: 'status' }), paint = () => { line.textContent = link?.together ? 'Verbunden. Der Spielstand erscheint auf dem anderen Gerät.' : link?.online ? 'Bereit. Ich warte auf das andere Gerät.' : 'Ich verbinde mich mit dem Internet.'; }; paint();
  sheet('Anzeige verbinden', close => [h('button', { class: 'btn quiet', onclick: () => { close(); tvSheet(); } }, ico('tv'), 'Fernseher'), h('p', { text: 'Scann den Code mit der Kamera des iPads. Der Spielstand steht dann groß auf dem iPad.' }), code, h('p', { text: 'Oder dort in Dartblick „Als Anzeige nutzen“ wählen und eintippen:' }), h('p', { class: 'code', text: `${link.code.slice(0, 4)} ${link.code.slice(4)}` }), line, h('p', { class: 'note', text: 'Beide Geräte brauchen Internet. Namen, Punkte und Treffer laufen verschlüsselt über freie Server, Kamerabilder nie.' }), h('button', { class: 'btn quiet', text: 'Verbindung trennen', onclick: () => { link.close(); link = null; close(); if (M) match(); } })]);
  link.change = () => { document.getElementById('linkbtn')?.classList.toggle('linked', linked()); paint(); };
}
const validDart = d => d && Number.isInteger(d.n) && Number.isInteger(d.m) && ((d.n === 0 && d.m === 0) || (d.n >= 1 && d.n <= 20 && d.m >= 1 && d.m <= 3) || (d.n === 25 && (d.m === 1 || d.m === 2)));
function joinSheet() {
  const f = h('input', { type: 'text', id: 'code', placeholder: 'ABCD 2345', autocomplete: 'off', autocapitalize: 'characters', maxlength: 9, 'aria-label': 'Code' });
  sheet('Als Anzeige nutzen', close => [h('p', { text: 'Tipp auf dem zählenden iPhone im Match oben rechts auf das Anzeige-Symbol. Gib hier den Code ein, der dort steht.' }), h('form', { class: 'add', onsubmit: e => { e.preventDefault(); const c = cleanCode(f.value); if (!c) return toast('Der Code hat acht Zeichen'); close(); viewer(c); } }, f, h('button', { class: 'btn', type: 'submit', text: 'Verbinden' }))]);
}
function viewer(code) {
  link?.close(); let data = null; stayAwake(true); history.replaceState(null, '', `#zeige=${code}`);
  const away = () => { link.close(); link = null; stayAwake(false); history.replaceState(null, '', location.pathname); home(); };
  const send = { fix: (i, d) => link.send({ cmd: 'fix', i, d }), total: (v, b, i) => { if (!possible(v)) { toast(`${v} geht mit drei Pfeilen nicht`); return false; } link.send({ cmd: 'total', i, v, b: !!b }); }, next: () => link.send({ cmd: 'next' }), undo: () => link.send({ cmd: 'undo' }) };
  const draw = () => {
    const X = data?.play, state = !link.online ? 'Kein Internet, ich versuche es weiter' : link.together ? 'Verbunden' : 'Das iPhone meldet sich nicht';
    if (document.querySelector('dialog')) { draw.late = true; return; }
    show('view', h('div', { class: 'match solo' }, h('header', { class: 'bar' }, h('button', { class: 'round', 'aria-label': 'Anzeige beenden', onclick: away }, ico('close')), h('div', {}, h('b', { text: X ? X.name : 'Anzeige' }), h('span', { text: X?.win && link.together ? X.win : X?.sub && link.together ? X.sub : state })), X && h('button', { class: 'round', 'aria-label': 'Letzten Pfeil zurücknehmen', onclick: send.undo }, ico('undo'))),
      X ? playview(X, send) : h('div', { class: 'wrap half' }, dartboard({}), h('h2', { text: data?.idle ? 'Gleich geht’s los' : 'Ich verbinde mich' }), h('p', { class: 'note', text: data?.idle ? 'Sobald auf dem iPhone ein Match läuft, erscheint es hier.' : `Code ${code.slice(0, 4)} ${code.slice(4)}. Auf dem iPhone muss Dartblick offen sein.` }))));
  };
  link = new Link(code, 'view', { got: d => { data = d; draw(); }, change: () => draw() }); draw();
  document.addEventListener('close', () => setTimeout(() => { if (draw.late && screen === 'view') { draw.late = false; draw(); } }, 50), true);
}

/* ---------- Eigenes Spiel ---------- */

function builder(old = null) {
  const g = old ? structuredClone(old) : { kind: 'x01', name: '', cfg: {} }, cfgs = { x01: { start: 301, in: 'straight', out: 'double' }, race: { list: [], need: 1 }, rounds: { list: [], miss: 'none' }, collect: { rounds: 10, goal: 0, only: [] } }; Object.assign(cfgs[g.kind], g.cfg);
  const name = h('input', { type: 'text', id: 'spielname', maxlength: 22, placeholder: 'Zum Beispiel Freitagsrunde', value: g.name, autocomplete: 'off' }), body = h('div', { class: 'opts' });
  const opt = (t, ...n) => h('div', { class: 'opt' }, h('span', { text: t }), ...n), number = (c, key, min, max) => { const i = h('input', { type: 'number', inputmode: 'numeric', min, max, value: c[key], 'aria-label': key }); i.onchange = () => { c[key] = Math.min(max, Math.max(min, Math.round(+i.value) || min)); i.value = c[key]; }; return i; };
  const fields = (c, key, ordered) => {
    const list = c[key], out = h('p', { class: 'note' }), draw = () => { out.textContent = list.length ? list.map(targetName).join(ordered ? ' → ' : ', ') : ordered ? 'Noch kein Ziel gewählt' : 'Alle Felder zählen'; };
    const put = t => { if (ordered) { if (list.length < 40) list.push(t); } else if (!list.includes(t)) list.push(t); draw(); }; let pre = '';
    draw(); return [seg([['', 'Beliebig'], ['D', 'Doppel'], ['T', 'Triple']], '', v => { pre = v; }), h('div', { class: 'nums' }, Array.from({ length: 20 }, (_, i) => h('button', { text: i + 1, onclick: () => put(pre + (i + 1)) })), h('button', { class: 'g', text: 'Bull', onclick: () => put(pre === 'D' ? 'DBull' : 'Bull') }), h('button', { text: 'Alle D', onclick: () => put('D') }), h('button', { text: 'Alle T', onclick: () => put('T') }), h('button', { 'aria-label': 'Letztes Ziel entfernen', onclick: () => { list.pop(); draw(); } }, ico('undo'))), out];
  };
  const draw = () => { const c = cfgs[g.kind]; body.replaceChildren(...{
    x01: () => [opt('Startpunkte', number(c, 'start', 2, 9999)), opt('Start mit', seg([['straight', 'Beliebig'], ['double', 'Doppel'], ['master', 'Doppel/Triple']], c.in, v => { c.in = v; })), opt('Ende mit', seg([['double', 'Doppel'], ['single', 'Beliebig'], ['master', 'Doppel/Triple']], c.out, v => { c.out = v; }))],
    race: () => [opt('Ziele der Reihe nach', ...fields(c, 'list', true)), opt('Treffer pro Ziel', seg([1, 2, 3, 4, 5].map(v => [v, String(v)]), c.need, v => { c.need = v; }))],
    rounds: () => [opt('Ziel jeder Runde', ...fields(c, 'list', true)), opt('Alle drei daneben?', seg([['none', 'Nichts passiert'], ['half', 'Punkte halbieren'], ['minus', 'Punkte abziehen']], c.miss, v => { c.miss = v; c.from = v === 'none' ? 0 : 40; }))],
    collect: () => [opt('Sieg', seg([['r', 'Nach Runden'], ['g', 'Bei Punktzahl']], c.goal ? 'g' : 'r', v => { if (v === 'g') { c.goal = c.goal || 500; c.rounds = 0; } else { c.rounds = c.rounds || 10; c.goal = 0; } draw(); })), c.goal ? opt('Punktzahl', number(c, 'goal', 10, 99999)) : opt('Runden', number(c, 'rounds', 1, 50)), opt('Welche Felder zählen?', ...fields(c, 'only', false))],
  }[g.kind]()); };
  const save = () => {
    const c = cfgs[g.kind]; g.name = name.value.trim(); if (!g.name) { name.focus(); return toast('Gib dem Spiel einen Namen'); } if ((g.kind === 'race' || g.kind === 'rounds') && !c.list.length) return toast('Wähl mindestens ein Ziel');
    g.cfg = c; if (old) Object.assign(old, g); else store.d.custom.push({ id: `eigen-${store.id()}`, ...g }); store.save(); toast(`„${g.name}“ gespeichert`); home();
  };
  draw(); show('build', h('div', { class: 'screen' }, h('div', { class: 'wrap' }, bar('Eigenes Spiel', home, old && h('button', { class: 'round', 'aria-label': 'Spiel löschen', onclick: () => sheet(`„${old.name}“ löschen?`, close => [h('p', { class: 'note', text: 'Gespielte Matches bleiben erhalten.' }), h('button', { class: 'btn red', text: 'Löschen', onclick: () => { close(); store.d.custom = store.d.custom.filter(c => c !== old); store.save(); home(); } })]) }, ico('trash'))),
    opt('Name', name), opt('Art', seg(KINDS.map(k => [k.id, k.name]), g.kind, v => { g.kind = v; draw(); })), body, h('button', { class: 'btn green', text: 'Speichern', onclick: save }))));
}

/* ---------- Werte ---------- */

function stats(id = null) {
  const P = store.d.players.filter(p => !p.gone); id ??= store.d.chosen.find(c => P.some(p => p.id === c)) ?? P[0]?.id; const back = home;
  if (!id) return show('stats', h('div', { class: 'screen' }, h('div', { class: 'wrap' }, bar('Durchschnitt', back), h('div', { class: 'half' }, dartboard({})), h('p', { text: 'Nach dem ersten Match siehst du hier deinen Schnitt, deine Trefferbilder und alle Ergebnisse.' }), h('button', { class: 'btn', text: '501 spielen', onclick: () => setup(GAMES[0]) }))));
  const T = store.stats(id), pct = (a, b) => b ? `${Math.round(a / b * 100)} %` : '–', facts = [['Matches', T.games], ['Siege', T.versus ? `${T.wins} von ${T.versus}` : '–'], ['Bestes Match', T.topAvg ? de(T.topAvg) : '–'], ['Erste 9 Pfeile', T.f[1] ? de(T.first) : '–'], ['Beste Aufnahme', T.best || '–'], ['180er', T.a], ['140+', T.b], ['100+', T.c], ['Checkout-Quote', pct(T.o, T.t)], ['Höchstes Finish', T.h || '–']];
  const day = t => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'short', year: 'numeric' });
  show('stats', h('div', { class: 'screen' }, h('div', { class: 'wrap' }, bar('Durchschnitt', back, h('button', { class: 'round', 'aria-label': 'Spieler verwalten', onclick: () => manage(id) }, ico('edit'))),
    h('div', { class: 'names' }, P.map(q => h('button', { class: 'name', 'aria-pressed': String(q.id === id), text: q.name, onclick: () => stats(q.id) }))),
    h('div', { class: 'lead' }, h('div', { class: 'num', text: T.d ? de(T.avg) : '–' }), h('p', { text: T.d ? `Overall mit drei Pfeilen, aus ${T.d} Pfeilen. Es zählen 501 und alle Spiele, bei denen jeder Punkt zählt.` : 'Spiel ein 501 oder Highscore, dann steht hier dein Overall-Schnitt.' })),
    h('dl', { class: 'facts' }, facts.map(([a, b]) => h('div', {}, h('dt', { text: a }), h('dd', { text: b })))),
    T.hits.length > 0 && h('div', {}, h('h2', { text: 'Wohin du triffst' }), h('div', { class: 'half' }, dartboard({ hits: T.hits, size: 4, label: `Trefferbild der letzten ${T.hits.length} Pfeile` })), h('p', { class: 'note', text: `Die letzten ${T.hits.length} Pfeile, die die Kamera gesehen hat.` })),
    T.list.length > 0 && h('div', {}, h('h2', { text: 'Letzte Matches' }), h('ul', { class: 'log' }, T.list.slice(0, 40).map(({ m, avg: a }) => h('li', {}, h('div', {}, h('b', { text: m.name }), h('span', { text: `${day(m.at)}${m.ids.length > 1 ? ` · gegen ${m.ids.filter(x => x !== id).map(x => store.player(x)?.name ?? '?').join(', ')}` : ''}` })), h('span', { text: !m.done ? 'Abgebrochen' : m.win === id ? 'Sieg' : m.ids.length > 1 ? (m.win ? 'Niederlage' : 'Unentschieden') : '' }), h('span', { class: 'num', text: a === null ? '–' : de(a) }))))))));
}
function manage(id) {
  const p = store.player(id), f = h('input', { type: 'text', id: 'neuername', value: p.name, maxlength: 16, 'aria-label': 'Name', autocomplete: 'off' });
  sheet(p.name, close => [h('form', { class: 'add', onsubmit: e => { e.preventDefault(); const n = f.value.trim(); if (!n) return; p.name = n; store.save(); close(); stats(id); } }, f, h('button', { class: 'btn', type: 'submit', text: 'Umbenennen' })), h('button', { class: 'btn quiet', text: 'Aus der Spielerliste nehmen', onclick: () => { p.gone = true; store.d.chosen = store.d.chosen.filter(c => c !== id); store.save(); close(); stats(); } }), h('p', { class: 'note', text: 'Die Ergebnisse bleiben gespeichert. Legst du den Namen neu an, sind sie wieder da.' })]);
}

/* ---------- Los ---------- */

document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (screen === 'play' || screen === 'view' || screen === 'cam') stayAwake(true); link?.wake(); tv?.wake(); if (M && screen === 'play' && store.d.set.input === 'cam' && cam.stream?.getVideoTracks()[0]?.readyState !== 'live') { cam.stop(); cam.start(); } });
registerWorker(() => screen === 'home' || screen === 'stats');
const invited = () => { const c = /^#zeige=([A-Za-z0-9]+)$/.exec(location.hash), code = c && cleanCode(c[1]); if (code) viewer(code); return !!code; };
addEventListener('hashchange', invited); if (!invited()) { home(); startTv(); }
navigator.storage?.persist?.();
