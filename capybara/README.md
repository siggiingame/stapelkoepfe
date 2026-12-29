# Capybande

Ein Spiel zum Kümmern: Du nimmst Capybaras auf, fütterst und badest sie, bringst sie ins Bett, ziehst sie an und spielst mit ihnen. Es läuft im Browser und auf iPhone und iPad wie eine App: mit eigenem Symbol, im Vollbild und ohne Internet.

**Spielen:** https://siggiingame.github.io/stapelkoepfe/capybara/

## Auf das iPhone holen

1. Die Adresse oben in Safari öffnen.
2. Auf „Teilen“ tippen. Ab iOS 26 steckt das hinter den drei Punkten neben der Adresse.
3. „Zum Home-Bildschirm“ wählen, „Als Web-App öffnen“ eingeschaltet lassen und auf „Hinzufügen“ tippen.
4. Capybande einmal mit Internet über das neue Symbol öffnen. Danach startet es auch ohne.

Der Spielstand im Browser zieht nicht mit um. Am besten zuerst auf den Home-Bildschirm legen und dann anfangen.

## Was es gibt

| Ort | Was dort geht |
|---|---|
| Wiese | streicheln, Ball werfen, das tägliche Geschenk öffnen, die Landschaft wechseln |
| Küche | Essen einkaufen und zum Mund ziehen. Jedes Capybara hat ein Lieblingsessen |
| Quelle | einseifen und abduschen |
| Bett | Licht aus, dann wird geschlafen, auch wenn die App zu ist |
| Schrank | Hüte, Brillen, Schals, Kleidung, Flügel und Fellfarben anprobieren und kaufen |
| Spiele | Obstregen, Wolkenhüpfer, Capy-Turm und Memory. Sie bringen Münzen |

Bis zu sechs Capybaras können zur Bande gehören. Sie werden hungrig, müde und schmutzig, aber es kann keins sterben oder weglaufen.

## Freunde

Auf der Wiese führt der runde Knopf mit den zwei Capybaras zu den Freunden. Dort suchst du dir einen Freundesnamen aus. Wer deinen Namen kennt, findet dich, kann deine Bande auf seiner Wiese besuchen und streicheln und dir eine Freundschaftsanfrage schicken. Freunde können sich Nachrichten schreiben und Essen oder Kleidung schenken. Ein Geschenk steht als blaues Päckchen auf der Wiese. Mit „Einladen“ schickst du einen Link, der gleich nach dir sucht.

Für Freunde braucht es Internet, das restliche Spiel läuft weiter ohne. Es gibt kein Konto und nichts kostet etwas. Die Daten liegen verschlüsselt auf sieben freien, öffentlichen Servern des Nostr-Netzes, die andere Leute betreiben. Sie können Daten verlieren oder abschalten, darauf gibt es keine Garantie. Wer einen Freundesnamen kennt, kann die Bande dahinter sehen. Nachrichten können nur die beiden Freunde lesen. Was nicht mehr gebraucht wird, löschen die Server nach 180 Tagen. Mitteilungen auf dem Sperrbildschirm gibt es nicht, neue Post zeigt ein Punkt am Knopf.

Auf dem iPhone haben Safari und die App auf dem Home-Bildschirm getrennte Speicher. Den Freundesnamen also am besten erst in der App aussuchen. In der Claude-App gibt es keine Freunde, weil Seiten dort nicht ins Internet dürfen.

## Für Änderungen am Programm

Es gibt keinen Bauschritt, der Browser lädt die Dateien direkt. Node.js wird nur zum Testen gebraucht.

```
npm run stamp   # nach jeder Änderung, vor dem Hochladen
npm test
```

`npm run stamp` trägt alle Dateien mit Prüfsumme in `sw.js` ein. Daran erkennen die Geräte eine neue Version. Sie laden sie im Hintergrund und wechseln, sobald die App nicht zu sehen ist. Ohne diesen Schritt bleibt überall die alte Version, und ein Test schlägt fehl.

| Datei | Aufgabe |
|---|---|
| `js/state.js` | Spielregeln und Spielstand, ohne Oberfläche |
| `js/capy.js`, `js/wear.js`, `js/food.js` | zeichnen die Capybaras, ihre Sachen und das Essen |
| `js/rooms.js`, `js/props.js` | zeichnen die Räume und was darin steht |
| `js/stage.js`, `js/actor.js` | Bühne: Bewegung, Finger, Raumwechsel |
| `js/games.js`, `js/games/` | die vier Minispiele |
| `js/save.js`, `js/cloud.js` | speichern auf dem Gerät und, in der Claude-App, zusätzlich im eigenen Konto |
| `js/install.js`, `sw.js` | Betrieb ohne Internet und neue Versionen |
| `js/sound.js` | berechnet Töne und Musik |
| `js/friends/` | Freunde: `crypt.js` verschlüsselt und unterschreibt, `net.js` spricht mit den Servern, `book.js` enthält die Regeln, `view.js` und `visit.js` die Fenster und den Besuch |
| `js/lib/secp256k1.js` | Unterschriften, aus `@noble/secp256k1` 3.3.0, unverändert (MIT, siehe `js/lib/LIZENZ-secp256k1.txt`) |
| `js/app.js` | verbindet alles |

Stapelköpfe liegt im Ordner darüber. Damit sich beide nicht in die Quere kommen, lässt `../sw.js` diesen Ordner aus.

Die Tests der Freunde laufen ohne Internet gegen nachgebaute Server (`tests/relay.js`).

Die Schriften „Lilita One“ und „Nunito“ stehen unter der SIL Open Font License, siehe `fonts/LIZENZEN.txt`.
