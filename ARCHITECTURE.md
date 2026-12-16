# Architektur von Apex Garage

[Projektregeln](AGENTS.md) · [Strecken](TRACK_GUIDE.md) · [Fahrzeuge](VEHICLE_GUIDE.md) · [Planung](ROADMAP.md)

Apex Garage läuft als eine HTML-Datei im Browser. JavaScript-Module teilen sich den aktuellen Spielzustand. Three.js zeichnet die 3D-Szenen mit WebGL 2, HTML und Canvas zeigen Menüs und Instrumente. Web Audio erzeugt den Ton. Das Spiel speichert lokal im Browser.

## Vom Quellcode zur laufenden Garage

1. [tools/build.cjs](tools/build.cjs) bündelt [src/main.js](src/main.js) mit esbuild für ES2020. Es setzt Skript, Schriften, Texturen, Modelle, Panoramen sowie die HTML- und CSS-Teile der Menüs in [src/ui.html](src/ui.html) ein. Jeder Platzhalter nach dem Muster `/*NAME*/` muss genau einmal vorkommen. Der Ersetzer erkennt ausschließlich Großbuchstaben von A bis Z.
2. [tools/pack.cjs](tools/pack.cjs) fasst bei Costa Sol, Passo Nero, Silver Valley und Red Canyon wiederholte, geeignete Geometrien in 155-m-Zellen als GPU-Instanzen zusammen. `model()` kodiert die GLB-Daten per XOR mit zwölf Byte Abstand, dann mit gzip und Base64. Binäre Panoramen erhalten nur gzip und Base64. [src/models.js](src/models.js) kehrt das mit `DecompressionStream` um. `unpack()` entfernt den gelesenen DOM-Knoten. Verwende deshalb den vorhandenen Ladevorgang erneut.
3. Das HTML wartet auf Schriften und Bilder. `main.js` liest den Spielstand und stellt die Setups her. `loadTrackside()` lädt zuerst die gemeinsamen Objekte aus `Trackside.glb`. Danach laden Garage, Händlerstudio, Küstenwelt, Fahrzeuge und gegebenenfalls die gewählte Strecke parallel.
4. `applyCourse()` aktiviert Welt und Physik, aktualisiert Lichtauswahl und Rekorde, bereitet das Feld vor und baut die Karte auf. Nach der Initialisierung setzt `main.js` das Signal `window.ready`. Bei einem Ladefehler zuerst den Text in `#loading` und die Browserkonsole prüfen.

