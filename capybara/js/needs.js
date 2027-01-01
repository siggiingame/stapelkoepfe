// Bedürfnisse, Mitteilungen und Ruhezeiten. Reine Regeln ohne Oberfläche.

/** Die Arten von Mitteilungen, die man einzeln abschalten kann. */
export const KINDS = {
  hunger: { name: 'Hunger', sym: 'kueche' },
  muede: { name: 'Müdigkeit', sym: 'bett' },
  bad: { name: 'Baden und Hygiene', sym: 'bad' },
  spass: { name: 'Langeweile', sym: 'ball' },
  einladung: { name: 'Spielanfragen', sym: 'spiele' },
  zusage: { name: 'Angenommene Spielanfragen', sym: 'check' },
  zug: { name: 'Partien mit Freunden: du bist dran', sym: 'dice' },
  freund: { name: 'Freundschafts\u00adanfragen', sym: 'friends' },
  post: { name: 'Nachrichten und Geschenke', sym: 'chat' },
};
/** Unter LOW kommt die erste Meldung, unter VERY die zweite. */
export const LOW = 30, VERY = 10;
/** Je Wert: welche Art, wohin der Tipp führt, was auf dem Knopf steht und die beiden Texte. Das Zeichen vorn steht nur in Mitteilungen des Geräts, in der App gibt es dafür Symbole. */
export const NEEDS = {
  food: { kind: 'hunger', go: 'kueche', act: 'Füttern', low: ['🍎', n => `${n} hat Hunger! Hast du etwas Leckeres für mich?`], very: ['🥺', () => 'Mein Bauch knurrt ganz doll. Kannst du mich füttern?'] },
  energy: { kind: 'muede', go: 'bett', act: 'Schlafen', low: ['😴', n => `${n} wird langsam müde und möchte schlafen.`], very: ['💤', () => 'Ich kann meine Augen kaum noch offen halten!'] },
  clean: { kind: 'bad', go: 'bad', act: 'Baden', low: ['🛁', n => `${n} möchte gerne gebadet werden!`], very: ['🧼', () => 'Ich bin ganz schön schmutzig. Zeit für ein Schaumbad!'] },
  fun: { kind: 'spass', go: 'spiele', act: 'Spielen', low: ['🎾', n => `${n} ist langweilig und möchte mit dir spielen!`], very: ['🥱', () => 'Mir ist soooo langweilig. Spielst du mit mir?'] },
};
const HOUR = 3600e3, KEEP = 50, WEEK = 7 * 24 * HOUR;

/* ---------- Einstellungen ---------- */

export const blankNotify = () => ({ all: true, off: {}, quiet: { on: true, from: 22, to: 8 } });
export function cleanNotify(raw) {
  const n = blankNotify(); if (!raw || typeof raw !== 'object') return n; n.all = raw.all !== false; const hour = (v, d) => Number.isInteger(v) && v >= 0 && v < 24 ? v : d;
  for (const k of Object.keys(KINDS)) if (raw.off?.[k] === true) n.off[k] = true;
  n.quiet = { on: raw.quiet?.on !== false, from: hour(raw.quiet?.from, 22), to: hour(raw.quiet?.to, 8) }; return n;
}
export const wants = (s, kind) => s.notify.all && !s.notify.off[kind];
/** Ist gerade Ruhezeit? Sie darf über Mitternacht gehen. Gleiche Uhrzeiten heißen: keine Ruhezeit. */
export function quietAt(notify, now) {
  const { on, from, to } = notify.quiet; if (!on || from === to) return false; const h = new Date(now).getHours(); return from < to ? h >= from && h < to : h >= from || h < to;
}
/** Wann die Ruhezeit endet, die gerade läuft. */
export function quietEnd(notify, now) { const d = new Date(now); d.setMinutes(0, 0, 0); d.setHours(notify.quiet.to); if (d.getTime() <= now) d.setDate(d.getDate() + 1); return d.getTime(); }
/** Darf das Gerät jetzt etwas anzeigen? In der App selbst erscheint es trotzdem. */
export const mayShow = (s, kind, now) => wants(s, kind) && !quietAt(s.notify, now);

/* ---------- Mitteilungszentrale ---------- */

