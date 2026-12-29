// Das Fenster „Familie“: große Weide, Mischen und Album.

import { secret } from './boxart.js';
import { VARIANTS, MUTATIONS, BASES, FEATURES, looksOf, mixName, describe } from './genes.js';
import { TIERS } from './sets.js';
import * as S from './state.js';
import * as F from './family.js';
import { h, ico, money, sheet, pop, close, toast, banner } from './ui.js';
import * as T from './thumbs.js';
import { play } from './sound.js';
import { tripView, cardsView } from './tripview.js';
import { QUATSCH, drawVisitor } from './quatsch.js';
import { EGGS, EGG_IDS, drawEgg } from './eggs.js';
import { TRENDS } from './trends.js';

const pic = (look, w, pose = { open: 0.3 }) => T.portrait(document.createElement('canvas'), look, w, pose);
const hoursText = ms => { const m = Math.ceil(ms / 6e4), hh = Math.floor(m / 60), mm = m % 60, H = n => `${n} ${n === 1 ? 'Stunde' : 'Stunden'}`, M = n => `${n} ${n === 1 ? 'Minute' : 'Minuten'}`; return hh ? (mm ? `${H(hh)} und ${M(mm)}` : H(hh)) : M(m); };
const tierTag = tier => h('span', { class: `tier ${tier}`, text: TIERS[tier].name });

