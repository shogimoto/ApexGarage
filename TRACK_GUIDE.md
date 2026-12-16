# Eine Strecke für Apex Garage bauen

[Projektregeln](AGENTS.md) · [Architektur](ARCHITECTURE.md) · [Stand und Planung](ROADMAP.md)

**Beginne mit der fahrbaren Linie in [src/physics.js](src/physics.js).** Das Spiel berechnet daraus Position, Steigung, Grip an Kuppen, KI-Bremspunkte, Rundenfortschritt und Karten. Blender liest dieselben Stützpunkte. Eine Verschiebung der Fahrbahn allein in Blender würde die sichtbare Straße von der Simulation trennen.

Als durchgängiges Beispiel dient **Silver Valley**. Für eine weitere Strecke werden unten die Platzhalter `beispiel` und `Beispielring` verwendet.

## 1. Referenz auswählen

| Kurs und ID | Länge gerundet | Höhe `rise` | Geeignete Vorlage |
| --- | ---: | ---: | --- |
| Costa Sol · `costa` | 2.529 m | 50 m | [Basisszene](blender/CostaSol.blend) mit Galerie und KI-Vorlage. Wird direkt in [coupe.js](src/coupe.js) geladen. |
| Passo Nero · `nero` | 4.234 m | 145 m | [Blender](blender/passo_nero.py) und [Alpenmaterialien](src/alpine.js) für zwei Tunnel, Kehren und Viadukt |
| Neo Tokyo · `tokyo` | 3.793 m | 28 m | [Blender](blender/neo_tokyo.py) und [Stadtdarstellung](src/tokyo.js) für Nacht, nasse Straße, Schilder und Minato-Tunnel |
| Silver Valley · `silver` | 5.774 m | 94 m | [Blender](blender/silver_valley.py) und [Landschaft](src/silver.js) für eine nachgeladene Tagesstrecke mit Brücke und Tunnel |
| Red Canyon · `canyon` | 4.800 m | 95 m | [Blender](blender/red_canyon.py) und [Wüstenmaterialien](src/canyon.js) für offene Felstore, Hitzeflimmern und Sand am Straßenrand |
| Schwarzwaldring · `wald` | 6.800 m | 185 m | [Blender](blender/schwarzwaldring.py) und [Wald](src/forest.js) für Kuppen, Bodenwellen und Frühnebel |

`vmax` ist eine gesonderte, fortlaufend versetzte Gerade für den Veloce. Sie liegt als `runway` außerhalb von `courses`. Sie hat keine Rennrunden und keinen Platz in der Streckenauswahl. Costa Sol bleibt am Anfang von `courses`, da `loadBlender()` seine Panoramen an `courses[0]` bindet.

## 2. Layout, Höhe und Startbereich

Ergänze in `courses` einen Aufruf von `layout(info, plan, hills, surface)`. Verwende eine dauerhafte, eindeutige ID. Sie wird auch Teil der gespeicherten Bestzeiten.

- **`info`** enthält `id`, `name`, `region`, `rise` und `tunnels`. Verwende für einen offenen Kurs `tunnels: []`. Optional steuern `grip` und `wet` die Fahrbedingungen. `straightSpeed` ist die Grundgeschwindigkeit der KI auf Geraden in m/s vor Anwendung der Fahrerstärke.
- **`plan`** enthält in Fahrtrichtung geordnete Paare `[x, z]` in Metern. Die geschlossene Catmull-Rom-Kurve verbindet letzten und ersten Punkt selbst. Die bisherigen Kurse starten bei `[0, 0]` und führen zunächst in Richtung −Z. Positive Querabstände `d` liegen rechts.
- **`hills`** enthält `[Planstrecke in m, Höhe in m, Rampenlänge in m]`. Der erste Eintrag markiert das Ende des flachen Anfangs. Wähle aufsteigende Distanzen und lasse für die folgenden Übergänge ausreichend Platz für beide Rampen. Das Profil sollte vor der Naht wieder flach bei Höhe null ankommen. [hud.js](src/hud.js) teilt beim Zeichnen durch `rise`. Ein völlig flacher Kurs braucht dort einen Schutz vor Division durch null.
- **`track`** wird mit ungefähr einem Punkt je zwei Meter **räumlicher** Bogenlänge berechnet. Verwende das tatsächliche `step = length / N`. Tunnel, Bauwerke, Vorschauen und Prüfungen beziehen sich auf `s` entlang dieser 3D-Linie. Die Distanzen in `hills` beziehen sich dagegen auf den horizontalen Plan.
- **`at(s, d, h)`** liefert die Straßenposition mit seitlichem und vertikalem Versatz. `locate(x, z, near)` ermittelt die Lage zur Straße in der XZ-Ebene. Bei Überführungen mit zwei Fahrbahnen übereinander ist die Höhe kein Auswahlkriterium. Prüfe dort besonders Rücksetzung, Kamera und Wechsel zwischen benachbarten Abschnitten.