const text = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
export function cleanInbox(raw, now) {
  return (Array.isArray(raw) ? raw : []).filter(m => m && typeof m === 'object' && Object.hasOwn(KINDS, m.kind) && typeof m.id === 'string' && m.id && Number.isFinite(m.t)).slice(0, KEEP)
    .map(m => ({ id: m.id.slice(0, 90), kind: m.kind, t: Math.min(m.t, now), title: text(m.title, 80), text: text(m.text, 200), go: text(m.go, 80), read: m.read === true, ...(typeof m.capy === 'string' ? { capy: m.capy.slice(0, 40), stat: text(m.stat, 10) } : {}), ...(typeof m.pk === 'string' ? { pk: m.pk.slice(0, 64) } : {}), ...(Number.isFinite(m.ex) ? { ex: m.ex } : {}) }));
}
export const cleanTold = raw => { const t = {}; for (const k of Object.keys(NEEDS)) if (raw?.[k] === 1 || raw?.[k] === 2) t[k] = raw[k]; return t; };
/** Legt eine Mitteilung oben ab. Dieselbe Nummer ersetzt die alte. */
export function push(s, m) { s.inbox = [{ read: false, ...m }, ...s.inbox.filter(x => x.id !== m.id)].slice(0, KEEP); return s.inbox[0]; }
export const drop = (s, id) => { const n = s.inbox.length; s.inbox = s.inbox.filter(m => m.id !== id); return s.inbox.length < n; };
export const unread = s => s.inbox.reduce((n, m) => n + !m.read, 0);
export function readAll(s) { for (const m of s.inbox) m.read = true; }

/* ---------- Bedürfnisse ---------- */

const levelOf = v => v < VERY ? 2 : v < LOW ? 1 : 0;
const wording = (name, stat, level) => { const [emoji, say] = NEEDS[stat][level > 1 ? 'very' : 'low']; return { emoji, text: say(name) }; };
/**
 * Schaut nach allen Capybaras zu Hause. Je Bedürfnis und Schwelle gibt es eine Meldung, bis sich der Wert erholt hat.
 * Nach der Pflege verschwindet die alte Meldung. Liefert { fresh: neue Meldungen, gone: Nummern der erledigten }.
 */
export function checkNeeds(s, now) {
  const fresh = [], gone = [], home = new Set(s.capys.map(c => c.id));
  for (const c of s.capys) {
    c.told ||= {};
    for (const [stat, spec] of Object.entries(NEEDS)) {
      const id = `${stat}:${c.id}`, level = stat === 'energy' && c.sleeping ? 0 : levelOf(c[stat]);
      if (!level) { if (c[stat] >= LOW) delete c.told[stat]; if (drop(s, id)) gone.push(id); continue; }
      // Etwas gepflegt, aber noch nicht genug: Die dringende Meldung stimmt nicht mehr.
      if (level < (c.told[stat] || 0) && drop(s, id)) gone.push(id);
      if (level <= (c.told[stat] || 0)) continue; c.told[stat] = level; if (!wants(s, spec.kind)) continue;
      fresh.push({ ...push(s, { id, kind: spec.kind, t: now, title: c.name, text: wording(c.name, stat, level).text, go: `${spec.go}:${c.id}`, capy: c.id, stat }), emoji: wording(c.name, stat, level).emoji });
    }
  }
  s.inbox = s.inbox.filter(m => { const old = m.capy && !home.has(m.capy) || now - m.t > WEEK; if (old) gone.push(m.id); return !old; }); return { fresh, gone };
}

/**
 * Rechnet aus, wann welches Bedürfnis als Nächstes meldet, damit ein Server auch bei geschlossener App Bescheid sagen kann.
 * Fällt etwas in die Ruhezeit, kommt es danach. Von einem Bedürfnis bleibt dann nur die dringendere Meldung.
 */
export function upcoming(s, now, rate, asleep, most = 40) {
  const list = [];
  for (const c of s.capys) for (const [stat, spec] of Object.entries(NEEDS)) {
    if (!wants(s, spec.kind) || stat === 'energy' && c.sleeping) continue; const perMs = rate[stat] * (c.sleeping ? asleep : 1) / HOUR, plan = new Map();
    for (const [level, edge] of [[1, LOW], [2, VERY]]) {
      if (level <= (c.told?.[stat] || 0)) continue; let at = now + Math.max(0, (c[stat] - edge) / perMs) + 60e3; if (quietAt(s.notify, at)) at = quietEnd(s.notify, at);
      const w = wording(c.name, stat, level); plan.set(at, { at: Math.round(at), kind: spec.kind, tag: `${stat}:${c.id}`, title: c.name, body: `${w.emoji} ${w.text}`, go: `${spec.go}:${c.id}` });
    }
    list.push(...plan.values());
  }
  list.sort((a, b) => a.at - b.at);
  // Kommt vieles zugleich, zum Beispiel morgens nach der Ruhezeit, wird eine Meldung daraus.
  const groups = []; for (const m of list) { const g = groups[groups.length - 1]; if (g && m.at - g[0].at < 10 * 60e3) g.push(m); else groups.push([m]); }
  return groups.flatMap(g => g.length < 3 ? g : [{ at: g[0].at, kind: 'viele', tag: 'viele', title: 'Deine Bande', body: '🐾 Deine Capybaras vermissen dich! Mehrere Sachen sind gerade dran.', go: 'glocke' }]).slice(0, most);
}
