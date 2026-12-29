// Das Fenster „Aufgaben und Laden“: drei Tagesaufgaben, die Wochenaufgabe, das laufende Fest und der Tagesladen.

import { WEAR } from './wear.js';
import { TIERS } from './sets.js';
import * as S from './state.js';
import * as E from './econ.js';
import { h, ico, money, sheet, toast } from './ui.js';
import * as T from './thumbs.js';
import { play } from './sound.js';
import { boxSheet } from './boxview.js';
import * as TR from './trends.js';

/** Kleines Schild mit der Preisstufe. */
export const tierTag = id => { const t = TIERS[WEAR[id]?.tier || 'normal']; return h('span', { class: `tier ${WEAR[id]?.tier || 'normal'}`, text: t.name }); };

const untilMidnight = now => { const d = new Date(now); d.setHours(24, 0, 0, 0); const m = Math.max(1, Math.round((d - now) / 6e4)); return m >= 60 ? `${Math.round(m / 60)} Stunden` : `${m} Minuten`; };
const daysLeft = (ev, now) => { const d = new Date(now), y = d.getFullYear(); let end = new Date(y, ev.to[0] - 1, ev.to[1], 23, 59); if (end < d) end = new Date(y + 1, ev.to[0] - 1, ev.to[1], 23, 59); return Math.max(1, Math.ceil((end - d) / 864e5)); };

function bar(n, goal) { return h('span', { class: 'meter', role: 'img', 'aria-label': `${Math.min(n, goal)} von ${goal}` }, h('i', { style: `width:${Math.min(100, n / goal * 100)}%` })); }

export function market(app, tab = 'aufgaben') {
  const s = app.s, body = h('div', { class: 'market' }), cash = h('span', { class: 'cash' });
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Bereich' });
  const draw = () => {
    const now = Date.now(); E.questsFor(s, now);
    chips.replaceChildren(...[['aufgaben', 'Aufgaben'], ['laden', 'Tagesladen'], ['trends', 'Trend-Regal'], ['boxen', 'Boxen']].map(([id, name]) => h('button', { class: 'chip', 'aria-pressed': id === tab ? 'true' : 'false', onclick: () => { play('tap'); if (id === 'boxen') return boxSheet(app); tab = id; draw(); } }, name)));
    cash.replaceChildren(money(s.coins));
    body.replaceChildren(chips, ...(tab === 'laden' ? stallView(app, now, draw) : tab === 'trends' ? trendView(app, now, draw) : questView(app, now, draw)));
  };
  draw(); sheet('Aufgaben', body, { extra: cash });
}

function questView(app, now, draw) {
  const s = app.s, ev = E.eventNow(now), out = [];
  if (ev) out.push(h('div', { class: 'event' }, ico('star'), h('div', {}, h('b', { text: ev.name }), h('small', { text: `${ev.text} Noch ${daysLeft(ev, now)} ${daysLeft(ev, now) === 1 ? 'Tag' : 'Tage'}.` }))));
  out.push(h('h3', { text: 'Heute' }));
  for (const x of s.q.list) {
    const q = E.QUESTS[x.id], done = x.n >= q.n;
    out.push(h('div', { class: `quest${x.got ? ' got' : ''}` }, h('div', {}, h('b', { text: q.text }), bar(x.n, q.n), h('small', { text: x.got ? 'Abgeholt' : `${Math.min(x.n, q.n)} von ${q.n}` })),
      x.got ? ico('check') : h('button', { class: `btn small${done ? ' green' : ' pale'}`, disabled: !done, 'aria-label': done ? `Abholen, ${q.coins} Münzen` : `${q.coins} Münzen, noch nicht geschafft`, onclick: () => take(app, () => E.claim(s, x.id, Date.now()), draw) }, money(q.coins))));
  }
  const w = s.w, wd = w.n >= E.WEEK_GOAL;
  out.push(h('h3', { text: 'Diese Woche' }), h('div', { class: `quest week${w.got ? ' got' : ''}` }, h('div', {}, h('b', { text: `Schaff ${E.WEEK_GOAL} Tagesaufgaben` }), bar(w.n, E.WEEK_GOAL), h('small', { text: w.got ? 'Abgeholt' : `${Math.min(w.n, E.WEEK_GOAL)} von ${E.WEEK_GOAL}` })),
    w.got ? ico('check') : h('button', { class: `btn small${wd ? ' green' : ' pale'}`, disabled: !wd, onclick: () => take(app, () => E.claimWeek(s, Date.now()), draw) }, money(E.WEEK_COINS))));
  out.push(h('p', { class: 'note', text: `Neue Aufgaben in ${untilMidnight(now)}. Was du nicht schaffst, verfällt einfach, ohne Strafe.` }));
  return out;
}

