[English](README.md) · **Nederlands** · [Deutsch](README.de.md) · [Français](README.fr.md) · [Español](README.es.md)

# Victron RESS – Node-RED dashboard voor de Cerbo GX

Node-RED flows voor een Victron Cerbo GX die kunnen schakelen tussen **VRM Dynamic ESS (DESS)** en een eigen planning met
kwartierblokken (**RESS**) op basis van de EnergyZero-kwartierprijzen. Daarbij horen een dashboard (Node-RED Dashboard 2.0)
met zes pagina's, een koppeling met de [RESS-app](https://github.com/Robje72/RESS-App) via MQTT, een laadpaalpagina met timer en kosten, en een JK-BMS-pagina.

> **Let op:** deze README beschrijft <!--versie-->Pre-release 1.0.0<!--/versie--> · Build <!--build-->81<!--/build-->. Alle schermafdrukken zijn van build 78, 80 en 81, gemaakt met voorbeeldgegevens, en tonen het Engelse dashboard. Onderdelen die nog niet gebouwd zijn, staan gemarkeerd met **(gepland)**.

> **Installeren of bijwerken?** Volg [INSTALL.nl.md](INSTALL.nl.md): van een lege GX tot een werkend dashboard, een bestaand dashboard bijwerken, en de toegangsmodule.

### Demo in de browser

[`demo/ress-dashboard-demo_Pre-release-1.0.0_build81_2027-01-01_1649.html`](demo/ress-dashboard-demo_Pre-release-1.0.0_build81_2027-01-01_1649.html) is het hele dashboard in één bestand. Download het en open het in een browser; installeren of internet is niet nodig.

![Demo in de browser](docs/readme/0c-demo.png)

- De echte flows en schermen van deze build draaien in de browser op een nagebootste installatie: een thuisaccu van 16 kWh, zonnepanelen, een laadpaal met auto en een JK-BMS. De gegevens en prijzen zijn verzonnen en er wordt niets aangestuurd.
- Onderin speel je een zonnige zomerdag af: starten, pauzeren, versnellen (tot 900×) en met de schuif naar elk moment, ook terug.
- Alle knoppen, instellingen, de leersessie, History en de handleiding werken op de nagebootste accu, in vijf talen.
- Met **Nabootsing** wijzig je het weer, sluit je de auto aan, zet je 3 kW extra verbruik aan of bekijk je het dashboard als Beheerder, Gebruiker of Gast.

### Laatste wijzigingen