export function familySheet(app, tab = 'weide', back = null) {
  const s = app.s, body = h('div', { class: 'family' }), chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Bereich' });
  let pickA = null, pickB = null; const trip = {};
  const draw = () => {
    chips.replaceChildren(...[['weide', 'Weide'], ['mischen', 'Mischen'], ['reisen', 'Reisen'], ['album', 'Album']].map(([id, name]) => h('button', { class: 'chip', 'aria-pressed': id === tab ? 'true' : 'false', onclick: () => { play('tap'); tab = id; draw(); } }, name)));
    body.replaceChildren(chips, ...(tab === 'mischen' ? mixView() : tab === 'reisen' ? tripView(app, s, draw, trip) : tab === 'album' ? [...albumView(s), ...cardsView(s)] : herdView()));
  };

  /* ---------- Weide ---------- */
  function herdView() {
    const card = (c, home) => h('div', { class: `herdcard${c.id === s.active ? ' on' : ''}` }, pic(c, 64), h('div', {}, h('b', { text: c.name }), h('small', { text: mixName(looksOf(c)) })),
      home ? h('button', { class: 'btn small pale', disabled: s.capys.length < 2, 'aria-label': `${c.name} auf die Weide schicken`, onclick: () => { if (S.toHerd(s, c.id)) { play('whoosh'); app.done(); app.stage.seat?.(true); draw(); } } }, 'Weide')
        : h('button', { class: 'btn small', 'aria-label': `${c.name} nach Hause holen`, onclick: () => bringHome(c) }, 'Holen'));
    return [h('p', { class: 'note', text: `Zu Hause wohnen bis zu ${S.MAX_CAPYS} Capybaras. Alle anderen grasen glücklich auf der großen Weide, ohne Hunger und ohne Langeweile. Du kannst jederzeit tauschen.` }),
      h('h3', { text: `Zu Hause (${s.capys.length} von ${S.MAX_CAPYS})` }), h('div', { class: 'herd' }, s.capys.map(c => card(c, true))),
      h('h3', { text: `Große Weide (${s.herd.length})` }), s.herd.length ? h('div', { class: 'herd' }, s.herd.map(c => card(c, false))) : h('p', { class: 'note', text: 'Noch niemand hier. Neue Capybaras und Babys kommen hierher, wenn zu Hause alles voll ist.' })];
  }
  function bringHome(c) {
    if (s.capys.length < S.MAX_CAPYS) { S.fromHerd(s, c.id); play('yay'); app.done(); app.stage.seat?.(true); return draw(); }
    pop('Tauschen', [h('h2', { text: `Wer darf für ${c.name} auf die Weide?` }), h('div', { class: 'swap' }, s.capys.map(o => h('button', { class: 'swapbtn', 'aria-label': `${o.name} tauscht mit ${c.name}`, onclick: () => { S.fromHerd(s, c.id, o.id); play('yay'); app.done(); app.stage.seat?.(true); familySheet(app, 'weide', back); } }, pic(o, 64), h('span', { text: o.name })))),
      h('div', { class: 'row' }, h('button', { class: 'btn pale', onclick: () => familySheet(app, 'weide', back) }, 'Zurück'))]);
  }

  /* ---------- Mischen ---------- */
  function mixView() {
    const out = [], now = Date.now();
    if (s.nest) {
      const a = S.find(s, s.nest.a), b = S.find(s, s.nest.b), left = F.nestLeft(s, now);
      out.push(h('div', { class: 'nest' }, h('div', { class: 'parents' }, a && pic(a, 70), nestPic(), b && pic(b, 70)),
        h('b', { text: left ? 'Im Nest wird es gemütlich.' : 'Das Baby ist da!' }),
        h('small', { text: left ? `Noch ${hoursText(left)}. Du musst nichts tun, es wartet auf dich.` : `${a?.name || ''} und ${b?.name || ''} haben ein Baby bekommen.` }),
        left ? null : h('button', { class: 'btn green', onclick: () => hatchBox() }, ico('heart'), 'Anschauen')));
      return out;
    }
    const all = S.everyone(s);
    const row = (which, cur, other) => h('div', { class: 'pickrow', role: 'group', 'aria-label': which === 'a' ? 'Erstes Capybara' : 'Zweites Capybara' }, all.map(c => h('button', {
      class: `pickcap${c.id === cur ? ' on' : ''}`, disabled: c.id === other, 'aria-pressed': c.id === cur ? 'true' : 'false', 'aria-label': c.name,
      onclick: () => { play('pop'); if (which === 'a') pickA = c.id; else pickB = c.id; draw(); } }, pic(c, 54), h('span', { text: c.name }))));
    out.push(h('p', { class: 'note', text: 'Zwei gute Freunde bekommen ein Baby. Es erbt Grundfarbe, Muster, Ohren und Merkmal zufällig von beiden. Capybaras werden Freunde, wenn du sie am selben Tag fütterst.' }));
    if (all.length < 2) { out.push(h('p', { class: 'note', text: 'Dafür brauchst du zwei Capybaras.' })); return out; }
    out.push(h('h3', { text: 'Wer mischt?' }), row('a', pickA, pickB), row('b', pickB, pickA));
    const a = S.find(s, pickA), b = S.find(s, pickB);
    if (a && b) {
      const n = S.bond(s, a.id, b.id), ok = F.canMix(s, a, b), cost = F.mixCost(a, b), hours = F.mixHours(a, b);
      out.push(h('div', { class: 'bondbar' }, ico('heart'), h('span', { text: `Freundschaft ${Math.min(n, S.GOOD_FRIENDS)} von ${S.GOOD_FRIENDS} Tagen` }), h('span', { class: 'meter' }, h('i', { style: `width:${Math.min(100, n / S.GOOD_FRIENDS * 100)}%` }))));
      out.push(h('h3', { text: 'So könnte das Baby aussehen' }), h('div', { class: 'examples' }, F.examples(a, b, 4, s).map(g => h('div', { class: 'example' }, pic({ fur: 'eigen', genes: g }, 70), h('small', { text: mixName(g) })))));
      out.push(h('p', { class: 'note', text: `Mit etwas Glück gibt es eine seltene Mutation, die man nirgends kaufen kann. Das Nest braucht ${hours} Stunden.` }));
      out.push(ok.ok ? h('button', { class: 'btn green wide', onclick: () => { const r = F.startMix(s, a.id, b.id, Date.now()); if (!r.ok) return toast(r.why, 'heart'); play('buy'); app.pay(); app.done(); app.news(); draw(); } }, ico('heart'), 'Ins Nest', money(cost))
        : h('p', { class: 'why' }, ico('lock'), ok.why));
    }
    return out;
  }
  function hatchBox() {
    const g = s.nest.genes, live = pic({ fur: 'eigen', genes: g }, 150, { eyes: 'happy', open: 0.5 }), input = h('input', { type: 'text', maxlength: 12, value: [...S.NAMES.filter(n => !S.everyone(s).some(c => c.name === n)), 'Baby'][Math.floor(Math.random() * Math.max(1, S.NAMES.filter(n => !S.everyone(s).some(c => c.name === n)).length))], 'aria-label': 'Name', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false' });
    const mutant = s.nest.mutation;
    pop('Baby', [h('h2', { text: mutant ? 'Eine Mutation!' : 'Ein Baby!' }), live, h('p', { class: 'note', text: `${mixName(g)}: ${describe(g)}.` }), h('div', { class: 'namebox' }, input),
      h('div', { class: 'row' }, h('button', { class: 'btn green', onclick: () => {
        const r = F.hatch(s, Date.now(), S.cleanName(input.value, 'Baby')); if (!r.ok) return;
        close(); play('yay'); app.party(); app.done(r); app.news();
        if (r.home) { app.enter('wiese'); app.stage.room === 'wiese' ? app.stage.seat(true) : app.stage.go('wiese'); }
        banner(`Willkommen, ${r.capy.name}!`, r.home ? (r.fresh ? 'Neu im Album!' : 'Es wohnt jetzt bei dir.') : 'Zu Hause ist alles voll, es grast auf der großen Weide.', 'heart');
      } }, 'Willkommen!'))], { locked: true });
  }

  draw(); sheet('Familie', body, { back });
}

function nestPic() {
  return T.canvas(70, 70, c => { c.translate(35, 44); c.scale(0.9, 0.9);
    c.fillStyle = '#c98a4a'; c.strokeStyle = '#3b2317'; c.lineWidth = 3.5; c.beginPath(); c.ellipse(0, 6, 30, 14, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#fff6e5'; c.beginPath(); c.ellipse(0, -6, 15, 19, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#ff8fab'; for (const [x, y] of [[-5, -12], [6, -3], [-3, 4]]) { c.beginPath(); c.arc(x, y, 3, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = '#a86a32'; c.lineWidth = 3; c.beginPath(); c.moveTo(-26, 4); c.lineTo(26, 10); c.moveTo(-24, 12); c.lineTo(22, 2); c.stroke(); });
}

/* ---------- Album ---------- */
function albumView(s) {
  const ids = Object.keys(VARIANTS), got = ids.filter(id => s.furs[id]).length, mixes = Object.entries(s.album.m), mut = MUTATIONS.filter(m => mixes.some(([k]) => k.split('.')[m.k === 'b' ? 0 : 3] === m.v));
  const cell = (look, name, known, tier) => h('div', { class: `acell${known ? '' : ' unknown'}` }, pic(look, 60), h('small', { text: known ? name : '???' }), tier && known ? tierTag(tier) : null);
  return [h('div', { class: 'albumtop' }, h('span', {}, h('b', { text: `${got}/${ids.length}` }), ' Felle'), h('span', {}, h('b', { text: String(mixes.length) }), ' Mischungen'), h('span', {}, h('b', { text: `${mut.length}/${MUTATIONS.length}` }), ' Mutationen')),
    h('h3', { text: 'Felle' }), h('p', { class: 'note', text: 'Felle, die du noch nicht hast, bleiben geheim. Sie kommen aus der Fell-Box.' }),
    h('div', { class: 'album' }, ids.map(id => s.furs[id] ? cell({ fur: id }, VARIANTS[id].name, true, VARIANTS[id].tier)
      : h('div', { class: 'acell secret', role: 'img', 'aria-label': `Geheimes Fell, ${TIERS[VARIANTS[id].tier].name}` }, T.canvas(60, 60, g => { g.translate(30, 30); secret(g, VARIANTS[id].tier, 24); }), h('small', { text: '?' })))),
    h('h3', { text: 'Mutationen' }), h('div', { class: 'album' }, MUTATIONS.map(m => { const k = mixes.find(([key]) => key.split('.')[m.k === 'b' ? 0 : 3] === m.v); const g = k ? keyGenes(k[0]) : { b: m.k === 'b' ? m.v : 'klassisch', p: 'keins', e: 'rund', x: m.k === 'x' ? m.v : 'keins' };
      return cell({ fur: 'eigen', genes: g }, m.k === 'b' ? BASES[m.v].name : FEATURES[m.v], !!k, 'legendaer'); })),
    h('h3', { text: `Quatsch-Besuch ${Object.keys(s.quatsch.got).length}/${Object.keys(QUATSCH).length}` }), h('p', { class: 'note', text: 'Ab und zu schaut jemand Schräges auf der Wiese vorbei. Tipp ihn an, dann kommt er hierher.' }),
    h('div', { class: 'album' }, Object.entries(QUATSCH).map(([id, q]) => s.quatsch.got[id] ? h('div', { class: 'acell' }, T.canvas(60, 60, (g, w, hh) => { g.translate(w / 2, hh - 4); g.scale(0.11, 0.11); drawVisitor(g, id, 1, false); }), h('small', { text: q.name }), s.quatsch.got[id] > 1 ? h('i', { class: 'count', text: `${s.quatsch.got[id]}x` }) : null)
      : h('div', { class: 'acell unknown', role: 'img', 'aria-label': 'Noch nicht getroffen' }, T.canvas(60, 60, (g, w, hh) => { g.translate(w / 2, hh / 2); g.font = '400 34px "Lilita One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(60,40,30,.35)'; g.fillText('?', 0, 2); }), h('small', { text: '???' })))),
    ...eggsView(s),
    ...stickerView(s),
    h('h3', { text: 'Deine Mischungen' }), mixes.length ? h('div', { class: 'album' }, mixes.sort((a, b) => b[1].t - a[1].t).map(([k, m]) => cell({ fur: 'eigen', genes: keyGenes(k) }, m.n, true, null)))
      : h('p', { class: 'note', text: 'Noch keine. Jedes Baby mit neuem Aussehen kommt hierher.' })];
}
const keyGenes = k => { const [b, p, e, x] = k.split('.'); return { b, p, e, x }; };

/** Album: die gesammelten bemalten Eier. */
function eggsView(s) {
  const got = s.eggs || {};
  return [h('h3', { text: `Bemalte Eier ${Object.keys(got).length}/${EGG_IDS.length}` }), h('p', { class: 'note', text: 'Aus dem Spiel Eierklau. Bemalte Eier kommen ins Album.' }),
    h('div', { class: 'album' }, EGG_IDS.map(id => got[id] ? h('div', { class: 'acell' }, T.canvas(60, 60, (g, w, hh) => { g.translate(w / 2, hh / 2); g.scale(0.45, 0.45); drawEgg(g, id); }), h('small', { text: EGGS[id].name }), got[id] > 1 ? h('i', { class: 'count', text: `${got[id]}x` }) : null)
      : h('div', { class: 'acell unknown', role: 'img', 'aria-label': 'Noch nicht gefunden' }, T.canvas(60, 60, (g, w, hh) => { g.translate(w / 2, hh / 2); g.scale(0.45, 0.45); g.globalAlpha = 0.3; drawEgg(g); }), h('small', { text: '???' }))))];
}

/** Album: gekaufte Sticker aus dem Trend-Regal. */
function stickerView(s) {
  const got = Object.keys(s.trends || {}).map(id => TRENDS[id]).filter(t => t?.kind === 'sticker');
  return [h('h3', { text: `Trend-Sticker ${got.length}` }), got.length ? h('div', { class: 'album' }, got.map(t => h('div', { class: 'acell' }, T.canvas(60, 60, (g, w, hh) => { g.translate(w / 2, hh / 2); g.scale(0.5, 0.5); t.draw(g); }), h('small', { text: t.name }))))
    : h('p', { class: 'note', text: 'Sticker gibt es jeden Monat neu im Trend-Regal unter Aufgaben.' })];
}
