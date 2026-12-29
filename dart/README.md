# Dartblick

Das iPhone steht auf einem Stativ, sieht die Dartscheibe und zählt jeden Pfeil. Ein iPad kann den Spielstand groß anzeigen. Dartblick läuft als Web-App auf iPhone und iPad, mit eigenem Symbol und auch ohne Internet.

## Aufstellen

1. iPhone auf ein Stativ, schräg von der Seite, ein bis anderthalb Meter vor die Scheibe. Von genau vorn verdecken die Flights die Spitzen.
2. Die ganze Scheibe muss im Bild sein. Dartblick findet sie von selbst und legt ein Netz über die Drähte. Klappt das nicht, lässt es sich von Hand auf vier Ecken ziehen.
3. Gleichmäßiges Licht hilft, am besten ein Ring um die Scheibe. Danach das iPhone nicht mehr bewegen.

Nach drei Pfeilen wartet die App, bis sie gezogen sind. Dann ist der Nächste dran. Steckt ein Pfeil knapp am Draht, bekommt er einen gelben Rand. Jeder Pfeil lässt sich antippen und ändern, auch vom iPad aus.

## Fernseher

Die Seite `tv/` zeigt den Spielstand auf dem Fernseher, gebaut für den Browser von LG-Geräten ab webOS 22 (Chromium 87). Der Fernseher zeigt beim ersten Mal einen Code, den man in Dartblick unter „Fernseher verbinden“ eingibt. Danach finden sich beide von selbst. Zum Schutz des OLED-Bildschirms wandert das Bild jede Minute ein wenig und wird nach zehn Minuten Ruhe dunkler.

## Eintippen und Ansagen

Ohne Kamera lassen sich entweder die einzelnen Pfeile oder nur die Summe der Runde eintippen. Umschalten geht vor dem Match, in den Einstellungen und auf der Tastatur im Spiel. Die Summe gibt es bei 501, Highscore, Rauswurf und passenden eigenen Spielen. So eingegebene Runden fehlen in der Checkout-Quote, weil unbekannt ist, wie oft auf Doppel gezielt wurde.

Die Ansage nennt jeden Pfeil und die Summe, nur die Summe oder nichts. Sie kommt aus dem iPhone oder dem Fernseher. Die Aufnahmen wurden mit ElevenLabs (elevenlabs.io, kostenloser Plan, nur nicht kommerziell nutzbar) erzeugt, liegen in `tools/stimme/` (ein Ordner je Stimme) und werden dort mit `bauen.py` geschnitten. Die App lädt nur die gewählte Stimme und behält sie auf dem Gerät.

## Spiele

501 (101 bis 1001, Legs, Sätze, Doppel oder beliebig), Cricket, Rund um die Uhr, Highscore, Shanghai, Halbieren, Bob's 27, Killer und Rauswurf. Unter „Eigenes Spiel“ kommen beliebig viele selbst gebaute dazu.

## Durchschnitt

„Ø Match“ und „Ø Overall“ stehen immer beim Spieler, gerechnet auf drei Pfeile. In den Overall-Schnitt gehen 501 und alle Spiele ein, bei denen jeder Punkt zählt. Überworfene Aufnahmen zählen 0 Punkte, ihre Pfeile zählen mit.

## Daten

Kamerabilder verlassen das Gerät nie. Spieler und Ergebnisse liegen nur auf dem Gerät und lassen sich in den Einstellungen sichern. Nur wenn ein iPad oder Fernseher als Anzeige verbunden ist, laufen Namen, Punkte und Trefferstellen verschlüsselt über freie Server des Nostr-Netzes, die solche Nachrichten nicht aufheben sollen.

## Für Änderungen am Programm

Kein Bauschritt. Nach jeder Änderung `npm run stamp`, zum Prüfen `npm test`.

| Datei | Aufgabe |
|---|---|
| `js/vision/calibrate.js` | findet die Scheibe im Bild |
| `js/vision/detect.js` | findet die Pfeilspitze durch Vergleich vor und nach dem Wurf |
| `js/vision/board.js` | Maße der Scheibe und Umrechnung |
| `js/camera.js` | Kamera, Ausschnitt, Ablauf |
| `js/games.js` | Regeln aller Spiele. Ein neues Spiel ist ein Eintrag in `GAMES` |
| `js/store.js` | Speicher und Durchschnitte |
| `js/link.js` | Verbindung zum iPad |
| `js/playview.js`, `js/app.js` | Anzeige und Bildschirme |
| `tests/scene.js` | Prüfstand, der Scheibe und Pfeile als Kamerabild zeichnet |

Schriften „Big Shoulders Display“ und „Barlow“: SIL Open Font License, siehe `fonts/LIZENZEN.txt`. QR-Code: qrcode-generator von Kazuhiko Arase, MIT.
