# Apex Garage · Hinweise für die Arbeit im Repository

Diese Anleitung gilt für das gesamte Repository. Die Bedienung des Spiels steht in der [README](README.md). Lies für deine Aufgabe die passende Anleitung und prüfe die dort genannten Stellen im aktuellen Quellcode.

| Aufgabe | Einstieg |
| --- | --- |
| Strecke bauen oder ändern | [TRACK_GUIDE.md](TRACK_GUIDE.md) |
| Auto, Motor oder Tuning ergänzen | [VEHICLE_GUIDE.md](VEHICLE_GUIDE.md) |
| Spielablauf, Eingaben, Rendering, Audio oder Spielstand ändern | [ARCHITECTURE.md](ARCHITECTURE.md) |
| Arbeitsstand und nächste Schritte einordnen | [ROADMAP.md](ROADMAP.md) |

## Loslegen

- Arbeite vom Projektstamm mit [package.json](package.json) aus. Prüfe mit `git status -sb` und `git log -1 --oneline` den Stand. Erhalte vorhandene Änderungen und prüfe vor dem Push, ob inzwischen andere Beiträge hinzugekommen sind.
- Verwende für den reproduzierbaren Build die Node-Version aus [.nvmrc](.nvmrc). Installiere bei einem frischen Checkout die gesperrten Abhängigkeiten mit `npm ci`. Für die Spiellogik und den HTML-Build reichen die eingecheckten Exporte.
- Bearbeite die Quellen in [src/](src/), [tools/](tools/) und [blender/](blender/). `build/` enthält lokale Ausgaben. Die Dateien in [dist/](dist/) entstehen beim Veröffentlichen.
- Schreibe Spieltexte und Projektdokumentation auf Deutsch. Halte die Anleitungen bei Änderungen an IDs, Dateinamen oder Abläufen aktuell.

## Was erhalten bleiben muss

1. **Einzelne Offline-Datei.** Binde neue Ressourcen über [tools/build.cjs](tools/build.cjs) und [src/ui.html](src/ui.html) ein. Das fertige Spiel muss ohne Server und ohne externe Downloads starten.
2. **Blender-Quellen.** Liefere zu neuen Fahrzeugen und Strecken die bearbeitbare Szene, das Modellierskript und den von der Laufzeit verwendeten Export mit. Die Generatoren können Szenen und Exporte überschreiben. Prüfe vor dem Aufruf auf manuelle Änderungen. Behalte benötigte Knoten, Materialien, UVs und benutzerdefinierte Eigenschaften bei.
3. **Motor und Fahrgefühl.** Verwende die gemeinsame physikalische Motorsimulation mit Ansaug- und Abgaswegen. Vermeide Oszillatoren und aufgenommene Schleifen als Motorquelle. Die Fahrphysik muss mit stummgeschaltetem Ton identisch bleiben.
4. **Steuerung.** Halte jeden neuen Bildschirm mit Xbox-Controller und Tastatur erreichbar. Prüfe Fokus, Bestätigen, Zurück, Pause und Rückkehr nach einer Probefahrt. Bewahre die Bedienung per Maus, wo sie vorhanden ist.
5. **Spielstände.** Erhalte `apex-costa-sol-v1`, bestehende IDs, Käufe, Setups, Rekorde und Fortschritt. Ergänze für neue Felder sinnvolle Standardwerte und teste das Laden eines älteren Profils. Trenne Vorschau, geliehene Fahrzeuge und Besitz.
6. **Spielregeln.** Halte orange-weiße Hütchen und die Bewertung der Lizenzaufgaben aufeinander abgestimmt. Bewahre laufende Meisterschaften mit ihrem beim Eintritt gewählten Fahrzeug und Teilesatz.

## Prüfen und ausliefern

- Ergänze bei Verhaltensänderungen passende Tests in [tests/](tests/). Führe vor einer Spielveröffentlichung `npm test` und `npm run build` aus. Teste betroffene Wege mit `build/ApexGarage.html` im Browser, auch offline. Benenne bei der Übergabe, welche Eingaben simuliert und welche mit Hardware geprüft wurden.
- Für eine neue Spielversion folge dem [Ablauf für die Veröffentlichung](ARCHITECTURE.md#spielversion-veröffentlichen). `npm run verify` vergleicht den aktuellen Build mit der ausgelieferten Datei und prüft das Manifest. Bei abweichenden Bytes zuerst die Ursache klären.
- Auf `main` liegen Quellen, Dokumentation und Downloads. [GitHub Pages](https://shogimoto.github.io/ApexGarage/) verwendet `gh-pages` mit `index.html` und `.nojekyll`. Bei reinen Dokumentationsänderungen prüfe die relativen Links und `git diff --check`. Lasse Spielpakete und Pages unverändert.
- Melde das Ergebnis mit den tatsächlich ausgeführten Prüfungen, verbleibenden Problemen und gegebenenfalls dem geprüften Link zur veröffentlichten Version.
