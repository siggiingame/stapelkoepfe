# Der eigene Server für Capybande

Capybande läuft auch ohne diesen Server. Mit ihm geht zusätzlich:

- **Mitteilungen, wenn die App zu ist:** „Mochi hat Hunger!“, „Kim möchte mit dir Capy Tic-Tac-Toe spielen!“, „Neue Post von Kim“.
- **Ein eigener Platz für die Post der Freunde.** Die App benutzt weiter auch die freien Server. Der eigene kommt dazu.
- **Ein Schiedsrichter für die Spiele mit Freunden.** Er rechnet jede beendete Partie Zug für Zug nach und bestätigt Ergebnis und Münzen, für jede Partie nur einmal. Ohne ihn prüfen die beiden Geräte sich gegenseitig.

Auf dem iPhone kommen Mitteilungen nur an, wenn Capybande auf dem Home-Bildschirm liegt und Mitteilungen erlaubt sind (ab iOS 16.4).

## Einschalten

Der Server läuft bei Cloudflare. Du brauchst ein kostenloses Konto bei Cloudflare und dein Konto bei GitHub. Kennwörter oder Schlüssel musst du nirgends eintragen, die macht sich der Server selbst.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/siggiingame/stapelkoepfe/tree/main/capybara/server)

1. Diese Seite auf dem iPhone in Safari öffnen und oben auf den Knopf „Deploy to Cloudflare“ tippen.
2. Bei Cloudflare anmelden. Wer noch kein Konto hat: „Sign up“ tippen, E-Mail und Kennwort eingeben und die E-Mail bestätigen. Danach den Knopf hier noch einmal antippen.
3. Cloudflare fragt nach GitHub. Verbinden und erlauben. Cloudflare legt dort eine eigene Kopie dieses Ordners an.
4. Den Namen `capybande-server` und alle anderen Felder so lassen, wie sie sind.
5. Ganz unten auf „Create and deploy“ (oder „Deploy“) tippen und ein bis zwei Minuten warten.
6. Die neue Adresse öffnen. Sie endet auf `.workers.dev`. Steht dort „Der Server läuft!“, ist alles gut.
7. Die Adresse von dieser Seite kopieren und weitergeben, damit sie in der App eingetragen wird. Erst dann benutzt die App den Server.

Die Knöpfe bei Cloudflare sind auf Englisch und können etwas anders heißen als hier. Fragt Cloudflare nach einem Namen für die Adresse („workers.dev subdomain“), einen beliebigen aussuchen. Eine Zahlungskarte ist für den kostenlosen Plan nicht nötig.

**Neue Fassungen:** Die Kopie bekommt Änderungen aus diesem Ordner nicht von selbst. Wer das möchte, nimmt statt des Knopfes bei Cloudflare „Workers & Pages“, „Create“, „Import a repository“, wählt `stapelkoepfe` und trägt als „Root directory“ `capybara/server` ein. Dann wird jede Änderung automatisch übernommen. Bitte nur einen der beiden Wege gehen, sonst gibt es zwei Server.

## Was es kostet

Im kostenlosen Plan nichts. Dort gelten Grenzen pro Tag, zum Beispiel 100.000 Anfragen und 100.000 geschriebene Einträge, dazu insgesamt 5 GB Speicher. Für einen Freundeskreis ist das viel. Ist eine Grenze erreicht, macht der Server Pause, bis der Tag nach Weltzeit um ist (bei uns 1 Uhr, im Sommer 2 Uhr). Es kommt keine Rechnung. Das Spiel läuft weiter, und die Post geht so lange über die freien Server. Cloudflare kann die Grenzen ändern.

## Was gespeichert wird

| Was | Wie lange |
|---|---|
| Je Gerät: Zufallsnummer, Prüfsumme des Geheimnisses, Adresse für Mitteilungen, Ruhezeit mit Zeitzone, abgeschaltete Arten, wann es zuletzt da war und wann es angestupst wurde | bis es abgemeldet wird, sonst 60 Tage nach dem letzten Öffnen der App |
| Der Plan der nächsten Meldungen mit Text, darin auch der Name des Capybaras | bis zur Meldung oder zum nächsten Plan, höchstens 14 Tage |
| Die Post der Freunde, verschlüsselt. Der Server kann sie nicht lesen. Nur die öffentliche Spielerliste ist offen: Name und Stufe | bis zum Ablaufdatum, höchstens 200 Tage |
| Von gelöschter Post nur ein Vermerk, dass sie gelöscht ist | 200 Tage |
| Je gewerteter Partie: ihre Kennung, das Spiel, der Platz, die Münzen und der Tag. Keine Namen und keine Züge | 60 Tage |
| Das Schlüsselpaar des Servers | solange es den Server gibt |

Der Server führt kein Protokoll und speichert keine Internet-Adressen. Er merkt sie sich nur kurz im Arbeitsspeicher, um Dauerfeuer zu bremsen. In Mitteilungen über Freunde steht nie freier Text, sondern nur ihr Name in einem festen Satz.

Mitteilungen laufen über den Dienst des Geräts, beim iPhone über Apple. Sie sind verschlüsselt, Apple kann sie nicht lesen. Cloudflare betreibt die Rechner und sieht, wer sie anspricht.

## Ausschalten

Bei Cloudflare anmelden, „Workers & Pages“ öffnen, `capybande-server` antippen, „Settings“ öffnen und ganz unten „Delete“ wählen. Damit ist auch alles Gespeicherte weg. Die Kopie bei GitHub kann man danach löschen. Das Spiel läuft weiter, nur ohne Mitteilungen bei geschlossener App.

Nicht zum Ausprobieren löschen: Ein neuer Server hat einen neuen Schlüssel, und alle Geräte müssen sich neu anmelden.

## Für Bastler

| Datei | Aufgabe |
|---|---|
| `src/index.js` | Eingang: Wege, erlaubte Seiten, Bremse |
| `src/geraet.js` | ein Fach je Gerät: Anmeldung, Plan, Wecker, Stupser |
| `src/push.js` | Mitteilungen verschlüsseln und abschicken (RFC 8291, RFC 8292) |
| `src/relay.js` | der Nostr-Server für die Post |
| `src/richter.js`, `src/urteil.js` | der Schiedsrichter: Partien nachrechnen und Münzen nur einmal gutheißen (`/partie/ergebnis`) |
| `src/mp/` | Spielregeln und Münzen, Kopien aus der App. Nach Änderungen dort `node server/tools/kopie.js` im Ordner `capybara` starten |
| `src/tresor.js` | Schlüsselpaar des Servers |
| `src/check.js`, `src/web.js`, `src/seite.js` | Prüfen, Antworten, Startseite |

Tests: `node --test server/test/*.test.js` im Ordner `capybara` oder `npm test` hier, ab Node 22.13 und ohne Installation. Ausprobieren: `npm install`, dann `npm run dev`. Hochladen vom Computer: `npm run deploy`.

Liegt die App an einer anderen Adresse, muss sie in `wrangler.jsonc` bei `ALLOWED_ORIGINS` stehen.

`src/lib/secp256k1.js` ist dieselbe Datei wie in der App (MIT-Lizenz, siehe daneben).
