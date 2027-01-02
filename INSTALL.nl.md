# RESS-dashboard installeren en bijwerken

[English](INSTALL.md) · **Nederlands** · [Deutsch](INSTALL.de.md) · [Français](INSTALL.fr.md) · [Español](INSTALL.es.md)

Geldt voor <!--versie-->Pre-release 1.0.0<!--/versie--> · Build <!--build-->81<!--/build-->. Wat elk scherm en elk veld doet, staat in de [README](README.nl.md).

| Jouw situatie | Begin bij |
| --- | --- |
| Nog geen RESS-dashboard | [1. Voorbereiden](#1-voorbereiden), daarna [2](#2-eerste-installatie) en [3](#3-eerste-instellingen) |
| Je hebt al een RESS-dashboard en wilt de nieuwste build | [4. Een bestaand RESS-dashboard bijwerken](#4-een-bestaand-ress-dashboard-bijwerken) |
| Je hebt al eigen flows of een eigen dashboard in Node-RED | lees eerst [5. Naast eigen flows of een eigen dashboard](#5-naast-eigen-flows-of-een-eigen-dashboard) |
| Je wilt inloggen met accounts en een pincode | [6. Toegangsmodule](#6-toegangsmodule-inloggen-optioneel) |
| Je wilt het dashboard of de app ook onderweg gebruiken | [9. Onderweg via een VPN](#9-onderweg-via-een-vpn-optioneel) |

> **Let op: RESS stuurt je omvormers.** Na de eerste deploy staat de accu in de wachtstand (−50 W, geen laden of ontladen door RESS). Pas als de eerste installatie in het dashboard klaar is,
> gaat RESS de planning volgen. Doe hoofdstuk 2 en 3 achter elkaar, met ongeveer een uur de tijd.

## 1. Voorbereiden

**Nodig**

- Een werkend Victron-ESS-systeem: Multi(Plus) of Quattro met de ESS-assistent, een accu met SoC-meting en een GX die **Venus OS Large** aankan
  (Cerbo GX, Cerbo-S GX, Ekrano GX, Venus GX, Octo GX, MultiPlus-II GX of EasySolar-II GX). De Color Control GX kan dat niet.
- Internet op de GX, en een computer in hetzelfde netwerk. Een telefoon is onhandig voor Node-RED.
- Een contract met kwartier- of uurprijzen. Standaard haalt RESS de Nederlandse prijzen op bij EnergyZero (geen account nodig). Woon je ergens anders,
  stel dan een andere prijsbron in, zie [6.5 API's](README.nl.md#65-apis).

**Op de GX** (menunamen kunnen per versie van Venus OS iets verschillen)

1. *Settings > General > Firmware > Online updates*: zet *Image type* op **Large** en installeer de update. De GX herstart.
2. *Settings > Integrations*, onderdeel *Venus OS Large*: zet **Node-RED** aan. Zie je het niet, zet dan *Access level* op *User & Installer*.
3. *Settings > System setup > ESS*: kies **Optimized without BatteryLife**. Bij *Keep batteries charged* kan RESS niet goed sturen.
4. *Settings > Integrations > MQTT Access* (oudere versies: *Services > MQTT*): zet dit **aan**. RESS herkent er je omvormers mee, en je hebt het nodig voor een laadpaal, JK-BMS en de app.
5. Controleer of de tijdzone van de GX klopt.

**Het Node-RED-pakket**

1. Open `https://<ip-adres van de GX>:1881`. Accepteer de waarschuwing over het certificaat. Gebruiker `admin`, met het wachtwoord van de GX.
2. Menu ☰ > *Manage palette* > *Install*: zoek **`@flowfuse/node-red-dashboard`** en installeer het (1.39.0 of nieuwer). Dit kan op een GX enkele minuten duren.
   Het oude `node-red-dashboard` is iets anders. De Victron-nodes zitten al in Venus OS Large.

## 2. Eerste installatie

1. Download het nieuwste bestand `RESS-Node_Red-Dashboard_…_buildN_….json` uit de map [`flows/`](flows/). Verander niets aan het bestand.
2. Heb je al flows staan, maak dan eerst een back-up: menu ☰ > *Export* > *all flows* > *Download*. Lees ook [hoofdstuk 5](#5-naast-eigen-flows-of-een-eigen-dashboard).
3. Menu ☰ > *Import* > *select a file to import*, kies het bestand en klik op **Import**. Je krijgt tien tabbladen, van *0. Toegang* tot en met *9.0 Accugezondheid*.
4. Verschijnt de vraag *Some of the nodes you are importing already exist*, kies dan **View nodes…** en daarna **Import selected**, zonder iets aan de vinkjes te
   veranderen. Kies nooit *Import copy*: dan krijgt alles een ander nummer en werken onder andere de handleiding en de rechten voor gasten niet meer.
5. Klik op **Deploy**. De accu staat nu in de wachtstand tot je klaar bent met stap 9.
6. Open het dashboard: `https://<ip-adres van de GX>:1881/dashboard`. Kies onderin het zijmenu je taal.
7. Het dashboard opent de pop-up **Eerste installatie**. Stap 1, *Toegangsmodule*: klik op **Installeren via het dashboard** en zet daarna Node-RED op de GX één keer uit en weer aan. De pop-up gaat vanzelf verder.
   Lukt het niet, klik dan op *Zelf doen via SSH* en volg de stappen op het scherm.
8. Stap 2, *Beheerder*: vul een naam in en kies zelf een pincode van 4 tot 8 cijfers. Er is geen standaardpincode. Vanaf nu log je hiermee in.
   Heb je een backup van een andere Cerbo, klik dan op een van de drie schermen op *Een backup importeren*: alles wordt dan in één keer ingevuld. Kies je hem al bij stap 1, dan opent RESS hem zodra de module draait.
   Vul de pincode in waarmee de backup is gemaakt, bekijk de verschillen en klik op *Doorgaan*.
   Vindt RESS zelf backups op de Cerbo, een SD-kaart of een USB-stick, dan vraagt het of je er een wilt terugzetten. Na het inloggen vraagt het ook of je geschiedenis van de SD-kaart terug mag. Wil je dat niet, klik dan op *Nee, opnieuw instellen*.
9. Stap 3, *Omvormers en aansluiting*: RESS zoekt je omvormers op. Controleer het type, vul de zekeringen en de accu in, bekijk het voorstel en klik op **Opslaan en starten**. De andere pagina's gaan open.

Staat er *no config* onder de Victron-nodes? Sleep één Victron-node uit het palet op een tabblad, verwijder hem weer en klik op *Deploy*.

## 3. Eerste instellingen

Ga naar **Instellingen**. Elke kolom heeft een eigen knop *Opslaan*. Klik op de kop van een onderdeel om het te openen. Aansluitlimiet, vermogens en accucapaciteit zijn al ingevuld door de eerste installatie; wijzig je later iets aan je omvormers, klik dan in kolom 1 op **Snel instellen**. Loop dit na:

| Kolom | Wat je invult | Standaard |
| --- | --- | --- |
| 1. Omvormervermogens en SoC | **Aansluitlimiet net in**: het vermogen van je netaansluiting. 3 × 25 A is ongeveer 17 kW, 1 × 35 A ongeveer 8 kW | 13,75 kW |
| 1. Omvormervermogens en SoC | **Laden en Ontladen, dag en nacht**: niet hoger dan je omvormers en accu aankunnen. Ontladen vul je in als negatief getal | dag 13500 W, nacht 6000 W |
| 1. Omvormervermogens en SoC | **Ontladen minimum SoC**: tot hier wordt de accu leeg verkocht | 35% |
| 2. Cyclusmarges en tariefformules | **Energiebelasting, btw, opslagen**: van je eigen contract. Na *Opslaan* krijg je een melding met voorgestelde formules; typ die over in de formulevelden en sla nog een keer op. De standaard gaat uit van 2027: energiebelasting € 0,1065 per kWh inclusief btw en geen energiebelasting of btw terug over wat je teruglevert. | Nederland, 2027, opslag € 0,02 |
| 2. Cyclusmarges en tariefformules | **Formules vanaf een datum** (mag later): weet je dat je tarieven veranderen, vul dan de datum en de nieuwe formules vooraf in | leeg |
| 2. Cyclusmarges en tariefformules | **Maximum zonnebonus per jaar** (mag later): tot hoeveel kWh teruglevering per jaar je leverancier de zonnebonus betaalt | leeg, geen maximum |
| 3. Locatie en VRM | **Adres** > *Zoek GPS-locatie*, voor de zonnetijden | Groningen |
| 3. Locatie en VRM | **VRM site-id en token** (mag later): voor statistieken en het verkoopschema in VRM. Het nummer staat in het adres van je installatie in VRM; een token maak je in VRM bij *Preferences > Integrations > Access tokens* | leeg |
| 4. Accu en veiligheid | **Accucapaciteit** (minstens 1 kWh) en **Maximale SoC bij laden** | 32 kWh, 100% |
| 4. Accu en veiligheid | **Wekelijks vol laden** (mag later): aan, met een voorkeursdag, als je accu regelmatig helemaal vol moet om de cellen gelijk te trekken | uit |
| 4. Accu en veiligheid | **Auto doorladen na 100%** (mag later): hoelang de auto na 100% nog mag doorladen om zijn cellen gelijk te trekken | 60 minuten |
| 6. API's | **Zonvoorspelling** (mag later): gratis key van [meteoserver.nl](https://meteoserver.nl) (voor Nederland), je panelen per richting en *Zonvoorspelling ophalen* aan | uit |
| 9. Externe apparaten | Niets, dit is optioneel. Heb je een warmtepomp, ventilatie of sensor die via MQTT meldt, of een OBD2-dongle in je auto, dan koppel je die hier, zie [6.8 Externe apparaten](README.nl.md#68-externe-apparaten) | leeg |

Zet op *Energiebeheer* de schakelaar **Zonnebonus** uit als je contract geen zonnebonus heeft. Laat **Dynamic ESS** uit als RESS moet sturen.

**Klaar? Controleer dit:**

1. Kolom 4, onderdeel *GX-limieten*, toont bij *ESS-modus op de GX* de tekst *OK: Optimized zonder BatteryLife*.
2. *Energiebeheer* toont je eigen SoC, het netvermogen en de omvormers.
3. *RESS* toont de prijzen van vandaag en een planning.
4. Er staan geen rode meldingen. *Verkoopschema niet naar VRM gestuurd* is normaal zolang site-id en token leeg zijn.
5. Binnen een minuut na de eerste installatie volgt RESS de planning. Kijk bij het eerste laad- en ontlaadblok of het vermogen klopt met wat je hebt ingevuld.

Het dashboard werkt nu. Pagina's van apparaten die je niet hebt (laadpaal, JK-BMS) blijven leeg. Alles stoppen kan altijd: Node-RED, tabblad *0. Toegang*,
**RESS UIT**. Victron regelt de accu dan zelf.

**Laadpaal, JK-BMS en app**

- **Laadpaal** (Victron EV Charging Station) en **JK-BMS** (via CAN-bus of dbus-serialbattery) verschijnen vanzelf als ze met de GX verbonden zijn en MQTT aan staat.
  De laadtimer zit in tabblad *7.0*; een aparte flow is niet meer nodig.
- **App**: MQTT aan op de GX is genoeg; tabblad *6.0* regelt de rest.

## 4. Een bestaand RESS-dashboard bijwerken

**Dit blijft bewaard**, want het staat in bestanden op de GX en niet in de flows: alle instellingen, het VRM-token en de keys, accounts en pincodes, statistieken,
metingen van Accugezondheid en de stand van *RESS AAN/UIT*. Je hoeft niets opnieuw in te vullen.

Kies een moment zonder laad- of ontlaadblok en zonder leersessie. Tot je op *Deploy* klikt, blijft de oude build gewoon draaien.

1. Lees in de README bij [Laatste wijzigingen](README.nl.md#laatste-wijzigingen) wat er nieuw is sinds jouw build. Je buildnummer staat onderin het zijmenu.
2. Maak een back-up: menu ☰ > *Export* > *all flows* > *Download*.
3. Verwijder de oude RESS-tabbladen: klik op tabblad *0. Toegang*, houd Shift ingedrukt, klik op *9.0 Accugezondheid* en druk op Delete. Laat eigen tabbladen staan.
4. Verwijder de oude config-nodes: menu ☰ > *Configuration nodes*, klik er één aan, druk op Ctrl+A (Mac: Cmd+A) en daarna op Delete.
   **Heb je eigen flows, doe dit dan niet**, maar volg [hoofdstuk 5](#5-naast-eigen-flows-of-een-eigen-dashboard).
5. Importeer het nieuwe bestand: menu ☰ > *Import* > *select a file to import* > **Import**. Verschijnt de vraag *already exist*, klik dan op *Cancel* en doe stap 3 en 4 opnieuw.
   Met *Import copy* staan alle tabbladen dubbel en sturen er twee RESS-en tegelijk.
6. Klik op **Deploy**.
7. Ververs het dashboard in elke open browser (Ctrl+F5) en controleer onderin het zijmenu het nieuwe buildnummer. Loop daarna de vijf controles van hoofdstuk 3 na.

| Je komt van | Let hierop |
| --- | --- |
| build 80 | Je instellingen blijven staan en de toegangsmodule blijft 1.5.1. Nieuw veld: **Starttijd wisselen vanaf** (*Instellingen* > 2). Dat staat vanzelf op € 0,02; je hoeft niets in te vullen. De planning rekent met het gehaalde laadvermogen zodra er in de laatste 7 dagen minstens 3 laadkwartieren gemeten zijn |
| build 79 | Je instellingen blijven staan, je hoeft niets in te vullen en de toegangsmodule blijft 1.5.1. Laadt of ontlaadt de accu op dat moment volgens de planning, wacht dan tot het blok klaar is. Onder de balk op de pagina *RESS* staat nu de knop **Verloop**. De vergelijking begint bij het eerste volle kwartier na het bijwerken; van eerder zie je alleen de meting |
| build 78 | **Build 79 kun je overslaan**: importeer direct deze build |
| build 78 | Je instellingen blijven staan en je hoeft niets in te vullen. Laadt de accu op dat moment volgens de planning, wacht dan tot het blok klaar is. Er is een nieuwe toegangsmodule, 1.5.1, alleen voor de nieuwe naam van backups: klik in de pop-up *Nieuwe toegangsmodule* op **Installeren via het dashboard** en zet Node-RED daarna op de GX één keer uit en weer aan. Dat mag ook *Later*. Backups met de oude naam blijven in de lijst staan en blijven bruikbaar |
| build 77 | **Build 78 kun je overslaan**: importeer direct deze build |
| build 77 | Je instellingen blijven staan. Er is een nieuwe toegangsmodule, 1.5.1. Het dashboard opent vanzelf *Instellingen* met de pop-up *Nieuwe toegangsmodule*: klik op **Installeren via het dashboard** en zet Node-RED daarna op de GX één keer uit en weer aan. Dat mag ook *Later*: alleen de accustand uit de auto en de nieuwe bewaarregels voor de SD-kaart werken dan nog niet |
| build 77 | *Instellingen* ziet er anders uit: elk onderdeel klapt open met een klik op de kop. *GX-limieten* en *ESS-modus op de GX* staan nu in kolom 4. *Terugkijken tot* heet *Bewaren op de Cerbo*, *Logboek bewaren* heet *Bewaren op de SD-kaart* en geldt nu voor alles op de kaart |
| build 77 | Krijg je een zonnebonus tot een maximum per jaar, vul dat dan in bij *Instellingen* > 2 > *Maximum zonnebonus per jaar*. Kijk ook na of er in je verkoopformules voor 2027 nog btw of energiebelasting staat; RESS wijzigt je formules niet zelf |
| build 76 | Kijk eerst bij *Instellingen* > 4 of **Accucapaciteit** is ingevuld (minstens 1 kWh). Staat er 0, dan maakt RESS geen planning en blijft de accu in de wachtstand tot je de grootte van je accu invult; je krijgt daarover een melding. Drie velden in kolom 2 zijn weg omdat ze niets meer deden. Verder hoef je niets te doen: je instellingen blijven staan. Er is wel een nieuwe toegangsmodule, zie de regel hierboven |
| build 75 | Er is een nieuwe toegangsmodule, 1.5.1, voor *Pincode vergeten?*. Het dashboard opent vanzelf *Instellingen* met de pop-up *Nieuwe toegangsmodule*: klik op **Installeren via het dashboard** en zet Node-RED daarna op de GX één keer uit en weer aan. Iedereen logt daarna opnieuw in; RESS vraagt dan om een geboortedatum en een controlevraag. Dat mag ook *Later*. Met de oude module blijft alles werken zoals het was. Slim laden laadt voortaan aan één stuk, met 6 A in de duurste kwartieren, en de laadpaal gaat na het laden terug naar *Uit*. Je instellingen blijven staan |
| build 74 | Je instellingen blijven staan. Nieuw zijn *Doorladen vanaf SoC* (100%), *Auto doorladen na 100%* (60 minuten) en twee schakelaars *automatisch bijstellen* (aan). De toegangsmodule gaat naar 1.5.1, zie de regel hieronder |
| build 73 | **Build 74 kun je overslaan.** RESS wijzigt bij het importeren en na een herstart nooit meer een waarde die jij hebt ingevuld. Maak vóór het verwijderen van de tabbladen een backup (*Instellingen > 7. Gegevens* > **Backup**) en kijk daarna één keer of alle waarden in *Instellingen* kloppen, vooral de aansluitlimiet, de vermogens, de accucapaciteit en de formules. Build 73 kon bij een trage start standaardwaarden invullen; staan die er nog, vul dan je eigen waarden weer in |
| build 73 | Gelden er formules die al voor 2027 zijn, maar is het nog 2026? Zet dan je formules voor 2026 in de gewone velden (*Instellingen* > kolom 2) en die voor 2027 onder *Formules vanaf een datum*, met 1 januari 2027. Daarna reken je met *Bedragen in Statistieken herstellen* de dagen opnieuw uit die met de verkeerde formules zijn berekend |
| build 73 | Je hoeft niets in te vullen. Importeer op een moment dat de accu en de auto niet laden. De prijzen van vandaag en morgen haalt RESS na de eerste start meteen op, ook 's avonds laat. Vanaf dan blijven ze bewaard als Node-RED herstart |
| build 73 | Er is een nieuwe toegangsmodule, 1.5.1. Met de oude (1.2.8) blijven backups, importeren en de kopie op de SD-kaart werken; alleen het logboek en de laadgrafieken van de auto komen dan niet op de kaart. Het dashboard opent vanzelf *Instellingen* met de pop-up *Nieuwe toegangsmodule*: klik op **Installeren via het dashboard** en zet Node-RED daarna op de GX één keer uit en weer aan |
| build 73 | *Wekelijks vol laden* staat uit. Wil je dat de accu elke week balanceert, zet het dan aan bij *Instellingen* > kolom 4 en kies een voorkeursdag |
| build 72 | **Heb je het tabblad *Victron custom laadplanner*, verwijder het dan na het importeren.** RESS voert de laadtimer nu zelf uit; een lopende timer gaat door. Zolang het oude tabblad er staat, doet RESS niets met de timer en zegt de pagina *Laadpaal* dat |
| build 72 | Er is een nieuwe toegangsmodule, 1.5.1. Het dashboard opent vanzelf *Instellingen* met de pop-up *Nieuwe toegangsmodule*: klik op **Installeren via het dashboard** en zet Node-RED daarna op de GX één keer uit en weer aan. Zonder kun je geen backup maken, terugzetten of importeren; de rest blijft werken. Gebruik je geen toegangsmodule, dan hoef je niets te doen |
| build 72 | *Statistieken* toont nu bedragen. Voor eerdere dagen haalt RESS de prijzen zelf op en rekent met je formules van nu; dat begint een paar minuten na de start. Lukt het voor een dag niet, dan staat er alleen kWh |
| build 72 | **Rond 1 januari 2027:** je eigen formules wijzigen niet vanzelf. Vervalt voor jou de teruggave van energiebelasting op teruglevering, haal die dan uit beide verkoopformules (*Instellingen* > kolom 2) en controleer het bedrag van de energiebelasting |
| build 71 | Zie de regels hierboven |
| build 70 | Werk ook de toegangsmodule bij, zie de regels hierboven. Je hoeft verder niets in te stellen. Een laadplanning die nog niet met *Start timer* gestart is, vervalt; een lopende timer of laadsessie gaat gewoon door. Ververs elke open browser met Ctrl+F5 |
| build 69 of ouder | Werk de toegangsmodule bij naar versie 1.5.1: *Instellingen > 5. Toegang* > *Module bijwerken naar 1.5.1*, en zet Node-RED daarna op de GX één keer uit en weer aan. Zonder kun je geen backup maken of importeren. De pop-up *Eerste installatie* verschijnt niet: je instellingen blijven gewoon gelden. *Automatisch bijstellen* van het systeemrendement staat uit |
| build 68 of ouder | Er is nu een hoofdschakelaar *RESS AAN/UIT* op tabblad *0. Toegang*. Hij staat na het bijwerken aan |
| build 62 of ouder | Gebruik je de toegangsmodule, werk die dan ook bij naar versie 1.5.1, zie [hoofdstuk 6](#6-toegangsmodule-inloggen-optioneel) |
| build 60 of ouder | De planning loopt nu door over dagen heen. *Minimaal blokverschil* en het maximum aantal kwartieren per cyclus bestaan niet meer |

Nieuwe velden krijgen vanzelf een standaardwaarde. Kijk na het bijwerken bij *Instellingen* of die bij jou past.

**Terug naar de vorige build:** doe stap 3 tot en met 7 met het vorige `RESS-Node_Red-Dashboard`-bestand. Dat staat in de geschiedenis van de map `flows/`, of gebruik
je back-up als je geen eigen flows hebt. Een build van 68 of ouder zet RESS altijd aan. Tot en met build 77 heet het flowbestand `alle-flows_buildN_….json`.

**Na een update van Venus OS** blijven flows, pakketten en instellingen staan. Alleen het root-wachtwoord vervalt; dat is alleen nodig voor SSH.

## 5. Naast eigen flows of een eigen dashboard

RESS kan naast je eigen flows draaien. Maak altijd eerst een back-up.

- **Eigen flows die dezelfde dingen sturen moeten uit:** het grid setpoint, de minimum SoC, laad- en omvormerlimieten, Dynamic ESS en de laadpaal. Anders werken ze elkaar tegen.
- **Eigen Dashboard 2.0** (`@flowfuse/node-red-dashboard`): de pagina's van RESS komen in hetzelfde zijmenu als je eigen pagina's. Het adres en de naam van je eigen dashboard blijven.
- **Oud dashboard** (`node-red-dashboard`, adres `/ui`): dat blijft er gewoon naast werken.

**De eerste keer:** volg hoofdstuk 2. Omdat je al Victron-nodes hebt, krijg je de vraag *already exist*. Kies **View nodes…** en **Import selected** en laat de vinkjes staan.

**Bijwerken:** verwijder in stap 4 van hoofdstuk 4 alleen de config-nodes van RESS. Klik ze aan met Ctrl ingedrukt en druk op Delete:

- de pagina's Energiebeheer, Statistieken, RESS, Laadpaal, JK-BMS, Accugezondheid en Instellingen, en de groepen die eronder horen;
- het thema *Victron ESS Thema* en de MQTT-broker *Cerbo (localhost) app-koppeling*;
- het dashboard *Victron ESS Dashboard*, alleen als er geen eigen pagina's onder hangen.

Laat *Victron Energy Client* en alles van jezelf staan. Kies bij het importeren daarna **View nodes…** en **Import selected**.

## 6. Toegangsmodule (inloggen, optioneel)

Zonder deze module werkt het dashboard zonder inloggen voor iedereen in je netwerk. Met de module log je in als Beheerder (alles), Gebruiker (bedienen, geen Instellingen) of
Gast (alleen kijken). De GX controleert dat zelf, niet alleen de browser. De nieuwste versie is **1.5.1**, voor elke build vanaf 63.

**Vanuit het dashboard** (vanaf build 70, zonder root-wachtwoord): *Instellingen > 5. Toegang* > **Module installeren** of **Module bijwerken naar 1.5.1** > *Installeren via het dashboard*. RESS maakt eerst een back-up
van bestaande bestanden. Zet Node-RED op de GX daarna één keer uit en weer aan. Bij een nieuwe installatie is dit stap 1 van de pop-up. De rest van dit hoofdstuk heb je alleen nodig als dat niet lukt of als je het zelf wilt doen. De knop plaatst twee bestanden: de module en het bestand voor QR-codes. Ontbreekt later alleen dat laatste, dan verschijnt de knop **QR-bestand plaatsen**.

**Zelf doen: eerst toegang met SSH.** Volg [Victron: root access](https://www.victronenergy.com/live/ccgx:root_access) om een root-wachtwoord te maken en *SSH on LAN* aan te zetten.

**Installeren**

1. Kopieer beide bestanden uit de map [`cerbo/`](cerbo/) naar de GX:

   ```sh
   scp cerbo/ress-toegang.js cerbo/ress-toegang-qrcode.js root@<ip-adres>:/data/home/nodered/.node-red/
   ```

2. Open (of maak) op de GX `/data/home/nodered/.node-red/settings-user.js` en zet de module erin. Staat er al iets in, laat dat staan en voeg alleen de regel met `require` toe.
   Staan er al `dashboard` of `functionGlobalContext` in, dan moet je die samenvoegen.

   ```js
   module.exports = {
       ...require('./ress-toegang.js'),
   };
   ```

3. Herstart Node-RED: `svc -t /service/node-red-venus`, of zet Node-RED op de GX uit en weer aan.
4. Staat bij *Instellingen > 5. Toegang* niet meer *De toegangsmodule is niet geïnstalleerd*, dan werkt het. Zolang Toegang uit staat, verandert er verder niets.

**In gebruik nemen** (na de pop-up *Eerste installatie* is stap 1, 3 en 4 al gedaan)

1. *Instellingen > 5. Toegang > Accounts*: maak minstens één beheerder aan, met een pincode van 4 tot 8 cijfers.
2. Optioneel: *Authenticator bijwerken* > *Nieuw*, scan de QR-code met Google of Microsoft Authenticator en bevestig met *Koppelen*. Zet daarna *Authenticator inschakelen* aan.
3. Node-RED, tabblad *0. Toegang*: klik op **Toegang AAN**. Dat kan pas als er een actieve beheerder is.
4. Zet in *5. Toegang* **Pincode vragen** aan.

**Bijwerken:** met de knop in *5. Toegang*, of kopieer `ress-toegang.js` opnieuw en herstart Node-RED. Accounts en codes blijven staan; wie was ingelogd, moet opnieuw inloggen.

**Pincode vergeten** (vanaf toegangsmodule 1.4.0). Probeer het in deze volgorde:

1. *Pincode vergeten?* op het inlogscherm, met je geboortedatum en je controlevraag. Een beheerder kan dit alleen als de Authenticator aan staat.
2. *Ik weet het niet meer*: een beheerder maakt dan een tijdelijke pincode voor je.
3. Via Node-RED, bijvoorbeeld als de enige beheerder de pincode kwijt is. Klik op tabblad *0. Toegang* op **Toegang UIT**. Open het dashboard, ga naar *Instellingen > 5. Toegang > Accounts*, klik op ✎ achter je account, vul twee keer een nieuwe pincode in en klik op *Opslaan*.
   Klik daarna in Node-RED meteen op **Toegang AAN**: zolang Toegang uit staat, kan iedereen in je netwerk het dashboard bedienen.

**Noodtoegang:** Node-RED, tabblad *0. Toegang*, **Toegang UIT**. Lukt dat niet, haal dan de regel met `require` uit `settings-user.js` en herstart Node-RED.
Alles wissen: verwijder `ress-toegang.json` en herstart. Hoe inloggen verder werkt, staat bij [7. Toegang](README.nl.md#7-toegang).

**Demo bekijken op het startscherm** (optioneel): kopieer ook `demo/ress-dashboard-demo_Pre-release-1.0.0_build81_2027-01-01_1649.html` naar dezelfde map op de GX en noem het daar `ress-dashboard-demo.html`, dus zonder buildnummer. Zonder dat bestand staat de link er niet. De demo toont alleen verzonnen gegevens en kan niet bij je dashboard.

## 7. Problemen oplossen

| Wat je ziet | Wat je doet |
| --- | --- |
| *Unknown nodes* of *missing node types* bij het importeren | Installeer `@flowfuse/node-red-dashboard` ([hoofdstuk 1](#1-voorbereiden)) en klik opnieuw op *Deploy* |
| Victron-nodes tonen *no config* of niet verbonden | Sleep één Victron-node op een tabblad, verwijder hem weer en deploy |
| De pop-up *Eerste installatie* blijft bij de toegangsmodule staan | Zet Node-RED op de GX één keer uit en weer aan. Helpt dat niet, volg dan *Zelf doen via SSH* ([hoofdstuk 6](#6-toegangsmodule-inloggen-optioneel)) |
| *Cannot GET /dashboard* | Controleer het pakket en klik op *Deploy*. Heb je een eigen dashboard, gebruik dan het adres daarvan |
| Tabbladen of pagina's staan dubbel | Er is met *Import copy* geïmporteerd. Verwijder alle RESS-tabbladen en config-nodes en importeer opnieuw ([hoofdstuk 4](#4-een-bestaand-ress-dashboard-bijwerken)) |
| Geen prijzen | Controleer het internet op de GX en gebruik *Test* bij *Instellingen > 6. API's* |
| Laadpaal, JK-BMS of app blijft leeg | Zet MQTT aan op de GX en controleer of het apparaat in het menu van de GX staat |
| De omvormers volgen RESS niet | Controleer *ESS-modus op de GX* (kolom 4), of Dynamic ESS uit staat en of een andere flow ook stuurt |
| *RESS staat uit* op elke pagina | Node-RED, tabblad *0. Toegang*: klik op **RESS AAN** |
| Oude schermen na het bijwerken | Ververs met Ctrl+F5, of sluit het dashboard en open het opnieuw |

## 8. Gegevens, back-up en verwijderen

Alles staat op de GX in `/data/home/nodered/.node-red/`: `ess_dashboard_instellingen.json` (instellingen, token en keys), `ress_hoofdschakelaar.json`, `ress-toegang.json` (accounts),
`ess_accu_gezondheid_a.json` en `_b.json`, en de mappen `ress-statistieken/` en `ress-backups/`. Voor een volledige back-up kopieer je deze bestanden met SSH. Deel ze niet: er staan sleutels in.
`ress_geheugen.json` hoort er ook bij: daarin staan de prijzen, de planning en de laatste meldingen en waarschuwingen voor na een herstart. Je hoeft het niet mee te kopiëren; ontbreekt het, dan haalt RESS alles opnieuw op.
Vanaf build 75 staan in `ress-statistieken/` ook de laadgrafieken van de auto (`laden_JJJJ-MM.jsonl`, hooguit een paar MB per maand). Met toegangsmodule 1.3.0 gaan ze 's nachts mee naar de SD-kaart.

**Hoe lang alles blijft staan** (vanaf build 78, met toegangsmodule 1.5.0) kies je bij *Instellingen > 7. Gegevens*. Op de Cerbo standaard 1 jaar, op de SD-kaart 5 jaar. Daarna gaat de oudste maand eraf; van de Cerbo pas als die maand op de kaart staat, en van de kaart eerder alleen als die voor 90% vol is. Backups wist RESS nooit.
Op de kaart staat ook wat de auto via een OBD2-dongle meldt, in `ress-backups/auto/`, zonder chassisnummer. De lezersleutel en het chassisnummer staan alleen in `ress-toegang.json` en gaan niet mee in een backup: op een andere Cerbo maak je een nieuwe sleutel en koppel je de dongle opnieuw.

**Backup van de instellingen** (vanaf build 73): *Instellingen > 7. Gegevens* > **Backup**. Je bewaart hem op de Cerbo zelf (hooguit 5), op een USB-stick of SD-kaart, of je downloadt hem. Hij is versleuteld met de pincode van de Beheerder.
Terugzetten kan uit dezelfde lijst, of op een andere Cerbo met **Importeren**. Bestanden die je met build 70, 71 of 72 hebt geëxporteerd, blijven bruikbaar.

**Bestanden die op `.tmp`, `.kapot` of `.onleesbaar` eindigen** maakt RESS zelf. `.tmp` is een bestand dat net wordt geschreven. Was een bestand na bijvoorbeeld een stroomstoring niet te lezen, dan bewaart RESS het als `.kapot` (statistieken)
of `.onleesbaar` (instellingen) in plaats van eroverheen te schrijven.

### SD-kaart voor backups en een kopie van je geschiedenis (optioneel)

Zit er een SD-kaart in de GX, dan zet RESS er elke nacht een kopie van je statistieken op en kun je er backups op bewaren. De GX blijft de bron: zonder kaart werkt alles ook. Geschikt is een microSD- of microSDHC-kaart tot 32 GB.
De GX schrijft dan ook zijn eigen VRM-logbestanden op de kaart, ongeveer 25 MB per maand ([Victron](https://www.victronenergy.com/media/pg/Cerbo_GX/en/vrm-portal.html)).
Vanaf build 74 houdt RESS op de kaart ook een logboek bij, in `ress-backups/logboek/`: ongeveer 150 MB per jaar. Daarvoor is toegangsmodule 1.2.9 nodig. Je opent het met *Instellingen > 7. Gegevens* > **Logboek**.

Op een kaart met FAT of exFAT, zoals je hem koopt, kan alleen de GX zelf schrijven en RESS niet. Maak hem daarom eenmalig klaar als ext4, met een eigen map voor RESS.

> **Dit wist alles op de kaart.** Een Windows-pc kan een ext4-kaart daarna niet zomaar lezen; je backups download je via het dashboard.

1. Log met SSH in op de GX als root, zie [hoofdstuk 6](#6-toegangsmodule-inloggen-optioneel).
2. Doe de kaart in de GX en zoek zijn naam op: `mount | grep /run/media`. Je ziet bijvoorbeeld `/dev/mmcblk0p1 on /run/media/mmcblk0p1 type vfat`. Gebruik hieronder precies die naam: een andere naam kan het interne geheugen van de GX zijn.
3. Laat de kaart zitten en kies op de GX *Settings > VRM* > **Eject** bij de opslag. Controleer met `mount | grep mmcblk0p1` dat er niets meer verschijnt. Sla je dit over, dan krijg je *target is busy* of *is mounted*.
4. Formatteer de kaart: `mkfs.ext4 /dev/mmcblk0p1`, en bevestig met `y`.
5. Haal de kaart eruit en doe hem er weer in. `mount | grep mmcblk0p1` toont nu `type ext4`.
6. Maak de map en geef hem aan Node-RED:

   ```sh
   mkdir -p /run/media/mmcblk0p1/ress-backups
   chown nodered /run/media/mmcblk0p1/ress-backups
   ls -ld /run/media/mmcblk0p1/ress-backups
   ```

   In de laatste regel staat `nodered` als eigenaar.
7. Binnen een paar minuten staat bij *Instellingen > 7. Gegevens* > *SD-kaart* de tekst *in gebruik*. Had je de kaart daar eerder afgemeld, klik dan op **SD-kaart weer gebruiken**.

De rechten staan op de kaart zelf en blijven dus staan na een herstart, een update van Venus OS of opnieuw insteken. Een andere kaart maak je opnieuw klaar. RESS schrijft alleen in `ress-backups` en laat al het andere op de kaart staan.
Voor een USB-stick geldt hetzelfde; die heet dan bijvoorbeeld `sda1`. Kaart uitnemen: *Instellingen > 7. Gegevens* > **SD-kaart afmelden** en wacht op *Je mag de kaart eruit halen*.

**Verwijderen**

1. Node-RED, tabblad *0. Toegang*: klik op **RESS UIT** en wacht tot er *losgelaten* staat. De GX heeft dan zijn gewone waarden terug.
2. Verwijder de tabbladen en config-nodes zoals in stap 3 en 4 van [hoofdstuk 4](#4-een-bestaand-ress-dashboard-bijwerken) en klik op **Deploy**.
3. Gebruik je de toegangsmodule, haal dan de regel met `require` uit `settings-user.js` en herstart Node-RED.
4. Verwijder de bestanden hierboven alleen als je de gegevens niet meer nodig hebt.

## 9. Onderweg via een VPN (optioneel)

Thuis open je het dashboard rechtstreeks. Onderweg kan dat veilig met een VPN: een afgeschermde verbinding tussen je telefoon of computer en de GX. Met **Tailscale** op de GX zelf heb je daar geen extra apparaat voor nodig.

> **Dit hoort niet bij Venus OS en komt niet van Victron.** Victron werkte aan een eigen versie, maar dat project is [gestopt](https://community.victronenergy.com/t/tailscale-update/32304). SetupHelper en TailscaleGX zijn gemaakt door een gebruiker. Je plaatst ze op eigen verantwoording. TailscaleGX werkt op Venus OS v3.86 (gezien in december 2026). RESS werkt ook zonder.

1. Maak een account bij Tailscale en zet de Tailscale-app op je telefoon of computer. Log daar in.
2. Installeer [SetupHelper](https://github.com/kwindrem/SetupHelper) op de GX. Download van die pagina het bestand `venus-data-SetupHelperInstall.tgz` en pak het niet uit. Zet het in de hoofdmap van een leeg geformatteerde USB-stick, steek die in de GX en start de GX opnieuw op. Haal de stick eruit zodra je het scherm van de GX weer ziet. Gebruik hiervoor niet de SD-kaart van RESS, want die zou je dan moeten wissen. Installeren met SSH kan ook, de opdrachten staan op dezelfde pagina.
3. Schakel de GX terug naar de oude weergave (*Classic UI*), want alleen daar staan de menu's van SetupHelper en TailscaleGX. Log met SSH in op de GX en geef deze opdracht: `dbus -y com.victronenergy.settings /Settings/Gui/RunningVersion SetValue 1`. Open daarna in een nieuw tabblad van je browser `http://<IP-adres van de GX>/gui-v1/`. Met `SetValue 2` zet je later de nieuwe weergave weer aan.
4. Open op de GX *Settings > Package manager*, helemaal onderaan in de klassieke weergave (*Classic UI*). Kies *Inactive packages* en dan `TailscaleGX`. Staat [TailscaleGX](https://github.com/kwindrem/TailscaleGX) er niet bij, kies dan *new* en vul in: naam `TailscaleGX`, gebruiker `kwindrem`, versie `latest`. Kies daarna *Proceed*.
5. Ga op de GX naar *Settings > General > Remote access via tailscale* en zet *Allow remote connections* aan. Dit menu staat alleen in de klassieke weergave (*Classic UI*). Voor de nieuwe weergave bestaat een aparte pagina, [VenusOS-TailscaleUI](https://github.com/florent1080/VenusOS-TailscaleUI), die alleen met bepaalde versies van Venus OS werkt.
6. Open de link die op het scherm verschijnt en verbind de GX met **hetzelfde** Tailscale-account. Daarna toont de GX zijn Tailscale-adres.
7. Zet bij Tailscale voor de GX [*Disable key expiry*](https://tailscale.com/kb/1028/key-expiry) aan. Anders moet je de GX na een tijd opnieuw aanmelden, standaard na 180 dagen.
8. Zet Tailscale aan op je telefoon of computer en open `https://<Tailscale-adres van de GX>:1881/dashboard`.

- **App**: vul hetzelfde adres in bij *Instellingen > Verbinding > VPN*. De app gebruikt MQTT, poort 1883, of 8883 met TLS. MQTT moet aan staan op de GX.
- **Zet geen poorten open in je router.** Dat is niet nodig, en dan is de GX voor iedereen op internet te bereiken.
- **Je pincode blijft gelden.** Een VPN vervangt de [toegangsmodule](#6-toegangsmodule-inloggen-optioneel) niet. Zet *Pincode vragen* aan, want elk apparaat met jouw Tailscale-account kan bij de GX.
- **Na een update van Venus OS** zet SetupHelper zijn pakketten vanzelf terug. Controleer daarna wel of de verbinding werkt.
- **IP forwarding** in TailscaleGX kan uit blijven. Dat is alleen nodig om via de GX andere apparaten thuis te bereiken, en het kost rekenkracht.
