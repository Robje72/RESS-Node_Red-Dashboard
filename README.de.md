[English](README.md) · [Nederlands](README.nl.md) · **Deutsch** · [Français](README.fr.md) · [Español](README.es.md)

# Victron RESS – Node-RED-Dashboard für den Cerbo GX

Node-RED-Flows für einen Victron Cerbo GX, die zwischen **VRM Dynamic ESS (DESS)** und einem eigenen Plan aus
Viertelstundenblöcken (**RESS**) auf Basis der EnergyZero-Viertelstundenpreise umschalten können. Dazu gehören ein Dashboard (Node-RED Dashboard 2.0)
mit sechs Seiten, eine Anbindung an die [RESS-App](https://github.com/Robje72/RESS-App) über MQTT, eine Ladestation-Seite mit Timer und Kosten und eine JK-BMS-Seite.

> **Hinweis:** diese README beschreibt <!--versie-->Pre-release 1.0.0<!--/versie--> · Build <!--build-->81<!--/build-->. Alle Screenshots stammen aus Build 78, 80 und 81 und wurden mit Beispieldaten erstellt. Teile, die noch nicht gebaut sind, sind mit **(geplant)** markiert.
>
> Das Dashboard selbst gibt es auf Englisch, Niederländisch, Deutsch, Französisch und Spanisch; die Bildschirmwörter in dieser README sind die deutschen aus dem Dashboard. Die Screenshots zeigen das englische Dashboard. Die Hauptversion dieser README ist die [englische](README.md).

> **Installieren oder aktualisieren?** Folge [INSTALL.de.md](INSTALL.de.md): vom leeren GX zum funktionierenden Dashboard, ein bestehendes Dashboard aktualisieren und das Zugangsmodul.

### Demo im Browser

[`demo/ress-dashboard-demo_Pre-release-1.0.0_build81_2027-01-01_1649.html`](demo/ress-dashboard-demo_Pre-release-1.0.0_build81_2027-01-01_1649.html) ist das ganze Dashboard in einer Datei. Herunterladen und im Browser öffnen; Installation oder Internet ist nicht nötig.

![Demo im Browser](docs/readme/0c-demo.png)

- Die echten Flows und Bildschirme dieses Builds laufen im Browser auf einer simulierten Anlage: eine Hausbatterie mit 16 kWh, Solarmodule, eine Ladestation mit Auto und ein JK-BMS. Daten und Preise sind erfunden und es wird nichts gesteuert.
- Unten spielst du einen sonnigen Sommertag ab: starten, pausieren, beschleunigen (bis 900×) und mit dem Schieber zu jedem Zeitpunkt, auch zurück.
- Alle Tasten, Einstellungen, die Lernsitzung, der Verlauf und die Anleitung funktionieren auf der simulierten Batterie, in fünf Sprachen.
- Mit **Simulation** änderst du das Wetter, schließt das Auto an, schaltest 3 kW Zusatzverbrauch ein oder siehst das Dashboard als Administrator, Benutzer oder Gast.

### Letzte Änderungen

| Build | Änderungen |
| --- | --- |
| 81 | **Ruhigere Planung**: Nachts wechselten die Startzeiten für Laden und Entladen manchmal alle paar Minuten zwischen fast gleich teuren Viertelstunden. Jetzt wechselt die Planung erst, wenn das insgesamt genug Vorteil bringt oder wenn die Batterie sonst leer zu werden droht. Die Grenze stellst du mit *Startzeit wechseln ab* ein (*Einstellungen* > 2), standardmäßig 0,02 €. **Richtige Ladeleistung**: Die Planung rechnet mit dem, was die Batterie in den letzten 7 Tagen wirklich erreicht hat, wenn das weniger ist als die eingestellte Leistung. **Logbuch**: eine Zeile, wenn Laden geplant ist, die Batterie aber nicht lädt. **App-Anbindung**: die neue Einstellung und die erreichte Ladeleistung |
| 80 | **Ablauf** (Seite *RESS*): ein Pop-up mit allen vergangenen Viertelstunden eines Tages. Pro Viertelstunde siehst du, was geplant war und was wirklich geschah: Modus, kWh des Akkus, Solar, Verbrauch und SoC, mit dem Grund, wenn es anders lief. Oben stehen die Summen und die Abweichung über 7 Tage. **Warnung**: Misslingen 2 geplante Lade- oder Entladeviertelstunden hintereinander ohne bekannten Grund, erscheint auf jeder Seite ein Pop-up. **Aus dem Takt**: Weichen Solar, Verbrauch, Laden oder Entladen an 5 der letzten 7 Tage in dieselbe Richtung ab, bekommst du eine Meldung. **Solarmodule**: der gemessene Wirkungsgrad, jetzt und ein Jahr zuvor. RESS ändert dadurch keine Einstellungen. **App-Anbindung**: Die Warnungen und der Ablauf stehen für die App bereit |
| 79 | **Die Batterie lädt wieder nach Plan**: Hatte ein Ladeblock sein Ladeziel erreicht und plante RESS danach Viertelstunden dazu, lud die Batterie in diesen neuen Viertelstunden nicht. Das ist behoben (Fehler seit Build 74). **Lade- und Entladeblöcke in der App**: Vergangene Blöcke zeigen die wirklich gemessenen kWh; dort stand oft 0,0. **Backup**: Der Dateiname beginnt jetzt mit `RESS-Backup` und enthält den Versionsnamen und die Buildnummer. Alte Backups bleiben nutzbar. **Zugangsmodul 1.5.1**, nur für den neuen Namen nötig |
| 78 | **Einstellungen**: Jeder Abschnitt lässt sich mit einem Klick auf- und zuklappen und bleibt so, solange du angemeldet bist. *Formeln ab einem Datum* steht jetzt in einem Fenster. **Externe Geräte** (neue Spalte 9): Zum Beispiel ein ESP32 an deiner Wärmepumpe oder Lüftung meldet sich selbst an, und nach einmaligem Koppeln zeigt RESS, was er misst. **Akkustand des Autos**: Mit einem OBD2-Dongle im Auto und einem ESP32 als Leser trägt RESS *Akku zu Beginn* beim *Intelligenten Laden* selbst ein. **Solarbonus**: Trage ein, wie viele kWh pro Jahr dein Anbieter vergütet; danach rechnet RESS mit der normalen Einspeiseformel. **Aufbewahren**: Du wählst getrennt, wie lange Daten auf dem Cerbo und auf der SD-Karte bleiben, und siehst, wann es fast voll ist. Der Cerbo löscht einen Monat erst, wenn er auch auf der Karte steht. **Statistiken**: In der Legende steht jetzt auch die Summe jeder Art. **Tastatur**: Seitenmenü und Sperren brauchen einen zweiten Druck, den du eine halbe Sekunde hältst; das *Logbuch* lässt sich mit den Pfeiltasten bedienen. **Abrufen aus VRM** zeigt, was schiefgeht und ab welchem Datum es Daten gibt. **Zugang**: Eine fehlende Datei für QR-Codes stellst du mit einer Schaltfläche wieder her. **Flows**: Alle Gruppen stehen dichter beieinander und fallen nicht mehr aus dem Bild. **Zugangsmodul 1.5.0**; mit einem älteren Modul funktioniert alles andere weiter. **Versionsname**: Das Dashboard heißt jetzt Pre-release 1.0.0. Die Buildnummer zählt einfach weiter. Die Datei mit allen Flows heißt jetzt `RESS-Node_Red-Dashboard_…_buildN_….json` |
| 77 | **Statistiken**: Die Tasten Gestern, Heute, Morgen, Woche und Monat und das Datum von *Verlauf* bleiben beim Scrollen sichtbar. **Wirkungsgrad der Wechselrichter** (*Akkugesundheit* > *Pro Monat*): wie viel beim Laden und beim Entladen übrig bleibt, pro Monat und pro Leistung. **Batteriekapazität** (*Einstellungen* > 4) muss mindestens 1 kWh sein. Steht dort noch 0, ändert RESS das nicht selbst: Es erscheint eine Meldung und die Batterie bleibt im Standby, bis du die Größe einträgst. **Aufgeräumt**: *Minimale Blockdifferenz*, *Max. Entladeviertelstunden pro Zyklus* und *Max. Ladeviertelstunden pro Zyklus* hatten seit Build 61 keine Wirkung mehr und sind weg, ebenso die alte Planung pro Tag. Das Ergebnis der Planung bleibt gleich. **App-Anbindung**: Die App sieht, welcher Build läuft, und erhält den Wirkungsgrad pro Monat. **Demo**: Die Buildnummer steht im Dateinamen |
| 76 | **Intelligentes Laden ohne Unterbrechung**: Das Auto beginnt zum günstigsten Zeitpunkt und lädt durch bis zum Ziel. In den teuersten Viertelstunden geht es auf 6 A statt aus, damit das Auto wach bleibt. Auch das Balancieren nach 100% läuft mit 6 A. **Ladestation wieder auf Aus**: Ist das Laden fertig, geht der *Timer-Modus* von selbst auf *Aus* zurück. Das Weiterladen endet auch nicht mehr zu früh, wenn die Ladestation *Geladen* meldet. **Backup angeboten**: Bei einer neuen Installation oder einem zurückgesetzten Cerbo fragt RESS, ob du ein gefundenes Backup wiederherstellen möchtest, und danach, ob auch dein Verlauf von der SD-Karte zurückgeholt werden soll. **PIN vergessen?**: Mit Geburtsdatum und Sicherheitsfrage wählst du selbst eine neue PIN. Weißt du sie nicht mehr, erhalten die Administratoren eine Meldung und erstellen eine vorläufige PIN. **Unterwegs öffnen**: Anleitung für ein VPN mit Tailscale. **Zugangsmodul 1.4.0**; mit einem älteren Modul (ab 1.2.8) funktioniert alles andere weiter |
| 75 | **Ersetzt Build 74.** **Deine Einstellungen bleiben**: Beim Importieren und nach einem Neustart ändert RESS nie einen Wert, den du eingetragen hast. **Formeln ab einem Datum** (*Einstellungen* > Spalte 2): Trage die Formeln für 2027 vorab ein; sie gelten von selbst ab dem gewählten Tag. **Beträge korrigieren**: Waren deine Formeln falsch, berechnet RESS die Beträge in *Statistiken* neu, nur wenn du darauf klickst. **Automatisches Anpassen** kannst du für *Nachtverbrauch* und für die *Maximale Ladedauer bei 100% SoC* ausschalten. **Hausbatterie**: Das Weiterladen bis zur höchsten Spannung beginnt erst ab einem Prozentsatz, den du wählst, standardmäßig 100%. **Ladestation**: Das Laden endet nicht mehr zu früh bei der Meldung *Geladen*. Fertig ist das Auto erst, wenn es 5 Minuten lang fast keinen Strom mehr nimmt, und nach 100% darf es weiterladen, um seine Zellen auszugleichen (standardmäßig höchstens 60 Minuten). Beginnt es nicht, versucht RESS es noch einige Male. Lädt es langsamer als gewählt, steht der Grund dabei. **RESS**: Der Blockbalken zeigt in Rosa, wann das Auto lädt. **Verlauf**: eine Kurve der Ladeleistung des Autos pro 10 Sekunden. **Zugangsmodul 1.3.0**; mit einem älteren Modul (ab 1.2.8) funktionieren Backups und die SD-Karte weiter |
| 74 | **Die Preise für morgen** werden wieder von selbst abgerufen, zu jeder vollen Stunde von 13:00 bis einschließlich 21:00; danach kannst du sie mit *Preise und Blöcke Jetzt Neu Berechnen* selbst anfragen. **Neustart**: Preise, Solarprognose, manueller Modus und Meldungen bleiben erhalten, wenn Node-RED neu startet. **Wächter**: Fehlen Preise oder die Solarprognose, liest du, warum, wann RESS es erneut versucht und was der Akku inzwischen tut. **Wöchentlich voll laden** (*Einstellungen* > Spalte 4, standardmäßig aus): einmal pro Woche bis 100 %, um die Zellen auszugleichen, an einem Tag deiner Wahl. Ist dieser Tag teuer und keine Ladung geplant, verschiebt RESS es, und du siehst, warum. **Logbuch auf der SD-Karte**: was RESS plante, tat und meldete, pro Tag nachzusehen und herunterzuladen. **Statistiken**: eine gestartete Ladeplanung des Autos zählt in der Prognose mit, und der *Verlauf* beginnt zugeklappt. **Behoben**: Bei mehreren Ladeblöcken an einem Tag hat jeder Block sein eigenes Ladeziel, und *Intelligentes Laden* nennt einen Preis nur geschätzt, wenn er es ist. Zugangsmodul 1.2.9 (nur für das Logbuch nötig) |
| 73 | **Beträge in Statistiken**: Jede Kachel zeigt jetzt auch, was es gekostet oder eingebracht hat, mit dem Durchschnittspreis pro kWh, für Gestern, Heute, Morgen, Woche und Monat. **Backup** (bisher *Exportieren*): Bewahre höchstens 5 Backups auf dem Cerbo auf oder auf USB-Stick, SD-Karte, Computer oder Telefon, und stelle sie aus derselben Liste wieder her. **SD-Karte**: jede Nacht eine Kopie deines Verlaufs, ein Fenster, wenn etwas nicht stimmt oder die Karte zu 75% voll ist, und *SD-Karte abmelden*, um sie sicher zu entnehmen. **Ladetimer eingebaut**: Der separate Flow *Victron custom laadplanner* ist nicht mehr nötig. **Intelligentes Laden** zeigt je Timermodus nur, was du brauchst, genau wie die App. **Tarife 2027**: neue Standardformeln ohne Energiesteuer auf die Einspeisung; deine eigenen Formeln ändern sich nicht. **Sicherer**: Dateien gehen bei einem Stromausfall während des Schreibens nicht mehr kaputt, und jeder Befehl der App, der etwas installiert oder speichert, verlangt einen Administrator. Installiere Zugangsmodul 1.2.8 (Fenster im Dashboard) |
| 72 | **Importieren** steht jetzt auf allen drei Bildschirmen der Ersteinrichtung und, bis sich ein Administrator zum ersten Mal angemeldet hat, auch auf dem Anmeldebildschirm. Du siehst jeden Unterschied einzeln oder *Keine Unterschiede*, und erst nach *Bist du sicher?* und *Fortfahren* ändert sich etwas. **Neues Zugangsmodul**: Sobald ein Build ein neueres Modul mitbringt, öffnet das Dashboard *Einstellungen* mit einem Fenster, um es zu installieren. **Intelligentes Laden**: *Timer starten* direkt nach einer Änderung rechnet zuerst und startet dann mit den neuen Werten. **App-Kopplung**: Importieren geht auch auf einem Cerbo, der noch keinen Administrator hat. **Zugangsmodul 1.2.7** |
| 71 | **Schneller**: die Planung rechnet etwa zwanzigmal so schnell, mit demselben Ergebnis. Tasten und Zeiten reagieren wieder sofort; die Meldung *Keine Antwort vom Cerbo* erscheint nur noch, wenn der Cerbo wirklich nicht antwortet. **Ladestation**: *Timer-Modus*, Zeiten, 10 oder 16 A und die Angaben für Intelligentes Laden werden erst bei *Timer starten* gespeichert. Startest du nicht, steht alles wieder auf dem Standard, sobald du die Seite wechselst oder aktualisierst. *Gespeichert* erscheint sofort, und Meldungen stehen größer in der Bildschirmmitte. **Energiemanagement**: im Standby zeigt *Aktiver Modus*, wann das nächste Laden oder Entladen beginnt. **Statistiken** wechselt um Mitternacht von selbst zum neuen Tag. **Einstellungen** füllen sich nach einem Verbindungsabbruch von selbst wieder, und speichern geht erst, wenn die Felder gefüllt sind. Nach dem Neuladen stehen die vorherigen Daten sofort da |
| 70 | **Ersteinrichtung**: ein leerer Cerbo startet mit einem Fenster in drei Schritten (Zugangsmodul, Administrator mit PIN, Wechselrichter und Anschluss). Bis dahin steht der Akku auf Standby und die anderen Seiten bleiben geschlossen. **Schnelleinrichtung** (Einstellungen > 1): RESS erkennt die Wechselrichter auf dem Cerbo und berechnet Anschlussgrenze und Leistungen. **Exportieren und Importieren** (Einstellungen > 7): alle Einstellungen in einer Datei, verschlüsselt mit der PIN des Administrators. **Zugangsmodul 1.2.6** lässt sich über das Dashboard installieren oder aktualisieren; auf dem Startbildschirm steht *Demo ansehen*. Der **Systemwirkungsgrad** der Solarmodule passt sich selbst an (Schalter, Einstellungen > 6). **Schneller**: alle Seiten werden nach der Anmeldung vorab geladen, jede Seite zeigt *Wird geladen…*, solange noch nichts da ist, und der Cerbo rechnet weniger. **Ladestation**: jeder Klick zeigt, dass er angekommen ist, und warum etwas nicht geht. **Preise und Blöcke Jetzt Neu Berechnen** zeigt ein Fenster mit dem Ergebnis. **Statistiken**: Pfeil links/rechts wechselt nur den Zeitraum; Netz ist in den Diagrammen des Verlaufs rot, beim Solarertrag grün. Das Tagesende heißt überall 00:00, jede Standby-Viertelstunde hat eine eigene Zeile und auf der Abmeldetaste steht die Rolle. **App-Anbindung**: Ersteinrichtung, Schnelleinrichtung, Export, Import und Systemwirkungsgrad; geplante Ladeviertelstunden stehen nicht mehr auf 0 kWh; bei ausgeschaltetem RESS keine alte Planung |
| 69 | **Hauptschalter RESS** (Node-RED, Tabblatt 0. Toegang, oberste Gruppe): schaltet das ganze Dashboard mit allen Funktionen aus. RESS gibt die Wechselrichter sauber frei und prüft das, Victron regelt die Batterie selbst und die Statistik misst weiter. Der Bildschirm zeigt dann, ob Dynamic ESS an ist, und die Zahlen von heute. **Planung**: RESS hält immer genug für das Haus bis zum nächsten Laden, schaut dafür 48 Stunden voraus und zeigt nach dem letzten bekannten Preis eine vorläufige Planung mit Durchschnittspreisen. **Lernsitzung**: Solange die Batterie getestet wird, sind alle anderen Tasten auf allen Seiten grau, mit Erklärung bei einem Klick; lädt das Auto, startet die Lernsitzung nicht. **Einstellungen > 8. Aktualisierung**: dieselben Zeiten für Dashboard und App, mit dem Verbrauch von beiden. **App-Anbindung**: Die erwartete Batterielinie stimmt wieder, und die App bekommt den Stand des Hauptschalters, die Lernsitzung und die vorläufige Planung. **Statistiken**: Die Außentemperatur wird pro Viertelstunde für später gespeichert |
| 68 | **Einstellungen > 8. Aktualisierung** (neue Spalte): Wähle pro Seite, für die App und für die Solarprognose, wie oft aktualisiert wird, mit dem gemessenen Datenverbrauch je Auswahl und einer Tagessumme. *Nur die geöffnete Seite aktualisieren* ist standardmäßig an und spart etwa zwei Drittel der Daten eines geöffneten Dashboards. **Intelligentes Laden** bleibt nach einem Neustart von Node-RED an, und der Timer der App kann eine laufende Sitzung nicht mehr stören. **Statistiken > Morgen** sagt jetzt, ob die Preise noch fehlen, die Planung noch erstellt wird oder der Preisunterschied für einen Zyklus zu klein ist. **App-Anbindung**: intelligentes Laden ansehen und bedienen, jeder Tag von History, die Prognose für heute und morgen, Solar in die Batterie pro Viertelstunde, Akkugesundheit mit Lernsitzung (Planen, Starten und Einstellen mit der PIN eines Administrators) und Aktualisierung. Die Anzeige in der App erfordert ein App-Update. **README**: englische Bildschirmfotos und neue Bilder |
| 67 | **Akkugesundheit**: neue Seite, die am PC auf einen Bildschirm passt, mit den Schritten, den Kosten und einem Diagramm von Leistung, Strom und Spannung aus den Wechselrichtern. Die Lernsitzung entlädt mit voller Leistung (*Entladen Tag max*) und lädt so schnell, wie es gerade erlaubt ist. Zur Wahl stehen *Schnellste*, *Günstigste* und *Jetzt starten*; die Zeit ohne Reserve steht in Rot. **Intelligentes Laden**: Der erwartete Prozentwert stimmt jetzt bei 10 A und bei 16 A, auch vor dem Start. **RESS**: halb gelbe Viertelstunden, wenn Solarstrom in den Akku geht. **Statistiken**: Reihenfolge *Gestern, Heute, Morgen*; *Morgen* ist grau, bis die Preise bekannt sind; im *Verlauf* ist immer ein Teil geöffnet. **Einstellungen**: Spalte 1 passt wieder ins Bild (Erklärung hinter dem **?**), berechnete Felder haben eine helle Füllung. **Seitenmenü**: *Sperren* und *Abmelden* auch mit den Pfeiltasten. Die Anleitung ist so breit wie eine Spalte in den Einstellungen. Letzte Übersetzungen ergänzt, auch von Meldungen |
| 66 | **Übersetzungen ergänzt**: *Statistiken > Verlauf* erscheint jetzt vollständig in der gewählten Sprache (auch Datum, Grafiken und die Tabellen auf dem Telefon), ebenso die Bezeichnungen *Akku*, *Wechselrichter*, *Netz*, *Externe Steuerung (ESS)*, *Manuell Standby* und die Überschrift der Batterieanalyse im Energiemanagement sowie die Tage und die Quellenzeile in Statistiken. **Ladestation auf dem Telefon**: die Taste *Intelligentes Laden* und die anderen Timer-Modi passen auf den Bildschirm |
| 65 | **Anleitung im Dashboard**: das **?** rechts in der oberen Leiste öffnet ein Feld mit Hilfe pro Seite (der Teil wird auf dem Bildschirm gezeigt), Anleitungen mit *Schritt für Schritt zeigen*, Meldungen, Tasten und einem Suchfeld. Bei jedem Feld in den Einstellungen ein **?** mit Erklärung, aktuellem Wert, Standard und Grenzen. In fünf Sprachen. **Akkugesundheit** (neue Seite): Gesundheit, Kapazität, Wirkungsgrad und Innenwiderstand der Hausbatterie, gemessen mit einer *Lernsitzung* (einmal ganz voll und leer mit fester Leistung) und fortlaufend pro Monat. **App-Anbindung**: der Plan enthält pro Viertelstunde auch den erwarteten Solarertrag (`zon`, kWh). **Übersetzungen**: der Standby-Modus heißt überall gleich. Intelligentes Laden passt jetzt auf ein Telefon |
| 64 | **Intelligentes Laden mit Autoprofil** (Ladestation, Timermodus *Intelligentes Laden*): plant das Auto neben der Hausbatterie in den günstigsten Viertelstunden bis *Fertig um*, mit Autoprofilen (Name, nutzbare Kapazität, Verlust, der dazugelernt wird), *Akku zu Beginn*, *Laden bis* und der Wahl *10 A neben der Hausbatterie* oder *16 A, Vorrang Auto*; Sonne zählt als kostenlos. Übersicht, Diagramm und Ladezeiten; Vorschlag *Hausbatterie für das Auto nutzen*, wenn es sich lohnt; bei zu wenig Zeit ein Pop-up mit 16 A, einer späteren Endzeit oder *Trotzdem starten*. Auto, Startstand und Ziel gelten auch für Start/Stopp und den Ladevorschlag. **Batteriesteuerung, während das Auto lädt**: im Standby geht der Sollwert auf das Anschlusslimit und der DVCC-Max.-Ladestrom auf 0 A (die Batterie lädt nicht und entlädt nicht ins Auto), außer bei Solarüberschuss; beim Entladen wird der Wechselrichter auf die geplante Leistung begrenzt. **Verlauf** in Statistiken: jeden Tag mit einem Kalender zurückblicken, mit Summen und aufklappbaren Teilen (Hausbatterie, Auto, Hausverbrauch, Sonne, Netz, Strompreise, Batteriedaten und Meldungen). **Energiemanagement > Aktiver Modus**: eine eigene Zeile pro Gerät (Hausbatterie, Ladestation, Solarertrag), auch in Ruhe. **(Ent-)Ladeplan (live)**: die nächsten Lade- und Entladeviertelstunden, aufklappbar. **RESS-Diagramm**: der tatsächliche SoC als durchgezogene Linie in der vergangenen Zeit. **Preis der Energie in der Batterie**: gewichteter Durchschnitt dessen, was geladen wurde (war der Preis einer Viertelstunde). **Ladeziel ohne Entladen** entfernt. **Tastatur**: 2x schnell Pfeil rechts sperrt das Dashboard; **?** rechts in der oberen Leiste mit allen Tasten. Statistiken *Morgen* blieb manchmal *beschäftigt*; behoben. Buildnummer auf dem Anmeldebildschirm (mit Zugangsmodul 1.2.4) |
| 63 | **Genug für das Haus nach dem Entladen**: die fortlaufende Planung legt pro Zyklus den SoC fest, bei dem das Entladen ins Netz stoppt (die Untergrenze), und die Steuerung hält sich jetzt daran (bis Build 62 verteilte die Steuerung alle Energie über dem *Entladen Minimum-SoC*, auch was der Planer für das Haus behalten hatte). Der Hausverbrauch während des Entladens zählt mit. Neu in Einstellungen > 1: **Reserve Hausverbrauch** (Standard 10%) und der Schalter **Immer genug für das Haus behalten** (Standard aus; an = nach dem Entladen immer genug für den erwarteten Verbrauch bis zum nächsten Laden, auch wenn Einspeisen mehr bringt). Angezeigt in *Planung (fortlaufend)* (z. B. *23% = 3,9 kWh für das Haus bis Fr 01:15*) und in der Batterieanalyse (*Nach dem Entladen*). **Ladeviertelstunden**: der Planer rechnete mit der Ladeleistung minus Hausverbrauch und minus Wirkungsgrad, während die Batterie die volle Ladeleistung bekommt (das Haus wird aus dem Netz versorgt); er plante deshalb 2 bis 4 Ladeviertelstunden zu viel, auch in teureren Stunden. Jetzt: die volle Ladeleistung, nur weniger, wenn das Anschlusslimit minus Hausverbrauch knapper ist; keine eigene Ladeviertelstunde für das letzte Stück bis 100%. **Preise abrufen**: die Preise für morgen erst ab 13:00, jede volle Stunde bis 21:00; danach noch ein Versuch um 06:00 und wenn nötig einer um 13:00 (siehe [Preise abrufen](#preise-abrufen)). Keine Runde um 16:30 und keine Wiederholung alle 15 Minuten mehr. **App**: die Kontenliste geht nach jeder Änderung erneut an die App (vorher nur beim Start von Node-RED) |
| 62 | **App-Anmeldung mit Authenticator vor der PIN** (mit Zugangsmodul 1.2.3 und App-Build 75 oder neuer): Tabblatt 6.0 gibt den `bewijs` (Nachweis) des Cerbo mit `alleenCode` an die App weiter; der Code muss dann bei der Eingabe der PIN nicht mehr gültig sein (5 Minuten). Sonst wie Build 61 |
| 61 | **Fortlaufende Planung**: Zyklen werden nicht mehr pro Kalendertag geplant, sondern über eine Zeitlinie von jetzt bis zum letzten bekannten Preis (heute und morgen), ausgehend vom aktuellen SoC. Pro Viertelstunde wählt der Planer Laden, Entladen oder Standby mit dem höchsten Ertrag; Mitternacht spielt keine Rolle (Laden kann z. B. von 23:00 bis 06:00 laufen), Laden und Entladen müssen nicht zusammenhängend sein (Standby-Viertelstunden dazwischen), auf jedes (teilweise) Entladen folgt das günstigste Laden und auf jedes (teilweise) Laden das teuerste Entladen. Entladen nur, wenn die Zyklusmarge mindestens die minimale Zyklusdifferenz ist und mindestens 1 kWh. Solar- und Verbrauchsprognosen zählen mit. *Ladeziel ohne Entladen* bleibt: kommt die Batterie in den nächsten 24 Stunden nicht über dieses Ziel und gibt es kein Entladen, dann in den günstigsten Viertelstunden zwischen 00:00 und 09:00 laden. Neuberechnung alle 5 Minuten; die laufende Viertelstunde bleibt. **Energiemanagement**: *Planung (fortlaufend)* mit allen Zyklen in einer Tabelle (Laden, Entladen, Tal, Spitze, Marge, SoC), auf schmalen Bildschirmen pro Zyklus. **RESS-Diagramm**: Zyklusklammern über dem Diagramm und der erwartete SoC als gepunktete Linie. Korrekturen: Ladeblock nicht ausgeführt, weil ein Standby-Block eines anderen Zyklus darüber lag |
| 60 | **Prognose in Statistiken**: bei *Heute* sind die aktuelle und die kommenden Stunden schraffiert und damit eine Prognose, mit dem erwarteten SoC als gepunktete blaue Linie ab dem aktuellen SoC. Sonne aus der Solarprognose, Verbrauch = Durchschnitt derselben Viertelstunde der letzten 7 Tage, Laden/Entladen der Batterie nach dem RESS-Plan plus Überschuss oder Mangel. Neue Schaltfläche **Morgen**: der ganze Tag als Prognose, mit dem Netz pro Stunde. **ESS**: unter der Min-SoC-Schätzung *Sonne erwartet: heute noch X kWh · morgen Y kWh*. **App**: Statistiken aus den eigenen Messungen gehen über MQTT an die App (`robosoft/ress/statistieken/kwartieren` und `/dagen`), damit die App keine VRM-Statistiken mehr braucht |
| 59 | **Statistiken auf dem Cerbo selbst**: alle 5 Sekunden misst der Flow Netz, Sonne, Batterie, Ladestation und SoC und speichert die Energieflüsse pro Viertelstunde (wie VRM) in einer Monatsdatei auf dem Cerbo. Die Seite Statistiken nutzt standardmäßig diese eigenen Messungen, auch ohne Internet oder VRM-Token; VRM für Zeiträume ohne eigene Messungen. **Neue Spalte 7. Daten**: Quelle (Cerbo oder VRM), *Zurückblicken bis* (1 Monat bis unbegrenzt, Standard 1 Jahr), *Maximaler Speicher* (10 bis 100 MB, Standard 25 MB; darüber wird die älteste Monatsdatei gelöscht), der belegte, erwartete und freie Speicher und *Verlauf aus VRM abrufen*. **Netz pro Viertelstunde** (Quelle VRM): Viertelstunden ohne VRM-Wert zwischen der ersten und letzten abgeschlossenen Viertelstunde werden als 0 gezeichnet, also keine Lücken mehr. **ESS**: die Schalter Dynamic ESS und Solarbonus stehen vor dem Namen |
| 58 | **ESS**: kleinere Batterieanimation (300 px), Text links schiebt nicht mehr unter die Batterie. **Authenticator-Code nicht erneut innerhalb 1 Stunde**: nach einem richtigen Code merkt sich der Cerbo das für diesen Browser und dieses Konto; Ab- und wieder Anmelden oder Entsperren innerhalb 1 Stunde nach der letzten Aktivität fragt nur die PIN. Anderes Gerät, anderes Konto oder mehr als 1 Stunde inaktiv = wieder der Code. Außerdem: Aktionen in 5. Zugang (wie einen QR-Code löschen) und die Anmeldung wurden *Abgelehnt*, wenn das Dashboard über den https-Proxy des Cerbo (Port 1881), Tailscale oder einen anderen Port geöffnet wurde; der Cerbo schaut jetzt, was der Browser selbst meldet (Sec-Fetch-Site). **Neue Spalte 6. APIs**: die Quelle der Strompreise ist einstellbar (URL-Vorlage, Datumsformat, Intervall, Schlüssel, Felder, Einheit, Erkennung "noch nicht verfügbar"; Standard EnergyZero, genau das bisherige Verhalten) mit Test, Speichern und Standard. Das Feld *URL Preisquelle* zieht von Spalte 4 hierher. **Solarprognose** (Meteoserver, mit eigenem Schlüssel): alle 1 bis 6 Stunden abgerufen, mit dem erwarteten Ertrag pro Stunde aus Ausrichtung, Neigung, Wp und Wirkungsgrad. Zugangsmodul 1.2.2 auf dem Cerbo nötig (1.2.2: Anmeldung und Admin-Aktionen funktionieren auch über den https-Proxy des Cerbo, Port 1881, und über Tailscale) |
| 56 | **Rolle Benutzer**: neben Administrator und Gast; ein Benutzer sieht und bedient, kann aber Einstellungen nicht öffnen (Menüpunkt ausgeblendet, der Cerbo lehnt die Aktionen ab). **Zugang beantragen**: Link auf dem Startbildschirm (Schalter *Zugangsanträge erlauben* in 5. Zugang, Standard aus) mit Name, PIN zweimal und einer Erläuterung; der Antrag steht oben im Pop-up Konten mit Genehmigen (Gast, Benutzer oder Administrator) und Ablehnen, auch aus der App. **App**: Anmeldung über MQTT (`accounts/inloggen`) mit PIN und für Administratoren dem Authenticator-Code, eigene PIN ändern (`accounts/pincode`), Kontenliste mit Anträgen und Rollen. Zugangsmodul 1.2.0 auf dem Cerbo nötig |
| 55 | **Sperren und Abmelden**: unten im Seitenmenü, unter Einstellungen, die Schaltflächen *Sperren* (blau) und *Abmelden* (rot, mit *Sind Sie sicher?* Ja/Nein). Gesperrt = nur die PIN desselben Benutzers, ohne Konto zu wählen; länger als 1 Stunde gesperrt = zuerst auch der Authenticator-Code. In *5. Zugang* die Wahl *Automatisch sperren nach* 5, 10, 15, 30 oder 60 Minuten oder nie; ein unsichtbares Dashboard (Computer gesperrt, anderer Tab, Ruhezustand) zählt als keine Aktivität. Einstellung auch im Tabblatt *0. Toegang*. Zugangsmodul 1.1.0 auf dem Cerbo nötig. RESS-Diagramm: Beschriftung *Jetzt HH:MM* tiefer, unter dem Text oben links |
| 54 | App-Anbindung: die kWh pro Viertelstunde im Plan für die App sind jetzt die **erwartete Energie** (Vergangenheit aus dem gemessenen SoC, Entladen aus dem Live-Entladeplan oder dem geplanten SoC pro Viertelstunde, Reserveviertelstunden 0, Laden mit voller Leistung bis zum Ziel-SoC, mit dem eingestellten Wirkungsgrad) statt der maximalen Wechselrichterleistung × 15 min. Das Pop-up *Lade- und Entladeblöcke* in der App zeigte deshalb mehr kWh, als in die Batterie passt. Analyse für die App: *Noch nicht veröffentlicht* statt einer GESTOPPT-Zeile mit Lücken |
| 53 | **Zugang**: Anmeldung mit Konten (Administrator oder Gast, max. 10) und PIN, Authenticator-Code für Administratoren, Gäste nur ansehen (geprüft auf dem Cerbo). Neues Tabblatt *0. Toegang* (Hauptschalter, Standard AUS) und Spalte *5. Zugang* in Einstellungen mit den Pop-ups Konten und Authenticator. Funktioniert nur mit dem Zugangsmodul auf dem Cerbo (Ordner `cerbo/`). Einstellungen: immer 4 Spalten sichtbar, Pfeile oben rechts mit den Spalten außerhalb des Blickfelds, auch mit Pfeil links/rechts. Kontenverwaltung für die App über MQTT (`robosoft/ress/accounts/*`). Batterieanalyse: *morgen: noch nicht veröffentlicht* statt einer roten GESTOPPT-Zeile mit Lücken |
| 52 | Batterieleistung in der Statuszeile in Farbe (rot aus der Batterie, grün in die Batterie), *Laden* grün und *Entladen* rot. Viertelstundenpreise noch nicht freigegeben: Rückfall auf Stundenpreise, erneuter Versuch alle 15 min bis 21:00, mit roter Meldung unter dem Diagramm in RESS. Tastatur: Pfeil links/rechts blättert durch die Zyklen (Energiemanagement) und die Zeiträume (Statistiken); 2x schnell links öffnet/schließt das Seitenmenü (hoch/runter zum Wählen, Enter zum Öffnen, Esc zum Schließen). Statistiken: feste Reihenfolge in Legende und Balken, überall *SoC*. Entladeplan immer 5 Zeilen; ohne Live-Plan das nächste geplante Entladen |
| 51 | Die Prognose neben der Batterie wird jetzt auch beim Laden (wann der Ziel-SoC des Ladeblocks erreicht ist) und beim Entladen (wann der Min-SoC erreicht ist) angezeigt |
| 50 | Menü: *ESS energiebeheer* heißt jetzt **Energiemanagement**, *Planning en tarieven* heißt **RESS**; Pfeil hoch/runter blättert durch die Seiten. Energiemanagement in zwei Spalten ohne Leerraum (links Status, Tagesplan und unten die Schaltfläche *Preise und Blöcke Jetzt Neu Berechnen*; rechts Bedienung und Batterieanalyse). Tagesplan: vergangene Viertelstunden grau, die laufende oder nächste weiß; Tal, Spitze und Marge in einer Zeile im Kopf. Entladeplan: höchstens 5 Viertelstunden ab jetzt, mit dem SoC zu Beginn jeder Viertelstunde (Viertelstunde, SoC, Energie, Leistung, Preis, gleiche Spalten). Letzte Meldungen: 5, mit *Mehr ›* für ein Pop-up mit den letzten 25. Min-SoC-Schätzung mit Datum und Uhrzeit (TT-MM-JJJJ HH:MM) und *Aktualisiert um* |
| 49 | Neue Seite *Statistiken* (Menü 2), wie in der App: Heute, Gestern, Woche oder Monat aus den VRM-Statistiken, mit Summen, Energie pro Stunde oder Tag und dem Netz pro Viertelstunde oder Tag; neben *Jetzt* die Live-Netzleistung. Batterieanimation und Batteriestatus wie in der App: Laden füllt den nächsten Balken und verblasst, Entladen leert; *Laden* rot, *Entladen* grün, *Inaktiv* orange (war *Ruhe*). Im Standby erst ab 750 W in die oder aus der Batterie |
| 48 | ESS-Energiemanagement: im Standby rechts neben der Batterie eine Schätzung, wann der Min-SoC erreicht wird (*Bei diesem Verbrauch wird Min SoC 10% gegen 06:00 erreicht*), alle 5 Minuten neu berechnet. Text Batterieanalyse: *Kein Entladeplan aktiv (startet nach dem Ladeblock)*. Standardstandort ist jetzt Groningen (Grote Markt); den eigenen Standort in Einstellungen > 3 speichern. Veraltete Erklärungen (*Zusammengeführt aus…*, alte Flow-Nummern) aus den Flows entfernt |
| 47 | Planung: lohnt sich Entladen mit einem Ladeblock bis Max. SoC nicht, wird der Ladeblock gekürzt, bis es sich lohnt (niedrigeres Ladeziel, z. B. 88%; Zahl der Entladeviertelstunden passend zur geladenen Energie). Live-Entladesteuerung ab dem Ende des Ladeblocks, alle 5 Minuten neu berechnet; zusätzliche Energie (Sonne) geht an *Reserveviertelstunden*. Tal-Spitze-Linien auch bei nur Laden |
| 46 | Diagramm *Planning en tarieven*: oben links die *Mindestens nötige Tal-Spitze-Differenz*; pro Zyklus zwei graue gepunktete Linien von der günstigsten Lade- zur teuersten Entladeviertelstunde, mit der Tal-Spitze-Differenz (grün = genug für einen Zyklus, rot = zu wenig) |
| 45 | ESS-Energiemanagement: der SoC-Bogen ist durch die Batterieanimation aus der App ersetzt (Laden/Entladen blinken), mit *SoC* und *Kapazität* links. Schaltflächen zeigen die eingestellte Dauer. JK-BMS: *Gesundheit (SoH)*, Produkt-ID und Seriennummer hinzugefügt, JK-BMS-Text in Übersicht und *Alle empfangenen Werte* entfernt. Ladeblock ohne Entladen: günstigster zusammenhängender Zeitraum in den ersten 9 Stunden des Tages (war: um die günstigste Viertelstunde herum, die manchmal spät abends lag) |
| 44 | Einstellungen neu geordnet: Einheiten rechts in den Feldern, *Netz-Sollwert* (nur lesen) neben Laden/Entladen max, MwSt. neben Energiesteuer, *Max. Ladeviertelstunden* in Spalte 2. *Nachtverbrauch* und *Manueller Modus: Dauer* einstellbar. Neu: *Ladeziel ohne Entladen* (Standard 50%). Ohne Entladeplan wird trotzdem jeden Tag geladen, bis zu diesem Ziel; danach Standby bis zur nächsten Ladesitzung. Entladen mit Sonne: die Solarleistung kommt zur geplanten Batterieleistung hinzu. *Max. Entladeviertelstunden* 0 = keine Grenze |
| 42–43 | Jeden Tag ein Ladeblock, auch wenn Entladen sich nicht lohnt (bis 50%); in Build 44 enthalten |
| 41 | App-Anbindung: Nachladetext im Status, Nachtverbrauch und CVL in den Einstellungen für die App |
| 40 | Laden begrenzt über den **DVCC-Max.-Ladestrom** (der Cerbo ignoriert *MaxChargePower*, wenn DVCC an ist). Kompakte JK-BMS-Seite für CAN-Bus |
| 39 | Hotfix Laden; Nachtverbrauch zeigt *-*, solange es keine Messung gibt |
| 38 | Wechselrichtergrenzen, Nachladen bis zur CVL mit selbstlernender Dauer, Messung des Nachtverbrauchs, vollständige JK-BMS-Seite |

## Inhalt

- [Das Dashboard im Überblick](#das-dashboard-im-überblick)
- [Was du brauchst](#was-du-brauchst)
- [Datenverbrauch](#datenverbrauch)
- [1. Energiemanagement](#1-energiemanagement)
- [2. Statistiken](#2-statistiken)
- [3. RESS](#3-ress)
- [4. Ladestation](#4-ladestation)
- [5. JK-BMS](#5-jk-bms)
- [6. Einstellungen](#6-einstellungen)
- [7. Zugang](#7-zugang)
- [Hinter den Kulissen: so rechnet RESS](#hinter-den-kulissen-so-rechnet-ress)
- [Sicherheit und Fail-safes](#sicherheit-und-fail-safes)
- [Ordner, Tabblätter und Import](#ordner-tabblätter-und-import)

---

## Das Dashboard im Überblick

Das Dashboard ist unter `https://<cerbo>:1881/dashboard` erreichbar (die Pfade unten folgen darauf) und hat ein Seitenmenü mit diesen Seiten:

| # | Menüpunkt | Pfad | Zweck |
| --- | --- | --- | --- |
| 1 | Energiemanagement | `/ess` | Live-Status von Batterie, Wechselrichtern und Netz; Bedienung (DESS, Solarbonus, manuelle Modi); Planung (fortlaufend); Batterieanalyse |
| 2 | Statistiken | `/statistieken` | Energie und Netz pro Stunde, Tag oder Viertelstunde (Gestern, Heute, Morgen, Woche, Monat), mit Summen, der Prognose und der Live-Netzleistung; *Verlauf*: jeden Tag mit Kosten pro Teil zurückblicken |
| 3 | RESS | `/tijdlijn` | Diagramm der Viertelstundenpreise von zwei Tagen mit den geplanten Lade-, Entlade- und Standby-Blöcken |
| 4 | Ladestation | `/laadpaal` | Status und Bedienung der Ladestation, Timer, Kosten pro Viertelstunde, Ladevorschlag und intelligentes Laden |
| 5 | JK-BMS | `/jkbms` | Alle Daten des JK BMS: Zellen, Grenzwerte, Alarme und Verlauf |
| 6 | Akkugesundheit | `/accugezondheid` | Gesundheit und Kapazität der Hausbatterie, Lernsitzung, Verlauf |
| 7 | Einstellungen | `/instellingen` | Neun Spalten: Leistung und SoC, Zyklusmargen und Tarife, Standort und VRM, Batterie und Sicherheit, Zugang, APIs, Daten, Aktualisierung, externe Geräte |

![Seitenmenü](docs/readme/0-zijmenu.png)

Unten im Seitenmenü:

- **Sprache**: Nederlands, English, Deutsch, Français oder Español (Tabblatt 5.0). Die Wahl gilt sofort für alle Seiten,
  auch für die Texte, die die Flows selbst erzeugen (wie den aktiven Modus).
- **Buildzeile**: `Pre-release 1.0.0 · Build N · Release TT-MM-JJJJ` und `RoboSoftNL 2026 ©`. Buildnummer und Datum werden bei jedem
  Flow-Build automatisch von `tools/alle-flows.py` aktualisiert. Der Versionsname steht in `tools/versie.txt`.

**Tastatur** (nicht in Eingabefeldern, Auswahllisten und Pop-ups):

| Taste | Aktion |
| --- | --- |
| Pfeil runter / hoch | nächste / vorige Seite im Menü |
| Pfeil rechts / links | Energiemanagement: nächster / voriger Zyklus (heute und morgen zusammen); Statistiken: nächster / voriger Zeitraum, auch im Verlauf; Einstellungen: Spalten blättern |
| 2x Pfeil links, beim zweiten Mal eine halbe Sekunde halten | Seitenmenü öffnen oder schließen |
| 2x Pfeil rechts, beim zweiten Mal eine halbe Sekunde halten | das Dashboard sperren, wie die Schaltfläche im Seitenmenü (nur mit Zugang an und angemeldet) |
| Im *Logbuch*: links / rechts, hoch / runter, Esc | andere Art von Zeilen wählen, durch die Zeilen gehen, schließen |
| Seitenmenü offen: hoch / runter, Enter, Esc | Seite wählen (blauer Rahmen), öffnen und Menü schließen, Menü schließen |

**Anleitung.** Das Fragezeichen **?** rechts in der oberen Leiste (oder die Taste `?`) öffnet die Anleitung in einem Feld neben der Seite; Esc schließt sie.
Es gibt vier Reiter: *Diese Seite* (klicke auf einen Teil und er wird auf dem Bildschirm eingerahmt), *So geht's* (Anleitungen;
*Schritt für Schritt zeigen* geht von Seite zu Seite), *Meldungen* und *Tasten*. Die Suche geht durch alles. In den Einstellungen hat jedes
Feld ein eigenes **?** mit Erklärung, *Aktuell*, *Standard* und *Erlaubt*. Auf einem schmalen Bildschirm füllt das Feld den ganzen
Bildschirm und die Erklärung zu einem gezeigten Teil steht unten. Die Rolle Benutzer sieht nichts über Einstellungen.

![Anleitung neben der Seite](docs/readme/0b-handleiding.png)

Eine lange Seite scrollt mit Bild auf/ab, der Maus oder dem Scrollrad. Die Zyklen von heute und morgen bewegen sich zusammen;
ein Tag, der nicht weiter kann, bleibt stehen und bewegt sich erst wieder, wenn der andere Tag beim selben Zyklus ist.

Die geöffnete Seite aktualisiert sich selbst (standardmäßig alle 5 oder 15 Sekunden, einstellbar in [6.7 Aktualisierung](#67-aktualisierung)). Damit das Dashboard ruhig bleibt, wird ein Teil nur erneut an den
Browser gesendet, wenn sich sein Inhalt geändert hat, und sonst einmal pro Minute.

---

## Was du brauchst

Ohne die ersten vier Zeilen funktioniert das Dashboard nicht. Der Rest ist nur für den genannten Teil nötig.

| Erweiterung | Nötig für | Wo |
| --- | --- | --- |
| Victron GX (Cerbo GX) mit **Venus OS Large** und eingeschaltetem Node-RED | alles | Remote Console > Venus OS Large. Node-RED 3.0.2 oder neuer |
| Node-RED-Paket **`@victronenergy/node-red-contrib-victron`** (1.7.29 oder neuer) | Messen und Steuern von Wechselrichtern, Akku und Netz | in Venus OS Large enthalten |
| Node-RED-Paket **`@flowfuse/node-red-dashboard`** (1.39.0 oder neuer), auch Dashboard 2.0 genannt | alle Bildschirme | Node-RED > Menü > *Manage palette* > *Install*, falls noch nicht vorhanden. Das alte `node-red-dashboard` ist etwas anderes |
| Internetverbindung | Strompreise von EnergyZero (kein Konto nötig) | funktioniert von selbst |
| VRM-Standort-ID und Token | Verkaufsplan an VRM, Statistiken aus VRM | Einstellungen > 3, siehe [6.3](#63-standort-und-vrm) |
| **MQTT** auf dem GX eingeschaltet | Ladestation, JK-BMS, Akkugesundheit (Diagramm der Wechselrichter) und die App | GX: Einstellungen > Services > MQTT |
| Schlüssel von Meteoserver (kostenlos) | Solarprognose, erwarteter Solarertrag und Solar in der Planung | meteoserver.nl, danach Einstellungen > 6, siehe [6.5](#65-apis) |
| Victron EV Charging Station | Ladestation und Intelligentes Laden | mit dem GX verbunden |
| JK-BMS über CAN-Bus oder **dbus-serialbattery** (USB/seriell) | JK-BMS und Akkugesundheit | siehe [5. JK-BMS](#5-jk-bms) |
| **Zugangsmodul** (`ress-toegang.js` und `ress-toegang-qrcode.js`) | Anmelden mit Konten, PIN und Authenticator | siehe [INSTALL.de.md](INSTALL.de.md#6-zugangsmodul-anmeldung-optional) |
| **Tailscale** auf dem GX (optional, nicht von Victron) | Dashboard und App unterwegs, ohne Ports im Router zu öffnen | [TailscaleGX](https://github.com/kwindrem/TailscaleGX), installieren mit [SetupHelper](https://github.com/kwindrem/SetupHelper), siehe [INSTALL.de.md](INSTALL.de.md#9-unterwegs-über-ein-vpn-optional) |

Das Paket `victron-vrm-api` ist nicht nötig: RESS holt die Daten selbst aus VRM.

## Datenverbrauch

Gemessen in der Demo von Build 68 mit Beispieldaten, ohne Komprimierung; bei deiner Anlage kann es abweichen.

**Internet, immer (auch wenn niemand zuschaut): weniger als etwa 0,5 MB pro Tag.**

| Dienst | Wie oft | Verbrauch |
| --- | --- | --- |
| Strompreise (EnergyZero) | morgen ab 13:00 jede Stunde, bis sie da sind; heute nur, wenn sie fehlen | 47 kB pro Preistag, meist 0,05 bis 0,15 MB pro Tag |
| Solarprognose (Meteoserver) | alle 2 Stunden, einstellbar von 1 bis 6 Stunden | geschätzt höchstens 0,25 MB pro Tag |
| Verkaufsplan an VRM | jede Nacht und nach einer Änderung | einige kB pro Tag |
| Statistiken aus VRM | nur mit VRM als Quelle oder beim Abrufen des Verlaufs aus VRM | nicht gemessen |

Was Venus OS selbst an VRM sendet, gehört nicht zu RESS und ist nicht mitgezählt.

**Dashboard geöffnet: etwa 4 bis 12 MB pro Stunde und Bildschirm**, je nach Seite. Zu Hause läuft das über dein eigenes Netz; unterwegs, über VPN oder VRM, zählt es
auch als mobile Daten. Das erste Öffnen kostet etwa 6 MB extra, danach behält der Browser das meist. Standardmäßig bekommt nur die Seite, die du
geöffnet hast, neue Daten; ein verborgener Tab oder ein gesperrtes Telefon bekommt nichts. Schaltest du *Nur die geöffnete Seite aktualisieren* aus, werden
alle Seiten aktualisiert und es sind etwa 26 bis 38 MB pro Stunde. Tempo und erwartete Tagessumme stehen in [6.7 Aktualisierung](#67-aktualisierung).

| Seite | Standardmäßig alle | Pro Stunde, wenn diese Seite geöffnet ist |
| --- | --- | --- |
| Ladestation | 5 s | 4 bis 10 MB, beim intelligenten Laden bis etwa 15 MB |
| Energiemanagement | 5 s, Batterieanalyse 15 s | 5 bis 9 MB |
| RESS | 15 s | 6 bis 9 MB |
| Akkugesundheit | 5 s | 3 bis 7 MB |
| JK-BMS | 5 s | 3 MB |
| Statistiken und Einstellungen | 5 bis 10 s | weniger als 1 MB |

**App geöffnet und mit dem Cerbo verbunden: etwa 1 bis 5 MB pro Stunde** an RESS-Daten, je nach Seite; mit einer App von vor Build 69 etwa 2 MB. Die eigenen Daten von Victron kommen noch dazu.

---

## 1. Energiemanagement

![Energiemanagement](docs/readme/1-energiebeheer.png)

Die Startseite, in zwei Spalten. Links der Kasten **Aktueller Status und Batterie** mit der **Planung (fortlaufend)** darunter
und unten der Schaltfläche **Preise und Blöcke Jetzt Neu Berechnen**; rechts **Steuerung und Schalter** mit der
**Batterieanalyse und (Ent-)Ladeplan (live)** darunter.

### 1.1 Aktueller Status und Batterie

**Batterie.** In der Mitte des Kastens steht dieselbe Batterie wie in der App: 20 Balken für den Ladezustand (`/Dc/Battery/Soc`
des GX, 5% pro Balken), rot bis 25%, orange bis 50%, darüber grün. Beim Laden (Batterieleistung über 50 W) füllt sich der nächste Balken
immer wieder von links nach rechts; beim Entladen (unter −50 W) leert sich der oberste Balken. Links stehen *SoC* (zum Beispiel
*62,4%*) und *Kapazität*, der Inhalt in kWh, zum Beispiel *18,0 von 28,9 kWh*:

> Inhalt (kWh) = SoC / 100 × gemessene Batteriekapazität

Das erscheint nur mit einer gültigen Kapazitätsmessung der letzten 48 Stunden (siehe
[Effektive Batteriekapazität](#effektive-batteriekapazität)) und einer eingetragenen Batteriekapazität. Sonst wird nur der SoC angezeigt.

**Batteriezustand** (Kopf unter der Anzeige) und die Animation, wie in der App. Die Richtung folgt dem, was RESS tut; nur
wenn RESS im Standby ist oder DESS an ist, zählt die gemessene Batterieleistung `/Dc/Battery/Power`:

| Situation | Zustand | Farbe | Animation |
| --- | --- | --- | --- |
| RESS lädt (auch manuell), oder die Batterieleistung ist ≥ 750 W im Standby / ≥ 5 W mit DESS | Laden | grün | der nächste Balken ist kurz leer, füllt sich von links nach rechts, bleibt kurz voll und verblasst (1,2 s) |
| RESS entlädt (auch manuell), oder die Batterieleistung ist ≤ −750 W im Standby / ≤ −5 W mit DESS | Entladen | rot | der oberste Balken leert sich von rechts nach links und bleibt kurz leer (1,2 s) |
| dazwischen | Inaktiv | orange | keine |
| kein Wert | Unbekannt | grau | keine |

Die Grenze von 750 W im Standby sorgt dafür, dass die Batterie nur als ladend oder entladend zählt, wenn Hausverbrauch oder Sonne wirklich
viel Energie hinein oder heraus bewegt.

Rechts steht die Leistung in W (ohne Vorzeichen), in jedem Zustand in Farbe: **rot**, wenn Leistung aus der Batterie fließt, **grün**, wenn sie in die Batterie fließt (unter 5 W ohne Farbe).

**Prognose neben der Batterie.** Rechts neben der Batterie, wenn RESS steuert, eine Schätzung, wann das Ziel erreicht wird, mit
*Aktualisiert um 15:20* darunter:

| Modus | Ziel | Beispiel |
| --- | --- | --- |
| Standby | Min SoC in diesem Moment | *Bei diesem Verbrauch wird Min SoC 10% gegen 19-12-2026 06:00 erreicht* |
| Entladen | Entladen Minimum-SoC | *Bei dieser Entladeleistung wird Min SoC 35% gegen 18-12-2026 16:20 erreicht* |
| Laden | Ziel-SoC des Ladeblocks; beim manuellen Laden der Maximale SoC beim Laden | *Bei dieser Ladeleistung werden 94% gegen 19-12-2026 04:10 erreicht* |

Der Flow nimmt die durchschnittliche Batterieleistung der letzten 5 Minuten:

> Zeit bis zum Ziel = |SoC − Ziel-SoC| / 100 × Batteriekapazität / durchschnittliche Batterieleistung

Die Batteriekapazität ist die gemessene Kapazität der letzten 48 Stunden, sonst die eingestellte. In einem anderen Modus beginnt die Messung
neu: nach 1 Minute gibt es eine erste Schätzung, danach wird sie alle 5 Minuten erneuert. Beim geplanten Entladen stoppt RESS
am Ende der Entladeviertelstunden, also manchmal früher als zur geschätzten Zeit.

**Sonne erwartet.** Darunter, durch eine Linie getrennt, der erwartete Solarertrag aus der Solarprognose (Einstellungen > 6. APIs),
in Orange: *Sonne erwartet: heute noch 4,8 kWh · morgen 6,4 kWh*. *Heute noch* ist die Summe der restlichen Stunden von heute.

Der Kasten bleibt leer mit DESS, beim Nachladen (dann ist das Ziel eine Spannung), wenn die Batterie in die falsche Richtung geht oder bei
weniger als 50 W, wenn das Ziel schon erreicht ist oder wenn die Batteriekapazität nicht eingetragen ist.

**Zeilen in der Tabelle:**

| Zeile | Inhalt | Quelle |
| --- | --- | --- |
| Batterie | Spannung (V) · Strom (A) · Temperatur (°C) | `/Dc/Battery/Voltage`, `/Current`, `/Temperature` |
| Wechselrichter | Systemzustand und Leistung (*Laden*, *Abgabe* oder *Ruhe* mit W) | `/SystemState/State`, `/Dc/Vebus/Power` |
| Netz | Summe von L1 + L2 + L3 in W mit *Bezug* oder *Einspeisung* (Einspeisung in Grün) | `/Ac/Grid/L1..L3/Power` |
| Aktiver Modus | eine eigene Zeile pro Gerät, auch in Ruhe (ab Build 64): **Hausbatterie** (*Laden*, *Entladen*, *Standby* oder *Standby, lädt/liefert … W* ab 750 W) mit dem Modustext darunter; **Ladestation** (*Lädt … W*, *Lädt … W mit Sonne*, *Geplant 01:30 – 05:57*, *Wartet auf Auto*, *Kein Auto angeschlossen*) mit Profil, SoC von-bis, fertig gegen und verbleibenden kWh, und woher die Leistung kommt; **Solarertrag** (*Liefert … W* ab 50 W, *Kein Ertrag*, *Unbekannt* bei einer Messung älter als 2 Minuten) mit der Aufteilung (zuerst Haus, dann Auto, dann Hausbatterie, Rest ins Netz; berechnet) und der Prognose. Farbe links: grün laden, rot entladen, gelb liefern, blau geplant, grau Ruhe. Ein nicht vorhandenes Gerät bekommt keine Zeile. Der Modustext ist zum Beispiel `LADEN [NACHT] (00:00-04:45) \| 6000W \| MinSoC: 10% \| accu max 6000W, net tot 13750W` oder `NALADEN tot 57,00 V (12/60 min, nu 56,80 V)` (auf dem Bildschirm übersetzt); mit DESS an *VRM Dynamic ESS (Automatisch)*. Im Standby steht dort auch, wann das nächste Laden oder Entladen beginnt, zum Beispiel *Nächstes: Laden um 02:30 (morgen)*. | Tabblatt 2.0 |
| Netz-Sollwert und Min. SoC | der Sollwert und der minimale SoC, die jetzt an den GX gehen (beim Laden steht der Sollwert auf dem Anschlusslimit, siehe [Laden und Entladen über die Wechselrichtergrenzen](#laden-und-entladen-über-die-wechselrichtergrenzen)); mit DESS *Gesteuert durch VRM DESS* | Tabblatt 2.0 |
| Sonnenstunden und Solarbonus | Sonnenaufgang – Sonnenuntergang (auf Viertelstunden gerundet) und ob der Solarbonus an ist | Tabblatt 1.0 |

Live-Werte werden nur angezeigt, wenn sie in den letzten 2 Minuten angekommen sind; sonst steht "-" da.
Ist der Systemzustand *VE.Bus-Fehler*, wird die Zeile Wechselrichter rot.

Der Systemzustand wird übersetzt: Aus, Niedrige Leistung, VE.Bus-Fehler, Bulk-Laden, Absorption, Erhaltung, Speicher, Ausgleich,
Durchleitung, Wechselrichten, Unterstützen, Batteriewartung, Externe Steuerung (ESS), Entladen, Wartung, Nachladen, Geplantes Laden.

### 1.2 Steuerung und Schalter

| Bedienelement | Was passiert |
| --- | --- |
| **Dynamic ESS** (Schalter) | *An* = VRM Dynamic ESS steuert (DESS Mode 1). *Aus* = RESS steuert mit eigenen Viertelstundenblöcken (DESS Mode 0). Siehe [Umschalten zwischen DESS und RESS](#umschalten-zwischen-dess-und-ress). |
| **Solarbonus** (Schalter) | Nutzt zwischen Sonnenaufgang und Sonnenuntergang die Solarbonus-Formel für den Verkaufspreis. Der Verkaufsplan an VRM und die Preise werden sofort neu berechnet. |
| **Manuell Laden** | Lädt mit der Ladeleistung dieses Moments (Tag oder Nacht), unabhängig vom Plan. |
| **Manuell Entladen** | Entlädt mit der Entladeleistung dieses Moments, bis zum Entladen Minimum-SoC. |
| **Manuell Standby** | Hält die Batterie im Standby (Standby-Sollwert, Standby-MinSoC). |
| **Manuell Stoppen** | Beendet den manuellen Modus. Der Plan (oder DESS) übernimmt wieder. |
| **+15 min Verlängern / −15 min Verkürzen** | Verschiebt das Ende des manuellen Modus. Der Schritt ist einstellbar (Standard 15 min). |

Die Schaltflächen zeigen die eingestellte Dauer, zum Beispiel *Manuell Laden (60 min)*; nach einer Änderung in Einstellungen innerhalb von 15 Sekunden.
Die Schaltfläche des aktiven Modus wird **grün**, die anderen **blau**. Ohne manuellen Modus ist *Manuell Stoppen* grün.
Die Farben werden alle 5 Sekunden aktualisiert.

**Regeln des manuellen Modus** (zentral in Tabblatt 1.0 verwaltet):

- Die Dauer ist *Manueller Modus: Dauer* aus Einstellungen > 4 (Standard **60 Minuten**), immer zwischen minimaler und maximaler Dauer (Standard 15 und 240 Minuten).
- Verlängern geht bis *jetzt + maximale Dauer*. Verkürzen auf 0 min beendet den Modus.
- War DESS beim Start an, wird DESS vorübergehend ausgeschaltet und **automatisch wieder eingeschaltet**, wenn der Modus abläuft
  oder gestoppt wird. Wechselt man zwischen Laden, Entladen und Standby, bleibt der ursprüngliche DESS-Zustand gespeichert.
- Schaltet man DESS selbst ein oder aus, endet der manuelle Modus, ohne DESS wiederherzustellen.
- **Manuelles Laden stoppt endgültig**, sobald der SoC den *Maximalen SoC beim Laden* erreicht (wenn der unter 100% liegt).
- **Manuelles Entladen** stoppt (Standby) beim *Entladen Minimum-SoC*, und auch, wenn der SoC unbekannt, veraltet oder eingefroren ist.
- Alle 15 Sekunden prüft der Flow, ob der Modus abgelaufen ist.

### 1.3 Planung (fortlaufend)

Alle geplanten **Zyklen** von jetzt bis zum letzten bekannten Preis (heute und ab etwa 13:00 morgen), auch wenn ein Zyklus über
Mitternacht läuft. Ein Zyklus ist Laden gefolgt von Entladen; ein Zyklus ohne Laden entlädt Energie, die schon in der Batterie ist,
ein Zyklus ohne Entladen ist *nur laden*. Oben: bis wann Preise bekannt sind, der SoC bei der Planung und die Zeit der Berechnung.

**Genug für das Haus (ab Build 69).** RESS hält immer genug in der Batterie für das Haus bis zum nächsten Laden und schaut dafür 48 Stunden voraus. Für die Stunden nach dem letzten
bekannten Preis rechnet es mit dem Durchschnittspreis derselben Uhrzeit der letzten 7 Tage. Unter der Überschrift steht dann *Danach vorläufig: Laden …*. Sobald die neuen
Preise da sind, plant RESS neu. Ins Netz entladen wird nur zu echten Preisen.

| Spalte | Bedeutung |
| --- | --- |
| # | Nummer des Zyklus; der laufende oder nächste hat einen weißen Balken, vergangene sind grau |
| Laden (blau) | von der ersten bis zur letzten Ladeviertelstunde, z. B. *Di 22-12 23:30 – Mi 23-12 05:30*, mit der Zahl der Viertelstunden (*mit Standby-Viertelstunden*, wenn dazwischen nicht geladen wird) |
| Entladen (grün) | von der ersten bis zur letzten Entladeviertelstunde, mit der Zahl der Viertelstunden |
| Tal | durchschnittlicher Einkaufspreis der Ladeviertelstunden |
| Spitze | durchschnittlicher Netto-Verkaufspreis der Entladeviertelstunden |
| Marge | Spitze − Tal (ohne Laden: Spitze − der Preis der Energie in der Batterie) |
| SoC | SoC zu Beginn → nach dem Laden → nach dem Entladen |

Auf einem schmalen Bildschirm (Telefon) wird jeweils ein Zyklus angezeigt, mit den Pfeilen (*Zyklus 1 von 3*) oder Pfeil links/rechts auf der
Tastatur zum Blättern. Dort stehen die Lade- und Entladeviertelstunden als Zeiten (*Di 23:30-00:00, Mi 01:15-02:30, …*):
vergangene in Grau, die laufende fett in Weiß.

Unter der Planung, unten im Kasten, steht die Schaltfläche **Preise und Blöcke Jetzt Neu Berechnen**. Ein Fenster zeigt, dass RESS arbeitet, und danach das Ergebnis: wie viele Preise da sind und wann
als Nächstes geladen und entladen wird, oder warum es nicht geklappt hat. Es schließt sich nach 8 Sekunden von selbst.

Ist ein manueller Modus aktiv, erscheint oben ein Balken (blau für Laden, grün für Entladen, orange für
Standby) mit der Endzeit und den verbleibenden Minuten. Viertelstunden von heute, die in dieses Fenster fallen, bekommen
**(angepasst)** hinter der Zeit.

Ohne lohnende Zyklen steht da *Keine lohnenden Zyklen; die Batterie ist im Standby*.

### 1.4 Batterieanalyse und (Ent-)Ladeplan (live)

Ein Kontrollpanel, das alle 15 Sekunden aktualisiert wird.

| Zeile | Inhalt | Farbe |
| --- | --- | --- |
| SoC-Messung | *OK: 62,4%*; *Veraltet*, wenn 60 s kein Wert kam; *Eingefroren bei x%: Entladen pausiert*; *Unbekannt* | grün oder rot |
| Batteriekapazität | gemessene Kapazität, eingestellte Kapazität, letzte Messung (beim Laden oder Entladen) und wie lange her | orange, wenn die gemessene Kapazität unter 90% der eingestellten liegt |
| Letzter Ladeblock | SoC am Ende des letzten Ladeblocks gegenüber dem berechneten SoC, mit der Abweichung | orange bei 3% oder mehr zu niedrig |
| Preise abrufen | pro Tag *OK* mit Zeit und Zahl der Viertelstunden (zum Beispiel 96/96), *OK (Stundenpreise, nächster Versuch hh:mm)*, *noch nicht veröffentlicht*, *wird ab 13:00 abgerufen*, oder *FEHLER* mit Versuch x/9 und der Zeit des nächsten Versuchs, oder *GESTOPPT* | rot bei einem Fehler |
| Nach dem Entladen | die Untergrenze des nächsten Zyklus mit Entladen, zum Beispiel *23% (3,9 kWh Hausverbrauch bis 01:15, dann Laden)* (ab Build 63) | |

**(Ent-)Ladeplan (live)** (ab Build 64; bis Build 63 nur der Entladeplan). Der Kopf zeigt pro Zyklus, wann er berechnet wurde,
bei welchem SoC, das Entladen und wo es stoppt, und wie viel Energie verfügbar und geplant ist (mit Mangel oder Überschuss). Darunter die nächsten
**5 Viertelstunden** mit Laden oder Entladen, ab der laufenden Viertelstunde: **Viertelstunde**, **Modus** (Laden blau, Entladen orange, Standby grau), **Preis**,
**Leistung** und **SoC** (erwarteter SoC zu Beginn der Viertelstunde). Entladen nutzt die Live-Aufteilung (siehe [Live-Entladesteuerung](#live-entladesteuerung)),
Laden und der Rest die fortlaufende Planung. Jede Standby-Viertelstunde dazwischen hat eine eigene Zeile.
*Alle Viertelstunden anzeigen (n)* klappt die ganze Liste auf, *Weniger anzeigen* klappt sie wieder zu. Ohne geplantes Laden oder Entladen:
*Kein Entladeplan aktiv* mit Strichen.

**Letzte Meldungen.** Die fünf neuesten Meldungen aller Flows; **Mehr ›** öffnet ein Pop-up mit den letzten 25
(neueste zuerst), wie in der App (Fehler rot, Warnungen orange), zum Beispiel ein
fehlgeschlagener Preisabruf, ein Ladeblock, der nicht voll wurde, oder ein fehlgeschlagenes VRM-Update. Dieselbe Meldung wird nicht
innerhalb von 10 Minuten wiederholt; höchstens 50 Meldungen werden behalten.

---

## 2. Statistiken

![Statistiken](docs/readme/2-statistieken.png)

Dieselben Statistiken wie in der App. **Quelle** (Wahl in [7. Daten](#66-daten)): standardmäßig die **eigenen Messungen
des Cerbo**; mit Quelle VRM (oder für einen Zeitraum ohne eigene Messungen) die **VRM-API** mit VRM-Standort-ID und Token aus
Einstellungen > 3 (siehe [Standort und VRM](#63-standort-und-vrm)). Die verwendete Quelle steht unten.
Die Tasten für den Zeitraum und das Datum von *Verlauf* bleiben beim Scrollen oben stehen (ab Build 77).

**Eigene Messungen.** Alle 5 Sekunden liest der Flow (Tabblatt 3.0, Gruppe 3.1) die Netzleistung (L1+L2+L3), die Solarleistung,
die Batterieleistung (`/Dc/Battery/Power`), die Ladestation und den SoC. Verbrauch ist Netz + Sonne − Batterie. Die Energie wird
pro Viertelstunde addiert und wie bei VRM aufgeteilt: Sonne zuerst an den Verbrauch, dann an die Batterie, der Rest ins Netz; Batterieentladung
zuerst an den Verbrauch, der Rest ins Netz; Netzbezug zuerst an den Verbrauch, der Rest an die Batterie. Jede abgeschlossene
Viertelstunde kommt in die Monatsdatei `/data/home/nodered/.node-red/ress-statistieken/JJJJ-MM.json` (etwa 50 Byte pro Viertelstunde,
etwa 140 kB pro Monat). Nach einem Neustart werden die Dateien wieder eingelesen; es fehlen nur die Minuten, in denen Node-RED nicht lief.

**Zeitraum.** Oben wählt man *Gestern*, *Heute*, *Morgen*, *Woche* (die letzten 7 Tage), *Monat* (die letzten 30 Tage) oder *Verlauf*, auch mit Pfeil links/rechts. *Morgen* ist grau, bis die Preise für morgen bekannt sind; ein Klick zeigt, wann sie kommen. Um Mitternacht wechselt die Seite von selbst zum neuen Tag; bei *Verlauf* bleibt das gewählte Datum stehen.

![Verlauf](docs/readme/2b-history.png)

**Verlauf** (ab Build 64): auf einen Tag aus den eigenen Messungen zurückblicken. ‹ › geht einen Tag zurück oder vor; das Datum öffnet einen
Kalender mit dem Betrag pro Tag (grün erhalten, − bezahlt, grau keine Daten). Oben vier Summen: *An das Netz bezahlt*, *Vom Netz erhalten*,
*Tageskosten* und *Vorteil durch Sonne und Batterie* (gegenüber allem aus dem Netz). Darunter aufklappbare Teile (*Alle aufklappen / Alle zuklappen*; ab Build 74 beim Öffnen alle zu),
jeder mit einem dunkelgrauen Balken mit den Hauptzahlen: **Hausbatterie** (geladen und entladen, Kosten und Ertrag, Verschleiß, Ergebnis, Diagramme Laden/Entladen
und SoC, Sitzungen), **Auto** (aus Netz, Sonne und Hausbatterie, Ladesitzungen mit Auto und Akku von-bis aus dem intelligenten Laden), **Hausverbrauch** (pro Stunde, Nacht, höchste
Viertelstunde, vorige 7 Tage), **Sonne** (wohin sie ging, Prognose und erreicht), **Netz** (pro Stunde), **Strompreise** (pro Viertelstunde, mit dem, was die Batterie tat)
und **Batteriedaten und Meldungen** (niedrigste und höchste Zellspannung, Temperatur, Zeit Laden/Entladen/Standby, Meldungen dieses Tages).

**Ladeleistung während des Ladens** (ab Build 75). Öffne unter *Auto* eine Ladesitzung und du siehst die gemessene Leistung pro 10 Sekunden, mit dem eingestellten Ladestrom gestrichelt und dem Weiterladen nach 100% in eigener Farbe.
Zeige oder tippe in die Kurve für die Werte. RESS misst alle 10 Sekunden und behält das zuerst im Speicher; alle 15 Minuten wird es in einem Zug in `ress-statistieken/laden_JJJJ-MM.jsonl` geschrieben, es wird also wenig geschrieben.
Fällt der Strom aus, verlierst du höchstens diese 15 Minuten. Die Dateien bleiben so lange erhalten wie die anderen Messungen (Einstellungen > 7). Sitzungen vor Build 75 zeigen Mittelwerte pro Viertelstunde.
Haus und Auto teilen Netz, Sonne und Batterie anteilig; Sonne ist kostenlos, Energie aus der Batterie kostet, was ihr Laden gekostet hat. Preise pro Viertelstunde, Zellspannung,
Temperatur und Meldungen werden ab Build 64 gespeichert (Jahresdatei `ress-statistieken/dagen_JJJJ.json`); ältere Tage zeigen nur kWh.

**Prognose** (Heute und Morgen). Schraffierte Balken sind eine Prognose, volle Balken sind gemessen. Bei *Heute* sind die
aktuelle Stunde (gemessener Teil plus die Prognose für den Rest der Stunde) und die kommenden Stunden schraffiert; bei *Morgen* der ganze Tag,
und dann sind auch die Summen und das Netz (pro Stunde, gepunktet) Prognosen. Der erwartete SoC ist eine gepunktete blaue Linie, die beim
aktuellen SoC beginnt. Der Flow rechnet pro Viertelstunde von jetzt bis zum Ende von morgen:

| Teil | Prognose |
| --- | --- |
| Sonne | aus der Solarprognose (Einstellungen > 6. APIs) |
| Verbrauch | Durchschnitt derselben Viertelstunde der letzten 7 Tage (eigene Messungen, ohne Ladestation) |
| Batterie laden | in einem geplanten Ladeblock: Lade-Sollwert + Sonne − Verbrauch, bis zum Ziel-SoC des Blocks |
| Batterie entladen | in einer geplanten Entladeviertelstunde: was über dem *Entladen Minimum-SoC* liegt, verteilt über die restlichen Entladeviertelstunden |
| Standby | Sonne − Verbrauch (+ Standby-Sollwert) in die oder aus der Batterie, zwischen dem *Standby Minimum-SoC* und 100% |
| Ladestation (ab Build 74) | eine gestartete Planung (Start/Stopp, Stopp oder Intelligentes Laden): was das Auto noch laden wird, mit den erwarteten Kosten in der Kachel *Ladestation*. Bei Stopp ohne *Auto und Ziel* rechnet RESS bis zur Stoppzeit; ist das Auto früher voll, wird es weniger |

Die Kapazität ist die gemessene Kapazität (wenn aktuell) oder die eingestellte. Ist der Plan für morgen noch nicht bekannt (Preise
meist nach 13:00), rechnet Morgen nur mit Standby; das steht dann unten auf der Seite. Sind die Preise da, aber ist der Preisunterschied für einen Zyklus zu klein, steht das dort auch.

**Summen** über den gewählten Zeitraum, in zwei Gruppen: *Netzbezug* (rot) und *Einspeisung* (grün), daneben *Verbrauch*,
*Akku geladen*, *Akku entladen*, *Ladestation* und *Solar*.

**Beträge** (ab Build 73, mit den eigenen Messungen des Cerbo). Unter den kWh steht bei jeder Kachel, was es gekostet oder eingebracht hat, und darunter der gewichtete Durchschnittspreis pro kWh. Es gibt zwei Gruppen:

| Gruppe | Kachel | Was der Betrag bedeutet |
| --- | --- | --- |
| **Wirklich bezahlt und erhalten** | Netzbezug | was du an das Netz bezahlt hast: jede Viertelstunde zum Einkaufspreis dieser Viertelstunde |
| | Einspeisung | was du vom Netz bekommen hast, zum Verkaufspreis. Rechts oben steht der Saldo aus beiden |
| **Verteilung über deine Anlage** | Verbrauch | was das Haus gekostet hat: Strom aus dem Netz zum Einkaufspreis, aus der Batterie zum durchschnittlichen Ladepreis, Sonne kostenlos |
| | Akku geladen | was das Laden aus dem Netz gekostet hat; Sonne ist kostenlos |
| | Akku entladen | der Wert: an das Netz verkauft oder Einkauf gespart. Ohne Abzug von Ladekosten und Verschleiß |
| | Ladestation | was das Auto gekostet hat, genauso berechnet wie das Haus |
| | Solar | der Wert: gesparter Einkauf plus Verkauf. Sonne, die in die Batterie ging, zählt erst beim Entladen |

Die zweite Gruppe ist eine Berechnung und überschneidet sich mit der ersten: Addiere diese Beträge also nicht zum Netz. Die Regeln sind dieselben wie bei *Verlauf*. Fixkosten zählen nicht mit.
Sind für einen Tag keine Preise gespeichert, steht dabei, für wie viele Tage der Betrag gilt. Preise von Tagen vor Build 64 holt RESS einmalig und rechnet sie mit deinen heutigen Formeln um. Mit Quelle VRM siehst du nur kWh. Bei *Morgen* sind die Beträge eine Prognose.

**Energie pro Stunde** (Gestern, Heute) oder **pro Tag** (Woche, Monat): pro Zeitraum Balken nebeneinander in der Reihenfolge der Legende:
Verbrauch (lila), Batterie laden (rot), Batterie entladen (grün), Ladestation (gelb) und Sonne (orange), mit dem Ladezustand der Batterie als blaue
Linie auf der rechten Achse (0–100%). Bei Woche und Monat ist die Energie die Tagessumme und der SoC der Tagesdurchschnitt. Bei Heute
ist die aktuelle Stunde mit *Jetzt* markiert.

Ab Build 78 steht in der Legende bei jeder Art auch die Summe, gleich wie in den Kacheln. Bei der Batterie steht der Stand in diesem Moment (Heute), der Stand am Ende des Tages (Gestern und Morgen) oder der Durchschnitt (Woche und Monat). Bei *Morgen* ist alles schraffiert, denn es ist eine Prognose; ein Strich bedeutet, dass RESS es noch nicht weiß.

**Netz pro Viertelstunde** (Gestern, Heute) oder **pro Tag** (Woche, Monat): die Netto-Netzenergie als Linie, rot über 0
(Bezug) und grün unter 0 (Einspeisung); die Farbe wechselt genau an der Nulllinie. Neben der Legende stehen der gesamte
Bezug und die gesamte Einspeisung. Bei Heute steht neben *Jetzt* die **Live-Netzleistung** des GX (L1+L2+L3), alle 5 Sekunden aktualisiert:
rot bei Bezug, grün bei Einspeisung.

| Größe | Berechnung (VRM-Codes: P = Sonne, G = Netz, B = Batterie; c = an Verbraucher, b = an Batterie, g = ins Netz) |
| --- | --- |
| Verbrauch | Gc + Pc + Bc, minus die Ladestation (damit eine Ladesitzung nicht doppelt zählt) |
| Sonne | Pc + Pb + Pg |
| Batterie laden / entladen | Gb + Pb / Bc + Bg |
| Netzbezug / Einspeisung | Gc + Gb / Pg + Bg |
| Ladestation | `evE` aus `live_feed_kwh` |
| Akku (SoC) | `bs` (Durchschnitt pro Zeitraum) |

Daten werden nur abgerufen, solange die Seite offen ist: beim Öffnen, beim Wählen eines Zeitraums und dann alle 5
Minuten. Eine Antwort, die jünger als 4 Minuten ist, kommt aus dem Speicher. VRM verarbeitet Messungen mit etwas Verzögerung, daher
kann die letzte Stunde noch fehlen. Schlägt der Abruf fehl, bleiben die letzten bekannten Daten mit einer Meldung stehen.
VRM lässt Viertelstunden weg, in denen nichts zum oder vom Netz ging; in *Netz pro Viertelstunde* zählen sie als 0.

---

**An die App.** Tabblatt 6.0 sendet die eigenen Messungen aus 3.0 jede Minute an die App (retained), damit die App zu Hause oder über VPN keine VRM-Statistiken braucht:

| Topic | Richtung | Inhalt |
| --- | --- | --- |
| `robosoft/ress/statistieken/kwartieren` | an die App (retained) | gestern und heute pro Viertelstunde, inklusive der laufenden Viertelstunde; Wh aufgeteilt wie bei VRM |
| `robosoft/ress/statistieken/dagen` | an die App (retained) | die letzten 30 Tage bis gestern, pro Tag, bei jeder neuen Viertelstunde |
| `robosoft/ress/statistieken/kosten` | an die App (retained) | die Beträge von Gestern, Heute, Morgen, Woche und Monat, wie auf der Seite (ab Build 73) |

## 3. RESS

![RESS](docs/readme/3-ress.png)

Ein großes Diagramm über **zwei Tage**: heute und morgen. Nach Mitternacht bleibt der vorige Tag links stehen, bis die
Preise des neuen Tages da sind; dann rückt das Diagramm einen Tag weiter.

**Oben:**

- Legende: Laden (blau), Entladen (grün), Standby (orange), Einkauf (durchgezogene blaue Linie),
  Verkauf (gepunktete grüne Linie), SoC (durchgezogene Linie, der gemessene SoC in der vergangenen Zeit, ab Build 64),
  Erwarteter SoC (gepunktete Linie ab jetzt) und Jetzt (rote Linie mit der aktuellen Zeit). Eine Ladeviertelstunde ist halb gelb, wenn der Akku dann auch mit Solarstrom lädt (gemessen oder erwartet, ab Build 67). Über dem Diagramm Klammern pro Zyklus (*Zyklus 1*, *Zyklus 2*, …).
- Rechts: *Planung erstellt HH:MM · geprüft HH:MM*. "Erstellt" ist der letzte Moment, an dem sich die Blockaufteilung wirklich
  geändert hat, "geprüft" der letzte Moment, an dem neu gerechnet wurde. War das nicht heute, kommt das Datum dazu.
- Pro Tag: Datum, **Tal** (niedrigster Einkaufspreis), **Spitze** (höchster Verkaufspreis) und die Zahl der Zyklen.

**Das Diagramm:**

- Zwei Preislinien pro Viertelstunde: der **Einkaufspreis** (was man bezahlt) und der **Verkaufspreis** (was man zurückbekommt), beide all-in
  nach den Tarifformeln aus Einstellungen > 2. Die Verkaufslinie springt in den Sonnenstunden nach oben, wenn der Solarbonus an ist.
- Beschriftungen beim niedrigsten Einkaufspreis und beim höchsten Verkaufspreis pro Tag (fett) und alle 3 Stunden der Einkaufspreis. Beschriftungen überlappen nie.
- Lila Linie = Mitternacht, rote Linie = jetzt. Eine rote gepunktete Linie markiert €0,00, wenn es negative Preise gibt.
- Oben links: **Mindestens nötige Tal-Spitze-Differenz**, die Differenz zwischen Verkaufs- und Einkaufspreis, die für einen Zyklus nötig ist:

  > Mindestdifferenz = (Tal + minimale Zyklusdifferenz + Batterie-Verschleißkosten) / Wirkungsgrad − Tal

- **Tal-Spitze pro Zyklus:** für jeden Zyklus (Lade- und Entladesitzung) beider Tage zwei graue gepunktete Linien, von der
  günstigsten Einkaufsviertelstunde im Ladeblock zur teuersten Verkaufsviertelstunde im Entladeblock: die untere auf der Höhe
  des Tals, die obere auf der Höhe der Spitze. Unter der oberen Linie steht die Differenz (Spitze − Tal), **grün**, wenn
  sie mindestens die nötige Mindestdifferenz ist, sonst **rot**. Achtung: die Planung ist strenger und nutzt die teuerste
  Viertelstunde des Ladeblocks (siehe [Planung](#fortlaufende-planung-ab-build-61)).
- Die y-Achse skaliert automatisch auf die Preise beider Tage.

**Der Blockbalken** unter dem Diagramm zeigt pro Viertelstunde, was der Plan tut: blau = Laden, grün = Entladen,
Ab Build 75 zeigt ein **rosa** Streifen unten im Balken, wann das Auto lädt: geplant (schraffiert) und schon geladen (voll).
orange = Standby, dunkelgrau = noch kein Preis. Ein aktiver manueller Modus überschreibt die Viertelstunden im Balken
von jetzt bis zum Ende dieses Modus.

**Viertelstunden-Detail.** Mit der Maus über eine Viertelstunde fahren (oder antippen) für die Details:

```
16-12 18:15-18:30 | Entladen (82%) | Einkauf: €0,3120 | Verkauf: €0,3260
```

Beim Laden wird das SoC-Ziel (der maximale SoC) angezeigt, beim Entladen der erwartete SoC nach dieser Viertelstunde, im Standby der Standby-MinSoC.

**Stundenpreise.** Sind die Viertelstundenpreise eines Tages noch nicht freigegeben, erscheint unter *Viertelstunden-Detail* eine rote Meldung,
zum Beispiel *19-12-2026: noch Stundenpreise, die Viertelstundenpreise sind noch nicht freigegeben. Letzter Versuch 18-12-2026
17:04, nächster 17:19.* (siehe [Preise abrufen](#preise-abrufen)). Die Linie im Diagramm ist dann eine Treppe pro Stunde.

**Preise und Blöcke Jetzt Neu Berechnen.** Ruft die Preise von heute und morgen sofort neu ab und berechnet die Blöcke neu
(dieselbe Schaltfläche wie auf der Startseite).

Sommer- und Winterzeittage werden richtig behandelt: das Diagramm folgt der tatsächlichen Zahl der Viertelstunden (92, 96 oder 100).
Fehlen die Preise für morgen nach 13:00 noch, stehen der Grund und der nächste Versuch unter dem Diagramm (oder in der leeren Hälfte).

---

### Ablauf: geplant und tatsächlich (ab Build 80)

![Ablauf](docs/readme/3b-verloop.png)

Die Schaltfläche **Ablauf** steht unter dem farbigen Balken. Mit den Pfeilen gehst du einen Tag zurück.

- **Oben** stehen geladen, entladen, Solar und Verbrauch: was wirklich war und was geplant war. Der weiße Strich ist der Plan. Darunter steht die Abweichung in Prozent, auch über 7 Tage.
- **Die Liste** zeigt pro Viertelstunde geplant und tatsächlich. Viertelstunden, die gut liefen, stehen zusammen in einer Zeile; klicke darauf, um sie zu sehen. Mit den Schaltflächen darüber wählst du Laden, Entladen, Standby oder Nur Abweichungen.
- **Rot** ist weniger als die Hälfte der geplanten Energie, ohne bekannten Grund. **Orange** ist mehr als 20 % anders als geplant. Kleine Unterschiede bis 0,3 kWh zählen nicht.
- **Bekannte Gründe** sind zum Beispiel: Ladeziel erreicht, Energie für das Haus aufgehoben, manueller Modus, Lernsitzung, Dynamic ESS an oder ein Akku, der weniger zulässt. Sie lösen keine Warnung aus.
- **Solarmodule**: der gemessene Wirkungsgrad der letzten 14 brauchbaren Tage und derselben Zeit ein Jahr zuvor. Diese Zahl ist unabhängig vom automatischen Anpassen, also fällt auch ein langsamer Rückgang auf. Nötig sind mindestens 5 brauchbare Tage.
- Der Plan wird ab Build 80 gespeichert. Für frühere Tage siehst du nur die Messung.

**Warnung.** RESS prüft innerhalb einer Minute nach jeder Viertelstunde, ob die Energie wirklich in den Akku oder aus ihm heraus ging. Auf jeder Seite erscheint ein Pop-up bei:

- 2 roten Viertelstunden hintereinander (eine Standby-Viertelstunde dazwischen zählt nicht);
- 3 roten Viertelstunden innerhalb von 3 Stunden;
- mehr als einem Viertel und mindestens 1 kWh zu wenig innerhalb von 3 Stunden.

![Warnung](docs/readme/3c-waarschuwing.png)

*Gesehen* schließt das Pop-up in diesem Browser. Misslingt danach noch eine Viertelstunde, kommt es wieder. Bis es gelöst ist, steht ein rotes Ausrufezeichen auf der Schaltfläche **Ablauf**.

**Aus dem Takt.** Weicht Solar, Verbrauch, Laden oder Entladen an 5 der letzten 7 Tage in dieselbe Richtung ab (mehr als 20 % und 2 kWh), steht das im Ablauf und einmal unter *Letzte Meldungen*. RESS passt selbst nichts an.

## 4. Ladestation

![Ladestation](docs/readme/4-laadpaal.png)

Steuerung der Victron EV Charging Station über MQTT auf dem Cerbo, mit einem Timer, der auf dem Cerbo selbst läuft.
Dashboard und RESS-App nutzen **denselben Timer** (Topic `robosoft/evtimer/*`), das Telefon muss also nicht an sein.
Dieser Timer ist seit Build 73 Teil von RESS selbst (Tabblatt 7.0, Gruppe *Laadtimer*). Ist das alte Tabblatt *Victron custom laadplanner* noch da, lösche es und klicke auf **Deploy**; bis dahin steuert RESS die Ladestation nicht doppelt.

### 4.1 Status

Modus der Ladestation (Manuell, Auto oder Geplant) und sechs Werte:

| Wert | Quelle |
| --- | --- |
| Status | Getrennt, Verbunden, **Lädt** (grün), Geladen, Wartet auf Sonne, Wartet auf Start, Niedriger SoC, oder ein Fehler (Erdschluss, Fehlerstrom, Überhitzung, …) |
| Leistung | `Ac/Power` (W) |
| Strom | eingestellter Ladestrom `SetCurrent` (A) |
| Sitzung | in dieser Sitzung geladene Energie (kWh) |
| Ladezeit | Dauer der Sitzung (h:mm) |
| Timer | *Start in 4:26 h*, *Stopp in 1:15 h* oder *wartet auf Auto* (orange) |

### 4.2 Bedienung

- **Start / Stopp.** Ohne Zeitplan: *Laden starten* und *Laden stoppen* (Stoppen fragt nach einer Bestätigung). Mit Zeitplan:
  *Timer starten* aktiviert den Zeitplan; *Timer stoppen* schaltet ihn wieder aus (der Zeitplan bleibt stehen, bis du die Seite verlässt). Lädt das Auto nach
  dem Zeitplan, wird die rechte Schaltfläche zu *Laden stoppen*. Start/Stopp funktioniert nur im Modus Manuell der Ladestation.
- **Ladestrom.** 6 A bis zum Maximalstrom der Ladestation, in Schritten von 1 A. Der neue Wert geht nach 0,7 s Pause an die Ladestation.
- **Timermodus:**

  | Modus | Bedeutung |
  | --- | --- |
  | Aus | kein Zeitplan |
  | Start/Stopp | von der Startzeit bis zur Stoppzeit laden |
  | Stopp | jetzt laden, zur Stoppzeit stoppen |
  | Intelligentes Laden | Node-RED plant und steuert das Auto neben der Hausbatterie (ab Build 64, siehe 4.4) |
  | 🗑 | den Zeitplan löschen (mit Bestätigung), auch auf dem Cerbo |

  Der Modus lässt sich nicht ändern, solange der Timer aktiviert ist oder läuft.
- **Speichern bei Timer starten** (ab Build 71). Was du bei *Timer-Modus*, den Zeiten und *Intelligentes Laden* wählst, ist zunächst nur ein Vorschlag auf dem Bildschirm: RESS berechnet Kosten und erwarteten SoC, speichert aber nichts.
  Erst *Timer starten* speichert alles. Wechselst du vorher die Seite oder aktualisierst sie, steht alles wieder auf dem Standard: *Aus*, 10 A, laden bis 100 %, fertig um 07:00 und ein leerer Akkustand zu Beginn. Autoprofile bleiben erhalten.
  Klickst du direkt nach einer Änderung auf *Timer starten*, rechnet RESS zuerst und startet dann mit den neuen Werten (ab Build 72). Passt es nicht, wählst du zuerst, was geschehen soll.
  Läuft der Timer schon, gehen Änderungen sofort an den Cerbo.
- **Cerbo ✓ / Gespeichert HH:MM.** Grün, wenn der Ladetimer auf dem Cerbo in den letzten 90 Sekunden geantwortet und die letzte
  Änderung bestätigt hat. Rot *Nicht erreichbar*, wenn der Ladetimer nicht antwortet. Ohne Bestätigung innerhalb von 30 s folgt eine Meldung.
- **⚡ Ladevorschlag.** Eine Ladedauer wählen (pro Viertelstunde, bis 12 Stunden) und zwei Vorschläge aus den RESS-Viertelstundenpreisen
  der nächsten 24 Stunden bekommen:
  - *Am günstigsten* (oder *Am günstigsten nachts*, wenn der Start zwischen 21:00 und 07:00 liegt): das zusammenhängende Fenster mit dem niedrigsten durchschnittlichen Einkaufspreis;
  - *So schnell wie möglich*: die erste volle Viertelstunde ab jetzt.

  Liegen beide innerhalb einer halben Stunde beieinander, bleibt nur einer. *Speichern* macht den Vorschlag zum Zeitplan (Modus Start/Stopp).

### 4.3 Timer und Kosten

- **Start und Stopp** mit −/+ in Schritten von einer Viertelstunde. Eine Startzeit in der Vergangenheit rückt zur nächsten Viertelstunde.
  Gelingt das Starten später (Auto noch nicht angeschlossen, oder die Ladestation reagiert nicht), **rückt die Stoppzeit mit**, damit
  die Ladedauer gleich bleibt. Kürzen auf vor jetzt während einer laufenden Sitzung fragt zuerst nach einer Bestätigung.
- **Übersicht:** Ladedauer · ca. kWh / Kosten, und der durchschnittliche, niedrigste und höchste Preis.
- **Balkendiagramm** pro Viertelstunde: Höhe = Preis; Farbe **grün** (günstigstes Drittel), **orange** (mittleres Drittel) oder
  **rot** (teuerstes Drittel) der Preisspanne innerhalb der Sitzung. Beim Laden sind vergangene Viertelstunden orange,
  der Rest grau, mit einer roten Jetzt-Linie.
- **Pro Viertelstunde:** Tabelle mit Zeit, Preis pro kWh und Kosten pro Viertelstunde, mit der Summe.
- **Tipp:** kostet ein Start eine Stunde später mindestens €0,05 weniger, wird das mit dem Betrag angezeigt.

**Berechnungen:**

> Leistung (kW) = Ladestrom (A) × 230 V × 3 Phasen / 1000
>
> Energie pro Viertelstunde (kWh) = Leistung / 4  (bei 16 A: 11 kW, 2,76 kWh pro Viertelstunde)
>
> Kosten pro Viertelstunde = Energie in dieser (Teil-)Viertelstunde × Einkaufspreis dieser Viertelstunde

Der Preis ist der **Einkaufspreis pro Viertelstunde** aus der RESS-Preistabelle (all-in, siehe Einstellungen > 2). Beim Laden:

> bisher = gemessene Sitzungsenergie × zeitgewichteter Durchschnittspreis der vergangenen Viertelstunden
>
> noch offen = geschätzte Energie der restlichen (Teil-)Viertelstunden × deren Preis

**Meldungen:** Auto nicht angeschlossen (der Timer startet, sobald das Auto da ist, Prüfung alle 5 Minuten); Starten oder Stoppen
fehlgeschlagen (erneuter Versuch alle 5 Minuten); Starten später gelungen (Stoppzeit verschoben); Starten gelang nicht vor der
Stoppzeit; der Cerbo hat die letzte Änderung nicht bestätigt.

**Batterie nicht ins Auto entladen.** Lädt das Auto (mehr als 500 W), während RESS im Standby ist, hält die Steuerung die
Hausbatterie still, sodass die Leistung für das Auto aus dem Netz kommt und nicht aus der Hausbatterie; siehe *Hausbatterie beim Laden* in 4.4.

### 4.4 Intelligentes Laden

Vierter Timermodus **Intelligentes Laden** (ab Build 64): Node-RED plant das Auto neben der Hausbatterie und steuert die Ladestation selbst; der Ladetimer ist dann aus.

Was auf der Seite steht, hängt vom Timermodus ab, genau wie in der App (ab Build 73):

| Timermodus | Was du siehst |
| --- | --- |
| Aus und Stopp | kein Block für das Auto |
| Start/Stopp, noch nicht gestartet | *Auto und Ziel*: Auto, Akku zu Beginn und Laden bis. Die Stoppzeit und der Ladevorschlag ergeben sich daraus. Nur wenn du schon ein Auto eingetragen hast |
| Intelligentes Laden, noch nicht gestartet | *Intelligentes Laden* mit allen Feldern unten und danach die Planung |
| Intelligentes Laden, Sitzung läuft | eine Zeile mit Auto, Ziel und Endzeit. Diese sind fest; klicke zum Ändern zuerst auf *Timer stoppen*. Die Wahl *Wenn die Hausbatterie auch lädt* bleibt möglich |

![Intelligentes Laden](docs/readme/4b-slim-laden.png)

Die Felder:

| Feld | Funktion |
| --- | --- |
| Auto | ein Autoprofil wählen; *Name und Daten* (Name, nutzbare Kapazität in kWh, erwarteter Verlust in %) und *Neues Auto*. Der Verlust wird nach jeder Sitzung dazugelernt (Frage *Wurde dieses Ziel erreicht?*) |
| Akku zu Beginn | der SoC des Autos beim Einstecken; bei jedem Start neu ausfüllen. Mit einem OBD2-Dongle trägt RESS ihn ein (siehe unten) |
| Laden bis | Ziel-SoC, mindestens Start + 25%; ab 75% beim Start fest 100% |
| Fertig um | Endzeit; der Plan zielt auf eine halbe Stunde früher |
| Wenn die Hausbatterie auch lädt | **10 A** neben der Hausbatterie (die Hausbatterie behält ihre günstigsten Viertelstunden, das Auto lädt daneben mit 10 A, davor und danach mit 16 A) oder **16 A, Vorrang Auto** (überall 16 A; die Hausbatterie bekommt, was am Anschluss übrig ist) |

**Akkustand aus dem Auto (optional, ab Build 78).** Mit einem OBD2-Dongle im Auto und einem ESP32 an der Einfahrt als Leser weiß RESS, wie voll das Auto ist.

- Erstelle unter *Einstellungen* > 9 einen *Leserschlüssel* und trage ihn im ESP32 ein. Kopple danach den Dongle unter *Name und Daten* des Autos und wähle den Autotyp.
- Kommt das Auto nach Hause, trägt RESS *Akku zu Beginn* ein und zeigt, wann gemessen wurde. Du kannst den Wert immer selbst ändern. Eine Messung bleibt 12 Stunden gültig; das stellst du unter *Einstellungen* > 9 ein.
- Beim Laden folgt RESS dem gemessenen Akkustand und stoppt beim gemessenen Ziel. Auch den Ladeverlust passt RESS damit an. Beides kannst du pro Auto ausschalten.
- Klicke auf die Zeile mit dem Akkustand für alle Daten aus dem Auto, etwa die Gesundheit des Akkus, die Zellspannung, den Kilometerstand und Fehlercodes. Die Fahrgestellnummer (FIN) sieht nur ein Administrator; sie steht nie im Logbuch, in einem Backup oder in der App.
- Eine Messung startet das Laden nie von selbst. Ohne Dongle oder Leser funktioniert Intelligentes Laden wie immer.

**Planung.** Viertelstunden bis *Fertig um* (mindestens 24 Stunden voraus; fehlen die Preise für morgen, vorläufig mit denen von heute). Pro Viertelstunde der Strom,
der neben Hausbatterie und Haus ins Anschlusslimit passt; Sonne zählt als kostenlos (70% der erwarteten Sonne, ab 6 A). Ab Build 76 beginnt das Laden zum
günstigsten Zeitpunkt und läuft ohne Unterbrechung bis zum Ziel. In den teuersten Viertelstunden lädt das Auto mit 6 A, dem niedrigsten Strom. Nur wenn am Anschluss keine 6 A frei sind, pausiert das Laden kurz. Der Planer der Hausbatterie (2.0) hält die geplanten Auto-Viertelstunden am Anschluss frei.

**Übersicht**: nötig für das Auto (mit Verlust), Ladeviertelstunden, Auto fertig oder Auto erreicht, Sonne ins Auto, Hausbatterie von-bis, Kosten. Darunter das Diagramm
bis *Fertig um* (Höhe = Einkaufspreis) und die Ladezeiten. **Vorschlag, die Hausbatterie zu nutzen**: spart Laden des Autos aus der Hausbatterie in teuren Viertelstunden mindestens
€0,25 und bleibt genug für das Haus, mit *Nutzen* / *Jetzt nicht*. **Zu wenig Zeit**: *Laden starten* öffnet ein Pop-up mit *16 A, Vorrang Auto*,
*Spätere Endzeit* (eine Wahl passt nur die Eingabe an) und *Trotzdem starten, bis x%*.

**Ausführung** (alle 5 s): Mode 0 (manuell), Ladestrom und Start/Stopp pro Viertelstunde, mit höchstens einem Schreibvorgang pro 30 s; die geladenen kWh werden gemessen.
Die Sitzung stoppt, wenn das Auto fertig ist oder 30 Minuten nach *Fertig um*. Wird der Anschluss zu knapp, sinkt der Ladestrom vorübergehend, höchstens bis auf 6 A.

**Wann ist das Auto fertig?** (ab Build 75, in jedem Timer-Modus)

- Das Auto nimmt 5 Minuten lang fast keinen Strom mehr, nachdem es wirklich geladen hat. Der Status *Geladen* der Ladestation reicht nicht: Er erschien manchmal schon, bevor das Laden begann.
- Oder die berechneten kWh sind geladen. Ist *Laden bis* 100%, lädt das Auto mit 6 A weiter (ab Build 76), um seine Zellen auszugleichen, bis es selbst stoppt oder bis *Auto nach 100% weiterladen* abgelaufen ist (Einstellungen > 4, standardmäßig 60 Minuten).
- Ist das Laden fertig, geht der *Timer-Modus* von selbst auf *Aus* zurück (ab Build 76). Klickst du selbst auf *Timer stoppen*, bleibt deine Wahl stehen, bis du eine andere Seite öffnest.
- Hast du bei *Start/Stopp* oder *Stopp* den *Akku zu Beginn* nicht eingetragen, endet das Laden zur Stoppzeit.
- Beginnt das Auto nicht, versucht RESS es noch dreimal. Gelingt das nicht, bittet dich eine Meldung, das Auto zu entriegeln und wieder zu verriegeln oder den Stecker neu einzustecken.

**Ladestrom vorübergehend niedriger.** Überschreitet dein Haus das Anschlusslimit, geht das Auto einen Schritt zurück: bei einer kleinen Überschreitung nach 60 Sekunden, bei mehr als 1500 W nach 10 Sekunden. Ist 5 Minuten lang Platz, kommt jede Minute 1 A dazu.
Auf der Seite steht, warum der Ladestrom niedriger ist und wann er spätestens wieder steigt.

Abgeschlossene Sitzungen gehen in den Verlauf. Profile, Auswahl und eine laufende Sitzung werden in der Einstellungsdatei gespeichert und überstehen einen Neustart.

**Hausbatterie beim Laden** (2.0, nur RESS): lädt das Auto (mehr als 500 W) und ist die Hausbatterie im Standby, geht der Netz-Sollwert auf das
Anschlusslimit und der DVCC-Max.-Ladestrom auf 0 A, sodass die Batterie nicht ins Auto entlädt und auch nicht aus dem Netz lädt. Speist die Sonne 1 Minute lang mehr als 250 W
ein, normales Standby (die Sonne geht in die Batterie); zurück, wenn die Batterie 1 Minute lang 250 W oder mehr entlädt (mindestens 5 Minuten zwischen Wechseln). Wird die
Hausbatterie für das Auto genutzt, Standby mit dem Wechselrichter begrenzt auf die geplante Autoleistung. Beim Entladen wird der Wechselrichter auf die geplante
Entladeleistung begrenzt; ohne bekannte Wechselrichter-Obergrenze steigt der Sollwert um die Ladestationsleistung. Ohne bekannte DVCC-Obergrenze bleibt die alte Regel:
den Sollwert um die Ladestationsleistung erhöhen.

---

## 5. JK-BMS

![JK-BMS](docs/readme/5-jk-bms.png)

Alle Daten des JK BMS, im Stil der JK-App (schwarze Karten, grüne Werte). Die Daten kommen vom
Batterie-Service auf dem Cerbo (`N/<portal>/battery/<instance>/…`). Die Seite wählt die Batterie mit "JK" im Namen, sonst die
Batterie mit einzelnen Zellspannungen, sonst die erste. **Angezeigt wird nur, was das BMS meldet**; fehlende Werte
werden weggelassen (auch ganze Zeilen). Eine Batterie, die 10 Minuten nichts gesendet hat, zählt nicht mehr.

Wie viel man sieht, hängt von der Verbindung ab:

- **CAN-Bus** (BMS-Can, wie im Screenshot): das BMS gibt die Zusammenfassung weiter, die Victron über CAN kennt: Spannung,
  Strom, SoC, SoH, Kapazität, CCL/CVL/DCL, höchste und niedrigste Zelle (als *Modul::Zelle*, zum Beispiel `00::08`), Temperaturen,
  Alarme und Module. **Einzelne Zellspannungen, MOS-Temperatur, Ladezyklen und Balancing-Informationen sind nicht dabei.**
- **USB/seriell** (dbus-serialbattery): zusätzlich alle Zellspannungen, Balancing pro Zelle, MOS-Temperatur, Ladezyklen
  und mehr Verlauf.

Mit CAN-Bus ist die Seite kompakt: Karten, die über CAN leer bleiben (Echtzeit, Zellspannungen), werden nicht angezeigt.

| Karte | Inhalt |
| --- | --- |
| Übersicht | SoC-Ring mit restlichen Ah *von* nominalen Ah; Spannung, Strom, Leistung, Status (Lademodus wie Bulk/Absorption/Float, sonst *Laden*, *Entladen* oder *Ruhe* nach dem Strom, ±0,5 A), Restzeit (∞ beim Laden), Restkapazität und Spannungsdifferenz; seriell auch die Zahl der Zellen und die Pillen *Laden*, *Entladen*, *Balancing* AN/AUS |
| Zellen und Grenzwerte | höchste und niedrigste Zelle mit Pack und Zelle (zum Beispiel *Pack 1, Zelle 9*; niedrigste in Rot), Spannungsdifferenz, höchste/niedrigste Temperatur, Ladegrenze (CCL/CVL), Entladegrenze (DCL), Gesundheit (SoH) und aktive Alarme (*keine*, wenn alles OK ist) |
| Echtzeit | nur seriell: Bat. Power, Capacity, Remain. Cap., Volt.-Diff, MOS Temp., Battery T1–T4, Cell AVG, Cycle Count, Total Ah Drawn, Heater, Volt. und Current |
| Zellspannungen | nur seriell: alle Zellspannungen (bis 32). Rot = niedrigste Zelle, grau = höchste Zelle, ⇄ = Zelle wird balanciert |
| Ladesteuerung | Ladespannung (CVL), *Akku voll bei* (die CVL während des letzten Bulk/Absorption), Ladestrom (CCL), Entladestrom (DCL), Unterspannung; seriell auch Lademodus, was Laden/Entladen begrenzt und zuletzt voll geladen |
| Gerät und Status | Produkt, Produkt-ID, Seriennummer, Firmware, (Hardware), Verbindung, Nennkapazität, Instanz, verbunden, Module online/offline und Module, die Laden/Entladen blockieren; seriell auch Laden/Entladen/Balancing erlaubt, Balancing jetzt und Heizung |
| Alarme | neben Verlauf; eine Kachel pro Alarm, den das BMS kennt, mit *OK*, *Warnung* (orange) oder *Alarm* (rot). Über CAN: niedrige Spannung, hoher Lade- und Entladestrom, Zellungleichgewicht, hohe und niedrige Ladetemperatur, hohe und niedrige Temperatur, hohe Zellspannung und interner Fehler |
| Verlauf | geladene und entladene Energie (kWh), höchste/niedrigste Zelltemperatur, gemessene Gesundheit (SoH); seriell auch Ladezyklen, Entladungen, insgesamt entladen (Ah), Unter- und Überspannungsalarme und min./max. Spannungen |

**Berechnungen:** Spannungsdifferenz = höchste − niedrigste Zelle (wenn das BMS sie nicht meldet); Zelldurchschnitt = Summe der
Zellspannungen / Zahl der Zellen; Leistung = Spannung × Strom (wenn das BMS sie nicht meldet); Restkapazität =
Nennkapazität − verbrauchte Ah (wenn das BMS sie nicht meldet).

Die Spannung *Akku voll bei* (CVL) und die Batteriespannung gehen auch an die Steuerung in Tabblatt 2.0: damit funktionieren
das [Nachladen bis zur CVL](#nachladen-bis-zur-cvl) und das Rechenfeld *Akku voll bei* in Einstellungen > 4.

Die Seite fragt beim Start und danach jede Stunde alle Werte beim Cerbo ab (Keepalive); dazwischen kommen nur
Änderungen herein. Die Seite wird alle 5 Sekunden aktualisiert.

### 5.1 Akkugesundheit

![Akkugesundheit](docs/readme/5b-accugezondheid.png)

Eine eigene Seite im Menü (`/accugezondheid`, Tabblatt 9.0). Oben fünf Zahlen: **Gesundheit**, **Kapazität** und **Bei voller Leistung** aus der letzten
Lernsitzung, **Gesamtwirkungsgrad** (mit Wechselrichtern) und **Innenwiderstand** aus der fortlaufenden Messung pro Monat. Am PC passt alles auf einen Bildschirm.
Ansehen darf jeder; eine Lernsitzung starten, stoppen und Werte übernehmen kann nur ein Administrator.

**Lernsitzung.** Ein voller Zyklus, *erst voll, dann leer und wieder voll*, misst, wie viele Ah wirklich in den Akku passen. Die erste gültige
Messung ist 100% gesund; spätere Sitzungen werden damit verglichen.

| Auswahl | Funktion |
| --- | --- |
| Schnellste (Standard) | alle Schritte direkt nacheinander, nur mit der Pflichtruhe von 30 Minuten. Zuerst zählt die kürzeste Zeit ohne Reserve, dann der niedrigste Preis |
| Günstigste | die günstigsten Stunden: nach voll höchstens 12 Stunden warten, nach leer höchstens 4 Stunden |
| Jetzt starten | beginnt sofort |

1. **Leistung**: Entladen mit der *Testleistung* (Standard *Entladen Tag max*, später die der ersten Messung), Laden mit dem Maximum des Moments (*Laden Tag max* oder *Laden Nacht max*, innerhalb des Anschlusslimits).
2. *Voll* ist die Ladespannung (CVL) des JK-BMS. *Leer* ist die niedrigste Zelle bei 3,00 V (einstellbar), oder früher, wenn das BMS die Leistung auf fast null senkt.
3. **Keine Reserve** (rot): die Zeit, in der der SoC unter *Standby Minimum-SoC* liegt. Fällt das Netz dann aus, gibt es fast keinen Strom. Die Zeiten stehen vorher bei jeder Auswahl.
4. Fehlen die Preise für morgen, rechnet RESS vorläufig mit denen von heute und wählt neu, sobald sie da sind.
5. Unterscheiden sich die geladenen und entladenen Ah um mehr als 3%, wird die Messung verworfen. Mit anderer Testleistung oder einem anderen Wert für Leer bei niedrigster Zelle ist eine Messung nicht vergleichbar.

Die Sitzung startet nur, wenn Dynamic ESS aus ist, kein manueller Modus läuft, das JK-BMS frische Daten ohne Alarm liefert, die Zellen mindestens 10 °C haben
und in diesen Stunden kein Auto geplant ist. Sie stoppt von selbst, und die normale Planung läuft dann sofort weiter, bei einem Alarm, zu kalten Zellen, fehlenden
Daten des JK-BMS, eingeschaltetem Dynamic ESS oder einem manuellen Modus (bei letzterem fragt das Dashboard zuerst, ob die Sitzung gestoppt werden darf). Einen
kurzen Neustart von Node-RED übersteht die Sitzung.

**Diagramm.** Leistung, Strom und Spannung untereinander, gemessen von den Wechselrichtern (vebus über MQTT, Mittelwert pro Minute); gepunktet ist erwartet. Klicke im Verlauf auf einen
Test für das Diagramm von damals. Die Tabelle *Wirkungsgrad* vergleicht Netzseite und Akkuseite der Wechselrichter mit dem JK-BMS.

**Ergebnis.** RESS ändert nichts von selbst: mit *Übernehmen* setzt du den gemessenen Wirkungsgrad oder die gemessene Kapazität in Einstellungen > 4.

**Fortlaufende Messung** steuert nichts: pro Monat zählt RESS die Energie in den und aus dem Akku (Wirkungsgrad) und leitet aus Stromsprüngen den Innenwiderstand ab.
Die Daten stehen abwechselnd in `ess_accu_gezondheid_a.json` und `ess_accu_gezondheid_b.json` neben der Einstellungsdatei, so gibt es nach einem Stromausfall immer eine gute Datei.
**Tasten gesperrt (ab Build 69).** Solange die Lernsitzung läuft, sind alle anderen Tasten auf allen Seiten grau. Ein Klick darauf zeigt, was die Batterie macht, wann der Test fertig ist, und eine Taste
zur Lernsitzung. Umschauen, das Handbuch und das Stoppen der Lernsitzung funktionieren wie gewohnt. Auch Befehle der App werden abgelehnt, mit dem Grund. Lädt das Auto oder ist in diesen Stunden eine Ladesitzung geplant, beginnt die Lernsitzung nicht.

**Wirkungsgrad der Wechselrichter** (ab Build 77, Taste *Pro Monat*). Für jeden Monat steht dort, wie viel beim **Laden** (vom Netz in den Akku), beim **Entladen** (vom Akku ins Haus oder Netz) und **zusammen** übrig bleibt, auch pro Leistung. Mit ‹ ›
blätterst du bis zu 12 Monate zurück. RESS zählt das fortlaufend aus der Leistung, die die Wechselrichter melden, und aus Strom und Spannung des JK-BMS. Eine Zeile erscheint ab 5 kWh in dieser Richtung; in den ersten Tagen steht dort also ein Strich.
Schon bei Messgeräten mit je 2% Abweichung können Laden oder Entladen einige Prozentpunkte danebenliegen. Misst das JK-BMS den Strom zu hoch oder zu niedrig, verschieben sich Laden und Entladen gegeneinander; *zusammen* stimmt dann noch. Ein
unmögliches Ergebnis (über 100% oder unter 50%) zeigt RESS nicht und bittet dich, die Strommessung des JK-BMS zu prüfen. Diese Zahlen steuern nichts.

Die Messungen pro Minute der letzten 10 Lernsitzungen stehen in `ess_accu_leersessie_<Nummer>.json`.

---

## 6. Einstellungen

![Einstellungen](docs/readme/6-instellingen.png)

![Einstellungen, Spalte 5 bis 8](docs/readme/6b-instellingen.png)

Neun Spalten, von denen immer vier sichtbar sind. Oben rechts in der Menüleiste stehen zwei Pfeile mit den
Spalten außerhalb des Blickfelds dazwischen (anklicken holt sie ins Bild); Pfeil links/rechts auf der Tastatur blättert ebenfalls.
Auf einem schmalen Bildschirm stehen die Spalten untereinander und es gibt keine Pfeile. Spalte 5 (Zugang) ist in [7. Zugang](#7-zugang) beschrieben, Spalte 6 in [6.5 APIs](#65-apis), Spalte 7 in [6.6 Daten](#66-daten), Spalte 8 in [6.7 Aktualisierung](#67-aktualisierung), Spalte 9 in [6.8 Externe Geräte](#68-externe-geräte). Beim Öffnen erscheint kurz *Einstellungen werden geladen…*, bis alle Felder gefüllt sind.

**Aufklappen** (ab Build 78). Jede Spalte besteht aus Abschnitten, wie *SoC und Zeiten* und *Leistungen*. Sie sind zu, wenn du dich anmeldest; klicke auf eine Überschrift, um sie zu öffnen. Es dürfen mehrere gleichzeitig offen sein, und sie bleiben so, wenn du auf eine andere Seite gehst.
An der Überschrift siehst du, ob etwas *nicht gespeichert* ist, ob du noch etwas ausfüllen musst, oder mit einem Ausrufezeichen, dass etwas Aufmerksamkeit braucht.

Jedes Formular hat **Speichern** und **Abbrechen**. Beim Speichern werden **zuerst alle Felder geprüft**; bei einem Fehler wird
**nichts** gespeichert und eine Meldung mit allen Fehlern erscheint. Gespeicherte Werte gelten sofort
(die Blöcke werden neu berechnet) und werden in `/data/home/nodered/.node-red/ess_dashboard_instellingen.json` gespeichert,
sodass sie einen Neustart überstehen.

### 6.1 Wechselrichterleistung und SoC

**Schnelleinrichtung** (ab Build 70) oben in der Spalte: Wähle Wechselrichtertyp, Anzahl, Hauptsicherung, die Sicherungen vor und nach den Wechselrichtern und den Akku. RESS liest Typ und Anzahl wenn möglich vom Cerbo (MQTT an) und
berechnet die Anschlussgrenze (80% der Hauptsicherung) und die vier Leistungen. Du siehst den Vorschlag mit Warnungen, bevor du auf *Speichern* klickst. Danach kannst du jedes Feld noch selbst ändern. Wechselrichter bis 10 kW je Stück.

| Feld | Standard | Grenzen | Bedeutung |
| --- | --- | --- | --- |
| DESS Minimum SoC (%) | 10 | 5–100 | MinSoC, der an den GX geht, sobald DESS eingeschaltet wird |
| Laden Minimum SoC (%) | 10 | 5–100 | MinSoC während eines Ladeblocks |
| Entladen Minimum SoC (%) | 35 | 5–100 | bis hierher wird entladen; Untergrenze des Entladeplans |
| Standby Minimum-SoC (%) | 10 | 5–100 | MinSoC im Standby |
| Standby Netz-Sollwert (W) | −50 | ± max. Standby-Sollwert | Sollwert im Standby (leicht negativ = nichts aus dem Netz nehmen) |
| Tagmodus (HH:MM) | 06:00 | gültige Zeit | ab hier gelten die Tagleistungen |
| Nachtmodus (HH:MM) | 21:00 | gültige Zeit, ungleich Tagmodus | ab hier gelten die Nachtleistungen |
| Laden Tag max (Wechselrichter, W) | 13500 | 0 … Anschlusslimit | Batterieladeleistung am Tag |
| Entladen Tag max (Wechselrichter, W) | −13500 | −Anschlusslimit … 0 | Entladeleistung am Tag (negativ) |
| Laden Nacht max (Wechselrichter, W) | 6000 | 0 … Anschlusslimit | Batterieladeleistung in der Nacht |
| Entladen Nacht max (Wechselrichter, W) | −6000 | −Anschlusslimit … 0 | Entladeleistung in der Nacht (negativ) |

Die vier Leistungen sind **maximale Wechselrichterleistungen** (bis Build 37 waren es Netz-Sollwerte). Sie dürfen
das Anschlusslimit nicht überschreiten. Daneben steht jeweils der **Netz-Sollwert**, den RESS dann verwendet
(nur lesen): beim Laden das Anschlusslimit, beim Entladen das Entladen max (bei Sonne kommt die Solarleistung dazu, siehe
[Entladen mit Sonne](#entladen-mit-sonne)). Im Standby gilt der Standby Netz-Sollwert.

Die Einheiten stehen rechts in den Feldern. Wie sie verwendet werden: siehe
[Laden und Entladen über die Wechselrichtergrenzen](#laden-und-entladen-über-die-wechselrichtergrenzen).

**Nachts an der Ladestation laden**

| Feld | Art | Berechnung / Bedeutung |
| --- | --- | --- |
| Netzanschlusslimit Bezug (kW) | Eingabe, Standard 13,75 | 1–100 kW; die Kapazität des Netzanschlusses. Auch der Netz-Sollwert beim Laden |
| Netzanschlusslimit (A) | berechnet | kW × 1000 / (230 V × 3 Phasen), pro Phase. 13,75 kW = 19,93 A |
| Nachtverbrauch (kW/Stunde) | Eingabe, 0–50 | durchschnittlicher Hausverbrauch der letzten Nacht, jeden Tag beim Start des Tagmodus neu gemessen (siehe [Nachtverbrauch](#nachtverbrauch)). Selbst änderbar; leer = nicht ändern. Vor der ersten vollständigen Nacht ist das Feld leer und zählt nicht |
| Nachtverbrauch automatisch anpassen | Schalter, standardmäßig ein | ab Build 75. Ein: RESS trägt den Nachtverbrauch jeden Morgen selbst ein. Aus: Dein Wert bleibt stehen und darunter siehst du, was gemessen wurde |
| Ladestation max. (kW) | berechnet | Anschlusslimit − Laden Nacht max − Nachtverbrauch: was nachts für das Auto übrig bleibt, wenn die Batterie mit voller Leistung lädt. Rot unter 4,14 kW (weniger als 6 A pro Phase, der minimale Ladestrom) |

Beispiel: 13,75 − 6,00 − 0,80 = **6,95 kW**.

**Nach dem Entladen (ab Build 63)**

| Feld | Standard | Grenzen | Bedeutung |
| --- | --- | --- | --- |
| Reserve Hausverbrauch (%) | 10 | 0–50 | RESS hält nach dem Entladen diesen Prozentsatz mehr Verbrauch als erwartet in Reserve (siehe [Untergrenze nach dem Entladen](#untergrenze-nach-dem-entladen)) |
| Immer genug für das Haus behalten | aus | an/aus | an: Entladen ins Netz stoppt immer bei dem SoC, der für den erwarteten Verbrauch (mit Reserve) bis zum nächsten Laden nötig ist, auch wenn Einspeisen mehr bringt. Aus: der Planer wählt pro kWh, was am meisten bringt (einspeisen oder behalten) |

### 6.2 Zyklusmargen und Tarifformeln

| Feld | Standard | Grenzen | Bedeutung |
| --- | --- | --- | --- |
| Batterie-Verschleißkosten (€/kWh) | 0,03 | 0–1 | Kosten einer kWh durch die Batterie; wird vom Verkaufspreis abgezogen |
| Minimale Zyklusdifferenz (€/kWh) | 0,05 | 0–1 | minimale Differenz zwischen Tal und Spitze für einen Zyklus und für die erste Entladeviertelstunde |
| Startzeit wechseln ab (€ insgesamt) | 0,02 | 0–5 | ab Build 81: So viel muss eine andere Verteilung der Lade- und Entladeviertelstunden insgesamt bringen, bevor die Planung wechselt. Es geht um den Vorteil über die ganze Planung, nicht pro kWh. 0 = bei jedem Vorteil wechseln |
| Energiesteuer (€/kWh) | 0,1065 | 0–1 | Baustein für den Formelvorschlag |
| MwSt. (%) | 21 | 0–50 | Baustein für den Formelvorschlag (neben Energiesteuer) |
| Aufschlag Bezug Lieferant (inkl. MwSt., €/kWh) | 0,02 | −0,5–0,5 | Baustein für den Formelvorschlag |
| Vergütung/Aufschlag Einspeisung (inkl. MwSt., €/kWh) | 0,02 | −0,5–0,5 | Baustein für den Formelvorschlag |
| Multiplikationsfaktor Solarbonus | 1,10 | 1–2 | Baustein für den Formelvorschlag |
| Maximaler Solarbonus pro Jahr (kWh) | leer | leer oder mehr als 0 | ab Build 78: bis zu wie vielen kWh Einspeisung pro Kalenderjahr dein Anbieter den Solarbonus zahlt. Leer = kein Maximum. Siehe unten |
| Einkaufsformel (p = Viertelstundenpreis) | `p*1.21+0.02+0.1065` | gültige Formel | all-in Einkaufspreis |
| Einspeiseformel | `p` | gültige Formel | Verkaufspreis außerhalb der Sonnenstunden (oder immer, ohne Solarbonus) |
| Einspeiseformel (inklusive Solarbonus) | `(p+0.02)*1.10` | gültige Formel | Verkaufspreis in den Sonnenstunden |

**Formeln.** `p` ist der nackte EnergyZero-Viertelstundenpreis in €/kWh (ohne MwSt.). Erlaubt sind nur Zahlen, `p`,
`+ - * /` und Klammern; ein Komma darf als Dezimalzeichen verwendet werden. Die Formeln werden ohne `eval` ausgewertet und beim Speichern
mit p = 0,1 getestet. Eine ungültige Formel wird nicht gespeichert.

Die Aufschläge stehen in der Formel nach dem MwSt.-Faktor und sind daher Beträge **inklusive MwSt.**.

Die Formeln werden **nie automatisch umgeschrieben**. Ändert man MwSt., Energiesteuer, einen Aufschlag oder den Solarbonusfaktor,
wird das gespeichert und man bekommt einen **Vorschlag**, den man selbst übernehmen kann:

> Einkauf = `p*(1+mwst/100) + Aufschlag Bezug + Energiesteuer`
>
> Verkauf = `p`
>
> Verkauf mit Sonne = `(p + Aufschlag Einspeisung) * Solarbonusfaktor`

Ab dem 1. Januar 2027 endet in den Niederlanden die Verrechnung von Einspeisung und Bezug (Salderen). Der Vorschlag und die Standardformeln folgen deshalb ab Build 78 dem, was Anbieter für 2027 rechnen: Du bekommst den reinen Marktpreis, ohne MwSt. und ohne Energiesteuer, und tagsüber kommen Aufschlag und Solarbonus dazu. Deine eigenen Formeln bleiben, wie sie sind: Prüfe sie um dieses Datum selbst anhand der Bedingungen deines Anbieters.

**Maximaler Solarbonus** (ab Build 78). Zahlt dein Anbieter den Solarbonus bis zu einer bestimmten Zahl kWh pro Jahr, trage sie hier ein. RESS zählt pro Kalenderjahr die gesamte Einspeisung zwischen Sonnenaufgang und Sonnenuntergang, auch die aus der Batterie, aus den eigenen Messungen. Ist das Maximum erreicht, rechnet RESS bis zum 1. Januar mit der normalen Einspeiseformel: in der Planung, in *Statistiken* und im Verkaufsplan für VRM.
Unter dem Feld steht, wie viel verbraucht ist und für wie viele Tage es keine Messungen gibt. Ist der Betrag einer Viertelstunde negativ, zählen die zusätzlichen 10% nicht mit; das geht nur, wenn deine Formel die Form `(...)*1.10` hat.

**Formeln ab einem Datum** (ab Build 75). Klicke im Abschnitt *Formeln* auf den Text *Formeln ab einem Datum*; seit Build 78 öffnet sich ein Fenster. Ändern sich deine Tarife, trage das Datum und die drei neuen Formeln vorab ein und klicke auf *Speichern*. Bis einschließlich des Tages davor gelten die normalen Formeln, danach diese. Jede Viertelstunde bekommt die Formel ihres eigenen Tages, in der Planung und in *Statistiken*.
RESS trägt hier nichts selbst ein und warnt rund um den 1. Januar 2027, wenn deine Einspeiseformel noch Energiesteuer oder MwSt. enthält und du keine neuen Formeln eingetragen hast. Gelten die Formeln, setzt du sie mit *Übernehmen* zu den normalen Formeln.

**Beträge in Statistiken korrigieren** (ab Build 75). Waren deine Formeln eine Zeit lang falsch, korrigiere sie zuerst, wähle *Von* und *Bis einschließlich* und klicke auf *Änderungen ansehen*. RESS ruft die Marktpreise dieser Tage neu ab und zeigt, wie viele Viertelstunden einen anderen Preis bekommen und was das ausmacht.
Erst nach *Korrigieren* ändert sich etwas. Die kWh bleiben gleich und von der alten Datei bleibt eine Kopie (`….voor-herstel`). Das geht mit der Standard-Preisquelle, höchstens 400 Tage auf einmal.

### 6.3 Standort und VRM

| Feld | Bedeutung |
| --- | --- |
| VRM-Standort-ID | die Nummer der Anlage in VRM (3–10 Ziffern) |
| VRM-Token | VRM-Zugangstoken (mindestens 20 Zeichen, keine Leerzeichen). Verborgen angezeigt; nach dem Speichern sieht man nur die letzten 4 Zeichen. Leer lassen = aktuellen Token behalten |
| Adresse | Straße, Hausnummer und Ort |
| GPS-Standort suchen | sucht die Adresse über OpenStreetMap (Nominatim, NL/BE/DE) und füllt Breiten- und Längengrad aus; danach wird die Zeitzone automatisch gesucht (Open-Meteo) |
| Breitengrad / Längengrad | −90…90 und −180…180; von Hand änderbar |
| Standard | solange kein eigener Standort gespeichert ist, nutzt der Flow Groningen (Grote Markt, 53,2192 / 6,5680). Den eigenen Standort nach dem Import speichern |
| Speichern | speichert Standort und VRM; Sonnenzeiten und der VRM-Verkaufsplan werden sofort neu berechnet und gesendet |

Mit Standort-ID und Token sendet der Flow den **Verkaufspreisplan** an VRM (Dynamic ESS). Ohne Standort-ID oder Token
geht nichts an VRM und es erscheint eine Meldung.

### 6.4 Batterie und Sicherheit

| Feld | Standard | Grenzen | Bedeutung |
| --- | --- | --- | --- |
| Maximaler SoC beim Laden (%) | 100 | 20–100 | Laden stoppt bei diesem SoC (siehe [Maximaler SoC beim Laden](#maximaler-soc-beim-laden)) |
| Akku voll bei (JK-BMS, V) | berechnet | | die Ladespannung (CVL), die das JK-BMS während Bulk/Absorption meldet, zum Beispiel 57,00 V. Ziel des Nachladens |
| Maximale Ladedauer bei 100% SoC (Minuten) | 60 | 0–240 | wie lange das Nachladen bis zur CVL nach einem Ladeblock höchstens dauert; 0 = kein Nachladen (siehe [Nachladen bis zur CVL](#nachladen-bis-zur-cvl)) |
| Weiterladen ab SoC (%) | 100 | 80–100 | ab Build 75: Das Nachladen beginnt erst, wenn die Batterie diesen Prozentsatz erreicht hat |
| Ladedauer automatisch anpassen | ein | ein/aus | ab Build 75. Ein: RESS passt die maximale Ladedauer selbst an. Aus: Dein Wert bleibt stehen und darunter steht die Empfehlung |
| Auto nach 100% weiterladen (Minuten) | 60 | 0–240 | ab Build 75: wie lange das Auto nach 100% höchstens weiterlädt, um seine Zellen auszugleichen; 0 = bei 100% stoppen |
| Batteriekapazität (mindestens 1 kWh) | 32 | 1–1000 | für den Plan und die Live-Entladesteuerung. Bis einschließlich Build 76 war 0 erlaubt. Steht dort noch 0, erstellt RESS keinen Plan und die Batterie bleibt im Standby, bis du die Größe einträgst |
| Wirkungsgrad Laden+Entladen (%) | 100 | 50–100 | Round-Trip-Wirkungsgrad; der Verkaufspreis wird damit multipliziert |
| Maximaler Standby-Sollwert (±, W) | 2000 | 0–5000 | Grenze für den Standby-Sollwert |
| Sicherer Sollwert bei Fehler (W) | −50 | −2000…2000 | geht an den GX, wenn ein Wert ungültig ist oder Einstellungen fehlen |
| Sicherer Minimum-SoC bei Fehler (%) | 10 | 5–100 | dasselbe für den MinSoC |
| Neutraler Sollwert beim Wechsel zu DESS (W) | −50 | −2000…2000 | der Sollwert wird darauf gesetzt, sobald DESS eingeschaltet wird |
| Manueller Modus: Dauer (Minuten) | 60 | 1–1440, zwischen minimaler und maximaler Dauer | wie lange ein manueller Modus dauert (Schaltflächen auf Energiemanagement und in der App) |
| Manueller Modus: minimale Dauer (Minuten) | 15 | 1–240 | Untergrenze für den manuellen Modus |
| Manueller Modus: maximale Dauer (Minuten) | 240 | 15–1440 | Obergrenze; auch die Grenze für Verlängern |
| Manueller Modus: Schritt Verlängern/Verkürzen (Minuten) | 15 | 1–120 | Schritt der Schaltflächen +15/−15 |

Die minimale Dauer darf nicht größer als die maximale sein, und die Dauer muss dazwischen liegen.

**GX-Grenzen und ESS-Modus** (seit Build 78 wieder in Spalte 4)

| Feld | Bedeutung |
| --- | --- |
| GX-Obergrenze Laden (-1 = keine Grenze, W) | `/Settings/CGwacs/MaxChargePower` außerhalb von Lade- und Entladeblöcken |
| GX-Obergrenze Wechselrichter (-1 = keine Grenze, W) | `/Settings/CGwacs/MaxDischargePower` außerhalb von Lade- und Entladeblöcken |
| GX max. Einspeisung (-1 = keine Grenze, leer = nicht ändern, W) | `/Settings/CGwacs/MaxFeedInPower` |

Für die GX-Felder: −1 = keine Grenze, 0 bis 30000 W, **leer = nicht ändern**. Geschrieben wird nur, wenn sich der Wert
wirklich ändert. Die beiden **Obergrenzen** sind die Werte, die der Cerbo außerhalb der Blöcke und mit Dynamic ESS hat; während eines
Lade- oder Entladeblocks stellt die Steuerung den Cerbo selbst niedriger ein (nie höher als die Obergrenze). Ändert man eine Obergrenze während eines
Blocks, wird sie gespeichert und nach dem Block geschrieben. Beim ersten Start von Build 38 übernimmt der Flow die aktuellen Werte
des Cerbo als Obergrenze.

**ESS-Modus auf dem GX** zeigt den aktuellen ESS-Modus und die Grenzen des Cerbo:

- *OK: Optimized without BatteryLife* (Modus 10–12) ist der richtige Modus;
- *HINWEIS: Keep batteries charged* (9): die Flows steuern dann nicht richtig;
- *HINWEIS: Optimized with BatteryLife*: BatteryLife passt den MinSoC selbst an.

**Wöchentlich voll laden** (ab Build 74, standardmäßig aus, unter dem Formular mit eigener Taste *Speichern*)

| Feld | Standard | Auswahl | Bedeutung |
| --- | --- | --- | --- |
| Wöchentlich voll laden | aus | an/aus | einmal pro Woche bis 100 % und danach auf der Ladespannung halten, damit das JK-BMS die Zellen ausgleichen kann. Geht vor *Maximaler SoC beim Laden* |
| Bevorzugter Tag | keiner | Montag bis Sonntag | der Tag, an dem RESS dies am liebsten tut |
| Spätestens nach (Tage seit dem letzten Mal voll) | 14 | 7 bis 14 | nach so vielen Tagen passiert es auf jeden Fall, auch wenn es teuer ist |

- Ist am bevorzugten Tag schon eine Ladung geplant oder kostet voll laden kaum extra, lädt RESS an diesem Tag bis 100 % weiter. Ist der Tag teuer und keine Ladung geplant, verschiebt RESS es auf einen passenden Tag.
- Das Feld darunter zeigt, wann der Akku zuletzt wirklich voll war, mit der Zelldifferenz, wann es wieder passiert und was es ungefähr extra kostet. Beim Verschieben wird es orange und nennt den ursprünglichen Tag und den Grund.
- *Wirklich voll* heißt 30 Minuten auf der Ladespannung bei höchstens 10 mV Zelldifferenz, sonst 60 Minuten. Ohne JK-BMS zählen 60 Minuten auf 100 %. Ein Akku, der von selbst voll wird, zum Beispiel durch die Sonne, zählt auch.
- Während einer Lernsitzung, mit RESS aus oder mit Dynamic ESS an macht RESS das nicht. Gelingt es nicht, versucht RESS es an einem nächsten passenden Tag.

---

### 6.5 APIs

Spalte 6 hat zwei aufklappbare Blöcke. Der Kopf zeigt die Quelle mit dem letzten Status (grün OK, orange Achtung, rot Fehler).
Jeder Block hat **Test** (eine Anfrage mit den ausgefüllten, noch nicht gespeicherten Feldern; ändert nichts), **Speichern** und
**Standard** (setzt die Felder auf EnergyZero bzw. Meteoserver zurück; erst nach Speichern in Gebrauch). Schlüssel werden nur auf dem Cerbo gespeichert
(im Speicher und in der Einstellungsdatei), nie in den Flows oder in git. Das Dashboard zeigt nur die letzten 4 Zeichen;
ein leeres Schlüsselfeld beim Speichern = gespeicherten Schlüssel behalten, *Schlüssel löschen* entfernt ihn.

**Strompreise**

| Feld | Standard | Bedeutung |
| --- | --- | --- |
| Name der Quelle | EnergyZero | für Meldungen und das Dashboard |
| URL-Vorlage | `https://public.api.energyzero.nl/public/v1/prices?date={datum}&interval={interval}&energyType={energietype}` | Platzhalter `{datum}` (Datum), `{interval}`, `{energietype}` (Energieart), `{key}`; muss mit `http(s)://` beginnen und `{datum}` enthalten. Eine alte Vorlage mit `INTERVAL_QUARTER` darin funktioniert auch |
| Datumsformat | dd-mm-yyyy | oder yyyy-mm-dd, dd/mm/yyyy |
| Energieart | ENERGY_TYPE_ELECTRICITY | für `{energietype}` |
| Intervall Viertelstunde / Stunde (Rückfall) | INTERVAL_QUARTER / INTERVAL_HOUR | Stunde = Rückfall, wenn die Viertelstundenpreise noch nicht verfügbar sind (jede Stunde = 4 Viertelstunden) |
| API-Schlüssel / Schlüssel als Header | leer | leeres Header-Feld = der Schlüssel kommt über `{key}` in die URL |
| Pfad zur Liste / Zeitfeld / Preisfeld | base / start / price.value | wo die Preise in der Antwort stehen (Punkte für tiefere Felder). Zeit als ISO-Text oder Unix-Zeit |
| Preiseinheit | €/kWh | oder €/MWh, ct/kWh (in €/kWh umgerechnet) |
| Noch nicht verfügbar: Statuscode / Text | 404 / do not span | erkennt "Viertelstundenpreise noch nicht veröffentlicht" |

Speichern ruft die Preise sofort mit der neuen Quelle neu ab. Die Abrufzeiten bleiben gleich (siehe [Preise abrufen](#preise-abrufen)).
Der Preis ist der nackte Marktpreis (p); MwSt., Aufschlag und Steuer berechnen die Formeln in Spalte 2. Das Feld Preis-URL in der App schreibt dieselbe Vorlage.

**Solarprognose**

| Feld | Standard | Bedeutung |
| --- | --- | --- |
| Solarprognose abrufen | aus | an = abrufen nach *Abrufen alle* |
| Name der Quelle / URL-Vorlage | Meteoserver / `https://data.meteoserver.nl/api/solar.php?lat={lat}&long={lng}&key={key}` | Platzhalter `{lat}`, `{lng}`, `{postcode}` (aus der Adresse in Spalte 3) und `{key}` |
| API-Schlüssel | | eigener Schlüssel von meteoserver.nl (kostenlos: 500 Anfragen pro Monat) |
| Abrufen alle | 2 Stunden | 1, 2, 3, 4 oder 6 Stunden; nach einem Fehler spätestens innerhalb 1 Stunde erneut |
| Pfad zur Liste / Zeitfeld (Unix s) / Einstrahlungsfeld (W/m²) | forecast / time / gr_w | jeder Wert gilt für die Stunde, die zur Zeit endet |
| Systemwirkungsgrad | 85% | Teil der Einstrahlung, der zu Strom wird. Mit *Automatisch anpassen* (standardmäßig aus) nähert RESS den Wert jede Nacht um höchstens 2% dem gemessenen Ertrag an, ab 5 brauchbaren Tagen. Tage mit begrenzten Wechselrichtern zählen nicht |
| Module pro Ausrichtung | | N, O, S, W und Flachdach an/aus, pro Ausrichtung Leistung (Wp) und Neigung (Standard 35°, Flachdach 0°) |

Pro Stunde berechnet der Flow (Tabblatt 1.0, Gruppe 1.5) den Sonnenstand zur halben Stunde, teilt die Einstrahlung in direktes und
diffuses Licht (diffus 25% bei klarem Himmel bis 100% bei voller Bewölkung), rechnet sie pro Ausrichtung auf die Ebene der Module
um und multipliziert mit Wp und Wirkungsgrad. Der Test zeigt den Ort, die Zahl der Stundenwerte und die erwarteten kWh für heute
(Rest des Tages), morgen und übermorgen. Die Prognose wird in der fortlaufenden Planung (ab Build 61) verwendet, in der Prognose in Statistiken (ab Build 60), bei *Sonne erwartet* und in der Zeile Solarertrag in Energiemanagement und beim intelligenten Laden (ab Build 64).

### 6.6 Daten

![Backup](docs/readme/6c-backup.png)

![Logbuch](docs/readme/6d-logboek.png)

| Teil | Funktion |
| --- | --- |
| Backup (bisher *Exportieren*) | Schreibt alle Einstellungen, das VRM-Token, die API-Schlüssel, die Authenticator-Codes und dein eigenes Konto in eine Datei, verschlüsselt mit deiner PIN. Statistiken und andere Konten sind nicht enthalten. Du wählst den Ort: auf dem Cerbo (höchstens 5), auf einem USB-Stick oder einer SD-Karte oder auf diesem Computer oder Telefon. In der Liste hakst du Backups an, um sie wiederherzustellen, herunterzuladen, zu kopieren oder zu löschen; mit *Datei hinzufügen* kommt eines von deinem Computer dazu. Sind es schon 5, wählst du selbst, welches weg darf; RESS löscht nie von selbst eines. Nur für einen Administrator, mit Zugangsmodul 1.2.9. Gib die Datei nicht weiter |
| Importieren (ab Build 70) | Öffnet ein Backup mit deiner eigenen PIN oder fragt sonst nach der PIN der Datei (5-mal falsch = 15 Minuten warten), zeigt jeden Unterschied zu den aktuellen Einstellungen (oder *Keine Unterschiede*) und fragt *Bist du sicher?*; erst nach *Fortfahren* ändert sich etwas. Das Wiederherstellen aus der Liste funktioniert genauso. Bei der Ersteinrichtung steht *Ein Backup importieren* auf jedem Bildschirm |
| SD-Karte (ab Build 73) | Steckt eine SD-Karte im Cerbo, speichert RESS dort jede Nacht nach 02:00 eine Kopie deines Verlaufs. Du siehst den Zustand, den freien Platz und die letzte Kopie. *Verlauf von der Karte zurückholen* ergänzt nur, was auf dem Cerbo fehlt. *SD-Karte abmelden* bereitet sie zum Entnehmen vor: Warte auf *Du kannst die Karte herausnehmen*. Ist die Karte weg, nicht lesbar oder beschreibbar oder zu 75% voll, bekommt ein Administrator nach dem Anmelden ein Fenster. RESS schreibt nur in den eigenen Ordner `ress-backups`. Eine neue Karte bereitest du einmalig vor, siehe [INSTALL.de.md](INSTALL.de.md#8-daten-backup-und-entfernen) Die Ladekurven des Autos (`laden_*.jsonl`) kommen ab Zugangsmodul 1.3.0 mit. **Aufbewahren auf der SD-Karte** (ab Build 78): 1, 2, 5 Jahre (Standard) oder *Unbegrenzt*, für alles auf der Karte: Verlauf, Ladekurven und Logbuch. Danach wird der älteste Monat gelöscht, früher nur, wenn die Karte zu 90% voll ist. Backups löscht RESS nie. Dabei steht, wann die Karte voraussichtlich fast voll ist. |
| Logbuch (ab Build 74) | Steckt eine SD-Karte im Cerbo, führt RESS darauf ein Logbuch: jeder Versuch, Preise abzurufen, jede Planung mit dem Anlass, pro Viertelstunde geplant neben ausgeführt, jede Minute die Messwerte, Befehle an den Cerbo, Bedienung, geänderte Einstellungen, Neustarts und Meldungen. Ab Build 81 steht dort auch eine Zeile, wenn Laden geplant ist, die Batterie aber nach 2 Minuten noch nicht lädt. RESS schreibt einmal pro Viertelstunde, in `ress-backups/logboek/`. Mit der Taste *Logbuch* wählst du einen Tag und eine Art von Zeilen und lädst einen Tag oder einen Zeitraum herunter (höchstens 31 Tage auf einmal). Wie lange es bleibt, wählst du bei der SD-Karte; ein Jahr sind ungefähr 150 MB. Es enthält keine PINs, Schlüssel, Kontonamen oder Adresse. Ohne Karte gibt es kein Logbuch, und an der Steuerung ändert sich nichts. Nur für einen Administrator, mit Zugangsmodul 1.2.9 |
| Statistikquelle | *Cerbo (eigene Messungen)* (Standard) oder *VRM*. Bei Cerbo wird VRM nur für einen Zeitraum ohne eigene Messungen verwendet |
| Aufbewahren auf dem Cerbo (war *Zurückblicken bis*) | 1, 3 oder 6 Monate, 1 Jahr (Standard), 2 oder 5 Jahre, oder *Unbegrenzt*. Danach wird der älteste Monat vom Cerbo gelöscht. Steckt eine SD-Karte, dann erst, wenn dieser Monat darauf steht (ab Build 78, mit Zugangsmodul 1.5.0) |
| Maximaler Speicher | 10, 25 (Standard), 50 oder 100 MB. Darüber wird jeweils die älteste Monatsdatei gelöscht (nie der aktuelle Monat) und es erscheint eine Meldung |
| Speicher | belegt (MB und Zahl der Monatsdateien, mit Balken bis zum Maximum), älteste Daten, erwartete Größe beim gewählten Zeitraum, wann der Speicher voraussichtlich fast voll ist, freier Platz auf dem Cerbo |
| Speichern | löscht die neue Wahl Daten, dann zuerst *Fortfahren?* mit Ja/Nein |
| Verlauf aus VRM abrufen | 7, 30 oder 90 Tage oder 1 Jahr: ergänzt Tage, für die es noch keine (vollständigen) eigenen Messungen gibt, mit den Viertelstundenwerten von VRM (nicht Ladestation und SoC). Eigene Messungen haben immer Vorrang. Eine Anfrage pro Tag, 2 Sekunden dazwischen. Unter der Schaltfläche siehst du den Fortschritt, was eventuell schiefgeht (etwa ein abgelehnter Token) und danach, ab welchem Datum es Daten gibt |

Die Prüfung auf Zeitraum und Maximum läuft nach jeder abgeschlossenen Viertelstunde, jede Nacht um 00:20 und nach Speichern.

**Sicheres Schreiben** (ab Build 73): RESS schreibt Einstellungen und Statistiken zuerst in eine temporäre Datei und gibt ihr danach den richtigen Namen. Fällt der Strom aus, bleibt die alte Datei heil. Ist eine Datei trotzdem nicht lesbar, wird sie getrennt aufbewahrt und nie überschrieben, mit einer Meldung.

### 6.7 Aktualisierung

Bestimmt, wie oft die Bildschirme und die App neue Daten bekommen, und zeigt, wie viele Daten das kostet. Der Verbrauch je Auswahl stammt aus einer Messung deiner eigenen Anlage.

| Teil | Funktion |
| --- | --- |
| Dashboard und App | pro Seite 5, 10, 15 oder 30 Sekunden, 1 oder 5 Minuten (Einstellungen ab 10 Sekunden). Eine Taste oder ein Formular wirkt immer sofort; nach einem Klick aktualisiert sich die Seite 8 Sekunden mit vollem Tempo |
| Nur die geöffnete Seite aktualisieren | standardmäßig an: Nur eine Seite, die auf irgendeinem Bildschirm offen ist, bekommt Daten. Eine Seite, die du öffnest, ist sofort aktuell: Nach der Anmeldung werden alle Seiten einmal vorab geladen (etwa 0,1 bis 0,3 MB) |
| App | folgt denselben Zeiten wie das Dashboard, wo es geht: Status und Ladestation pro Seite, große Nachrichten höchstens alle 15 oder 60 Sekunden. Ist in der App nichts offen, kommt der Status jede Minute und der Rest alle 5 Minuten. Eine ältere App behält das Tempo von Build 68. Die Spalten *Dashboard* und *App* zeigen den Verbrauch pro Stunde der offenen Seite |
| Internet | *Solarprognose* alle 1, 2, 3, 4 oder 6 Stunden, dieselbe Einstellung wie in Spalte 6. Strompreise und der Verkaufsplan für VRM haben feste Zeiten |
| Messen und Steuern | fest: Messen alle 5 Sekunden, Wechselrichter steuern alle 15 Sekunden. Das geschieht auf dem Cerbo und kostet keine Daten |
| Erwartet pro Tag | gib ein, wie viele Stunden das Dashboard und die App offen sind; *Tagessumme* ist eine Schätzung, mit *höchstens*, weil die schwerste Seite zählt |
| Speichern, Standard | *Standard* trägt die Standardwerte ein, *Speichern* speichert sie |

### 6.8 Externe Geräte

![Externe Geräte](docs/readme/6e-apparaten.png)

Spalte 9 (ab Build 78, nur für einen Administrator) zeigt, was ein eigenes Gerät misst, zum Beispiel ein ESP32 an deiner Wärmepumpe, deiner Lüftung oder ein Sensor im Garten.

- Das Gerät meldet sich über MQTT auf dem GX selbst an und sagt, welche Werte es hat. Klicke auf *Gerät koppeln* und wähle es aus der Liste. Danach stehen die Werte da, mit der Zeit der Messung. Es können zehn Geräte gekoppelt sein.
- **Es wird nichts gesteuert.** RESS zeigt die Werte nur an und verwendet sie nicht in der Planung. Ein Wert, der Aufmerksamkeit braucht, steht in Orange mit *Achtung*.
- Eine Wärmepumpe mit ESPAltherma erkennt RESS von selbst.
- Im selben Block steht *Akkustand des Autos (OBD2)*: der *Leserschlüssel* für den ESP32 und wie lange eine Messung gültig bleibt. Die Dongles koppelst du bei der [Ladestation](#44-intelligentes-laden). Dafür ist Zugangsmodul 1.5.0 nötig.
- Selbst ein Gerät bauen? Die Vereinbarungen für die Firmware stehen in [docs/apparaat-firmware.md](docs/apparaat-firmware.md) (auf Englisch).

## 7. Zugang

Anmeldung am Dashboard mit **Konten**, einer **PIN** und für Administratoren einem **Authenticator-Code** (Google oder Microsoft
Authenticator). Die Prüfung erfolgt auf dem Cerbo, nicht nur im Browser. Das funktioniert nur, wenn das **Zugangsmodul** auf dem
Cerbo installiert ist; Installation und Notzugang stehen in [INSTALL.de.md](INSTALL.de.md#6-zugangsmodul-anmeldung-optional). Ohne Modul, oder solange der
Schalter *Toegang* (Zugang) aus ist (Standard), funktioniert das Dashboard wie immer, ohne Anmeldung.

### 7.1 Startbildschirm

![Anmeldung](docs/readme/7-inloggen.png)

- Wer nicht angemeldet ist, bekommt den Startbildschirm *RESS dashboard – Konto wählen* mit einer Kachel pro aktivem Konto
  (Gäste nur, wenn *Gastkonten erlauben* an ist). Der Startbildschirm folgt der Sprache des Dashboards.
- Drei Rollen: **Administrator** (alles, auch Einstellungen und Zugang), **Benutzer** (ansehen und bedienen, keine Einstellungen) und
  **Gast** (nur ansehen).
- Administrator: zuerst der 6-stellige Code aus dem Authenticator (wenn *Authenticator einschalten* an ist), dann die PIN.
  Benutzer und Gast: nur die PIN. Ist *PIN abfragen* aus, genügt es, ein Konto zu wählen.
- 5-mal ein falscher Code oder eine falsche PIN = dieses Konto 15 Minuten gesperrt (Schloss in der Liste Konten).
- Eine Sitzung bleibt gültig, solange das Dashboard offen ist (bis 1 Stunde nach dem letzten Kontakt). Unter dem Buildtext im
  Seitenmenü steht, wer angemeldet ist.
- Ein Gast sieht alles, aber Schaltflächen, Schalter und Formulare sind grau (*Nur ansehen* im Seitenmenü). Der Cerbo verwirft
  Bedienung durch einen Gast, auch wenn jemand den Browser umgeht. Sprachwahl und die Zeiträume von Statistiken funktionieren.
- Ein Benutzer sieht *Einstellungen* nicht im Seitenmenü; der Cerbo verwirft Bedienung der Einstellungen-Widgets durch einen
  Benutzer (Liste in Tabblatt 0, *Toegang: taal, kijken en meldingen*).
- **Erste Anmeldung** (ab Build 76, Zugangsmodul 1.4.0): Bei einem Konto, das ein Administrator erstellt hat, wählst du zuerst eine eigene PIN, dein Geburtsdatum und eine von fünf Sicherheitsfragen.
  Ein bestehendes Konto wird nur nach den Wiederherstellungsdaten gefragt; mit *Später* überspringst du das. Ein Gast darf sie leer lassen.
- **PIN vergessen?** (ab Build 76) steht unter der PIN, auch auf dem Sperrbildschirm. Stimmen Geburtsdatum und Antwort beide, wählst du sofort eine neue PIN. Die alte gilt nicht mehr und andere Geräte
  müssen sich neu anmelden. Bei einem Fehler sagt RESS nicht, welche der beiden Angaben falsch ist. 3 Fehlversuche = eine Stunde warten, weitere 3 innerhalb eines Tages = nur noch über einen Administrator. Die normale Anmeldung funktioniert weiter.
  - *Ich weiß es nicht mehr*: Alle Administratoren erhalten ein Pop-up und eine Leiste oben auf jeder Seite. Wer auf *Zu den Konten* klickt, übernimmt; bei den anderen verschwindet die Meldung 15 Minuten. *Vorläufige PIN erstellen*
    zeigt einmal eine 6-stellige PIN, die du selbst weitergibst. Sie gilt höchstens 24 Stunden, bis der Benutzer eine eigene PIN gewählt hat.
  - Ein Administrator kann das nur selbst, wenn *Authenticator einschalten* an ist, und dann zusätzlich mit einem Code. Sonst erstellt ein anderer Administrator die vorläufige PIN, oder es geht über Node-RED: siehe [INSTALL.de.md](INSTALL.de.md#6-zugangsmodul-anmeldung-optional).
  - Geburtsdatum und Antwort werden zusammen als ein Hash gespeichert. Niemand kann sie zurücklesen, sie stehen nicht im Protokoll und sind nicht Teil eines Backups. Ein Backup braucht weiterhin die PIN, mit der es erstellt wurde.
- **Zugang beantragen** (wenn *Zugangsanträge erlauben* an ist): Link unter den Konten. Formular mit Name, PIN (2x)
  und einer Erläuterung (optional). Der Antrag ist ein inaktives Konto, bis ein Administrator ihn genehmigt oder ablehnt; er verfällt nicht.
  Höchstens 3 offene Anträge, 1 pro 10 Minuten pro Gerät, sie zählen zu den 10 Konten. Jeder Antrag erscheint in den Meldungen.
- Unten auf dem Startbildschirm steht `RoboSoftNL 2026 © · Pre-release 1.0.0 · Build N · Release TT-MM-JJJJ` (ab Build 64, mit Zugangsmodul 1.2.4; mit einem älteren Modul nur `RoboSoftNL 2026 ©`).
- **Ein Backup importieren** (ab Zugangsmodul 1.2.7): steht dort, bis sich ein Administrator zum ersten Mal angemeldet hat. Du meldest dich zuerst als Administrator an, danach öffnet sich der Importbildschirm von selbst. Ab Build 76 fragt RESS bei einem leeren Cerbo selbst, ob du ein gefundenes Backup wiederherstellen möchtest (Cerbo, SD-Karte oder USB-Stick), und nach der Anmeldung, ob auch der Verlauf von der SD-Karte zurückgeholt werden soll.
- **Demo ansehen** (ab Zugangsmodul 1.2.6): öffnet die Demo mit erfundenen Daten, ohne PIN. Der Link erscheint nur, wenn `ress-dashboard-demo.html` neben dem Modul auf dem Cerbo liegt, siehe [INSTALL.de.md](INSTALL.de.md#6-zugangsmodul-anmeldung-optional).

### 7.2 Sperren und Abmelden

- Unten im Seitenmenü, unter *Einstellungen*, stehen zwei Schaltflächen (nur wenn jemand angemeldet ist):
  - **Sperren** (blau): das Dashboard geht zum Sperrbildschirm desselben Benutzers. Nur die PIN ist nötig,
    ein Konto muss nicht gewählt werden. Gab es länger als **1 Stunde** keine Aktivität, zuerst auch der Authenticator-Code (wenn der an ist).
    Falsche PINs zählen zur Sperre (5-mal falsch = 15 Minuten). Nach 12 Stunden gesperrt verfällt die Sitzung.
  - Dasselbe mit **2x Pfeil rechts**, wobei du beim zweiten Mal eine halbe Sekunde hältst.
  - **Anderes Konto** (ab Zugangsmodul 1.2.5) steht unter jeder PIN- und Authenticator-Eingabe, auch auf dem Sperrbildschirm. Dort meldet es den
    gesperrten Benutzer ab und zeigt die Kontoauswahl; die Anmeldung läuft danach mit allen normalen Prüfungen.
  - **Administrator abmelden**, **Benutzer abmelden** oder **Gast abmelden** (rot): fragt *Sind Sie sicher?* mit **Ja** / **Nein**; Ja beendet die Sitzung und zeigt den Startbildschirm.
- **Authenticator-Code merken**: nach einem richtigen Code merkt sich der Cerbo das für diesen Browser und dieses Konto (Cookie `ress_code`).
  Ab- und wieder Anmelden, oder Entsperren, innerhalb **1 Stunde nach der letzten Aktivität** fragt dann nur die PIN.
  Anderes Gerät oder anderer Browser, anderes Konto, länger als 1 Stunde inaktiv, eine neue PIN oder eine andere Rolle = wieder der Code.
- **Automatisch sperren** nach der Zeit in *5. Zugang* ohne Aktivität (klicken, tippen, bewegen, scrollen). Ein
  unsichtbares Dashboard zählt als keine Aktivität: der Computer manuell oder automatisch gesperrt, Bildschirmschoner,
  anderer Tab oder minimiert. Nach dem Ruhezustand zählt die Ruhezeit mit. Der Cerbo verfolgt das auch selbst, es
  funktioniert also auch, wenn der Browser geschlossen ist oder schläft.
- Solange das Dashboard gesperrt ist, bekommt der Browser keine Daten und der Cerbo lehnt jede Bedienung ab.
- Sperren funktioniert nur mit *PIN abfragen* an (sonst gibt es nichts zum Entsperren); dann ist die Schaltfläche ausgeblendet.

### 7.3 Einstellungen > 5. Zugang

| Teil | Funktion |
| --- | --- |
| PIN abfragen | Fragt die PIN bei der Anmeldung. Aus geht erst, wenn der Authenticator aus ist. |
| Authenticator einschalten | Administratoren bestätigen mit einem Authenticator-Code. Geht erst, wenn mindestens ein Code gekoppelt ist; schaltet *PIN abfragen* mit ein. |
| Konten | Pop-up mit Name, Rolle, Aktiv (Schalter), Zuletzt verwendet und ✎ (bearbeiten). Oben der Block **Anträge** (orange) mit Name, Datum, Erläuterung, einer Rollenwahl (Gast, Benutzer oder Administrator), **Genehmigen** und **Ablehnen**. *Neues Konto*: Name, Administrator, Benutzer oder Gast, PIN (4 bis 8 Ziffern, 2x, mit Auge), Aktiv. Beim Bearbeiten: PIN leer = nicht ändern. Höchstens 10 Konten; es muss immer mindestens ein aktiver Administrator vorhanden sein. |
| Vorläufige PIN erstellen (ab Build 76) | Im Pop-up Konten, unter *PIN vergessen* oder bei ✎. Für dein eigenes Konto muss das ein anderer Administrator tun. |
| Gastkonten erlauben | Alle Gäste auf einmal an oder aus (aus = Gäste sofort abgemeldet). |
| Anträge | Öffnet das Pop-up Konten; die orange Zahl ist die Zahl der offenen Anträge. |
| Zugangsanträge erlauben | Zeigt den Link *Zugang beantragen* auf dem Startbildschirm (Standard aus). Bestehende Anträge bleiben, wenn man ihn ausschaltet. |
| Automatisch sperren nach | Auswahlliste: 5, 10, 15 (Standard), 30 oder 60 min, oder Nie (nur mit der Schaltfläche). Funktioniert nur mit *PIN abfragen* an. |
| Authenticator bearbeiten | Pop-up mit höchstens 5 QR-Codes: *QR-Code x von y* mit Datum, Bezeichnung, Neu/Vorige/Nächste/Löschen. Ein neuer Code zeigt den QR-Code und den Schlüssel; nach *Koppeln* mit einem Code aus der App wird er **Aktiv** und der QR-Code ist nicht mehr zu sehen. *Fenster schließen* speichert die Bezeichnung und zeigt 5 Sekunden die Änderungen. Grünes Häkchen = mindestens ein Code gekoppelt. |
| Modul installieren / aktualisieren (ab Build 70) | Erscheint, wenn das Zugangsmodul auf dem Cerbo fehlt oder älter als 1.5.1 ist. Ist es älter, öffnet das Dashboard auch von selbst *Einstellungen* mit einem Fenster (nur für einen Administrator; *Später* schließt es, bis du das Dashboard erneut öffnest; ist das Modul platziert, heißt der Knopf *Schließen*). Installiert das Modul mit einem Klick, mit einer Sicherung des Vorhandenen, oder zeigt die Schritte über SSH. Danach Node-RED auf dem GX einmal aus- und wieder einschalten. |
| QR-Datei installieren (ab Build 78) | Erscheint, wenn das Modul in Ordnung ist, aber die Datei für QR-Codes auf dem Cerbo fehlt. Ein Klick stellt sie wieder her. |

Unten steht eine Zusammenfassung (Zahl der Konten, Administratoren, Benutzer, Gäste, gekoppelte Authenticators, offene Anträge, gesperrte Sitzungen) und wer angemeldet ist.
Ist der Zugang aus, sind die Schalter grau mit Erklärung; Konten und Authenticator kann man dann schon vorbereiten.
Nur ein Administrator kann das ändern. Jede Änderung erscheint in den *Letzten Meldungen*.

### 7.4 Node-RED, Tabblatt 0. Toegang

- **0.0 Hoofdschakelaar RESS** (Hauptschalter RESS, ab Build 69): *RESS AAN* / *RESS UIT* (ein/aus), siehe [Hauptschalter RESS](#hauptschalter-ress).
- **0.1 Toegang aan of uit (Zugang an oder aus, Anmeldung)**: *Toegang AAN* / *Toegang UIT* (Zugang an/aus, Standard AUS). AN geht erst mit einem aktiven Administrator.
  Das ist auch der **Notzugang**, wenn das Dashboard nicht mehr erreichbar ist.
- **0.2 Schalter**: *Pincode vragen* (PIN abfragen), *Authenticator* und *Gastaccounts* (Gastkonten) AN/AUS, mit denselben Regeln wie das Dashboard.
  Die Stände stehen als Node-Status unter den Funktionen. *Automatisch vergrendelen* (automatisch sperren) zeigt die gewählte Zeit und die Zahl der gesperrten
  Sitzungen; mit *Vergrendelen na 15 min* / *Vergrendelen nooit* lässt es sich auch hier setzen.
- **0.3 Kopplung**: gibt die Sprache an den Startbildschirm weiter, sagt, welche Widgets Gäste benutzen dürfen und welche nur Administratoren
  (Einstellungen), und setzt die Meldungen des Moduls in die Meldungsliste.

### 7.5 Konten aus der App

| Topic | Richtung | Inhalt |
| --- | --- | --- |
| `robosoft/ress/accounts/lijst` | an die App (retained) | `accounts` (id, naam, rol, actief, laatst, geblokkeerdMin), `aanvragen` (id, naam, toelichting, aangevraagd), `aanvragenToestaan`, `rollen`, `gast`, `toegang`, `pincode`, `auth` |
| `robosoft/ress/accounts/opdracht` | von der App | `actie` (nieuw, wijzig, actief, verwijder, goedkeuren, afwijzen), `id`, `naam`, `rol` (beheerder, gebruiker, gast), `pincode`, `actief`, `ref` und `beheerder` {`naam`, `pincode`} |
| `robosoft/ress/accounts/antwoord` | an die App | `ok`, `fout`, `actie` (auch `pincode`), `ref`, bei `pincode` auch `geblokkeerdMin` und `over` |
| `robosoft/ress/accounts/inloggen` | von der App | `id` oder `naam`, `pincode`, `code` (Administrator, wenn *Authenticator einschalten* an ist), `apparaat`, `ref`; mit `alleenCode` = true nur den Code prüfen, danach `bewijs` mit der PIN mitsenden (Modul 1.2.3) |
| `robosoft/ress/accounts/inloggen/antwoord` | an die App | `ok`, `fout`, `id`, `naam`, `rol`, `code` (Code war nötig), `alleenCode`, `bewijs` (nach einem richtigen Code, 5 Minuten gültig), `geblokkeerdMin`, `over` (verbleibende Versuche), `ref` |
| `robosoft/ress/accounts/pincode` | von der App | eigene PIN ändern: `id` oder `naam`, `oud`, `nieuw` (4-8 Ziffern), `apparaat`, `ref`; Antwort auf `accounts/antwoord` |
| `robosoft/ress/toegang/gast` | von der App | `aan` (true/false), `ref` und `beheerder` {`naam`, `pincode`} |

Jeder Befehl der App muss Name und PIN eines aktiven Administrators mitsenden (zählt zur Sperre). Nur solange
es noch keinen aktiven Administrator gibt, darf die App den ersten ohne Prüfung anlegen. PINs können nur gesetzt, nie
zurückgelesen werden. Anmelden und die eigene PIN ändern gehen ohne Administrator, mit derselben Sperre wie der Startbildschirm (5-mal falsch =
15 Minuten, geteilt mit dem Dashboard); sie funktionieren auch, wenn der Zugang aus ist. Eine geänderte PIN gilt sofort, auch auf
dem Dashboard (wer dort mit diesem Konto angemeldet ist, muss sich neu anmelden). Nur live: ohne Verbindung zum Cerbo keine Änderung.
Beantragen geht nur auf dem Startbildschirm des Dashboards, Genehmigen und Ablehnen auch in der App. Die App ist ein eigenes Projekt: [RESS-App](https://github.com/Robje72/RESS-App).

---

## Hinter den Kulissen: so rechnet RESS

### Umschalten zwischen DESS und RESS

- **DESS an:** DESS Mode 1 an den GX, der *DESS Minimum SoC* an `MinimumSocLimit`, der Netz-Sollwert auf den
  *neutralen Sollwert* (damit kein alter RESS-Sollwert stehen bleibt), und ein eventueller manueller Modus endet.
  Danach schreibt RESS nichts mehr in Sollwert und MinSoC.
- **DESS aus:** DESS Mode 0 und RESS übernimmt die Steuerung (Preise abrufen, Blöcke berechnen, alle 15 s senden).
- Wird DESS in VRM oder auf dem GX geändert, bemerkt Tabblatt 1.0 das über `/Settings/DynamicEss/Mode` und das
  Dashboard folgt. Nach einer eigenen Umschaltung wird der zurückgelesene Stand 10 s ignoriert, damit ein alter Wert die Wahl nicht zurückdreht.

### Sonnenzeiten und Verkaufsplan an VRM

Jede Nacht um 00:05 (und beim Start oder nach einer Änderung) berechnet Tabblatt 1.0 Sonnenaufgang und Sonnenuntergang für den
eingestellten Standort (Standard-Sonnenstandsalgorithmus, Sonnenhöhe −0,833°). Sonnenaufgang wird **aufgerundet** und Sonnenuntergang
**abgerundet** auf eine Viertelstunde. Mit Solarbonus an sieht der Verkaufsplan so aus:

| Von | Bis | Formel |
| --- | --- | --- |
| 00:00 | Sonnenaufgang | Verkauf |
| Sonnenaufgang | Sonnenuntergang | Verkauf mit Solarbonus |
| Sonnenuntergang | 00:00 | Verkauf |

Dieser Plan geht für alle Wochentage als `sellPriceFormulaSchedule` an die VRM-API (`PATCH …/dynamic-ess-settings`).
Sind Token und Standort-ID kurz nach dem Start noch nicht geladen, wartet der Flow bis zu 60 s. Ein Fehler (zum Beispiel HTTP 401/403:
Token oder Standort-ID ungültig) erscheint in den Meldungen.

### Preise abrufen

- Die Quelle ist in [6.5 APIs](#65-apis) einstellbar (Standard EnergyZero).
Ab Build 63:

| Moment | Heute | Morgen |
| --- | --- | --- |
| Start von Node-RED | abrufen, wenn die Preise fehlen (oder Stundenpreise vorliegen) | zwischen 13:00 und 21:00 sofort ein Versuch; nach 21:00 auch ein Versuch, wenn die Viertelstundenpreise fehlen |
| 00:00 – 13:00 | nichts, außer die Preise fehlen | nichts (Status *wird ab 13:00 abgerufen*) |
| 06:00 | Stundenpreise, weil die Viertelstundenpreise gestern um 21:00 nicht da waren: noch ein Versuch | – |
| 13:00, 14:00 … 21:00 | 13:00: noch Stundenpreise? Dann noch ein (letzter) Versuch | jede volle Stunde, bis die Viertelstundenpreise da sind |
| *Neu berechnen*, *Speichern* | sofort abrufen | sofort abrufen, nur ab 13:00 |

- Antwortet die Quelle bei den Viertelstundenpreisen mit 404 *prices do not span the whole requested date* (noch nicht freigegeben), werden
  einmalig die **Stundenpreise** abgerufen (jede Stunde = 4 Viertelstunden mit demselben Preis) und damit geplant. Kommen die
  Viertelstundenpreise später, ersetzen sie die Stundenpreise und es wird neu geplant (ab der laufenden Viertelstunde).
- Um 21:00 noch keine Viertelstundenpreise: Meldung *die Stundenpreise bleiben, noch ein Versuch um 06:00*. Gelingt 06:00 auch nicht: noch einer
  um 13:00; danach bleibt der Tag bei Stundenpreisen. Viertelstundenpreise doch noch da: Meldung *doch noch da, Planung erneuert*.
- Ob ein Tag Stunden- oder Viertelstundenpreise hat, steht in der Preistabelle selbst (`uurprijs` pro Viertelstunde), ist also auch nach einem Neustart bekannt.
- Ein Netzwerkfehler oder ein anderer Fehler bei *morgen* zählt als Versuch; die nächste volle Stunde ist die Wiederholung.
- Bei einem Fehler für *heute* ohne Preise: pro Runde 3 Versuche mit 5 Minuten dazwischen, nach einer fehlgeschlagenen Runde 45 Minuten warten,
  höchstens 3 Runden (9 Versuche, etwa 2 Stunden). Ab Build 74 macht RESS danach jede Viertelstunde weiter, bis die Preise da sind.
- **Nach einem Neustart (Build 74)** sind die Preise für heute und morgen sofort wieder da: RESS bewahrt sie in `ress_geheugen.json` auf, zusammen mit der Solarprognose, einem manuellen Modus, dem Ladeziel des laufenden Blocks und den letzten 50 Meldungen.
  Die Tarife werden mit deinen aktuellen Formeln berechnet. Wechselst du die Preisquelle, ruft RESS alles neu ab.
- **Wächter (Build 74).** Jede Minute prüft RESS, ob die Preise und die Solarprognose da sind. Fehlt etwas, steht auf *RESS*, bei *Statistiken* > Morgen und in den letzten Meldungen, was fehlt, warum, wann der nächste Versuch ist und was RESS inzwischen tut.
  Für morgen kommt die Meldung ab 15:00. Ist es gelöst, folgt eine Meldung, dass sie da sind.
- Bis einschließlich Build 62 wurden jede Stunde heute und morgen abgefragt (auch nachts), jeden Tag um 16:30, und bei Stundenpreisen alle 15 Minuten bis 21:00.
- Nur Viertelstunden, die wirklich auf diesen Tag fallen, werden verwendet. An Tagen der Zeitumstellung sind es 92 oder 100.
- Jede Nacht um 00:15 werden die Tabellen älter als gestern aufgeräumt.

Pro Viertelstunde werden berechnet: **Einkauf** = Einkaufsformel(p), **Verkauf** = Einspeiseformel(p), oder mit Solarbonus zwischen
Sonnenaufgang und Sonnenuntergang, wenn der Solarbonus an ist.

### Fortlaufende Planung (ab Build 61)

Node *Doorlopende planning (vandaag en morgen)* (fortlaufende Planung, heute und morgen) in Tabblatt 2.0 rechnet nach jeder neuen Preistabelle, nach *Neu berechnen* und alle
5 Minuten neu. Die alte Planung pro Tag (bis einschließlich Build 60) wurde in Build 77 entfernt.

1. **Zeitlinie**: alle Viertelstunden mit einem Preis von der aktuellen Viertelstunde bis zum letzten bekannten Preis, über Mitternacht hinweg. Ab Build 69 umfasst die Zeitlinie immer 48 Stunden: Viertelstunden
   ohne Preis bekommen den Durchschnittspreis derselben Uhrzeit. Dort wird nur für das Haus geladen, nie für den Handel.
2. **Start**: der aktuelle SoC und die Batteriekapazität (gemessen, wenn aktuell).
3. **Pro Viertelstunde** drei Möglichkeiten, mit dem, was dann passiert:

| Wahl | Batterie | Grenzen |
| --- | --- | --- |
| Laden | der volle Lade-Sollwert (Tag/Nacht) hinein; das Haus und der Wirkungsgradverlust kommen aus dem Netz. Weniger nur, wenn Anschlusslimit − Verbrauch + Sonne knapper ist (ab Build 63; davor Lade-Sollwert + Sonne − Verbrauch, mal Wirkungsgrad) | bis *Maximaler SoC beim Laden*; keine eigene Ladeviertelstunde für weniger als ein Viertel einer Viertelstunde |
| Entladen | Entlade-Sollwert + Verbrauch − Sonne heraus | bis *Entladen Minimum-SoC* (mit *Immer genug für das Haus behalten*: bis zur Untergrenze unten) |
| Standby | Sonne − Verbrauch hinein oder heraus | zwischen *Standby Minimum-SoC* und 100% |

   Kosten: Bezug × Einkaufspreis, Einspeisung × Verkaufspreis; Wirkungsgrad √(Wirkungsgrad) beim Laden und beim Entladen; pro entladener
   kWh die Verschleißkosten und die minimale Zyklusdifferenz. Sonne aus der Solarprognose, Verbrauch = Durchschnitt derselben Viertelstunde
   der letzten 7 Tage (eigene Messungen; sonst der Nachtverbrauch).
4. **Beste Folge von Entscheidungen** über die ganze Zeitlinie (dynamische Programmierung über die Energie in der Batterie, Schritte von 0,1 kWh).
   Energie, die am Ende übrig ist, zählt zum niedrigsten Einkaufspreis, damit nicht für die Zeit nach dem Ende der Zeitlinie geladen wird. Würde die Batterie dabei unter das Minimum fallen, während das Haus Strom braucht, zählt das schwer: Der Planer lädt dann lieber früher.
5. **Prüfung pro Zyklus**: Entladen nur, wenn Netto-Verkauf (Durchschnitt) − Ladepreis (Durchschnitt) ≥ minimale Zyklusdifferenz
   und mindestens 1 kWh entladen wird; sonst wird dieser Teil Standby und es wird neu gerechnet.
6. **Ladeziel**: der höchste geplante SoC, begrenzt auf den *Maximalen SoC beim Laden*. Die Einstellung *Ladeziel ohne Entladen* ist in Build 64 entfallen.
   Der Preis der Energie in der Batterie ist der gewichtete Durchschnitt dessen, was geladen wurde (ab Build 64).
7. **Laufende Viertelstunde**: behält die Wahl der vorigen Berechnung.
8. **Ruhige Planung** (ab Build 81): Die vorige Verteilung wird mit SoC, Preisen und Prognosen von jetzt neu durchgerechnet. Ist die neue insgesamt um weniger als *Startzeit wechseln ab* günstiger, bleibt die vorige stehen. Eine Batterie, die leer zu werden droht, zählt stark; dann wechselt die Planung also doch.
9. **Erreichte Ladeleistung** (ab Build 81): Lädt die Batterie in der Praxis langsamer als der Lade-Sollwert, rechnet die Planung mit der gemessenen Leistung. Sie stammt aus den letzten 7 Tagen, getrennt für Tag und Nacht, und braucht mindestens 3 Ladeviertelstunden. Die Steuerung verlangt weiterhin die eingestellte Leistung.

**Ausgabe.** `planning_doorlopend` (pro Viertelstunde und pro Zyklus) und, für die Steuerung, die Diagramme und die App, das bekannte
Format pro Datum (`stroomprijzen_blokken_dd-mm-jjjj`). Ein Zyklus über Mitternacht steht bei beiden Tagen. Der Ladeblock hat
eine Liste mit Ladeviertelstunden: die Steuerung lädt nur in diesen Viertelstunden und steht dazwischen im Standby (ohne Nachladen).
Standby-Blöcke liegen nie über einer Lade- oder Entladeviertelstunde eines anderen Zyklus.

### Untergrenze nach dem Entladen

Ab Build 63 bekommt jeder Zyklus mit Entladen eine **Untergrenze**: den SoC, bei dem das Entladen ins Netz stoppt, damit die Batterie
danach das Haus bis zum nächsten Laden versorgen kann.

- **Hausverbrauch nach dem Entladen**: von der letzten Entladeviertelstunde bis zur ersten Viertelstunde des nächsten Ladens, pro Viertelstunde
  Verbrauch × (1 + Reserve) − Sonne; der größte Fehlbetrag unterwegs zählt (Sonne zwischendurch lädt die Batterie wieder nach).
- **Schalter aus** (Standard): Untergrenze = der geplante SoC nach dem Entladen + der zusätzliche Verbrauch durch die Reserve. Der Planer hat
  dann schon pro kWh zwischen Einspeisen und Behalten gewählt.
- **Schalter an**: Untergrenze = *Standby Minimum-SoC* + Hausverbrauch (mit Reserve) / Kapazität, und der Planer rechnet auch damit.
- Nie niedriger als *Entladen Minimum-SoC*.
- In `stroomprijzen_blokken_*`: `ontlaad_blok.ondergrens_soc_pct`, `huis_kwh`, `huis_tot` und pro Entladeviertelstunde `verbruik_kwh`.

### Steuerung alle 15 Sekunden

Alle 15 Sekunden bestimmt Tabblatt 2.0 den Modus (wenn DESS aus ist). Reihenfolge:

1. **Manueller Modus aktiv?** Dann dieser Modus (siehe 1.2).
2. **Läuft eine Lernsitzung des Akkus?** Dann laden, entladen oder ruhen nach der Sitzung (siehe [5.1](#51-akkugesundheit)).
3. **In einem Ladeblock, oder beim Nachladen?** Laden mit der Tag- oder Nachtleistung, MinSoC = *Laden Minimum-SoC*.
4. **In einer Entladeviertelstunde?** Entladen (siehe [Live-Entladesteuerung](#live-entladesteuerung)).
5. **In einem Standby-Block?** Standby.
6. Sonst: **Standby** mit *Kein aktiver Block* (oder *Kein Plan für <Datum>*, wenn es keine Preise gibt).

**Tag oder Nacht:** Tag ist von *Tagmodus* bis *Nachtmodus*, Nacht der Rest. Das bestimmt, welche Lade- und Entladeleistung gilt.

Danach werden die Wechselrichtergrenzen gesetzt (siehe unten). Sollwert, MinSoC und Grenzen gehen nur an den GX (`/Settings/CGwacs/AcPowerSetPoint` und
`/Settings/CGwacs/BatteryLife/MinimumSocLimit`), wenn sie **vom aktuellen Wert auf dem GX abweichen**.

### Laden und Entladen über die Wechselrichtergrenzen

RESS steuert die Leistung der Batterie nicht nur mit dem Netz-Sollwert, sondern auch mit den Grenzen des GX. Laden läuft
seit Build 40 über den **DVCC-Max.-Ladestrom** (`/Settings/SystemSetup/MaxChargeCurrent`): ist DVCC an (bei einem
BMS über CAN-Bus immer), ignoriert der Cerbo *MaxChargePower*.

| Modus | Netz-Sollwert | DVCC-Max.-Ladestrom (`MaxChargeCurrent`) | Max. Wechselrichterleistung (`MaxDischargePower`) |
| --- | --- | --- | --- |
| Laden | das **Anschlusslimit** (z. B. 13750 W) | Laden Tag/Nacht max / Batteriespannung, gerundet in A (höchstens die Obergrenze; erst bei 3 A Differenz ein neuer Wert) | Obergrenze |
| Entladen | −Entladeleistung, plus die Solarleistung (siehe unten) | Obergrenze | der Netz-Sollwert, höchstens die Obergrenze |
| Standby / kein Block | Standby-Sollwert | Obergrenze | Obergrenze |
| Dynamic ESS an | (nicht durch RESS) | einmalig zurück auf die Obergrenze | einmalig zurück auf die Obergrenze |

Eine Obergrenze wird nur vom Cerbo übernommen, wenn RESS diesen Wert nicht selbst geschrieben hat und der letzte Schreibvorgang mehr
als 60 s her ist.

Beim Laden darf das Netz also bis zum Anschlusslimit liefern: das Haus bekommt, was es braucht, und die Batterie lädt mit genau
der eingestellten Leistung. Im aktiven Modus steht dann zum Beispiel `accu max 109A (~5982W), net tot 13750W` (Batterie max., Netz bis). Ist eine Obergrenze
noch unbekannt, arbeitet die Steuerung wie vor Build 38, nur mit dem Netz-Sollwert. Eine Grenze wird nur geschrieben,
wenn sie sich ändert, und nicht innerhalb von 60 s erneut derselbe Wert (die Einstellung liegt im Flash-Speicher des Cerbo).

<a id="entladen-mit-sonne"></a>**Entladen mit Sonne.** Beim Entladen hält die Multi das Netz auf dem Netz-Sollwert. Ohne
Anpassung würde die Sonne einen Teil der Einspeisung übernehmen und die Batterie bliebe voller als geplant. Deshalb kommt in einer
Entladeviertelstunde die aktuelle Solarleistung (MPPT plus AC-PV, Gruppe 2.8) **zusätzlich** zur geplanten Batterieleistung:

> Netz-Sollwert = −min(Anschlusslimit, GX max. Einspeisung, geplante Batterieleistung + Solarleistung)

Die Solarleistung wird auf 250 W gerundet und erst bei 500 W Differenz angepasst (weniger Schreibvorgänge). Eine Solarmessung, die
älter als 2 Minuten ist, zählt nicht.

**Batterie nicht ins Auto entladen.** Lädt das Auto (mehr als 500 W) und gibt es keinen Lade- oder Entladeblock, steigt der Netz-Sollwert
um die Ladestationsleistung (gerundet auf 250 W, höchstens das Anschlusslimit).

### Nachladen bis zur CVL

Ein SoC von 100% bedeutet noch nicht, dass die Batterie wirklich voll ist. Nach einem Ladeblock lädt RESS deshalb weiter, bis die Batteriespannung
**2 Minuten** auf der Ladespannung (CVL) des JK-BMS steht (Marge 0,05 V), zum Beispiel 57,00 V. Bedingungen:

- der Ladeblock ist gerade zu Ende, es gibt keinen manuellen Modus und *Maximaler SoC beim Laden* ist 100%;
- das JK-BMS liefert eine frische Spannung und CVL (die letzten 2 Minuten);
- *Maximale Ladedauer bei 100% SoC* ist größer als 0.
- die Batterie hat *Weiterladen ab SoC* erreicht (ab Build 75, standardmäßig 100%). Endet die Planung früher, zum Beispiel bei 80%, wird nicht nachgeladen.

Das Nachladen stoppt, wenn die Batterie voll ist, wenn eine Entladeviertelstunde beginnt, bei einem manuellen Modus oder nach der maximalen Dauer.
Ist die Batterie dann noch nicht voll, wird die maximale Dauer **um 15 Minuten verlängert** (bis höchstens 240 min) und gespeichert:
so lernt der Flow, wie lange die eigene Batterie braucht. Jeder Beginn, jedes Ende und jede Verlängerung erscheint in den Meldungen.
Ist *Ladedauer automatisch anpassen* aus (ab Build 75), bleibt deine maximale Dauer stehen und Einstellungen > 4 zeigt nur die Empfehlung.

### Nachtverbrauch

Vom Start des Nachtmodus bis zum Start des Tagmodus misst Tabblatt 2.0 einmal pro Minute den Hausverbrauch (L1 + L2 + L3, `/Ac/Consumption`).
Minuten, in denen das Auto lädt (und bis 2 Minuten danach), zählen nicht. Beim Start des Tagmodus wird der Durchschnitt in kW
festgehalten, wenn mindestens 30 Minuten gemessen wurden; sonst bleibt der vorige Wert. Diesen Nachtverbrauch nutzt
Einstellungen > 1 für *Ladestation max.*. Man kann ihn selbst ändern; am nächsten Morgen wird er neu gemessen. Beim
Speichern überschreibt das Feld eine neuere Messung nur, wenn man den Wert selbst geändert hat.
Ist *Nachtverbrauch automatisch anpassen* aus (ab Build 75), ändert sich das Feld nicht mehr von selbst und der gemessene Wert steht darunter.

### Maximaler SoC beim Laden

Ist der *Maximale SoC beim Laden* niedriger als 100%, stoppt das Laden, sobald der SoC diesen Wert erreicht (Standby). In einem geplanten
Ladeblock darf erst wieder geladen werden, wenn der SoC **2% unter das Maximum** fällt (Hysterese). Manuelles Laden stoppt
beim Maximum endgültig. Für den täglichen Ladeblock ohne Entladen gilt keine Hysterese: nach dem Ladeziel bleibt
die Batterie im Standby bis zum Ende der zusammenhängenden Ladeviertelstunden. Die nächste geplante Ladeviertelstunde lädt wieder, auch wenn RESS sie
später an denselben Ladeblock angehängt hat (Build 79).

### Live-Entladesteuerung

Mit einer Batteriekapazität größer als 0 und einem bekannten SoC wird das Entladen neu verteilt ab dem Ende des
Ladeblocks (ohne Ladeblock: eine Viertelstunde vor der ersten Entladeviertelstunde), einmal alle 5 Minuten und bei jeder neuen Viertelstunde.
Der SoC selbst wird in jeder Runde überwacht:

> verfügbare Energie (kWh) = Kapazität × (Live-SoC − Untergrenze) / 100 − erwarteter Hausverbrauch in den restlichen Entladeviertelstunden

Die Untergrenze ist die des Zyklus (siehe [Untergrenze nach dem Entladen](#untergrenze-nach-dem-entladen)), mindestens der *Entladen Minimum-SoC*;
während des Entladens ist das auch der MinSoC auf dem Victron. Ist die Untergrenze erreicht, folgt Standby (*ONTLADEN gestopt bij xx%:
rest bewaard voor het huis*, Entladen bei xx% gestoppt: Rest für das Haus behalten). Bis einschließlich Build 62 stand hier der Entladen Minimum-SoC, ohne den Hausverbrauch.

1. Für jede restliche Entladeviertelstunde: maximale Energie = volle Entladeleistung dieser Viertelstunde (Tag oder Nacht) × 0,25 Stunde
   (für die laufende Viertelstunde nur der Teil, der noch übrig ist).
2. Die verfügbare Energie wird zuerst den **teuersten** Viertelstunden gegeben, mit voller Leistung.
3. Die Viertelstunde, in der die Energie ausgeht, bekommt den Rest: **langsamer entladen** (Leistung auf 50 W gerundet).
4. Die übrigen Viertelstunden bekommen nichts: **Standby**, und der MinSoC wird auf den aktuellen SoC gesetzt (nicht höher als der
   Standby-MinSoC, nicht niedriger als der Entlade-MinSoC), damit der Hausverbrauch die Batterie nicht leert und der GX nicht aus dem Netz nachlädt.
5. Gibt es mehr Energie als geplant (zum Beispiel durch Sonne nach dem Ladeblock), entlädt jede geplante Viertelstunde mit voller
   Leistung. Was dann noch übrig ist, berücksichtigt die Planung: Sie rechnet alle 5 Minuten neu und kann Viertelstunden hinzunehmen.

Unter 100 W wird nicht entladen. Am Ende jedes Ladeblocks wird der SoC mit dem Ziel verglichen; bei 3% oder mehr
zu niedrig folgt eine Meldung und diese Verteilung sorgt dafür, dass die verfügbare Energie an die teuersten Viertelstunden geht.

### Effektive Batteriekapazität

Tabblatt 2.0 misst die tatsächliche Kapazität: die Energie in die oder aus der Batterie (Leistung × Zeit) geteilt durch die SoC-Änderung.

> Messung (kWh) = |Energie| / (|SoC-Differenz| / 100), nach jeweils 5% SoC-Differenz in derselben Richtung
>
> neuer Wert = 0,7 × voriger Wert + 0,3 × Messung, begrenzt auf 50–120% der eingestellten Kapazität

Eine Messung ist 48 Stunden gültig. Wechselt die Richtung oder fällt die Leistung länger als 60 s weg, beginnt die Messung neu.

---

## Sicherheit und Fail-safes

| Situation | Was RESS tut |
| --- | --- |
| SoC unbekannt, älter als 60 s oder **eingefroren** | nicht entladen (Standby) |
| Eingefrorener SoC | der SoC ändert sich nicht, während mehr als max(1 kWh, 4% der Kapazität) in die oder aus der Batterie ging. Laden bei 99–100% zählt nicht (Absorption). Meldung *SoC-Messung eingefroren* |
| Lademodus mit negativem Sollwert, Entlademodus mit positivem Sollwert, oder ein Sollwert, der keine Zahl ist | **sicherer Sollwert** an den GX + Meldung |
| Sollwert größer als das Anschlusslimit | begrenzt auf ± Anschlusslimit |
| Wechselrichtergrenze ungültig (nicht −1 und außerhalb 0–30000 W) | nicht geschrieben |
| MinSoC kleiner als 5, größer als 100 oder keine Zahl | **sicherer MinSoC** |
| Ersteinrichtung nicht abgeschlossen (ab Build 70) | Standby mit −50 W, kein Laden oder Entladen; Tasten und App-Befehle werden abgelehnt |
| Einstellungen fehlen, während DESS sicher aus ist | sicherer Sollwert und sicherer MinSoC |
| DESS geht an | Sollwert auf neutral, MinSoC auf DESS Minimum SoC |
| Ungültige Eingabe im Dashboard | nichts gespeichert, Meldung mit allen Fehlern |

### Hauptschalter RESS

![RESS ist aus](docs/readme/7b-ress-uit.png)

Ab Build 69 steht oben auf Tabblatt *0. Toegang* die Gruppe **0.0 HOOFDSCHAKELAAR RESS** mit *RESS AAN* (ein) und *RESS UIT* (aus). Der Stand bleibt nach einem Neustart erhalten (`ress_hoofdschakelaar.json`).

- **Aus**: RESS steuert, plant und lädt nichts mehr herunter. Netz-Sollwert, MinSoC, Lade- und Wechselrichterleistung und der DVCC-Ladestrom gehen einmal auf ihren normalen Wert zurück. RESS liest sie zurück und versucht es
  alle 15 Sekunden erneut, bis sie stimmen. Danach schreibt es nichts mehr, sodass du sie selbst am Cerbo ändern kannst. Ist Dynamic ESS an, lässt RESS alles stehen.
- **Victron** regelt die Batterie dann selbst (Eigenverbrauch bis *DESS Minimum SoC* oder Dynamic ESS). Intelligentes Laden und eine laufende Lernsitzung stoppen, und der Ladetimer der App startet nicht. Ein Auto, das schon über den Timer lädt, stoppt zur eingestellten Zeit.
- **Statistiken** messen weiter. Alle Seiten zeigen *RESS ist aus*, mit dem echten Stand von Dynamic ESS und den Zahlen von heute; die App bekommt denselben Stand.
- **Ein**: RESS holt die Preise, plant neu und steuert nach etwa 20 Sekunden wieder. Die Wahl für Dynamic ESS von vor dem Ausschalten kommt zurück.
- Ein- und Ausschalten geht nur in Node-RED, nicht im Dashboard oder in der App. Ist die Datei beschädigt, bleibt RESS sicherheitshalber aus, mit einer Meldung.
- Willst du Node-RED stoppen oder die Flows entfernen, schalte zuerst RESS aus und warte auf *losgelaten* (freigegeben). Eine Rückkehr zu Build 68 oder älter schaltet RESS wieder ein, denn diese Builds kennen den Schalter nicht.

---

## Ordner, Tabblätter und Import

### Ordner

| Ordner | Inhalt |
| --- | --- |
| `flows/aangepast/` | Die aktuellen einzelnen Tabblätter 0. Toegang, 1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0 und 9.0. Hier behalten die Gruppen ihren alten Platz; `tools/indeling.py` rückt sie in der Importdatei dichter zusammen. |
| `handleiding/` | Die Texte der Anleitung in fünf Sprachen, der Aufbau und das Feld. `python3 tools/handleiding.py` setzt sie in Tabblatt 5.0 und prüft sie. |
| `demo/` | Die Demo des Dashboards in einer HTML-Datei. Erstellt mit `node bouw.mjs` in `tools/demo/` (vorher einmalig `npm install`). |
| [`INSTALL.md`](INSTALL.de.md) | Anleitung zum Installieren, Aktualisieren und Entfernen, in fünf Sprachen (`INSTALL.md` ist Englisch, dazu `.nl`, `.de`, `.fr` und `.es`). Prüfen mit `python3 tools/installatie.py`. |
| `cerbo/` | Das Zugangsmodul für Node-RED auf dem Cerbo (nicht importieren: Das Dashboard installiert es, oder du kopierst es selbst; siehe [INSTALL.de.md](INSTALL.de.md#6-zugangsmodul-anmeldung-optional)). |
| `flows/RESS-Node_Red-Dashboard_…_buildN_JJJJ-MM-TT_HHMM.json` | Alle Tabblätter in einer Importdatei, mit Buildnummer, Datum und Uhrzeit des Builds (niederländische Zeit). Erstellt mit `python3 tools/alle-flows.py`. |
| `docs/readme/` | Die Bilder dieser README. |
| `vendor/` | Quellcode von `@victronenergy/node-red-contrib-victron` und `victron-vrm-api`, gepackt (`.tgz`), nur zum Nachschlagen. |

### Tabblätter

Die Namen der Tabblätter in Node-RED sind niederländisch.

| Tabblatt | Zweck |
| --- | --- |
| 0. Toegang | Hauptschalter RESS und die Schalter des Zugangs (Konten, PIN, Authenticator, Gäste), Notzugang |
| 1.0 DESS-RESS Zonnetijden en Verkoopprijs | Umschalten DESS/RESS, zentraler manueller Modus, Sonnenzeiten, Verkaufsplan an VRM, DESS Mode zurücklesen |
| 2.0 Prijzen, Blokken & Victron Uitsturing | EnergyZero-Preise, Blockberechnung, alle 15 s Sollwert, MinSoC und Grenzen an den GX, Kapazitätsmessung, Nachtverbrauch (2.7) und Solarleistung (2.8) messen, Einstellungsdatei |
| 3.0 Dashboard Statistieken | Seite Statistiken: VRM-Statistiken abrufen und anzeigen, Live-Netzleistung |
| 4.0 Dashboard 2.0 | Seiten Energiemanagement, RESS und Einstellungen (mit Spalte 5. Zugang), Sitzung im Seitenmenü |
| 5.0 Dashboard Taal & Vertaling | Sprachwahl NL/EN/DE/FR/ES, die Buildzeile im Seitenmenü, Blättern mit den Pfeiltasten, die Ersteinrichtung, Schnelleinrichtung, Backups und Importieren |
| 6.0 App-koppeling (MQTT) | Anbindung an die RESS-App über `robosoft/ress/*` |
| 7.0 Dashboard Laadpaal | Seite Ladestation, intelligentes Laden und der Ladetimer (`robosoft/evtimer/*`) |
| 8.0 Dashboard JK-BMS | Seite JK-BMS |
| 9.0 Accugezondheid | Seite Akkugesundheit: fortlaufende Messung und Lernsitzung |

### Import

Folge [INSTALL.de.md](INSTALL.de.md): [erste Installation](INSTALL.de.md#2-erste-installation), [ein bestehendes Dashboard aktualisieren](INSTALL.de.md#4-ein-bestehendes-ress-dashboard-aktualisieren)
oder [neben eigenen Flows](INSTALL.de.md#5-neben-eigenen-flows-oder-einem-eigenen-dashboard). Kurz gefasst:

- Die neueste `flows/RESS-Node_Red-Dashboard_…_buildN_….json` in einem Schritt importieren, nachdem die alten Tabblätter und Config-Nodes gelöscht sind. So bleiben die Link-Nodes zwischen den Tabblättern intakt.
- Nie *Import copy* wählen: Jeder Node bekommt dann eine andere ID.
- Importiert man doch einzelne Dateien aus `flows/aangepast/`, dann 2.0, 1.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 3.0, 0. Toegang und die Link-Nodes "Naar Flow …" prüfen.

### App-Anbindung (6.0)

- **An die App (retained, bei einer Änderung und mindestens alle 5 Minuten):** `robosoft/ress/status`, `schema`, `analyse`, `meldingen` und `instellingen`.
- **Von der App:** `robosoft/ress/cmd`. Befehle laufen über dieselben Link-Nodes wie die Dashboard-Schaltflächen.
- **Einstellungen aus der App** laufen durch eine Kopie der Formularfunktionen von 4.0, mit denselben Prüfungen; das Ergebnis geht an `robosoft/ress/antwoord`.
  Seit Build 44 sind auch `nachtverbruikKw` und `standaardDuur` (manueller Modus) aus der App
  einstellbar.
- **Geräte (Build 64):** `robosoft/ress/status` enthält `apparaten`, dieselbe Liste wie bei Aktiver Modus (`id`, `soort`, `naam`, `stand`, `vermogenW`, `tekst`, `sub`). `laadDoelZonderOntladen` steht nicht mehr in den Einstellungen; eine ältere App, die ihn sendet, wird ignoriert. Die Anzeige in der App braucht ein App-Update.
- **Build 77:** `robosoft/ress/status` enthält `build`, die Nummer des laufenden RESS-Builds. `minBlok`, `maxOntlaadKwartieren` und `maxLaadKwartieren` stehen nicht mehr in den Einstellungen; eine App, die sie sendet, wird ignoriert. `accugezondheid` enthält `omvormers`, den Wirkungsgrad pro Monat.
- **Plan:** pro Viertelstunde `kwh` = erwartete Energie auf der Netzseite (seit Build 54), `soc` = Ziel-SoC, `gemeten` (gemessen) und `prognose` für die Batterielinie.
- **Sonne im Plan (Build 65):** jede Viertelstunde hat auch `zon` = erwarteter Solarertrag in kWh; `null`, wenn es für diese Viertelstunde keine Prognose gibt.
- **Neu in Build 68**, für App-Versionen, die es anzeigen: `robosoft/ress/laden` (intelligentes Laden, mit Befehlen), `statistieken/history` (jeder Tag auf Anfrage), `statistieken/verwachting` (Prognose),
  `zonAccu` im Schema, `accugezondheid` (mit Befehlen) und `verversen` (mit Befehlen). Jeder Befehl bekommt eine Antwort mit dem Grund, wenn etwas nicht geht. Alle Nachrichten stehen in
  [`docs/app-koppeling.md`](docs/app-koppeling.md) (auf Niederländisch).
- **Neu in Build 69:** `status` enthält den Hauptschalter, die letzte Messung, den echten Stand von Dynamic ESS und die Lernsitzung; `schema` enthält `voorlopig` (nach dem letzten bekannten Preis). Die App meldet die offene Seite auf `robosoft/ress/app/open`;
  das Tempo folgt [6.7 Aktualisierung](#67-aktualisierung). `robosoft/ress/verversen` ist entfallen. Ist RESS aus oder läuft eine Lernsitzung, bekommt ein Befehl die Antwort `uit` oder `leersessie`.
- **Neu in Build 73:** `statistieken/kosten` (Beträge), Backups und die SD-Karte über `installatie/cmd` (erstellen, Liste, wiederherstellen, kopieren, löschen, abmelden) und `sdKaart` in `status`. RESS führt `robosoft/evtimer/set` jetzt selbst aus; Topics und Felder sind gleich geblieben.
  Auch bei `module` und `bewaar` muss die App Name und PIN eines Administrators mitsenden, außer solange es noch keinen Administrator gibt.
- **Neu in Build 74:** `prijzen` in `status` (was fehlt und warum), `volLaden` in den Einstellungen mit dem Befehl `volladen`, `ev` und `laadpaal` in `statistieken/verwachting` und das Logbuch über `installatie/cmd` (`logDagen`, `logDag`).
- **Neu in Build 75:** die Befehle `formules` und `herstel`, `formulesVanaf`, `herstel` und die Schalter in den Einstellungen, `redenen` und `doorladen` bei der Ladestation, `autoLaden` pro Viertelstunde im Zeitplan und die Ladekurve über `statistieken/laden`. Siehe [docs/app-koppeling.md](docs/app-koppeling.md).
- **Neu in Build 76:** `accounts/herstel` (PIN vergessen und erste Anmeldung), `vergeten` in `accounts/lijst`, `instellen` bei der Anmeldung, drei neue Befehle für Konten und `laag` in der Planung von Intelligentes Laden. Siehe [docs/app-koppeling.md](docs/app-koppeling.md).
- **Neu in Build 78:** `versie` in `status` (Pre-release 1.0.0), `robosoft/ress/apparaten` (externe Geräte, in der App nur für einen Administrator), Akkustand und Daten des Autos in `robosoft/ress/laden` mit vier Befehlen, `zonMaxKwh` und `zonnebonusMax`, `planMorgen` in der Prognose und die Speicherprognose in `sdKaart`. Siehe [docs/app-koppeling.md](docs/app-koppeling.md).
- **Neu in Build 80:** `robosoft/ress/waarschuwingen` (der Akku folgt dem Plan nicht, mit Beginn und Ende) und `robosoft/ress/verloop` (ein Tag geplant neben tatsächlich, auf Anfrage). Siehe [docs/app-koppeling.md](docs/app-koppeling.md).
- **Neu in Build 81:** `wisselVoordeel` in den Einstellungen und `laadvermogen` in `robosoft/ress/status`. Siehe [docs/app-koppeling.md](docs/app-koppeling.md).
- **Kontenverwaltung (Build 53):** `robosoft/ress/accounts/lijst`, `opdracht`, `antwoord` und `robosoft/ress/toegang/gast`, siehe [7.5](#75-konten-aus-der-app).
- Das Tabblatt wird mit `tools/app-koppeling/bouw.py` aufgebaut. Ändert man eine Formularfunktion in 4.0, dann
  `python3 tools/app-koppeling/bouw.py` und danach `python3 tools/alle-flows.py` ausführen.

### Nicht in diesem Repository

Der VRM-Token, die Einstellungsdatei `ess_dashboard_instellingen.json` und die Zugangsdatei `ress-toegang.json` vom Cerbo (enthalten sensible Daten).

## Lizenz

RESS steht unter der [MIT-Lizenz](LICENSE). Die Nutzung erfolgt auf eigene Gefahr: RESS steuert deine Wechselrichter und kommt ohne jede Garantie. Software von anderen in diesem Repository: siehe [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md). RESS ist kein Produkt von Victron Energy.
