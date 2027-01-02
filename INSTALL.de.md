# RESS-Dashboard installieren und aktualisieren

[English](INSTALL.md) · [Nederlands](INSTALL.nl.md) · **Deutsch** · [Français](INSTALL.fr.md) · [Español](INSTALL.es.md)

Gilt für <!--versie-->Pre-release 1.0.0<!--/versie--> · Build <!--build-->81<!--/build-->. Was jeder Bildschirm und jedes Feld macht, steht in der [README](README.de.md).

| Deine Situation | Beginne bei |
| --- | --- |
| Noch kein RESS-Dashboard | [1. Vorbereiten](#1-vorbereiten), danach [2](#2-erste-installation) und [3](#3-erste-einstellungen) |
| Du hast schon ein RESS-Dashboard und willst den neuesten Build | [4. Ein bestehendes RESS-Dashboard aktualisieren](#4-ein-bestehendes-ress-dashboard-aktualisieren) |
| Du hast schon eigene Flows oder ein eigenes Dashboard in Node-RED | lies zuerst [5. Neben eigenen Flows oder einem eigenen Dashboard](#5-neben-eigenen-flows-oder-einem-eigenen-dashboard) |
| Du willst dich mit Konten und einer PIN anmelden | [6. Zugangsmodul](#6-zugangsmodul-anmeldung-optional) |
| Du möchtest das Dashboard oder die App auch unterwegs nutzen | [9. Unterwegs über ein VPN](#9-unterwegs-über-ein-vpn-optional) |

> **Achtung: RESS steuert deine Wechselrichter.** Nach dem ersten Deploy steht die Batterie auf Standby (−50 W, kein Laden oder Entladen durch RESS). Erst wenn die Ersteinrichtung im Dashboard fertig ist,
> folgt RESS dem Plan. Mach Kapitel 2 und 3 direkt hintereinander und nimm dir etwa eine Stunde Zeit.

## 1. Vorbereiten

**Was du brauchst**

- Ein funktionierendes Victron-ESS-System: Multi(Plus) oder Quattro mit dem ESS-Assistenten, eine Batterie mit SoC-Messung und ein GX, das **Venus OS Large** unterstützt
  (Cerbo GX, Cerbo-S GX, Ekrano GX, Venus GX, Octo GX, MultiPlus-II GX oder EasySolar-II GX). Das Color Control GX kann das nicht.
- Internet am GX und einen Computer im selben Netzwerk. Ein Handy ist für Node-RED unpraktisch.
- Einen Vertrag mit Viertelstunden- oder Stundenpreisen. Standardmäßig holt RESS die niederländischen Preise bei EnergyZero ab (kein Konto nötig). Wohnst du woanders,
  richte eine andere Preisquelle ein, siehe [6.5 APIs](README.de.md#65-apis).

**Am GX** (die Menünamen können je nach Version von Venus OS leicht abweichen)

1. *Settings > General > Firmware > Online updates*: *Image type* auf **Large** stellen und das Update installieren. Das GX startet neu.
2. *Settings > Integrations*, Abschnitt *Venus OS Large*: **Node-RED** einschalten. Siehst du ihn nicht, stelle *Access level* auf *User & Installer*.
3. *Settings > System setup > ESS*: **Optimized without BatteryLife** wählen. Bei *Keep batteries charged* kann RESS nicht richtig steuern.
4. *Settings > Integrations > MQTT Access* (ältere Versionen: *Services > MQTT*): **einschalten**. RESS erkennt damit deine Wechselrichter, und du brauchst es für eine Ladestation, JK-BMS und die App.
5. Prüfe, ob die Zeitzone des GX stimmt.

**Das Node-RED-Paket**

1. Öffne `https://<IP-Adresse des GX>:1881`. Akzeptiere die Zertifikatswarnung. Benutzer `admin`, mit dem Passwort des GX.
2. Menü ☰ > *Manage palette* > *Install*: suche **`@flowfuse/node-red-dashboard`** und installiere es (1.39.0 oder neuer). Das kann auf einem GX einige Minuten dauern.
   Das alte `node-red-dashboard` ist etwas anderes. Die Victron-Nodes sind in Venus OS Large schon enthalten.

## 2. Erste Installation

1. Lade die neueste Datei `RESS-Node_Red-Dashboard_…_buildN_….json` aus dem Ordner [`flows/`](flows/) herunter. Ändere nichts an der Datei.
2. Hast du schon Flows, dann mach zuerst ein Backup: Menü ☰ > *Export* > *all flows* > *Download*. Lies auch [Kapitel 5](#5-neben-eigenen-flows-oder-einem-eigenen-dashboard).
3. Menü ☰ > *Import* > *select a file to import*, die Datei auswählen und auf **Import** klicken. Du bekommst zehn Tabblätter, von *0. Toegang* bis *9.0 Accugezondheid* (die Namen sind niederländisch).
4. Erscheint die Frage *Some of the nodes you are importing already exist*, wähle **View nodes…** und danach **Import selected**, ohne etwas an den Häkchen zu
   ändern. Wähle nie *Import copy*: Dann bekommt alles eine andere ID, und unter anderem die Anleitung und die Rechte für Gäste funktionieren nicht mehr.
5. Klicke auf **Deploy**. Die Batterie steht jetzt auf Standby, bis du Schritt 9 abgeschlossen hast.
6. Öffne das Dashboard: `https://<IP-Adresse des GX>:1881/dashboard`. Wähle unten im Seitenmenü deine Sprache.
7. Das Dashboard öffnet das Fenster **Ersteinrichtung**. Schritt 1, *Zugangsmodul*: Klicke auf **Über das Dashboard installieren** und schalte danach Node-RED am GX einmal aus und wieder ein. Das Fenster geht von selbst weiter.
   Klappt es nicht, klicke auf *Selbst über SSH* und folge den Schritten auf dem Bildschirm.
8. Schritt 2, *Administrator*: Gib einen Namen ein und wähle selbst eine PIN von 4 bis 8 Ziffern. Es gibt keine Standard-PIN. Ab jetzt meldest du dich damit an.
   Hast du ein Backup von einem anderen Cerbo, klicke auf einem der drei Bildschirme auf *Ein Backup importieren*: Dann wird alles auf einmal ausgefüllt. Wählst du es schon bei Schritt 1, öffnet RESS es, sobald das Modul läuft.
   Gib die PIN ein, mit der das Backup erstellt wurde, sieh dir die Unterschiede an und klicke auf *Fortfahren*.
   Findet RESS selbst Backups auf dem Cerbo, einer SD-Karte oder einem USB-Stick, fragt es, ob du eines wiederherstellen möchtest. Nach der Anmeldung fragt es auch, ob dein Verlauf von der SD-Karte zurückgeholt werden soll. Möchtest du das nicht, klicke auf *Nein, neu einrichten*.
9. Schritt 3, *Wechselrichter und Anschluss*: RESS sucht deine Wechselrichter. Prüfe den Typ, trage Sicherungen und Batterie ein, sieh dir den Vorschlag an und klicke auf **Speichern und starten**. Die anderen Seiten öffnen sich.

Zeigen die Victron-Nodes *no config*? Ziehe einen Victron-Node aus der Palette auf ein Tabblatt, lösche ihn wieder und klicke auf *Deploy*.

## 3. Erste Einstellungen

Gehe zu **Einstellungen**. Jede Spalte hat eine eigene Schaltfläche *Speichern*. Klicke auf die Überschrift eines Abschnitts, um ihn zu öffnen. Anschlussgrenze, Leistungen und Batteriekapazität hat die Ersteinrichtung schon ausgefüllt; änderst du später etwas an deinen Wechselrichtern, klicke in Spalte 1 auf **Schnelleinrichtung**. Geh das hier durch:

| Spalte | Was du einträgst | Standard |
| --- | --- | --- |
| 1. Wechselrichter-Leistung und SoC | **Netzanschlussgrenze Bezug**: die Leistung deines Netzanschlusses. 3 × 25 A sind etwa 17 kW, 1 × 35 A etwa 8 kW | 13,75 kW |
| 1. Wechselrichter-Leistung und SoC | **Laden und Entladen, Tag und Nacht**: nicht höher, als deine Wechselrichter und Batterie vertragen. Entladen trägst du als negative Zahl ein | Tag 13500 W, Nacht 6000 W |
| 1. Wechselrichter-Leistung und SoC | **Entladen Minimum-SoC**: bis hierhin wird aus der Batterie verkauft | 35% |
| 2. Zyklusmargen und Tarifformeln | **Energiesteuer, MwSt., Aufschläge**: aus deinem eigenen Vertrag. Nach *Speichern* bekommst du eine Meldung mit vorgeschlagenen Formeln; trage sie in die Formelfelder ein und speichere noch einmal. Der Standard gilt für 2027: Energiesteuer 0,1065 € pro kWh inklusive MwSt. und keine Erstattung von Energiesteuer oder MwSt. auf die Einspeisung. | Niederlande, 2027, Aufschlag 0,02 € |
| 2. Zyklusmargen und Tarifformeln | **Formeln ab einem Datum** (geht auch später): Weißt du, dass sich deine Tarife ändern, trage das Datum und die neuen Formeln vorab ein | leer |
| 2. Zyklusmargen und Tarifformeln | **Maximaler Solarbonus pro Jahr** (kann warten): bis zu wie vielen kWh Einspeisung pro Jahr dein Anbieter den Solarbonus zahlt | leer, kein Maximum |
| 3. Standort und VRM | **Adresse** > *GPS-Standort suchen*, für die Sonnenzeiten | Groningen (NL) |
| 3. Standort und VRM | **VRM-Standort-ID und Token** (geht auch später): für Statistiken und den Verkaufsplan in VRM. Die Nummer steht in der Adresse deiner Anlage in VRM; einen Token erstellst du in VRM unter *Preferences > Integrations > Access tokens* | leer |
| 4. Batterie und Sicherheit | **Batteriekapazität** (mindestens 1 kWh) und **Maximaler SoC beim Laden** | 32 kWh, 100% |
| 4. Batterie und Sicherheit | **Wöchentlich voll laden** (geht auch später): an, mit einem bevorzugten Tag, wenn dein Akku regelmäßig ganz voll werden muss, um die Zellen auszugleichen | aus |
| 4. Batterie und Sicherheit | **Auto nach 100% weiterladen** (geht auch später): wie lange das Auto nach 100% weiterladen darf, um seine Zellen auszugleichen | 60 Minuten |
| 6. APIs | **Solarprognose** (geht auch später): kostenloser Schlüssel von [meteoserver.nl](https://meteoserver.nl) (für die Niederlande), deine Module pro Ausrichtung und *Solarprognose abrufen* an | aus |
| 9. Externe Geräte | Nichts, das ist optional. Hast du eine Wärmepumpe, Lüftung oder einen Sensor, der über MQTT meldet, oder einen OBD2-Dongle im Auto, koppelst du ihn hier, siehe [6.8 Externe Geräte](README.de.md#68-externe-geräte) | leer |

Schalte bei *Energiemanagement* den **Solarbonus** aus, wenn dein Vertrag keinen Solarbonus hat. Lass **Dynamic ESS** aus, wenn RESS steuern soll.

**Fertig? Prüfe das:**

1. Spalte 4, Abschnitt *GX-Grenzen*, zeigt bei *ESS-Modus auf dem GX* den Text *OK: Optimized ohne BatteryLife*.
2. *Energiemanagement* zeigt deinen eigenen SoC, die Netzleistung und die Wechselrichter.
3. *RESS* zeigt die Preise von heute und einen Plan.
4. Es gibt keine roten Meldungen. *Verkaufsplan nicht an VRM gesendet* ist normal, solange Standort-ID und Token leer sind.
5. Innerhalb einer Minute nach der Ersteinrichtung folgt RESS dem Plan. Prüfe beim ersten Lade- und Entladeblock, ob die Leistung zu deinen Angaben passt.

Das Dashboard funktioniert jetzt. Seiten von Geräten, die du nicht hast (Ladestation, JK-BMS), bleiben leer. Alles stoppen geht jederzeit: Node-RED, Tabblatt *0. Toegang*,
**RESS UIT** (aus). Victron regelt die Batterie dann selbst.

**Ladestation, JK-BMS und App**

- **Ladestation** (Victron EV Charging Station) und **JK-BMS** (über CAN-Bus oder dbus-serialbattery) erscheinen von selbst, wenn sie mit dem GX verbunden sind und MQTT an ist.
  Der Ladetimer steckt in Tabblatt *7.0*; ein separater Flow ist nicht mehr nötig.
- **App**: MQTT am GX reicht; Tabblatt *6.0* erledigt den Rest.

## 4. Ein bestehendes RESS-Dashboard aktualisieren

**Das bleibt erhalten**, denn es steht in Dateien auf dem GX und nicht in den Flows: alle Einstellungen, der VRM-Token und die Schlüssel, Konten und PINs, Statistiken,
Messungen der Akkugesundheit und der Stand von *RESS AAN/UIT* (an/aus). Du musst nichts neu eintragen.

Wähle einen Moment ohne Lade- oder Entladeblock und ohne Lernsitzung. Bis du auf *Deploy* klickst, läuft der alte Build einfach weiter.

1. Lies in der README unter [Letzte Änderungen](README.de.md#letzte-änderungen), was seit deinem Build neu ist. Deine Buildnummer steht unten im Seitenmenü.
2. Mach ein Backup: Menü ☰ > *Export* > *all flows* > *Download*.
3. Lösche die alten RESS-Tabblätter: auf Tabblatt *0. Toegang* klicken, Umschalt gedrückt halten, auf *9.0 Accugezondheid* klicken und Entf drücken. Eigene Tabblätter bleiben stehen.
4. Lösche die alten Config-Nodes: Menü ☰ > *Configuration nodes*, einen anklicken, Strg+A (Mac: Cmd+A) und danach Entf drücken.
   **Hast du eigene Flows, dann mach das nicht**, sondern folge [Kapitel 5](#5-neben-eigenen-flows-oder-einem-eigenen-dashboard).
5. Importiere die neue Datei: Menü ☰ > *Import* > *select a file to import* > **Import**. Erscheint die Frage *already exist*, klicke auf *Cancel* und wiederhole Schritt 3 und 4.
   Mit *Import copy* sind alle Tabblätter doppelt vorhanden und zwei RESS steuern gleichzeitig.
6. Klicke auf **Deploy**.
7. Lade das Dashboard in jedem offenen Browser neu (Strg+F5) und prüfe unten im Seitenmenü die neue Buildnummer. Geh danach die fünf Prüfungen aus Kapitel 3 durch.

| Du kommst von | Beachte |
| --- | --- |
| Build 80 | Deine Einstellungen bleiben und das Zugangsmodul bleibt 1.5.1. Neues Feld: **Startzeit wechseln ab** (*Einstellungen* > 2). Es steht von selbst auf 0,02 €; du musst nichts ausfüllen. Die Planung rechnet mit der erreichten Ladeleistung, sobald in den letzten 7 Tagen mindestens 3 Ladeviertelstunden gemessen wurden |
| Build 79 | Deine Einstellungen bleiben, du musst nichts ausfüllen und das Zugangsmodul bleibt 1.5.1. Lädt oder entlädt die Batterie gerade nach Plan, dann warte, bis der Block fertig ist. Unter dem Balken auf der Seite *RESS* steht jetzt die Schaltfläche **Ablauf**. Der Vergleich beginnt mit der ersten vollen Viertelstunde nach dem Aktualisieren; davor siehst du nur die Messung |
| Build 78 | **Build 79 kannst du überspringen**: Importiere direkt diesen Build |
| Build 78 | Deine Einstellungen bleiben und du musst nichts ausfüllen. Lädt die Batterie gerade nach Plan, dann warte, bis der Block fertig ist. Es gibt ein neues Zugangsmodul, 1.5.1, nur für den neuen Namen der Backups: Klicke im Fenster *Neues Zugangsmodul* auf **Über das Dashboard installieren** und schalte Node-RED danach am GX einmal aus und wieder ein. *Später* geht auch. Backups mit dem alten Namen bleiben in der Liste und bleiben nutzbar |
| Build 77 | **Build 78 kannst du überspringen**: Importiere direkt diesen Build |
| Build 77 | Deine Einstellungen bleiben. Es gibt ein neues Zugangsmodul, 1.5.1. Das Dashboard öffnet von selbst *Einstellungen* mit dem Fenster *Neues Zugangsmodul*: Klicke auf **Über das Dashboard installieren** und schalte Node-RED danach am GX einmal aus und wieder ein. Du kannst auch *Später* wählen: Nur der Akkustand aus dem Auto und die neuen Aufbewahrungsregeln für die SD-Karte funktionieren dann noch nicht |
| Build 77 | *Einstellungen* sieht anders aus: Jeder Abschnitt öffnet sich mit einem Klick auf die Überschrift. *GX-Grenzen* und *ESS-Modus auf dem GX* stehen jetzt in Spalte 4. *Zurückblicken bis* heißt jetzt *Aufbewahren auf dem Cerbo*, und die Aufbewahrung des Logbuchs heißt *Aufbewahren auf der SD-Karte* und gilt jetzt für alles auf der Karte |
| Build 77 | Bekommst du einen Solarbonus bis zu einem Maximum pro Jahr, trage es unter *Einstellungen* > 2 > *Maximaler Solarbonus pro Jahr* ein. Prüfe auch, ob deine Einspeiseformeln für 2027 noch MwSt. oder Energiesteuer enthalten; RESS ändert deine Formeln nicht selbst |
| Build 76 | Prüfe zuerst unter *Einstellungen* > 4, ob **Batteriekapazität** eingetragen ist (mindestens 1 kWh). Steht dort 0, erstellt RESS keinen Plan und die Batterie bleibt im Standby, bis du die Größe deiner Batterie einträgst; du bekommst dazu eine Meldung. Drei Felder in Spalte 2 sind weg, weil sie keine Wirkung mehr hatten. Sonst musst du nichts tun: Deine Einstellungen bleiben. Es gibt aber ein neues Zugangsmodul, siehe die Zeile oben |
| Build 75 | Es gibt ein neues Zugangsmodul, 1.5.1, für *PIN vergessen?*. Das Dashboard öffnet von selbst *Einstellungen* mit dem Pop-up *Neues Zugangsmodul*: Klicke auf **Über das Dashboard installieren** und schalte Node-RED danach auf dem GX einmal aus und wieder ein. Danach melden sich alle neu an; RESS fragt nach Geburtsdatum und Sicherheitsfrage. Das geht auch *Später*. Mit dem alten Modul funktioniert alles wie bisher. Intelligentes Laden lädt jetzt ohne Unterbrechung, mit 6 A in den teuersten Viertelstunden, und die Ladestation geht nach dem Laden auf *Aus* zurück. Deine Einstellungen bleiben erhalten |
| Build 74 | Deine Einstellungen bleiben. Neu sind *Weiterladen ab SoC* (100%), *Auto nach 100% weiterladen* (60 Minuten) und zwei Schalter für das automatische Anpassen (ein). Das Zugangsmodul geht auf 1.5.1, siehe die Zeile unten |
| Build 73 | **Build 74 kannst du überspringen.** RESS ändert beim Importieren und nach einem Neustart nie mehr einen Wert, den du eingetragen hast. Erstelle vor dem Löschen der Tabblätter ein Backup (*Einstellungen > 7. Daten* > **Backup**) und prüfe danach einmal, ob alle Werte in *Einstellungen* stimmen, vor allem das Anschlusslimit, die Leistungen, die Batteriekapazität und die Formeln. Build 73 konnte bei einem langsamen Start Standardwerte eintragen; stehen sie noch da, trage deine eigenen Werte wieder ein |
| Build 73 | Gelten schon Formeln für 2027, obwohl es noch 2026 ist? Setze deine Formeln für 2026 in die normalen Felder (*Einstellungen* > Spalte 2) und die für 2027 unter *Formeln ab einem Datum*, mit dem 1. Januar 2027. Danach berechnest du mit *Beträge in Statistiken korrigieren* die Tage neu, die mit falschen Formeln berechnet wurden |
| Build 73 | Du musst nichts ausfüllen. Importiere in einem Moment, in dem Akku und Auto nicht laden. Die Preise für heute und morgen holt RESS nach dem ersten Start sofort, auch spät am Abend. Ab dann bleiben sie erhalten, wenn Node-RED neu startet |
| Build 73 | Es gibt ein neues Zugangsmodul, 1.5.1. Mit dem alten (1.2.8) funktionieren Backups, Importieren und die Kopie auf der SD-Karte weiter; nur das Logbuch und die Ladekurven des Autos kommen dann nicht auf die Karte. Das Dashboard öffnet von selbst *Einstellungen* mit dem Fenster *Neues Zugangsmodul*: Klicke auf **Über das Dashboard installieren** und schalte Node-RED danach am GX einmal aus und wieder ein |
| Build 73 | *Wöchentlich voll laden* ist aus. Soll der Akku jede Woche ausgleichen, schalte es unter *Einstellungen* > Spalte 4 ein und wähle einen bevorzugten Tag |
| Build 72 | **Hast du das Tabblatt *Victron custom laadplanner*, dann lösche es nach dem Import.** RESS führt den Ladetimer jetzt selbst aus; ein laufender Timer geht weiter. Solange das alte Tabblatt da ist, macht RESS nichts mit dem Timer, und die Seite *Ladestation* sagt das |
| Build 72 | Es gibt ein neues Zugangsmodul, 1.5.1. Das Dashboard öffnet von selbst *Einstellungen* mit dem Fenster *Neues Zugangsmodul*: Klicke auf **Über das Dashboard installieren** und schalte Node-RED danach am GX einmal aus und wieder ein. Ohne das kannst du kein Backup erstellen, wiederherstellen oder importieren; alles andere funktioniert weiter. Benutzt du kein Zugangsmodul, musst du nichts tun |
| Build 72 | *Statistiken* zeigt jetzt Beträge. Für frühere Tage holt RESS die Preise selbst und rechnet mit deinen heutigen Formeln; das beginnt einige Minuten nach dem Start. Klappt es für einen Tag nicht, siehst du nur kWh |
| Build 72 | **Um den 1. Januar 2027:** Deine eigenen Formeln ändern sich nicht von selbst. Entfällt für dich die Erstattung der Energiesteuer auf die Einspeisung, nimm sie aus beiden Verkaufsformeln (*Einstellungen* > Spalte 2) und prüfe den Betrag der Energiesteuer |
| Build 71 | Siehe die Zeilen darüber |
| Build 70 | Aktualisiere auch das Zugangsmodul, siehe die Zeilen darüber. Sonst musst du nichts einstellen. Ein Ladeplan, der noch nicht mit *Timer starten* gestartet wurde, verfällt; ein laufender Timer oder eine laufende Ladesitzung geht einfach weiter. Aktualisiere jeden offenen Browser mit Strg+F5 |
| Build 69 oder älter | Aktualisiere das Zugangsmodul auf Version 1.5.1: *Einstellungen > 5. Zugang* > *Modul auf 1.5.1 aktualisieren*, und schalte Node-RED danach am GX einmal aus und wieder ein. Ohne das kannst du kein Backup erstellen oder importieren. Das Fenster *Ersteinrichtung* erscheint nicht: Deine Einstellungen gelten einfach weiter. *Automatisch anpassen* des Systemwirkungsgrads ist aus |
| Build 68 oder älter | Es gibt jetzt einen Hauptschalter *RESS AAN/UIT* (an/aus) auf Tabblatt *0. Toegang*. Nach dem Update ist er an |
| Build 62 oder älter | Benutzt du das Zugangsmodul, dann aktualisiere es auch auf Version 1.5.1, siehe [Kapitel 6](#6-zugangsmodul-anmeldung-optional) |
| Build 60 oder älter | Der Plan läuft jetzt über Tage hinweg weiter. *Minimale Blockdifferenz* und die maximale Zahl der Viertelstunden pro Zyklus gibt es nicht mehr |

Neue Felder bekommen automatisch einen Standardwert. Prüfe nach dem Update unter *Einstellungen*, ob er zu dir passt.

**Zurück zum vorigen Build:** mach Schritt 3 bis 7 mit der vorigen `RESS-Node_Red-Dashboard`-Datei. Du findest sie im Verlauf des Ordners `flows/`, oder nimm
dein Backup, wenn du keine eigenen Flows hast. Build 68 oder älter schaltet RESS immer ein. Bis einschließlich Build 77 heißt die Flow-Datei `alle-flows_buildN_….json`.

**Nach einem Update von Venus OS** bleiben Flows, Pakete und Einstellungen erhalten. Nur das Root-Passwort wird zurückgesetzt; das brauchst du nur für SSH.

## 5. Neben eigenen Flows oder einem eigenen Dashboard

RESS kann neben deinen eigenen Flows laufen. Mach immer zuerst ein Backup.

- **Eigene Flows, die dasselbe steuern, müssen aus sein:** der Netz-Sollwert, der Minimum-SoC, Lade- und Wechselrichtergrenzen, Dynamic ESS und die Ladestation. Sonst arbeiten sie gegeneinander.
- **Eigenes Dashboard 2.0** (`@flowfuse/node-red-dashboard`): Die Seiten von RESS kommen in dasselbe Seitenmenü wie deine eigenen Seiten. Adresse und Name deines eigenen Dashboards bleiben.
- **Altes Dashboard** (`node-red-dashboard`, Adresse `/ui`): Das läuft einfach daneben weiter.

**Das erste Mal:** folge Kapitel 2. Weil du schon Victron-Nodes hast, kommt die Frage *already exist*. Wähle **View nodes…** und **Import selected** und lass die Häkchen, wie sie sind.

**Aktualisieren:** lösche in Schritt 4 von Kapitel 4 nur die Config-Nodes von RESS. Klicke sie mit gedrückter Strg-Taste an und drücke Entf:

- die Seiten Energiebeheer, Statistieken, RESS, Laadpaal, JK-BMS, Accugezondheid und Instellingen sowie die Gruppen, die dazugehören;
- das Theme *Victron ESS Thema* und den MQTT-Broker *Cerbo (localhost) app-koppeling*;
- das Dashboard *Victron ESS Dashboard*, nur wenn keine eigenen Seiten dazugehören.

Lass *Victron Energy Client* und alles Eigene stehen. Wähle danach beim Importieren **View nodes…** und **Import selected**.

## 6. Zugangsmodul (Anmeldung, optional)

Ohne dieses Modul funktioniert das Dashboard ohne Anmeldung für alle in deinem Netzwerk. Mit dem Modul meldest du dich an als Administrator (alles), Benutzer (bedienen, keine Einstellungen) oder
Gast (nur ansehen). Das GX prüft das selbst, nicht nur der Browser. Die neueste Version ist **1.5.1**, für jeden Build ab 63.

**Über das Dashboard** (ab Build 70, ohne Root-Passwort): *Einstellungen > 5. Zugang* > **Modul installieren** oder **Modul auf 1.5.1 aktualisieren** > *Über das Dashboard installieren*. RESS sichert zuerst
vorhandene Dateien. Schalte Node-RED am GX danach einmal aus und wieder ein. Bei einer neuen Installation ist das Schritt 1 des Fensters. Den Rest dieses Kapitels brauchst du nur, wenn das nicht klappt oder du es selbst machen willst. Die Schaltfläche installiert zwei Dateien: das Modul und die Datei für QR-Codes. Fehlt später nur die letzte, erscheint die Schaltfläche **QR-Datei installieren**.

**Selbst machen: zuerst Zugang mit SSH.** Folge [Victron: root access](https://www.victronenergy.com/live/ccgx:root_access), um ein Root-Passwort zu erstellen und *SSH on LAN* einzuschalten.

**Installieren**

1. Kopiere beide Dateien aus dem Ordner [`cerbo/`](cerbo/) auf das GX:

   ```sh
   scp cerbo/ress-toegang.js cerbo/ress-toegang-qrcode.js root@<IP-Adresse>:/data/home/nodered/.node-red/
   ```

2. Öffne (oder erstelle) auf dem GX `/data/home/nodered/.node-red/settings-user.js` und trage das Modul ein. Steht schon etwas darin, lass es stehen und füge nur die Zeile mit `require` hinzu.
   Stehen dort schon `dashboard` oder `functionGlobalContext`, musst du sie zusammenführen.

   ```js
   module.exports = {
       ...require('./ress-toegang.js'),
   };
   ```

3. Starte Node-RED neu: `svc -t /service/node-red-venus`, oder schalte Node-RED am GX aus und wieder ein.
4. Steht bei *Einstellungen > 5. Zugang* nicht mehr *Das Zugangsmodul ist auf dem Cerbo nicht installiert*, dann funktioniert es. Solange der Zugang aus ist, ändert sich sonst nichts.

**In Betrieb nehmen** (nach dem Fenster *Ersteinrichtung* sind Schritt 1, 3 und 4 schon erledigt)

1. *Einstellungen > 5. Zugang > Konten*: lege mindestens einen Administrator an, mit einer PIN von 4 bis 8 Ziffern.
2. Optional: *Authenticator bearbeiten* > *Neu*, scanne den QR-Code mit Google oder Microsoft Authenticator und bestätige mit *Koppeln*. Schalte danach *Authenticator einschalten* an.
3. Node-RED, Tabblatt *0. Toegang*: klicke auf **Toegang AAN** (Zugang an). Das geht erst, wenn es einen aktiven Administrator gibt.
4. Schalte in *5. Zugang* **PIN abfragen** an.

**Aktualisieren:** mit der Schaltfläche in *5. Zugang*, oder kopiere `ress-toegang.js` erneut und starte Node-RED neu. Konten und Codes bleiben erhalten; wer angemeldet war, muss sich neu anmelden.

**PIN vergessen** (ab Zugangsmodul 1.4.0). Versuche es in dieser Reihenfolge:

1. *PIN vergessen?* auf dem Anmeldebildschirm, mit deinem Geburtsdatum und deiner Sicherheitsfrage. Ein Administrator kann das nur, wenn der Authenticator an ist.
2. *Ich weiß es nicht mehr*: Ein Administrator erstellt dann eine vorläufige PIN für dich.
3. Über Node-RED, zum Beispiel wenn der einzige Administrator die PIN vergessen hat. Klicke auf dem Tabblatt *0. Toegang* auf **Toegang UIT** (Zugang aus). Öffne das Dashboard, gehe zu *Einstellungen > 5. Zugang > Konten*, klicke auf ✎ hinter deinem Konto, gib zweimal eine neue PIN ein und klicke auf *Speichern*.
   Klicke danach in Node-RED sofort auf **Toegang AAN** (Zugang an): Solange der Zugang aus ist, kann jeder in deinem Netzwerk das Dashboard bedienen.

**Notzugang:** Node-RED, Tabblatt *0. Toegang*, **Toegang UIT** (Zugang aus). Klappt das nicht, entferne die Zeile mit `require` aus `settings-user.js` und starte Node-RED neu.
Alles löschen: `ress-toegang.json` löschen und neu starten. Mehr zur Anmeldung steht unter [7. Zugang](README.de.md#7-zugang).

**Demo auf dem Startbildschirm** (optional): Kopiere auch `demo/ress-dashboard-demo_Pre-release-1.0.0_build81_2027-01-01_1649.html` in denselben Ordner auf dem GX und nenne sie dort `ress-dashboard-demo.html`, also ohne Buildnummer. Ohne diese Datei fehlt der Link. Die Demo zeigt nur erfundene Daten und kommt nicht an dein Dashboard heran.

## 7. Probleme lösen

| Was du siehst | Was du tust |
| --- | --- |
| *Unknown nodes* oder *missing node types* beim Importieren | Installiere `@flowfuse/node-red-dashboard` ([Kapitel 1](#1-vorbereiten)) und klicke noch einmal auf *Deploy* |
| Victron-Nodes zeigen *no config* oder sind nicht verbunden | Ziehe einen Victron-Node auf ein Tabblatt, lösche ihn wieder und klicke auf *Deploy* |
| Das Fenster *Ersteinrichtung* bleibt beim Zugangsmodul stehen | Schalte Node-RED am GX einmal aus und wieder ein. Hilft das nicht, folge *Selbst über SSH* ([Kapitel 6](#6-zugangsmodul-anmeldung-optional)) |
| *Cannot GET /dashboard* | Prüfe das Paket und klicke auf *Deploy*. Hast du ein eigenes Dashboard, nimm dessen Adresse |
| Tabblätter oder Seiten sind doppelt | Es wurde mit *Import copy* importiert. Lösche alle RESS-Tabblätter und Config-Nodes und importiere erneut ([Kapitel 4](#4-ein-bestehendes-ress-dashboard-aktualisieren)) |
| Keine Preise | Prüfe das Internet am GX und benutze *Test* unter *Einstellungen > 6. APIs* |
| Ladestation, JK-BMS oder App bleibt leer | Schalte MQTT am GX ein und prüfe, ob das Gerät im Menü des GX steht |
| Die Wechselrichter folgen RESS nicht | Prüfe *ESS-Modus auf dem GX* (Spalte 4), ob Dynamic ESS aus ist und ob ein anderer Flow auch steuert |
| *RESS ist aus* auf jeder Seite | Node-RED, Tabblatt *0. Toegang*: klicke auf **RESS AAN** (an) |
| Alte Bildschirme nach dem Update | Mit Strg+F5 neu laden, oder das Dashboard schließen und wieder öffnen |

## 8. Daten, Backup und Entfernen

Alles steht auf dem GX in `/data/home/nodered/.node-red/`: `ess_dashboard_instellingen.json` (Einstellungen, Token und Schlüssel), `ress_hoofdschakelaar.json`, `ress-toegang.json` (Konten),
`ess_accu_gezondheid_a.json` und `_b.json` sowie die Ordner `ress-statistieken/` und `ress-backups/`. Für ein vollständiges Backup kopierst du diese Dateien über SSH. Gib sie nicht weiter: Sie enthalten Schlüssel.
`ress_geheugen.json` gehört auch dazu: Darin stehen die Preise, die Planung und die letzten Meldungen und Warnungen für nach einem Neustart. Du musst die Datei nicht mitkopieren; fehlt sie, holt RESS alles neu.
Ab Build 75 stehen in `ress-statistieken/` auch die Ladekurven des Autos (`laden_JJJJ-MM.jsonl`, höchstens ein paar MB pro Monat). Mit Zugangsmodul 1.3.0 kommen sie nachts mit auf die SD-Karte.

**Wie lange alles bleibt** (ab Build 78, mit Zugangsmodul 1.5.0), wählst du unter *Einstellungen > 7. Daten*. Auf dem Cerbo standardmäßig 1 Jahr, auf der SD-Karte 5 Jahre. Danach wird der älteste Monat gelöscht; vom Cerbo erst, wenn dieser Monat auf der Karte steht, und von der Karte früher nur, wenn sie zu 90% voll ist. Backups löscht RESS nie.
Auf der Karte steht auch, was das Auto über einen OBD2-Dongle meldet, in `ress-backups/auto/`, ohne Fahrgestellnummer. Der Leserschlüssel und die Fahrgestellnummer stehen nur in `ress-toegang.json` und gehören nicht zu einem Backup: Auf einem anderen Cerbo erstellst du einen neuen Schlüssel und koppelst den Dongle neu.

**Backup der Einstellungen** (ab Build 73): *Einstellungen > 7. Daten* > **Backup**. Du speicherst es auf dem Cerbo selbst (höchstens 5), auf einem USB-Stick oder einer SD-Karte, oder du lädst es herunter. Es ist mit der PIN des Administrators verschlüsselt.
Wiederherstellen kannst du es aus derselben Liste oder auf einem anderen Cerbo mit **Importieren**. Dateien, die du mit Build 70, 71 oder 72 exportiert hast, bleiben verwendbar.

**Dateien, die auf `.tmp`, `.kapot` oder `.onleesbaar` enden,** legt RESS selbst an. `.tmp` ist eine Datei, die gerade geschrieben wird. War eine Datei zum Beispiel nach einem Stromausfall nicht lesbar, bewahrt RESS sie als `.kapot` (Statistiken)
oder `.onleesbaar` (Einstellungen) auf, statt sie zu überschreiben.

### SD-Karte für Backups und eine Kopie deines Verlaufs (optional)

Steckt eine SD-Karte im GX, speichert RESS dort jede Nacht eine Kopie deiner Statistiken, und du kannst Backups darauf aufbewahren. Der GX bleibt die Quelle: Ohne Karte funktioniert auch alles. Geeignet ist eine microSD- oder microSDHC-Karte bis 32 GB.
Der GX schreibt dann auch seine eigenen VRM-Logdateien auf die Karte, etwa 25 MB pro Monat ([Victron](https://www.victronenergy.com/media/pg/Cerbo_GX/en/vrm-portal.html)).
Ab Build 74 führt RESS auf der Karte auch ein Logbuch, in `ress-backups/logboek/`: ungefähr 150 MB pro Jahr. Dafür ist Zugangsmodul 1.2.9 nötig. Du öffnest es über *Einstellungen > 7. Daten* > **Logbuch**.

Auf eine Karte mit FAT oder exFAT, so wie du sie kaufst, kann nur der GX selbst schreiben und RESS nicht. Bereite sie deshalb einmalig als ext4 vor, mit einem eigenen Ordner für RESS.

> **Das löscht alles auf der Karte.** Ein Windows-PC kann eine ext4-Karte danach nicht ohne Weiteres lesen; deine Backups lädst du über das Dashboard herunter.

1. Melde dich mit SSH als root am GX an, siehe [Kapitel 6](#6-zugangsmodul-anmeldung-optional).
2. Setze die Karte in den GX ein und suche ihren Namen: `mount | grep /run/media`. Du siehst zum Beispiel `/dev/mmcblk0p1 on /run/media/mmcblk0p1 type vfat`. Verwende unten genau diesen Namen: Ein anderer Name kann der interne Speicher des GX sein.
3. Lass die Karte stecken und wähle am GX *Settings > VRM* > **Eject** beim Speicher. Prüfe mit `mount | grep mmcblk0p1`, dass nichts mehr erscheint. Überspringst du das, bekommst du *target is busy* oder *is mounted*.
4. Formatiere die Karte: `mkfs.ext4 /dev/mmcblk0p1`, und bestätige mit `y`.
5. Nimm die Karte heraus und setze sie wieder ein. `mount | grep mmcblk0p1` zeigt jetzt `type ext4`.
6. Lege den Ordner an und gib ihn Node-RED:

   ```sh
   mkdir -p /run/media/mmcblk0p1/ress-backups
   chown nodered /run/media/mmcblk0p1/ress-backups
   ls -ld /run/media/mmcblk0p1/ress-backups
   ```

   In der letzten Zeile steht `nodered` als Eigentümer.
7. Nach wenigen Minuten steht bei *Einstellungen > 7. Daten* > *SD-Karte* der Text *in Gebrauch*. Hattest du die Karte dort vorher abgemeldet, klicke auf **SD-Karte wieder verwenden**.

Die Rechte stehen auf der Karte selbst und bleiben daher nach einem Neustart, einem Update von Venus OS oder erneutem Einsetzen erhalten. Eine andere Karte bereitest du neu vor. RESS schreibt nur in `ress-backups` und lässt alles andere auf der Karte unberührt.
Für einen USB-Stick gilt dasselbe; er heißt dann zum Beispiel `sda1`. Karte entnehmen: *Einstellungen > 7. Daten* > **SD-Karte abmelden** und auf *Du kannst die Karte herausnehmen* warten.

**Entfernen**

1. Node-RED, Tabblatt *0. Toegang*: klicke auf **RESS UIT** (aus) und warte, bis dort *losgelaten* (freigegeben) steht. Das GX hat dann seine normalen Werte zurück.
2. Lösche die Tabblätter und Config-Nodes wie in Schritt 3 und 4 von [Kapitel 4](#4-ein-bestehendes-ress-dashboard-aktualisieren) und klicke auf **Deploy**.
3. Benutzt du das Zugangsmodul, entferne die Zeile mit `require` aus `settings-user.js` und starte Node-RED neu.
4. Lösche die oben genannten Dateien nur, wenn du die Daten nicht mehr brauchst.

## 9. Unterwegs über ein VPN (optional)

Zu Hause öffnest du das Dashboard direkt. Unterwegs geht das sicher mit einem VPN: einer geschützten Verbindung zwischen deinem Handy oder Computer und dem GX. Mit **Tailscale** auf dem GX selbst brauchst du dafür kein zusätzliches Gerät.

> **Das gehört nicht zu Venus OS und stammt nicht von Victron.** Victron arbeitete an einer eigenen Version, aber dieses Projekt wurde [eingestellt](https://community.victronenergy.com/t/tailscale-update/32304). SetupHelper und TailscaleGX stammen von einem Benutzer. Du installierst sie auf eigene Verantwortung. TailscaleGX funktioniert mit Venus OS v3.86 (Stand Dezember 2026). RESS funktioniert auch ohne sie.

1. Erstelle ein Konto bei Tailscale und installiere die Tailscale-App auf deinem Handy oder Computer. Melde dich dort an.
2. Installiere [SetupHelper](https://github.com/kwindrem/SetupHelper) auf dem GX. Lade von dieser Seite die Datei `venus-data-SetupHelperInstall.tgz` herunter und entpacke sie nicht. Lege sie in das Hauptverzeichnis eines frisch formatierten USB-Sticks, stecke ihn in den GX und starte den GX neu. Entferne den Stick, sobald du den Bildschirm des GX wieder siehst. Nimm dafür nicht die SD-Karte von RESS, denn die müsstest du dann löschen. Die Installation über SSH geht auch, die Befehle stehen auf derselben Seite.
3. Schalte den GX auf die alte Ansicht (*Classic UI*) zurück, denn nur dort gibt es die Menüs von SetupHelper und TailscaleGX. Melde dich über SSH am GX an und gib diesen Befehl ein: `dbus -y com.victronenergy.settings /Settings/Gui/RunningVersion SetValue 1`. Öffne danach in einem neuen Tab deines Browsers `http://<IP-Adresse des GX>/gui-v1/`. Mit `SetValue 2` schaltest du später die neue Ansicht wieder ein.
4. Öffne auf dem GX *Settings > Package manager*, ganz unten in der klassischen Ansicht (*Classic UI*). Wähle *Inactive packages* und dann `TailscaleGX`. Ist [TailscaleGX](https://github.com/kwindrem/TailscaleGX) nicht aufgeführt, wähle *new* und gib ein: Name `TailscaleGX`, Benutzer `kwindrem`, Version `latest`. Wähle danach *Proceed*.
5. Gehe auf dem GX zu *Settings > General > Remote access via tailscale* und schalte *Allow remote connections* ein. Dieses Menü gibt es nur in der klassischen Ansicht (*Classic UI*). Für die neue Ansicht gibt es eine eigene Seite, [VenusOS-TailscaleUI](https://github.com/florent1080/VenusOS-TailscaleUI), die nur mit bestimmten Versionen von Venus OS funktioniert.
6. Öffne den Link, der auf dem Bildschirm erscheint, und verbinde den GX mit **demselben** Tailscale-Konto. Danach zeigt der GX seine Tailscale-Adresse.
7. Schalte bei Tailscale für den GX [*Disable key expiry*](https://tailscale.com/kb/1028/key-expiry) ein. Sonst musst du den GX nach einiger Zeit neu anmelden, standardmäßig nach 180 Tagen.
8. Schalte Tailscale auf deinem Handy oder Computer ein und öffne `https://<Tailscale-Adresse des GX>:1881/dashboard`.

- **App**: Trage dieselbe Adresse unter *Instellingen > Verbinding > VPN* ein (Einstellungen, Verbindung). Die App nutzt MQTT, Port 1883, oder 8883 mit TLS. MQTT muss auf dem GX eingeschaltet sein.
- **Öffne keine Ports in deinem Router.** Das ist nicht nötig, und dann wäre der GX für alle im Internet erreichbar.
- **Deine PIN gilt weiterhin.** Ein VPN ersetzt das [Zugangsmodul](#6-zugangsmodul-anmeldung-optional) nicht. Schalte *PIN abfragen* ein, denn jedes Gerät mit deinem Tailscale-Konto kann den GX erreichen.
- **Nach einem Update von Venus OS** installiert SetupHelper seine Pakete von selbst wieder. Prüfe danach trotzdem, ob die Verbindung funktioniert.
- **IP forwarding** in TailscaleGX kann aus bleiben. Du brauchst es nur, um über den GX andere Geräte zu Hause zu erreichen, und es kostet Rechenleistung.