**Direkteinstiege zum Prüfen** · [Händler mit Venom auf Silver Valley](https://shogimoto.github.io/ApexGarage/?probe=venom&strecke=silver) · [Fahrschule B1](https://shogimoto.github.io/ApexGarage/?lizenz=B1) · [Karriere](https://shogimoto.github.io/ApexGarage/?karriere)

`strecke` wird als Händler-Vorschau zusammen mit einer gültigen `probe` ausgewertet. Das öffnet den Händler. Mit **X** oder **T** startet die Probefahrt. Bei mehreren Parametern hat eine gültige Fahrzeugvorschau Vorrang vor Karriere und Fahrschule.

## Ablauf eines Frames

| Schritt | Zuständigkeit |
| --- | --- |
| Eingaben | `poll(dt)` in [main.js](src/main.js) liest Gamepad und Tastatur. [navigation.js](src/navigation.js) behandelt Richtungen, Wiederholung und Bildschirmwechsel. Dialoge und Menüs verarbeiten Eingaben vor der Fahrt. |
| Menü | [home.js](src/home.js), [dealer.js](src/dealer.js), [workshop.js](src/workshop.js), [school.js](src/school.js) und [careerMenu.js](src/careerMenu.js) steuern ihre Ansichten. Offene Menüs unterbrechen die Rennsimulation. |
| Zeitschritt | `frame()` begrenzt die verstrichene Zeit pro Frame auf 0,1 s. Bei laufender Fahrt ruft der Akkumulator `simulate(1/120)` auf. Fahrverhalten und Zeitmessung gehören in diese festen Schritte. |
| Simulation | [race.js](src/race.js) koordiniert Startampel, Fahrerfeld, Kontakte und Wertung. [physics.js](src/physics.js) berechnet mit `tick()` den Spielerwagen. `main.js` verarbeitet Ereignisse und Ergebnisse. |
| Darstellung | `draw()` aktualisiert 3D-Modelle, Kamera, Licht und Spiegel. [hud.js](src/hud.js) zeichnet Karte, Höhenprofil, Instrumente und Ergebnisse. Bei langsamen Frames verkleinert `main.js` das Pixelbudget. |
| Ton | [sound.js](src/sound.js) übergibt den aktuellen Motorzustand, die Kameraposition als Hörperspektive und die Tunneldaten an die Audiokette. |

`prepare()` setzt Feld und Zeit zurück. Im Rennen durchläuft `race.phase` die Zustände `grid → count → run → finish`. Der Spieler hat die Fahrer-ID 5 und startet auf Platz sechs. Die sieben Gegner erhalten aus Kurvenradius, Steigung, Kuppen und Grip ein Geschwindigkeitsprofil. `profile()` rechnet den Bremsweg über den Rundenschluss rückwärts. Die KI verwendet ein eigenes Bewegungsmodell.

`car.s` ist die Position auf der aktuellen Runde. `race.me.dist` zählt den vorzeichenbehafteten Fortschritt relativ zur Zeitmesslinie über mehrere Runden. `delta()` korrigiert den Sprung an der Naht. `checkpoint()` interpoliert den Überfahrtszeitpunkt. `postRace()` lässt die Gegner nach dem Zieleinlauf fertig fahren. Für eine Meisterschaft braucht die Auswertung die vollständige Reihenfolge.

## Wo die 3D-Bilder entstehen

| Bereich | Einstieg und Daten |
| --- | --- |
| Gemeinsame Szene | [scene.js](src/scene.js) bindet den Renderer aus [graphics.js](src/graphics.js) ein und konfiguriert die Schatten. [coupe.js](src/coupe.js) verwaltet Welten, Spielerwagen und Feld. `ensureWorld()` speichert den Ladevorgang je Strecke. `selectWorld()` schaltet Sichtbarkeit, aktive Route und Beleuchtung um. |
| Materialien | [lighting.js](src/lighting.js) verbindet Himmel, Licht, Tunnel und vorberechnete Panoramen. [pavement.js](src/pavement.js) und [traces.js](src/traces.js) teilen sich die Streckenkoordinaten. [architecture.js](src/architecture.js) behandelt Gebäudematerialien. |
| Reflexionen | Lack und Glas nutzen Panoramen entlang der Route. [mirrors.js](src/mirrors.js) rendert echte Rückansichten. [tokyo.js](src/tokyo.js) zeichnet für die nasse Straße eine eigene Spiegelansicht. Die Auflösung und Aktualisierung hängen vom Pixelbudget ab. |
| Wüste | [canyon.js](src/canyon.js) liest für das Hitzeflimmern die Farb- und Tiefentextur der Hauptkamera. Der Tiefenvergleich spart nahe Fahrzeuge aus. [drift.js](src/drift.js) berechnet für jedes Hinterrad den Versatz zur Straße und zeichnet ab 8,15 m Sandstaub. |
| Garage und Händler | [showroom.js](src/showroom.js) erstellt die Präsentationsmodelle und Vorschaubilder. [garage3d.js](src/garage3d.js) setzt das Auto in die Box, erzeugt ein Umgebungspanorama und spiegelt die Szene im Boden. [courseView.js](src/courseView.js) zeigt die echte Strecke aus drei Kamerapositionen. |

[graphics.js](src/graphics.js) zeichnet die Hauptansicht über `renderMain()`. MSAA verwendet die höchste gemeinsame Abtastrate von Farb- und Tiefenpuffern bis 4×. FXAA verwendet den Shader aus Three.js. Neo Tokyo glättet die Geometrie vor dem Leuchteffekt mit MSAA oder das fertige Bild mit FXAA. Spiegel und HTML-Anzeigen bleiben getrennt. Garage und Händler geben bereits Farben im sRGB-Farbraum aus.

[display.js](src/display.js) berechnet die Bildrate aus den Zeitstempeln von `requestAnimationFrame` für tatsächlich gezeichnete Fahrbilder. Die Messung dauert mindestens 500 ms und beginnt nach einer Pause neu. Startampel, Spiegelkameras und die festen Physikschritte zählen nicht mit.

## Motor und Akustik

[buildCar.js](src/buildCar.js) erstellt aus dem Serienprofil und den eingebauten Teilen ein Fahrzeug. [motor.js](src/motor.js) berechnet dafür ein stationäres Drehmomentkennfeld. Die Fahrphysik interpoliert daraus mit `torqueAt()` und berücksichtigt je nach Motor den aktuellen Ladedruck. Dadurch hängen Beschleunigung und Bremswirkung nicht von der Audioausgabe ab.

Für den Ton wird dieselbe `motor.js` zusätzlich als Quelltext in `#apex-engine` eingebettet. Nach einer Benutzereingabe lädt `sound.js` den Prozessor `apex-motor` als AudioWorklet. Bei fehlender Unterstützung läuft dieselbe `Engine` über einen ScriptProcessor. Halte den eingebetteten Modultext eigenständig. Ein neuer relativer Import würde im Blob der AudioWorklet-Umgebung keine Projektdatei finden.

`Chamber` berechnet die Zylinder- bzw. Kammerprozesse, `PipeNetwork` koppelt die Einlass- und Auslasskanäle, `Radiation` liefert das Stereosignal. [acoustics.js](src/acoustics.js) ergänzt Wand- und Deckenreflexionen sowie einen gefalteten Nachhall. Wind, Reifen und Startsignale sind separate Klangquellen.

## Spielstand und Wertung

Der Schlüssel im `localStorage` lautet `apex-costa-sol-v1`. Online- und Dateiversionen können verschiedene Speicherbereiche haben. Beim Testen ein eigenes Browserprofil verwenden und bestehende Nutzerdaten erhalten.

| Daten | Regeln beim Laden und Speichern |
| --- | --- |
| `vehicle`, `course`, `paints`, `cfg`, `stats` | `main.js` prüft bekannte IDs und Besitz, liest Optionen und berücksichtigt `steeringVersion`. `homeCourse`, `previewRoute` und `stripOrigin` schützen die gewählte Strecke bei temporären Wechseln. |
| `graphics` | `readGraphics()` akzeptiert `aa` mit `off`, `fxaa` oder `msaa` und `fps` als Wahrheitswert. Ältere Profile starten mit MSAA und ausgeschalteter Bildratenanzeige. Ohne MSAA wechselt die Vorgabe zu FXAA. |
| `workshop` | [tuning.js](src/tuning.js) liest Guthaben, Kaufmerkmale und je Auto `owned`, `setups` und `active`. `installBuild()` übernimmt das aktive Setup. |
| `times` und `tunedTimes` | Zeitfahrrekorde in Sekunden nach Strecke und Fahrzeug, getrennt für Serie und Tuning. Alte Küstenfelder wie `hillsBest` und `records` bleiben lesbar. Ein Zeitfahren nutzt `trial`. Bei einer Probefahrt verhindert zusätzlich `race.test` Rekorde und Prämien. |
| `licenses` | [licenses.js](src/licenses.js) bewertet ein geliehenes Serienauto und speichert Bestzeiten in ganzen Millisekunden. [trainingTrack.js](src/trainingTrack.js) stellt die Hütchen auf. `assess()` prüft Fahrzeugmitte, Tore, Strecke und Haltezone unabhängig vom dargestellten Kegel. |
| `career` | [career.js](src/career.js) validiert `results` und `series` nach Werkstatt und Lizenzen. Eine laufende Serie speichert `car`, `parts` und abgeschlossene `heats` samt Reihenfolge und Millisekunden. `finish()` wertet einen Eintritt nur einmal. |

### Karrierekalender erweitern

In [career.js](src/career.js) legt `tier()` den Abschlusspokal einer Stufe als `final` fest. Weitere Meisterschaften wie der V10-Westpokal sind unabhängig davon spielbar. Vier Sterne derselben Stufe öffnen ihre Pokale. Für den Aufstieg prüft `requirement()` den Abschlusspokal, sechs Sterne und die Lizenz. `readCareer()` liest in Kalenderreihenfolge. Ordne daher die Einzelrennen vor den zugehörigen Pokalen an. Behalte IDs und Laufreihenfolgen bestehender Serien bei. Garage und Kalender leiten die Höchstwerte für Sterne und Pokale aus den Veranstaltungen ab.

`withLoan(id)` erlaubt genau das angegebene Modell. Ohne Besitz bieten `choices()` und `validBuild()` ausschließlich den Serienzustand ohne Teile an. Ein eigener Wagen kann auch mit dem aktiven Setup starten. Ein laufender Pokal behält seinen gespeicherten Teilesatz, selbst wenn der Spieler das geliehene Modell zwischen den Läufen kauft und umbaut. Die Leihe ändert weder Kaufmerkmale noch Fahrzeugwahl.

Für einen Lauf kann `leg()` ein eigenes Titelbild und einen Fahrtipp erhalten. Die Bilder liegen als `assets/textures/career-<Name>.webp` vor und werden in [build.cjs](tools/build.cjs) eingebettet. [careerMenu.js](src/careerMenu.js) zeigt bei einer laufenden Serie den nächsten Lauf und die bisherige Gesamtwertung.

## Spielversion veröffentlichen

Bei einer Änderung am Spiel vom Projektstamm aus arbeiten. Die folgenden Schritte beschreiben die getrennten Aufgaben von Build, Paketierung und Veröffentlichung.

1. `npm test` und `npm run build` ausführen. `build/ApexGarage.html` offline öffnen. Geänderte Menüs, Fahrt, Ton, Controller und Neuladen prüfen.
2. Für die freizugebende Version `build/ApexGarage.html` nach `dist/ApexGarage.html` kopieren. [ApexGarage-CostaSol.zip](dist/ApexGarage-CostaSol.zip) mit genau einem Eintrag `ApexGarage.html` auf der obersten Ebene neu erstellen. Der historische Dateiname bezeichnet das gesamte Spiel. Änderungen an Blender-Szenen mit `python3 tools/pack_blender.py` in [ApexGarage-Blender.zip](dist/ApexGarage-Blender.zip) übernehmen.
3. ZIP-Inhalte prüfen, Downloadgrößen in der [README](README.md) aktualisieren und die beabsichtigten Dateien in [SHA256SUMS](SHA256SUMS) erfassen. Das Manifest umfasst `assets/`, `blender/`, `dist/`, `docs/audio/` und `docs/screenshots/`. Lokale Cache-Dateien und Blender-Sicherungen auslassen.
4. `npm run verify` ausführen. [verify.cjs](tools/verify.cjs) prüft die **aufgeführten** Dateien und vergleicht den frischen Build Byte für Byte mit `dist/ApexGarage.html`. Neue Dateien und die innere Struktur der ZIPs prüft es nicht automatisch. Vor dem Commit die tatsächliche Dateiliste und `git diff --cached --check` kontrollieren.
5. Die geprüften Quellen und Pakete auf `main` integrieren. Für die Browser-Veröffentlichung dieselbe HTML-Datei als `index.html` im Stamm von [gh-pages](https://github.com/shogimoto/ApexGarage/tree/gh-pages) übernehmen, `.nojekyll` erhalten und diesen Branch aktualisieren. Nach dem Pages-Build die [Live-Datei](https://shogimoto.github.io/ApexGarage/) mit `dist/ApexGarage.html` vergleichen und den geänderten Spielweg online prüfen.

### Befehle für die Pakete

Nach der Freigabe des lokalen Builds lassen sich HTML und Spiel-ZIP unter Linux so ersetzen und kontrollieren. Die beiden Prüfungen vergleichen sowohl den Eintragsnamen als auch die entpackten Bytes.

```sh
cp build/ApexGarage.html dist/ApexGarage.html
python3 -m zipfile -c dist/ApexGarage-CostaSol.zip dist/ApexGarage.html
python3 - <<'PY'
from pathlib import Path
from zipfile import ZipFile

with ZipFile('dist/ApexGarage-CostaSol.zip') as archive:
    assert archive.namelist() == ['ApexGarage.html']
    assert archive.read('ApexGarage.html') == Path('dist/ApexGarage.html').read_bytes()
PY
```

Nach dem Aktualisieren der betroffenen Archive neue und entfernte Dateien gezielt mit Git vormerken. Der nächste Befehl nimmt die Pfade aus dem Git-Index und berechnet die Prüfsummen aus dem Arbeitsverzeichnis. Prüfe deshalb zuerst die Dateiliste und die lokalen Änderungen. Mit GNU Coreutils ergibt sich die bestehende Sortierung des Manifests.

```sh
git ls-files -z -- assets blender dist docs/audio docs/screenshots |
  LC_ALL=C sort -z | xargs -0 sha256sum > build/SHA256SUMS
diff -u SHA256SUMS build/SHA256SUMS
```

`diff` meldet bei beabsichtigten Änderungen den Status 1. Übernimm nach Prüfung der Unterschiede die neue Liste mit `cp build/SHA256SUMS SHA256SUMS`. Führe anschließend `npm run verify` aus und nimm das Manifest zusammen mit den zugehörigen Dateien in den Commit auf.