function take(app, fn, draw) {
  const r = fn(); if (!r) return; play('coin'); app.pay(); toast(`+${r.coins} Münzen`, 'coin', 1400); app.done({ ups: S.addXp(app.s, r.xp) }); app.news(); draw();
}

function stallView(app, now, draw) {
  const s = app.s, list = E.stall(s, now), ev = E.eventNow(now);
  const card = (o, big) => {
    const w = WEAR[o.id], mine = !!s.wear[o.id];
    return h('div', { class: `good t-${o.tier}${o.deal ? ' deal' : ''}${big ? ' big' : ''}${mine ? ' mine' : ''}` }, o.deal ? h('span', { class: 'flag', text: '-30 %' }) : o.fest ? h('span', { class: 'flag fest', text: 'Fest' }) : null,
      T.wearThumb(o.id, big ? 96 : 70), h('b', { text: w.name }), tierTag(o.id),
      mine ? h('small', { class: 'have', text: 'Hast du' }) : h('button', { class: 'btn small', 'aria-label': `${w.name} kaufen, ${o.price} Münzen`, onclick: () => {
        const r = S.buyDeal(s, o.id, Date.now()); if (!r.ok) { play('no'); return toast(r.why === 'münzen' ? `Dir fehlen noch ${r.missing} Münzen.` : 'Das gibt es heute nicht mehr.', 'coin'); }
        play('buy'); app.pay(); toast(`${w.name} liegt jetzt im Schrank.`, 'schrank'); app.done(r); draw();
      } }, o.deal ? h('s', { text: String(o.full) }) : null, money(o.price)));
  };
  const top = list.filter(o => o.tier === 'legendaer' || o.tier === 'episch'), rest = list.filter(o => !top.includes(o));
  return [h('div', { class: 'stallhead' }, ico('stall'), h('div', {}, h('b', { text: `Neue Sachen in ${untilMidnight(now)}` }), h('small', { text: `Jeden Tag 12 Teile, für alle gleich.${ev ? ` Zum ${ev.name} kommen Fest-Sachen zuerst.` : ''}` }))),
    h('h3', { text: 'Besonders' }), h('div', { class: 'goods hi' }, top.map(o => card(o, true))),
    h('h3', { text: 'Heute außerdem' }), h('div', { class: 'goods' }, rest.map(o => card(o, false))),
    h('button', { class: 'btn wide', onclick: () => { play('tap'); boxSheet(app, 'wear'); } }, ico('box'), 'Zur Kostüm-Box')];
}

/* ---------- Trend-Regal ---------- */

const KIND = { tanz: 'Tanz für die Tanzparty', spruch: 'Sprüche für deine Capys', sticker: 'Sticker fürs Album' };
function trendView(app, now, draw) {
  const s = app.s, shelf = TR.shelfOf(now), left = Math.max(1, Math.ceil((TR.nextShelf(now) - now) / 864e5));
  return [h('p', { class: 'note', text: `Jeden Monat steht etwas Neues im Regal. Neues Regal in ${left} ${left === 1 ? 'Tag' : 'Tagen'}. Gekauftes bleibt für immer.` }),
    h('div', { class: 'trends' }, shelf.map(t => {
      const pic = T.canvas(74, 74, (c, w, hh) => { c.translate(w / 2, hh / 2); if (t.kind === 'sticker') { c.scale(0.6, 0.6); t.draw(c); } else { c.font = '400 34px "Lilita One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#3b2317'; c.fillText(t.kind === 'tanz' ? '\u266A' : '\u201E\u201C', 0, 2); } });
      const have = !!s.trends[t.id];
      return h('div', { class: `trend${have ? ' got' : ''}` }, pic, h('div', {}, h('b', { text: t.name }), h('small', { text: t.kind === 'spruch' ? `${KIND.spruch}: „${t.lines[0]}“` : KIND[t.kind] })),
        have ? h('span', { class: 'have', text: 'Hast du' }) : h('button', { class: 'btn small green', 'aria-label': `${t.name} kaufen, ${t.price} Münzen`, onclick: () => { const r = TR.buyTrend(s, t.id, Date.now()); if (!r.ok) { play('no'); if (r.why === 'geld') toast(`Dir fehlen ${r.missing} Münzen.`, 'coin'); return; } play('buy'); app.save(); app.refresh(); toast(t.kind === 'tanz' ? `${t.name} ist jetzt bei der Tanzparty dabei.` : t.kind === 'spruch' ? 'Deine Capys sagen jetzt neue Sachen.' : 'Der Sticker klebt jetzt im Album.', 'star'); draw(); } }, money(t.price)));
    }))];
}