**Red Canyon** verwendet `roundedPlan(canyonCorners, scale)`. Jedes Tripel beschreibt mit X, Z und Radius eine Kurve am Schnittpunkt zweier Geraden. Die Skalierung gilt sowohl für die Koordinaten als auch für die Radien. Nach einer Änderung die räumliche Länge messen und die Positionen von Felstoren, Gebäuden und Kameras abgleichen. Der Generator erkennt die 16 Kurven aus der gemittelten Richtungsänderung. Seine Markierungen und die Tests hängen von dieser Linienführung ab.

**Schwarzwaldring** verwendet ebenfalls `roundedPlan`. Die optionale vierte Eingabe von `layout` ist eine Funktion der horizontalen Planstrecke. `forestSurface` addiert kurze Bodenwellen vor der Berechnung von Bogenlänge, Steigung und Krümmung. Sie klingt an Start, Ziel und Hochfläche aus. Nach Änderungen Höhenextrema und räumliche Länge erneut messen und die Standorte der Tribünen prüfen.

Halte die Startgerade auch **vor** `s = 0` frei. [race.js](src/race.js) setzt acht Startplätze bei `s = 22,45 − 10 × Fahrer-ID` und abwechselnd `d = ±3,12 m`. Der letzte Platz liegt bei −47,55 m. Die Zeitmesslinie liegt bei **31 m**. Der Asphalt-Shader in [pavement.js](src/pavement.js), die Markierung in [courseView.js](src/courseView.js) und der Startbogen in Blender verwenden diesen Wert ebenfalls.

### Strecke vor dem Modellieren auslesen

[tools/route.cjs](tools/route.cjs) bündelt die echte Physik und gibt die gewählte Strecke als JSON aus. Das folgende Beispiel verändert keine Projektdatei.

```sh
node tools/route.cjs silver | node -e '
const route = JSON.parse(require("node:fs").readFileSync(0, "utf8"))
const {id, length, N, step, track, tunnels} = route
console.log({id, length, N, step, top: Math.max(...track.map(p => p.y)), tunnels})
'
```

Für Silver Valley sind `N = 2887`, die höchste Stelle bei 94 m und ein Tunnel von 1.240 bis 1.440 m zu erwarten. Ersetze bei der Entwicklung `silver` durch die neue ID. Ohne Argument exportiert das Werkzeug Passo Nero.

## 3. Blender-Szene und GLB erstellen

Für den vorhandenen Ablauf werden Node mit installierten Projektabhängigkeiten und Blender 4.3.2 mit NumPy und SciPy verwendet. Die Schilder von Neo Tokyo benötigen zusätzlich [tokyo_type.py](blender/tokyo_type.py), Pillow und die dort angegebenen Schriften.

