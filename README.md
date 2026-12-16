# APEX GARAGE · Costa Sol, Passo Nero, Neo Tokyo, Silver Valley, Red Canyon & Schwarzwaldring

**[Jetzt im Browser spielen →](https://shogimoto.github.io/ApexGarage/)**

**Für die Entwicklung** · [Im Repository starten](AGENTS.md) · [Architektur](ARCHITECTURE.md) · [Strecken bauen](TRACK_GUIDE.md) · [Fahrzeuge bauen](VEHICLE_GUIDE.md) · [Stand und Planung](ROADMAP.md)

Du startest in **Box 01** mit deinem zuletzt gewählten Fahrzeug. Verbinde den Xbox-Controller per Bluetooth oder USB und drücke eine Taste, bis „Xbox verbunden“ erscheint. Wähle **Rennen** mit **A**. In der Startaufstellung öffnet **X** die Rennoptionen, mit **A** oder **RT** startest du das Rennen. Auf der Tastatur bestätigst du mit **Enter**.

## Luma E · Elektrischer Kleinwagen

[**Kostenlose Probefahrt öffnen**](https://shogimoto.github.io/ApexGarage/?probe=luma) · [Blender-Modell herunterladen](https://github.com/shogimoto/ApexGarage/raw/refs/heads/main/blender/Luma-E.blend)

![Der mintgrüne Luma E im Fahrzeughandel](docs/screenshots/Luma-Haendler.jpg)

Der Luma E ist das erste Elektroauto in Apex Garage. Der Fünftürer kostet **24.000 Cr.** und liefert **100 kW (136 PS)** und **245 Nm** an die Vorderräder. Drücke beim Händler **T** oder **X** für eine kostenlose Probefahrt. Die feste Übersetzung ermöglicht eine durchgehende Beschleunigung ohne Gangwechsel.

Nimm vor der Kurve den Fuß vom Gas. Der Elektromotor bremst über die Vorderachse ab und das HUD zeigt die Rekuperationsleistung an. Das Spiel simuliert die Bremswirkung ohne Akkustand oder Reichweitenlimit.

In der Werkstatt gibt es **15 Teile und drei Setups**. Der Sport-Inverter erhöht die Leistung auf 115 kW und das Drehmoment auf 265 Nm.

## Schwarzwaldring · Deutschland

**6,80 km · 32 Kurven · 185 m Höhenunterschied · ★★★★★**

Gehe in der **Streckenauswahl** von Costa Sol mit **LB** oder **←** einmal nach links. **Y** oder **F** wechselt zwischen Startgerade, Tannenhöhe und Hochwald. Mit **A** oder **Enter** übernimmst du den Kurs für freie Rennen, Zeitfahren und Probefahrten.

![Die Straße verschwindet hinter der Kuppe im Frühnebel.](docs/screenshots/Schwarzwaldring-Nebel.jpg)

Wähle unter **Lichtstimmung** den **Frühmorgen** für tief stehende Sonne und Bodennebel. Bei **Dynamisch** lichtet sich der Nebel mit der Zeit. Mit **L** wechselst du während der Fahrt das Licht.

[Spiel herunterladen](dist/ApexGarage-CostaSol.zip?raw=true) · [Eine Runde auf dem Schwarzwaldring](#eine-runde-auf-dem-schwarzwaldring) · [Blender-Szene](blender/Schwarzwaldring.blend?raw=true)

## Red Canyon · Utah, USA

**4,80 km · 16 Kurven · 95 m Höhenunterschied · ★★★☆☆**

Öffne die **Streckenauswahl** und gehe von Costa Sol mit **LB** oder **←** zweimal nach links. Mit **Y** oder **F** siehst du die drei Ansichten. Bestätige mit **A** oder **Enter**. Du kannst direkt ein freies Rennen, ein Zeitfahren oder eine Probefahrt beim Händler starten.

![Die Sonne steht im ersten Felstor von Red Canyon. Die Karte links zeigt den Rundkurs.](docs/screenshots/RedCanyon-Auswahl.jpg)

Wähle unter **Lichtstimmung** die Einstellung **Sonnenuntergang** oder wechsle während der Fahrt mit **L** das Licht. Bei **Dynamisch** verändert sich der Sonnenstand im Lauf der Fahrt.

[Offline-Spiel herunterladen](dist/ApexGarage-CostaSol.zip?raw=true) · [Eine Runde in Red Canyon](#eine-runde-in-red-canyon) · [Blender-Szene](blender/RedCanyon.blend?raw=true)

## Detroit Venom · Kompressor-V8 auf Silver Valley

[**Kostenlose Probefahrt auf Silver Valley öffnen**](https://shogimoto.github.io/ApexGarage/?probe=venom&strecke=silver) · [V8 anhören · MP3](https://raw.githubusercontent.com/shogimoto/ApexGarage/main/docs/audio/Venom-V8.mp3) · [Blender-Modell herunterladen](https://github.com/shogimoto/ApexGarage/raw/refs/heads/main/blender/Detroit-Venom.blend)

![Detroit Venom mit Doppelstreifen und offenem Kompressoreinlass auf der Brücke von Silver Valley](docs/screenshots/Venom-SilverValley.jpg)

Beim Händler startet **X** am Xbox-Controller oder **T** auf der Tastatur die kostenlose Testfahrt. Der Venom kostet **82.000 Cr.** Sein 6,4-Liter-V8 liefert in der Simulation **876 PS** und **1.020 Nm**. Ein Sechsganggetriebe überträgt das Drehmoment auf die Hinterräder. Der Wagen wiegt **1.820 kg** und dreht bis **6.600 U/min**.

### Die ersten Kurven

Geh vor der Kurve gleichmäßig vom Gas. Wenn du mitten in der Kurve abrupt lupfst, verlagert sich das Gewicht nach vorn und das Heck dreht stärker ein. Öffne am Ausgang das Gas mit **RT** nach und nach, während du die Lenkung zurücknimmst.

Unter **Pause → Traktionskontrolle** kannst du mit dem Steuerkreuz zwischen drei Stufen wechseln. Die Einstellung bleibt gespeichert. Die Stabilitätshilfe kannst du unabhängig davon schalten. Über dem Tacho stehen der Ladedruck in bar und die aktuelle Begrenzung der Gasannahme in Prozent.

| Stufe | Verhalten am Kurvenausgang |
| --- | --- |
| **Straße** | Die Regelung nimmt früh Gas zurück, wenn die Hinterräder durchdrehen. |
| **Sport** | Mehr Schlupf ist möglich. Mit dem Gas lässt sich das Heck weiter nach außen stellen. |
| **Aus** | Du dosierst die volle Leistung selbst. Bei zu viel Gas drehen die Hinterräder durch. |

### Motor, Akustik und Tuning

Die Kurbelwelle treibt den Kompressor über einen Riemen an. Pro Kurbelumdrehung dreht er sich 2,36-mal. Die [Motorsimulation](src/motor.js) berechnet die Füllung des Ansaugtrakts, den Druckabbau über den Bypass und die für den Antrieb benötigte Leistung. Am Modell bewegen sich die Riemenscheibe und drei rote Drosselklappen.

Der tiefe V8-Klang entsteht aus den Druckstößen der acht Zylinder. Durch die Crossplane-Kurbelwelle folgen die Abgaspulse jeder Bank in ungleichen Abständen aufeinander. Zwei getrennte Abgasanlagen führen sie bis zu den Endrohren. Die Hörprobe zeigt Leerlauf, Beschleunigung, Gangwechsel und Gaswegnahme.

In der Werkstatt gibt es **30 Teile und drei Setups**. Fünf Teile haben eigene Blender-Modelle für den Venom. Die kleinere Kompressor-Riemenscheibe erhöht die Übersetzung auf 2,69. Dazu passen Wasser-Ladeluftkühler, Langrohrkrümmer, Sportsteuergerät und Lamellen-Sperrdifferenzial.

[Händler](docs/screenshots/Venom-Haendler.jpg) · [Heckansicht](docs/screenshots/Venom-Heck.jpg) · [Traktionskontrolle](docs/screenshots/Venom-TCS.jpg) · [Ohne Regelung](docs/screenshots/Venom-Schlupf.jpg) · [Werkstatt](docs/screenshots/Venom-Werkstatt.jpg) · [Bei Nacht in Neo Tokyo](docs/screenshots/Venom-NeoTokyo.jpg)

## Scuderia Veloce · V10 auf Costa Sol

[**Kostenlose Probefahrt auf Costa Sol öffnen**](https://shogimoto.github.io/ApexGarage/?probe=veloce&strecke=costa) · [V10 anhören · MP3](https://raw.githubusercontent.com/shogimoto/ApexGarage/main/docs/audio/Veloce-V10.mp3) · [Blender-Modell herunterladen](https://github.com/shogimoto/ApexGarage/raw/refs/heads/main/blender/Scuderia-Veloce.blend)

![Der gelbe Scuderia Veloce vor der Tribüne von Costa Sol](docs/screenshots/Veloce-CostaSol.jpg)

Der italienische Mittelmotor-Sportwagen wiegt **1.280 kg**. Seine Carbon-Karosserie trägt ein sichtbares Gewebemuster auf dem Dach. 42 % des Gewichts ruhen auf der Vorderachse und 58 % auf der angetriebenen Hinterachse. Der **5,2-Liter-V10-Saugmotor** liefert **633 PS** und **540 Nm**. Bis zum Begrenzer bei 9.200 U/min berechnet die [Motorsimulation](src/motor.js) die zehn Zylinder einzeln. Alle 72° Kurbelwinkel zündet abwechselnd eine der beiden Bänke. Je fünf Krümmer münden in einen Sammler. Die Ansauggeräusche kommen aus dem Motorraum hinter den Sitzen.

Das Siebengang-Doppelkupplungsgetriebe schaltet in **55 ms** hoch und in **70 ms** zurück. Beim Händler kostet der Wagen **148.000 Cr.** Beide Probefahrten sind kostenlos.

| Beim Händler | Xbox | Tastatur |
| --- | --- | --- |
| Freie Runden auf der gewählten Strecke | X | T |
| Vmax-Test auf der Küstenbrücke von Costa Sol | Y | V |
| Vom Test zurück zum Händler | B | H |

### Aktive Aerodynamik ausprobieren

Gib auf der Messgeraden mit **RT** oder **W** Vollgas. Oberhalb des Drehzahlmessers stehen der Betriebszustand und der Winkel des Heckflügels. Bei hohem Tempo legt sich das Profil flach. Bremse mit **LT** oder **S** aus über 200 km/h. Der Flügel fährt um knapp 20 cm aus und stellt sich als Luftbremse auf **59°**. In schnellen Kurven erhöhen die Frontklappen und der Heckflügel den Abtrieb. [Die Fahrphysik](src/aero.js) berechnet die Kräfte aus Staudruck und aktueller Stellung der Flächen.

![Messfahrt im siebten Gang bei 338,6 km/h](docs/screenshots/Veloce-Vmax.jpg)

| Messung im Spiel mit Serienabstimmung | Ergebnis |
| --- | ---: |
| 0–100 km/h | 3,06 s |
| 0–200 km/h | 7,88 s |
| 0–300 km/h | 21,97 s |
| 0–320 km/h | 31,65 s |
| Höchstgeschwindigkeit auf ebener Strecke | **338,6 km/h** |

Die Messung beginnt mit dem ersten Gasstoß aus dem Stand. **X** oder **R** startet den Versuch neu. Die Brücke zählt keine Runden, vergibt keine Prämien und ändert deine gewählte Rennstrecke nicht.

In der Werkstatt kannst du **30 Teile** über drei Setups vergleichen. Die Renn-Doppelkupplung verkürzt das Hochschalten auf 35 ms. Das Carbon-Paket spart 36 kg. Der breitere Corsa-Flügel wiegt zusätzlich 3 kg und behält die aktive Verstellung bei.

[Händler](docs/screenshots/Veloce-Haendler.jpg) · [Heckansicht](docs/screenshots/Veloce-Heck.jpg) · [Luftbremse](docs/screenshots/Veloce-Luftbremse.jpg) · [Werkstatt](docs/screenshots/Veloce-Werkstatt.jpg) · [Bei Nacht in Neo Tokyo](docs/screenshots/Veloce-NeoTokyo.jpg)

## Akari RX-8R · Driften in Neo Tokyo

[**Kostenlose Probefahrt öffnen**](https://shogimoto.github.io/ApexGarage/?probe=akari&strecke=tokyo) · [Wankelmotor anhören · MP3](https://raw.githubusercontent.com/shogimoto/ApexGarage/main/docs/audio/Akari-RX-8R.mp3) · [Blender-Modell herunterladen](https://github.com/shogimoto/ApexGarage/raw/refs/heads/main/blender/Akari-RX-8R.blend)

![Der Akari RX-8R mit vier runden Rückleuchten im Neonlicht von Neo Tokyo](docs/screenshots/Akari-NeoTokyo.jpg)

Beim Händler ist der **Akari RX-8R** für **44.000 Cr.** erhältlich. Für eine kostenlose Probefahrt drückst du **X** am Xbox-Controller oder **T** auf der Tastatur. Mit **B** oder **H** kommst du zurück. Der Hecktriebler wiegt **1.090 kg**, die Achslasten sind gleich verteilt. Der Schwerpunkt liegt in Serie 38,5 cm über der Fahrbahn.

### Dein erster Drift

1. Starte die Probefahrt. Öffne mit **Menü** oder **Esc** die Pause und deaktiviere die **Stabilitätshilfe**. Das Spiel speichert diese Einstellung auch für die anderen Autos.
2. Lenke bei etwa 65 km/h in die Kurve ein. Geh kurz vom Gas und tippe beim Einlenken die Handbremse mit **A** oder der **Leertaste** an.
3. Löse die Handbremse und lenke gegen. Halte den Drift mit **RT**. Wenn der Winkel zu groß wird, nimm etwas Gas weg. Sobald das Heck zurückkommt, führe die Lenkung zur Mitte.

Über dem Drehzahlmesser zeigt das HUD den Winkel zwischen Fahrzeuglängsachse und Bewegungsrichtung. Die Verfolgerkamera schwenkt beim Driften in Fahrtrichtung. Auf nassem Asphalt sprüht Wasser hinter den Hinterrädern. Bei Trockenheit erzeugt der Reifenschlupf Rauch.

![Probefahrt in Neo Tokyo mit Driftwinkel und Drehzahl](docs/screenshots/Akari-Drift.jpg)

### Was den Wankelmotor ausmacht

In [motor.js](src/motor.js) dreht jeder der beiden Rotoren mit einem Drittel der Drehzahl der Exzenterwelle. Jede der sechs Arbeitskammern durchläuft ihren Zyklus in 1.080° Wellenwinkel. Die beiden Rotoren zünden abwechselnd im Abstand von 180°. Der Begrenzer greift bei **9.500 U/min** der Exzenterwelle.

Das reduzierte thermodynamische Modell berechnet pro Kammer das veränderliche Volumen, die freigegebenen Kanalflächen, den Gaswechsel und die Wärmefreisetzung beider Zündkerzen. Aus der Druckarbeit und den Reibungsverlusten entsteht das Kennfeld für den Antrieb. Die Massenströme speisen die akustische Rohrsimulation. Die [neunsekündige Klangprobe](docs/audio/Akari-RX-8R.mp3) demonstriert Leerlauf, Beschleunigung, zwei Gangwechsel und Schubbetrieb. Das Spiel erzeugt den Klang während der Fahrt in Echtzeit.

In der Tuning-Werkstatt kannst du unter anderem **Hochverdichtungsrotoren**, einen **Street Port**, **Sport-Seitenplatten** und einen **2-in-1-Krümmer** ausprobieren. Es gibt 30 Teile und drei getrennte Setups. Für den Vergleich mit der Serie empfiehlt sich ein zweites Setup mit Sperrdifferenzial und Drift-Lenkgetriebe.

[Frontansicht auf Costa Sol](docs/screenshots/Akari-CostaSol.jpg) · [Händler](docs/screenshots/Akari-Haendler.jpg) · [Tuning-Werkstatt](docs/screenshots/Akari-Werkstatt.jpg)

## Briston Seven · 565 kg mit Heckantrieb

[**Kostenlose Probefahrt auf Passo Nero öffnen**](https://shogimoto.github.io/ApexGarage/?probe=briston&strecke=nero) · [Blender-Modell herunterladen](https://github.com/shogimoto/ApexGarage/raw/refs/heads/main/blender/Briston-Seven.blend)

![Briston Seven auf Costa Sol mit freistehenden Rädern, Doppelquerlenkern und Seitenauspuff](docs/screenshots/Briston-Seven.jpg)

Starte beim Händler mit **X** am Xbox-Controller oder **T** auf der Tastatur. **B** oder **H** bringt dich zum Händler zurück. Der offene Zweisitzer kostet **37.500 Cr.** und ist mit dem Startguthaben erhältlich.

Der Seven hat 2,29 m Radstand und reagiert schon auf kleine Bewegungen des linken Sticks. Probiere eine Kehre zuerst mit **Stabilitätshilfe**. Öffne dann die Pause mit der Menütaste oder **Esc** und schalte die Hilfe aus. Wenn du bei stark eingeschlagenen Rädern zu früh Vollgas gibst, verliert die Hinterachse Seitenführung. Öffne die Lenkung und erhöhe den Druck auf **RT** allmählich.

Aus der Verfolgeransicht gelangst du mit **viermal Y** oder **viermal C** ins Cockpit. Lenkrad, Hände, Drehzahlmesser und Tacho folgen der Simulation. Der 2,0-Liter-Vierzylinder dreht bis 8.600 U/min. Die Abgaspulse laufen in der Motorsimulation durch einen 4-2-1-Krümmer zum kurzen Seitenauspuff rechts vom Fahrer.

![Cockpit des Seven mit analogen Instrumenten und Spiegeln auf Passo Nero](docs/screenshots/Briston-Cockpit.jpg)

Probiere in der Karriere **I2 · Leichtfüßig am Pass**. Der Seven liegt deutlich unter der Grenze von 1.400 kg. In der Werkstatt stehen für jeden Verbrenner 30 Teile und drei Setups zur Verfügung. Beim Seven kannst du unter anderem Einzeldrosselklappen, einen Titan-Seitenauspuff und leichtere Karosserieteile montieren.

[Seven beim Händler](docs/screenshots/Briston-Haendler.jpg) · [Verfolgeransicht im Bergdorf](docs/screenshots/Briston-Fahrt.jpg)

## Karriere mit 20 Veranstaltungen

[**Rennkalender öffnen**](https://shogimoto.github.io/ApexGarage/?karriere)

Wähle in der Garage **Karriere**. Beim **Küstendebüt** fährst du eine Runde auf Costa Sol gegen sieben KI-Fahrer. Dein Velora GT-S und dein Orsini 500 R sind in Serie zugelassen. Wähle **Zum Start** mit **A** oder **Enter** und gib in der Startaufstellung mit **RT** oder **W** Gas.

![Rennkalender mit Clubrennen, Startbedingungen und Prämien](docs/screenshots/Karriere-Kalender.jpg)

Die fünf Stufen umfassen **15 Einzelrennen und 5 Meisterschaften** mit insgesamt 29 Läufen. Für den Zieleinlauf gibt es einen Stern, fürs Podium zwei und für den Sieg drei. In Meisterschaften zählt dafür die Gesamtplatzierung. Du kannst Rennen beliebig oft wiederholen. Die reguläre Prämie gibt es für jeden Lauf, den Sternbonus nur bei einer Verbesserung. Insgesamt sind **60 Sterne und 5 Pokale** möglich.

| Stufe | Lizenz | Meisterschaft | Läufe | Je neuem Stern |
| --- | --- | --- | ---: | ---: |
| Clubrennen | frei | Clubpokal | 2 | 500 Cr. |
| Regionalserie | B | Alpenpokal | 2 | 800 Cr. |
| Sportwagen | A | Pazifikpokal | 3 | 1.200 Cr. |
| International | I | Kontinentalpokal | 3 | 1.500 Cr. |
| Elite | S | Apex-Weltfinale | 4 | 2.000 Cr. |

Mit **4 Sternen derselben Stufe** öffnest du die Meisterschaft. Für die nächste Stufe brauchst du **6 Sterne** in der aktuellen Stufe, ihre abgeschlossene Meisterschaft und die passende [Lizenz](https://shogimoto.github.io/ApexGarage/?lizenz). Bereits bestandene Prüfungen zählen. Bei gesperrten Veranstaltungen führt dich die gelbe Schaltfläche zur fehlenden Aufgabe.

Beim ersten Gesamtpodium im **Alpenpokal** gewinnst du den **Falken S92**, im **Pazifikpokal** den **Kairo R34-X**. Besitzt du das jeweilige Auto bereits, erhältst du einmalig seinen Kaufpreis von 42.000 bzw. 65.000 Cr.

![Rennplan, Preisauto und Punkte im Alpenpokal](docs/screenshots/Karriere-Alpenpokal.jpg)

### Rennkalender bedienen

| Aktion | Xbox-Controller | Tastatur |
| --- | --- | --- |
| Stufe wechseln | LB / RB | ← / → |
| Veranstaltung wählen | Linker Stick oder Steuerkreuz ↑ ↓ | ↑ / ↓ |
| Zugelassenes Auto oder Setup wechseln | X | F |
| Regeln, Rennplan und Punktestand anzeigen | Y | I |
| Bestätigen und zum Start wechseln | A | Enter |
| Zurück | B | Esc |
| Laufende Serie unter „Regeln & Wertung“ zurücksetzen | X, dann A | R, dann Enter |

Die Fahrzeugvorgaben gelten für dein Auto. Der Kalender bietet dir die zugelassenen Wagen aus deiner Garage mit aktivem Setup oder in Serie an. So kannst du trotz montierter Tuningteile an einem Serienrennen teilnehmen. Deine Werkstatt, deine Fahrzeugwahl und die Einstellungen für freie Rennen bleiben erhalten.

Die Plätze 1 bis 8 erhalten pro Lauf **10, 8, 6, 5, 4, 3, 2 und 1 Punkt**. Bei gleicher Summe zählen zuerst die Siege, danach die zweiten Plätze und so weiter. Bleibt es beim Gleichstand, entscheidet der letzte Lauf. Nach jedem Lauf speichert das Spiel den Zwischenstand, das Auto und die montierten Teile im Browser. Über **Fortsetzen** kehrst du zum nächsten Lauf zurück. Ein Neustart der Serie löscht den Zwischenstand und erhält deine Bestleistung und Prämien.

![Endstand des Clubpokals mit Einzelrennen und Gesamtwertung](docs/screenshots/Karriere-Clubpokal.jpg)

## Fahrschule mit 16 Lizenzprüfungen

[**Erste Prüfung starten**](https://shogimoto.github.io/ApexGarage/?lizenz=B1) · [**Mit der nächsten offenen Aufgabe weitermachen**](https://shogimoto.github.io/ApexGarage/?lizenz)

Wähle in der Garage **Lizenzprüfungen**. Die Fahrschule stellt dir für jede Aufgabe ein Serienauto bereit, auch wenn du es noch nicht besitzt. Bei **B1** fährst du den Velora GT-S aus dem Stand über 150 Meter. Bestätige mit **A** oder **Enter** und gib mit **RT** oder **W** Gas. Erst dann startet die Uhr.

![Prüfungsübersicht mit Lizenzfortschritt und Medaillenzeiten](docs/screenshots/Lizenz-Fahrschule.jpg)

| Lizenz | Aufgaben | Bonus |
| --- | --- | ---: |
| B · Grundlagen | Beschleunigen, Zielbremsen, Scheitelpunkt, Slalom | 2.000 Cr. |
| A · Fahrtechnik | Kehre am Passo Nero, Bremsen bei Nässe, Brückensprint, Küstenpassage | 3.000 Cr. |
| I · International | Nachtslalom, Bremsen im Gefälle, Bergpassage, Stadtsektor | 5.000 Cr. |
| S · Superlizenz | Je eine ganze Runde auf Costa Sol, Passo Nero, Neo Tokyo und Silver Valley | 10.000 Cr. |

Innerhalb einer Klasse ist die Reihenfolge frei. Wenn du in allen vier Aufgaben mindestens Bronze holst, erhältst du die Lizenz und schaltest die nächste Klasse frei. Freie Rennen und Zeitfahren bleiben von Anfang an verfügbar. Erworbene Lizenzen findest du auch im Fahrerprofil.

| Aktion | Xbox-Controller | Tastatur |
| --- | --- | --- |
| Klasse wechseln | LB / RB | ← / → |
| Aufgabe wählen | Steuerkreuz ↑ ↓ oder linker Stick | ↑ / ↓ |
| Bestätigen | A | Enter |
| Gas / Bremse | RT / LT | W / S |
| Prüfung wiederholen | X | R |
| Lauf abbrechen und zur Übersicht | B | Q |
| Pause | Menü | Esc oder P |
| Ergebnis schließen oder Fahrschule verlassen | B | Esc |

In den Lizenzprüfungen zeigen **orange-weiße Hütchen** den Weg. Die Anzeige unter dem Fahrzeug nennt die Entfernung und bei jedem Tor die nächste Seite.

- [**B2 · Punktlandung**](https://shogimoto.github.io/ApexGarage/?lizenz=B2) und [**A2 · Bremsen bei Nässe**](https://shogimoto.github.io/ApexGarage/?lizenz=A2) haben am Bremspunkt je drei Hütchen links und rechts. Bremse dort kräftig. Halte zwischen den beiden Hütchenreihen vor der quer stehenden Abschlussreihe an.
- Beim [**Slalom in Silver Valley**](https://shogimoto.github.io/ApexGarage/?lizenz=B4) liegt das erste Tor links, beim [**Nachtslalom in Neo Tokyo**](https://shogimoto.github.io/ApexGarage/?lizenz=I1) rechts. Fahre jeweils durch die Öffnung zwischen den beiden Hütchenpaaren.
- Bei Aufgaben mit fliegender Zieldurchfahrt verengen sich die seitlichen Reihen leicht. Auf Höhe der doppelten Hütchen endet die Zeitmessung.

Der Versuch endet, wenn du ein Tor verfehlst, über die Randsteine hinausfährst oder mehr als vier Meter zurücksetzt.

![Drei orange-weiße Hütchen je Seite zeigen den Bremspunkt in Silver Valley](docs/screenshots/Lizenz-Bremsen.jpg)

[Haltezone in Silver Valley](docs/screenshots/Lizenz-Haltezone.jpg) · [Slalom bei Tag](docs/screenshots/Lizenz-Slalom.jpg) · [Nachtslalom in Neo Tokyo](docs/screenshots/Lizenz-Nachtslalom.jpg)

Bronze bringt 600 Cr., Silber 1.000 Cr. und Gold 1.600 Cr. pro Prüfung. Bei einer besseren Medaille bekommst du die Differenz. Zusammen mit den vier einmaligen Lizenzboni kannst du **45.600 Cr.** verdienen. Beim Verlassen der Prüfung erhältst du dein eigenes Fahrzeug mit deinem Setup und deine bisherige Strecke zurück. Die Fahrschule speichert ihre Zeiten getrennt von deinen Renn- und Zeitfahrdaten.

![Gold und Freischaltung der nächsten Lizenzklasse](docs/screenshots/Lizenz-Ergebnis.jpg)

## Silver Valley in der Sierra Nevada

[**Silver Valley kostenlos im Falken S92 testen**](https://shogimoto.github.io/ApexGarage/?probe=falken&strecke=silver) · [Blender-Szene herunterladen](https://github.com/shogimoto/ApexGarage/raw/refs/heads/main/blender/SilverValley.blend)

Starte die Probefahrt beim Händler mit **X** am Xbox-Controller oder **T** auf der Tastatur. Mit **B** oder **H** kommst du zurück. Beim Verlassen des Händlers kehrst du zu deiner bisherigen Strecke zurück.

Für ein Rennen mit deinem eigenen Auto öffnest du die **Streckenauswahl**. Drücke von Costa Sol aus zweimal **LB** oder zweimal **←**, um Silver Valley auszuwählen. Bestätige mit **A** oder **Enter** und wähle **Rennen**.

![Die rote Hängebrücke über dem Silver Lake in der Streckenvorschau](docs/screenshots/SilverValley-Auswahl.jpg)

## Falken S92 auf Passo Nero

[**Kostenlose Probefahrt auf Passo Nero öffnen**](https://shogimoto.github.io/ApexGarage/?probe=falken&strecke=nero) · [Blender-Modell herunterladen](https://github.com/shogimoto/ApexGarage/raw/refs/heads/main/blender/Falken-S92.blend)

Der Link öffnet den Fahrzeughändler mit ausgewähltem **Falken S92**. Drücke **X** am Xbox-Controller oder **T** auf der Tastatur, um die Probefahrt zu starten. Mit **B** oder **H** kommst du zurück zum Händler. Sobald du den Händler verlässt, ist wieder deine zuvor gewählte Strecke aktiv. Der Link kauft kein Auto und ändert deine Bestzeiten nicht.

![Falken S92 in Solarorange mit Carbon-Dach und ausgestellten Radhäusern](docs/screenshots/Falken-Haendler.jpg)

Der **4,0-Liter-V8-Saugmotor** dreht bis **8.400 U/min**. Er leistet in der Simulation **425 PS** und erreicht **396 Nm**. Die acht Zylinder verwenden eigene Ansaugkanäle und Krümmerrohre. Das Sechsganggetriebe schaltet bei 8.280 U/min hoch. Auf der Startgeraden von Costa Sol erreicht der Serienwagen in der Simulation nach rund 4,3 Sekunden 100 km/h.

Die Achsen teilen sich im Stand das Gewicht zu gleichen Teilen. Der Radstand beträgt 2,76 m. Beim Beschleunigen aus einer Kehre können die angetriebenen Hinterräder seitliche Haftung verlieren. Nimm das Gas etwas zurück und lenke kurz gegen, um das Heck wieder einzufangen.

![Falken S92 am Start von Passo Nero](docs/screenshots/Falken-PassoNero.jpg)

Der S92 kostet **42.000 Cr.** Bei einem neuen Spiel bleiben nach dem Kauf **3.000 Cr.** übrig. In der Tuning-Werkstatt stehen 30 Teile und drei Setups zur Verfügung. Die Carbon-Airbox, die acht gleich langen Fächerkrümmer und das Sportsteuergerät sind auf den V8 abgestimmt. Das Sportsteuergerät behält den Begrenzer bei 8.400 U/min. Die serienmäßige Carbon-Dachhaut bleibt beim Lackieren sichtbar. Der GT-Heckflügel ersetzt die Carbonlippe am Kofferraum.

## Modelle in Blender öffnen

[**Alle 24 Blender-Szenen herunterladen · ZIP (48,57 MiB)**](dist/ApexGarage-Blender.zip?raw=true)

Entpacke das Archiv und öffne die gewünschte Datei in Blender 4.3.2 oder neuer. Im Spiel siehst du die Teile beim Händler, in der Garage und auf der Strecke. In der Tuning-Werkstatt kannst du etwa den GT-Heckflügel auswählen und mit dem rechten Stick um das Auto schwenken.

![Der Kairo R34-X auf dem Drehteller im Fahrzeughandel](docs/screenshots/Showroom-Kairo.jpg)

| Blender-Datei | Inhalt |
| --- | --- |
| [Showroom.blend](blender/Showroom.blend) | Händlerstudio mit Drehteller, Lichtfeldern, Wandlamellen und Apex-Logo |
| [Velora-GT-S.blend](blender/Velora-GT-S.blend), [Orsini-500R.blend](blender/Orsini-500R.blend), [Kairo-R34-X.blend](blender/Kairo-R34-X.blend), [Falken-S92.blend](blender/Falken-S92.blend), [Briston-Seven.blend](blender/Briston-Seven.blend), [Akari-RX-8R.blend](blender/Akari-RX-8R.blend), [Scuderia-Veloce.blend](blender/Scuderia-Veloce.blend), [Detroit-Venom.blend](blender/Detroit-Venom.blend), [Luma-E.blend](blender/Luma-E.blend) | Die neun spielbaren Autos mit separaten Radgruppen und Karosserien |
| [CostaSol-Vmax.blend](blender/CostaSol-Vmax.blend) | Küstenbrücke mit Fahrbahn, Schrägseilen, Messportal und Leuchtturminsel |
| [Anbauteile.blend](blender/Anbauteile.blend) | Modellspezifische Frontsplitter, Heckflügel, Diffusoren und Endrohre sowie gemeinsame Schmiedefelgen, Keramikbremsen und drei Reifensätze |
| [Tuning.blend](blender/Tuning.blend), [Kairo-Teile.blend](blender/Kairo-Teile.blend) und [Akari-Teile.blend](blender/Akari-Teile.blend) | Einzelmodelle für die Werkstatt mit je fünf zusätzlichen Teilen für Kairo und Akari |
| [Venom-Teile.blend](blender/Venom-Teile.blend) | Steuergerät, Kompressor-Riemenscheibe, Ladeluftkühler, Langrohrkrümmer und Lamellensperre |
| [Rennbetrieb.blend](blender/Rennbetrieb.blend) | Startampel mit fünf Leuchtenpaaren, Startaufstellung mit sieben Gegnern und ihren Kennzeichen, Innenrückspiegel, orange-weißes Verkehrshütchen, Rad für große Entfernungen, Grasbüschel, Tannenkronen, Himmel und Kontaktfläche für den Fahrzeugschatten |
| [Garage.blend](blender/Garage.blend) | Box 01 mit Werkstatteinrichtung |
| [CostaSol.blend](blender/CostaSol.blend), [PassoNero.blend](blender/PassoNero.blend), [NeoTokyo.blend](blender/NeoTokyo.blend), [SilverValley.blend](blender/SilverValley.blend), [RedCanyon.blend](blender/RedCanyon.blend), [Schwarzwaldring.blend](blender/Schwarzwaldring.blend) | Die sechs Strecken mit ihren Gebäuden und Landschaften |

![Velora GT-S mit Anbauteilen und Schmiedefelgen](docs/screenshots/Velora-Anbauteile.jpg)

Die sieben Gegner verwenden im Spiel dasselbe Velora-Grundmodell aus Costa Sol. Jeder Wagen hat eine eigene Lackierung und ein dreidimensionales Kennzeichen. Die Lampen schalten mit dem Startsignal. Das Spiegelglas zeigt die laufende Rückkamera. Wind, Schatten, Reflexionen und Beleuchtung berechnet das Spiel zur Laufzeit. Hinweise, Karte und Rennanzeigen bleiben als Benutzeroberfläche separat.

![Startfeld mit Innenrückspiegel und Fahrerkennzeichen auf Costa Sol](docs/screenshots/Rennbetrieb.jpg)

## Kairo R34-X

Unter **Fahrzeughändler → Kairo R34-X** kannst du das Coupé sofort auf der gewählten Strecke testen. Drücke **X** auf dem Xbox-Controller oder **T** auf der Tastatur. **B** oder **H** bringt dich zum Händler zurück. Fahrzeugwahl, Guthaben und Bestzeiten bleiben bei der Probefahrt erhalten.

![Kairo R34-X mit indigoblauem Werkslack beim Fahrzeughändler](docs/screenshots/Kairo-Haendler.jpg)

Der Kairo kostet **65.000 Cr.** Velora und Orsini stehen von Anfang an frei zur Verfügung. Beim Start mit 45.000 Cr. fehlen noch 20.000 Cr. Ein Sieg über drei Runden auf Costa Sol mit mittlerer KI-Stärke reicht dafür. Beim Händler bestätigst du den Kauf mit **A** oder **Enter** und anschließend im Kaufdialog. Mit **B** oder **Esc** kannst du dort noch abbrechen. Nach dem Kauf steht der Kairo dauerhaft in deiner lokalen Garage und lässt sich mit **LB / RB** auswählen.

### Fahren mit Biturbo und Allrad

Der 2,6-Liter-Reihensechszylinder leistet in Serie **320 PS** und erreicht **338 Nm**. Je drei Zylinder speisen einen Turbolader. Die beiden Turbinen laufen bei steigender Last zeitverzögert hoch. Beim Gaswegnehmen öffnet das Schubumluftventil. Der Motor nutzt dieselbe Zylinder- und Rohrsimulation wie die anderen Autos. Für die Turbolader berechnet das Spiel Druckaufbau, Ladeluftkühlung und Druckabbau mit einem vereinfachten Modell.

Oberhalb des Drehzahlmessers siehst du den Ladedruck in bar und die Drehmomentverteilung in Prozent. **AWD 35 / 65** bedeutet 35 % vorn und 65 % hinten. Beim Beschleunigen und auf nasser Fahrbahn kann der Antrieb mehr Kraft an die Vorderräder leiten. Die Handbremse entkoppelt den Vorderachsantrieb.

![Kairo in Neo Tokyo mit Allrad- und Ladedruckanzeige](docs/screenshots/Kairo-NeoTokyo.jpg)

### Fünf Teile speziell für den Kairo

Der Kairo hat 30 Werkstattplätze. Die folgenden fünf Teile ersetzen die entsprechenden Teile der anderen Modelle.

| Kategorie | Teil | Preis | Wirkung |
| --- | --- | ---: | --- |
| Motor | Ladedrucksteuerung | 6.700 Cr. | Zusätzliche 0,23 bar und 240 U/min bis zum Begrenzer |
| Motor | Renn-Biturbo | 26.700 Cr. | Zwei größere Turbolader mit bis zu 1,96 bar ohne Zusatzsteuerung und späterem Ansprechen |
| Gaswechsel | Ladeluftkühler | 4.300 Cr. | Dichtere Ladeluft und schnellerer Druckaufbau |
| Gaswechsel | Twin-Downpipes | 5.200 Cr. | Voller Ladedruck 280 U/min früher |
| Antrieb | Aktives Mittendifferenzial | 7.200 Cr. | Schnellere Kraftverteilung und bis zu 50 % vorn statt 45 % |

![Vorschau des Renn-Biturbos in der Werkstatt](docs/screenshots/Kairo-Biturbo.jpg)

Für einen direkten Vergleich lasse **Setup A** in Serie und montiere in **B** den Renn-Biturbo. Der virtuelle Prüfstand zeigt dafür 634 PS. Mit allen zehn Teilen aus Motor und Gaswechsel erreicht der Kairo im Spiel 900 PS. Probiere auf dem feuchten Asphalt in Neo Tokyo auch Regenreifen und das aktive Mittendifferenzial aus.

## Tuning-Werkstatt

Wähle im Hauptmenü mit **LB / RB** ein Auto aus deiner Garage. Öffne anschließend die **Tuning-Werkstatt**. Bei der Auswahl eines Teils siehst du die Werte deines aktuellen Setups und die Vorschau mit dem neuen Teil. Beim Velora erhöht der Twin-Scroll-Turbo zum Beispiel die simulierte Spitzenleistung von 319 auf 454 PS und das Gewicht um 24 kg.

![Vergleich von Serie und Turbo im Velora GT-S](docs/screenshots/Tuning-Turbo.jpg)

Du startest mit **45.000 Cr.** für alle Fahrzeuge zusammen. Mit **X** kannst du das ausgewählte Teil vor dem Kauf kostenlos auf deiner aktuellen Strecke ausprobieren, auch wenn dein Guthaben dafür noch nicht reicht. **B** bringt dich zum selben Teil zurück. Probefahrten verändern weder das Guthaben noch die Bestzeiten.

| In der Werkstatt | Xbox | Tastatur |
| --- | --- | --- |
| Kategorie wechseln | LB / RB | ← / → |
| Teil auswählen | Steuerkreuz ↑ ↓ oder linker Stick | ↑ / ↓ |
| Kauf bestätigen, ein- oder ausbauen | A | Enter |
| Probefahrt starten | X | T |
| Von der Probefahrt zurückkehren | B | H |
| Zwischen Setup A, B und C wechseln | Y | F |
| Aktives Setup auf Serie zurücksetzen | Rechten Stick drücken und mit A bestätigen | R und Enter |
| Abbrechen oder Werkstatt verlassen | B | Esc |

Jedes Fahrzeug hat ein eigenes Teilelager und **drei automatisch gespeicherte Setups**. Du zahlst für ein Teil einmal pro Fahrzeug. Danach kannst du es beliebig oft ausbauen und in allen drei Setups nutzen. Die Auswahl von Reifen, Achsübersetzung und Federung ersetzt jeweils die zuvor gewählte Variante. Beim Zurücksetzen bleiben alle Käufe und die beiden anderen Setups erhalten.

![Vorschau des GT-Heckflügels mit montierten Schmiedefelgen](docs/screenshots/Tuning-Aero.jpg)

### Die 30 Teile von Velora, Orsini und Falken

| Kategorie | Verfügbare Teile |
| --- | --- |
| Motor | Sportsteuergerät, Schmiedekolben, Sportnockenwellen, Sportzylinderkopf, Twin-Scroll-Turbo |
| Gaswechsel | Sportluftfilter, Carbon-Airbox, Fächerkrümmer, Sportkatalysator, Titan-Abgasanlage |
| Antrieb | Sperrdifferenzial, kurze Achse, lange Achse, Rennkupplung, leichtes Schwungrad |
| Fahrwerk | Sportfedern, Gewindefahrwerk, Stabilisator vorn, Stabilisator hinten, Sportlenkgetriebe |
| Bremsen & Reifen | Sportbremsbeläge, Keramikbremse, Sportreifen, Rennslicks, Regenreifen |
| Leichtbau & Aero | Carbon-Karosserie, Schmiedefelgen, Frontsplitter, Heckdiffusor, GT-Heckflügel |

**Tipp für Neo Tokyo** – Lass Setup A in Serie und montiere in B die Regenreifen. Vergleiche den Bremspunkt für die erste Rechtskurve. Auf trockenem Asphalt in Costa Sol haben die Rennslicks mehr Grip. Die Werte beruhen auf dem Fahrmodell des Spiels.

Abgeschlossene Rennen bringen je nach Strecke, Rundenanzahl, KI-Stärke und Platzierung Credits. Im Zeitfahren erhältst du pro abgeschlossener Runde eine Prämie, auf Costa Sol etwa 1.700 Cr. Für jedes Auto und jede Strecke speichert das Spiel eine Serienbestzeit und eine gemeinsame Bestzeit aller getunten Setups. Das Fahrerprofil zeigt die zur aktuellen Ausstattung passende Zeit.

## Streckenauswahl

Öffne in der Garage **Streckenauswahl** oder klicke oben rechts auf den Streckennamen. **LB / RB** oder **← / →** wechseln den Kurs. **Y** oder **F** schalten zwischen drei Kameraperspektiven um. Mit **A** oder **Enter** übernimmst du den Kurs für Rennen, Zeitfahren und Probefahrten. Mit **B** oder **Esc** kehrst du ohne Änderung zurück. Die gelben Abschnitte auf der Karte zeigen die Tunnel und die Galerie.

| Strecke | Länge | Höhenunterschied | Besonderheiten |
| --- | ---: | ---: | --- |
| Costa Sol | 2,53 km | 50 m | Küstenstraße, Hafen und 80 m lange Galerie |
| Passo Nero | 4,23 km | 145 m | Bergdorf, Serpentinen, zwei Felstunnel und Viadukt über dem Lago Nero |
| Neo Tokyo | 3,79 km | 28 m | Nachtkurs mit Neonreklamen, Shiosai-Brücke und 220 m langem Minato-Tunnel |
| Silver Valley | 5,77 km | 94 m | Lange Startgerade, 200 m langer Echo-Rock-Tunnel und 456 m lange Hängebrücke |
| Red Canyon | 4,80 km | 95 m | Drei Felstore, schnelle Gefällestrecke und eine enge doppelte Linkskurve |
| Schwarzwaldring | 6,80 km | 185 m | 32 Kurven, Blindkuppen, Bodenwellen und Kompressionen im Tannenwald |

![Neo Tokyo in der Streckenauswahl](docs/screenshots/NeoTokyo-Auswahl.jpg)

Das Spiel speichert die letzte Streckenwahl. Zeitfahrbestzeiten aus älteren Spielständen bleiben als Serienzeiten auf dem jeweiligen Kurs erhalten. Siege und Podestplätze zählen über alle sechs Kurse hinweg.

### Eine Runde auf dem Schwarzwaldring

1. **Start bis Sägewerk** · Hinter dem Zielbogen geht es bergauf. Die dritte Kurve zieht auf der Kuppe nach links. Bremse vor der Kuppe, solange die Reifen noch voll belastet sind. Nach dem schnellen Rechtsbogen am Hang wird Kurve 7 deutlich enger.
2. **Mühlbach bis Hochwald** · Nimm Schwung aus den vier Linkskurven mit. Hinter Mühlbach geht es in drei Rechtsbögen zum höchsten Abschnitt auf 185 m. An der Tribüne beginnt die blinde Abfahrt.
3. **Höllenstich und Kessel** · Im Gefälle vor Kurve 19 verlängert sich der Bremsweg. Die nächste lange Linkskombination führt in die Kompression am Kessel. Lass Platz für den schnellen Wechsel nach rechts und zurück nach links.
4. **Hofsteige und Zielkehre** · Bleib im letzten Gefälle rechts für die Linkskurven 30 und 31. Vor der engen Zielkehre wechselst du nach links. Wenn du die Uhr der Rennleitung siehst, kannst du die Lenkung zur Zielgeraden öffnen.

![Tribünen und Rennleitung an der Startgeraden des Schwarzwaldrings](docs/screenshots/Schwarzwaldring-Start.jpg)

### Eine Runde in Red Canyon

1. **Start und Kurven 1–4** · Zwischen Motel und Tankstelle beschleunigst du auf der Startgeraden. Das erste Felstor steht kurz vor der 100-m-Tafel. Bleib vor der ersten Rechtskurve links und richte das Auto nach der zweiten Rechtskurve früh für den Wechsel nach links aus.
2. **Kurven 5–9** · Nach dem engeren sechsten Bogen steigt die Straße durch das zweite Tor an. In der doppelten Linkskurve erreichst du das Plateau auf 95 m. Die folgende Rechtskurve öffnet sich zur langen Bergabgeraden.
3. **Kurven 10–13** · Auf der rund 530 m langen Geraden kannst du zum Überholen ausscheren. Bremse nach dem dritten Felstor früh genug für den Rechtsbogen am Ende des Gefälles. Nach der nächsten Kuppe folgen die beiden engsten Linkskurven.
4. **Kurven 14–16** · Am Wasserturm vorbei führen drei Rechtsbögen zurück zur Tribüne und zur Rennleitung. Bleib mit den Hinterrädern innerhalb der rot-weißen Randsteine. Im Sand wirbelt Staub auf und die Reifen verlieren Grip.

![Die lange Bergabgerade zwischen Kurve 9 und Kurve 10 führt durch das dritte Felstor.](docs/screenshots/RedCanyon-Gerade.jpg)

### Eine Runde in Silver Valley

Die fiktive Strecke in der kalifornischen Sierra Nevada beginnt zwischen Haupttribüne und Boxengasse. Lass das Auto nach der letzten Kurve weit nach außen laufen, damit du möglichst viel Geschwindigkeit auf die lange Gerade mitnimmst. Orientiere dich vor der ersten Rechtskurve an den Bremstafeln.

![Startfeld in Silver Valley mit dem Falken S92](docs/screenshots/SilverValley-Start.jpg)

Auf dem Weg durch den Wald folgt nach der langen Rechtskurve eine Linkskurve. Bremse vor dem Einlenken und beschleunige schon im Anstieg zum Tunnel.

![Falken S92 beim Anstieg durch den Bergwald](docs/screenshots/SilverValley-Bergfahrt.jpg)

Bei Kilometer 1,24 beginnt der Echo-Rock-Tunnel. Die Fahrbahn steigt darin um knapp 18 Meter an. Hör beim Einfahren auf den Nachhall und wechsle die Fahrbahnseite, um die Reflexionen der beiden Wände zu vergleichen. Der höchste Punkt liegt hinter dem Ausgang kurz vor der ersten engen Rechtskehre.

![Das Portal des Echo-Rock-Tunnels mit Fahrtrichtungspfeilen](docs/screenshots/SilverValley-Tunnel.jpg)

Nach der Bergabpassage führt die rote Hängebrücke über den Silver Lake. Bleib vor dem Brückenende links, um den weiten Rechtsbogen am anderen Ufer anzufahren. Im letzten Abschnitt wechseln sich kurze Geraden und enge Kurven ab.

### Neo Tokyo bei Nacht

Von Costa Sol aus erreichst du **Neo Tokyo** mit zweimal **RB** oder zweimal **→** in der Streckenauswahl. Bestätige mit **A** oder **Enter**. In der Vorschau zeigt **Y** oder **F** nacheinander die Startgerade, die Shiosai-Brücke und den Minato-Tunnel.

![Rennstart in Neo Tokyo](docs/screenshots/NeoTokyo-Start.jpg)

Bremse auf der Startgeraden früh für die Rechtskurve am rot beleuchteten Funkturm. Auf dem feuchten Asphalt haben die Reifen neun Prozent weniger Haftung. Die KI berücksichtigt das bei den Kurvengeschwindigkeiten und Bremspunkten. Die Strecke führt über die Bucht und nach der Abfahrt bei Kilometer 2,36 in den Minato-Tunnel. Die Laufzeiten der Schallreflexionen hängen von der seitlichen Position des Autos und der 6,40 m hohen Decke ab.

![Shiosai-Brücke in Neo Tokyo](docs/screenshots/NeoTokyo-Bruecke.jpg)

Unter **Einstellungen** kannst du die Lichtstimmung zwischen **Dynamisch**, **Blaue Stunde**, **Violette Nacht** und **Mitternacht** wechseln. Auf der Tastatur geht das während der Fahrt auch mit **L**. Die Scheinwerfer bleiben in Neo Tokyo an.

### Die Tunnel von Passo Nero

![Passo Nero in der Streckenauswahl](docs/screenshots/PassoNero-Auswahl.jpg)

Die **Galleria del Granito** beginnt 1,29 km hinter der Zeitmesslinie. Sie ist 256 m lang und 8,60 m hoch. Die **Galleria del Lago** folgt nach 2,35 km. Sie ist 200 m lang und 7,70 m hoch. Vor den Portalen schaltet das Spiel das Fahrlicht ein.

In der Röhre hörst du den Motor, den nächsten Gegner und Reifenreflexionen von beiden Seitenwänden und der Decke. Fahre im Zeitfahren mit Kopfhörern einmal in der Mitte und einmal näher an der rechten Wand. Die rechte Reflexion kommt bei geringerem Abstand früher an. Der Nachhall klingt am Ausgang aus. Falls der Browser den Ton beim Start blockiert, klicke ins Spielfenster.

![Passo Nero mit Startfeld und Rückspiegel](docs/screenshots/PassoNero-Start.jpg)

## Stufe 3 · Garage

![Kairo R34-X in der Garage mit gewählter Strecke Neo Tokyo](docs/screenshots/Kairo-Garage.jpg)

Mit **LB** und **RB** wechselst du im Hauptmenü direkt dein aktives Auto. Unter **Meine Fahrzeuge** kannst du die technischen Daten vergleichen, bevor du mit **A** bestätigst oder mit **B** abbrichst. Beim **Fahrzeughändler** startet **X** eine unverbindliche Testfahrt.

Die **Lackierung** bietet für jedes Modell den Werkslack und fünf weitere Farben. Mit **A** speicherst du den gewählten Lack auch für die Strecke. **B** verwirft die Vorschau. Im **Fahrerprofil** stehen deine bisherigen Bestzeiten aus dem Zeitfahren. Das Spiel zählt auch abgeschlossene Rennen, Siege und Podestplätze. Über **Einstellungen** erreichst du unter anderem Lenkempfindlichkeit, Licht, Spiegel und Motorlautstärke.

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

### Grafik und Bildrate

Öffne **Einstellungen** in der Garage oder das Pausenmenü auf der Strecke mit **P** oder der **Menütaste** am Xbox-Controller. Unter **Grafik** kannst du die Kantenglättung jederzeit ändern. Die Auswahl wird sofort übernommen und gespeichert.

| Kantenglättung | Wirkung |
| --- | --- |
| Aus | Spart Rechenleistung. An schrägen Kanten sind Stufen sichtbar. |
| FXAA | Glättet das fertige Bild. Feine Details können weicher wirken. |
| MSAA | Glättet die Kanten der 3D-Modelle mit bis zu vier Abtastungen pro Pixel. Die Anzeige nennt die vom Gerät unterstützte Stufe. |

Das Spiel wählt zunächst **MSAA**, bei fehlender Unterstützung **FXAA**. Mit **FPS im HUD anzeigen** blendest du während der Fahrt links oben die Bilder pro Sekunde ein. Die Anzeige ist anfangs ausgeschaltet. Sie aktualisiert sich etwa zweimal pro Sekunde. Nach dem Start und nach einer Pause erscheint bis zur ersten Messung ein Strich.

## Offline spielen

[**Spiel herunterladen · ZIP (34,34 MiB)**](dist/ApexGarage-CostaSol.zip?raw=true) · [Einzelne HTML-Datei](dist/ApexGarage.html?raw=true) · [Bilder der Strecken](docs/screenshots/)

Entpacke die ZIP und öffne `ApexGarage.html` in einem aktuellen Browser mit WebGL 2, etwa Chrome oder Edge. Das Spiel läuft offline. Garage, Karriere, Fahrschule, Tuning-Werkstatt, Fahrzeuge, alle sechs Strecken, Texturen, Schriften und Motorsimulation sind in der HTML-Datei enthalten.

![Probefahrt im Orsini 500 R auf der Startgeraden von Costa Sol](docs/screenshots/CostaSol-Testfahrt.jpg)

## Die erste Runde

Im freien Rennen startest du gegen sieben KI-Fahrer. In den Rennoptionen kannst du eine, drei oder fünf Runden und die KI-Stärke wählen. Über das Pausenmenü erreichst du das Zeitfahren, die Lenkempfindlichkeit und die Einstellungen für Licht und Rückspiegel.

Für eine freie Probefahrt öffnest du den **Händler** in der Garage oder in der Startaufstellung. Die Probefahrt verändert weder deine Auswahl noch deine Bestzeit. Mit **Auswählen** übernimmst du das Auto für Rennen und Zeitfahren.

| Serienmodell | Motor | Leistung | Drehmoment | Masse |
| --- | --- | ---: | ---: | ---: |
| Velora GT-S | 3,5 l V6 | 319 PS | 348 Nm | 1.340 kg |
| Orsini 500 R | 5,0 l V8 | 480 PS | 516 Nm | 1.540 kg |
| Kairo R34-X | 2,6 l R6 Biturbo | 320 PS | 338 Nm | 1.480 kg |
| Falken S92 | 4,0 l V8 | 425 PS | 396 Nm | 1.490 kg |
| Briston Seven | 2,0 l R4 | 221 PS | 202 Nm | 565 kg |
| Akari RX-8R | 1,3 l Zweischeiben-Wankel | 290 PS | 222 Nm | 1.090 kg |
| Scuderia Veloce | 5,2 l V10 | 633 PS | 540 Nm | 1.280 kg |
| Detroit Venom | 6,4 l Kompressor-V8 | 876 PS | 1.020 Nm | 1.820 kg |
| Luma E | Elektromotor | 100 kW (136 PS) | 245 Nm | 1.500 kg |

![Kostenlose Probefahrt mit dem Kairo auf Costa Sol](docs/screenshots/Kairo-Probefahrt.jpg)

## Steuerung auf der Strecke und beim Händler

In der Startaufstellung kommst du mit **B** oder **Esc** zurück in die Garage. Während der Fahrt öffnest du das Pausenmenü und wählst **Zur Garage**. Im Pausenmenü bewegst du dich mit dem linken Stick oder dem Steuerkreuz, änderst Werte mit links und rechts und bestätigst mit A.

| Aktion | Tastatur oder Maus | Xbox |
| --- | --- | --- |
| Rennoptionen in der Startaufstellung | P | X |
| Händler in der Startaufstellung öffnen | H | RB |
| Modell wechseln | ← / → | Steuerkreuz links / rechts |
| Modell drehen | Ziehen oder A / D | Rechter Stick |
| Testfahrt starten | T | X |
| Vmax-Test beim Händler mit dem Veloce starten | V | Y |
| Zurück zum Händler | H | B |
| Fahrzeug auswählen oder Kauf bestätigen | Eingabe | A |
| Beschleunigen | W / ↑ | RT |
| Bremsen, im Stand für Rückwärtsfahrt halten | S / ↓ | LT |
| Lenken | A / D oder ← / → | Linker Stick |
| Handbremse | Leertaste | A |
| Kamera wechseln | C | Y |
| Zurückblicken | V | LB |
| Auf die Strecke zurücksetzen | R | X |
| Pause und Optionen | Esc oder P | Menü |
| Ton umschalten | M | View |

Gekaufte Fahrzeuge, Guthaben, Teilelager, Setups, Fahrzeugwahl, Lack, Optionen, Rennstatistik, Karrieresterne, Zwischenstände, Lizenzfortschritt und Bestzeiten liegen im lokalen Browserspeicher. Online- und Offline-Version speichern diese Daten getrennt. Wenn du bereits gespielt hast, behalte das Browserprofil und möglichst den Dateipfad bei. Je nach Browser kann ein neuer Speicherort einen eigenen Spielstand bekommen.

## Aus dem Quellcode bauen

Zum Spielen reicht die fertige Datei unter [dist](dist/). Für die Entwicklung wurde Node.js 24.22.3 mit npm 11.19.1 verwendet. Die Befehle laufen im Stammverzeichnis des Projekts.

```sh
npm ci
npm test
npm run build
npm run verify
```

- `npm test` prüft alle sechs Strecken, die Menüeingaben, alle neun Motorprofile, die Tunnelreflexionen, den Nachhall, das Audiosignal, die Beschleunigung, die Startampel, die Rennwertung und die Rundenzählung nach dem Zurücksetzen. Die Werkstatttests prüfen die 30 Teile je Verbrenner und die 15 Teile des Luma E, den Fahrzeugkauf, Ladedruck und Allradverteilung, die Speicherung, Prämien, Motorakustik, Beschleunigung und Bremswege bei Nässe und Trockenheit.
- [Die Karrieretests](tests/career.test.cjs) prüfen alle Stufen, Fahrzeugvorgaben, die Pokalwertung, die Wiederaufnahme einer Serie, Preisautos und Sternboni.
- [Die Lizenztests](tests/licenses.test.cjs) fahren alle 16 Aufgaben mit Gas, Bremse und Lenkung in der Spielphysik bis Gold. Sie prüfen außerdem Torüberfahrten, Fehlversuche, Medaillengrenzen, Prämien und Freischaltungen.
- `npm run build` erzeugt `build/ApexGarage.html`. Die verteilten Dateien in `dist/` bleiben dabei unverändert.
- `npm run verify` prüft [SHA256SUMS](SHA256SUMS) und vergleicht einen frischen Build mit der ausgelieferten HTML-Datei. Für einen bytegenauen Vergleich ist die in [.nvmrc](.nvmrc) angegebene Node-Version vorgesehen.

## GitHub Pages

GitHub Pages veröffentlicht den Stammordner des Branches [`gh-pages`](https://github.com/shogimoto/ApexGarage/tree/gh-pages). Für eine neue Spielversion kopierst du die geprüfte `dist/ApexGarage.html` als `index.html` in diesen Branch und pushst die Änderung. Die Datei `.nojekyll` bleibt dort liegen. Änderungen auf `main` allein aktualisieren die Live-Version nicht.

## Projektstruktur

| Pfad | Inhalt |
| --- | --- |
| [src](src/) | Spiellogik, Benutzeroberfläche, Händler, Fahrphysik und WebGL-Darstellung |
| [src/tuning.js](src/tuning.js) und [src/buildCar.js](src/buildCar.js) | Teilekatalog, Käufe, Setups, Prämien und Berechnung der Fahrzeugdaten |
| [src/career.js](src/career.js) und [src/careerMenu.js](src/careerMenu.js) | Rennkalender, Zulassung, Meisterschaften, Sterne und Preisautos |
| [src/licenses.js](src/licenses.js), [src/school.js](src/school.js) und [src/trainingTrack.js](src/trainingTrack.js) | Prüfungen, Bewertung, Fahrschule und Positionen der Hütchen |
| [src/motor.js](src/motor.js) | Eigenständige Motorsimulation und Motorprofile für R4, V6, V8, V10, R6 Biturbo, Zweischeiben-Wankel und Elektromotor |
| [src/acoustics.js](src/acoustics.js) | Laufzeiten der ersten Reflexionen und vereinfachtes akustisches Modell des Nachhalls |
| [assets](assets/) | GLB-Modelle, Texturen und vorberechnete Umgebungsreflexionen |
| [blender](blender/) | Alle 24 Szenen und die Python-Skripte für Blender |
| [tools](tools/) | Modellaufbereitung, HTML-Build und Integritätsprüfung |
| [tests](tests/) | Automatisierte Fahr-, Motor- und Steuerungstests |
| [licenses](licenses/) | Lizenztexte für Three.js, Barlow und Barlow Condensed |

Der Build verarbeitet die GLB-Dateien in `assets/models/`. Änderungen an den Blender-Dateien müssen vor einem neuen Build in die Spielmodelle exportiert werden. Die Rückspiegel verwenden eigene Kameras. Die vorberechneten Panoramen in `assets/probes.bin`, `assets/nero-probes.bin`, `assets/tokyo-probes.bin`, `assets/silver-probes.bin` und `assets/canyon-probes.bin` dienen den Reflexionen auf Lack und Glas.

### Händlerstudio, Velora, Anbauteile und Rennbetrieb

Die folgenden Befehle erstellen die vier Szenen und ihre GLB-Dateien aus den Modellierskripten neu. Sie überschreiben manuelle Änderungen an diesen Dateien. Sichere eigene Anpassungen vorher separat.

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/fitments.py
blender -b --factory-startup --python-exit-code 1 -P blender/trackside.py
blender -b --factory-startup --python-exit-code 1 -P blender/showroom.py
python3 tools/pack_blender.py
npm test
npm run build
```

[fitments.py](blender/fitments.py) übernimmt den Velora aus Costa Sol, trennt seinen Serienflügel ab und erzeugt `Velora.glb` und `Fitments.glb`. [trackside.py](blender/trackside.py) liest die Fahrer aus [race.js](src/race.js) und verwendet den separaten Velora für die Aufstellung. In der Sammlung `05 | Driving school` teilen sich Gummifuß, orangefarbener Kegel und weiße Streifen den Ursprung am Boden. Das Spiel lädt sie aus `Trackside.glb` und richtet jedes Hütchen an der Neigung der Strecke aus. [showroom.py](blender/showroom.py) erzeugt `Showroom.glb`.

Beim manuellen Export der Anbauteile müssen die benutzerdefinierten Eigenschaften `vehicle` und `slot` erhalten bleiben. Die Radteile sind um die Radnabe modelliert. Die übergeordneten Gruppen dienen der Anordnung in Blender. [trim.js](src/trim.js) befestigt die Bremssättel am Radträger, damit sie beim Lenken mitgehen und sich beim Fahren nur die Scheiben mit dem Rad drehen. Die Modelltests laden die GLB-Dateien und prüfen den Einbau sowie die Rückkehr zum Serienzustand bei allen neun Fahrzeugen.

### Detroit Venom in Blender bearbeiten

[Detroit-Venom.blend](blender/Detroit-Venom.blend) enthält die Karosserie, die vier Räder und den Kompressor für [Venom.glb](assets/models/Venom.glb). Bewahre die Drehpunkte und Namen von `DrivePulley` und `IntakePlates` unter `Coachwork`. [coupe.js](src/coupe.js) dreht die Scheibe mit der berechneten Kompressordrehzahl und öffnet die Klappen entsprechend der geregelten Gasstellung. [traction.js](src/traction.js) berechnet den Hinterradschlupf und den Eingriff der Traktionskontrolle.

Die Befehle erzeugen das Fahrzeug, die gemeinsamen Anbauteile sowie die [fünf Werkstattmodelle](blender/Venom-Teile.blend) und ihre Vorschaubilder neu. Sichere manuelle Änderungen an den betroffenen Szenen vor dem Ausführen.

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/venom.py
blender -b --factory-startup --python-exit-code 1 -P blender/fitments.py -- --kits-only
blender -b --factory-startup --python-exit-code 1 -P blender/tuning.py -- --venom
```

### Scuderia Veloce in Blender bearbeiten

[Scuderia-Veloce.blend](blender/Scuderia-Veloce.blend) enthält das Modell für [Veloce.glb](assets/models/Veloce.glb). Bewahre beim Export die Knoten `WingPivot`, `WingRams` und `FrontFlaps` sowie die benutzerdefinierte Eigenschaft `restHeight` des Flügeldrehpunkts. Beim Einbau des Corsa-Flügels übernimmt dieser Drehpunkt das neue Profil.

[CostaSol-Vmax.blend](blender/CostaSol-Vmax.blend) enthält einen 384 Meter langen Brückenabschnitt. [speedway.js](src/speedway.js) wiederholt das Modul während der Fahrt. Für die Reflexionen prüft das Blender-Skript die Fahrbahn und berechnet 96 Panoramen in Abständen von vier Metern. Die Befehle erzeugen die Modelle und Bilder neu. Sichere manuelle Änderungen vorher.

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/veloce.py
blender -b --factory-startup --python-exit-code 1 -P blender/fitments.py -- --kits-only
blender -b --factory-startup --python-exit-code 1 -P blender/strada.py
blender -b blender/CostaSol-Vmax.blend --python-exit-code 1 -P blender/nero_probes.py
python3 tools/pack_blender.py
npm test
npm run build
```

### Akari RX-8R in Blender bearbeiten

[Akari-RX-8R.blend](blender/Akari-RX-8R.blend) enthält den Wagen mit getrennten Radgruppen und abnehmbarer Hecklippe. Das Spiel lädt [Akari.glb](assets/models/Akari.glb). Bewahre die Hierarchie, die Radmittelpunkte und die Materialnamen. Der Lack heißt `Kurenai`. Die beiden Spiegelflächen liegen in `Canopy` und tragen das Material `Polished`.

Mit diesen Befehlen erzeugst du die Fahrzeugdateien, die fünf Vorschauteile und das Werkstattbild neu. Sichere manuelle Änderungen vorher.

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/akari.py
blender -b --factory-startup --python-exit-code 1 -P blender/tuning.py -- --akari
blender -b --factory-startup --python-exit-code 1 -P blender/fitments.py -- --kits-only
python3 tools/pack_blender.py
npm run build
```

### Briston Seven in Blender bearbeiten

[Briston-Seven.blend](blender/Briston-Seven.blend) enthält den Zweisitzer samt Fahrer, Instrumenten und Aufhängung. Das Spiel lädt [Briston.glb](assets/models/Briston.glb). Bewahre die Hierarchie unter `Briston`, die Objektnamen und die benutzerdefinierten Eigenschaften `axle`, `mount`, `joint` und `rest` der Fahrwerksteile. [roadster.js](src/roadster.js) verwendet diese Daten, um die 22 Verbindungen zwischen der gefederten Karosserie und den vier Radträgern zu bewegen. Die vorderen Schutzbleche folgen dem Lenkeinschlag. Die Räder drehen sich separat.

Mit `blender -b --factory-startup --python-exit-code 1 -P blender/briston.py` erzeugst du die Szene und die GLB-Datei neu. Sichere manuelle Änderungen vorher. Die passenden Tuningteile sind in [Anbauteile.blend](blender/Anbauteile.blend) enthalten. Nach dem Export aktualisiert `npm run build` die spielbare HTML-Datei.

### Falken S92 in Blender bearbeiten

[Falken-S92.blend](blender/Falken-S92.blend) enthält die separate Karosserie, vier Radgruppen, das zweifarbige Carbongewebe, Lichtgruppen, Spiegel und eine abnehmbare Hecklippe. Das Spiel nutzt [Falken.glb](assets/models/Falken.glb). Bewahre beim Export die Objekt- und Materialnamen sowie die Hierarchie unter `Falken` auf. Die vier passenden Anbauteile für die Karosserie liegen in [Anbauteile.blend](blender/Anbauteile.blend).

Diese Befehle erzeugen Serienfahrzeug und Anbauteile aus den Skripten neu. Sie überschreiben manuelle Änderungen an den betroffenen Blender- und GLB-Dateien. Die Option `--kits-only` lässt den Velora unverändert.

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/falken.py
blender -b --factory-startup --python-exit-code 1 -P blender/fitments.py -- --kits-only
python3 tools/pack_blender.py
npm test
npm run build
```

### Kairo in Blender bearbeiten

[Kairo-R34-X.blend](blender/Kairo-R34-X.blend) enthält das Fahrzeug mit getrennten Radnaben, Karosserie, Gläsern, Leuchten und Serienspoiler. Die Spielfassung liegt in [Kairo.glb](assets/models/Kairo.glb). Exportiere nach Änderungen mit Y als Hochachse und behalte die Objektnamen, Materialien und lokalen Achsen bei. Das Spiel nutzt die Namen unter anderem für die Außenspiegel, die Radbewegung und den Austausch des Spoilers.

Die folgenden Befehle mit Blender 4.3.2 erzeugen die ursprünglichen Modelle, das GLB und das transparente Teilebild neu. Sie überschreiben die jeweiligen Dateien. Sichere manuelle Änderungen vorher. Für die Typenschilder nutzt das Skript DejaVu Sans Bold, sofern verfügbar.

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/kairo.py
blender -b --factory-startup --python-exit-code 1 -P blender/tuning.py -- --kairo
npm run build
```

Der zweite Befehl erzeugt [Kairo-Teile.blend](blender/Kairo-Teile.blend) und [kairo.webp](assets/textures/kairo.webp) mit den fünf zusätzlichen Vorschaumodellen.

### Tuningteile in Blender bearbeiten

[Tuning.blend](blender/Tuning.blend) enthält 30 Modelle in einzelnen Collections. Die Kamera zeigt die fünf Teile jeder Kategorie in einer Reihe. Das Spiel nutzt das gerenderte Bild [tuning.webp](assets/textures/tuning.webp) für die Teileliste. Die am Auto montierten Teile stammen aus [Anbauteile.blend](blender/Anbauteile.blend). Bei einer Tieferlegung ändert sich die Höhe der Karosserie relativ zu den Radnaben.

Mit `blender -b --factory-startup --python-exit-code 1 -P blender/tuning.py` erzeugst du die Szene und das Bild neu. Das Skript überschreibt beide Dateien. Für manuell geänderte Modelle rendere stattdessen die gespeicherte Szene mit Cycles und exportiere das Bild als transparentes WebP mit 1440 × 1200 Pixeln nach `assets/textures/tuning.webp`. Danach genügt `npm run build`.

### Garage in Blender bearbeiten

[Garage.blend](blender/Garage.blend) enthält die Box, die Werkstatteinrichtung und die Leuchten. Das Spiel setzt die separat gespeicherten Autos zur Laufzeit ein. Exportiere nach Änderungen die Geometrie mit den vorhandenen Materialnamen als `assets/models/Garage.glb` und starte `npm run build`.

[garage.py](blender/garage.py) erzeugt die ursprüngliche Szene mit Blender 4.3.2 neu. Der Befehl `blender -b --factory-startup --python-exit-code 1 -P blender/garage.py` überschreibt die beiden Garagendateien. Sichere eigene Änderungen vorher. Für die Beschriftung nutzt das Skript unter Linux DejaVu Sans Bold, sofern installiert.

Die Fahrzeugkamera lässt sich um 360 Grad drehen. Der Boden spiegelt die aktuelle Szene über eine zweite Kamera. Für Lack und Glas erzeugt das Spiel beim Laden ein Umgebungspanorama aus der Garage. Bei ruhender Kamera muss die Ansicht nur nach Änderungen neu gezeichnet werden.

### Schwarzwaldring in Blender bearbeiten

[schwarzwaldring.py](blender/schwarzwaldring.py) liest die Fahrlinie mit `node tools/route.cjs wald`. Die Bodenwellen sind bereits in den Höhenwerten enthalten. Die verknüpften Tannen in der [Szene](blender/Schwarzwaldring.blend) liefern Position, Höhe und Ausrichtung für die Baumkronen im Spiel. Sichere manuelle Änderungen vor dem Neuerzeugen.

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/schwarzwaldring.py
blender -b blender/Schwarzwaldring.blend --python-exit-code 1 -P blender/nero_probes.py
```

### Red Canyon in Blender bearbeiten

[red_canyon.py](blender/red_canyon.py) verwendet die Fahrbahn aus `node tools/route.cjs canyon`. Die 16 Radien und das Höhenprofil stehen in [physics.js](src/physics.js). [canyon.js](src/canyon.js) ergänzt die Sandsteinschichten und das Hitzeflimmern. Die Modelle am Straßenrand und die Zuschauertribüne entstehen in [canyon_props.py](blender/canyon_props.py). Die drei offenen Felstore sind bei 344, 1.798 und 2.770 m platziert.

Mit Blender 4.3.2, NumPy und SciPy erzeugst du Szene, GLB und Panoramen neu. Der erste Befehl überschreibt die Szene und das Modell. Bei manuellen Änderungen sichere die Szene, exportiere [RedCanyon.glb](assets/models/RedCanyon.glb) mit den vorhandenen Materialnamen, UVs und Vertexfarben und beginne beim zweiten Befehl.

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/red_canyon.py
blender -b blender/RedCanyon.blend --python-exit-code 1 -P blender/nero_probes.py
npm run build
```

### Silver Valley in Blender bearbeiten

[SilverValley.blend](blender/SilverValley.blend) enthält die Fahrbahn, die Landschaft, das Fahrerlager, die Tribüne, die Brücke und den Tunnel. [silver_valley.py](blender/silver_valley.py) liest die Fahrlinie mit `node tools/route.cjs silver` aus [physics.js](src/physics.js). Der Export ergänzt drei vereinfachte Baumkronen für weit entfernte Espen. [silver.js](src/silver.js) fügt im Spiel unter anderem die Felsstruktur und die Schneegrenze hinzu.

Die Befehle im Projektstamm benötigen die Node-Abhängigkeiten, Blender 4.3.2 mit NumPy und SciPy sowie für die Beschriftung möglichst DejaVu Sans Bold. Der erste Befehl überschreibt die Szene und das GLB. Sichere manuelle Änderungen vorher. Bei einem eigenen Export nach `assets/models/SilverValley.glb` behältst du die Materialnamen, UV-Koordinaten und Vertexfarben bei und beginnst beim zweiten Befehl.

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/silver_valley.py
blender -b blender/SilverValley.blend --python-exit-code 1 -P blender/nero_probes.py
npm run build
```

Der zweite Befehl prüft die freie Fahrbahn an neun Punkten pro Querschnitt und berechnet anschließend 192 Panoramen für Lack und Glas. Für eine reine Geometrieprüfung hänge `-- --check` an. Mit `python3 tools/pack_blender.py` aktualisierst du das Archiv aller 24 Szenen.

### Neo Tokyo in Blender bearbeiten

[NeoTokyo.blend](blender/NeoTokyo.blend) enthält den Stadtkurs mit eingebetteten Reklametexturen. Die Bürofenster, die Spiegelung auf der Fahrbahn und der Lichtschein entstehen im Spiel. Die Spiegelkamera richtet sich nach der lokalen Steigung. An Kuppen können weiter entfernte Spiegelungen abweichen. Bei niedriger Renderauflösung reduziert das Spiel die Auflösung der Spiegelung und schaltet den Lichtschein ab.

[neo_tokyo.py](blender/neo_tokyo.py) nutzt die Streckendaten aus dem Spiel und die gemeinsamen Modellierfunktionen in [circuit_mesh.py](blender/circuit_mesh.py). [tokyo_type.py](blender/tokyo_type.py) setzt die Leuchtreklamen in Python 3 mit Pillow, Noto Sans CJK Bold und DejaVu Sans Bold Oblique. Dafür müssen die Schriftdateien unter den im Skript angegebenen Linux-Pfaden verfügbar sein. Im Blender-Python werden NumPy und SciPy benötigt.

Die folgenden Befehle überschreiben die Szene, das GLB und die Panoramen. Sichere eigene Modelländerungen vorher. Wenn du direkt an der Szene arbeitest, exportiere sie unter Beibehaltung der Materialnamen, UV-Koordinaten und Vertexfarben als `assets/models/NeoTokyo.glb` und überspringe den ersten Befehl.

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/neo_tokyo.py
blender -b blender/NeoTokyo.blend --python-exit-code 1 -P blender/nero_probes.py
npm run build
```

![Minato-Tunnel in Neo Tokyo](docs/screenshots/NeoTokyo-Tunnel.jpg)

### Passo Nero in Blender bearbeiten

[PassoNero.blend](blender/PassoNero.blend) enthält die Strecke, beide Tunnel, das Viadukt, das Gelände, den See, das Dorf und die Bäume. Die WebGL-Darstellung ergänzt prozedurale Materialien, Nadelzweige und Fahrbahnmarkierungen. Die Szenenvorschau in Blender weicht deshalb vom Spiel ab.

[tools/route.cjs](tools/route.cjs) liest die Stützpunkte, Steigungen und Tunnelgrenzen aus [src/physics.js](src/physics.js). So entsprechen die Fahrbahn und die KI derselben Linie. Ändere bei größeren Streckenumbauten auch die an Streckenmetern platzierten Bauwerke und die Vorschaukameras.

Die folgenden Befehle im Projektstamm erzeugen die Szene und die Reflexionen neu. Sie überschreiben die Blender-Datei, das GLB und das Panoramaarchiv. Sichere eigene Modelländerungen vorher. Verwendet wurden Blender 4.3.2 mit NumPy und SciPy im Blender-Python, die Schrift DejaVu Sans Bold und die per `npm ci` installierten Pakete.

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/passo_nero.py
blender -b blender/PassoNero.blend --python-exit-code 1 -P blender/nero_probes.py
npm run build
```

Der zweite Befehl überprüft die Fahrbahn mit neun Messstrahlen pro Querschnitt und berechnet 192 Panoramen. Bei manuellen Änderungen an der Szene exportiere zuerst `assets/models/PassoNero.glb` aus Blender unter Beibehaltung der Materialnamen, UV-Koordinaten und Vertexfarben. Führe anschließend nur den zweiten und dritten Befehl aus.
