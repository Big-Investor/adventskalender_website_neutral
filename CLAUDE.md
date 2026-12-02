# CLAUDE.md

Digitaler Rätsel-Adventskalender "24 Rätsel". Statische Seite für GitHub Pages, ohne Build-Schritt, ohne Abhängigkeiten. Es gibt 24 Türchen, hinter jedem steckt ein Rätsel. Mehr nicht: keine Belohnungen, keine Fotos, keine Gutscheine, kein Lösungswort, keine Buchstaben, kein Finale mit Überraschung. Der Spaß ist das Knobeln.

Das Projekt ist unabhängig vom Kalender "24 Lichter" (Repository `adventskalender_website`). Es hat einen eigenen Ordner und ein eigenes Repository. Der Lichter-Kalender wird hier nicht verändert.

## Was gebaut werden soll

- Ein Raster mit 24 Türchen. Jedes Türchen öffnet eine Karte mit dem Rätsel, einem Eingabefeld und einem Knopf zum Prüfen.
- Eine richtige Antwort markiert das Türchen als gelöst. Die Karte zeigt kurz "Richtig" und, falls vorhanden, eine einzeilige Erklärung (`loesung`). Mehr passiert nicht.
- Eine falsche Antwort zeigt "Nicht ganz, versuch es noch einmal". Nach dem ersten Fehlversuch erscheint ein Knopf "Tipp". Nach drei Fehlversuchen erscheint "Lösung verraten". Das schaltet das Türchen als "aufgedeckt" frei, zählt aber nicht als selbst gelöst.
- Datumssperre: Vor dem 1. Dezember von `jahr` ist alles gesperrt, im Dezember sind die Türchen bis zum heutigen Tag offen (maximal 24), danach alles. Vergangene Türchen bleiben offen und lösbar.
- Fortschritt: ein Zähler "x von 24 gelöst" im Kopf der Seite. Wenn alle 24 gelöst sind, erscheint dort stattdessen der Satz "Alle 24 Rätsel gelöst". Kein Konfetti, kein Preis, keine zusätzliche Karte.
- Der Spielstand bleibt nach dem Neuladen erhalten (`localStorage`).

Nicht bauen: Belohnungstypen, Bilderordner, Buchstabenleiste, Lösungswort, Finale-Logik mit Wort, Songs, Gutscheine, Mini-Aufgaben, Konto, Server, Tracking.

## Dateien

| Datei | Rolle |
| --- | --- |
| `index.html` | Gerüst: Kopf mit Titel, Status und Zähler, Raster, `<dialog id="karte">`, Skripte. |
| `style.css` | Gesamtes Aussehen. Farben, Schriften und Abstände als Variablen in `:root`. |
| `days.js` | Alle Inhalte und Einstellungen in `window.RAETSEL`. Normalerweise die einzige Datei, die sich ändert. |
| `app.js` | Logik als eine IIFE: Datumssperre, Antwortprüfung, Karte, Spielstand, Vorschau-Leiste. |
| `manifest.webmanifest`, `icon.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` | Homescreen-Symbol. |
| `README.md` | Kurze Anleitung zum Veröffentlichen. |

Keine `bilder/`, kein `package.json`, kein Bundler.

## Datenmodell (`days.js`)

```js
window.RAETSEL = {
  titel: "24 Rätsel",
  von: "",              // optional, erscheint im Fuß
  name: "",             // optional, leer ergibt "Dein Rätselkalender"
  jahr: 2026,
  durchmischen: true,   // Türchen 1 bis 23 in festem, gemischtem Raster (Seed = jahr), 24 steht zuletzt
  tage: [
    { tag: 1, frage: "…", antworten: ["Krippe", "Die Krippe"], tipp: "…", loesung: "…" },
    // … bis tag 24
  ]
};
```

