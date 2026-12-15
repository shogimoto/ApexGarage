# APEX GARAGE · Costa Sol

**[Jetzt im Browser spielen →](https://shogimoto.github.io/ApexGarage/)**

Öffne den Link in einem aktuellen Browser mit WebGL 2. Mit **W** oder **RT** startest du das Rennen. Mit **H** oder **RB** öffnest du den Fahrzeughändler. Online- und Offline-Version speichern Einstellungen und Bestzeiten getrennt.

## Offline spielen

[**Spiel herunterladen · ZIP (9,73 MiB)**](https://github.com/shogimoto/ApexGarage/raw/refs/heads/main/dist/ApexGarage-CostaSol.zip) · [Einzelne HTML-Datei](https://github.com/shogimoto/ApexGarage/raw/refs/heads/main/dist/ApexGarage.html) · [Bilder der Strecke](docs/screenshots/)

Entpacke die ZIP und öffne `ApexGarage.html` in einem aktuellen Browser mit WebGL 2, etwa Chrome oder Edge. Das Spiel läuft offline. Fahrzeuge, Strecke, Texturen, Schriften und Motorsimulation sind in der HTML-Datei enthalten.

![Probefahrt im Orsini 500 R auf der Startgeraden von Costa Sol](docs/screenshots/CostaSol-Testfahrt.jpg)

## Die erste Runde

Du startest gegen sieben KI-Fahrer. In den Rennoptionen kannst du eine, drei oder fünf Runden und die KI-Stärke wählen. Über das Pausenmenü erreichst du das Zeitfahren, die Lenkempfindlichkeit und die Einstellungen für Licht und Rückspiegel.

Für eine freie Probefahrt öffnest du in der Startaufstellung den **Händler**. Die Probefahrt verändert weder deine Auswahl noch deine Bestzeit. Mit **Auswählen** übernimmst du das Auto für Rennen und Zeitfahren.

| Modell | Motor | Leistung | Drehmoment | Masse |
| --- | --- | ---: | ---: | ---: |
| Velora GT-S | 3,5 l V6 | 319 PS | 348 Nm | 1.340 kg |
| Orsini 500 R | 5,0 l V8 | 480 PS | 516 Nm | 1.540 kg |

![Fahrzeughändler mit beiden Modellen und drehbarer Vorschau](docs/screenshots/CostaSol-Haendler.jpg)

## Steuerung

Verbinde den Xbox-Controller und drücke eine Taste, während das Spiel im Vordergrund ist.

| Aktion | Tastatur oder Maus | Xbox |
| --- | --- | --- |
| Händler öffnen | H | RB |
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

Die Fahrzeugwahl, die Optionen und die Bestzeiten pro Auto liegen im lokalen Browserspeicher. Wenn du bereits gespielt hast, behalte das Browserprofil und möglichst den Dateipfad bei. Je nach Browser kann ein neuer Speicherort einen eigenen Spielstand bekommen.

## Aus dem Quellcode bauen

Zum Spielen reicht die fertige Datei unter [dist](dist/). Für die Entwicklung wurde Node.js 24.22.3 mit npm 11.19.1 verwendet. Die Befehle laufen im Stammverzeichnis des Projekts.

```sh
npm ci
npm test
npm run build
npm run verify
```

- `npm test` prüft beide Motorprofile, das Audiosignal, die Beschleunigung, die Startampel, die Rennwertung und die Rundenzählung nach dem Zurücksetzen.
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
| [blender](blender/) | Bearbeitbare Szene mit Strecke und Velora sowie das separate Orsini-Modell |
| [tools](tools/) | Modellaufbereitung, HTML-Build und Integritätsprüfung |
| [tests](tests/) | Automatisierte Fahr- und Motortests |
| [licenses](licenses/) | Lizenztexte für Three.js, Barlow und Barlow Condensed |

Der Build verarbeitet die GLB-Dateien in `assets/models/`. Änderungen an den Blender-Dateien müssen vor einem neuen Build in die Spielmodelle exportiert werden. Die Rückspiegel verwenden eigene Kameras. Die vorberechneten Panoramen in `assets/probes.bin` dienen den Reflexionen auf Lack und Glas.
