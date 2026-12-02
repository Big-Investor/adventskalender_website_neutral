# 24 Rätsel

Ein Rätsel-Adventskalender mit 24 Türchen. Reines HTML, CSS und JavaScript, ohne Build-Schritt.

## Ausprobieren

`python3 -m http.server 8000` im Ordner starten und `http://localhost:8000/?preview=1` öffnen. Die Leiste oben stellt das Datum ein und setzt den Spielstand zurück.

## Anpassen

Alles Inhaltliche steht in `days.js`: Rätsel, Antworten, Tipps, `name`, `von` und `jahr`.

## Veröffentlichen mit GitHub Pages

1. Dateien in ein Repository hochladen (Branch `main`).
2. Unter Settings → Pages als Quelle `main` und `/ (root)` wählen.
3. Die Seite erscheint unter `https://NAME.github.io/REPO/`.

Bei einem öffentlichen Repository kann jeder die Antworten im Quelltext lesen. Die Datumssperre läuft nur im Browser und lässt sich umgehen.