- `tag`: 1 bis 24, jedes Türchen genau einmal.
- `frage`: Text des Rätsels. Mit `\n` sind Umbrüche möglich.
- `antworten`: Liste aller Schreibweisen, die als richtig gelten. Die erste wird als Lösung angezeigt.
- `tipp`: optional. Die Karte zeigt ihn erst nach dem ersten Fehlversuch.
- `loesung`: optional. Eine Zeile Erklärung, die nach dem Lösen unter "Richtig" steht (zum Beispiel der Rechenweg).
- Die App prüft beim Start in der Konsole: jede Nummer 1 bis 24 kommt genau einmal vor, jedes Türchen hat `frage` und mindestens eine Antwort. Abweichungen erzeugen `console.warn`.

## Antwortprüfung

Beide Seiten (Eingabe und jede erlaubte Antwort) werden gleich normalisiert, dann verglichen:

1. Kleinbuchstaben, `ß` zu `ss`, `ä`, `ö`, `ü` zu `ae`, `oe`, `ue`. Zusätzlich die Variante mit entfernten Akzenten (NFD) zulassen, also `a` für `ä` ebenfalls akzeptieren.
2. Alles außer Buchstaben und Ziffern entfernen (Leerzeichen, Satzzeichen, Bindestriche).
3. Gleichheit nach dieser Normalisierung zählt als richtig.
4. Bei normalisierten Antworten mit mindestens 6 Zeichen ist zusätzlich eine Levenshtein-Distanz von höchstens 1 erlaubt. Bei Zahlen und kurzen Antworten (zum Beispiel `M`, `S`, `33`) nie.
5. Leere Eingabe zeigt den Hinweis "Gib zuerst eine Antwort ein" und zählt nicht als Fehlversuch.

Beispiele: "weiss" und "Weiß" sind gleich. "dresdn" gilt als richtig. "2 kg" und "zwei kilo" stehen als eigene Einträge in `antworten`, weil Zahlwörter nicht umgerechnet werden.

## Verhalten, das erhalten bleiben muss

- Freischaltung in einer Funktion `freigeschaltetBis()`: vor dem 1. Dezember von `jahr` gleich 0, im Dezember `min(heutiger Tag, 24)`, danach 24. Reine Browserlogik, kein Server.
- Gesperrte Türchen sind klickbar und zeigen einen Hinweis ("Dieses Türchen öffnet sich am 9. Dezember"), öffnen aber keine Karte.
- Spielstand unter `localStorage`-Schlüssel `raetsel-<jahr>` als `{ geloest: {tag:true}, aufgedeckt: {tag:true}, versuche: {tag:n}, testTag }`. Jeder Zugriff steht in try/catch, die Seite funktioniert auch ohne Speicher.
- Türchen 24 steht im Raster immer zuletzt, auch bei `durchmischen`.
- Vorschau-Modus: `?preview=1` oder `#preview` blendet oben eine Leiste mit einem Regler für das Testdatum (0 bis 24) und einem Zurücksetzen-Knopf ein. Ohne den Parameter ist die Leiste versteckt und die echte Datumslogik gilt.
- Mehrfachlösen ist harmlos: ein gelöstes Türchen lässt sich erneut öffnen und zeigt "Richtig" mit der Lösung.

## Design

- Gestaltungsidee: Nachthimmel mit Kerzenlicht-Gelb. Ein einziger dunkler Look (`color-scheme: dark`), Tokens in `:root`.
- Türchen sind Bogenfenster (`border-radius: 50% 50% 10px 10px / 42% 42% 10px 10px`). Gesperrt: gedämpft mit Schloss-Symbol. Frei: leichtes Glimmen, heute zusätzlich mit Etikett "heute". Gelöst: leuchtet bernsteinfarben wie ein erleuchtetes Fenster, mit Häkchen statt Buchstabe.
- Schriften über Google Fonts mit Fallback-Stack (zum Beispiel Gloock für Überschriften und Zahlen, Hanken Grotesk für Text, DM Mono für Kleintext). Das ist die einzige externe Ressource.
- Raster: 4 Spalten ab 360 px Breite, 3 Spalten darunter, ab Tablet breit bis 6 Spalten. Hauptgerät ist ein Handy.
- Optional ein leiser Schneefall auf einem `<canvas>`, aus bei `prefers-reduced-motion`. Wenn er Aufwand oder Ruckeln verursacht, weglassen.
- Die Karte ist ein `<dialog>` mit `showModal()` und einem einfachen Fallback (Attribut `open`). Beim Öffnen springt der Fokus auf das Eingabefeld, beim Schließen zurück auf das Türchen. Esc und Klick auf den Hintergrund schließen.
- Symbole als statische inline SVG, nie aus Nutzerdaten.

