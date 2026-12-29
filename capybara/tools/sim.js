// Rechnet nach, wie schnell man bei 20 Minuten am Tag vorankommt. Benutzt die echten Spielregeln.
// node tools/sim.js [Tage]
//
// Annahmen für einen Tag mit 20 Minuten: etwa 10 Minuten Pflege (4-mal füttern, einmal baden,
// einmal ausschlafen, 24-mal streicheln, 5 Balltreffer, einmal umziehen) und etwa 10 Minuten
// Minispiele, das sind 5 Runden mit je rund 70 Münzen. Das tägliche Geschenk wird geöffnet,
// fertige Aufgaben werden abgeholt. Die Hälfte der Tage fällt eine der drei Aufgaben weg, weil sie
// nicht zur Pflege passt (zum Beispiel ein Rekord).
//
// Seit den Boxen: Kostüme gibt es nur im Tagesladen oder aus der Kostüm-Box, Felle nur aus der Fell-Box.
// Die Münzen werden geteilt: SHOP (Standard 50 Prozent) geht in den Tagesladen, der Rest wird für Boxen
// gespart. Im Laden wird gekauft, was ein angefangenes Set am schnellsten fertig macht, dann das Günstigste.
// Boxen werden einzeln geöffnet, abwechselnd Fell und Kostüm.
// node tools/sim.js [Tage] [Anteil Laden 0..1]

globalThis.Path2D ??= class { addPath() {} ellipse() {} moveTo() {} lineTo() {} arcTo() {} closePath() {} rect() {} };
const S = await import('../js/state.js');
const E = await import('../js/econ.js');
const { WEAR } = await import('../js/wear.js');
const { SETS, TIERS, TIER_ORDER } = await import('../js/sets.js');
const { FUR } = await import('../js/capy.js');
const B = await import('../js/boxes.js');
const G = await import('../js/genes.js').catch(() => null);

const DAYS = +process.argv[2] || 365, SHOP = process.argv[3] !== undefined ? +process.argv[3] : 0.5, DAY = 864e5, T0 = new Date(2027, 4, 3, 17).getTime();
let rnd = E.seeded('sim');
const s = S.newGame(T0); S.adopt(s, { name: 'Sim', fur: 'klassisch' }, T0); const c = s.capys[0];
const firsts = {}, setDays = {}, income = [], marks = {}; let shopWallet = 0, boxWallet = 0, boxes = 0, flip = 0;

function day(d) {
  const now = T0 + d * DAY; S.tick(s, now); s.t = now; const c0 = s.coins;
  c.food = 30; c.clean = 40; c.energy = 60; c.fun = 50;
  for (let i = 0; i < 4; i++) { s.pantry.gras = 9; c.food = 40; S.feed(s, c, i === 0 ? c.fav : 'gras'); }
  c.cuddle = 24; for (let i = 0; i < 24; i++) S.pet(s, c);
  for (let i = 0; i < 5; i++) S.bounce(s, c);
  c.clean = 50; S.rinse(s, c, 60); c.energy = 96; c.sleeping = true; c.rested = false; S.sleep(s, c, false);
  S.track(s, 'dress', 1, now);
  for (let i = 0; i < 5; i++) { c.energy = 90; S.finishGame(s, c, 'memo', 30 + Math.floor(rnd() * 11)); }
  S.openGift(s, now, rnd);
  const q = E.questsFor(s, now);
  q.list.forEach((x, i) => { if (i === 2 && d % 2) return; const spec = E.QUESTS[x.id]; if (x.n < spec.n) E.track(s, spec.key, spec.n - x.n, now); const r = E.claim(s, x.id, now); if (r) S.addXp(s, r.xp); });
  const w = E.claimWeek(s, now); if (w) S.addXp(s, w.xp);
  income.push(s.coins - c0);
}

/** Merkt sich, wann etwas zum ersten Mal passiert. */
const mark = (k, d) => { marks[k] ??= d; };
function checkSets(d) { for (const [sid, set] of Object.entries(SETS)) if (!setDays[sid] && set.parts.every(p => s.wear[p])) { setDays[sid] = d; firsts[set.tier] ??= d; mark('set', d); } }
function checkTiers(d) {
  for (const id of Object.keys(s.furs)) { const t = FUR[id]?.tier; if (t === 'episch') mark('furEpic', d); if (t === 'legendaer') mark('furLeg', d); }
  for (const id of Object.keys(s.wear)) if (WEAR[id]?.tier === 'legendaer') mark('wearLeg', d);
  const allWear = Object.keys(WEAR).filter(id => id !== 'yuzu').every(id => s.wear[id]), allFur = Object.keys(FUR).every(id => s.furs[id]);
  if (allWear) mark('allWear', d); if (allFur) mark('allFur', d); if (allWear && allFur) mark('all', d);
}

