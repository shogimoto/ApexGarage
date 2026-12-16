# Apex Garage · Stand und nächste Schritte

[Spiel starten](https://shogimoto.github.io/ApexGarage/) · [Projektregeln](AGENTS.md) · [Architektur](ARCHITECTURE.md) · [Strecken](TRACK_GUIDE.md) · [Fahrzeuge](VEHICLE_GUIDE.md)

Red Canyon ist als fünfter Rundkurs in die Streckenauswahl integriert. Die [Offline-Fassung](dist/ApexGarage-CostaSol.zip) enthält den Kurs für freie Rennen, Zeitfahren und Probefahrten. Karriere und Fahrschule behalten ihre bisherigen Strecken.

## Bereits spielbar

| Bereich | Bestand | Quelle |
| --- | --- | --- |
| Strecken | Costa Sol, Passo Nero, Neo Tokyo, Silver Valley und Red Canyon mit Höhenprofil und je drei Vorschaukameras. Die Vmax-Gerade ist eine eigene Händlerfahrt für den Veloce. | [Routen](src/physics.js) · [Kameras](src/courseView.js) |
| Fuhrpark | Acht Fahrzeuge. Velora GT-S und Orsini 500 R gehören zur Startgarage. Sechs weitere Modelle sind über den Händler erhältlich. | [Fahrzeugübersicht](VEHICLE_GUIDE.md) · [Händler](src/dealer.js) |
| Werkstatt | 45.000 Cr. Startguthaben, 30 Teile je Fahrzeug, drei Setups, Lackwahl und Probefahrten | [Katalog und Besitz](src/tuning.js) · [Garage](src/home.js) |
| Fahren | Zeitfahren mit getrennten Bestzeiten für Serie und Tuning, Rennen gegen sieben KI-Fahrer, drei Schwierigkeitsgrade, Startampel und Rundenauswertung | [Rennen](src/race.js) · [Spielablauf](src/main.js) |
| Fahrschule | 16 Prüfungen in B, A, I und S. Bronze, Silber und Gold, gestaffelte Prämien und orange-weiße Hütchen | [Prüfungen](src/licenses.js) · [Markierungen](src/trainingTrack.js) |
| Karriere | Fünf Stufen, 20 Veranstaltungen, 29 Läufe, fünf Pokale und maximal 60 Sterne. Preisautos sind Falken S92 und Kairo R34-X. | [Kalender und Regeln](src/career.js) |
| Auslieferung | Einzelne Offline-HTML, Spiel-ZIP, 22 bearbeitbare Blender-Szenen im Modellarchiv und eine Browserfassung über GitHub Pages | [Downloads](dist/) · [Veröffentlichung](ARCHITECTURE.md#spielversion-veröffentlichen) |

## Red Canyon · Erprobung

- [Fahrlinie](src/physics.js) · `canyon` umfasst 4.800 m, 16 Kurven und 95 m Höhenunterschied. Die [Fahrtests](tests/driving.test.cjs) prüfen alle acht Fahrzeuge, sieben Gegner, die Startgerade, die Bergabpassage und Staub am Fahrbahnrand.
- [Szene](blender/RedCanyon.blend) · Der [Generator](blender/red_canyon.py) baut drei offene Felstore, Tankstellen und Motels. Die [Modelltests](tests/models.test.cjs) prüfen die komplette Asphaltbreite, die UV-Naht, das Garagenschild und die Panoramen.
- **Nächste Fahrtests** · Mit einem echten Xbox-Controller Bremspunkte vor Kurve 10 und den Kurven 12 und 13 vergleichen. Die Sicht durch das erste Tor bei tief stehender Sonne und das Hitzeflimmern bei unterschiedlichen Auflösungen prüfen. Die Schwierigkeit von drei Sternen nach den Fahrtests bewerten.

### Red Canyon in Blender

Die [Szene](blender/RedCanyon.blend) enthält 1.564 Mesh-Objekte mit 51 verschiedenen Netzen. Der Abgleich mit dem GLB und dem gepackten Spielmodell ergab dieselbe Zahl an Objekten einschließlich der Instanzen. Startampel und zentraler Rückspiegel stammen aus [Rennbetrieb.blend](blender/Rennbetrieb.blend), das Boxenschild aus [Garage.blend](blender/Garage.blend). Staub und Hitzeflimmern entstehen im Spiel.

Für einen späteren Ausbau bieten sich diese Abschnitte an. Die Meterangaben folgen dem Streckenparameter `s` im [Generator](blender/red_canyon.py).

| Abschnitt | Bestand und mögliche Ergänzung |
| --- | --- |
| Start und Ziel bei 0–40 m | Das Startportal steht bei 31 m. Eine kleine Rennleitung und eine Zuschauertribüne fehlen hier im Vergleich zu Silver Valley. |
| Motels bei 79 und 4.690 m, Tankstellen bei 110 und 2.202 m | Gebäude, Schilder, Stellplätze und Zapfsäulen sind modelliert. Auf den freien Stellplätzen könnten Pick-ups und Reiseanhänger stehen. |
| Nach dem dritten Felstor bei 2.770 m bis zum Motel bei 4.690 m | Felsen, Wüstenpflanzen und Kurvenschilder prägen den Abschnitt. Ein markanter Wasserturm oder ein Streckenposten könnte vor der Rückkehr zur Startgeraden die Orientierung erleichtern. |

## Offene Entscheidungen und mögliche Folgearbeiten

- **Karrierezuordnung.** Die V8-Regel in [career.js](src/career.js) nennt bei B3 und I3 explizit Orsini und Falken. Vor einer Öffnung für den 876-PS-Venom die gewünschte Leistungsbalance klären. Der Motor allein gewährt derzeit keine Teilnahme.
- **Zusätzliche Veranstaltungen.** Die Freischaltung erwartet aktuell den Pokal an vierter Stelle jeder Stufe und vier bestandene Prüfungen je Lizenz. [careerMenu.js](src/careerMenu.js) und [main.js](src/main.js) enthalten feste Gesamtzahlen. Bei einer Erweiterung auch bestehende Serien, Sterne und alte Profile testen.
- **Weitere Strecken vereinfachen.** Die Routenliste, Materialzuordnung, Panoramen, Garagenschilder und Vorschaukameras liegen in mehreren Dateien. Ein gemeinsamer automatisierter Test könnte künftig fehlende Einträge vor dem Browserstart finden.
- **Größe und Ladezeit beobachten.** Alle Modelle reisen in derselben HTML-Datei mit. Auch später entpackte Strecken vergrößern den Download. Je neuer Strecke Dateigröße, Zeit bis zur Garage und Bildrate mit aktiven Spiegeln vergleichen.

## Übergabe an einen neuen Chat

Öffne `shogimoto/ApexGarage` auf dem aktuellen `main`. Lies [AGENTS.md](AGENTS.md) und für die nächste Strecke [TRACK_GUIDE.md](TRACK_GUIDE.md). Gleiche diese Übersicht mit den aktuellen Quellen ab. Ergänze nach einer Integration den geprüften Bestand und entferne erledigte Punkte aus der Planung.