## Konventionen

- Reines HTML, CSS und JavaScript (ES2015+). Keine Frameworks, kein Bundler, keine npm-Pakete in der Seite.
- Bezeichner und Texte auf Deutsch (`tuer`, `loesen`, `pruefen`). Texte der Oberfläche duzen.
- Inhalte aus `days.js` nur über `textContent` oder eine kleine Helferfunktion `el(tag, attribute, kinder)` in den DOM bringen, nie über `innerHTML`.
- `Element.append(null)` schreibt den Text "null" in die Seite. Bedingte Kinder deshalb nur mit `if` anhängen oder über `el()`, das leere Kinder filtert.
- Farben und Schriften nur über Variablen in `:root`.
- `prefers-reduced-motion` respektieren. Bedienelemente brauchen sichtbaren Fokus und genug Kontrast (mindestens 4,5 zu 1). Jedes Türchen ist ein `<button>` mit `aria-label` ("Türchen 5, gelöst", "Türchen 9, gesperrt").
- Nach Änderungen an `app.js` zuerst `node --check app.js`, dann die Testliste unten durchgehen.

## Die 24 Rätsel

Das sind die Inhalte für `days.js`. Die Antworten in der dritten Spalte sind die vollständige `antworten`-Liste (die erste Zahl ist die angezeigte Lösung).