1. Lege einen eigenen Generator in `blender/` an. Übernimm aus [silver_valley.py](blender/silver_valley.py) den Aufruf von `tools/route.cjs` mit der neuen ID und ändere **beide** Ausgabepfade, bevor du den Generator startest. Passe Zugriffe wie `data['tunnels'][0]`, feste Brückenpositionen und Landmarken an den Kurs an.
2. Initialisiere [circuit_mesh.py](blender/circuit_mesh.py) mit `configure(data, palette)`. `point(s,d,h)` und `frame(s)` arbeiten in Spielkoordinaten. `mesh()` konvertiert mit `to_b` von `(x, y, z)` zu Blender `(x, −z, y)`. Vermeide eine doppelte Umrechnung.
3. Erzeuge für den vorhandenen Fahrbahn-Shader je Querschnitt Punkte bei `d = −7,127 / 0 / +7,127 m`. In Silver Valley hat die UV-Schicht `Lap` quer die Werte 0, 0,5 und 1 und längs `1 − i/N`. Wiederhole den ersten Querschnitt bei `i = N` für die UV-Naht. So passen Ziellinie, Gummiabrieb und Reifenspuren zur Simulationsdistanz.
4. Stimme Randsteine und Begrenzungen mit `tick()` ab. Bei `|d| > 7,05 m` beginnt der Kerb-Bereich, jenseits von 8,15 m der Bereich mit geringerem Grip. Die Kollisionsgrenze liegt bei 10,4 m abzüglich der projizierten Fahrzeugausdehnung. Ein sichtbarer Fels oder Zaun erzeugt von sich aus keine Kollision.
5. Lege Materialien und die spätere Zuordnung im Renderer gemeinsam fest. Silver Valley verwendet etwa `Blacktop` für Asphalt, `Edging` für den Rand und `Lining` für die Tunnelwand. Erhalte Vertexfarben `Col` pro Punkt, die UVs und benötigte Objektnamen. Exportiere mit `export_yup=True` in `assets/models/`. Speichere die bearbeitbare Szene in `blender/`. Beim manuellen Export auch die ausschließlich für die Laufzeit erzeugten Modelle beachten, etwa `DistantAspen0` bis `DistantAspen2`.

In Red Canyon reichen die Felsfüße und die Fundamente der Parkplätze bis unter das tiefste Geländedreieck im Bereich ihrer Grundfläche. Bei Änderungen am Gelände auch die gemeinsam platzierten kleinen Steine prüfen. [Der Modelltest](tests/models.test.cjs) kontrolliert im GLB, ob die Grundflächen von Felsen, Steinen und Parkplätzen im Boden liegen, die Geländeoberfläche nach oben zeigt und die Felsen und Felstore geschlossen und nach außen orientiert sind.

## 4. Durchfahrt, Tunnel und Reflexionen prüfen

Ergänze in [nero_probes.py](blender/nero_probes.py) die Zuordnung vom Dateistamm der geöffneten Szene zur Kurs-ID, etwa `'Beispielring':'beispiel'`. Das Skript hat einen eigenen Eintrag für jede unterstützte Szene. Costa Sol verwendet ein separates vorhandenes Panoramaarchiv.

**Prüflauf ohne Neuberechnung der Reflexionen**

```sh
blender -b blender/SilverValley.blend --python-exit-code 1 -P blender/nero_probes.py -- --check
```

Erwartet wird `Clearance errors 0 []`. Das Skript prüft je Stützpunkt neun Querpositionen von −10 bis +10 m mit Strahlen aus 4,4 m Höhe. Trefferabstände außerhalb von 4,2 bis 4,5 m zeigen zu hohe oder zu tiefe Geometrie an. Bei Fehlern zuerst die ausgegebenen Streckenmeter, den Versatz und den Objektnamen untersuchen. Die Prüfung deckt keine komplette Fahrzeugkollision ab.

**Neuerzeugung am Beispiel von Silver Valley**

