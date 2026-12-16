# Fahrzeuge, Motoren und Tuning integrieren

[Projektregeln](AGENTS.md) · [Architektur](ARCHITECTURE.md) · [Strecken](TRACK_GUIDE.md) · [Planung](ROADMAP.md)

Ein Fahrzeug hat eine dauerhafte Spiel-ID, ein Motorprofil, eine Fahrwerksdefinition, ein Blender-Modell und einen Werkstattzustand. Verwende dieselbe ID in Physik, Kauf, Tuning, Händler, Lackierung, Rekorden und Tests. Groß- und Kleinschreibung der Modellnamen bleibt beim Export wichtig.

## Vorlagen und Serienwerte

Die Spalten für Leistung und Drehmoment stammen aus den Serienkennfeldern von [buildCar.js](src/buildCar.js). Der Begrenzer gehört zum Profil in [motor.js](src/motor.js). Die Knoten in `assets/models/<Name>.glb` tragen den angegebenen Wurzelnamen.

| ID | Modell und Blender-Szene | Wurzel / Lack | PS / Nm | Begrenzer in U/min | Besonderheit |
| --- | --- | --- | ---: | ---: | --- |
| `velora` | [Velora GT-S](blender/Velora-GT-S.blend) | `Velora` / `Vermilion` | 319 / 348 | 7.680 | Startauto, V6. Die KI nutzt die Vorlage aus Costa Sol. |
| `orsini` | [Orsini 500 R](blender/Orsini-500R.blend) | `Orsini` / `Azzurro` | 480 / 516 | 7.350 | Startauto, 5,0-l-V8 |
| `kairo` | [Kairo R34-X](blender/Kairo-R34-X.blend) | `Kairo` / `Indigo` | 320 / 338 | 7.740 | R6, Biturbo, variabler Allradantrieb |
| `falken` | [Falken S92](blender/Falken-S92.blend) | `Falken` / `Solar` | 425 / 396 | 8.400 | V8 mit 50 % Vorderachslast |
| `briston` | [Briston Seven](blender/Briston-Seven.blend) | `Briston` / `Jade` | 221 / 202 | 8.600 | Offene Radaufhängung und Cockpit |
| `akari` | [Akari RX-8R](blender/Akari-RX-8R.blend) | `Akari` / `Kurenai` | 290 / 222 | 9.500 | Zwei Rotoren, zusätzlicher Lenkwinkel beim Gegenlenken |
| `veloce` | [Scuderia Veloce](blender/Scuderia-Veloce.blend) | `Veloce` / `Giallo` | 633 / 540 | 9.200 | Mittelmotor, V10 und aktive Aerodynamik |
| `venom` | [Detroit Venom](blender/Detroit-Venom.blend) | `Venom` / `Plum` | 876 / 1.020 | 6.600 | Kompressor-V8 und dreistufige Traktionskontrolle |
| `luma` | [Luma E](blender/Luma-E.blend) | `Luma` / `Mint` | 136 / 245 | 10.000 | Elektromotor, Frontantrieb, feste Übersetzung |

### Elektroantrieb im Entwicklungsbuild

[Generator](blender/luma.py) · [GLB](assets/models/Luma.glb) · Händler über `?probe=luma`. Das Profil `electric` verwendet ein strom- und leistungsbegrenztes Kennfeld mit negativem Schubmoment. Die Fahrphysik bindet die Motordrehzahl direkt an die Räder. `fwd` leitet die Zugkraft an die Vorderachse und schließt Heckantriebsrennen aus. `ReductionGear` bildet die Gehäuseantwort auf die Zahneingriffe ab. Das Modell benötigt keine Zylinder oder Abgasrohre.

`lumaPurchased` ist bei alten Spielständen zunächst falsch. Die 15 Teile nutzen vorhandene Einbauplätze und Radmodelle. `ecu` bezeichnet hier den Sport-Inverter. Zum Export nur `blender -b --factory-startup --python-exit-code 1 -P blender/luma.py` ausführen.

## 1. Motor und Fahrwerk festlegen