| Tür | Rätsel | antworten | tipp |
| --- | --- | --- | --- |
| 1 | Aus den Buchstaben P, I, E, K, P, R lässt sich ein Wort legen, das zu Weihnachten gehört. Welches? | Krippe, Die Krippe | Man stellt sie oft mit Figuren auf. |
| 2 | Ein Geschenk wiegt 1 kg plus das halbe Gewicht des Geschenks. Wie viele Kilo wiegt es? | 2, 2 kg, 2 Kilo, zwei, zwei kg, zwei Kilo | Das halbe Geschenk wiegt so viel wie das eine Kilo. |
| 3 | Wie geht die Reihe weiter? 2, 3, 5, 9, 17, ? | 33, dreiunddreissig | Schau, um wie viel die Zahlen wachsen. |
| 4 | Mein Name bedeutet "Haus des Brotes". In mir kam ein Kind zur Welt, von dem Weihnachten erzählt. Welche Stadt bin ich? | Bethlehem, Betlehem | Sie liegt im heutigen Westjordanland. |
| 5 | Anna ist doppelt so alt wie Ben. Vor 5 Jahren war sie dreimal so alt. Wie alt ist Ben? | 10, zehn, 10 Jahre, zehn Jahre | Anna = 2 × Ben. Probiere es mit einer Gleichung. |
| 6 | Drei Weihnachtsmänner packen in 3 Stunden 3 Säcke. Wie viele Stunden brauchen 100 Weihnachtsmänner für 100 Säcke? | 3, drei, 3 Stunden, drei Stunden | Wie lange braucht einer für einen Sack? |
| 7 | Der Adventskranz wurde 1839 von einem evangelischen Theologen erfunden, der ein "Rauhes Haus" für arme Kinder leitete. In welcher Stadt? | Hamburg | Eine Hansestadt im Norden. |
| 8 | Welches Wort ist im Wörterbuch immer falsch geschrieben? | falsch, das Wort falsch | Lies die Frage noch einmal genau. |
| 9 | Die Weisen kamen aus dem "Morgenland". Aus welcher Himmelsrichtung kamen sie? | Osten, Ost, Morgen | Dort geht die Sonne auf. |
| 10 | Ich bin eine der drei Gaben der Weisen. Ich bin kein Gold und keine Myrrhe, aber ich dufte, wenn man mich verbrennt. Was bin ich? | Weihrauch, Der Weihrauch | Man kennt mich aus der Kirche. |
| 11 | Ich bin eine Zahl zwischen 10 und 100. Teilst du mich durch 2, 3, 4, 5 oder 6, bleibt immer der Rest 1. Welche Zahl bin ich? | 61, einundsechzig | Denke an 60. |
| 12 | Ein Mann zeigt auf ein Foto und sagt: "Ich habe keine Geschwister, aber der Vater dieses Mannes ist der Sohn meines Vaters." Wer ist auf dem Foto? | Sein Sohn, Sohn, Der Sohn, Sein eigener Sohn, Mein Sohn | Wer ist der Sohn seines Vaters, wenn er keine Geschwister hat? |
| 13 | Nach Lukas 2 ordnete ein römischer Kaiser eine Volkszählung an. Deshalb reisten Maria und Josef in Josefs Heimatstadt. Wie hieß der Kaiser? | Augustus, Kaiser Augustus, Cäsar Augustus | Ein Monat trägt seinen Namen. |
| 14 | Wie geht die Reihe weiter? 2, 6, 12, 20, 30, ? | 42, zweiundvierzig | Die Abstände sind 4, 6, 8, 10. |
| 15 | Wer hütete nachts auf dem Feld und hörte als Erste die Botschaft der Engel? | Hirten, Hirte, Die Hirten, Schäfer | Sie hatten Schafe dabei. |
| 16 | Man hängt sie an Weihnachten in die Tür, und darunter küsst man sich. Welche Farbe haben ihre Beeren? | weiß, weiss | Es ist die Farbe von Schnee. |
| 17 | Welcher Buchstabe folgt? E, Z, D, V, F, S, ? | S, Sieben | Zähle auf Deutsch: eins, zwei, drei … |
| 18 | Bei mir tragen auch die Weibchen ein Geweih. In Lappland ziehe ich Schlitten. Welches Tier bin ich? | Rentier, Rentiere, Ren | Ich habe Hufe und lebe im hohen Norden. |
| 19 | Der Christstollen mit Rosinen und Puderzucker ist am berühmtesten aus welcher Stadt? | Dresden | Sie liegt an der Elbe und hat einen der ältesten Weihnachtsmärkte. |
| 20 | Er trat zu Maria in Nazareth und sagte: "Fürchte dich nicht." Wie hieß der Engel? | Gabriel, Erzengel Gabriel | Sein Name beginnt mit G. |
| 21 | Im Lied "The Twelve Days of Christmas" bekommt man am 1. Tag 1 Geschenk, am 2. Tag 2 + 1, am 3. Tag 3 + 2 + 1 und so weiter bis zum 12. Tag. Wie viele Geschenke sind es insgesamt? | 364 | Rechne die Summen der einzelnen Tage zusammen. |
| 22 | Welche Zahl kommt als Nächstes? 1, 11, 21, 1211, 111221, ? | 312211 | Lies die Zahl laut vor: "eine 1" ergibt 11. |
| 23 | Was kommt einmal in "Minute", zweimal in "Moment" und gar nicht in "Stunde" vor? | M, Der Buchstabe M, Buchstabe M | Schau auf die Buchstaben. |
| 24 | Ich komme nur einmal im Jahr und bringe Licht in die dunkelste Zeit. 23 Türchen haben dich zu mir geführt. Welche Nacht bin ich? | Heiligabend, Heiliger Abend, Heilige Nacht, Weihnachten | Auch "Heilige Nacht" oder "Weihnachten" gelten. |

Erklärungen (`loesung`) sind optional. Sinnvoll sind sie bei den Rechen- und Zahlenrätseln: Tür 2 (x = 1 + x/2, also x = 2), Tür 3 (Abstände 1, 2, 4, 8, also 33), Tür 5 (Ben 10, Anna 20, vor 5 Jahren 5 und 15), Tür 11 (kgV von 2 bis 6 ist 60, plus 1), Tür 14 (Abstände 4, 6, 8, 10, also 42), Tür 21 (Summe der Dreieckszahlen, 12·13·14/6 = 364), Tür 22 (Look-and-say: "drei 1, zwei 2, eine 1" ergibt 312211), Tür 23 und 8 (Wortspiele).

## Regeln für neue oder geänderte Rätsel

