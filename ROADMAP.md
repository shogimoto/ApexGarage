# Apex Garage · Stand und nächste Schritte

[Spiel starten](https://shogimoto.github.io/ApexGarage/) · [Projektregeln](AGENTS.md) · [Architektur](ARCHITECTURE.md) · [Strecken](TRACK_GUIDE.md) · [Fahrzeuge](VEHICLE_GUIDE.md)

Diese Bestandsaufnahme bezieht sich auf [Commit `c1cdd63` mit dem Detroit Venom](https://github.com/shogimoto/ApexGarage/commit/c1cdd63cd7255e4752078f70c95660c27de27f47). Der nächste Schwerpunkt ist der Streckenbau. Name, Schauplatz und Layout der fünften Rundstrecke sind offen.

## Bereits spielbar

| Bereich | Bestand | Quelle |
| --- | --- | --- |
| Strecken | Costa Sol, Passo Nero, Neo Tokyo und Silver Valley mit Höhenprofil und je drei Vorschaukameras. Die Vmax-Gerade ist eine eigene Händlerfahrt für den Veloce. | [Routen](src/physics.js) · [Kameras](src/courseView.js) |
| Fuhrpark | Acht Fahrzeuge. Velora GT-S und Orsini 500 R gehören zur Startgarage. Sechs weitere Modelle sind über den Händler erhältlich. | [Fahrzeugübersicht](VEHICLE_GUIDE.md) · [Händler](src/dealer.js) |
| Werkstatt | 45.000 Cr. Startguthaben, 30 Teile je Fahrzeug, drei Setups, Lackwahl und Probefahrten | [Katalog und Besitz](src/tuning.js) · [Garage](src/home.js) |
| Fahren | Zeitfahren mit getrennten Bestzeiten für Serie und Tuning, Rennen gegen sieben KI-Fahrer, drei Schwierigkeitsgrade, Startampel und Rundenauswertung | [Rennen](src/race.js) · [Spielablauf](src/main.js) |
| Fahrschule | 16 Prüfungen in B, A, I und S. Bronze, Silber und Gold, gestaffelte Prämien und orange-weiße Hütchen | [Prüfungen](src/licenses.js) · [Markierungen](src/trainingTrack.js) |
| Karriere | Fünf Stufen, 20 Veranstaltungen, 29 Läufe, fünf Pokale und maximal 60 Sterne. Preisautos sind Falken S92 und Kairo R34-X. | [Kalender und Regeln](src/career.js) |
| Auslieferung | Einzelne Offline-HTML, Spiel-ZIP, 21 bearbeitbare Blender-Szenen im Modellarchiv und eine Browserfassung über GitHub Pages | [Downloads](dist/) · [Veröffentlichung](ARCHITECTURE.md#spielversion-veröffentlichen) |

## Nächster Arbeitsschritt · fünfte Rundstrecke

Die Reihenfolge ist ein Vorschlag. Die Checkliste beschreibt, woran sich der Fortschritt prüfen lässt.

| Etappe | Ergebnis | Prüfung |
| --- | --- | --- |
| 1. Entwurf | Eigenständige Strecken-ID, Region, gewünschter Fahrcharakter, Lage der Startgeraden und markante Abschnitte | Die Skizze zeigt Fahrtrichtung, Kurvenfolge, Höhenwechsel und sinnvolle Überholstellen. |
| 2. Fahrbare Linie | `layout()` mit geschlossenem Plan, Höhenprofil und gegebenenfalls Tunnelgrenzen | `tools/route.cjs` liefert die erwartete Länge und Höhe. Alle acht Fahrzeuge sowie die sieben Gegner können eine Runde beenden. |
| 3. Blender-Szene | Fahrbahn, Randsteine, Streckenbegrenzung und Landschaft mit zugehörigem GLB und Panoramen | Die Prüfung der Durchfahrt meldet null Fehler. Sichtbare Fahrbahn und Simulation stimmen auch an Kuppen und an der Rundennaht überein. |
| 4. Spielintegration | Drei Vorschauen, Streckenkarte, Garagenschild, Licht, Spiegel und gegebenenfalls Tunnelakustik | Kurs wählen, Auswahl abbrechen, übernehmen, Rennen und Probefahrt starten, neu laden. Alte Rekorde und Käufe bleiben erhalten. |
| 5. Auslieferung | Geprüfte Quellen, Offline- und Blender-Pakete, aktueller Menüeintrag und Screenshots | Tests, Build, Prüfsummen und Browserprüfung bestehen. Die veröffentlichte HTML-Datei entspricht dem geprüften Paket. |

Die konkreten Dateien, Koordinaten und Befehle stehen im [Streckenleitfaden](TRACK_GUIDE.md). Ein neuer Kurs kann zunächst im freien Rennen und Zeitfahren erprobt werden. Karriere und Fahrschule lassen sich danach gezielt erweitern.

## Offene Entscheidungen und mögliche Folgearbeiten

- **Karrierezuordnung.** Die V8-Regel in [career.js](src/career.js) nennt bei B3 und I3 explizit Orsini und Falken. Vor einer Öffnung für den 876-PS-Venom die gewünschte Leistungsbalance klären. Der Motor allein gewährt derzeit keine Teilnahme.
- **Zusätzliche Veranstaltungen.** Die Freischaltung erwartet aktuell den Pokal an vierter Stelle jeder Stufe und vier bestandene Prüfungen je Lizenz. [careerMenu.js](src/careerMenu.js) und [main.js](src/main.js) enthalten feste Gesamtzahlen. Bei einer Erweiterung auch bestehende Serien, Sterne und alte Profile testen.
- **Weitere Strecken vereinfachen.** Die Routenliste, Materialzuordnung, Panoramen, Garagenschilder und Vorschaukameras liegen in mehreren Dateien. Ein gemeinsamer automatisierter Test könnte künftig fehlende Einträge vor dem Browserstart finden.
- **Größe und Ladezeit beobachten.** Alle Modelle reisen in derselben HTML-Datei mit. Auch später entpackte Strecken vergrößern den Download. Je neuer Strecke Dateigröße, Zeit bis zur Garage und Bildrate mit aktiven Spiegeln vergleichen.

## Übergabe an einen neuen Chat

Öffne `shogimoto/ApexGarage` auf dem aktuellen `main`. Lies [AGENTS.md](AGENTS.md) und für die nächste Strecke [TRACK_GUIDE.md](TRACK_GUIDE.md). Gleiche diese Übersicht mit den aktuellen Quellen ab. Ergänze nach einer Integration den geprüften Bestand und entferne erledigte Punkte aus der Planung.