/** Tagesladen: zuerst Teile, die ein angefangenes Set fertig machen, dann das Günstigste. */
function shop(d, now) {
  const offers = E.stall(s, now).filter(o => !s.wear[o.id]);
  const missing = id => { const set = SETS[WEAR[id].set]; return set ? set.parts.filter(p => !s.wear[p]).length : 9; };
  offers.sort((a, b) => missing(a.id) - missing(b.id) || a.price - b.price);
  for (const o of offers) { if (o.price > shopWallet) continue; const before = s.coins; const r = S.buyDeal(s, o.id, now); if (r.ok) shopWallet -= before - s.coins; }
}
/** Boxen: einzeln öffnen, abwechselnd Fell und Kostüm. Doppelte bringen Münzen zurück in die Boxkasse. */
function openBoxes(now) {
  while (boxWallet >= B.BOX_PRICE) {
    const kind = flip++ % 2 ? 'wear' : 'fur', before = s.coins; const r = B.openBoxes(s, kind, 1, now, rnd); if (!r.ok) break; B.ackBoxes(s); boxes++;
    boxWallet -= before - s.coins;
  }
}

for (let d = 0; d < DAYS; d++) {
  const now = T0 + d * DAY, c0 = s.coins; day(d); const got = Math.max(0, s.coins - c0);
  shopWallet += got * SHOP; boxWallet += got * (1 - SHOP);
  shop(d, now); openBoxes(now); checkSets(d); checkTiers(d);
}

const avg = Math.round(income.slice(7).reduce((a, b) => a + b, 0) / (income.length - 7));
const allSets = Object.keys(SETS).length, gotSets = Object.keys(setDays).length;
const furOwn = Object.keys(FUR).filter(id => s.furs[id]).length, wearOwn = Object.keys(WEAR).filter(id => s.wear[id] && id !== 'yuzu').length, wearAll = Object.keys(WEAR).length - 1;
const when = k => marks[k] === undefined ? `nicht in ${DAYS} Tagen` : `Tag ${marks[k] + 1}`;
console.log(`Simulation: ${DAYS} Tage mit je 20 Minuten, ${Math.round(SHOP * 100)} Prozent der Münzen in den Tagesladen, der Rest in Boxen`);
console.log(`  Münzen pro Tag im Schnitt: ${avg}. Eine Box kostet ${B.BOX_PRICE}, also etwa alle ${(B.BOX_PRICE / (avg * (1 - SHOP))).toFixed(1)} Tage eine Box.`);
console.log(`  Stufe nach ${DAYS} Tagen: ${s.level}. Geöffnete Boxen: ${boxes}.`);
console.log(`  Erstes episches Fell: ${when('furEpic')}`);
console.log(`  Erstes legendäres Fell: ${when('furLeg')}`);
console.log(`  Erstes legendäres Kostümteil: ${when('wearLeg')}`);
console.log(`  Erstes komplettes Set: ${when('set')}`);
for (const t of TIER_ORDER) { const list = Object.entries(SETS).filter(([, x]) => x.tier === t); if (!list.length) continue; console.log(`    ${TIERS[t].name}: ${list.length} Sets, erstes komplett ${firsts[t] === undefined ? `nicht in ${DAYS} Tagen` : `an Tag ${firsts[t] + 1}`}`); }
console.log(`  Nach ${DAYS} Tagen: ${furOwn} von ${Object.keys(FUR).length} Fellen, ${wearOwn} von ${wearAll} Kostümteilen, ${gotSets} von ${allSets} Sets.`);
console.log(`  Komplette Sammlung: ${when('all')} (alle Felle ${when('allFur')}, alle Kostüme ${when('allWear')})`);
if (marks.set === undefined || marks.set > 14) console.log(`  Hinweis: Das erste normale Set dauert länger als zwei Wochen.`);