| Build | Wijzigingen |
| --- | --- |
| 81 | **Rustigere planning**: de starttijden van het laden en ontladen wisselden 's nachts soms elke paar minuten tussen bijna even dure kwartieren. Nu wisselt de planning pas als dat in totaal genoeg voordeel geeft, of als de accu anders leeg dreigt te raken. De grens stel je in met *Starttijd wisselen vanaf* (*Instellingen* > 2), standaard € 0,02. **Juist laadvermogen**: de planning rekent met wat de accu de laatste 7 dagen echt haalde, als dat minder is dan het ingestelde vermogen. **Logboek**: een regel als laden gepland is, maar de accu niet laadt. **App-koppeling**: de nieuwe instelling en het gehaalde laadvermogen |
| 80 | **Verloop** (pagina *RESS*): een pop-up met alle voorbije kwartieren van een dag. Per kwartier zie je wat gepland was en wat er echt gebeurde: stand, kWh van de accu, zon, verbruik en SoC, met de reden als het anders liep. Bovenaan staan de totalen en het verschil over 7 dagen. **Waarschuwing**: gaan 2 geplande laad- of ontlaadkwartieren achter elkaar mis zonder bekende reden, dan komt er een pop-up op elke pagina. **Uit de pas**: wijken zon, verbruik, laden of ontladen 5 van de laatste 7 dagen dezelfde kant op af, dan krijg je een melding. **Zonnepanelen**: het gemeten rendement, nu en een jaar eerder. RESS verandert hierdoor geen instellingen. **App-koppeling**: de waarschuwingen en het Verloop staan klaar voor de app |
| 79 | **Accu laadt weer volgens de planning**: haalde een laadblok zijn laaddoel en plande RESS er daarna kwartieren bij, dan laadde de accu in die nieuwe kwartieren niet. Dat is hersteld (fout sinds build 74). **Laad- en ontlaadblokken in de app**: voorbije blokken tonen de kWh die echt gemeten is; daar stond vaak 0,0. **Backup**: de naam van het bestand begint nu met `RESS-Backup`, met de versienaam en het buildnummer erin. Oude backups blijven bruikbaar. **Toegangsmodule 1.5.1**, alleen nodig voor de nieuwe naam |
| 78 | **Instellingen**: elk onderdeel klapt open en dicht met één klik, en blijft zo zolang je bent ingelogd. *Formules vanaf een datum* staat nu in een pop-up. **Externe apparaten** (nieuwe kolom 9): bijvoorbeeld een ESP32 bij je warmtepomp of ventilatie meldt zich zelf aan, en na één keer koppelen toont RESS wat hij meet. **Accustand van de auto**: met een OBD2-dongle in de auto en een ESP32 als lezer vult RESS *Accu bij aanvang* bij *Slim laden* zelf in. **Zonnebonus**: vul in hoeveel kWh je leverancier per jaar vergoedt; daarna rekent RESS met de gewone verkoopformule. **Bewaren**: je kiest apart hoe lang gegevens op de Cerbo en op de SD-kaart blijven, en ziet wanneer het bijna vol is. De Cerbo wist een maand pas als die ook op de kaart staat. **Statistieken**: in de legenda staat nu ook het totaal van elke soort. **Toetsenbord**: het zijmenu en het vergrendelen vragen een tweede druk die je een halve seconde vasthoudt; het *Logboek* werkt met de pijltjes. **Ophalen uit VRM** laat zien wat er misgaat en vanaf welke datum er gegevens zijn. **Toegang**: een ontbrekend bestand voor QR-codes zet je met één knop terug. **Flows**: alle groepen staan dichter bij elkaar en vallen niet meer buiten beeld. **Toegangsmodule 1.5.0**; met een oudere module blijft de rest gewoon werken. **Versienaam**: het dashboard heet nu Pre-release 1.0.0. Het buildnummer telt gewoon door. Het bestand met alle flows heet nu `RESS-Node_Red-Dashboard_…_buildN_….json` |
| 77 | **Statistieken**: de knoppen Gisteren, Vandaag, Morgen, Week en Maand en de datum van *History* blijven in beeld als je naar beneden schuift. **Rendement van de omvormers** (*Accugezondheid* > *Per maand*): hoeveel er bij laden en bij ontladen overblijft, per maand en per vermogen. **Accucapaciteit** (*Instellingen* > 4) moet minstens 1 kWh zijn. Staat er nog 0, dan verandert RESS dat niet zelf: er komt een melding en de accu blijft in de wachtstand tot je de grootte invult. **Opgeruimd**: *Minimaal blokverschil*, *Max ontlaadkwartieren per cyclus* en *Max laadkwartieren per cyclus* deden sinds build 61 niets meer en zijn weg, net als de oude planning per dag. De uitkomst van de planning blijft gelijk. **App-koppeling**: de app ziet welke build er draait en krijgt het rendement per maand. **Demo**: het buildnummer staat in de naam van het bestand |
| 76 | **Slim laden aan één stuk**: de auto begint op het gunstigste moment en laadt door tot het doel. In de duurste kwartieren gaat hij naar 6 A in plaats van uit, zodat hij wakker blijft. Het balanceren na 100% gaat ook op 6 A. **Laadpaal weer op Uit**: is het laden klaar, dan gaat de *Timer-stand* vanzelf terug naar *Uit*. Het doorladen stopt ook niet meer te vroeg als de laadpaal *Geladen* meldt. **Backup aangeboden**: bij een nieuwe installatie of een Cerbo die is teruggezet, vraagt RESS of je een gevonden backup wilt terugzetten, en daarna of je geschiedenis van de SD-kaart ook terug mag. **Pincode vergeten?**: met je geboortedatum en een controlevraag kies je zelf een nieuwe pincode. Weet je die niet meer, dan krijgen de beheerders een melding en maken zij een tijdelijke pincode. **Onderweg openen**: uitleg over een VPN met Tailscale. **Toegangsmodule 1.4.0**; met een oudere module (vanaf 1.2.8) blijft de rest gewoon werken |
| 75 | **Vervangt build 74.** **Je instellingen blijven staan**: bij het importeren en na een herstart wijzigt RESS nooit een waarde die jij hebt ingevuld. **Formules vanaf een datum** (*Instellingen* > kolom 2): vul de formules voor 2027 vooraf in, ze gaan vanzelf in op de dag die je kiest. **Bedragen herstellen**: stonden je formules verkeerd, dan rekent RESS de bedragen in *Statistieken* opnieuw uit, alleen als jij erop klikt. **Automatisch bijstellen** kun je uitzetten voor *Nachtverbruik* en voor de *Maximale laadduur op 100% SoC*. **Thuisaccu**: doorladen tot de hoogste spanning begint pas vanaf een percentage dat je zelf kiest, standaard 100%. **Laadpaal**: het laden stopt niet meer te vroeg bij de melding *Geladen*. Klaar is de auto pas als hij 5 minuten bijna geen stroom meer vraagt, en na 100% mag hij nog doorladen om zijn cellen gelijk te trekken (standaard hoogstens 60 minuten). Begint hij niet, dan probeert RESS het zelf nog een paar keer. Laadt hij langzamer dan gekozen, dan staat erbij waarom. **RESS**: in de blokbalk zie je in roze wanneer de auto laadt. **History**: een grafiek van het laadvermogen van de auto per 10 seconden. **Toegangsmodule 1.3.0**; met een oudere module (vanaf 1.2.8) blijven backups en de SD-kaart gewoon werken |
| 74 | **Prijzen van morgen** worden weer vanzelf opgehaald, elk heel uur van 13:00 tot en met 21:00; daarna kun je ze zelf opvragen met *Herberekenen*. **Herstart**: prijzen, zonverwachting, handmatige stand en meldingen blijven bewaard als Node-RED herstart. **Bewaker**: ontbreken er prijzen of de zonverwachting, dan lees je waarom, wanneer RESS het opnieuw probeert en wat de accu intussen doet. **Wekelijks vol laden** (*Instellingen* > kolom 4, standaard uit): één keer per week tot 100% om de cellen gelijk te trekken, op een dag die je kiest. Is die dag duur en staat er geen laadsessie gepland, dan schuift RESS het door, en je ziet waarom. **Logboek op de SD-kaart**: wat RESS plande, deed en meldde, per dag op te zoeken en te downloaden. **Statistieken**: een gestarte laadplanning van de auto telt mee in de verwachting, en *History* begint dichtgeklapt. **Hersteld**: bij meer laadblokken op één dag heeft elk blok zijn eigen laaddoel, en *Slim laden* noemt een prijs alleen geschat als hij dat is. Toegangsmodule 1.2.9 (alleen nodig voor het logboek) |
| 73 | **Bedragen in Statistieken**: elke tegel toont nu ook wat het kostte of opbracht, met de gemiddelde prijs per kWh, voor Gisteren, Vandaag, Morgen, Week en Maand. **Backup** (was *Exporteren*): bewaar hooguit 5 backups op de Cerbo, of op een USB-stick, SD-kaart, computer of telefoon, en zet ze uit dezelfde lijst terug. **SD-kaart**: elke nacht een kopie van je geschiedenis, een pop-up als er iets mis is of de kaart voor 75% vol is, en *SD-kaart afmelden* om hem veilig uit te nemen. **Laadtimer ingebouwd**: de losse flow *Victron custom laadplanner* is niet meer nodig. **Slim laden** toont per timer-stand alleen wat je nodig hebt, net als de app. **Tarieven 2027**: nieuwe standaardformules zonder energiebelasting op teruglevering; je eigen formules wijzigen niet. **Veiliger**: bestanden gaan niet meer kapot als de stroom uitvalt tijdens het schrijven, en elke opdracht van de app die iets installeert of bewaart vraagt een Beheerder. Installeer toegangsmodule 1.2.8 (pop-up in het dashboard) |
| 72 | **Importeren** staat nu op alle drie de schermen van de eerste installatie en, tot een Beheerder voor het eerst heeft ingelogd, ook op het inlogscherm. Je ziet elk verschil apart, of *Geen verschillen*, en er verandert pas iets na *Ben je zeker?* en *Doorgaan*. **Nieuwe toegangsmodule**: zodra een build een nieuwere module meebrengt, opent het dashboard *Instellingen* met een pop-up om hem te plaatsen. **Slim laden**: *Start timer* vlak na een wijziging rekent eerst en start dan met de nieuwe waarden. **App-koppeling**: importeren kan ook op een Cerbo die nog geen Beheerder heeft. **Toegangsmodule 1.2.7** |
| 71 | **Sneller**: de planning rekent ongeveer twintig keer zo snel, met dezelfde uitkomst. Knoppen en tijden reageren daardoor weer meteen; de melding *Geen antwoord van de Cerbo* verschijnt alleen nog als de Cerbo echt niet antwoordt. **Laadpaal**: *Timer-stand*, tijden, 10 of 16 A en de gegevens voor Slim laden worden pas opgeslagen bij *Start timer*. Start je niet, dan staat alles weer op de standaard zodra je van pagina wisselt of ververst. *Opgeslagen* verschijnt meteen en meldingen staan groter in het midden van het scherm. **Energiebeheer**: tijdens de wachtstand staat bij *Actieve modus* wanneer het volgende laden of ontladen begint. **Statistieken** gaat om middernacht vanzelf over naar de nieuwe dag. **Instellingen** vullen zich vanzelf weer als de verbinding wegviel, en opslaan kan pas als de velden gevuld zijn. Bij opnieuw laden staan de vorige gegevens er meteen |
| 70 | **Eerste installatie**: een lege Cerbo start in een pop-up met drie stappen (toegangsmodule, Beheerder met pincode, omvormers en aansluiting). Tot die klaar zijn staat de accu in de wachtstand en zijn de andere pagina's dicht. **Snel instellen** (Instellingen > 1): RESS herkent de omvormers op de Cerbo en rekent de aansluitlimiet en de vermogens uit. **Exporteren en importeren** (Instellingen > 7): alle instellingen in één bestand, versleuteld met de pincode van de Beheerder. **Toegangsmodule 1.2.6** installeren of bijwerken kan vanuit het dashboard; op het startscherm staat *Demo bekijken*. **Systeemrendement** van de zonnepanelen stelt zichzelf bij (schakelaar, Instellingen > 6). **Sneller**: alle pagina's worden na het inloggen vooraf geladen, elke pagina toont *Bezig met laden…* zolang er niets is, en de Cerbo rekent minder. **Laadpaal**: elke klik laat zien dat hij is aangekomen, en waarom iets niet kan. **Prijzen en blokken nu herberekenen** toont een pop-up met de uitkomst. **Statistieken**: pijltje links/rechts wisselt alleen de periode; Net is rood in de grafieken van History, bij Zonopbrengst groen. Het einde van de dag heet overal 00:00, elk wachtkwartier heeft een eigen regel en op de afmeldknop staat de rol. **App-koppeling**: eerste installatie, Snel instellen, exporteren, importeren en systeemrendement; geplande laadkwartieren staan niet meer op 0 kWh; met RESS uit geen oude planning |
| 69 | **Hoofdschakelaar RESS** (Node-RED, tabblad 0. Toegang, bovenste groep): zet het hele dashboard met alle functies uit. RESS laat de omvormers netjes los en controleert dat, Victron regelt de accu zelf en de statistieken meten door. Het scherm toont dan of Dynamic ESS aan staat en de cijfers van vandaag. **Planning**: RESS bewaart altijd genoeg voor het huis tot het volgende laden, kijkt daarvoor 48 uur vooruit en toont na de laatste bekende prijs een voorlopige planning op gemiddelde prijzen. **Leersessie**: zolang de accu getest wordt zijn alle andere knoppen op alle pagina's grijs, met uitleg bij een klik; laadt de auto, dan start de leersessie niet. **Instellingen > 8. Verversen**: dezelfde tijden voor dashboard en app, met het verbruik van beide. **App-koppeling**: de verwachte accu-lijn klopt weer, en de app krijgt de stand van de hoofdschakelaar, de leersessie en de voorlopige planning. **Statistieken**: de buitentemperatuur wordt per kwartier bewaard voor later |
| 68 | **Instellingen > 8. Verversen** (nieuwe kolom): kies per pagina, voor de app en voor de zonvoorspelling hoe vaak er ververst wordt, met het gemeten dataverbruik per keuze en een dagtotaal. *Alleen de open pagina verversen* staat standaard aan en scheelt ongeveer twee derde van het dataverbruik van een open dashboard. **Slim laden** blijft aan na een herstart van Node-RED, en de timer van de app kan een lopende sessie niet meer verstoren. **Statistieken > Morgen** zegt nu of de prijzen nog ontbreken, de planning nog gemaakt wordt, of het prijsverschil te klein is voor een cyclus. **App-koppeling**: Slim laden zien en bedienen, elke dag van History, de verwachting voor vandaag en morgen, zon naar de accu per kwartier, Accugezondheid met leersessie (plannen, starten en instellen met de pincode van een beheerder) en Verversen. Tonen in de app vraagt een app-update. **README**: Engelse schermafbeeldingen en nieuwe afbeeldingen |
| 67 | **Accugezondheid**: nieuwe pagina die op de pc in één beeld past, met de stappen, de kosten en een grafiek van vermogen, stroom en spanning uit de omvormers. De leersessie ontlaadt op vol vermogen (*Ontladen dag max*) en laadt zo hard als op dat moment mag. Keuze uit *Snelste*, *Voordeligste* en *Nu starten*; de tijd zonder reserve staat in het rood. **Slim laden**: het verwachte percentage klopt nu bij 10 A en bij 16 A, ook vóór de start. **RESS**: half gele kwartieren waar zon naar de accu gaat. **Statistieken**: volgorde *Gisteren, Vandaag, Morgen*; *Morgen* is grijs tot de tarieven bekend zijn; in *History* is steeds één onderdeel open. **Instellingen**: kolom 1 past weer in beeld (uitleg achter de **?**), rekenvelden hebben een lichte vulling. **Zijmenu**: *Vergrendelen* en *Afmelden* ook met de pijltjes. De handleiding is even breed als een kolom in Instellingen. Laatste vertalingen aangevuld, ook van meldingen |
| 66 | **Vertalingen aangevuld**: *Statistieken > History* staat nu volledig in de gekozen taal (ook de datum, de grafieken en de tabellen op een telefoon), net als de labels *Accu*, *Omvormers*, *Net*, *Externe sturing (ESS)*, *Handmatig wachtstand* en de kop van de accu-analyse op Energiebeheer, en de dagen en de bronregel in Statistieken. **Laadpaal op een telefoon**: de knop *Slim laden* en de andere timer-standen passen op het scherm |
| 65 | **Handleiding in het dashboard**: de **?** rechts in de bovenbalk opent een paneel met uitleg per pagina (het onderdeel wordt op het scherm aangewezen), stappenplannen met *Loop met me mee*, meldingen, toetsen en een zoekvak. Bij elk veld in Instellingen een **?** met uitleg, de huidige waarde, de standaard en de grenzen. In vijf talen. **Accugezondheid** (nieuwe pagina): gezondheid, capaciteit, rendement en inwendige weerstand van de thuisaccu, gemeten met een *leersessie* (één keer helemaal vol en leeg op vast vermogen) en doorlopend per maand. **App-koppeling**: het schema bevat per kwartier ook de verwachte zonopbrengst (`zon`, kWh). **Vertalingen**: *Wachtstand* heet overal Standby, Veille of Espera. Slim laden past nu op een telefoon |
| 64 | **Slim laden met autoprofiel** (Laadpaal, timer-stand *Slim laden*): plant de auto naast de thuisaccu in de goedkoopste kwartieren tot *Klaar om*, met autoprofielen (naam, bruikbare capaciteit, verlies dat zich bijleert), *Accu bij aanvang*, *Laden tot* en de keuze *10 A naast de thuisaccu* of *16 A, voorrang auto*; zon telt als gratis. Samenvatting, grafiek en laadmomenten; voorstel *thuisaccu inzetten voor de auto* als dat loont; bij te weinig tijd een pop-up met 16 A, een latere eindtijd of *Toch starten*. De auto, de aanvang en het doel gelden ook voor Start/stop en het laadvoorstel. **Accusturing met ladende auto**: in de wachtstand gaat het setpoint naar de aansluitlimiet en de DVCC max laadstroom naar 0 A (de accu laadt en ontlaadt niet in de auto), behalve bij zon over; bij ontladen begrenst de omvormer op het geplande vermogen. **History** in Statistieken: elke dag terugkijken met kalender, totalen en uitklapbare onderdelen (thuisaccu, auto, huisverbruik, zon, net, stroomprijzen, accugegevens en meldingen). **Energiebeheer > Actieve modus**: een eigen regel per apparaat (thuisaccu, laadpaal, zonopbrengst), ook in rust. **(Ont)laadplan (live)**: de eerstvolgende laad- en ontlaadkwartieren, uit te klappen. **RESS-grafiek**: de werkelijke SoC als doorgetrokken lijn in de verstreken tijd. **Prijs van de energie in de accu**: gewogen gemiddelde van wat er geladen is (was de prijs van één kwartier). **Laaddoel zonder ontladen** vervallen. **Toetsenbord**: 2x snel pijltje rechts vergrendelt het dashboard; **?** rechts in de bovenbalk met alle toetsen. Statistieken *Morgen* bleef soms op *bezig* staan; opgelost. Buildnummer op het inlogscherm (met toegangsmodule 1.2.4) |
| 63 | **Na het ontladen genoeg over voor het huis**: de doorlopende planning bepaalt per cyclus de SoC waarop het ontladen naar het net stopt (de ondergrens), en de sturing houdt zich daar nu aan (tot en met build 62 verdeelde de sturing alle energie boven de *Ontladen minimum SoC*, ook wat de planner voor het huis had bewaard). Het huisverbruik tijdens het ontladen telt mee. Nieuw in Instellingen > 1: **Marge huisverbruik** (standaard 10%) en de schakelaar **Altijd genoeg bewaren voor het huis** (standaard uit; aan = na het ontladen altijd genoeg voor het verwachte verbruik tot het volgende laden, ook als terugleveren meer oplevert). Getoond in *Planning (doorlopend)* (bijv. *23% = 3,9 kWh voor het huis tot vr 01:15*) en in de Accu-analyse (*Na ontladen*). **Laadkwartieren**: de planner rekende met het laadvermogen min het huisverbruik en min het rendement, terwijl de accu het volle laadvermogen krijgt (het huis komt uit het net); daardoor plande hij 2 tot 4 laadkwartieren te veel, ook in de duurdere uren. Nu: het volle laadvermogen, alleen minder als de aansluitlimiet min het huisverbruik krapper is; geen los laadkwartier meer voor het laatste stukje tot 100%. **Prijzen ophalen**: prijzen van morgen pas vanaf 13:00, op elk heel uur tot en met 21:00; daarna nog één poging om 06:00 en zo nodig één om 13:00 (zie [Prijzen ophalen](#prijzen-ophalen)). Geen ronde om 16:30 en geen herhaling elke 15 minuten meer. **App**: de accountlijst gaat na elke wijziging opnieuw naar de app (eerder alleen bij de start van Node-RED) |
| 62 | **App-inloggen met Authenticator vóór de pincode** (met toegangsmodule 1.2.3 en app-build 75 of nieuwer): tabblad 6.0 stuurt bij `alleenCode` het `bewijs` van de Cerbo door naar de app; daarmee hoeft de code bij het invoeren van de pincode niet meer geldig te zijn (5 minuten). Verder gelijk aan build 61 |
| 61 | **Doorlopende planning**: de cycli worden niet meer per kalenderdag gepland maar over één tijdlijn van nu tot de laatste bekende prijs (vandaag en morgen), vanaf de huidige SoC. Per kwartier kiest de planner laden, ontladen of wachtstand met de hoogste opbrengst; middernacht speelt geen rol (laden kan bijv. van 23:00 tot 06:00), laden en ontladen hoeven niet aaneengesloten (wachtkwartieren ertussen), na elk (on)volledig ontladen volgt het voordeligste laden en na elk (on)volledig laden het duurste ontladen. Ontladen alleen als de marge van de cyclus minstens het minimale cyclusverschil is en minstens 1 kWh. Zon- en verbruiksverwachting tellen mee. *Laaddoel zonder ontladen* blijft: komt de accu de komende 24 uur niet boven dat doel en wordt er niet ontladen, dan laden in de goedkoopste kwartieren tussen 00:00 en 09:00. Elke 5 minuten opnieuw doorgerekend; het lopende kwartier blijft staan. **Energiebeheer**: *Planning (doorlopend)* met alle cycli in een tabel (Laden, Ontladen, Dal, Piek, Marge, SoC), smal per cyclus bladeren. **RESS-grafiek**: cyclushaken boven de grafiek en de verwachte SoC als stippellijn. Lost op: laadblok dat niet werd uitgevoerd omdat een wachtblok van een andere cyclus eroverheen lag |
| 60 | **Verwachting in Statistieken**: bij *Vandaag* zijn het huidige en de komende uren gearceerd en dus een verwachting, met de verwachte SoC als gestippelde blauwe lijn vanaf de huidige SoC. Zon uit de zonvoorspelling, verbruik = het gemiddelde van hetzelfde kwartier over de afgelopen 7 dagen, accu laden/ontladen volgens de RESS-planning plus het overschot of tekort. Nieuwe knop **Morgen**: de hele dag als verwachting, met het net per uur. **ESS**: onder de Min SoC-schatting *Zon verwacht: vandaag nog X kWh · morgen Y kWh*. **App**: de statistieken gaan uit de eigen metingen via MQTT naar de app (`robosoft/ress/statistieken/kwartieren` en `/dagen`), zodat de app geen VRM-statistieken meer nodig heeft |
| 59 | **Statistieken op de Cerbo zelf**: de flow meet elke 5 seconden net, zon, accu, laadpaal en SoC en bewaart per kwartier de energiestromen (zoals VRM) in een maandbestand op de Cerbo. De pagina Statistieken gebruikt standaard deze eigen metingen, ook zonder internet of VRM-token; voor periodes zonder eigen metingen VRM. **Nieuwe kolom 7. Gegevens**: bron (Cerbo of VRM), *Terugkijken tot* (1 maand tot onbeperkt, standaard 1 jaar), *Maximale opslag* (10 tot 100 MB, standaard 25 MB; daarboven wordt het oudste maandbestand verwijderd), de gebruikte, verwachte en vrije opslag, en *Geschiedenis uit VRM ophalen*. **Net per kwartier** (bron VRM): kwartieren zonder VRM-waarde tussen het eerste en het laatste afgeronde kwartier worden als 0 getekend, dus geen gaten meer. **ESS**: de schakelaars Dynamic ESS en Zonnebonus staan vóór de naam |
| 58 | **ESS**: accu-animatie kleiner (300 px), tekst links schuift niet meer onder de accu. **Authenticator-code niet opnieuw binnen 1 uur**: na een goede code onthoudt de Cerbo dat voor die browser en dat account; afmelden en weer inloggen of ontgrendelen binnen 1 uur na de laatste activiteit vraagt alleen de pincode. Ander apparaat, ander account of langer dan 1 uur stil = weer de code. Ook: acties in 5. Toegang (zoals een QR-code verwijderen) en het inloggen werden *Geweigerd* als het dashboard via de https-proxy van de Cerbo (poort 1881), Tailscale of een andere poort openstond; de Cerbo kijkt nu naar wat de browser zelf meldt (Sec-Fetch-Site). **Nieuwe kolom 6. API's**: de bron van de stroomprijzen is instelbaar (URL-sjabloon, datumformaat, interval, key, velden, eenheid, herkenning "nog niet vrij"; standaard EnergyZero, precies de werking tot nu toe) met Test, Opslaan en Standaard. Het veld *Prijsbron URL* verhuist hierheen uit kolom 4. **Zonvoorspelling** (Meteoserver, met eigen key): ophalen elke 1 tot 6 uur en per uur de verwachte opbrengst uitrekenen uit richting, hellingshoek, Wp en rendement. In deze build alleen tonen; gebruiken in de planning komt later. Toegangsmodule 1.2.2 op de Cerbo nodig (1.2.2: inloggen en beheeracties werken ook via de https-proxy van de Cerbo, poort 1881, en via Tailscale) |
| 56 | **Rol Gebruiker**: naast Beheerder en Gast; een gebruiker kijkt en bedient, maar kan niet in Instellingen (menu-item verborgen, de Cerbo weigert de bediening). **Toegang aanvragen**: link op het startscherm (schakelaar *Toegang aanvragen toestaan* in 5. Toegang, standaard uit) met naam, pincode 2x en toelichting; de aanvraag staat bovenaan de pop-up Accounts met Goedkeuren (Gast, Gebruiker of Beheerder) en Afwijzen, ook vanuit de app. **App**: inloggen via MQTT (`accounts/inloggen`) met pincode en voor beheerders de Authenticator-code, eigen pincode wijzigen (`accounts/pincode`), accountlijst met aanvragen en rollen. Toegangsmodule 1.2.0 op de Cerbo nodig |
| 55 | **Vergrendelen en Afmelden**: onderaan het zijmenu, onder Instellingen, de knoppen *Vergrendelen* (blauw) en *Afmelden* (rood, met *Weet je het zeker?* Ja/Nee). Vergrendeld = alleen de pincode van dezelfde gebruiker, zonder account kiezen; langer dan 1 uur vergrendeld = eerst ook de Authenticator-code. In *5. Toegang* de keuze *Automatisch vergrendelen na* 5, 10, 15, 30 of 60 minuten of nooit; een onzichtbaar dashboard (computer vergrendeld, ander tabblad, slaapstand) telt als geen activiteit. Stand ook op tabblad *0. Toegang*. Toegangsmodule 1.1.0 op de Cerbo nodig. RESS-grafiek: label *Nu HH:MM* lager, onder de tekst linksboven |
| 54 | App-koppeling: de kWh per kwartier in het schema voor de app is nu de **verwachte energie** (verleden uit de gemeten SoC, ontladen uit het live ontlaadplan of de geplande SoC per kwartier, reservekwartieren 0, laden met vol vermogen tot de doel-SoC, met het ingestelde rendement) in plaats van het maximale omvormervermogen × 15 min. De pop-up *Laad- en ontlaadblokken* in de app toonde daardoor meer kWh dan de accu kan bevatten. Analyse voor de app: *Nog niet gepubliceerd* in plaats van een GESTOPT-regel met lege plekken |
| 53 | **Toegang**: inloggen met accounts (Beheerder of Gast, max 10) en pincode, Authenticator-code voor beheerders, gasten alleen kijken (op de Cerbo gecontroleerd). Nieuw tabblad *0. Toegang* (hoofdschakelaar, standaard UIT) en kolom *5. Toegang* in Instellingen met de pop-ups Accounts en Authenticator. Werkt pas met de toegangsmodule op de Cerbo (map `cerbo/`). Instellingen: altijd 4 kolommen in beeld, pijlen rechtsboven met de kolommen buiten beeld, ook met pijltje links/rechts. Accountbeheer voor de app via MQTT (`robosoft/ress/accounts/*`). Accu-analyse: *morgen: nog niet gepubliceerd* in plaats van een rode GESTOPT-regel met lege plekken |
| 52 | Accuvermogen op de statusregel in kleur (rood uit de accu, groen naar de accu), *Laden* groen en *Ontladen* rood. Kwartierprijzen nog niet vrijgegeven: terugval op uurprijzen, elke 15 min opnieuw tot 21:00, met rode melding onder de grafiek in RESS. Toetsenbord: pijltje links/rechts bladert door de cycli (Energiebeheer) en de periodes (Statistieken); 2x snel links opent/sluit het zijmenu (omhoog/omlaag kiezen, Enter openen, Esc sluiten). Statistieken: vaste volgorde in legenda en staven, overal *SoC*. Ontlaadplan altijd 5 regels; zonder live plan het volgende geplande ontladen |
| 51 | De prognose naast de accu staat er nu ook bij laden (wanneer de doel-SoC van het laadblok bereikt wordt) en bij ontladen (wanneer de Min SoC bij ontladen bereikt wordt) |
| 50 | Menu: *ESS energiebeheer* heet nu **Energiebeheer**, *Planning en tarieven* heet **RESS**; met pijltje omhoog/omlaag blader je door de pagina's. Energiebeheer in twee kolommen zonder lege ruimte (links status, dagschema en de knop *Prijzen en blokken nu herberekenen* onderin; rechts bediening en accu-analyse). Dagschema: voorbije kwartieren grijs, het lopende of eerstvolgende kwartier wit; Dal, Piek en Marge op één regel in de kop. Ontlaadplan: maximaal 5 kwartieren vanaf nu, met de SoC aan het begin van elk kwartier (Kwartier, SoC, Energie, Vermogen, Prijs, gelijke kolommen). Laatste meldingen: 5, met *Meer ›* voor een pop-up met de laatste 25. Min SoC-schatting met datum en tijd (DD-MM-JJJJ HH:MM) en *Bijgewerkt om* |
| 49 | Nieuwe pagina *Statistieken* (menu 2), zoals in de app: Vandaag, Gisteren, Week of Maand uit de VRM-statistieken, met totalen, energie per uur of dag en het net per kwartier of dag; naast *Nu* het live netvermogen. Accu-animatie en accustatus zoals de app: laden vult het volgende balkje en vervaagt, ontladen loopt leeg; *Laden* rood, *Ontladen* groen, *Inactief* oranje (was *Rust*). In de wachtstand pas vanaf 750 W in of uit de accu |
| 48 | ESS energiebeheer: tijdens de wachtstand rechts van de accu een schatting wanneer de Min SoC bereikt wordt (*Met dit verbruik wordt Min SoC 10% bereikt om ongeveer 06:00 uur*), eens per 5 minuten herberekend. Tekst Accu-analyse: *Geen ontlaadplan actief (start na het laadblok)*. Standaardlocatie is nu Groningen (Grote Markt); sla je eigen locatie op in Instellingen > 3. Verouderde uitleg (*Samengevoegd uit…*, oude flownummers) uit de flows verwijderd |
| 47 | Planning: is ontladen met een laadblok tot Max. SoC niet rendabel, dan wordt het laadblok ingekort tot het wel rendabel is (lager laaddoel, bijv. 88%; aantal ontlaadkwartieren naar de geladen energie). Live ontlaadsturing vanaf het eind van het laadblok, eens per 5 minuten herberekend; extra energie (zon) gaat naar *reservekwartieren*. Dal-piek-lijnen ook bij alleen laden |
| 46 | Grafiek *Planning en tarieven*: linksboven het *minimaal benodigde dal-piek verschil*; per cyclus twee grijze stippellijnen van het goedkoopste laadkwartier tot het duurste ontlaadkwartier, met het dal-piek verschil (groen = genoeg voor een cyclus, rood = te weinig) |
| 45 | ESS energiebeheer: de SoC-boog is vervangen door de accu-animatie uit de app (laden/ontladen knipperen), met *SoC* en *Capaciteit* links. Knoppen tonen de ingestelde duur. JK-BMS: *Gezondheid (SoH)*, Product ID en Serienummer erbij, tekst JK-BMS in Overzicht en *Alle ontvangen waarden* weg. Laadblok zonder ontladen: goedkoopste aaneengesloten periode in de eerste 9 uur van de dag (was: rond het goedkoopste kwartier, dat soms laat op de avond lag) |
| 44 | Instellingen opnieuw ingedeeld: eenheden rechts in de vakjes, *Grid setpoint* (alleen-lezen) naast laden/ontladen max, Btw naast Energiebelasting, *Max laadkwartieren* naar kolom 2. *Nachtverbruik* en *Handmatige stand: duur* zelf in te stellen. Nieuw: *Laaddoel zonder ontladen* (standaard 50%). Zonder ontlaadplanning wordt er toch elke dag geladen, tot dat doel; daarna wachtstand tot de volgende laadsessie. Ontladen met zon: het zonvermogen komt bovenop het geplande accuvermogen. *Max ontlaadkwartieren* 0 = geen grens |
| 42–43 | Elke dag een laadblok, ook als ontladen niet rendabel is (tot 50%); opgenomen in build 44 |
| 41 | App-koppeling: naladen-tekst in de status, nachtverbruik en CVL in de instellingen voor de app |
| 40 | Laden begrensd via de **DVCC max laadstroom** (de Cerbo negeert *MaxChargePower* als DVCC aan staat). Compacte JK-BMS-pagina voor CAN-bus |
| 39 | Hotfix laden; nachtverbruik toont *-* zolang er geen meting is |
| 38 | Omvormerlimieten, naladen tot de CVL met zelflerende duur, nachtverbruik meten, volledige JK-BMS-pagina |

## Inhoud

- [Het dashboard in het kort](#het-dashboard-in-het-kort)
- [Wat heb je nodig](#wat-heb-je-nodig)
- [Dataverbruik](#dataverbruik)
- [1. Energiebeheer](#1-energiebeheer)
- [2. Statistieken](#2-statistieken)
- [3. RESS](#3-ress)
- [4. Laadpaal](#4-laadpaal)
- [5. JK-BMS](#5-jk-bms)
- [6. Instellingen](#6-instellingen)
- [7. Toegang](#7-toegang)
- [Achter de schermen: zo rekent RESS](#achter-de-schermen-zo-rekent-ress)
- [Veiligheid en fail-safes](#veiligheid-en-fail-safes)
- [Mappen, tabbladen en importeren](#mappen-tabbladen-en-importeren)

---

## Het dashboard in het kort

Het dashboard staat op `https://<cerbo>:1881/dashboard` (de paden hieronder komen daarachter) en heeft een zijmenu met deze pagina's:

| # | Menu-item | Pad | Waarvoor |
| --- | --- | --- | --- |
| 1 | Energiebeheer | `/ess` | Live status van accu, omvormers en net; bediening (DESS, zonnebonus, handmatige standen); planning (doorlopend); accu-analyse |
| 2 | Statistieken | `/statistieken` | Energie en net per uur, dag of kwartier (Gisteren, Vandaag, Morgen, Week, Maand), met totalen, de verwachting en het live netvermogen; *History*: elke dag terugkijken met kosten per onderdeel |
| 3 | RESS | `/tijdlijn` | Grafiek van de kwartierprijzen van twee dagen met de geplande laad-, ontlaad- en wachtblokken |
| 4 | Laadpaal | `/laadpaal` | Status en bediening van de laadpaal, timer, kosten per kwartier, laadvoorstel en slim laden |
| 5 | JK-BMS | `/jkbms` | Alle gegevens van de JK BMS: cellen, limieten, alarmen en historie |
| 6 | Accugezondheid | `/accugezondheid` | Gezondheid en capaciteit van de thuisaccu, leersessie, historie |
| 7 | Instellingen | `/instellingen` | Negen kolommen: vermogens en SoC, cyclusmarges en tarieven, locatie en VRM, accu en veiligheid, toegang, API's, gegevens, verversen, externe apparaten |

![Zijmenu](docs/readme/0-zijmenu.png)

Onderaan het zijmenu staan:

- **Taalkeuze**: Nederlands, English, Deutsch, Français of Español (tabblad 5.0). De keuze geldt direct voor alle pagina's,
  ook voor de teksten die de flows zelf maken (zoals de actieve modus).
- **Buildregel**: `Pre-release 1.0.0 · Build N · Release DD-MM-JJJJ` en `RoboSoftNL 2026 ©`. Het buildnummer en de datum worden bij elke
  flow-build automatisch bijgewerkt door `tools/alle-flows.py`. De versienaam staat in `tools/versie.txt`.

**Toetsenbord** (niet in invoervelden, keuzelijsten en pop-ups):

| Toets | Werking |
| --- | --- |
| Pijltje omlaag / omhoog | volgende / vorige pagina in het menu |
| Pijltje rechts / links | Energiebeheer: volgende / vorige cyclus (vandaag en morgen samen); Statistieken: volgende / vorige periode, ook in History; Instellingen: kolommen schuiven |
| 2x pijltje links, de tweede keer een halve seconde vasthouden | zijmenu openen of sluiten |
| 2x pijltje rechts, de tweede keer een halve seconde vasthouden | dashboard vergrendelen, zoals de knop in het zijmenu (alleen met Toegang aan en ingelogd) |
| In het *Logboek*: links / rechts, omhoog / omlaag, Esc | andere soort regels kiezen, door de regels lopen, sluiten |
| Zijmenu open: omhoog / omlaag, Enter, Esc | pagina kiezen (blauwe rand), openen en menu sluiten, menu sluiten |

**Handleiding.** Het vraagteken **?** rechts in de bovenbalk (of de toets `?`) opent de handleiding in een paneel naast de pagina; Esc sluit hem.
Er zijn vier tabbladen: *Deze pagina* (klik op een onderdeel en het wordt op het scherm omkaderd), *Zo doe je dat* (stappenplannen;
*Loop met me mee* gaat van pagina naar pagina), *Meldingen* en *Toetsen*. Zoeken gaat door alles heen. In Instellingen staat bij elk veld
een eigen **?** met uitleg, *Nu ingesteld*, *Standaard* en *Toegestaan*. Op een smal scherm vult het paneel het hele scherm en komt de
uitleg bij een aangewezen onderdeel onderin. De rol Gebruiker ziet niets over Instellingen.

![Handleiding naast de pagina](docs/readme/0b-handleiding.png)

Scrollen op een lange pagina kan met PgUp/PgDn, de muis of het scrollwiel. De cycli van vandaag en morgen lopen samen op;
een dag die niet verder kan blijft staan en loopt pas weer mee als de andere dag op dezelfde cyclus staat.

De open pagina ververst zichzelf (standaard elke 5 of 15 seconden, instelbaar in [6.7 Verversen](#67-verversen)). Om het dashboard rustig te houden, wordt een onderdeel
alleen opnieuw naar de browser gestuurd als de inhoud veranderd is, en verder eens per minuut.

---

## Wat heb je nodig

Zonder de eerste vier regels werkt het dashboard niet. De rest is alleen nodig voor het onderdeel dat erbij staat.

| Toevoeging | Nodig voor | Waar |
| --- | --- | --- |
| Victron GX (Cerbo GX) met **Venus OS Large** en Node-RED aan | alles | Remote Console > Venus OS Large. Node-RED 3.0.2 of nieuwer |
| Node-RED-pakket **`@victronenergy/node-red-contrib-victron`** (1.7.29 of nieuwer) | meten en sturen van omvormers, accu en net | zit in Venus OS Large |
| Node-RED-pakket **`@flowfuse/node-red-dashboard`** (1.39.0 of nieuwer), ook wel Dashboard 2.0 | alle schermen | Node-RED > menu > *Manage palette* > *Install*, als het er nog niet staat. Het oude `node-red-dashboard` is iets anders |
| Internetverbinding | stroomprijzen van EnergyZero (geen account nodig) | werkt vanzelf |
| VRM site-id en token | verkoopschema naar VRM, statistieken uit VRM | Instellingen > 3, zie [6.3](#63-locatie-en-vrm) |
| **MQTT** aan op de GX | Laadpaal, JK-BMS, Accugezondheid (grafiek van de omvormers) en de app | GX: Instellingen > Services > MQTT |
| Key van Meteoserver (gratis) | zonvoorspelling, *Zon verwacht* en zon in de planning | meteoserver.nl, daarna Instellingen > 6, zie [6.5](#65-apis) |
| Victron EV Charging Station | Laadpaal en Slim laden | verbonden met de GX |
| JK-BMS via CAN-bus of **dbus-serialbattery** (USB/serieel) | JK-BMS en Accugezondheid | zie [5. JK-BMS](#5-jk-bms) |
| **Toegangsmodule** (`ress-toegang.js` en `ress-toegang-qrcode.js`) | inloggen met accounts, pincode en Authenticator | zie [INSTALL.nl.md](INSTALL.nl.md#6-toegangsmodule-inloggen-optioneel) |
| **Tailscale** op de GX (optioneel, niet van Victron) | dashboard en app onderweg, zonder poorten open te zetten in je router | [TailscaleGX](https://github.com/kwindrem/TailscaleGX), plaatsen met [SetupHelper](https://github.com/kwindrem/SetupHelper), zie [INSTALL.nl.md](INSTALL.nl.md#9-onderweg-via-een-vpn-optioneel) |

Het pakket `victron-vrm-api` is niet nodig: RESS haalt de gegevens uit VRM zelf op.

## Dataverbruik

Gemeten in de demo van build 68 met voorbeeldgegevens, zonder compressie; op je eigen installatie kan het afwijken.

**Internet, altijd (ook als niemand kijkt): minder dan ongeveer 0,5 MB per dag.**

| Dienst | Hoe vaak | Verbruik |
| --- | --- | --- |
| Stroomprijzen (EnergyZero) | morgen vanaf 13:00 elk uur tot ze binnen zijn; vandaag alleen als ze ontbreken | 47 kB per dag met prijzen, meestal 0,05 tot 0,15 MB per dag |
| Zonvoorspelling (Meteoserver) | elke 2 uur, instelbaar van 1 tot 6 uur | geschat hooguit 0,25 MB per dag |
| Verkoopschema naar VRM | elke nacht en na een wijziging | enkele kB per dag |
| Statistieken uit VRM | alleen met VRM als bron, of bij *Geschiedenis uit VRM ophalen* | niet gemeten |

Wat Venus OS zelf naar VRM stuurt, hoort niet bij RESS en is niet meegeteld.

**Dashboard open: ongeveer 4 tot 12 MB per uur per scherm**, afhankelijk van de pagina. Thuis gaat dat over je eigen netwerk; onderweg, via VPN of VRM, telt het
ook als mobiele data. De eerste keer openen kost ongeveer 6 MB extra, daarna bewaart de browser dat meestal. Standaard krijgt alleen de pagina die je
open hebt nieuwe gegevens; een verborgen tabblad of een vergrendelde telefoon krijgt niets. Zet je *Alleen de open pagina verversen* uit, dan worden
alle pagina's ververst en is het ongeveer 26 tot 38 MB per uur. Tempo en verwacht dagtotaal staan in [6.7 Verversen](#67-verversen).

| Pagina | Standaard elke | Per uur als die pagina open staat |
| --- | --- | --- |
| Laadpaal | 5 s | 4 tot 10 MB, bij slim laden tot ongeveer 15 MB |
| Energiebeheer | 5 s, accu-analyse 15 s | 5 tot 9 MB |
| RESS | 15 s | 6 tot 9 MB |
| Accugezondheid | 5 s | 3 tot 7 MB |
| JK-BMS | 5 s | 3 MB |
| Statistieken en Instellingen | 5 tot 10 s | minder dan 1 MB |

**App open en verbonden met de Cerbo: ongeveer 1 tot 5 MB per uur** aan RESS-gegevens, afhankelijk van de pagina; met een app van vóór build 69 ongeveer 2 MB. De eigen gegevens van Victron komen daar nog bij.

---

## 1. Energiebeheer

![Energiebeheer](docs/readme/1-energiebeheer.png)

De startpagina, in twee kolommen. Links het vak **Actuele status en accu** met daaronder de **Planning (doorlopend)**
en onderin de knop **Prijzen en blokken nu herberekenen**; rechts **Bediening en schakelaars** met daaronder de
**Accu-analyse en (ont)laadplan (live)**.

### 1.1 Actuele status en accu

**Accu.** In het midden van het veld staat dezelfde accu als in de app: 20 balkjes voor de laadtoestand (`/Dc/Battery/Soc`
van de GX, 5% per balkje), rood tot 25%, oranje tot 50%, daarboven groen. Bij laden (accuvermogen boven 50 W) vult het
volgende balkje zich steeds van links naar rechts; bij ontladen (onder −50 W) loopt het bovenste balkje leeg. Links staan
*SoC* (bijvoorbeeld *62,4%*) en *Capaciteit*, de inhoud in kWh, bijvoorbeeld *18,0 van 28,9 kWh*:

> inhoud (kWh) = SoC / 100 × gemeten accucapaciteit

Dit verschijnt alleen als er een geldige capaciteitsmeting van de afgelopen 48 uur is (zie
[Effectieve accucapaciteit](#effectieve-accucapaciteit)) en de accucapaciteit is ingevuld. Anders staat er alleen de SoC.

**Toestand van de accu** (kop onder de meter) en de animatie, net als in de app. De richting volgt wat RESS doet; alleen
als RESS wacht of DESS aan staat, telt het gemeten accuvermogen `/Dc/Battery/Power`:

| Situatie | Toestand | Kleur | Animatie |
| --- | --- | --- | --- |
| RESS laadt (ook handmatig), of het accuvermogen is ≥ 750 W in de wachtstand / ≥ 5 W bij DESS | Laden | groen | het volgende balkje is kort leeg, vult van links naar rechts, blijft even vol en vervaagt (1,2 s) |
| RESS ontlaadt (ook handmatig), of het accuvermogen is ≤ −750 W in de wachtstand / ≤ −5 W bij DESS | Ontladen | rood | het bovenste balkje loopt van rechts naar links leeg en blijft even leeg (1,2 s) |
| daartussen | Inactief | oranje | geen |
| geen waarde | Onbekend | grijs | geen |

De grens van 750 W in de wachtstand zorgt dat de accu pas als laden of ontladen telt als huisverbruik of zon er echt
veel in of uit laat lopen.

Rechts staat het vermogen in W (zonder teken), in elke stand in kleur: **rood** als er stroom uit de accu gaat, **groen** als er stroom naar de accu gaat (onder 5 W zonder kleur).

**Prognose naast de accu.** Rechts van de accu staat, als RESS stuurt, een schatting wanneer het doel bereikt wordt, met
daaronder *Bijgewerkt om 15:20*:

| Stand | Doel | Voorbeeld |
| --- | --- | --- |
| Wachten | Min SoC van dat moment | *Met dit verbruik wordt Min SoC 10% bereikt om ongeveer 19-12-2026 06:00 uur* |
| Ontladen | Ontladen minimum SoC | *Met dit ontlaadvermogen wordt Min SoC 35% bereikt om ongeveer 18-12-2026 16:20 uur* |
| Laden | doel-SoC van het laadblok; bij handmatig laden de Maximum SoC bij laden | *Met dit laadvermogen wordt 94% bereikt om ongeveer 19-12-2026 04:10 uur* |

De flow neemt het gemiddelde accuvermogen van de laatste 5 minuten:

> tijd tot doel = |SoC − doel-SoC| / 100 × accucapaciteit / gemiddeld accuvermogen

Als accucapaciteit geldt de gemeten capaciteit van de afgelopen 48 uur, anders de ingestelde. Bij een andere stand begint
de meting opnieuw: na 1 minuut staat er een eerste schatting, daarna wordt hij eens per 5 minuten vernieuwd. Bij gepland
ontladen stopt RESS aan het eind van de ontlaadkwartieren, dus soms eerder dan het geschatte tijdstip.

**Zon verwacht.** Daaronder, gescheiden door een lijntje, de verwachte zonne-opbrengst uit de zonvoorspelling (Instellingen > 6. API's),
in oranje: *Zon verwacht: vandaag nog 4,8 kWh · morgen 6,4 kWh*. *Vandaag nog* is de som van de resterende uren van vandaag.

Het vak blijft leeg bij DESS, tijdens naladen (dan is het doel een spanning), als de accu de verkeerde kant op of met minder
dan 50 W gaat, als het doel al bereikt is of als de accucapaciteit niet is ingevuld.

**Regels in de tabel:**

| Regel | Inhoud | Bron |
| --- | --- | --- |
| Accu | spanning (V) · stroom (A) · temperatuur (°C) | `/Dc/Battery/Voltage`, `/Current`, `/Temperature` |
| Omvormers | systeemstatus en vermogen (*laden*, *leveren* of *rust* met W) | `/SystemState/State`, `/Dc/Vebus/Power` |
| Net | som van L1 + L2 + L3 in W met *afname* of *teruglevering* (teruglevering in groen) | `/Ac/Grid/L1..L3/Power` |
| Actieve modus | een eigen regel per apparaat, ook in rust (vanaf build 64): **Thuisaccu** (*Laadt*, *Ontlaadt*, *Wachtstand* of *Wachtstand, laadt/levert … W* vanaf 750 W) met daaronder de modustekst; **Laadpaal** (*Laadt … W*, *Laadt … W op zon*, *Gepland 01:30 – 05:57*, *Wacht op auto*, *Geen auto aangesloten*) met profiel, SoC van-naar, klaar rond en resterende kWh, en waar het vermogen vandaan komt; **Zonopbrengst** (*Levert … W* vanaf 50 W, *Geen opbrengst*, *Onbekend* bij een meting ouder dan 2 minuten) met de verdeling (eerst huis, dan auto, dan thuisaccu, rest naar het net; berekend) en de verwachting. Kleur links: groen laadt, rood ontlaadt, geel levert, blauw gepland, grijs rust. Een apparaat dat er niet is, krijgt geen regel. De modustekst is bijvoorbeeld `LADEN [NACHT] (00:00-04:45) \| 6000W \| MinSoC: 10% \| accu max 6000W, net tot 13750W` of `NALADEN tot 57,00 V (12/60 min, nu 56,80 V)`; staat DESS aan, dan *VRM Dynamic ESS (Automatisch)*. Tijdens de wachtstand staat er ook wanneer het volgende laden of ontladen begint, bijvoorbeeld *Volgende: laden om 02:30 (morgen)*. | tabblad 2.0 |
| Grid setpoint en min SoC | het setpoint en de minimum SoC die nu naar de GX gaan (tijdens laden staat het setpoint op de aansluitlimiet, zie [Laden en ontladen via de omvormerlimieten](#laden-en-ontladen-via-de-omvormerlimieten)); bij DESS *Beheerd door VRM DESS* | tabblad 2.0 |
| Zonuren en zonnebonus | zonsopkomst – zonsondergang (afgerond op kwartieren) en of de zonnebonus aan staat | tabblad 1.0 |

Live waarden worden alleen getoond als ze in de laatste 2 minuten zijn binnengekomen; anders staat er "-".
Staat de systeemstatus op *VE.Bus-fout*, dan wordt de regel Omvormers rood.

De systeemstatus wordt vertaald: Uit, Laag vermogen, VE.Bus-fout, Bulkladen, Absorptie, Druppelladen, Opslag, Egaliseren,
Doorlussen, Omvormen, Ondersteunen, Accu-onderhoud, Externe sturing (ESS), Ontladen, Onderhoud, Herladen, Gepland laden.

### 1.2 Bediening en schakelaars

| Bediening | Wat gebeurt er |
| --- | --- |
| **Dynamic ESS** (schakelaar) | *Aan* = VRM Dynamic ESS stuurt (DESS Mode 1). *Uit* = RESS stuurt met de eigen kwartierblokken (DESS Mode 0). Zie [Omschakelen tussen DESS en RESS](#omschakelen-tussen-dess-en-ress). |
| **Zonnebonus** (schakelaar) | Rekent tussen zonsopkomst en zonsondergang met de zonnebonusformule voor de verkoopprijs. Het verkoopschema naar VRM en de prijzen worden direct opnieuw berekend. |
| **Handmatig laden** | Laadt met het laadvermogen van dat moment (dag of nacht), ongeacht de planning. |
| **Handmatig ontladen** | Ontlaadt met het ontlaadvermogen van dat moment, tot de minimum SoC bij ontladen. |
| **Handmatig wachtstand** | Houdt de accu in de wachtstand (wacht-setpoint, wacht-MinSoC). |
| **Stop handmatig** | Beëindigt de handmatige stand. De planning (of DESS) neemt het weer over. |
| **+15 min verlengen / −15 min verkorten** | Schuift het einde van de handmatige stand. De stapgrootte is instelbaar (standaard 15 min). |

Op de knoppen staat de ingestelde duur, bijvoorbeeld *Handmatig laden (60 min)*; na een wijziging in Instellingen binnen 15 seconden.
De knop van de actieve stand kleurt **groen**, de andere **blauw**. Zonder handmatige stand is *Stop handmatig* groen.
De kleuren worden elke 5 seconden bijgewerkt.

**Regels van de handmatige stand** (centraal beheerd in tabblad 1.0):

- De duur is *Handmatige stand: duur* uit Instellingen > 4 (standaard **60 minuten**), altijd binnen de minimale en maximale duur (standaard 15 en 240 minuten).
- Verlengen kan tot maximaal *nu + maximale duur*. Verkorten tot 0 min beëindigt de stand.
- Stond DESS aan bij het starten, dan gaat DESS tijdelijk uit en daarna **automatisch weer aan** zodra de stand verloopt
  of gestopt wordt. Wissel je tussen laden, ontladen en wacht, dan blijft de oorspronkelijke DESS-stand onthouden.
- Zet je zelf DESS aan of uit, dan vervalt de handmatige stand zonder DESS terug te zetten.
- **Handmatig laden stopt definitief** zodra de SoC de *Maximum SoC bij laden* bereikt (als die lager is dan 100%).
- **Handmatig ontladen** stopt (wachtstand) bij de *Ontladen minimum SoC*, en ook als de SoC onbekend, verouderd of bevroren is.
- Elke 15 seconden wordt gecontroleerd of de stand verlopen is.

### 1.3 Planning (doorlopend)

Alle geplande **cycli** van nu tot de laatste bekende prijs (vandaag en, vanaf ± 13:00, morgen), ook als een cyclus over
middernacht loopt. Een cyclus is laden en daarna ontladen; een cyclus zonder laden ontlaadt energie die al in de accu zit,
een cyclus zonder ontladen is *alleen laden*. Bovenaan: tot wanneer er prijzen zijn, de SoC bij het plannen en het tijdstip van berekenen.

**Genoeg voor het huis (vanaf build 69).** RESS houdt altijd genoeg in de accu voor het huis tot het volgende laden en kijkt daarvoor 48 uur vooruit. Voor de uren na de laatste
bekende prijs rekent hij met de gemiddelde prijs van hetzelfde tijdstip over de afgelopen 7 dagen. Onder de kop staat dan *Daarna voorlopig: laden …*. Zodra de nieuwe
prijzen er zijn, plant RESS opnieuw. Ontladen naar het net gebeurt alleen op echte prijzen.

| Kolom | Betekenis |
| --- | --- |
| # | nummer van de cyclus; de lopende of eerstvolgende heeft een wit streepje, voorbije zijn grijs |
| Laden (blauw) | van het eerste tot het laatste laadkwartier, bijv. *di 22-12 23:30 – wo 23-12 05:30*, met het aantal kwartieren (*met wachtkwartieren* als er tussendoor niet geladen wordt) |
| Ontladen (groen) | van het eerste tot het laatste ontlaadkwartier, met het aantal kwartieren |
| Dal | gemiddelde inkoopprijs van de laadkwartieren |
| Piek | gemiddelde netto verkoopprijs van de ontlaadkwartieren |
| Marge | piek − dal (zonder laden: piek − de prijs van de energie in de accu) |
| SoC | SoC aan het begin → na het laden → na het ontladen |

Op een smal scherm (telefoon) staat één cyclus tegelijk, met de pijlen (*Cyclus 1 van 3*) of pijltje links/rechts op het
toetsenbord om te bladeren. Daar staan de laad- en ontlaadkwartieren als tijden (*di 23:30-00:00, wo 01:15-02:30, …*):
voorbij in grijs, het lopende in vet wit.

Onder de planning, onderin het vak, staat de knop **Prijzen en blokken nu herberekenen**. Een pop-up toont dat RESS bezig is en daarna de uitkomst: hoeveel prijzen er zijn en wanneer
het volgende laden en ontladen is, of waarom het niet lukte. Hij sluit na 8 seconden vanzelf.

Is er een handmatige stand actief, dan verschijnt bovenaan een balk (blauw voor laden, groen voor ontladen, oranje voor
wacht) met de eindtijd en de resterende minuten. Kwartieren van vandaag die in dat tijdvenster vallen, krijgen
**(aangepast)** achter de tijd.

Zonder rendabele cycli staat er *Geen rendabele cycli; de accu staat in de wachtstand*.

### 1.4 Accu-analyse en (ont)laadplan (live)

Een controlepaneel dat elke 15 seconden wordt bijgewerkt.

| Regel | Inhoud | Kleur |
| --- | --- | --- |
| SoC-uitlezing | *OK: 62,4%*; *Verouderd* als er 60 s geen waarde kwam; *Bevroren op x%: ontladen gepauzeerd*; *Onbekend* | groen of rood |
| Accucapaciteit | gemeten capaciteit, ingestelde capaciteit, laatste meting (bij laden of ontladen) en hoe lang geleden | oranje als de gemeten capaciteit onder 90% van de ingestelde ligt |
| Laatste laadblok | SoC aan het eind van het laatste laadblok tegenover de berekende SoC, met de afwijking | oranje bij 3% of meer te laag |
| Prijzen ophalen | per dag *OK* met tijd en aantal kwartieren (bijvoorbeeld 96/96), *OK (uurprijzen, volgende poging hh:mm)*, *nog niet gepubliceerd*, *wordt opgehaald vanaf 13:00*, of *FOUT* met poging x/9 en het tijdstip van de volgende poging, of *GESTOPT* | rood bij een fout |
| Na ontladen | de ondergrens van de eerstvolgende cyclus met ontladen, bijvoorbeeld *23% (3,9 kWh huisverbruik tot 01:15, dan laden)* (vanaf build 63) | |

**(Ont)laadplan (live)** (vanaf build 64; tot en met build 63 alleen het ontlaadplan). In de kop per cyclus wanneer er berekend is,
bij welke SoC, het ontladen en waar het stopt, en hoeveel energie beschikbaar en gepland is (met tekort of overschot). Daaronder de eerstvolgende
**5 kwartieren** met laden of ontladen, vanaf het lopende kwartier: **Kwartier**, **Stand** (laden blauw, ontladen oranje, wacht grijs), **Prijs**,
**Vermogen** en **SoC** (verwachte SoC aan het begin van het kwartier). Ontladen gebruikt de live verdeling (zie [Live ontlaadsturing](#live-ontlaadsturing)),
laden en de rest de doorlopende planning. Elk wachtkwartier ertussen heeft een eigen regel.
Met *Toon alle kwartieren (n)* klap je de hele lijst uit, met *Toon minder* weer in. Zonder gepland laden of ontladen:
*Geen ontlaadplan actief* met streepjes.

**Laatste meldingen.** De vijf nieuwste meldingen uit alle flows; met **Meer ›** opent een pop-up met de laatste 25
(nieuwste eerst), net als in de app (fouten rood, waarschuwingen oranje), bijvoorbeeld een
mislukte prijsophaling, een laadblok dat niet vol kwam of een mislukte VRM-update. Dezelfde melding wordt binnen 10 minuten
niet herhaald; er worden maximaal 50 meldingen bewaard.

---

## 2. Statistieken

![Statistieken](docs/readme/2-statistieken.png)

Dezelfde statistieken als in de app. **Bron** (keuze in [7. Gegevens](#66-gegevens)): standaard de **eigen metingen van de
Cerbo**; met bron VRM (of voor een periode zonder eigen metingen) de **VRM-API** met het VRM site-id en de token uit
Instellingen > 3 (zie [Locatie en VRM](#63-locatie-en-vrm)). Onderaan staat welke bron gebruikt is.
De knoppen voor de periode en de datum van *History* blijven bovenaan staan als je naar beneden schuift (vanaf build 77).

**Eigen metingen.** Elke 5 seconden leest de flow (tabblad 3.0, groep 3.1) het netvermogen (L1+L2+L3), het zonvermogen,
het accuvermogen (`/Dc/Battery/Power`), de laadpaal en de SoC. Het verbruik is net + zon − accu. De energie wordt per
kwartier opgeteld en verdeeld zoals VRM: zon eerst naar het verbruik, dan naar de accu, de rest naar het net; accu-ontladen
eerst naar het verbruik, de rest naar het net; netafname eerst naar het verbruik, de rest naar de accu. Elk afgerond
kwartier gaat in het maandbestand `/data/home/nodered/.node-red/ress-statistieken/JJJJ-MM.json` (± 50 bytes per kwartier,
± 140 kB per maand). Na een herstart worden de bestanden weer ingelezen; alleen de minuten dat Node-RED niet draaide ontbreken.

**Periode.** Bovenaan kies je *Gisteren*, *Vandaag*, *Morgen*, *Week* (de laatste 7 dagen), *Maand* (de laatste 30 dagen) of *History*, ook met pijltje links/rechts. *Morgen* is grijs tot de tarieven van morgen bekend zijn; klik je erop, dan staat er wanneer die komen. Om middernacht gaat de pagina vanzelf over naar de nieuwe dag; bij *History* blijft de gekozen datum staan.

![History](docs/readme/2b-history.png)

**History** (vanaf build 64): één dag terugkijken uit de eigen metingen. Met ‹ › een dag terug of verder, met de datum een
kalender met het bedrag per dag (groen ontvangen, − betaald, grijs geen gegevens). Bovenaan vier totalen: *Betaald aan het net*, *Ontvangen van het net*,
*Dag kostte* en *Voordeel door zon en accu* (ten opzichte van alles uit het net). Daaronder uitklapbare onderdelen (*Alles uitklappen / inklappen*; vanaf build 74 bij het openen allemaal dicht),
elk met een donkergrijze balk met de hoofdgetallen: **Thuisaccu** (geladen en ontladen, kosten en opbrengst, slijtage, resultaat, grafieken laden/ontladen
en SoC, sessies), **Auto** (uit net, zon en thuisaccu, laadsessies met auto en accu van-naar uit slim laden), **Huisverbruik** (per uur, nacht, hoogste
kwartier, vorige 7 dagen), **Zon** (waar het heen ging, voorspeld en gehaald), **Net** (per uur), **Stroomprijzen** (per kwartier, met wat de accu deed)
en **Accugegevens en meldingen** (laagste en hoogste celspanning, temperatuur, tijd geladen/ontladen/wachtstand, meldingen van die dag).
Huis en auto delen net, zon en accu naar verhouding; zon is gratis, energie uit de accu kost wat het laden kostte. Prijzen per kwartier, celspanning,
temperatuur en meldingen worden bewaard vanaf build 64 (jaarbestand `ress-statistieken/dagen_JJJJ.json`); voor oudere dagen alleen kWh.

**Laadvermogen tijdens het laden** (vanaf build 75). Klap onder *Auto* een laadsessie open en je ziet het gemeten vermogen per 10 seconden, met de ingestelde laadstroom gestippeld en het doorladen na 100% apart gekleurd.
Wijs of tik in de grafiek voor de waarden. RESS meet elke 10 seconden en bewaart dat eerst in het geheugen; elke 15 minuten gaat het in één keer naar `ress-statistieken/laden_JJJJ-MM.jsonl`, dus er wordt weinig geschreven.
Valt de stroom uit, dan ben je hoogstens die 15 minuten kwijt. De bestanden blijven net zo lang staan als de andere metingen (Instellingen > 7). Sessies van vóór build 75 tonen gemiddelden per kwartier.

**Verwachting** (Vandaag en Morgen). Gearceerde staven zijn een verwachting, massieve staven gemeten. Bij *Vandaag* zijn het
huidige uur (gemeten deel plus de verwachting voor de rest van het uur) en de komende uren gearceerd; bij *Morgen* de hele dag,
en dan zijn de totalen en het net (per uur, gestippeld) ook verwachting. De verwachte SoC is een gestippelde blauwe lijn die bij
de huidige SoC begint. De flow rekent per kwartier vanaf nu tot het einde van morgen:

| Onderdeel | Verwachting |
| --- | --- |
| Zon | uit de zonvoorspelling (Instellingen > 6. API's) |
| Verbruik | gemiddelde van hetzelfde kwartier over de afgelopen 7 dagen (eigen metingen, zonder laadpaal) |
| Accu laden | in een gepland laadblok: laad-setpoint + zon − verbruik, tot de doel-SoC van het blok |
| Accu ontladen | in een gepland ontlaadkwartier: wat boven de *Ontladen minimum SoC* zit, verdeeld over de resterende ontlaadkwartieren |
| Wachtstand | zon − verbruik (+ wacht-setpoint) in of uit de accu, tussen de *Wachtstand minimum SoC* en 100% |
| Laadpaal (vanaf build 74) | een gestarte planning (Start/stop, Stop of Slim laden): wat de auto nog gaat laden, met de verwachte kosten in de tegel *Laadpaal*. Bij Stop zonder *Auto en doel* rekent RESS tot de stoptijd; is de auto eerder vol, dan wordt het minder |

De capaciteit is de gemeten capaciteit (als die vers is) of de ingestelde. Is de planning voor morgen nog niet bekend (prijzen
meestal na 13:00), dan rekent Morgen alleen met de wachtstand en staat dat onderaan de pagina. Zijn de prijzen er wel, maar is het prijsverschil te klein voor een cyclus, dan staat dat er ook.

**Totalen** over de gekozen periode, in twee groepen: *Net afname* (rood) en *Teruglevering* (groen), en daarnaast *Verbruik*,
*Accu geladen*, *Accu ontladen*, *Laadpaal* en *Zon*.

**Bedragen** (vanaf build 73, met de eigen metingen van de Cerbo). Onder de kWh staat bij elke tegel wat het kostte of opbracht, en daaronder de gewogen gemiddelde prijs per kWh. Er zijn twee groepen:

| Groep | Tegel | Wat het bedrag betekent |
| --- | --- | --- |
| **Echt betaald en ontvangen** | Net afname | wat je het net betaalde: elk kwartier tegen de inkoopprijs van dat kwartier |
| | Teruglevering | wat je van het net kreeg, tegen de verkoopprijs. Rechtsboven staat het saldo van deze twee |
| **Verdeling over je installatie** | Verbruik | wat het huis kostte: stroom van het net tegen inkoop, uit de accu tegen de gemiddelde laadprijs, zon gratis |
| | Accu geladen | wat het laden uit het net kostte; zon is gratis |
| | Accu ontladen | de waarde: verkocht aan het net, of bespaarde inkoop. Zonder aftrek van laadkosten en slijtage |
| | Laadpaal | wat de auto kostte, op dezelfde manier als het huis |
| | Zon | de waarde: bespaarde inkoop plus verkoop. Zon die naar de accu ging, telt pas bij het ontladen |

De tweede groep is een berekening en overlapt met de eerste: tel die bedragen dus niet op bij het net. De regels zijn gelijk aan die van *History*. Vaste kosten tellen niet mee.
Zijn van een dag geen prijzen bewaard, dan staat erbij over hoeveel dagen het bedrag gaat. Prijzen van dagen van vóór build 64 haalt RESS eenmalig op en rekent hij om met je huidige formules. Met bron VRM zie je alleen kWh. Bij *Morgen* zijn de bedragen een verwachting.

**Energie per uur** (Gisteren, Vandaag) of **per dag** (Week, Maand): per tijdvak staven naast elkaar in de volgorde van de legenda:
verbruik (paars), accu laden (rood), accu ontladen (groen), laadpaal (geel) en zon (oranje), met de laadtoestand van de accu als blauwe
lijn op de rechteras (0–100%). Bij Week en Maand is de energie het dagtotaal en de SoC het daggemiddelde. Bij Vandaag is
het huidige uur gemarkeerd met *Nu*.

Vanaf build 78 staat in de legenda bij elke soort ook het totaal, gelijk aan de tegels. Bij de accu staat de stand van dat moment (Vandaag), de stand aan het eind van de dag (Gisteren en Morgen) of het gemiddelde (Week en Maand). Bij *Morgen* is alles gearceerd, want het is een verwachting; een streepje betekent dat RESS het nog niet weet.

**Net per kwartier** (Gisteren, Vandaag) of **per dag** (Week, Maand): de netto netenergie als lijn, rood boven 0
(afname) en groen onder 0 (teruglevering); de kleur wisselt precies op de nullijn. Naast de legenda staan de totale
afname en teruglevering. Bij Vandaag staat naast *Nu* het **live netvermogen** van de GX (L1+L2+L3), elke 5 seconden
ververst: rood bij afname, groen bij teruglevering.

| Grootheid | Berekening (VRM-codes: P = zon, G = net, B = accu; c = naar verbruikers, b = naar accu, g = naar net) |
| --- | --- |
| Verbruik | Gc + Pc + Bc, min de laadpaal (zodat een laadsessie niet dubbel telt) |
| Zon | Pc + Pb + Pg |
| Accu laden / ontladen | Gb + Pb / Bc + Bg |
| Net afname / teruglevering | Gc + Gb / Pg + Bg |
| Laadpaal | `evE` uit `live_feed_kwh` |
| Accu (SoC) | `bs` (gemiddelde per tijdvak) |

De gegevens worden alleen opgehaald als de pagina open is: bij openen, bij het kiezen van een periode en daarna elke 5
minuten. Een antwoord van minder dan 4 minuten oud komt uit het geheugen. VRM verwerkt metingen met wat vertraging, dus
het laatste uur kan nog ontbreken. Lukt het ophalen niet, dan blijven de laatst bekende gegevens staan met een melding.
VRM laat kwartieren weg waarin niets van of naar het net ging; in *Net per kwartier* tellen die als 0.

---

**Naar de app.** Tabblad 6.0 stuurt de eigen metingen van 3.0 elke minuut naar de app (retained), zodat de app thuis en via VPN geen VRM-statistieken nodig heeft:

| Onderwerp | Richting | Inhoud |
| --- | --- | --- |
| `robosoft/ress/statistieken/kwartieren` | naar de app (retained) | gisteren en vandaag per kwartier, met het lopende kwartier; Wh verdeeld zoals VRM |
| `robosoft/ress/statistieken/dagen` | naar de app (retained) | de laatste 30 dagen tot en met gisteren, per dag, bij elk nieuw kwartier |
| `robosoft/ress/statistieken/kosten` | naar de app (retained) | de bedragen van Gisteren, Vandaag, Morgen, Week en Maand, zoals op de pagina (vanaf build 73) |

## 3. RESS

![RESS](docs/readme/3-ress.png)

Eén grote grafiek over **twee dagen**: vandaag en morgen. Na middernacht blijft de vorige dag links staan, totdat de
prijzen van de nieuwe dag binnen zijn; dan schuift de grafiek een dag op.

**Bovenin:**

- Legenda: Laden (blauw), Ontladen (groen), Wachtstand (oranje), Inkoop (doorgetrokken blauwe lijn),
  Verkoop (gestippelde groene lijn), SoC (doorgetrokken lijn, de gemeten SoC in de verstreken tijd, vanaf build 64),
  Verwachte SoC (stippellijn vanaf nu) en Nu (rode lijn met de huidige tijd). Een laadkwartier is half geel als de accu dan ook met zon laadt (gemeten of verwacht, vanaf build 67). Boven de grafiek haken per cyclus (*Cyclus 1*, *Cyclus 2*, …).
- Rechts: *Planning gemaakt HH:MM · gecontroleerd HH:MM*. "Gemaakt" is het laatste moment waarop de blokindeling echt
  veranderde, "gecontroleerd" het laatste moment waarop opnieuw gerekend is. Was dat niet vandaag, dan staat de datum erbij.
- Per dag: datum, **Dal** (laagste inkoopprijs), **Piek** (hoogste verkoopprijs) en het aantal cycli.

**De grafiek:**

- Twee prijslijnen per kwartier: de **inkoopprijs** (wat je betaalt) en de **verkoopprijs** (wat je terugkrijgt), beide all-in
  volgens de tariefformules uit Instellingen > 2. De verkooplijn springt omhoog tijdens de zonuren als de zonnebonus aan staat.
- Labels bij de laagste inkoopprijs en de hoogste verkoopprijs per dag (vet), en elke 3 uur de inkoopprijs. Labels overlappen nooit.
- Paarse lijn = middernacht, rode lijn = nu. Een rode stippellijn markeert €0,00 als er negatieve prijzen zijn.
- Linksboven: **Minimaal benodigde dal-piek verschil**, het verschil tussen verkoop- en inkoopprijs dat nodig is voor een cyclus:

  > minimaal verschil = (dal + minimaal cyclusverschil + accu slijtagekosten) / rendement − dal

- **Dal-piek per cyclus:** voor elke cyclus (laad- en ontlaadsessie) van beide dagen twee grijze stippellijnen, van het
  goedkoopste inkoopkwartier in het laadblok tot het duurste verkoopkwartier in het ontlaadblok: de onderste op de hoogte
  van het dal, de bovenste op de hoogte van de piek. Onder de bovenste lijn staat het verschil (piek − dal), **groen** als
  het minstens het minimaal benodigde verschil is, anders **rood**. Let op: de planning rekent strenger, met het duurste
  kwartier van het laadblok (zie [Planning](#doorlopende-planning-vanaf-build-61)).
- De y-as schaalt automatisch op de prijzen van beide dagen.

**De blokbalk** onder de grafiek toont per kwartier wat de planning doet: blauw = laden, groen = ontladen,
oranje = wachtstand, donkergrijs = nog geen prijs. Een actieve handmatige stand overschrijft in de balk de kwartieren
van nu tot het einde van die stand.
Vanaf build 75 laat een **roze** strook onderin de balk zien wanneer de auto laadt: gepland (gearceerd) en al geladen (vol).

**Detail kwartier.** Beweeg over een kwartier (of tik erop) voor de details:

```
16-12 18:15-18:30 | Ontladen (82%) | Inkoop: €0,3120 | Verkoop: €0,3260
```

Bij laden staat het SoC-doel (de maximum SoC), bij ontladen de verwachte SoC na dat kwartier, bij wachten de wacht-MinSoC.

**Uurprijzen.** Zijn de kwartierprijzen van een dag nog niet vrijgegeven, dan staat onder *Detail kwartier* een rode
melding, bijvoorbeeld *19-12-2026: nog uurprijzen, de kwartierprijzen zijn nog niet vrijgegeven. Laatste poging 18-12-2026
17:04, volgende 17:19.* (zie [Prijzen ophalen](#prijzen-ophalen)). In de grafiek is de lijn dan een trap per uur.

**Prijzen en blokken nu herberekenen.** Haalt de prijzen van vandaag en morgen direct opnieuw op en rekent de blokken
opnieuw uit (zelfde knop als op de startpagina).

Zomer- en wintertijddagen worden goed verwerkt: de grafiek volgt het echte aantal kwartieren (92, 96 of 100).
Zijn de prijzen van morgen er na 13:00 nog niet, dan staat onder de grafiek (of in de lege helft) waarom, en wanneer RESS het opnieuw probeert.

---

### Verloop: gepland en werkelijk (vanaf build 80)

![Verloop](docs/readme/3b-verloop.png)

De knop **Verloop** staat onder de gekleurde balk. Je kunt per dag terug met de pijltjes.

- **Bovenaan** staan geladen, ontladen, zon en verbruik: wat er echt was en wat gepland was. Het witte streepje is het plan. Daaronder het verschil in procenten, ook over 7 dagen.
- **De lijst** toont per kwartier gepland en werkelijk. Kwartieren die goed gingen staan samen op één regel; klik erop om ze te zien. Met de knoppen erboven kies je Laden, Ontladen, Wachtstand of Alleen afwijkingen.
- **Rood** is minder dan de helft van de geplande energie, zonder bekende reden. **Oranje** is meer dan 20% anders dan gepland. Kleine verschillen, tot 0,3 kWh, tellen niet mee.
- **Bekende redenen** zijn bijvoorbeeld: laaddoel bereikt, energie bewaard voor het huis, handmatige stand, leersessie, Dynamic ESS aan, of een accu die minder toelaat. Ze geven geen waarschuwing.
- **Zonnepanelen**: het gemeten rendement van de laatste 14 bruikbare dagen, en van dezelfde tijd een jaar eerder. Dit getal staat los van *Automatisch bijstellen*, dus ook een langzame achteruitgang valt op. Het heeft minstens 5 bruikbare dagen nodig.
- De planning wordt bewaard vanaf build 80. Van eerdere dagen zie je alleen de meting.

**Waarschuwing.** RESS kijkt binnen een minuut na elk kwartier of de energie echt in of uit de accu is gegaan. Op elke pagina komt een pop-up bij:

- 2 rode kwartieren achter elkaar (een wachtkwartier ertussen telt niet mee);
- 3 rode kwartieren binnen 3 uur;
- meer dan een kwart en minstens 1 kWh te weinig binnen 3 uur.

![Waarschuwing](docs/readme/3c-waarschuwing.png)

*Gezien* sluit de pop-up in deze browser. Gaat er daarna nog een kwartier mis, dan komt hij terug. Zolang het niet is opgelost staat er een rood uitroepteken op de knop **Verloop**.

**Uit de pas.** Wijkt zon, verbruik, laden of ontladen op 5 van de laatste 7 dagen dezelfde kant op af (meer dan 20% en 2 kWh), dan staat dat in Verloop en één keer bij *Laatste meldingen*. RESS past zelf niets aan.

## 4. Laadpaal

![Laadpaal](docs/readme/4-laadpaal.png)

Bediening van de Victron-laadpaal (EV Charging Station) via MQTT op de Cerbo, met een timer die op de Cerbo zelf loopt.
Dashboard en RESS-app gebruiken **dezelfde timer** (topic `robosoft/evtimer/*`); de telefoon hoeft dus niet aan te staan.
Die timer zit sinds build 73 in RESS zelf (tabblad 7.0, groep *Laadtimer*). Staat het oude tabblad *Victron custom laadplanner* er nog, verwijder dat dan en klik op **Deploy**; tot die tijd stuurt RESS de laadpaal niet dubbel aan.

### 4.1 Status

Modus van de laadpaal (Handmatig, Auto of Gepland) en zes waarden:

| Waarde | Bron |
| --- | --- |
| Status | Niet verbonden, Aangesloten, **Laden** (groen), Geladen, Wacht op zon, Wacht op start, Lage SoC, of een foutmelding (aardfout, lekstroom, oververhit, …) |
| Vermogen | `Ac/Power` (W) |
| Stroom | ingestelde laadstroom `SetCurrent` (A) |
| Sessie | geladen energie in deze sessie (kWh) |
| Laadtijd | duur van de sessie (u:mm) |
| Timer | *start over 4:26 u*, *stop over 1:15 u* of *wacht op auto* (oranje) |

### 4.2 Bediening

- **Start / Stop.** Zonder planning: *Start laden* en *Stop laden* (stoppen vraagt om bevestiging). Met een planning:
  *Start timer* activeert de planning; *Stop timer* zet hem weer uit (de planning blijft staan tot je de pagina verlaat). Laadt de auto volgens
  de planning, dan wordt de rechterknop *Stop laden*. Start/stop werkt alleen in de modus Handmatig van de laadpaal.
- **Laadstroom.** 6 A tot de maximale stroom van de laadpaal, in stappen van 1 A. De nieuwe waarde gaat na 0,7 s pauze naar de laadpaal.
- **Timer-stand:**

  | Stand | Betekenis |
  | --- | --- |
  | Uit | geen planning |
  | Start/stop | laden van starttijd tot stoptijd |
  | Stop | nu laden, stoppen op de stoptijd |
  | Slim laden | Node-RED plant en stuurt de auto naast de thuisaccu (vanaf build 64, zie 4.4) |
  | 🗑 | planning wissen (met bevestiging), ook op de Cerbo |

  De stand kan niet gewijzigd worden terwijl de timer geactiveerd is of loopt.
- **Opslaan bij Start timer** (vanaf build 71). Wat je kiest bij *Timer-stand*, de tijden en *Slim laden* is eerst alleen een voorstel op het scherm: RESS rekent kosten en verwachte SoC uit, maar bewaart niets.
  Pas *Start timer* slaat alles op. Wissel je eerder van pagina of ververs je, dan staat alles weer op de standaard: *Uit*, 10 A, laden tot 100%, klaar om 07:00 en een lege accu bij aanvang. Autoprofielen blijven bewaard.
  Klik je vlak na een wijziging op *Start timer*, dan rekent RESS eerst en start daarna met de nieuwe waarden (vanaf build 72). Past het niet, dan kies je eerst wat er moet gebeuren.
  Loopt de timer al, dan gaan wijzigingen meteen naar de Cerbo.
- **Cerbo ✓ / Opgeslagen HH:MM.** Groen als de laadtimer op de Cerbo de laatste 90 seconden antwoordde en de laatste
  wijziging bevestigde. Rood *Onbereikbaar* als de laadtimer niet antwoordt. Komt er binnen 30 s geen bevestiging, dan volgt een melding.
- **⚡ Laadvoorstel.** Kies een laadduur (per kwartier, tot 12 uur) en krijg twee voorstellen uit de RESS-kwartierprijzen
  van de komende 24 uur:
  - *Goedkoopst* (of *Goedkoopst 's nachts* als de start tussen 21:00 en 07:00 valt): het aaneengesloten venster met de laagste gemiddelde inkoopprijs;
  - *Zo snel mogelijk*: het eerste volle kwartier vanaf nu.

  Liggen de twee binnen een half uur van elkaar, dan blijft er één over. Met *Opslaan* wordt het voorstel de planning (stand Start/stop).

### 4.3 Timer en kosten

- **Start en Stop** met −/+ in stappen van een kwartier. Een starttijd in het verleden schuift naar het volgende kwartier.
  Lukt het starten later (auto nog niet aangesloten, of de laadpaal reageert niet), dan **schuift de stoptijd mee**, zodat
  de laadduur gelijk blijft. Inkorten tot vóór nu bij een lopende sessie vraagt eerst om bevestiging.
- **Samenvatting:** laadduur · ca. kWh / kosten, en de gemiddelde, laagste en hoogste prijs.
- **Staafgrafiek** per kwartier: hoogte = prijs; kleur **groen** (goedkoopste derde), **oranje** (middelste derde) of
  **rood** (duurste derde) van de prijsspreiding binnen de sessie. Tijdens het laden zijn de voorbije kwartieren oranje,
  de rest grijs, met een rode nu-lijn.
- **Per kwartier:** tabel met tijd, prijs per kWh en kosten per kwartier, met het totaal.
- **Tip:** kost een uur later starten minstens €0,05 minder, dan staat dat erbij met het bedrag.

**Berekeningen:**

> vermogen (kW) = laadstroom (A) × 230 V × 3 fasen / 1000
>
> energie per kwartier (kWh) = vermogen / 4  (bij 16 A: 11 kW, 2,76 kWh per kwartier)

>
> kosten per kwartier = energie in dat (deel)kwartier × inkoopprijs van dat kwartier

De prijs is de **inkoopprijs per kwartier** uit de RESS-prijstabel (all-in, zie Instellingen > 2). Tijdens het laden:

> tot nu toe = gemeten sessie-energie × tijdgewogen gemiddelde prijs van de voorbije kwartieren
>
> nog te gaan = geschatte energie van de resterende (deel)kwartieren × hun prijs

**Meldingen:** auto niet aangesloten (de timer start zodra de auto er is, controle elke 5 minuten); starten of stoppen
lukte niet (elke 5 minuten opnieuw proberen); starten lukte later (stoptijd opgeschoven); starten lukte niet vóór de
stoptijd; de Cerbo bevestigde de laatste wijziging niet.

**Accu niet in de auto ontladen.** Laadt de auto (meer dan 500 W) terwijl RESS in de wachtstand staat, dan houdt de sturing de
thuisaccu stil, zodat de stroom voor de auto uit het net komt en niet uit de thuisaccu; zie *Thuisaccu tijdens het laden* in 4.4.

### 4.4 Slim laden

Vierde timer-stand **Slim laden** (vanaf build 64): Node-RED plant de auto naast de thuisaccu en bedient de laadpaal zelf; de laadtimer staat dan uit.

Wat er op de pagina staat, hangt af van de timer-stand, net als in de app (vanaf build 73):

| Timer-stand | Wat je ziet |
| --- | --- |
| Uit en Stop | geen blok voor de auto |
| Start/stop, nog niet gestart | *Auto en doel*: auto, accu bij aanvang en laden tot. De stoptijd en het laadvoorstel volgen daaruit. Alleen als je al een auto hebt ingevuld |
| Slim laden, nog niet gestart | *Slim laden* met alle vakken hieronder, en daarna *Planning* |
| Slim laden, sessie loopt | één regel met auto, doel en eindtijd. Die staan vast; klik eerst op *Stop timer* om te wijzigen. De keuze *Als de thuisaccu ook laadt* blijft open |

![Slim laden](docs/readme/4b-slim-laden.png)

De vakken:

| Vak | Werking |
| --- | --- |
| Auto | autoprofiel kiezen; *Naam en gegevens* (naam, bruikbare capaciteit in kWh, verwacht verlies in %) en *Nieuwe auto*. Het verlies leert zich na elke sessie bij (vraag *Is dat doel gehaald?*) |
| Accu bij aanvang | SoC van de auto bij het aansluiten; bij elke start opnieuw invullen. Met een OBD2-dongle vult RESS hem in (zie hieronder) |
| Laden tot | doel-SoC, minstens aanvang + 25%; vanaf 75% aanvang vast 100% |
| Klaar om | eindtijd; de planning mikt een half uur eerder |
| Als de thuisaccu ook laadt | **10 A** naast de thuisaccu (de thuisaccu houdt zijn goedkoopste kwartieren, de auto laadt daar met 10 A, ervoor en erna met 16 A) of **16 A, voorrang auto** (overal 16 A; de thuisaccu krijgt wat er op de aansluiting overblijft) |

**Accustand uit de auto (optioneel, vanaf build 78).** Met een OBD2-dongle in de auto en een ESP32 bij de oprit als lezer weet RESS hoe vol de auto is.

- Maak bij *Instellingen* > 9 een *Lezersleutel* en zet die in de ESP32. Koppel daarna de dongle bij *Naam en gegevens* van de auto, en kies het type auto.
- Komt de auto thuis, dan vult RESS *Accu bij aanvang* in, met erbij hoe laat er gemeten is. Je mag het altijd zelf wijzigen. Een meting blijft 12 uur geldig; dat stel je in bij *Instellingen* > 9.
- Tijdens het laden volgt RESS de gemeten accustand en stopt het op het gemeten doel. Ook het laadverlies past RESS ermee aan. Beide kun je per auto uitzetten.
- Klik op de regel met de accustand voor alle gegevens uit de auto, zoals de gezondheid van de accu, de celspanning, de kilometerstand en foutcodes. Het chassisnummer (VIN) ziet alleen een Beheerder; het komt nooit in het logboek, een backup of de app.
- Een meting start nooit zelf het laden. Zonder dongle of lezer werkt Slim laden zoals altijd.

**Planning.** Kwartieren tot *Klaar om* (minstens 24 uur vooruit; ontbreken de prijzen van morgen, dan voorlopig met die van vandaag). Per kwartier de stroom
die past binnen de aansluitlimiet naast de thuisaccu en het huis; zon telt als gratis (70% van de verwachte zon, vanaf 6 A). Vanaf build 76 begint het laden op het
gunstigste moment en gaat het aan één stuk door tot het doel. In de duurste kwartieren laadt de auto op 6 A, de laagste stroom. Alleen als er geen 6 A over is op de aansluiting, stopt het laden even. De planner van de thuisaccu (2.0) houdt de geplande autokwartieren vrij op de aansluiting.

**Samenvatting**: nodig voor de auto (met verlies), laadkwartieren, auto klaar of auto haalt, zon in de auto, thuisaccu van-naar, kosten. Daaronder de grafiek
tot *Klaar om* (hoogte = inkoopprijs) en de laadmomenten. **Voorstel thuisaccu inzetten**: als de auto in dure kwartieren uit de thuisaccu laden minstens
€ 0,25 bespaart en er genoeg overblijft voor het huis, met *Inzetten* / *Toch niet*. **Te weinig tijd**: bij *Start laden* een pop-up met *16 A, voorrang auto*,
*Latere eindtijd* (een keuze past alleen de invoer aan) en *Toch starten, tot x%*.

**Uitvoering** (elke 5 s): Mode 0 (handmatig), laadstroom en start/stop per kwartier, met hoogstens één schrijfactie per 30 s; de geladen kWh worden gemeten.
De sessie stopt als de auto klaar is of 30 minuten na *Klaar om*. Wordt de aansluiting te krap, dan gaat de laadstroom tijdelijk omlaag, hoogstens tot 6 A.

**Wanneer is de auto klaar?** (vanaf build 75, bij elke timer-stand)

- De auto vraagt 5 minuten bijna geen stroom meer, nadat hij echt geladen heeft. De status *Geladen* van de laadpaal is niet genoeg: die verscheen soms al voordat het laden begon.
- Of de berekende kWh zitten erin. Is *Laden tot* 100%, dan laadt de auto nog door op 6 A (vanaf build 76) om zijn cellen gelijk te trekken, tot hij zelf stopt of tot *Auto doorladen na 100%* voorbij is (Instellingen > 4, standaard 60 minuten).
- Is het laden klaar, dan gaat de *Timer-stand* vanzelf terug naar *Uit* (vanaf build 76). Klik je zelf op *Stop timer*, dan blijft je keuze staan tot je een andere pagina opent.
- Heb je *Accu bij aanvang* niet ingevuld bij *Start/stop* of *Stop*, dan stopt het laden op de stoptijd.
- Begint de auto niet, dan probeert RESS het nog drie keer. Lukt dat niet, dan vraagt een melding je om de auto te ontgrendelen en weer te vergrendelen, of de stekker opnieuw in te steken.

**Laadstroom tijdelijk lager.** Komt je huis boven de aansluitlimiet, dan gaat de auto een stap terug: bij een kleine overschrijding na 60 seconden, bij meer dan 1500 W na 10 seconden. Is er 5 minuten ruimte, dan komt er elke minuut 1 A bij.
Op de pagina staat waarom de laadstroom lager is en hoe laat hij uiterlijk weer omhoog gaat.

Afgeronde sessies gaan naar History. Profielen, keuzes en een lopende sessie worden bewaard in het instellingenbestand en overleven een herstart.

**Thuisaccu tijdens het laden** (2.0, alleen RESS): laadt de auto (meer dan 500 W) en staat de thuisaccu in de wachtstand, dan gaat het grid setpoint naar de
aansluitlimiet en de DVCC max laadstroom naar 0 A, zodat de accu niet in de auto ontlaadt en ook niet uit het net laadt. Levert de zon 1 minuut meer dan 250 W
terug, dan gewone wachtstand (de zon gaat naar de accu); terug als de accu 1 minuut 250 W of meer ontlaadt (minstens 5 minuten tussen wissels). Is de
thuisaccu ingezet voor de auto, dan wachtstand met de omvormer begrensd op het geplande autovermogen. Bij ontladen begrenst de omvormer op het geplande
ontlaadvermogen; zonder bekend omvormerplafond gaat het setpoint omhoog met het laadpaalvermogen. Zonder bekend DVCC-plafond blijft de oude regel:
setpoint verhogen met het laadpaalvermogen.

---

## 5. JK-BMS

![JK-BMS](docs/readme/5-jk-bms.png)

Alle gegevens van de JK BMS, in de stijl van de JK-app (zwarte kaarten, groene waarden). De gegevens komen uit de
batterijservice op de Cerbo (`N/<portal>/battery/<instance>/…`). De pagina kiest de accu met "JK" in de naam, anders de
accu met losse celspanningen, anders de eerste. **Er wordt alleen getoond wat de BMS doorgeeft**; waarden die ontbreken,
blijven weg (ook hele regels). Een accu die 10 minuten niets meer stuurde, telt niet meer mee.

Hoeveel er te zien is, hangt af van de aansluiting:

- **CAN-bus** (BMS-Can, zoals op de screenshot): de BMS geeft de samenvatting door die Victron via CAN kent: spanning,
  stroom, SoC, SoH, capaciteit, CCL/CVL/DCL, hoogste en laagste cel (als *module::cel*, bijvoorbeeld `00::08`), temperaturen,
  alarmen en modules. **Losse celspanningen, MOS-temperatuur, laadcycli en balanceerinformatie komen niet mee.**
- **USB/serieel** (dbus-serialbattery): daarnaast ook alle celspanningen, balanceren per cel, MOS-temperatuur, laadcycli
  en meer historie.

Bij CAN-bus is de pagina compact: kaarten die via CAN leeg blijven (Real-time, Cell Voltages), worden niet getoond.

| Kaart | Inhoud |
| --- | --- |
| Overzicht | SoC-ring met resterende Ah *van* nominale Ah; spanning, stroom, vermogen, status (laadmodus zoals Bulk/Absorption/Float, anders *Laden*, *Ontladen* of *Rust* op basis van de stroom, ±0,5 A), resterende tijd (∞ bij laden), resterende capaciteit en spanningsverschil; bij serieel ook het aantal cellen en de pillen *Charge*, *Discharge*, *Balance* AAN/UIT |
| Cellen en limieten | hoogste en laagste cel met pakket en cel (bijvoorbeeld *pakket 1, cel 9*; laagste in rood), spanningsverschil, hoogste/laagste temperatuur, laadlimiet (CCL/CVL), ontlaadlimiet (DCL), gezondheid (SoH) en actieve alarmen (*geen* als alles OK is) |
| Real-time | alleen bij serieel: Bat. Power, Capacity, Remain. Cap., Volt.-Diff, MOS Temp., Battery T1–T4, Cell AVG, Cycle Count, Total Ah Drawn, Heater, Volt. en Current |
| Cell Voltages | alleen bij serieel: alle celspanningen (tot 32). Rood = laagste cel, grijs = hoogste cel, ⇄ = cel wordt gebalanceerd |
| Laadsturing | laadspanning (CVL), *accu vol bij* (de CVL tijdens de laatste bulk/absorptie), laadstroom (CCL), ontlaadstroom (DCL), onderspanning; bij serieel ook laadmodus, waardoor laden/ontladen beperkt wordt en laatst volledig geladen |
| Apparaat en status | product, product-ID, serienummer, firmware, (hardware), aansluiting, nominale capaciteit, instance, verbonden, modules online/offline en modules die laden/ontladen blokkeren; bij serieel ook laden/ontladen/balanceren toegestaan, balanceert nu en verwarming |
| Alarmen | naast Historie; een tegel per alarm dat de BMS kent, met *OK*, *Waarschuwing* (oranje) of *Alarm* (rood). Via CAN: lage spanning, hoge laad- en ontlaadstroom, celonbalans, hoge en lage laadtemperatuur, hoge en lage temperatuur, hoge celspanning en interne fout |
| Historie | energie geladen en ontladen (kWh), hoogste/laagste celtemperatuur, gemeten gezondheid (SoH); bij serieel ook laadcycli, ontladingen, totaal ontladen (Ah), onder- en overspanningsalarmen en min./max. spanningen |

**Berekeningen:** spanningsverschil = hoogste − laagste cel (als de BMS het niet zelf geeft); celgemiddelde = som van de
celspanningen / aantal cellen; vermogen = spanning × stroom (als de BMS het niet zelf geeft); resterende capaciteit =
nominale capaciteit − verbruikte Ah (als de BMS het niet zelf geeft).

De *accu vol bij*-spanning (CVL) en de accuspanning gaan ook naar de sturing in tabblad 2.0: daarmee werkt het
[naladen tot de CVL](#naladen-tot-de-cvl) en het rekenveld *Accu vol bij* in Instellingen > 4.

De pagina vraagt bij de start en daarna elk uur alle waarden op bij de Cerbo (keepalive); tussendoor komen alleen
wijzigingen binnen. De pagina wordt elke 5 seconden ververst.

### 5.1 Accugezondheid

![Accugezondheid](docs/readme/5b-accugezondheid.png)

Eigen pagina in het menu (`/accugezondheid`, tabblad 9.0). Bovenaan vijf cijfers: **Gezondheid**, **Capaciteit** en **Op vol vermogen** uit de laatste
leersessie, **Rendement totaal** (inclusief omvormers) en **Inwendige weerstand** uit de doorlopende meting per maand. Op een pc past alles in één beeld.
Kijken mag iedereen, een leersessie starten, stoppen en waarden overnemen alleen een beheerder.

**Leersessie.** Eén volledige cyclus, *eerst vol, dan leeg en weer vol*, meet hoeveel Ah er echt in de accu past. De eerste goedgekeurde
meting is 100% gezond; latere sessies worden daarmee vergeleken.

| Keuze | Werking |
| --- | --- |
| Snelste (standaard) | alle stappen direct na elkaar, met alleen de verplichte rust van 30 minuten. Eerst telt de kortste tijd zonder reserve, daarna de laagste prijs |
| Voordeligste | de goedkoopste uren: na vol hooguit 12 uur wachten, na leeg hooguit 4 uur |
| Nu starten | begint direct |

1. **Vermogen**: ontladen op het *Testvermogen* (standaard *Ontladen dag max*, later dat van de eerste meting), laden op het maximum van dat moment (*Laden dag max* of *Laden nacht max*, binnen de aansluitlimiet).
2. *Vol* is de laadspanning (CVL) van de JK-BMS. *Leeg* is de laagste cel op 3,00 V (instelbaar), of eerder als de BMS het vermogen tot bijna nul terugneemt.
3. **Geen reserve** (rood): de tijd waarin de SoC onder *Wacht minimum SoC* zit. Valt het net dan uit, dan is er bijna geen stroom. De tijden staan vooraf bij elke keuze.
4. Ontbreken de prijzen van morgen, dan rekent RESS voorlopig met die van vandaag en kiest opnieuw zodra ze er zijn.
5. Verschillen de geladen en ontladen Ah meer dan 3%, dan wordt de meting afgekeurd. Met een ander testvermogen of een andere waarde voor leeg bij laagste cel is een meting niet vergelijkbaar.

De sessie start alleen als Dynamic ESS uit staat, er geen handmatige stand loopt, de JK-BMS verse gegevens geeft zonder alarm, de cellen minstens 10 °C zijn
en er in die uren geen auto gepland is. Zij stopt vanzelf, en de gewone planning gaat dan meteen verder, bij een alarm, te koude cellen, geen
gegevens van de JK-BMS, Dynamic ESS aan of een handmatige stand (bij die laatste vraagt het dashboard eerst of de sessie mag stoppen). Een korte
herstart van Node-RED overleeft de sessie.

**Grafiek.** Vermogen, stroom en spanning onder elkaar, gemeten door de omvormers (vebus via MQTT, gemiddeld per minuut); gestippeld is verwacht. Klik in de historie op een
test voor de grafiek van toen. De tabel *Rendement* vergelijkt de netkant en de accukant van de omvormers met de JK-BMS.

**Uitkomst.** RESS wijzigt niets vanzelf: met *Overnemen* zet je het gemeten rendement of de gemeten capaciteit in Instellingen > 4.

**Doorlopend meten** stuurt niets: per maand telt RESS de energie in en uit de accu op (rendement) en leidt het uit stroomsprongen de inwendige weerstand af.
De gegevens staan om en om in `ess_accu_gezondheid_a.json` en `ess_accu_gezondheid_b.json` naast het instellingenbestand, zodat er bij stroomuitval altijd één goed bestand is.
**Knoppen dicht (vanaf build 69).** Zolang de leersessie loopt, zijn alle andere knoppen op alle pagina's grijs. Een klik erop toont wat de accu doet, wanneer de test klaar is en een knop
naar de leersessie. Rondkijken, de handleiding en de leersessie stoppen werken gewoon. Ook opdrachten van de app worden geweigerd, met de reden. Laadt de auto, of is er in die uren een laadsessie gepland, dan begint de leersessie niet.

**Rendement van de omvormers** (vanaf build 77, knop *Per maand*). Per maand staat er hoeveel er overblijft bij **laden** (van net naar accu), bij **ontladen** (van accu naar huis of net) en **samen**, ook per vermogen. Met ‹ › blader je
tot 12 maanden terug. RESS telt dit doorlopend uit de vermogens die de omvormers melden en uit de stroom en spanning van de JK-BMS. Een regel verschijnt vanaf 5 kWh in die richting; de eerste dagen staat er dus een streepje.
Met alleen meters die elk 2% afwijken kan laden of ontladen er al een paar procentpunten naast zitten. Meet de JK-BMS de stroom te hoog of te laag, dan schuiven laden en ontladen tegen elkaar in; *samen* klopt dan nog wel. Een uitkomst die
niet kan (boven 100% of onder 50%) toont RESS niet, met de vraag om de stroommeting van de JK-BMS te controleren. Deze cijfers sturen niets.

De metingen per minuut van de laatste 10 leersessies staan in `ess_accu_leersessie_<nummer>.json`.

---

## 6. Instellingen

![Instellingen](docs/readme/6-instellingen.png)

![Instellingen, kolom 5 tot en met 8](docs/readme/6b-instellingen.png)

Negen kolommen, waarvan er altijd vier in beeld staan. Rechtsboven in de menubalk staan twee pijlen met daartussen de
kolommen die buiten beeld vallen (klik erop om ze in beeld te halen); pijltje links/rechts op het toetsenbord schuift ook.
Op een smal scherm staan de kolommen onder elkaar en zijn er geen pijlen. Kolom 5 (Toegang) staat in [7. Toegang](#7-toegang), kolom 6 in [6.5 API's](#65-apis), kolom 7 in [6.6 Gegevens](#66-gegevens), kolom 8 in [6.7 Verversen](#67-verversen), kolom 9 in [6.8 Externe apparaten](#68-externe-apparaten). Bij het openen verschijnt kort *Instellingen worden opgehaald…*, totdat alle velden gevuld zijn.

**Uitklappen** (vanaf build 78). Elke kolom bestaat uit onderdelen, zoals *SoC en tijden* en *Vermogens*. Ze staan dicht als je inlogt; klik op een kop om hem te openen. Er mogen er meer tegelijk open, en ze blijven zo als je naar een andere pagina gaat.
Op de kop zie je of er iets *niet bewaard* is, of je nog iets moet invullen, of met een uitroepteken dat er iets aandacht vraagt.

Elk formulier heeft **Opslaan** en **Annuleren**. Bij Opslaan worden **alle velden eerst gecontroleerd**; is er één fout,
dan wordt **niets** opgeslagen en verschijnt een melding met alle fouten. Opgeslagen waarden gaan direct in gebruik
(de blokken worden opnieuw berekend) en worden bewaard in `/data/home/nodered/.node-red/ess_dashboard_instellingen.json`,
zodat ze een herstart overleven.

### 6.1 Omvormervermogens en SoC

**Snel instellen** (vanaf build 70) boven in de kolom: kies je type omvormer, het aantal, de hoofdzekering, de zekeringen vóór en ná de omvormers en de accu. RESS leest het type en aantal van de Cerbo als dat kan (MQTT aan) en
rekent de aansluitlimiet (80% van de hoofdzekering) en de vier vermogens uit. Je ziet het voorstel, met waarschuwingen, vóór je op *Opslaan* klikt. Daarna kun je elk veld nog zelf aanpassen. Omvormers tot 10 kW per stuk.

| Veld | Standaard | Grenzen | Betekenis |
| --- | --- | --- | --- |
| DESS minimum SoC (%) | 10 | 5–100 | MinSoC die naar de GX gaat zodra DESS aan gaat |
| Laden minimum SoC (%) | 10 | 5–100 | MinSoC tijdens een laadblok |
| Ontladen minimum SoC (%) | 35 | 5–100 | tot hier wordt ontladen; ondergrens van de ontlaadplanning |
| Wacht minimum SoC (%) | 10 | 5–100 | MinSoC tijdens de wachtstand |
| Wacht grid setpoint (W) | −50 | ± max wachtsetpoint | setpoint in de wachtstand (licht negatief = niets uit het net halen) |
| Dagmodus (HH:MM) | 06:00 | geldige tijd | vanaf hier gelden de dagvermogens |
| Nachtmodus (HH:MM) | 21:00 | geldige tijd, niet gelijk aan dagmodus | vanaf hier gelden de nachtvermogens |
| Laden dag max (omvormer, W) | 13500 | 0 … aansluitlimiet | laadvermogen van de accu overdag |
| Ontladen dag max (omvormer, W) | −13500 | −aansluitlimiet … 0 | ontlaadvermogen overdag (negatief) |
| Laden nacht max (omvormer, W) | 6000 | 0 … aansluitlimiet | laadvermogen van de accu 's nachts |
| Ontladen nacht max (omvormer, W) | −6000 | −aansluitlimiet … 0 | ontlaadvermogen 's nachts (negatief) |

De vier vermogens zijn **maximale omvormervermogens** (tot en met build 37 waren het grid setpoints). Ze mogen niet
boven de aansluitlimiet van het net uitkomen. Ernaast staat steeds het **Grid setpoint** dat RESS dan gebruikt
(alleen-lezen): bij laden de aansluitlimiet, bij ontladen het ontladen max (met zon komt het zonvermogen erbij, zie
[Ontladen met zon](#ontladen-met-zon)). In de wachtstand geldt het wacht grid setpoint.

De eenheden staan rechts in de vakjes. Hoe ze gebruikt worden: zie
[Laden en ontladen via de omvormerlimieten](#laden-en-ontladen-via-de-omvormerlimieten).

**Laadpaal laden in de nacht**

| Veld | Soort | Berekening / betekenis |
| --- | --- | --- |
| Aansluitlimiet net in (kW) | invoer, standaard 13,75 | 1–100 kW; de capaciteit van je netaansluiting. Ook het grid setpoint tijdens laden |
| Aansluitlimiet net (A) | rekenveld | kW × 1000 / (230 V × 3 fasen), per fase. 13,75 kW = 19,93 A |
| Nachtverbruik (kW/uur) | invoer, 0–50 | gemiddeld huisverbruik van de afgelopen nacht, elke dag bij start dagmodus opnieuw gemeten (zie [Nachtverbruik](#nachtverbruik)). Zelf aan te passen; leeg = niet wijzigen. Vóór de eerste volledige nacht is het veld leeg en telt het niet mee |
| Nachtverbruik automatisch bijstellen | schakelaar, standaard aan | vanaf build 75. Aan: RESS vult het nachtverbruik elke ochtend zelf in. Uit: jouw waarde blijft staan en eronder zie je wat er gemeten is |
| Laadpaal max (kW) | rekenveld | aansluitlimiet − laden nacht max − nachtverbruik: wat er 's nachts voor de auto overblijft als de accu op vol vermogen laadt. Rood onder 4,14 kW (minder dan 6 A per fase, de minimale laadstroom) |

Voorbeeld: 13,75 − 6,00 − 0,80 = **6,95 kW**.

**Na het ontladen (vanaf build 63)**

| Veld | Standaard | Grenzen | Betekenis |
| --- | --- | --- | --- |
| Marge huisverbruik (%) | 10 | 0–50 | zoveel procent meer verbruik dan verwacht houdt RESS na het ontladen achter de hand (zie [Ondergrens na het ontladen](#ondergrens-na-het-ontladen)) |
| Altijd genoeg bewaren voor het huis | uit | aan/uit | aan: het ontladen naar het net stopt altijd bij de SoC die nodig is voor het verwachte verbruik (met marge) tot het volgende laden, ook als terugleveren meer oplevert. Uit: de planner kiest per kWh wat het meest oplevert (terugleveren of bewaren) |

### 6.2 Cyclusmarges en tariefformules

| Veld | Standaard | Grenzen | Betekenis |
| --- | --- | --- | --- |
| Accu slijtagekosten (€/kWh) | 0,03 | 0–1 | kosten van een kWh door de accu; gaat af van de verkoopprijs |
| Minimaal cyclusverschil (€/kWh) | 0,05 | 0–1 | minimaal verschil tussen dal en piek om een cyclus te maken, en voor het eerste ontlaadkwartier |
| Starttijd wisselen vanaf (€ in totaal) | 0,02 | 0–5 | vanaf build 81: zoveel moet een andere verdeling van de laad- en ontlaadkwartieren in totaal opleveren voordat de planning wisselt. Het gaat om het voordeel over de hele planning, niet per kWh. 0 = bij elk voordeel wisselen |
| Energiebelasting (€/kWh) | 0,1065 | 0–1 | bouwsteen voor het formulevoorstel |
| Btw (%) | 21 | 0–50 | bouwsteen voor het formulevoorstel (naast Energiebelasting) |
| Inkoopopslag leverancier (incl. btw, €/kWh) | 0,02 | −0,5–0,5 | bouwsteen voor het formulevoorstel |
| Terugleververgoeding/-opslag (incl. btw, €/kWh) | 0,02 | −0,5–0,5 | bouwsteen voor het formulevoorstel |
| Zonnebonus vermenigvuldigingsfactor | 1,10 | 1–2 | bouwsteen voor het formulevoorstel |
| Maximum zonnebonus per jaar (kWh) | leeg | leeg of meer dan 0 | vanaf build 78: tot hoeveel kWh teruglevering per kalenderjaar je leverancier de zonnebonus betaalt. Leeg = geen maximum. Zie hieronder |
| Formule inkoop (p = kwartiertarief) | `p*1.21+0.02+0.1065` | geldige formule | all-in inkoopprijs |
| Formule verkoop | `p` | geldige formule | verkoopprijs buiten de zonuren (of altijd, zonder zonnebonus) |
| Formule verkoop (inclusief zonnebonus) | `(p+0.02)*1.10` | geldige formule | verkoopprijs tijdens de zonuren |

**Formules.** `p` is de kale kwartierprijs van EnergyZero in €/kWh (excl. btw). Toegestaan zijn alleen getallen, `p`,
`+ - * /` en haakjes; een komma mag als decimaalteken. De formules worden zonder `eval` uitgerekend en bij Opslaan getest
met p = 0,1. Een ongeldige formule wordt niet opgeslagen.

De opslagen staan in de formule ná de btw-factor en zijn dus bedragen **inclusief btw**.

De formules worden **nooit automatisch herschreven**. Verander je btw, energiebelasting, een opslag of de zonnebonusfactor,
dan wordt opgeslagen en krijg je een **voorstel** dat je zelf kunt overnemen:

> inkoop = `p*(1+btw/100) + inkoopopslag + energiebelasting`
>
> verkoop = `p`
>
> verkoop met zon = `(p + terugleveropslag) * zonnebonusfactor`

Vanaf 1 januari 2027 stopt het salderen in Nederland. Het voorstel en de standaardformules volgen vanaf build 78 daarom wat leveranciers voor 2027 rekenen: je krijgt de kale marktprijs, zonder btw en zonder energiebelasting, en overdag de opslag en de zonnebonus erbij. Je eigen formules blijven zoals ze zijn: kijk ze rond die datum zelf na met de voorwaarden van je leverancier.

**Maximum zonnebonus** (vanaf build 78). Betaalt je leverancier de zonnebonus tot een aantal kWh per jaar, vul dat dan in. RESS telt per kalenderjaar alle teruglevering tussen zonsopkomst en zonsondergang, ook die uit de accu, uit de eigen metingen. Is het maximum bereikt, dan rekent RESS tot 1 januari met de gewone verkoopformule: in de planning, in *Statistieken* en in het verkoopschema voor VRM.
Onder het veld staat hoeveel er gebruikt is en van hoeveel dagen er geen metingen zijn. Is het bedrag van een kwartier negatief, dan telt de extra 10% niet mee; dat werkt alleen als je formule de vorm `(...)*1.10` heeft.

**Formules vanaf een datum** (vanaf build 75). Klik in het onderdeel *Formules* op de tekst *Formules vanaf een datum*; sinds build 78 opent dan een pop-up. Veranderen je tarieven, vul dan de datum en de drie nieuwe formules vooraf in en klik op *Opslaan*. Tot en met de dag ervoor gelden de gewone formules, daarna deze. Elk kwartier krijgt de formule van zijn eigen dag, in de planning en in *Statistieken*.
RESS vult hier niets zelf in en waarschuwt rond 1 januari 2027 als er nog energiebelasting of btw in je verkoopformule zit en je geen nieuwe formules hebt ingevuld. Zijn de formules ingegaan, dan zet je ze met *Overnemen* bij de gewone formules.

**Bedragen in Statistieken herstellen** (vanaf build 75). Stonden je formules een tijd verkeerd, zet ze dan eerst goed, kies *Van* en *Tot en met* en klik op *Bekijk wat er wijzigt*. RESS haalt de marktprijzen van die dagen opnieuw op en toont hoeveel kwartieren een andere prijs krijgen en wat dat scheelt.
Pas na *Herstellen* verandert er iets. De kWh blijven gelijk en van het oude bestand blijft een kopie staan (`….voor-herstel`). Dit kan met de standaard prijsbron, hoogstens 400 dagen per keer.

### 6.3 Locatie en VRM

| Veld | Betekenis |
| --- | --- |
| VRM site-id | het nummer van je installatie in VRM (3–10 cijfers) |
| VRM-token | VRM access token (minimaal 20 tekens, geen spaties). Wordt verborgen getoond; na opslaan zie je alleen de laatste 4 tekens. Leeg laten = huidige token behouden |
| Adres | straat, huisnummer en plaats |
| Zoek GPS-locatie | zoekt het adres op via OpenStreetMap (Nominatim, NL/BE/DE) en vult breedte- en lengtegraad in; daarna wordt de tijdzone automatisch opgezocht (Open-Meteo) |
| Breedtegraad / Lengtegraad | −90…90 en −180…180; met de hand aan te passen |
| Standaard | zolang er geen eigen locatie is opgeslagen, rekent de flow met Groningen (Grote Markt, 53,2192 / 6,5680). Sla na het importeren je eigen locatie op |
| Opslaan | bewaart locatie en VRM; zonnetijden en het VRM-verkoopschema worden direct opnieuw berekend en verstuurd |

Met site-id en token stuurt de flow het **verkoopprijsschema** naar VRM (Dynamic ESS). Zonder site-id of token gaat er
niets naar VRM en verschijnt een melding.

### 6.4 Accu en veiligheid

| Veld | Standaard | Grenzen | Betekenis |
| --- | --- | --- | --- |
| Maximale SoC bij laden (%) | 100 | 20–100 | laden stopt bij deze SoC (zie [Maximum SoC](#maximum-soc-bij-laden)) |
| Accu vol bij (JK-BMS, V) | rekenveld | | de laadspanning (CVL) die de JK-BMS tijdens bulk/absorptie opgeeft, bijvoorbeeld 57,00 V. Doel van het naladen |
| Maximale laadduur op 100% SoC (minuten) | 60 | 0–240 | hoe lang er na een laadblok maximaal wordt nageladen tot de CVL; 0 = niet naladen (zie [Naladen tot de CVL](#naladen-tot-de-cvl)) |
| Doorladen vanaf SoC (%) | 100 | 80–100 | vanaf build 75: het naladen begint pas als de accu dit percentage heeft bereikt |
| Laadduur automatisch bijstellen | aan | aan/uit | vanaf build 75. Aan: RESS past de maximale laadduur zelf aan. Uit: jouw waarde blijft staan en eronder staat het advies |
| Auto doorladen na 100% (minuten) | 60 | 0–240 | vanaf build 75: hoe lang de auto na 100% hoogstens doorlaadt om zijn cellen gelijk te trekken; 0 = stoppen bij 100% |
| Accucapaciteit (minstens 1 kWh) | 32 | 1–1000 | voor de planning en de live ontlaadsturing. Tot en met build 76 mocht hier 0 staan. Staat er nog 0, dan maakt RESS geen planning en blijft de accu in de wachtstand tot je de grootte invult |
| Rendement laden+ontladen (%) | 100 | 50–100 | round-trip rendement; de verkoopprijs wordt hiermee vermenigvuldigd |
| Maximale wachtsetpoint (±, W) | 2000 | 0–5000 | grens voor het wacht-setpoint |
| Veilig setpoint bij fout (W) | −50 | −2000…2000 | gaat naar de GX als een waarde ongeldig is of instellingen ontbreken |
| Veilige minimale SoC bij fout (%) | 10 | 5–100 | idem voor de MinSoC |
| Neutraal setpoint bij overschakelen naar DESS (W) | −50 | −2000…2000 | het setpoint wordt hierop gezet zodra DESS aan gaat |
| Handmatige stand: duur (minuten) | 60 | 1–1440, tussen minimale en maximale duur | hoe lang een handmatige stand duurt (knoppen op Energiebeheer en in de app) |
| Handmatige stand: minimale duur (minuten) | 15 | 1–240 | ondergrens voor de handmatige stand |
| Handmatige stand: maximale duur (minuten) | 240 | 15–1440 | bovengrens; ook de grens voor verlengen |
| Handmatige stand: stap verlengen/verkorten (minuten) | 15 | 1–120 | stap van de +15/−15-knoppen |

De minimale duur mag niet groter zijn dan de maximale, en de duur moet ertussen liggen.

**GX-limieten en ESS-modus** (sinds build 78 weer in kolom 4)

| Veld | Betekenis |
| --- | --- |
| GX plafond laden (-1 = geen limiet, W) | `/Settings/CGwacs/MaxChargePower` buiten laad- en ontlaadblokken |
| GX plafond omvormer (-1 = geen limiet, W) | `/Settings/CGwacs/MaxDischargePower` buiten laad- en ontlaadblokken |
| GX max teruglevering (-1 = geen limiet, leeg = niet wijzigen, W) | `/Settings/CGwacs/MaxFeedInPower` |

Voor de GX-velden: −1 = geen limiet, 0 t/m 30000 W, **leeg = niet wijzigen**. Er wordt alleen geschreven als de waarde
echt verandert. De twee **plafonds** zijn de waarden die de Cerbo buiten de blokken en bij Dynamic ESS heeft; tijdens een
laad- of ontlaadblok zet de sturing de Cerbo zelf lager (nooit hoger dan het plafond). Wijzig je een plafond tijdens een
blok, dan wordt het bewaard en na het blok geschreven. Na de eerste start van build 38 neemt de flow de huidige waarden
van de Cerbo over als plafond.

**ESS-modus op de GX** toont de huidige ESS-stand en limieten van de Cerbo:

- *OK: Optimized zonder BatteryLife* (stand 10–12) is de juiste stand;
- *LET OP: Keep batteries charged* (9): de flows sturen dan niet goed;
- *LET OP: Optimized met BatteryLife*: BatteryLife past de MinSoC zelf aan.

**Wekelijks vol laden** (vanaf build 74, standaard uit, onder het formulier met een eigen knop *Opslaan*)

| Veld | Standaard | Keuze | Betekenis |
| --- | --- | --- | --- |
| Wekelijks vol laden | uit | aan/uit | één keer per week tot 100% en daarna op de laadspanning houden, zodat de JK-BMS de cellen gelijk kan trekken. Gaat voor *Maximale SoC bij laden* |
| Voorkeursdag | geen | maandag t/m zondag | de dag waarop RESS dit het liefst doet |
| Uiterlijk na (dagen sinds de laatste keer vol) | 14 | 7 t/m 14 | na zoveel dagen gebeurt het hoe dan ook, ook als het duur is |

- Staat er op de voorkeursdag al een laadsessie gepland, of kost vol laden nauwelijks extra, dan laadt RESS die dag door tot 100%. Is de dag duur en staat er geen laadsessie gepland, dan schuift RESS het door naar een geschikte dag.
- Het vak eronder toont wanneer de accu voor het laatst echt vol was, met het celverschil, wanneer het weer gebeurt en wat het ongeveer extra kost. Bij doorschuiven kleurt het oranje en staat er van welke dag, en waarom.
- *Echt vol* is 30 minuten op de laadspanning bij een celverschil van hooguit 10 mV, anders 60 minuten. Zonder JK-BMS telt 60 minuten op 100%. Een accu die vanzelf vol raakt, bijvoorbeeld door de zon, telt ook.
- Tijdens een leersessie, met RESS uit of met Dynamic ESS aan doet RESS dit niet. Lukt het niet, dan probeert RESS het op een volgende geschikte dag.

---

### 6.5 API's

Kolom 6 heeft twee uitklapbare blokken. In de kop staat de bron met de laatste status (groen OK, oranje let op, rood fout).
Elk blok heeft **Test** (één aanvraag met de ingevulde, nog niet opgeslagen velden; verandert niets), **Opslaan** en
**Standaard** (zet de velden terug op EnergyZero of Meteoserver; pas na Opslaan in gebruik). Keys staan alleen op de Cerbo
(in het geheugen en in het instellingenbestand), nooit in de flows of in git. Het dashboard toont alleen de laatste 4 tekens;
een leeg keyveld bij Opslaan = de opgeslagen key behouden, *Key wissen* haalt hem weg.

**Stroomprijzen**

| Veld | Standaard | Betekenis |
| --- | --- | --- |
| Naam bron | EnergyZero | voor meldingen en het dashboard |
| URL-sjabloon | `https://public.api.energyzero.nl/public/v1/prices?date={datum}&interval={interval}&energyType={energietype}` | plekhouders `{datum}`, `{interval}`, `{energietype}`, `{key}`; moet met `http(s)://` beginnen en `{datum}` bevatten. Een oud sjabloon met `INTERVAL_QUARTER` erin werkt ook |
| Datumformaat | dd-mm-jjjj | of jjjj-mm-dd, dd/mm/jjjj |
| Energietype | ENERGY_TYPE_ELECTRICITY | voor `{energietype}` |
| Interval kwartier / uur (terugval) | INTERVAL_QUARTER / INTERVAL_HOUR | uur = terugval als de kwartierprijzen nog niet vrij zijn (elk uur = 4 kwartieren) |
| API-key / Key als header | leeg | leeg header-veld = de key gaat via `{key}` in de URL |
| Pad naar de lijst / Veld tijd / Veld prijs | base / start / price.value | waar de prijzen in het antwoord staan (punten voor diepere velden). Tijd als ISO-tekst of unix-tijd |
| Eenheid prijs | €/kWh | of €/MWh, ct/kWh (wordt omgerekend naar €/kWh) |
| Nog niet vrij: statuscode / tekst | 404 / do not span | herkent "kwartierprijzen nog niet gepubliceerd" |

Opslaan haalt de prijzen direct opnieuw op met de nieuwe bron. De ophaaltijden blijven gelijk (zie [Prijzen ophalen](#prijzen-ophalen)).
De prijs is de kale marktprijs (p); btw, opslag en belasting rekenen de formules in kolom 2. Het prijs-URL-veld in de app schrijft hetzelfde sjabloon.

**Zonvoorspelling**

| Veld | Standaard | Betekenis |
| --- | --- | --- |
| Zonvoorspelling ophalen | uit | aan = ophalen volgens *Ophalen elke* |
| Naam bron / URL-sjabloon | Meteoserver / `https://data.meteoserver.nl/api/solar.php?lat={lat}&long={lng}&key={key}` | plekhouders `{lat}`, `{lng}`, `{postcode}` (uit het adres in kolom 3) en `{key}` |
| API-key | | eigen key van meteoserver.nl (gratis: 500 aanvragen per maand) |
| Ophalen elke | 2 uur | 1, 2, 3, 4 of 6 uur; bij een fout na uiterlijk 1 uur opnieuw |
| Pad naar de lijst / Veld tijd (unix s) / Veld instraling (W/m²) | forecast / time / gr_w | elke waarde geldt voor het uur dat eindigt op de tijd |
| Systeemrendement | 85% | deel van de instraling dat stroom wordt. Met *Automatisch bijstellen* (standaard uit) past RESS het elke nacht hooguit 2% aan de gemeten opbrengst aan, vanaf 5 bruikbare dagen. Dagen waarop de omvormers begrensd werden tellen niet mee |
| Panelen per richting | | N, O, Z, W en Plat dak aan/uit, per richting vermogen (Wp) en hellingshoek (standaard 35°, plat dak 0°) |

Per uur rekent de flow (tabblad 1.0, groep 1.5) de zonnestand halverwege het uur uit, splitst de instraling in direct en
diffuus licht (diffuus 25% bij heldere lucht tot 100% bij volledige bewolking), rekent die om naar het vlak van de panelen per
richting en vermenigvuldigt met Wp en rendement. De test toont plaats, aantal uurwaarden en de verwachte kWh voor vandaag
(rest van de dag), morgen en overmorgen. De voorspelling wordt gebruikt in de doorlopende planning (vanaf build 61), de verwachting in Statistieken (vanaf build 60), *Zon verwacht* en de regel Zonopbrengst bij Energiebeheer en in slim laden (vanaf build 64).

### 6.6 Gegevens

![Backup](docs/readme/6c-backup.png)

![Logboek](docs/readme/6d-logboek.png)

| Onderdeel | Werking |
| --- | --- |
| Backup (was *Exporteren*) | Zet alle instellingen, het VRM-token, de API-keys, de Authenticator-codes en je eigen account in één bestand, versleuteld met jouw pincode. Statistieken en andere accounts gaan niet mee. Je kiest waar: op de Cerbo (hooguit 5), op een USB-stick of SD-kaart, of op deze computer of telefoon. In de lijst vink je backups aan om ze terug te zetten, te downloaden, te kopiëren of te wissen; met *Bestand toevoegen* zet je er een van je computer bij. Staan er al 5, dan kies je zelf welke weg mag; RESS wist er nooit vanzelf een. Alleen voor een Beheerder, met toegangsmodule 1.2.9. Deel het bestand niet |
| Importeren (vanaf build 70) | Opent een backup met je eigen pincode of vraagt anders de pincode van het bestand (5 keer fout = 15 minuten wachten), toont elk verschil met de huidige instellingen (of *Geen verschillen*) en vraagt *Ben je zeker?*; pas na *Doorgaan* verandert er iets. Terugzetten uit de lijst werkt hetzelfde. Bij de eerste installatie staat *Een backup importeren* op elk scherm |
| SD-kaart (vanaf build 73) | Zit er een SD-kaart in de Cerbo, dan zet RESS er elke nacht na 02:00 een kopie van je geschiedenis op. Je ziet de stand, de vrije ruimte en de laatste kopie. *Geschiedenis terughalen van de kaart* vult alleen aan wat op de Cerbo ontbreekt. *SD-kaart afmelden* maakt hem klaar om uit te nemen: wacht op *Je mag de kaart eruit halen*. Is de kaart weg, niet te lezen of te beschrijven, of voor 75% vol, dan krijgt een Beheerder na het inloggen een pop-up. RESS schrijft alleen in de eigen map `ress-backups`. Een nieuwe kaart maak je eenmalig klaar, zie [INSTALL.nl.md](INSTALL.nl.md#8-gegevens-back-up-en-verwijderen) De laadgrafieken van de auto (`laden_*.jsonl`) gaan mee vanaf toegangsmodule 1.3.0. **Bewaren op de SD-kaart** (vanaf build 78): 1, 2, 5 jaar (standaard) of *Onbeperkt*, voor alles op de kaart: geschiedenis, laadgrafieken en logboek. Daarna gaat de oudste maand eraf, eerder alleen als de kaart voor 90% vol is. Backups wist RESS nooit. Erbij staat wanneer de kaart naar verwachting bijna vol is. |
| Logboek (vanaf build 74) | Zit er een SD-kaart in de Cerbo, dan houdt RESS daar een logboek bij: elke ophaalpoging van prijzen, elke planning met de aanleiding, per kwartier gepland naast gedaan, elke minuut de metingen, opdrachten aan de Cerbo, bediening, gewijzigde instellingen, herstarts en meldingen. Vanaf build 81 staat er ook een regel als laden gepland is, maar de accu na 2 minuten nog niet laadt. RESS schrijft elk kwartier in één keer, in `ress-backups/logboek/`. Met de knop *Logboek* kies je een dag en een soort regels en download je een dag of een periode (hooguit 31 dagen per keer). Hoe lang het blijft staan, kies je bij de SD-kaart; een jaar is ongeveer 150 MB. Er staan geen pincodes, sleutels, accountnamen of adres in. Zonder kaart is er geen logboek, en aan de sturing verandert niets. Alleen voor een Beheerder, met toegangsmodule 1.2.9 |
| Bron statistieken | *Cerbo (eigen metingen)* (standaard) of *VRM*. Bij Cerbo wordt VRM alleen gebruikt voor een periode zonder eigen metingen |
| Bewaren op de Cerbo (was *Terugkijken tot*) | 1, 3 of 6 maanden, 1 jaar (standaard), 2 of 5 jaar, of *Onbeperkt*. Daarna gaat de oudste maand van de Cerbo af. Zit er een SD-kaart in, dan pas als die maand daarop staat (vanaf build 78, met toegangsmodule 1.5.0) |
| Maximale opslag | 10, 25 (standaard), 50 of 100 MB. Daarboven wordt steeds het oudste maandbestand verwijderd (nooit de huidige maand) en komt er een melding |
| Opslag | gebruikt (MB en aantal maandbestanden, met balk tot het maximum), oudste gegevens, verwachte grootte bij de gekozen termijn, wanneer de opslag naar verwachting bijna vol is, vrije ruimte op de Cerbo |
| Opslaan | worden er door de nieuwe keuze gegevens verwijderd, dan eerst *Doorgaan?* met Ja/Nee |
| Geschiedenis uit VRM ophalen | 7, 30 of 90 dagen of 1 jaar: vult dagen aan waarvoor nog geen (volledige) eigen metingen zijn, met de kwartierwaarden van VRM (laadpaal en SoC niet). Eigen metingen gaan altijd voor. Eén aanvraag per dag, 2 seconden ertussen. Onder de knop zie je de voortgang, wat er eventueel misgaat (bijvoorbeeld een geweigerde token) en na afloop vanaf welke datum er gegevens zijn |

De controle op termijn en maximum draait na elk afgerond kwartier, elke nacht om 00:20 en na Opslaan.

**Veilig schrijven** (vanaf build 73): RESS schrijft instellingen en statistieken eerst in een tijdelijk bestand en geeft dat daarna de echte naam. Valt de stroom uit, dan blijft het oude bestand heel. Is een bestand toch onleesbaar, dan wordt het apart bewaard en nooit overschreven, met een melding.

### 6.7 Verversen

Bepaalt hoe vaak schermen en app nieuwe gegevens krijgen, en laat zien wat dat aan data kost. Het verbruik per keuze komt uit een meting van je eigen installatie.

| Onderdeel | Werking |
| --- | --- |
| Dashboard en app | per pagina 5, 10, 15 of 30 seconden, 1 of 5 minuten (Instellingen vanaf 10 seconden). Een knop of formulier werkt altijd direct; na een klik ververst de pagina 8 seconden op volle snelheid |
| Alleen de open pagina verversen | standaard aan: alleen een pagina die ergens op een scherm open staat krijgt gegevens. Een pagina die je opent is meteen bijgewerkt: na het inloggen worden alle pagina's één keer vooraf geladen (ongeveer 0,1 tot 0,3 MB) |
| App | volgt dezelfde tijden als het dashboard waar dat kan: status en laadpaal per pagina, grote berichten hooguit elke 15 of 60 seconden. Heeft de app niets open, dan komt de status elke minuut en de rest elke 5 minuten. Een oudere app houdt het tempo van build 68. De kolommen *Dashboard* en *App* tonen het verbruik per uur van de open pagina |
| Internet | *Zonvoorspelling* elke 1, 2, 3, 4 of 6 uur, dezelfde instelling als in kolom 6. Stroomprijzen en het verkoopschema voor VRM hebben vaste tijden |
| Meten en sturen | ligt vast: meten elke 5 seconden, omvormers sturen elke 15 seconden. Dat gebeurt op de Cerbo en kost geen data |
| Verwacht per dag | vul in hoeveel uur het dashboard en de app open staan; *Dagtotaal* is een schatting, met *hooguit* omdat de zwaarste pagina telt |
| Opslaan, Standaard | *Standaard* vult de standaardwaarden in, *Opslaan* bewaart ze |

### 6.8 Externe apparaten

![Externe apparaten](docs/readme/6e-apparaten.png)

Kolom 9 (vanaf build 78, alleen voor een Beheerder) toont wat een apparaat van jezelf meet, bijvoorbeeld een ESP32 bij je warmtepomp, je ventilatie of een sensor in de tuin.

- Het apparaat meldt zich zelf aan via MQTT op de GX en vertelt welke waarden het heeft. Klik op *Apparaat koppelen* en kies het uit de lijst. Daarna staan de waarden er, met de tijd van de meting. Er kunnen tien apparaten gekoppeld zijn.
- **Er wordt niets aangestuurd.** RESS laat de waarden alleen zien en gebruikt ze niet in de planning. Een waarde die aandacht vraagt, staat in oranje met *let op*.
- Een warmtepomp met ESPAltherma herkent RESS vanzelf.
- In hetzelfde blok staat *Accustand van de auto (OBD2)*: de *Lezersleutel* voor de ESP32 en hoe lang een meting geldig blijft. De dongles koppel je bij de [Laadpaal](#44-slim-laden). Hiervoor is toegangsmodule 1.5.0 nodig.
- Zelf een apparaat bouwen? De afspraken voor de firmware staan in [docs/apparaat-firmware.nl.md](docs/apparaat-firmware.nl.md).

## 7. Toegang

Inloggen op het dashboard met **accounts**, een **pincode** en voor beheerders een **Authenticator-code** (Google of Microsoft
Authenticator). De controle gebeurt op de Cerbo, niet alleen in de browser. Dit werkt alleen als de **toegangsmodule** op de
Cerbo staat; installeren en noodtoegang staan in [INSTALL.nl.md](INSTALL.nl.md#6-toegangsmodule-inloggen-optioneel). Zonder module, of zolang de
schakelaar *Toegang* uit staat (standaard), werkt het dashboard zoals altijd, zonder inloggen.

### 7.1 Startscherm

![Inloggen](docs/readme/7-inloggen.png)

- Wie niet is ingelogd, krijgt het startscherm *RESS dashboard – Kies je account* met een tegel per actief account
  (gasten alleen als *Gastaccounts toestaan* aan staat). Het startscherm volgt de taal van het dashboard.
- Drie rollen: **Beheerder** (alles, ook Instellingen en Toegang), **Gebruiker** (kijken en bedienen, geen Instellingen) en
  **Gast** (alleen kijken).
- Beheerder: eerst de 6-cijferige code uit de Authenticator (als *Authenticator inschakelen* aan staat), dan de pincode.
  Gebruiker en gast: alleen de pincode. Staat *Pincode vragen* uit, dan is een account kiezen genoeg.
- 5 keer een foute code of pincode = dat account 15 minuten geblokkeerd (slotje in de lijst Accounts).
- Een sessie blijft geldig zolang het dashboard open is (tot 1 uur nadat het laatst contact had). Onder de buildtekst in het
  zijmenu staat wie er is ingelogd.
- Een gast ziet alles, maar knoppen, schakelaars en formulieren zijn grijs (*Alleen kijken* in het zijmenu). De Cerbo gooit
  bediening van een gast weg, ook als iemand de browser omzeilt. Taalkeuze en de periodes van Statistieken werken wel.
- Een gebruiker ziet *Instellingen* niet in het zijmenu; de Cerbo gooit bediening van de Instellingen-widgets door een
  gebruiker weg (lijst in tabblad 0, *Toegang: taal, kijken en meldingen*).
- **Eerste keer inloggen** (vanaf build 76, toegangsmodule 1.4.0): bij een account dat een beheerder heeft gemaakt, kies je eerst een eigen pincode, je geboortedatum en één van vijf controlevragen.
  Een bestaand account krijgt alleen de vraag om de herstelgegevens; met *Later* sla je dat over. Een gast mag ze leeg laten.
- **Pincode vergeten?** (vanaf build 76) staat onder de pincode, ook op het vergrendelscherm. Kloppen geboortedatum en antwoord allebei, dan kies je meteen een nieuwe pincode. De oude vervalt en andere apparaten
  moeten opnieuw inloggen. Bij een fout zegt RESS niet welke van de twee onjuist is. 3 keer fout = een uur wachten, en daarna nog eens 3 keer binnen een dag = alleen nog via een beheerder. Gewoon inloggen blijft werken.
  - *Ik weet het niet meer*: alle beheerders krijgen een pop-up en een balk bovenaan elke pagina. Wie op *Naar accounts* klikt, pakt het op; bij de anderen verdwijnt de melding 15 minuten. Met *Tijdelijke pincode maken*
    verschijnt één keer een pincode van 6 cijfers, die je zelf doorgeeft. Hij werkt hooguit 24 uur, tot de gebruiker een eigen pincode heeft gekozen.
  - Een beheerder kan dit alleen zelf als *Authenticator inschakelen* aan staat, en dan met een code erbij. Anders maakt een andere beheerder de tijdelijke pincode, of gaat het via Node-RED: zie [INSTALL.nl.md](INSTALL.nl.md#6-toegangsmodule-inloggen-optioneel).
  - Geboortedatum en antwoord worden samen als één hash bewaard. Niemand kan ze teruglezen, ze staan niet in het logboek en gaan niet mee in een backup. Een backup blijft de pincode nodig hebben waarmee hij is gemaakt.
- **Toegang aanvragen** (als *Toegang aanvragen toestaan* aan staat): link onder de accounts. Formulier met naam, pincode (2x)
  en een toelichting (optioneel). De aanvraag is een inactief account tot een beheerder hem goedkeurt of afwijst; hij vervalt niet.
  Maximaal 3 open aanvragen, 1 per 10 minuten per apparaat, ze tellen mee voor de 10 accounts. Elke aanvraag komt in de meldingen.
- Onderaan het startscherm staat `RoboSoftNL 2026 © · Pre-release 1.0.0 · Build N · Release DD-MM-JJJJ` (vanaf build 64, met toegangsmodule 1.2.4; met een oudere module alleen `RoboSoftNL 2026 ©`).
- **Een backup importeren** (vanaf toegangsmodule 1.2.7): staat er tot een Beheerder voor het eerst heeft ingelogd. Je logt eerst in als Beheerder, daarna opent het importscherm vanzelf. Vanaf build 76 vraagt RESS bij een lege Cerbo zelf of je een gevonden backup wilt terugzetten (Cerbo, SD-kaart of USB-stick), en na het inloggen of de geschiedenis van de SD-kaart ook terug mag.
- **Demo bekijken** (vanaf toegangsmodule 1.2.6): opent de demo met verzonnen gegevens, zonder pincode. De link staat er alleen als `ress-dashboard-demo.html` naast de module op de Cerbo staat, zie [INSTALL.nl.md](INSTALL.nl.md#6-toegangsmodule-inloggen-optioneel).

### 7.2 Vergrendelen en Afmelden

- Onderaan het zijmenu, onder *Instellingen*, staan twee knoppen (alleen als iemand is ingelogd):
  - **Vergrendelen** (blauw): het dashboard gaat naar het vergrendelscherm van dezelfde gebruiker. Alleen de pincode is nodig,
    een account kiezen hoeft niet. Is er langer dan **1 uur** geen activiteit geweest, dan eerst ook de Authenticator-code (als die aan staat).
    Foute pincodes tellen mee voor de blokkade (5 keer fout = 15 minuten). Na 12 uur vergrendeld vervalt de sessie.
  - Hetzelfde met **2x pijltje rechts**, waarbij je de tweede keer een halve seconde vasthoudt.
  - **Ander account** (vanaf toegangsmodule 1.2.5) staat onder elke pincode en Authenticator-code, ook op het vergrendelscherm. Daar meldt het de
    vergrendelde gebruiker af en toont het de accountkeuze; inloggen gaat daarna met alle gewone controles.
  - **Afmelden Beheerder**, **Afmelden Gebruiker** of **Afmelden Gast** (rood): vraagt *Weet je het zeker?* met **Ja** / **Nee**; Ja beëindigt de sessie en toont het startscherm.
- **Authenticator-code onthouden**: na een goede code onthoudt de Cerbo dat voor die browser en dat account (cookie `ress_code`).
  Afmelden en weer inloggen, of ontgrendelen, binnen **1 uur na de laatste activiteit** vraagt dan alleen de pincode.
  Ander apparaat of andere browser, ander account, langer dan 1 uur stil, een nieuwe pincode of een andere rol = weer de code.
- **Automatisch vergrendelen** na de tijd in *5. Toegang* zonder activiteit (klikken, typen, bewegen, scrollen). Een
  onzichtbaar dashboard telt als geen activiteit: de computer handmatig of automatisch vergrendeld, schermbeveiliging,
  ander tabblad of geminimaliseerd. Na de slaapstand telt de slaaptijd mee. De Cerbo houdt het ook zelf bij, dus het
  werkt ook als de browser dicht is of slaapt.
- Zolang het dashboard vergrendeld is, krijgt de browser geen gegevens en weigert de Cerbo alle bediening.
- Vergrendelen werkt alleen met *Pincode vragen* aan (anders is er niets om mee te ontgrendelen); dan is de knop verborgen.

### 7.3 Instellingen > 5. Toegang

| Onderdeel | Werking |
| --- | --- |
| Pincode vragen | Vraagt de pincode bij het inloggen. Uit kan pas als de Authenticator uit staat. |
| Authenticator inschakelen | Beheerders bevestigen met een Authenticator-code. Kan pas als er minstens één code gekoppeld is; zet *Pincode vragen* mee aan. |
| Accounts | Pop-up met Naam, Rol, Actief (schakelaar), Laatst gebruikt en ✎ (bewerken). Bovenaan het blok **Aanvragen** (oranje) met naam, datum, toelichting, een rolkeuze (Gast, Gebruiker of Beheerder), **Goedkeuren** en **Afwijzen**. *Nieuw account*: naam, Beheerder, Gebruiker of Gast, pincode (4 tot 8 cijfers, 2x, met oogje), Actief. Bij bewerken: pincode leeg = niet wijzigen. Maximaal 10 accounts; er moet altijd minstens één actieve beheerder zijn. |
| Tijdelijke pincode maken (vanaf build 76) | In de pop-up Accounts, bij *Pincode vergeten* of bij ✎. Voor je eigen account moet een andere beheerder dit doen. |
| Gastaccounts toestaan | Alle gasten in één keer aan of uit (uit = gasten direct uitgelogd). |
| Aanvragen | Opent de pop-up Accounts; het oranje getal is het aantal open aanvragen. |
| Toegang aanvragen toestaan | Toont de link *Toegang aanvragen* op het startscherm (standaard uit). Bestaande aanvragen blijven staan als je hem uitzet. |
| Automatisch vergrendelen na | Keuzelijst: 5, 10, 15 (standaard), 30 of 60 min, of Nooit (alleen met de knop). Werkt alleen met *Pincode vragen* aan. |
| Authenticator bijwerken | Pop-up met maximaal 5 QR-codes: *QR code x van y* met datum, benaming, Nieuw/Vorige/Volgende/Verwijderen. Een nieuwe code toont de QR-code en de sleutel; na *Koppelen* met een code uit de app wordt hij **Actief** en is de QR-code niet meer te zien. *Venster sluiten* bewaart de benaming en toont 5 seconden de wijzigingen. Groen vinkje = minstens één code gekoppeld. |
| Module installeren / bijwerken (vanaf build 70) | Verschijnt als de toegangsmodule op de Cerbo ontbreekt of ouder is dan 1.5.1. Is hij ouder, dan opent het dashboard ook vanzelf *Instellingen* met een pop-up (alleen voor een Beheerder; *Later* sluit hem tot je het dashboard opnieuw opent; is de module geplaatst, dan heet die knop *Sluiten*). Plaatst de module met één klik, met een back-up van wat er stond, of toont de stappen via SSH. Daarna Node-RED op de GX één keer uit en weer aan. |
| QR-bestand plaatsen (vanaf build 78) | Verschijnt als de module goed is, maar het bestand voor QR-codes op de Cerbo ontbreekt. Eén klik zet het terug. |

Onderaan staat een samenvatting (aantal accounts, beheerders, gebruikers, gasten, gekoppelde Authenticators, open aanvragen, vergrendelde sessies) en wie er is ingelogd.
Staat *Toegang* uit, dan zijn de schakelaars grijs met uitleg; Accounts en Authenticator kun je dan alvast klaarzetten.
Alleen een beheerder kan dit wijzigen. Elke wijziging komt in de *Laatste meldingen*.

### 7.4 Node-RED, tabblad 0. Toegang

- **0.0 Hoofdschakelaar RESS** (vanaf build 69): *RESS AAN* / *RESS UIT*, zie [Hoofdschakelaar RESS](#hoofdschakelaar-ress).
- **0.1 Toegang aan of uit (inloggen)**: *Toegang AAN* / *Toegang UIT* (standaard UIT). AAN kan pas als er een actieve beheerder is.
  Dit is ook de **noodtoegang** als het dashboard niet meer bereikbaar is.
- **0.2 Schakelaars**: *Pincode vragen*, *Authenticator* en *Gastaccounts* AAN/UIT, met dezelfde regels als het dashboard.
  De standen staan als node-status onder de functies. *Automatisch vergrendelen* toont de gekozen tijd en het aantal vergrendelde
  sessies; met *Vergrendelen na 15 min* / *Vergrendelen nooit* kun je het ook hier zetten.
- **0.3 Koppeling**: geeft de taal door aan het startscherm, zegt welke widgets gasten mogen gebruiken en welke alleen beheerders
  (Instellingen), en zet de meldingen van
  de module in de meldingenlijst.

### 7.5 Accounts vanuit de app

| Onderwerp | Richting | Inhoud |
| --- | --- | --- |
| `robosoft/ress/accounts/lijst` | naar de app (retained) | `accounts` (id, naam, rol, actief, laatst, geblokkeerdMin), `aanvragen` (id, naam, toelichting, aangevraagd), `aanvragenToestaan`, `rollen`, `gast`, `toegang`, `pincode`, `auth` |
| `robosoft/ress/accounts/opdracht` | van de app | `actie` (nieuw, wijzig, actief, verwijder, goedkeuren, afwijzen), `id`, `naam`, `rol` (beheerder, gebruiker, gast), `pincode`, `actief`, `ref` en `beheerder` {`naam`, `pincode`} |
| `robosoft/ress/accounts/antwoord` | naar de app | `ok`, `fout`, `actie` (ook `pincode`), `ref`, bij `pincode` ook `geblokkeerdMin` en `over` |
| `robosoft/ress/accounts/inloggen` | van de app | `id` of `naam`, `pincode`, `code` (beheerder als *Authenticator inschakelen* aan staat), `apparaat`, `ref`; met `alleenCode` = true alleen de code controleren, daarna `bewijs` meesturen met de pincode (module 1.2.3) |
| `robosoft/ress/accounts/inloggen/antwoord` | naar de app | `ok`, `fout`, `id`, `naam`, `rol`, `code` (code was nodig), `alleenCode`, `bewijs` (na een goede code, 5 minuten geldig), `geblokkeerdMin`, `over` (pogingen over), `ref` |
| `robosoft/ress/accounts/pincode` | van de app | eigen pincode wijzigen: `id` of `naam`, `oud`, `nieuw` (4-8 cijfers), `apparaat`, `ref`; antwoord op `accounts/antwoord` |
| `robosoft/ress/toegang/gast` | van de app | `aan` (true/false), `ref` en `beheerder` {`naam`, `pincode`} |

Elke opdracht van de app moet de naam en pincode van een actieve beheerder meesturen (telt mee voor de blokkade). Alleen zolang
er nog geen actieve beheerder is, mag de app de eerste aanmaken zonder controle. Pincodes kunnen alleen gezet worden, nooit
teruggelezen. Inloggen en de eigen pincode wijzigen gaan zonder beheerder, met dezelfde blokkade als het startscherm (5 keer fout =
15 minuten, gedeeld met het dashboard); ze werken ook als *Toegang* uit staat. Een gewijzigde pincode geldt direct, ook op
het dashboard (wie daar met dat account is ingelogd, moet opnieuw inloggen). Alleen live: zonder verbinding met de Cerbo geen wijziging.
Aanvragen kan alleen op het startscherm van het dashboard, goedkeuren en afwijzen ook in de app. De app is een apart project: [RESS-App](https://github.com/Robje72/RESS-App).

---

## Achter de schermen: zo rekent RESS

### Omschakelen tussen DESS en RESS

- **DESS aan:** DESS Mode 1 naar de GX, de *DESS minimum SoC* naar `MinimumSocLimit`, het grid setpoint naar het
  *neutraal setpoint* (zodat er geen oud RESS-setpoint blijft staan), en een eventuele handmatige stand vervalt.
  RESS schrijft daarna niets meer naar setpoint en MinSoC.
- **DESS uit:** DESS Mode 0 en RESS neemt de sturing over (prijzen ophalen, blokken rekenen, elke 15 s uitsturen).
- Wordt DESS in VRM of op de GX veranderd, dan merkt tabblad 1.0 dat via `/Settings/DynamicEss/Mode` en volgt het
  dashboard. Na een eigen omschakeling wordt de teruggelezen stand 10 s genegeerd, zodat een oude waarde de keuze niet terugdraait.

### Zonnetijden en verkoopschema naar VRM

Elke nacht om 00:05 (en bij de start of na een wijziging) berekent tabblad 1.0 zonsopkomst en zonsondergang voor de
ingestelde locatie (standaard zonnestand-algoritme, zonhoogte −0,833°). Zonsopkomst wordt **naar boven** en zonsondergang
**naar beneden** afgerond op een kwartier. Met de zonnebonus aan ziet het verkoopschema er zo uit:

| Van | Tot | Formule |
| --- | --- | --- |
| 00:00 | zonsopkomst | verkoop |
| zonsopkomst | zonsondergang | verkoop met zonnebonus |
| zonsondergang | 00:00 | verkoop |

Dit schema gaat voor alle dagen van de week als `sellPriceFormulaSchedule` naar de VRM-API (`PATCH …/dynamic-ess-settings`).
Zijn token en site-id net na het opstarten nog niet geladen, dan wacht de flow tot 60 s. Een fout (bijvoorbeeld HTTP 401/403:
token of site-id ongeldig) komt in de meldingen.

### Prijzen ophalen

- De bron is instelbaar in [6.5 API's](#65-apis) (standaard EnergyZero).
Vanaf build 63:

| Moment | Vandaag | Morgen |
| --- | --- | --- |
| Start van Node-RED | ophalen als de prijzen ontbreken (of er uurprijzen staan) | tussen 13:00 en 21:00 meteen één poging; na 21:00 ook één poging als de kwartierprijzen ontbreken |
| 00:00 – 13:00 | niets, tenzij de prijzen ontbreken | niets (status *wordt opgehaald vanaf 13:00*) |
| 06:00 | uurprijzen omdat de kwartierprijzen gisteren om 21:00 niet binnen waren: nog één poging | – |
| 13:00, 14:00 … 21:00 | 13:00: nog uurprijzen? Dan nog één (laatste) poging | elk heel uur, tot de kwartierprijzen binnen zijn |
| *Herberekenen*, *Opslaan* | direct ophalen | direct ophalen, alleen vanaf 13:00 |

- Antwoordt de bron bij de kwartierprijzen met 404 *prices do not span the whole requested date* (nog niet vrijgegeven), dan
  worden eenmalig de **uurprijzen** opgehaald (elk uur = 4 kwartieren met dezelfde prijs) en wordt daarmee gepland. Komen de
  kwartierprijzen later binnen, dan vervangen ze de uurprijzen en wordt opnieuw gepland (vanaf het lopende kwartier).
- Om 21:00 nog geen kwartierprijzen: melding *de uurprijzen blijven staan, nog één poging om 06:00*. Lukt 06:00 ook niet: nog één
  om 13:00; daarna blijft de dag op uurprijzen. Kwartierprijzen alsnog binnen: melding *alsnog binnen, planning vernieuwd*.
- Of een dag uur- of kwartierprijzen heeft, staat in de prijstabel zelf (`uurprijs` per kwartier), dus ook na een herstart bekend.
- Een netwerkfout of een andere fout bij *morgen* telt als poging; het volgende hele uur is de herhaling.
- Bij een fout voor *vandaag* zonder prijzen: per ronde 3 pogingen met 5 minuten ertussen, na een mislukte ronde 45 minuten wachten,
  maximaal 3 rondes (9 pogingen, ongeveer 2 uur). Vanaf build 74 gaat RESS daarna elk kwartier door tot de prijzen er zijn.
- **Na een herstart (build 74)** staan de prijzen van vandaag en morgen er meteen weer: RESS bewaart ze in `ress_geheugen.json`, samen met de zonverwachting, een handmatige stand, het laaddoel van het lopende blok en de laatste 50 meldingen.
  De tarieven worden met je formules van nu berekend. Wissel je van prijsbron, dan haalt RESS alles opnieuw op.
- **Bewaker (build 74).** Elke minuut kijkt RESS of de prijzen en de zonverwachting er zijn. Ontbreekt er iets, dan staat op *RESS*, bij *Statistieken* > Morgen en in *Laatste meldingen* wat er mist, waarom, wanneer de volgende poging is en wat RESS intussen doet.
  Voor morgen komt de melding vanaf 15:00. Is het opgelost, dan volgt een melding dat ze binnen zijn.
- Tot en met build 62 werd elk uur vandaag én morgen opgevraagd (ook 's nachts), elke dag om 16:30, en bij uurprijzen elke 15 minuten tot 21:00.
- Alleen kwartieren die echt op die dag vallen worden gebruikt. Op zomer- en wintertijddagen zijn dat er 92 of 100.
- Elke nacht om 00:15 worden de tabellen ouder dan gisteren opgeruimd.

Per kwartier worden berekend: **inkoop** = formule inkoop(p), **verkoop** = formule verkoop(p), of met zonnebonus tussen
zonsopkomst en zonsondergang als de zonnebonus aan staat.

### Doorlopende planning (vanaf build 61)

Node *Doorlopende planning (vandaag en morgen)* in tabblad 2.0 rekent na elke nieuwe prijstabel, na *Herberekenen* en elke
5 minuten opnieuw. De oude planning per dag (tot en met build 60) is in build 77 verwijderd.

1. **Tijdlijn**: alle kwartieren met een prijs van het huidige kwartier tot de laatste bekende prijs, over middernacht heen. Vanaf build 69 loopt de tijdlijn altijd 48 uur door: kwartieren
   zonder prijs krijgen de gemiddelde prijs van hetzelfde tijdstip. Daar wordt alleen voor het huis geladen, nooit voor de handel.
2. **Start**: de huidige SoC en de accucapaciteit (gemeten als die recent is).
3. **Per kwartier** drie keuzes, met wat er dan gebeurt:

| Keuze | Accu | Grenzen |
| --- | --- | --- |
| Laden | het volle laad-setpoint (dag/nacht) erin; het huis en het rendementsverlies komen uit het net. Minder alleen als de aansluitlimiet − verbruik + zon krapper is (vanaf build 63; daarvoor laad-setpoint + zon − verbruik, maal het rendement) | tot *Maximum SoC bij laden*; geen los laadkwartier voor minder dan een kwart kwartier |
| Ontladen | ontlaad-setpoint + verbruik − zon eruit | tot *Ontladen minimum SoC* (met *Altijd genoeg bewaren voor het huis*: tot de ondergrens hieronder) |
| Wachtstand | zon − verbruik erin of eruit | tussen *Wachtstand minimum SoC* en 100% |

   Kosten: afname × inkoopprijs, teruglevering × verkoopprijs; rendement √(rendement) bij laden en bij ontladen; per ontladen
   kWh de slijtagekosten en het minimale cyclusverschil. Zon uit de zonvoorspelling, verbruik = gemiddelde van hetzelfde kwartier
   over de afgelopen 7 dagen (eigen metingen; anders het nachtverbruik).
4. **Beste reeks keuzes** over de hele tijdlijn (dynamisch programmeren over de energie in de accu, stappen van 0,1 kWh).
   Energie die aan het eind over is, telt tegen de laagste inkoopprijs, zodat er niet geladen wordt voor na het einde van de tijdlijn. Zakt de accu in een reeks toch onder het minimum terwijl het huis stroom nodig heeft, dan telt dat zwaar mee: de planner laadt dan liever eerder.
5. **Controle per cyclus**: ontladen alleen als netto verkoop (gemiddeld) − laadprijs (gemiddeld) ≥ minimaal cyclusverschil
   en er minstens 1 kWh ontladen wordt; anders wordt dat stuk wachtstand en wordt er opnieuw gerekend.
6. **Laaddoel**: de hoogste geplande SoC, begrensd op de *Maximum SoC bij laden*. De instelling *Laaddoel zonder ontladen* is vervallen in build 64.
   De prijs van de energie in de accu is het gewogen gemiddelde van wat er geladen is (vanaf build 64).
7. **Lopend kwartier**: houdt de keuze van de vorige berekening.
8. **Rustige planning** (vanaf build 81): de vorige verdeling wordt opnieuw doorgerekend met de SoC, prijzen en verwachtingen van nu. Is de nieuwe in totaal minder dan *Starttijd wisselen vanaf* voordeliger, dan blijft de vorige staan. Een accu die leeg dreigt te raken telt zwaar mee, dus dan wisselt de planning wel.
9. **Gehaald laadvermogen** (vanaf build 81): laadt de accu in de praktijk langzamer dan het laad-setpoint, dan rekent de planning met het gemeten vermogen. Dat komt uit de laatste 7 dagen, apart voor dag en nacht, en vraagt minstens 3 laadkwartieren. De sturing blijft het ingestelde vermogen vragen.

**Uitvoer.** `planning_doorlopend` (per kwartier en per cyclus) en, voor de sturing, de grafieken en de app, het bekende
formaat per datum (`stroomprijzen_blokken_dd-mm-jjjj`). Een cyclus over middernacht staat bij beide dagen. Het laadblok heeft
een lijst met laadkwartieren: de sturing laadt alleen in die kwartieren en staat ertussen in de wachtstand (zonder naladen).
Wachtblokken liggen nooit over een laad- of ontlaadkwartier van een andere cyclus.

### Ondergrens na het ontladen

Vanaf build 63 krijgt elke cyclus met ontladen een **ondergrens**: de SoC waarop het ontladen naar het net stopt, zodat de accu
daarna het huis kan dekken tot het volgende laden.

- **Huisverbruik na het ontladen**: van het laatste ontlaadkwartier tot het eerste kwartier van het volgende laden, per kwartier
  verbruik × (1 + marge) − zon; het grootste tekort onderweg telt (zon tussendoor laadt de accu weer bij).
- **Schakelaar uit** (standaard): ondergrens = de geplande SoC na het ontladen + het extra verbruik door de marge. De planner heeft
  dan al per kWh gekozen tussen terugleveren en bewaren.
- **Schakelaar aan**: ondergrens = *Wachtstand minimum SoC* + huisverbruik (met marge) / capaciteit, en de planner rekent daar ook mee.
- Nooit lager dan *Ontladen minimum SoC*.
- In `stroomprijzen_blokken_*`: `ontlaad_blok.ondergrens_soc_pct`, `huis_kwh`, `huis_tot` en per ontlaadkwartier `verbruik_kwh`.

### Sturing elke 15 seconden

Elke 15 seconden bepaalt tabblad 2.0 de stand (als DESS uit staat). Volgorde:

1. **Handmatige stand actief?** Dan die stand (zie 1.2).
2. **Loopt er een leersessie van de accu?** Dan laden, ontladen of rust volgens de sessie (zie [5.1](#51-accugezondheid)).
3. **In een laadblok, of aan het naladen?** Laden met het dag- of nachtvermogen, MinSoC = *Laden minimum SoC*.
4. **In een ontlaadkwartier?** Ontladen (zie [Live ontlaadsturing](#live-ontlaadsturing)).
5. **In een wachtblok?** Wachtstand.
6. Anders: **wachtstand** met *Geen actief blok* (of *Geen schema voor <datum>* als er geen prijzen zijn).

**Dag of nacht:** dag is van *Start dagmodus* tot *Start nachtmodus*, nacht de rest. Dat bepaalt welk laad- en ontlaadvermogen geldt.

Daarna worden de omvormerlimieten gezet (zie hieronder). Het setpoint, de MinSoC en de limieten gaan alleen naar de GX (`/Settings/CGwacs/AcPowerSetPoint` en
`/Settings/CGwacs/BatteryLife/MinimumSocLimit`) als ze **verschillen van de huidige waarde op de GX**.

### Laden en ontladen via de omvormerlimieten

RESS stuurt het vermogen van de accu niet alleen met het grid setpoint, maar ook met de limieten van de GX. Laden gaat
sinds build 40 via de **DVCC max laadstroom** (`/Settings/SystemSetup/MaxChargeCurrent`): staat DVCC aan (bij een
BMS via CAN-bus altijd), dan negeert de Cerbo *MaxChargePower*.

| Stand | Grid setpoint | Max laadstroom DVCC (`MaxChargeCurrent`) | Max omvormervermogen (`MaxDischargePower`) |
| --- | --- | --- | --- |
| Laden | de **aansluitlimiet** (bijv. 13750 W) | laden dag/nacht max / accuspanning, afgerond in A (maximaal het plafond; pas bij 3 A verschil een nieuwe waarde) | plafond |
| Ontladen | −ontlaadvermogen, plus het zonvermogen (zie hieronder) | plafond | het grid setpoint, maximaal het plafond |
| Wacht / geen blok | wacht-setpoint | plafond | plafond |
| Dynamic ESS aan | (niet door RESS) | eenmalig terug naar het plafond | eenmalig terug naar het plafond |

Een plafond wordt alleen van de Cerbo overgenomen als RESS die waarde niet zelf schreef en de laatste schrijfactie meer
dan 60 s geleden is.

Bij laden mag het net dus tot de aansluitlimiet leveren: het huis krijgt wat het nodig heeft en de accu laadt met precies
het ingestelde vermogen. In de actieve modus staat dan bijvoorbeeld `accu max 109A (~5982W), net tot 13750W`. Is een plafond
nog onbekend, dan werkt de sturing zoals vóór build 38, alleen met het grid setpoint. Een limiet wordt alleen geschreven
als hij verandert, en niet binnen 60 s opnieuw dezelfde waarde (de instelling staat in het flashgeheugen van de Cerbo).

<a id="ontladen-met-zon"></a>**Ontladen met zon.** Tijdens ontladen houdt de Multi het net op het grid setpoint. Zonder
aanpassing zou de zon een deel van de teruglevering overnemen en blijft de accu voller dan gepland. Daarom komt in een
ontlaadkwartier het actuele zonvermogen (MPPT plus AC-PV, groep 2.8) **bovenop** het geplande accuvermogen:

> grid setpoint = −min(aansluitlimiet, GX max teruglevering, gepland accuvermogen + zonvermogen)

Het zonvermogen wordt afgerond op 250 W en pas bij 500 W verschil aangepast (minder schrijfacties). Een zonmeting die
ouder is dan 2 minuten telt niet mee.

**Accu niet in de auto ontladen.** Laadt de auto (meer dan 500 W) en is er geen laad- of ontlaadblok, dan gaat het grid
setpoint omhoog met het laadpaalvermogen (afgerond op 250 W, maximaal de aansluitlimiet).

### Naladen tot de CVL

Een SoC van 100% betekent nog niet dat de accu echt vol is. Na een laadblok laadt RESS daarom door tot de accuspanning
**2 minuten** op de laadspanning (CVL) van de JK-BMS staat (marge 0,05 V), bijvoorbeeld 57,00 V. Voorwaarden:

- het laadblok is net afgelopen, er is geen handmatige stand en *Max. SoC bij laden* is 100%;
- de JK-BMS geeft een verse spanning en CVL (de laatste 2 minuten);
- *Max. laadduur op 100% SoC* is groter dan 0.
- de accu heeft *Doorladen vanaf SoC* bereikt (vanaf build 75, standaard 100%). Stopt de planning eerder, bijvoorbeeld bij 80%, dan wordt er niet nageladen.

Het naladen stopt als de accu vol is, als een ontlaadkwartier begint, bij een handmatige stand, of na de maximale duur.
Is de accu dan nog niet vol, dan wordt de maximale duur **met 15 minuten verlengd** (tot hoogstens 240 min) en bewaard:
de flow leert zo hoe lang jouw accu nodig heeft. Elk begin, einde en verlenging komt in de meldingen.
Staat *Laadduur automatisch bijstellen* uit (vanaf build 75), dan blijft jouw maximale duur staan en toont Instellingen > 4 alleen het advies.

### Nachtverbruik

Van start nachtmodus tot start dagmodus meet tabblad 2.0 eens per minuut het huisverbruik (L1 + L2 + L3, `/Ac/Consumption`).
Minuten waarin de auto laadt (en tot 2 minuten daarna) tellen niet mee. Bij start dagmodus wordt het gemiddelde in kW
vastgelegd, als er minstens 30 minuten gemeten zijn; anders blijft de vorige waarde staan. Dit nachtverbruik gebruikt
Instellingen > 1 voor *Laadpaal max*. Je kunt het zelf aanpassen; de volgende ochtend wordt het opnieuw gemeten. Bij
Opslaan overschrijft het veld alleen een nieuwere meting als je de waarde zelf veranderd hebt.
Staat *Nachtverbruik automatisch bijstellen* uit (vanaf build 75), dan wijzigt het veld niet meer vanzelf en staat de gemeten waarde eronder.

### Maximum SoC bij laden

Is de *Max. SoC bij laden* lager dan 100%, dan stopt laden zodra de SoC die waarde bereikt (wachtstand). In een gepland
laadblok mag er pas weer geladen worden als de SoC **2% onder het maximum** zakt (hysterese). Handmatig laden stopt
bij het maximum definitief. Voor het dagelijkse laadblok zonder ontladen geldt geen hysterese: na het laaddoel blijft
de accu in de wachtstand tot het eind van de aaneengesloten laadkwartieren. Het volgende geplande laadkwartier laadt weer, ook als RESS het later
aan hetzelfde laadblok heeft toegevoegd (build 79).

### Live ontlaadsturing

Met een accucapaciteit groter dan 0 en een bekende SoC wordt het ontladen opnieuw verdeeld vanaf het eind van het
laadblok (zonder laadblok: een kwartier vóór het eerste ontlaadkwartier), eens per 5 minuten en bij elk nieuw kwartier.
De SoC zelf wordt elke ronde bewaakt:

> beschikbare energie (kWh) = capaciteit × (live SoC − ondergrens) / 100 − verwacht huisverbruik in de resterende ontlaadkwartieren

De ondergrens is die van de cyclus (zie [Ondergrens na het ontladen](#ondergrens-na-het-ontladen)), minstens de *Ontladen minimum SoC*;
tijdens het ontladen is dat ook de MinSoC op de Victron. Is de ondergrens bereikt, dan volgt de wachtstand (*ONTLADEN gestopt bij xx%:
rest bewaard voor het huis*). Tot en met build 62 stond hier de ontladen minimum SoC, zonder het huisverbruik.

1. Voor elk resterend ontlaadkwartier: maximale energie = volle ontlaadvermogen van dat kwartier (dag of nacht) × 0,25 uur
   (voor het lopende kwartier alleen het deel dat nog over is).
2. De beschikbare energie wordt eerst aan de **duurste** kwartieren gegeven, op vol vermogen.
3. Het kwartier waar de energie opraakt, krijgt het restant: **langzamer ontladen** (vermogen afgerond op 50 W).
4. De overige kwartieren krijgen niets: **wachten**, en de MinSoC wordt op de huidige SoC gezet (niet hoger dan de
   wacht-MinSoC, niet lager dan de ontlaad-MinSoC), zodat het huisverbruik de accu niet leegtrekt en de GX niet uit het net bijlaadt.
5. Is er méér energie dan gepland (bijvoorbeeld door zon na het laadblok), dan ontlaadt elk gepland kwartier op het volle
   vermogen. Wat dan nog over is, neemt de planning mee: die rekent elke 5 minuten opnieuw en kan er kwartieren bij kiezen.

Onder 100 W wordt niet ontladen. Aan het einde van elk laadblok wordt de SoC vergeleken met het doel; bij 3% of meer
te laag volgt een melding en zorgt deze verdeling dat de beschikbare energie naar de duurste kwartieren gaat.

### Effectieve accucapaciteit

Tabblad 2.0 meet de echte capaciteit: de energie in of uit de accu (vermogen × tijd) gedeeld door de SoC-verandering.

> meting (kWh) = |energie| / (|SoC-verschil| / 100), na elke 5% SoC-verschil in dezelfde richting
>
> nieuwe waarde = 0,7 × vorige waarde + 0,3 × meting, begrensd op 50–120% van de ingestelde capaciteit

Een meting is 48 uur geldig. Wisselt de richting of valt het vermogen langer dan 60 s weg, dan begint de meting opnieuw.

---

## Veiligheid en fail-safes

| Situatie | Wat RESS doet |
| --- | --- |
| SoC onbekend, ouder dan 60 s of **bevroren** | niet ontladen (wachtstand) |
| Bevroren SoC | de SoC verandert niet terwijl er meer dan max(1 kWh, 4% van de capaciteit) in of uit de accu ging. Laden op 99–100% telt niet mee (absorptie). Melding *SoC-uitlezing bevroren* |
| Laadmodus met negatief setpoint, ontlaadmodus met positief setpoint, of een setpoint dat geen getal is | **veilig setpoint** naar de GX + melding |
| Setpoint groter dan de aansluitlimiet | begrensd op ± aansluitlimiet |
| Omvormerlimiet ongeldig (niet −1 en buiten 0–30000 W) | niet geschreven |
| MinSoC kleiner dan 5, groter dan 100 of geen getal | **veilige MinSoC** |
| Eerste installatie nog niet klaar (vanaf build 70) | wachtstand met −50 W, geen laden of ontladen; knoppen en app-opdrachten worden geweigerd |
| Instellingen ontbreken terwijl DESS zeker uit staat | veilig setpoint en veilige MinSoC |
| DESS gaat aan | setpoint naar neutraal, MinSoC naar DESS minimum SoC |
| Ongeldige invoer in het dashboard | niets opgeslagen, melding met alle fouten |

### Hoofdschakelaar RESS

![RESS staat uit](docs/readme/7b-ress-uit.png)

Vanaf build 69 staat boven op tabblad *0. Toegang* de groep **0.0 HOOFDSCHAKELAAR RESS**, met *RESS AAN* en *RESS UIT*. De stand blijft bewaard na een herstart (`ress_hoofdschakelaar.json`).

- **Uit**: RESS stuurt, plant en haalt niets meer op. Grid setpoint, MinSoC, laad- en omvormervermogen en de DVCC-laadstroom gaan één keer terug naar hun gewone waarde. RESS leest ze terug en probeert het
  elke 15 seconden opnieuw tot ze kloppen. Daarna schrijft hij niets meer, zodat je ze zelf op de Cerbo kunt wijzigen. Staat Dynamic ESS aan, dan laat RESS alles staan.
- **Victron** regelt de accu dan zelf (eigen verbruik tot *DESS minimum SoC*, of Dynamic ESS). Slim laden en een lopende leersessie stoppen, en de laadtimer van de app start niet. Een auto die al op de timer laadt, stopt op de ingestelde tijd.
- **Statistieken** meten door. Alle pagina's tonen *RESS staat uit*, met de echte stand van Dynamic ESS en de cijfers van vandaag; de app krijgt dezelfde stand.
- **Aan**: RESS haalt de prijzen op, plant opnieuw en stuurt na ongeveer 20 seconden weer. De keuze voor Dynamic ESS van vóór het uitzetten komt terug.
- Aan- en uitzetten kan alleen in Node-RED, niet in het dashboard of de app. Is het bestand beschadigd, dan blijft RESS voor de zekerheid uit, met een melding.
- Wil je Node-RED stoppen of de flows verwijderen, zet dan eerst RESS uit en wacht op *losgelaten*. Een terugkeer naar build 68 of ouder zet RESS weer aan, want die builds kennen de schakelaar niet.

---

## Mappen, tabbladen en importeren

### Mappen

| Map | Inhoud |
| --- | --- |
| `flows/aangepast/` | De actuele losse tabbladen 0. Toegang, 1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0 en 9.0. Hier houden de groepen hun oude plek; `tools/indeling.py` zet ze in het importbestand dichter bij elkaar. |
| `handleiding/` | De teksten van de handleiding in vijf talen, de opbouw en het paneel. `python3 tools/handleiding.py` zet ze in tabblad 5.0 en controleert ze. |
| `demo/` | De demo van het dashboard in één HTML-bestand. Gemaakt met `node bouw.mjs` in `tools/demo/` (eerst eenmalig `npm install`). |
| [`INSTALL.md`](INSTALL.nl.md) | Instructies voor installeren, bijwerken en verwijderen, in vijf talen (`INSTALL.md` is Engels, verder `.nl`, `.de`, `.fr` en `.es`). Controleren met `python3 tools/installatie.py`. |
| `cerbo/` | De toegangsmodule voor Node-RED op de Cerbo (niet importeren: het dashboard plaatst hem, of je kopieert hem zelf; zie [INSTALL.nl.md](INSTALL.nl.md#6-toegangsmodule-inloggen-optioneel)). |
| `flows/RESS-Node_Red-Dashboard_…_buildN_JJJJ-MM-DD_UUMM.json` | Alle tabbladen in één importbestand, met buildnummer, datum en tijdstip van bouwen (Nederlandse tijd). Gemaakt met `python3 tools/alle-flows.py`. |
| `docs/readme/` | De afbeeldingen van deze README. |
| `vendor/` | Broncode van `@victronenergy/node-red-contrib-victron` en `victron-vrm-api`, ingepakt (`.tgz`), alleen als naslag. |

### Tabbladen

| Tabblad | Doel |
| --- | --- |
| 0. Toegang | Hoofdschakelaar RESS, en de schakelaars van de toegang (accounts, pincode, Authenticator, gasten), noodtoegang |
| 1.0 DESS-RESS Zonnetijden en Verkoopprijs | Schakelen DESS/RESS, centrale handmatige stand, zonnetijden, verkoopschema naar VRM, DESS Mode teruglezen |
| 2.0 Prijzen, Blokken & Victron Uitsturing | EnergyZero-prijzen, blokberekening, elke 15 s setpoint, MinSoC en limieten naar de GX, capaciteitsmeting, nachtverbruik (2.7) en zonvermogen (2.8) meten, instellingenbestand |
| 3.0 Dashboard Statistieken | Pagina Statistieken: VRM-statistieken ophalen en tonen, live netvermogen |
| 4.0 Dashboard 2.0 | Pagina's Energiebeheer, RESS en Instellingen (met kolom 5. Toegang), sessie in het zijmenu |
| 5.0 Dashboard Taal & Vertaling | Taalkeuze NL/EN/DE/FR/ES, de buildregel in het zijmenu bladeren met de pijltjestoetsen, de eerste installatie, Snel instellen, backups en importeren |
| 6.0 App-koppeling (MQTT) | Koppeling met de RESS-app via `robosoft/ress/*` |
| 7.0 Dashboard Laadpaal | Pagina Laadpaal, slim laden en de laadtimer (`robosoft/evtimer/*`) |
| 8.0 Dashboard JK-BMS | Pagina JK-BMS |
| 9.0 Accugezondheid | Pagina Accugezondheid: doorlopend meten en de leersessie |

### Importeren

Volg [INSTALL.nl.md](INSTALL.nl.md): [eerste installatie](INSTALL.nl.md#2-eerste-installatie), [een bestaand dashboard bijwerken](INSTALL.nl.md#4-een-bestaand-ress-dashboard-bijwerken)
of [naast eigen flows](INSTALL.nl.md#5-naast-eigen-flows-of-een-eigen-dashboard). Kort samengevat:

- Importeer het nieuwste `flows/RESS-Node_Red-Dashboard_…_buildN_….json` in één keer, nadat je de oude tabbladen en config-nodes hebt verwijderd. Zo blijven de link-nodes tussen de tabbladen heel.
- Kies nooit *Import copy*: elke node krijgt dan een ander nummer.
- Importeer je toch losse bestanden uit `flows/aangepast/`, doe dan 2.0, 1.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 3.0, 0. Toegang en controleer de link-nodes "Naar Flow …".

### App-koppeling (6.0)

- **Naar de app (retained, bij een wijziging en minstens elke 5 minuten):** `robosoft/ress/status`, `schema`, `analyse`, `meldingen` en `instellingen`.
- **Van de app:** `robosoft/ress/cmd`. Opdrachten gaan via dezelfde link-nodes als de dashboardknoppen.
- **Instellingen uit de app** gaan door een kopie van de formulierfuncties van 4.0, met dezelfde controles; de uitkomst gaat naar `robosoft/ress/antwoord`.
  Sinds build 44 zijn ook `nachtverbruikKw` en `standaardDuur` (handmatige stand) vanuit de app
  in te stellen.
- **Apparaten (build 64):** `robosoft/ress/status` bevat `apparaten`, dezelfde lijst als bij Actieve modus (`id`, `soort`, `naam`, `stand`, `vermogenW`, `tekst`, `sub`). `laadDoelZonderOntladen` staat niet meer in de instellingen; een oudere app die hem stuurt wordt genegeerd. Tonen in de app vraagt een app-update.
- **Build 77:** `robosoft/ress/status` bevat `build`, het nummer van de RESS-build die draait. `minBlok`, `maxOntlaadKwartieren` en `maxLaadKwartieren` staan niet meer in de instellingen; een app die ze stuurt wordt genegeerd. `accugezondheid` bevat `omvormers`, het rendement per maand.
- **Schema:** per kwartier `kwh` = verwachte energie aan de netkant (sinds build 54), `soc` = doel-SoC, `gemeten` en `prognose` voor de accu-lijn.
- **Zon in het schema (build 65):** elk kwartier heeft ook `zon` = verwachte zonopbrengst in kWh; `null` als er voor dat kwartier geen voorspelling is.
- **Nieuw in build 68**, voor app-versies die dit tonen: `robosoft/ress/laden` (Slim laden, met opdrachten), `statistieken/history` (elke dag op verzoek), `statistieken/verwachting`,
  `zonAccu` in het schema, `accugezondheid` (met opdrachten) en `verversen` (met opdrachten). Elke opdracht krijgt een antwoord met de reden als iets niet kan. Alle berichten staan in
  [`docs/app-koppeling.md`](docs/app-koppeling.md).
- **Nieuw in build 69:** `status` bevat de hoofdschakelaar, de laatste meting, de echte stand van Dynamic ESS en de leersessie; `schema` bevat `voorlopig` (na de laatste bekende prijs). De app meldt de open pagina op `robosoft/ress/app/open`;
  het tempo volgt [6.7 Verversen](#67-verversen). `robosoft/ress/verversen` is vervallen. Staat RESS uit of loopt er een leersessie, dan krijgt een opdracht het antwoord `uit` of `leersessie`.
- **Nieuw in build 73:** `statistieken/kosten` (bedragen), backups en de SD-kaart via `installatie/cmd` (maken, lijst, terugzetten, kopiëren, wissen, afmelden) en `sdKaart` in `status`. RESS voert `robosoft/evtimer/set` nu zelf uit; onderwerpen en velden zijn gelijk gebleven.
  Ook bij `module` en `bewaar` moet de app de naam en pincode van een Beheerder meesturen, behalve zolang er nog geen Beheerder is.
- **Nieuw in build 74:** `prijzen` in `status` (wat er ontbreekt en waarom), `volLaden` in de instellingen met de opdracht `volladen`, `ev` en `laadpaal` in `statistieken/verwachting`, en het logboek via `installatie/cmd` (`logDagen`, `logDag`).
- **Nieuw in build 75:** de opdrachten `formules` en `herstel`, `formulesVanaf`, `herstel` en de schakelaars in de instellingen, `redenen` en `doorladen` bij de laadpaal, `autoLaden` per kwartier in het schema, en de laadgrafiek via `statistieken/laden`. Zie [docs/app-koppeling.md](docs/app-koppeling.md).
- **Nieuw in build 76:** `accounts/herstel` (pincode vergeten en eerste keer inloggen), `vergeten` in `accounts/lijst`, `instellen` bij het inloggen, drie nieuwe opdrachten voor accounts en `laag` in de planning van Slim laden. Zie [docs/app-koppeling.md](docs/app-koppeling.md).
- **Nieuw in build 78:** `versie` in `status` (Pre-release 1.0.0), `robosoft/ress/apparaten` (externe apparaten, in de app alleen voor een Beheerder), de accustand en gegevens van de auto in `robosoft/ress/laden` met vier opdrachten, `zonMaxKwh` en `zonnebonusMax`, `planMorgen` in de verwachting en de prognose van de opslag in `sdKaart`. Zie [docs/app-koppeling.md](docs/app-koppeling.md).
- **Nieuw in build 80:** `robosoft/ress/waarschuwingen` (de accu volgt de planning niet, met begin- en eindtijd) en `robosoft/ress/verloop` (een dag gepland naast werkelijk, op verzoek). Zie [docs/app-koppeling.md](docs/app-koppeling.md).
- **Nieuw in build 81:** `wisselVoordeel` in de instellingen en `laadvermogen` in `robosoft/ress/status`. Zie [docs/app-koppeling.md](docs/app-koppeling.md).
- **Accountbeheer (build 53):** `robosoft/ress/accounts/lijst`, `opdracht`, `antwoord` en `robosoft/ress/toegang/gast`, zie [7.5](#75-accounts-vanuit-de-app).
- Het tabblad wordt opgebouwd met `tools/app-koppeling/bouw.py`. Wijzig je een formulierfunctie in 4.0, draai dan
  `python3 tools/app-koppeling/bouw.py` en daarna `python3 tools/alle-flows.py`.

### Niet in deze repository

Het VRM-token, het instellingenbestand `ess_dashboard_instellingen.json` en het toegangsbestand `ress-toegang.json` van de Cerbo (bevatten gevoelige gegevens).

## Licentie

RESS valt onder de [MIT-licentie](LICENSE). Gebruik is op eigen risico: RESS stuurt je omvormers aan en komt zonder enige garantie. Voor software van anderen in deze repository, zie [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md). RESS is geen product van Victron Energy.