1. Ergänze ein exportiertes Profil in [motor.js](src/motor.js). Für einen Saugmotor eignet sich `falken` als Einstieg. `validate()` prüft unter anderem die Zündfolge `order`, Zylinderbänke `banks` und Anzahl der Leitungen. Jede Einheit von 1 bis N muss in der Zündfolge und genau einer Bank vorkommen. Für jede Bank gibt es ein `bankPipes`-Element.
2. Beachte die Einheiten. `boreMM`, `strokeMM`, `rodMM`, `headersMM` und `inletRunnerMM` sind Millimeter. Die Längenlisten sind nach Zylinder-ID minus eins indiziert. `Duct` erwartet dagegen `[Länge in m, Durchmesser in m, Temperatur in K, Dämpfung]`. Explizite `firingDegrees` steigen bei einem Viertakter innerhalb von 720° an. Beim Wankel sind die Rotorversätze auf 360° bezogen und eine Kammer durchläuft ihren Zyklus in 1.080°.
3. Trage das Profil in `stock` in [physics.js](src/physics.js) ein. `mass` ist die Masse in kg, `radius` der dynamische Radradius in m. `front` und `rear` sind die Abstände des Schwerpunkts zu den Achsen. Die Summe ist der Radstand. `load` beschreibt den statischen Vorderachsanteil. `halfWidth` und `halfLength` beeinflussen den Kontakt zur Streckenbegrenzung.
4. `gears[0]` liefert die Übersetzung für die Rückwärtsfahrt. Die Vorwärtsgänge beginnen bei Index 1. Stimme `final`, `up`, `down`, `launch`, `engine.limit` und gegebenenfalls `revCeiling` aufeinander ab. Prüfe Start, Schalten und Schubbetrieb in der Simulation.
5. [buildCar.js](src/buildCar.js) erstellt pro Motor- und Teilekombination ein Kennfeld. `makeTorqueMap()` tastet in 600-U/min-Schritten fünf Lastpunkte ab. `measure()` sucht die Spitzenwerte in 10-U/min-Schritten. Ändere das Profil oder die Berechnung, wenn die Messwerte unplausibel sind. Händler und Werkstatt beziehen ihre Angaben aus dem berechneten Fahrzeug.

**Sonderfälle gemeinsam mit der Laufzeit prüfen**

- Der Kairo verwendet `twins` und `TwinTurbo` für die Aufladung sowie `awd` für die Kraftverteilung. Beim Venom berechnet `Supercharger` den Druckaufbau aus dem Profil `blower`. Riemenverluste sind im Kennfeld berücksichtigt. `tick()` korrigiert sie für den tatsächlichen Druck.
- [traction.js](src/traction.js) regelt beim Venom den Hinterradschlupf. `cfg.tractionMode` wählt Straße, Sport oder Aus. `cfg.assist` bleibt separat. `car.gas` beschreibt die Eingabe, `car.inlet` die geregelte Gasstellung für Motorsimulation und Klappen.
- [aero.js](src/aero.js) bewegt die Flächen des Veloce und berechnet deren Kräfte. [roadster.js](src/roadster.js) steuert beim Briston Radaufhängung, Instrumente und Cockpitkamera. [drift.js](src/drift.js) zeichnet Rauch bzw. Gischt. Die dafür verwendeten Fahrwerte entstehen in der Physik.

## 2. Modell und Drehpunkte in Blender

[car_mesh.py](blender/car_mesh.py) enthält wiederverwendbare Modellierfunktionen. Die Fahrzeuge sind in Metern modelliert. Blender verwendet +Y als Fahrtrichtung und +Z als Höhe. Nach dem GLB-Export mit `export_yup=True` fährt das Modell in Three.js entlang −Z. Für eine geschlossene Karosserie zeigen [falken.py](blender/falken.py) und [venom.py](blender/venom.py) zwei vollständige Beispiele.

```text
Venom
├── Coachwork
│   ├── Canopy
│   ├── DeckSpoiler
│   ├── DrivePulley
│   └── IntakePlates
├── WheelFL
├── WheelFR
├── WheelRL
└── WheelRR
```

Der Ausschnitt zeigt die für die Integration wichtigen Knoten des Venom. [coupe.js](src/coupe.js) sucht `Coachwork` und die vier Radgruppen. Lege die Ursprünge der Räder in die Radmitten. Ihre Höhe wird für die Rollbewegung verwendet. Die Vorderräder lenken um die lokale Y-Achse und alle Räder drehen um X. Die Karosserie bewegt sich bei Wanken, Nicken und Tieferlegung relativ zu den Rädern.

- [mirrors.js](src/mirrors.js) sucht die Spiegelflächen in `Canopy` anhand des Materials `Polished`. Reserviere dort ein gemeinsames Teil für die beiden Gläser. Passe Kamerapositionen und `lensBox` an die realen Spiegel an.
- [trim.js](src/trim.js) blendet `DeckSpoiler` beim Flügelwechsel aus. Der Orsini hat keinen separaten Serienflügel. Beim Veloce sitzt der Flügel unter `WingPivot`. Für den Venom folgen `DrivePulley` und `IntakePlates` der Kompressordrehzahl und Gasstellung.
- Bei den Rädern erkennt `makeTrim()` Serienfelgen über `Polished`, `Champagne` oder `Titanium`, Reifen über `Rubber` bzw. `Blackout` und die Bremsen unter anderem über `Gunmetal`. Bremssättel folgen der Lenkung und dürfen sich nicht mit der Felge drehen.

### Beispiel für die Erzeugung

