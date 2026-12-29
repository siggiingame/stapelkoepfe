# Stapelköpfe

Ein Spiel mit fallenden Blöcken, die Gesichter haben. Es läuft im Browser und auf iPhone und iPad wie eine App: mit eigenem Symbol, im Vollbild und ohne Internet.

**Spielen:** https://siggiingame.github.io/stapelkoepfe/

Im selben Repository liegen zwei weitere Apps: [Capybande](capybara/README.md) und der Dart-Zähler [Dartblick](dart/README.md).

## Auf das iPhone holen

1. Die Adresse oben in Safari öffnen.
2. Auf „Teilen“ tippen. Ab iOS 26 steckt das hinter den drei Punkten neben der Adresse.
3. „Zum Home-Bildschirm“ wählen, „Als Web-App öffnen“ eingeschaltet lassen und auf „Hinzufügen“ tippen.
4. Das Spiel einmal mit Internet über das neue Symbol öffnen. Danach startet es auch ohne.

## Steuerung

| | Finger auf dem Bildschirm | Tasten unten | Tastatur |
|---|---|---|---|
| Bewegen | zur Seite wischen | Pfeile links und rechts | ← → |
| Drehen | tippen | gelbe Taste | ↑ oder X |
| Schneller sinken | langsam nach unten ziehen | Pfeil nach unten | ↓ |
| Fallen lassen | schnell nach unten wischen | Pfeil mit Strich | Leertaste |
| Halten | nach oben wischen | Kasten „Halten“ | C |
| Pause | | Pause-Zeichen oben | P oder Esc |

Beim Verlassen der App pausiert das Spiel und wird gespeichert.

## Für Änderungen am Programm

Es gibt keinen Bauschritt, der Browser lädt die Dateien direkt. Node.js wird nur zum Testen gebraucht.

```
npm run stamp   # nach jeder Änderung, vor dem Hochladen
npm test
```

`npm run stamp` trägt alle Dateien mit Prüfsumme in `sw.js` ein. Daran erkennen die Geräte eine neue Version. Sie laden sie im Hintergrund und wechseln, sobald gerade niemand spielt. Ohne diesen Schritt bleibt überall die alte Version, und ein Test schlägt fehl.

| Datei | Aufgabe |
|---|---|
| `js/game.js` | Spielregeln, ohne Oberfläche |
| `js/swipe.js` | macht aus Fingerbewegungen Spielzüge |
| `js/layout.js` | verteilt alles auf dem Bildschirm |
| `js/draw.js` | zeichnet Blöcke, Feld und Hintergrund |
| `js/sound.js` | berechnet die Töne |
| `js/offline.js`, `sw.js` | Betrieb ohne Internet und neue Versionen |
| `js/app.js` | verbindet alles |

Die Schrift „Lilita One“ von Juan Montoreano steht unter der SIL Open Font License, siehe `fonts/OFL.txt`.
