// Persönlichkeiten: Jedes Capy hat ein Wesen. Es ändert, welche Posen es von selbst macht,
// wie es auf Antippen reagiert und was es so sagt. Ältere Capys bekommen ihres fest aus ihrer Kennung.

export const TRAITS = {
  frech: { name: 'Frech', text: 'Macht gern Quatsch und hat immer einen Spruch.',
    idle: ['giggle', 'dance', 'surprise', 'wave'], tap: ['yay', 'giggle', 'surprise'],
    head: ['Hey!', 'Erwischt!', 'Nochmal!'], belly: ['Kitzel-Alarm!', 'Hihi, lass das!'], chat: ['Ich war das nicht!', 'Wer hat die Kekse?', 'Wetten, ich hüpf höher?', 'Pssst, Quatsch-Zeit!'],
    fed: ['Mehr!', 'Und Nachtisch?'], won: 'Revanche?' },
  schuechtern: { name: 'Schüchtern', text: 'Braucht etwas, dann ist es ganz anhänglich.',
    idle: ['peek', 'wave', 'love'], tap: ['peek', 'surprise', 'wave'],
    head: ['Oh!', '…hallo.'], belly: ['Hi… hihi.', 'Oh nein, kitzlig!'], chat: ['Bleibst du noch?', 'Ich mag es leise.', 'Du bist nett.'],
    fed: ['Danke…', 'Mmh, fein.'], won: 'Hab ich das geschafft?' },
  vertraeumt: { name: 'Verträumt', text: 'Denkt an Wolken, Sterne und Melonen.',
    idle: ['float', 'yawn', 'twirl'], tap: ['surprise', 'twirl', 'yawn'],
    head: ['Huch, wo war ich?', 'Ich hab geträumt.'], belly: ['Wie Wolkenkitzeln!'], chat: ['Wolken sind Kissen.', 'Ich hab von Melonen geträumt.', 'Die Sterne winken.', 'Hm, Schmetterlinge.'],
    fed: ['Schmeckt nach Sommer.'], won: 'Wie im Traum!' },
  sportlich: { name: 'Sportlich', text: 'Will immer rennen, hüpfen und gewinnen.',
    idle: ['flex', 'cheer', 'heroic', 'yay'], tap: ['flex', 'yay', 'cheer'],
    head: ['Abklatschen!', 'Los geht’s!'], belly: ['Bauchmuskeln!', 'Hihi, Training!'], chat: ['Zehn Hüpfer, los!', 'Wettrennen?', 'Ich bin bereit!', 'Noch eine Runde?'],
    fed: ['Kraftfutter!', 'Energie!'], won: 'Rekordzeit!' },
  drama: { name: 'Bühnenstar', text: 'Jeder Moment ist ein großer Auftritt.',
    idle: ['bow', 'twirl', 'proud', 'surprise'], tap: ['bow', 'surprise', 'proud'],
    head: ['Applaus, bitte!', 'Ein Fan!'], belly: ['Welch ein Kitzeln!'], chat: ['Was für ein Tag!', 'Mein Publikum!', 'Hört ihr die Trommeln?', 'Vorhang auf!'],
    fed: ['Ein Festmahl!', 'Köstlich, wirklich!'], won: 'Zugabe!' },
  gemuetlich: { name: 'Gemütlich', text: 'Mag Ruhe, warmes Wasser und Snacks.',
    idle: ['yawn', 'love', 'wave'], tap: ['yawn', 'love', 'wave'],
    head: ['Gemach, gemach.', 'Schön.'], belly: ['Hehe, gemütlich.'], chat: ['Erst mal ausruhen.', 'Warmes Wasser wär schön.', 'Hat jemand Snacks?', 'Alles ganz entspannt.'],
    fed: ['Mmmh, gut.', 'Jetzt ein Nickerchen.'], won: 'Ganz ohne Eile.' },
  neugierig: { name: 'Neugierig', text: 'Untersucht jeden Käfer und jede Pfütze.',
    idle: ['peek', 'surprise', 'spell'], tap: ['surprise', 'peek', 'yay'],
    head: ['Was ist das?', 'Ui!'], belly: ['Was kitzelt da?'], chat: ['Was ist hinter dem Hügel?', 'Ui, ein Käfer!', 'Warum ist Gras grün?', 'Ich hab was entdeckt!'],
    fed: ['Was ist da drin?', 'Neu? Lecker!'], won: 'Wie ging das?' },
  lieb: { name: 'Herzlich', text: 'Verteilt Herzen an alle.',
    idle: ['love', 'wave', 'dance'], tap: ['love', 'yay', 'wave'],
    head: ['Hab dich lieb!', 'Schön, dass du da bist.'], belly: ['Hihi, Kuschelbauch!'], chat: ['Kuscheln?', 'Du bist die Beste!', 'Wir sind eine Bande.', 'Ich freu mich so!'],
    fed: ['Danke dir!', 'Lecker, danke!'], won: 'Zusammen geschafft!' },
};
export const TRAIT_IDS = Object.keys(TRAITS);

/** Das Wesen eines Capys. Fehlt es, kommt es fest aus der Kennung. */
export function traitOf(c) {
  if (c && Object.prototype.hasOwnProperty.call(TRAITS, c.trait)) return c.trait;
  let h = 0; for (const ch of String(c?.id || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return TRAIT_IDS[h % TRAIT_IDS.length];
}
export const traitData = c => TRAITS[traitOf(c)];
