# APEX GARAGE · Costa Sol

**[Jetzt im Browser spielen →](https://shogimoto.github.io/ApexGarage/)**

Du startest in **Box 01** mit deinem zuletzt gewählten Fahrzeug. Verbinde den Xbox-Controller per Bluetooth oder USB und drücke eine Taste, bis „Xbox verbunden“ erscheint. Wähle **Rennen** mit **A**. In der Startaufstellung öffnet **X** die Rennoptionen, mit **A** oder **RT** startest du das Rennen. Auf der Tastatur bestätigst du mit **Enter**.

![Hauptmenü in der Garage von Costa Sol mit dem Velora GT-S und Xbox-Steuerung](docs/screenshots/CostaSol-Garage.jpg)

## Stufe 3 · Garage

Beide Sportcoupés stehen frei zur Verfügung. Mit **LB** und **RB** wechselst du im Hauptmenü direkt dein aktives Auto. Unter **Meine Fahrzeuge** kannst du die technischen Daten vergleichen, bevor du mit **A** bestätigst oder mit **B** abbrichst. Beim **Fahrzeughändler** startet **X** eine unverbindliche Testfahrt.

Die **Werkstatt** bietet für jedes Modell den Werkslack und fünf weitere Farben. Mit **A** speicherst du den gewählten Lack auch für die Strecke. **B** verwirft die Vorschau. Im **Fahrerprofil** stehen deine bisherigen Bestzeiten aus dem Zeitfahren. Ab dieser Version zählt das Spiel auch abgeschlossene Rennen, Siege und Podestplätze. Über **Einstellungen** erreichst du unter anderem Lenkempfindlichkeit, Licht, Spiegel und Motorlautstärke.

| In der Garage | Xbox | Tastatur oder Maus |
| --- | --- | --- |
| Menüpunkt wählen | Linker Stick oder Steuerkreuz ↑ ↓ | ↑ ↓ oder W / S |
| Bestätigen, zurück | A, B | Enter, Esc |
| Fahrzeug oder Lack wechseln | LB / RB oder ← → | Q / E oder ← → |
| Fahrzeugdaten anzeigen | X | Meine Fahrzeuge |
| Freie Ansicht ein- oder ausblenden | Y | F oder Symbol rechts oben |
| Kamera um das Auto bewegen | Rechter Stick | Ziehen |
| Heraus- oder heranzoomen | LT / RT | Mausrad |
| Kamera zurücksetzen | Rechten Stick drücken | R oder Doppelklick |
| Einstellungen direkt öffnen | Menü | P |

## Offline spielen

[**Spiel herunterladen · ZIP (9,80 MiB)**](https://github.com/shogimoto/ApexGarage/raw/refs/heads/main/dist/ApexGarage-CostaSol.zip) · [Einzelne HTML-Datei](https://github.com/shogimoto/ApexGarage/raw/refs/heads/main/dist/ApexGarage.html) · [Bilder der Strecke](docs/screenshots/)

Entpacke die ZIP und öffne `ApexGarage.html` in einem aktuellen Browser mit WebGL 2, etwa Chrome oder Edge. Das Spiel läuft offline. Garage, Fahrzeuge, Strecke, Texturen, Schriften und Motorsimulation sind in der HTML-Datei enthalten.

![Probefahrt im Orsini 500 R auf der Startgeraden von Costa Sol](docs/screenshots/CostaSol-Testfahrt.jpg)

## Die erste Runde

Du startest gegen sieben KI-Fahrer. In den Rennoptionen kannst du eine, drei oder fünf Runden und die KI-Stärke wählen. Über das Pausenmenü erreichst du das Zeitfahren, die Lenkempfindlichkeit und die Einstellungen für Licht und Rückspiegel.

Für eine freie Probefahrt öffnest du den **Händler** in der Garage oder in der Startaufstellung. Die Probefahrt verändert weder deine Auswahl noch deine Bestzeit. Mit **Auswählen** übernimmst du das Auto für Rennen und Zeitfahren.

| Modell | Motor | Leistung | Drehmoment | Masse |
| --- | --- | ---: | ---: | ---: |
| Velora GT-S | 3,5 l V6 | 319 PS | 348 Nm | 1.340 kg |
| Orsini 500 R | 5,0 l V8 | 480 PS | 516 Nm | 1.540 kg |

![Fahrzeughändler mit beiden Modellen und drehbarer Vorschau](docs/screenshots/CostaSol-Haendler.jpg)

## Steuerung auf der Strecke und beim Händler

In der Startaufstellung kommst du mit **B** oder **Esc** zurück in die Garage. Während der Fahrt öffnest du das Pausenmenü und wählst **Zur Garage**. Im Pausenmenü bewegst du dich mit dem linken Stick oder dem Steuerkreuz, änderst Werte mit links und rechts und bestätigst mit A.

| Aktion | Tastatur oder Maus | Xbox |
| --- | --- | --- |
| Rennoptionen in der Startaufstellung | P | X |
| Händler in der Startaufstellung öffnen | H | RB |
| Modell wechseln | ← / → | Steuerkreuz links / rechts |
| Modell drehen | Ziehen oder A / D | Rechter Stick |
| Testfahrt starten | T | X |
| Zurück zum Händler | H | B |
| Fahrzeug auswählen | Eingabe | A |
| Beschleunigen | W / ↑ | RT |
| Bremsen, im Stand für Rückwärtsfahrt halten | S / ↓ | LT |
| Lenken | A / D oder ← / → | Linker Stick |
| Handbremse | Leertaste | A |
| Kamera wechseln | C | Y |
| Zurückblicken | V | LB |
| Auf die Strecke zurücksetzen | R | X |
| Pause und Optionen | Esc oder P | Menü |
| Ton umschalten | M | View |

Fahrzeugwahl, Lack, Optionen, Rennstatistik und Bestzeiten liegen im lokalen Browserspeicher. Online- und Offline-Version speichern diese Daten getrennt. Wenn du bereits gespielt hast, behalte das Browserprofil und möglichst den Dateipfad bei. Je nach Browser kann ein neuer Speicherort einen eigenen Spielstand bekommen.

## Aus dem Quellcode bauen

Zum Spielen reicht die fertige Datei unter [dist](dist/). Für die Entwicklung wurde Node.js 24.22.3 mit npm 11.19.1 verwendet. Die Befehle laufen im Stammverzeichnis des Projekts.

```sh
npm ci
npm test
npm run build
npm run verify
```

- `npm test` prüft die Menüeingaben, beide Motorprofile, das Audiosignal, die Beschleunigung, die Startampel, die Rennwertung und die Rundenzählung nach dem Zurücksetzen.
- `npm run build` erzeugt `build/ApexGarage.html`. Die verteilten Dateien in `dist/` bleiben dabei unverändert.
- `npm run verify` prüft [SHA256SUMS](SHA256SUMS) und vergleicht einen frischen Build mit der ausgelieferten HTML-Datei. Für einen bytegenauen Vergleich ist die in [.nvmrc](.nvmrc) angegebene Node-Version vorgesehen.

## GitHub Pages

GitHub Pages veröffentlicht den Stammordner des Branches [`gh-pages`](https://github.com/shogimoto/ApexGarage/tree/gh-pages). Für eine neue Spielversion kopierst du die geprüfte `dist/ApexGarage.html` als `index.html` in diesen Branch und pushst die Änderung. Die Datei `.nojekyll` bleibt dort liegen. Änderungen auf `main` allein aktualisieren die Live-Version nicht.

## Projektstruktur

| Pfad | Inhalt |
| --- | --- |
| [src](src/) | Spiellogik, Benutzeroberfläche, Händler, Fahrphysik und WebGL-Darstellung |
| [src/motor.js](src/motor.js) | Eigenständige Motorsimulation und Motorprofile für V6 und V8 |
| [assets](assets/) | GLB-Modelle, Texturen und vorberechnete Umgebungsreflexionen |
| [blender](blender/) | Bearbeitbare Szenen für Garage, Strecke mit Velora und Orsini |
| [tools](tools/) | Modellaufbereitung, HTML-Build und Integritätsprüfung |
| [tests](tests/) | Automatisierte Fahr-, Motor- und Steuerungstests |
| [licenses](licenses/) | Lizenztexte für Three.js, Barlow und Barlow Condensed |

Der Build verarbeitet die GLB-Dateien in `assets/models/`. Änderungen an den Blender-Dateien müssen vor einem neuen Build in die Spielmodelle exportiert werden. Die Rückspiegel verwenden eigene Kameras. Die vorberechneten Panoramen in `assets/probes.bin` dienen den Reflexionen auf Lack und Glas.

### Garage in Blender bearbeiten

[Garage.blend](blender/Garage.blend) enthält die Box, die Werkstatteinrichtung und die Leuchten. Das Spiel setzt die separat gespeicherten Autos zur Laufzeit ein. Exportiere nach Änderungen die Geometrie mit den vorhandenen Materialnamen als `assets/models/Garage.glb` und starte `npm run build`.

[garage.py](blender/garage.py) erzeugt die ursprüngliche Szene mit Blender 4.3.2 neu. Der Befehl `blender -b --factory-startup --python-exit-code 1 -P blender/garage.py` überschreibt die beiden Garagendateien. Sichere eigene Änderungen vorher. Für die Beschriftung nutzt das Skript unter Linux DejaVu Sans Bold, sofern installiert.

Die Fahrzeugkamera lässt sich um 360 Grad drehen. Der Boden spiegelt die aktuelle Szene über eine zweite Kamera. Für Lack und Glas erzeugt das Spiel beim Laden ein Umgebungspanorama aus der Garage. Bei ruhender Kamera muss die Ansicht nur nach Änderungen neu gezeichnet werden.