Die folgenden Befehle erzeugen jeweils die zugehörigen Quellen und Exporte neu. Sie überschreiben die betroffenen Dateien. Verwende bei einem neuen Auto eigene Dateinamen und führe nur die benötigten Schritte aus.

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/venom.py
blender -b --factory-startup --python-exit-code 1 -P blender/fitments.py -- --kits-only
blender -b --factory-startup --python-exit-code 1 -P blender/tuning.py -- --venom
```

Der erste Schritt erzeugt [Detroit-Venom.blend](blender/Detroit-Venom.blend) und [Venom.glb](assets/models/Venom.glb). Der zweite erneuert die gemeinsame Bibliothek der montierten Teile. Ohne `--kits-only` erzeugt der Generator zusätzlich den Velora aus Costa Sol. Der dritte Schritt erzeugt [Venom-Teile.blend](blender/Venom-Teile.blend) und die [Werkstattbilder](assets/textures/venom.webp).

## 3. Fahrzeug im Spiel verfügbar machen

| Stelle | Erforderliche Änderung |
| --- | --- |
| [tools/build.cjs](tools/build.cjs) und [src/ui.html](src/ui.html) | Modell mit `model(read(...))` einbetten, passenden Datenblock anlegen und einen `.choice`-Button mit `data-car`, Canvas und Namen ergänzen. Reihenfolge mit `vehicles` abgleichen. |
| [src/coupe.js](src/coupe.js) | In `loadBlender()` Modell laden, der gemeinsamen Verarbeitung hinzufügen und mit `register(wurzel,id)` registrieren. Lack in `materials` und `bodyFinish` ergänzen. Sonderteile vor der ersten Animation auflösen. |
| [src/showroom.js](src/showroom.js), [src/home.js](src/home.js), [src/garage3d.js](src/garage3d.js) | Lack unter `finishes` und die Werksfarbe in `colourOf()` eintragen. Vorschaubild, Drehteller, Box, Bodenreflexion und Kameraabstand aus allen Richtungen prüfen. |
| [src/dealer.js](src/dealer.js) und [src/main.js](src/main.js) | Fahrzeugklasse, Preis und mögliche Sonderaktionen prüfen. `drive()` verbindet `useVehicle()`, `switchCar()` und `motorChanged()`. Der Wechsel muss Physik, Modell und hörbares Motorprofil gemeinsam umstellen. |
| [src/tuning.js](src/tuning.js) | Für ein kaufbares Auto einen positiven ganzzahligen Preis in `stock` und ein eigenes Merkmal in `purchaseFlags` eintragen. `readWorkshop()` baut die Fahrzeugfächer aus den zwei Startautos und dieser Map auf. Ein zusätzliches freies Startauto braucht dort ebenfalls ein Fach. |
| [src/career.js](src/career.js) | `eligible()` und `choices()` für Serie, Tuning, Gewicht, Leistung und Antrieb prüfen. Die bestehende V8-Regel listet `orsini` und `falken` explizit auf. Der Venom ist damit aktuell bei B3 und I3 ausgeschlossen. |
| [src/ui.html](src/ui.html) und [src/garage.css](src/garage.css) | Mit vollständig gefüllter Garage die Händlerleiste und das Fahrerprofil auch im Hochformat und auf kleinen Bildschirmen prüfen. |

## 4. Werkstatt und Tests

Für Verbrenner stellt `catalogue(id)` 30 Teile in sechs Gruppen bereit. `slot` steuert, welche Teile einander ersetzen. Die drei Setups A, B und C teilen das Lager eines Autos. `previewBuild(id, ids)` berechnet eine Vorschau, `changeSetup()` verbucht den Kauf oder Wechsel und `installBuild()` übernimmt das Setup. Erhalte bestehende Teile-IDs. Beim Venom bezeichnet `turbo` die kleinere Kompressor-Riemenscheibe.

[fitments.py](blender/fitments.py) benötigt die Maße der Anbauteile und die Endrohrpositionen. Erhalte beim Export die Eigenschaften `vehicle` und `slot` mit `export_extras=True`. Gemeinsame Radteile verwenden `vehicle = 'hub'`. [tuning.py](blender/tuning.py) liefert die separaten Teilebilder. Stimme neue Bildpositionen, Kennzahlen und Texte mit [workshop.js](src/workshop.js) und [ui.html](src/ui.html) ab.

- [ ] [Fahrtests](tests/driving.test.cjs) um Motorprofil, Beschleunigung, Audio und das neue Fahrzeug in der Streckenschleife ergänzen. Den typischen Lastwechsel oder Sonderantrieb gezielt testen.
- [ ] [Modelltests](tests/models.test.cjs) um GLB und Blender-Szene erweitern. Radstände, Lenkpunkte, montierte Teile und Rückkehr zur Serie prüfen.
- [ ] [Werkstatttests](tests/tuning.test.cjs) für Kauf, bereits vorhandene Spielstände, getrennte Setups und wirksame Teile ausführen. [Karrieretests](tests/career.test.cjs) bei veränderter Zulassung ergänzen.
- [ ] `npm test` und `npm run build` ausführen. Über `?probe=venom&strecke=silver` mit der passenden ID Händler, kostenlose Fahrt und Rückkehr prüfen. Danach Kauf bestätigen, Setup wechseln, neu laden und mit Tastatur sowie Xbox-Eingaben fahren. Die [Veröffentlichung](ARCHITECTURE.md#spielversion-veröffentlichen) umfasst auch die Blender-Quellen.