Beide Befehle schreiben Dateien. Der erste überschreibt Szene und GLB. Bei manuellen Änderungen zuerst die bearbeitete Szene speichern und selbst exportieren. Dann nur den zweiten Befehl für die Panoramen verwenden.

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/silver_valley.py
blender -b blender/SilverValley.blend --python-exit-code 1 -P blender/nero_probes.py
```

Für nachgeladene Rundkurse entstehen `192 × 96 × 48 × 4 = 3.538.944` Byte in `assets/<id>-probes.bin`. Nach Änderungen an Linie, Höhe oder Umgebung die Panoramen neu berechnen.

Jeder Tunnel beschreibt `start`, `end`, `width`, `height` und `open`. Gib mehreren Tunneln eindeutige Namen. [acoustics.js](src/acoustics.js) nutzt die Abmessungen für Reflexionszeiten und Nachhall. Ein höherer Öffnungsanteil dämpft den Effekt. Die Mischung beginnt 12 m vor dem Portal. [lighting.js](src/lighting.js) hat zusätzlich kursspezifische Shader für die Verdunkelung. Prüfe `selectLighting()` und `gallery()` auch bei einem Kurs ohne Tunnel, damit keine Küstengalerie an fremden Weltkoordinaten erscheint.

## 5. Im Spiel registrieren

| Stelle | Änderung für das fiktive Beispiel |
| --- | --- |
| [tools/build.cjs](tools/build.cjs) | Im Objekt `files` etwa `BEISPIEL: model(pack(read('assets/models/Beispielring.glb')))` und `BEISPIELPROBES: compressed(read('assets/beispiel-probes.bin'))` ergänzen. `pack()` nur für geeignete Instanzen einsetzen. Neo Tokyo bindet das GLB direkt ein. |
| [src/ui.html](src/ui.html) | Zwei Datenblöcke vom Typ `application/octet-stream` anlegen. `id="beispiel-ring"` erhält `/*BEISPIEL*/`, `id="beispiel-panoramas"` erhält `/*BEISPIELPROBES*/`. Der Endteil `panoramas` steuert die Dekodierung. Den Seitentitel mitprüfen. |
| [src/coupe.js](src/coupe.js) | Eine eigene Funktion für die Materialzuordnung importieren und `worlds` um `beispiel: {model:'beispiel-ring', dress:dressBeispiel}` ergänzen. `ensureWorld()` lädt Modell und Panoramen einmal. `selectWorld()` aktiviert den geladenen Kurs. |
| [src/scene.js](src/scene.js), [src/lighting.js](src/lighting.js) | Schatten, Vegetation, Licht und Tunnel auf den Kurs abstimmen. `wet: true` beeinflusst die Reifen. Für Stadtreflexionen zusätzlich die Aufrufe von `paintCity()` in [mirrors.js](src/mirrors.js) und [courseView.js](src/courseView.js) berücksichtigen. |
| [src/courseView.js](src/courseView.js), [src/home.js](src/home.js) | In `vistas` genau drei Ansichten mit je `[s,d,h,Ziel-s,Ziel-d,Ziel-h]` ergänzen. `cycleVista()` hat drei Positionen. Die Auswahl liest `courses`, lädt bei Bedarf und übernimmt erst nach Bestätigung. Für Kurse ohne Tunnel wie Red Canyon zeigen `turns` und `difficulty` die Kurvenzahl und die Schwierigkeit von 1 bis 5 an. |
| [blender/garage.py](blender/garage.py), [src/garage3d.js](src/garage3d.js) | Das Streckenschild für die Box modellieren, die Garagenszene und das GLB aktualisieren und die Sichtbarkeit in `renderGarage()` über die ID steuern. |
| [src/career.js](src/career.js), [src/careerMenu.js](src/careerMenu.js), [src/licenses.js](src/licenses.js) | Wenn Veranstaltungen oder Prüfungen vorgesehen sind, die neue Route gezielt eintragen. Für Pokalläufe die Zuordnung der Titelbilder in `careerMenu.js` prüfen. Bestehende Aufgaben, Wertungen und Serien-IDs erhalten. |

## 6. Abnahme vor der Veröffentlichung

- [ ] In [driving.test.cjs](tests/driving.test.cjs) den neuen Kurs mit gerundeter Länge, Höhe und Tunnelzahl in die Testtabelle aufnehmen. Die separate Prüfung `sim.courses.length` im Vmax-Test anpassen und weiterhin sicherstellen, dass `vmax` keine Rundstrecke ist.
- [ ] In [models.test.cjs](tests/models.test.cjs) Straßenpositionen, UVs und Panoramagröße gegen den Routenexport prüfen. [tunnels.test.cjs](tests/tunnels.test.cjs) zählt die bisherigen Kurse explizit auf. Neue Tunnel in die passenden Tests einbeziehen.
- [ ] `npm test` und `npm run build` ausführen. In der Garage mit **LB/RB** oder **←/→** wechseln, mit **Y/F** alle drei Ansichten durchschalten. Abbruch mit **B/Esc** und Übernahme mit **A/Enter** getrennt testen.
- [ ] Startaufstellung, erste und letzte Kurve, Kuppen, Tunnel, Spiegel und Rundenwechsel abfahren. Sieben Gegner müssen ins Ziel kommen. HUD, Karte, Profil und gespeicherte Auswahl nach einem Neustart kontrollieren.
- [ ] Den Händler mit `?probe=velora&strecke=beispiel` testen und anschließend die ursprüngliche Garage prüfen. [README](README.md), [Roadmap](ROADMAP.md) und die [Spielpakete](ARCHITECTURE.md#spielversion-veröffentlichen) aktualisieren.
