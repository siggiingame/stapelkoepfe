// Rechnet nach, wie schnell man bei 20 Minuten am Tag vorankommt. Benutzt die echten Spielregeln.
// node tools/sim.js [Tage]
//
// Annahmen für einen Tag mit 20 Minuten: etwa 10 Minuten Pflege (4-mal füttern, einmal baden,
// einmal ausschlafen, 24-mal streicheln, 5 Balltreffer, einmal umziehen) und etwa 10 Minuten
// Minispiele, das sind 5 Runden mit je rund 70 Münzen. Das tägliche Geschenk wird geöffnet,
// fertige Aufgaben werden abgeholt. Die Hälfte der Tage fällt eine der drei Aufgaben weg, weil sie
// nicht zur Pflege passt (zum Beispiel ein Rekord).

globalThis.Path2D ??= class { addPath() {} ellipse() {} moveTo() {} lineTo() {} arcTo() {} closePath() {} rect() {} };
const S = await import('../js/state.js');
const E = await import('../js/econ.js');
const { WEAR } = await import('../js/wear.js');
const { SETS, TIERS, TIER_ORDER, needOf } = await import('../js/sets.js');
const { FUR } = await import('../js/capy.js');
const G = await import('../js/genes.js').catch(() => null);

const DAYS = +process.argv[2] || 240, DAY = 864e5, T0 = new Date(2027, 4, 3, 17).getTime();
let rnd = E.seeded('sim');
const s = S.newGame(T0); S.adopt(s, { name: 'Sim', fur: 'klassisch' }, T0); const c = s.capys[0];
const firsts = {}, setDays = {}, income = [];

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

/** Kauft in der Reihenfolge der Stufen, immer das Günstigste, was schon frei ist. */
function shop(d) {
  const want = [
    ...Object.entries(SETS).flatMap(([sid, set]) => set.parts.map(id => ({ kind: 'wear', id, price: WEAR[id].price, set: sid }))),
    ...Object.values(WEAR).filter(w => !w.set).map(w => ({ kind: 'wear', id: w.id, price: w.price })),
    ...Object.keys(FUR).filter(id => !s.furs[id]).map(id => ({ kind: 'fur', id, price: S.furPrice?.(id) ?? S.FUR_PRICE[id] ?? 0 })),
  ].filter(x => x.kind === 'fur' ? !s.furs[x.id] : !s.wear[x.id]).sort((a, b) => a.price - b.price);
  for (const x of want) {
    if (x.price > s.coins) break;
    const r = S.buy(s, x.kind, x.id); if (!r.ok) continue;
    if (x.set && SETS[x.set].parts.every(p => s.wear[p]) && !setDays[x.set]) { setDays[x.set] = d; const t = SETS[x.set].tier; firsts[t] ??= d; }
  }
}

for (let d = 0; d < DAYS; d++) { day(d); shop(d); }

const avg = Math.round(income.slice(7).reduce((a, b) => a + b, 0) / (income.length - 7));
const cost = Object.values(WEAR).reduce((a, w) => a + w.price, 0), allSets = Object.keys(SETS).length, got = Object.keys(setDays).length;
const lvlDay = n => { const t = S.newGame(T0); let xp = 0, d = 0; const perDay = (s.xp + Array.from({ length: s.level - 1 }, (_, i) => S.xpFor(i + 1)).reduce((a, b) => a + b, 0)) / DAYS; for (let l = 1; l < n; l++) xp += S.xpFor(l); return Math.ceil(xp / perDay); };
console.log(`Simulation: ${DAYS} Tage mit je 20 Minuten`);
console.log(`  Münzen pro Tag im Schnitt: ${avg}`);
console.log(`  Stufe nach ${DAYS} Tagen: ${s.level} (Stufe 8 nach ~${lvlDay(8)} Tagen, 15 nach ~${lvlDay(15)}, 24 nach ~${lvlDay(24)})`);
for (const t of TIER_ORDER) { const list = Object.entries(SETS).filter(([, x]) => x.tier === t); if (!list.length) continue; const need = needOf(list[0][1]); console.log(`  ${TIERS[t].name}: ${list.length} Sets, erstes komplett an Tag ${firsts[t] ?? '-'}${need.level ? `, ab Stufe ${need.level}` : ''}`); }
console.log(`  Ein legendäres Set kostet ${TIERS.legendaer.price} Münzen, das sind ${(TIERS.legendaer.price / avg).toFixed(0)} Tage Sparen.`);
console.log(`  Sets komplett nach ${DAYS} Tagen: ${got} von ${allSets}. Alle Kleidung kostet ${cost} Münzen, das sind ${(cost / avg).toFixed(0)} Tage.`);
if (G) console.log(`  Varianten: ${Object.keys(FUR).length}, davon ${Object.keys(FUR).filter(id => s.furs[id]).length} gekauft.`);