- Keine Frage enthält ihre eigene Antwort, kein Tipp verrät sie.
- Die Antworten sind eindeutig. Gibt es mehrere sinnvolle Schreibweisen, stehen sie in `antworten`.
- Dieser Kalender darf sich auf keinen Fall mit dem Kalender "24 Lichter" überschneiden, weder in der Antwort noch im Gedanken oder im Muster ("Ich habe X, aber kein Y"). Verbotene Antworten, die dort schon vorkommen: Landkarte, Atem, Schritte, Kerze, Alle (28 Tage), Stiefel, Handtuch, Pizza, Uhr, Buch, Schneeflocken, Dunkelheit, 24, Blumen, Flasche, Name, Paket, Schnecke, Tannenbaum, April, Wintersonnenwende, Kevin allein zu Haus, Geheimnis. Dazu kommen die Antworten des ersten Entwurfs: Kaffee, Klavier, Hand, Staffpark, Stirn, Wange, Reden, Snaps, Oktober, Eis, Witze, Lächeln, Kochen, Schatz, Juli, Paar, 1. Korinther, Hohelied, 365, Nähe, Liebe.
- Keine persönlichen Anspielungen. Der Kalender ist allgemein gehalten.
- Rechenrätsel immer selbst nachrechnen, Wissensfragen gegen eine Quelle prüfen.

## Testen

1. Lokal starten: `index.html` doppelt anklicken oder `python3 -m http.server 8000` im Projektordner, dann `http://localhost:8000/?preview=1`.
2. Mit dem Regler Daten durchspielen: 5. November (alles gesperrt), 1. Dezember (nur Türchen 1), 8. Dezember, 24. Dezember.
3. Prüfen: gesperrtes Türchen zeigt Hinweis und öffnet keine Karte. Falsche Antwort, Tipp nach dem ersten Fehlversuch, "Lösung verraten" nach dem dritten. Richtige Antwort in Kleinschreibung und mit Tippfehler (nur bei Antworten ab 6 Zeichen). `M`, `S` und Zahlen dürfen keinen Tippfehler vertragen. Zähler stimmt. Seite neu laden, Spielstand bleibt. Alle 24 gelöst ergibt "Alle 24 Rätsel gelöst".
4. Jede Antwort aus `antworten` einmal eintippen. Keine Antwort darf vom Raten ("ja", "nein", "Weihnachten") zufällig passen, außer bei Tür 24.
5. Handybreite (etwa 400 px) und die Browsereinstellung "weniger Bewegung" prüfen.
6. Ohne `?preview=1` testen, ob die echte Datumslogik greift.
7. Der Browser-Konsole darf nichts auffallen (keine Warnungen, kein Text "null" in der Seite).

## Veröffentlichen

GitHub Pages: neues Repository anlegen, Dateien hochladen, unter Settings, Pages den Branch `main` und `/ (root)` wählen. Die Seite ist danach unter `https://NAME.github.io/REPO/` erreichbar.

- Bei einem öffentlichen Repository kann jeder die Antworten im Quelltext lesen. Das ist für einen Rätselkalender unter Freunden in Ordnung.
- Die Datumssperre lässt sich im Browser umgehen. Das ist gewollt einfach gehalten.
- Wenn der Kalender nachträglich im Dezember gestartet wird, sind alle Türchen bis zum heutigen Tag sofort offen. Das ist erwartetes Verhalten.

## Offene Aufgaben

- [x] Projekt anlegen (`index.html`, `style.css`, `days.js`, `app.js`, Icons, README).
- [x] Die 24 Rätsel aus der Tabelle oben in `days.js` übernehmen, `loesung` bei den Rechenrätseln ergänzen.
- [ ] `name` und `von` setzen oder leer lassen.
- [ ] Testliste durchgehen, auf dem Handy prüfen.
- [ ] Veröffentlichen und den Link verschicken.

## Arbeitsweise

- Unklare Vorgaben vor der Umsetzung kurz klären, sonst direkt umsetzen.
- Betrifft eine Änderung mehrere Stellen einer Datei, die Datei komplett neu schreiben statt viele kleine Flicken zu setzen.
- Beim Ändern von Rätseln zuerst `days.js`, dann die Tabelle in dieser Datei anpassen, damit beide übereinstimmen.
