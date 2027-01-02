# App-koppeling: berichten vanaf build 68

Aanvulling op de bestaande berichten (`status`, `schema`, `analyse`, `meldingen`, `instellingen`, `cmd`, `antwoord`, `accounts/*`, `statistieken/kwartieren` en `/dagen`; die staan in [`docs/ress-mqtt.md`](https://github.com/Robje72/RESS-App/blob/main/docs/ress-mqtt.md) van de app, [RESS-App](https://github.com/Robje72/RESS-App)).
Alles loopt via tabblad 6.0 en de MQTT-broker van de Cerbo. De VRM-broker geeft `robosoft/` niet door, dus alleen thuis of via VPN.

## Regels voor alle berichten

- Gegevens zijn **retained** en komen bij een wijziging, anders elke 5 minuten. `v` is de versie van het bericht (nu 1), `ts` het moment van maken (epoch-ms). Alle tijden zijn epoch-ms.
- Vanaf build 69 hebben ook `schema`, `analyse`, `meldingen`, `instellingen`, `statistieken/kwartieren` en `/dagen` een `ts`; `status` heeft al `heartbeat`. Tussen twee berichten zit nooit meer dan 5 minuten, ook als er niets wijzigt.
- Teksten zijn altijd Nederlands, ook als het dashboard op een andere taal staat. Lees nooit een getal of stand uit een zin.
- Wat de app vraagt, verandert niets aan wat het dashboard toont.
- **Opdrachten** (QoS 1, niet retained) hebben `id` (tekst tot 64 tekens of getal, uniek) en `ts`. RESS voert niet uit: bewaarde berichten, een `id` dat al verwerkt is (hetzelfde antwoord komt nog eens) en opdrachten van meer dan 30 s geleden of vooruit (`code: "tijd"`).
  De verwerkte `id`'s overleven een herstart van Node-RED niet; dat hoeft niet, want na 30 s vervalt een opdracht vanzelf.
- **Antwoorden** (niet retained): `{ v, id, ok, code, fout, ts, ... }`. `ok: true` = aangenomen door RESS, `code` en `fout` zijn dan `null`. Elke telefoon ontvangt alle antwoorden: verwerk alleen je eigen `id`. Geen antwoord binnen 10 s: melden, niet vanzelf opnieuw sturen.

| Onderwerp | Richting | Inhoud |
| --- | --- | --- |
| `robosoft/ress/laden` | naar app | Slim laden |
| `robosoft/ress/laden/cmd` en `/antwoord` | van / naar app | bediening van Slim laden |
| `robosoft/ress/statistieken/history/vraag` en `robosoft/ress/statistieken/history` | van / naar app | één dag van History |
| `robosoft/ress/statistieken/verwachting` | naar app | verwachting voor vandaag en morgen |
| `robosoft/ress/statistieken/kosten` | naar app | bedragen in Statistieken per periode (build 73) |
| `robosoft/ress/statistieken/laden/vraag` en `robosoft/ress/statistieken/laden` | van / naar app | laadgrafiek van de auto van één dag (build 75) |
| `robosoft/ress/schema` | naar app | nieuwe velden `zonAccu` en `autoLaden` (build 75) |
| `robosoft/ress/waarschuwingen` | naar app | waarschuwingen met begin- en eindtijd, nu alleen over de planning (build 80) |
| `robosoft/ress/verloop/vraag` en `robosoft/ress/verloop` | van / naar app | één dag gepland naast werkelijk, per kwartier (build 80) |
| `robosoft/ress/accugezondheid`, `/cmd` en `/antwoord` | beide | Accugezondheid en leersessie |
| `robosoft/ress/status` | naar app | nieuwe velden: hoofdschakelaar, leersessie, Dynamic ESS (build 69), `sdKaart` (build 73), `prijzen` (build 74), `build` (build 77), `versie` (build 78), `laadvermogen` (build 81) |
| `robosoft/ress/installatie/cmd` en `/antwoord` | van / naar app | eerste installatie, Snel instellen, backups, SD-kaart en importeren (build 70 en 73) |
| `robosoft/ress/accounts/herstel` en `/antwoord` | van / naar app | pincode vergeten en eerste keer inloggen (build 76) |
| `robosoft/evtimer/set` en `robosoft/evtimer/state` | van / naar app | de laadtimer; vanaf build 73 door RESS zelf uitgevoerd |
| `robosoft/ress/app/open` | van app | welke pagina de app open heeft (build 69) |
| `robosoft/ress/apparaten`, `/cmd` en `/antwoord` | beide | externe apparaten, zoals een warmtepomp of ventilatie (build 78) |
| `robosoft/ress/verversen`, `/cmd` en `/antwoord` | - | **vervallen in build 69**: ververstijden stel je alleen op het dashboard in |

## Nieuw en gewijzigd in build 81

**De app blijft werken zonder aanpassing.** Er vervalt niets.

- **Nieuwe instelling `wisselVoordeel`** (label *Starttijd wisselen vanaf*, formulier 2, naast `minCyclus`): getal in euro, 0 t/m 5, standaard 0,02. Het is het voordeel in totaal over de hele planning, **niet per kWh**. 0 = wisselen bij elk voordeel. Staat in `robosoft/ress/instellingen` en gaat mee in `{ cmd: "instellingen", waarden: { wisselVoordeel: 0.02 } }`.
  Stuurt een oudere app het veld niet mee, dan blijft de waarde staan. Buiten de grenzen: geweigerd met de reden *starttijd wisselen vanaf: 0 t/m 5*.
- **Gehaald laadvermogen `status.laadvermogen`**: `{ dag, nacht }` in W aan de accukant, elk een getal of `null`. Het is wat de accu de laatste 7 dagen bij laden uit het net haalde. `null` = te weinig gemeten, of het ingestelde vermogen wordt gehaald: reken dan met `ladenDag` en `ladenNacht`.
  Dag en nacht volgen `dagStart` en `nachtStart`. Gebruik dit voor het vermogen per laadkwartier en voor de schatting bij handmatig laden. De lijst met kwartieren op het dashboard en `kwh` in `schema` gebruiken het ook.
- **Logboek**: twee nieuwe regels met `s: "melding"`, te lezen met `logDag`:
  - `{ t, s: "melding", kop: "Laden gepland, maar de accu laadt niet", tekst, niveau: "waarschuwing", code: "laadt_niet", q, soc: [gemeten, gepland] }`: hooguit een per kwartier, vanaf 2 minuten na het begin. `q` is het begin van het kwartier in ms, `tekst` bevat kwartier, SoC en wat de sturing deed.
  - `{ t, s: "melding", kop: "De accu laadt weer volgens de planning", tekst, niveau: "info", code: "laadt_weer", q }`.
- **Rustigere planning**: starttijden in `schema` wijzigen minder vaak. Aan de berichten verandert niets.

## Nieuw en gewijzigd in build 80

**De app blijft werken zonder aanpassing.** Er komen twee onderwerpen bij en er vervalt niets.

- **Waarschuwingen**: `robosoft/ress/waarschuwingen`, zie *Waarschuwingen*. `status.waarschuwingen` (een aantal) en `status.waarschuwingTekst` houden hun naam en betekenis.
- **Verloop van een dag**: `robosoft/ress/verloop`, alleen op verzoek en niet retained, zie *Verloop van een dag*.
- `meldingen` krijgt regels met bron *Controle van de planning*: het begin en het einde van een waarschuwing, en één keer als zon, verbruik, laden of ontladen 5 van de laatste 7 dagen dezelfde kant op afwijkt.

## Nieuw en gewijzigd in build 77

**App build 86 blijft werken.** Er is niets wat de app moet aanpassen; alles hieronder is extra of vervallen.

- **Buildnummer**: `status.build` is het nummer van de RESS-build die draait, als getal. Het staat er ook als RESS uit staat, tijdens een leersessie en vóór de eerste installatie. Ontbreekt het, dan is de build 76 of ouder.
- **Rendement omvormers per maand**: `accugezondheid.omvormers`, zie *Accugezondheid*. De tegel *Rendement totaal* heeft als `s` nu "laden 93%, ontladen 94%" zodra dat bekend is.
- **Drie instellingen vervallen**: `minBlok`, `maxOntlaadKwartieren` en `maxLaadKwartieren` staan niet meer in `instellingen`. Haal de velden uit de app; stuurt de app ze nog, dan worden ze genegeerd. De planning gebruikte ze sinds build 61 niet meer.
- **Accucapaciteit** (`accuCapaciteitKwh`) moet 1 tot en met 1000 zijn; 0 wordt geweigerd met de reden. Staat er bij de gebruiker nog 0, dan verandert RESS dat niet zelf: `status.prijzen.accu` is dan `{ ok: false, code: "capaciteit", ... }` met de regels om te tonen,
  er staat een melding in `meldingen`, `schema` is leeg en de accu blijft in de wachtstand.
- **Knoppen die in beeld blijven** (Statistieken) en de naam van het demo-bestand: alleen op het dashboard.

## Nieuw en gewijzigd in build 76

**App build 86 blijft werken.** Wie nog geen herstelgegevens heeft, komt gewoon binnen (`ok: true`), en een pincode wijzigen met `wijzig` of `accounts/pincode` gaat zoals altijd.

- **Toegangsmodule 1.4.0**. `accounts/lijst` heeft `herstel: true` als de Cerbo *Pincode vergeten* kent. Is het `false` of ontbreekt het, toon die knop dan niet.
- **Pincode vergeten en eerste keer inloggen**: nieuw onderwerp `accounts/herstel`, zie *Pincode vergeten*.
- **`accounts/inloggen/antwoord`** heeft `instellen` erbij: `null`, of `{ token, soort, pincode, herstel, later, magLeeg, vragen }` als de gebruiker nog iets moet kiezen. `code` blijft waar of onwaar.
- **`accounts/lijst`**: `vergeten: [{ id, naam, rol, sinds, tot, opgepaktDoor }]` (open meldingen), en per account `pinTs` (laatste wijziging van de pincode, epoch-ms, `null` als dat niet bekend is), `herstel` (heeft herstelgegevens) en `tijdelijkTot` (er staat een tijdelijke pincode open tot dit moment, anders `null`).
  Is `pinTs` later dan het moment waarop de app de pincode bewaarde, wis dan de bewaarde pincode en de vingerafdruk van dat account en laat opnieuw inloggen.
- **`accounts/opdracht`**: drie acties erbij, `oppakken`, `vergetenAfwijzen` en `tijdelijk`. `wijzig` met een `pincode` blijft een gewone pincode.
- **Slim laden aan één stuk**: `keuze` blijft "10" of "16". De auto begint op het gunstigste moment en gaat in de duurste kwartieren naar 6 A. `slim.laag: true` = er zitten kwartieren op 6 A in de planning; die hebben in `grafiek` de kleur `#90a4ae`. `redenen` kan een regel met `id: "laag"` hebben.
- **Laadpaal terug op Uit**: na afloop van Slim laden, Start/stop en Stop is `laden.slimStand` `false` en `evtimer/state.timer.mode` 0. De regel in `laden.redenen` over hoe de sessie eindigde blijft staan. Klikt de gebruiker zelf op *Stop timer*, dan blijft de stand staan.
- **Doorladen** eindigt niet meer bij de status *Geladen* (3) en gaat op 6 A. `evtimer/state.doorladen` heeft `stroomTerug` erbij: de laadstroom die daarna terugkomt, of `null`.
- **Backup bij een nieuwe installatie**: alleen op het dashboard. De opdrachten voor backups in `installatie/cmd` zijn niet gewijzigd.

## Nieuw en gewijzigd in build 75

Build 75 vervangt build 74. Alles van build 74 hieronder geldt dus ook, behalve wat hier anders staat.

- **Toegangsmodule 1.3.0** staat klaar, maar een oudere blokkeert niets meer wat hij al kon. Nieuw is `status.installatie.module.backup`: `true` als backups, importeren en de SD-kaart werken (module 1.2.8 of nieuwer). Blokkeer die acties in de app dus op `backup: false`, niet meer op `oud: true`.
  Is `oud: true` en `backup: true`, toon dan alleen de tip om bij te werken. Het logboek vraagt 1.2.9, de laadgrafieken op de SD-kaart 1.3.0.
- **Formules vanaf een datum**: opdracht `formules` en `instellingen.formulesVanaf`, zie *Formules vanaf een datum en bedragen herstellen*. RESS wijzigt formules nooit zelf. Dat moet in de app ook zo zijn: vul niets in zonder dat de gebruiker erom vraagt.
- **Let op, formules opnieuw opbouwen in de app**: een voorstel dat bij de verkoop altijd energiebelasting optelt, klopt vanaf 1 januari 2027 niet meer.
- **Bedragen in Statistieken herstellen**: opdracht `herstel` en `instellingen.herstel`, zie hetzelfde hoofdstuk.
- **Nieuwe instellingen** in de bestaande opdracht `{ cmd: "instellingen", ... }`: `nachtverbruikAuto` (true of false), `naladenVanaf` (80 tot 100 %), `naladenAuto` (true of false) en `autoDoorladenMax` (0 tot 240 minuten). Alleen om te tonen: `instellingen.nachtverbruikGemetenKw` en `instellingen.naladenAdviesMin` (getal of `null`).
  Staat `nachtverbruikAuto` of `naladenAuto` aan, dan past RESS dat ene veld zelf aan.
- **Laadpaal, wanneer klaar**: de status *Geladen* van de laadpaal (3) betekent niet meer dat het laden klaar is. Klaar is 5 minuten bijna geen stroom na echt laden, het doel, of het einde van het doorladen. Een app die zelf op status 3 stopt of de timer wist, moet dat niet meer doen.
- **`laden.redenen`** (nieuw): `[{ id, kleur, tekst }]`, kant-en-klare Nederlandse zinnen onder de status: waarom de laadstroom tijdelijk lager is, dat de auto doorlaadt, dat de auto niet begint, of hoe de laatste sessie eindigde. Leeg = niets te melden.
- **`laden.doorladen`** (nieuw): `{ sinds, tot }` (epoch-ms) zolang de auto na 100% doorlaadt om te balanceren, anders `null`.
- **`robosoft/evtimer/state`** heeft twee velden erbij: `doel` (`{ pct, kwh }` of `null`) en `doorladen` (`{ sinds, tot }` of `null`). De bestaande velden zijn gelijk. Tijdens het doorladen blijft de timer dus actief na `plannedStop`.
  Is `doel` `null` (geen accu bij aanvang ingevuld), dan stopt het laden op de stoptijd.
- **Laadpaal in het schema**: `schema.dagen[].kwartieren[].autoLaden` is `{ kwh, gepland }` of `null`. `gepland: true` = komt nog, `false` = is al geladen. Het dashboard toont het in roze (#ec4899).
- **Laadgrafiek**: het gemeten laadvermogen per 10 seconden, zie *Laadgrafiek van de auto*.
- **Ingevulde instellingen** wijzigen niet meer bij importeren, een trage start of een herstart. Voor de app verandert er niets.

## Nieuw en gewijzigd in build 74

- **`status.prijzen`** (nieuw): zijn de prijzen en de zonverwachting er, en zo niet waarom niet. `null` als RESS uit staat, anders `{ vandaag, morgen, zon }`, elk `{ ok: true }` of `{ ok: false, code, kop, reden, volgende, doet }`.
  `kop` is wat er ontbreekt, `reden` waarom, `volgende` wanneer RESS het opnieuw probeert en `doet` wat RESS intussen doet. Elke tekst kan leeg zijn. `code`: `wacht` (nog niet gevraagd), `nietvrij` (de bron heeft ze nog niet), `verbinding`, `bron` (de bron geeft een fout),
  `formule` (de tariefformule klopt niet) of `vroeg` (morgen, vóór 13:00: dat is geen fout). Toon dit bij het RESS-schema en bij Statistieken > Morgen op de plek waar anders niets staat.
- **Prijzen van morgen**: RESS haalt ze vanzelf op, elk heel uur van 13:00 tot en met 21:00. Daarna alleen nog op verzoek met `herbereken`. Dat mag de app altijd sturen, ook 's avonds laat. Ontbreken de prijzen van vandaag, dan blijft RESS het elk kwartier proberen.
- **Wekelijks vol laden**: opdracht `{ cmd: "volladen", aan, dag, maxDagen }` en `volLaden` in `instellingen`, zie *Wekelijks vol laden*.
- **Laadpaal in de verwachting**: `statistieken/verwachting` heeft per uur `ev` en bovenaan `laadpaal`; `statistieken/kosten` vult `morgen.delen.laadpaal`. `gi` en `go` rekenen de auto mee.
- **Accustand in de verwachting** komt nu uit de doorlopende planning, zodat die gelijk is aan `prognose` in `schema`.
- **Logboek op de SD-kaart**: acties `logDagen` en `logDag` in `installatie/cmd`, en `kopieMb` en `logboek` in `status.sdKaart`. `eigenMb` is nu alles van RESS op de kaart: de kopie, het logboek en de backups.
- **Toegangsmodule 1.2.9** staat klaar. RESS 74 weigert met een oudere module (ook 1.2.8) alle acties voor backups, SD-kaart, logboek, `exporteer`, `importeer` en `overnemen` met `code: "module"`. De nachtelijke kopie van de geschiedenis naar de SD-kaart loopt met 1.2.8 wel door, net als al het andere.
- **Meer laadblokken op één dag**: elk blok heeft nu zijn eigen laaddoel. Er wijzigt niets aan de velden. Ga in de app niet uit van één laadblok per dag.
- `laden`: `slim.voorlopig` is alleen `true` als er prijzen ontbreken vóór *Klaar om*. Ontbreken ze alleen voor een later voorstel, dan staat dat bij dat voorstel.
- `robosoft/ress/status` en de andere berichten komen na een herstart van Node-RED meteen weer gevuld terug: prijzen, zonverwachting, handmatige stand en meldingen blijven bewaard.
- Op het dashboard begint *History* voortaan met alles dichtgeklapt. Dat is alleen scherm: wil de app hetzelfde, dan regelt hij dat zelf.

## Nieuw en gewijzigd in build 73

- **Bedragen in Statistieken**: nieuw bericht `robosoft/ress/statistieken/kosten`, zie hieronder.
- **Backups en SD-kaart**: nieuwe acties in `installatie/cmd` en `sdKaart` in `status`, zie *Backups en SD-kaart*. Op het scherm heet exporteren voortaan *Backup*; de actie `exporteer` en het bestandsformaat blijven gelijk.
- **Beheerder bij elke opdracht die iets wijzigt**: RESS controleert nu ook bij `module` en `bewaar` de naam en pincode van de Beheerder. Tot build 72 werd die daar niet nagekeken. Zonder of met een onjuiste Beheerder: `code: "beheerder"`, `"pincode"` of `"geblokkeerd"`.
  Alleen zolang er nog geen actieve Beheerder is of de toegangsmodule niet draait, mag `beheerder` ontbreken.
- **Laadtimer**: RESS voert de planning uit `robosoft/evtimer/set` nu zelf uit (groep Laadtimer op tabblad 7.0). De losse flow *Victron custom laadplanner* is niet meer nodig. Onderwerpen en velden zijn gelijk gebleven; `robosoft/evtimer/state` heeft een extra veld `van: "ress"`.
  Staat RESS uit op het moment van starten, dan start de timer niet: `startSkipped: true` met de reden in `lastError`.
- `laden`: `slim.loopTekst` is de regel tijdens een sessie, bijvoorbeeld "Gezinsauto, van 35% naar 80%, klaar om 07:30", en anders leeg.
- `instellingen`: de standaard van `energiebelasting` is 0,1065 en de standaardformules voor verkoop bevatten geen energiebelasting meer. Bestaande instellingen wijzigen niet.

## Nieuw en gewijzigd in build 72

- `laden/cmd` `start`: staat er nog een berekening open door een wijziging net ervoor, dan rekent RESS eerst en start daarna met het nieuwe doel en de nieuwe eindtijd. Het antwoord komt dan pas na die berekening (op een drukke Cerbo enkele seconden).
  Past het met de nieuwe waarden niet, dan `code: "tekort"`, ook als de app dat op basis van het vorige bericht `laden` nog niet verwachtte. Lees dan `slim.popup` uit het volgende bericht `laden`.
- `installatie/cmd` `importeer` en `overnemen`: `beheerder` mag nu echt ontbreken zolang er geen actieve Beheerder is (`stand.beheerder: false`). Stuur dan `bestandPincode` mee. `overnemen` neemt dan altijd het account uit het bestand over en zet Toegang en Pincode vragen aan.
  Vanaf het moment dat er een Beheerder is, is `beheerder` weer verplicht; ontbreekt hij, dan `code: "beheerder"` (telt niet als foute pincode). `exporteer` vraagt altijd een Beheerder.
- `importeer`: `regels` bevat nu elk verschil apart (ook API's, Gegevens, Verversen, autoprofielen en omvormers), in het Nederlands. De lijst kan meer dan 60 regels hebben. `account.regels` heeft dezelfde vorm: wat er wijzigt als het account meegaat (`metAccount: true`). Beide leeg = geen verschillen.
  Toon ze en vraag "Ben je zeker?" met Doorgaan en Annuleren voordat de app `overnemen` stuurt.
- `status.installatie.module.oud: true` met een `versie`: er staat een nieuwere toegangsmodule klaar (in build 75: 1.3.0). Het dashboard toont dan zelf een pop-up; de app kan dezelfde melding tonen en `module` sturen.

## Nieuw en gewijzigd in build 71

| Bericht | Wijziging |
| --- | --- |
| `antwoord` | het antwoord op `herbereken`, `instellingen` en `rendement` draagt altijd de `cmd` en `sentAt` van de eigen opdracht, ook als er een andere opdracht tussen kwam |
| `status` | `apparaten`: de thuisaccu heeft een nieuw veld `volgende`: `{ soort: "laden" of "ontladen", ts }` (begin van het eerstvolgende moment, epoch-ms) of `null`. Alleen in de wachtstand gevuld. Dezelfde informatie staat als tekst in `sub` |
| `laden` | nieuw: `concept`: `{ stand, start, stop }` of `null`: een planning (stand 1 of 2) die op het dashboard gekozen maar nog niet gestart is |
| `laden/cmd` | nieuwe actie `standaard`: alle keuzes die nog niet gestart zijn terug naar de standaard. Loopt er een timer of sessie, dan `code: "bezig"` |

**Pas opslaan bij Start timer.** `stand`, `slimAanvang`, `slimDoel`, `slimKlaar` en `slimKeuze` wijzigen tot `start` alleen een concept in het geheugen van RESS: `laden` toont ze meteen met kosten en verwachte SoC,
maar er wordt niets op de Cerbo bewaard. `start` slaat alles in één keer op. De standaard is: stand 0, 10 A, laden tot 100%, klaar om 07:00 en `aanvang: null`; autoprofielen en de gekozen auto blijven.
Het dashboard zet het concept terug bij het wisselen van pagina en bij verversen. Wil de app hetzelfde gedrag, dan stuurt hij `standaard` bij het verlaten van zijn scherm. Tijdens een lopende timer of sessie werken wijzigingen meteen.
Een planning die niet geactiveerd is (`enabled: false`) in `robosoft/evtimer/state` toont het dashboard niet meer; een geactiveerde timer van de app wel.

## Nieuw en gewijzigd in build 70

| Bericht | Wijziging |
| --- | --- |
| `status` | nieuw: `installatie`. `setpoint` en `minSoc` zijn `null` als RESS uit staat, en `apparaten` noemt dan geen planning meer |
| `schema` | `kwh` van een gepland laadkwartier komt uit de doorlopende planning. Tot en met build 69 stond er soms 0, omdat het huisverbruik tijdens het wachten ontbrak. De naam en de eenheid zijn gelijk |
| `schema` (build 79) | `kwh` van een voorbij laad- of ontlaadkwartier is wat er echt in of uit de accu ging, gelijk aan *Accu laden* en *Accu ontladen* in Statistieken. Tot en met build 78 stond er bij een los laadkwartier 0. Is er van dat kwartier geen meting, dan rekent RESS het uit de accustand. De naam en de eenheid zijn gelijk |
| `instellingen` | nieuw: `zonRendement` en `omvormers` |
| `cmd` | nieuwe opdracht `rendement`; `herbereken` antwoordt nu met de uitkomst |
| `antwoord`, `laden/antwoord` en de andere antwoorden | nieuwe code `installatie`: de eerste installatie is nog niet af |
| `installatie/cmd` en `/antwoord` | nieuw, zie hieronder |
| `statistieken/verwachting` | komt nu ook minstens elke 5 minuten (de 5-minutenregel gold er in build 69 niet) |
| teksten | het einde van de dag heet overal 00:00 in plaats van 24:00. Reken met `t` en epoch-ms, niet met de tekst |

De app hoeft niets te wijzigen om te blijven werken. Wat er in de app moet gebeuren: bij `status.installatie.nodig` de knoppen grijs maken, en `setpoint` en `minSoc` met `null` tonen als streepje.

## Installatie: `robosoft/ress/installatie/cmd` (build 70)

`status.installatie`: `{ nodig, stap, module: { versie, nieuw, oud, backup, klaargezet } }`. `nodig: true` = de Cerbo is nog niet ingesteld; `stap` is dan "module", "beheerder" of "omvormers". Zolang dat zo is, staat de accu in de wachtstand en
weigert RESS alle opdrachten met `code: "installatie"`, behalve die hieronder, het aanmaken van de eerste Beheerder (`accounts/opdracht`) en inloggen. `module.oud: true` = de toegangsmodule op de Cerbo ontbreekt of is ouder dan `module.nieuw`; `klaargezet` = geplaatst, Node-RED moet nog uit en aan.

Opdrachten: `{ id, ts, actie, ... }`, antwoord `{ v, id, ok, code, fout, ts, ... }`.

| `actie` | Velden | Antwoord |
| --- | --- | --- |
| `stand` | | dezelfde velden als `status.installatie`, plus `beheerder` (er is een actieve Beheerder) en `omvormers` (de laatste keuzes) |
| `lijst` | | `types: [{ naam, w, laadA, maxInA, dcA }]`, `net: [[fasen, hoofdA]]`, `zekeringen: [A]` voor de keuzelijsten |
| `herken` | | na 6 seconden: `gevonden`, `omvormer` (naam uit `types`), `aantal`, `fasen`, `naam` (zoals de Cerbo hem meldt), `stroomIn`, `maxLaadA`, of `fout` met de reden |
| `reken` | `invoer` | `waarden` (de instellingen), `door` (wat de grens bepaalt), `let` en `info` (zinnen om te tonen), of `mist` met de ontbrekende velden |
| `bewaar` | `invoer`, `beheerder` | bewaart het voorstel en rondt zo nodig de eerste installatie af |
| `module` | `beheerder` | plaatst de toegangsmodule met een back-up. Daarna moet Node-RED op de GX een keer uit en aan |
| `exporteer` | `beheerder` | een backup naar de telefoon: `naam` en `bestand` (JSON), alle instellingen, versleuteld met de pincode van die Beheerder |
| `backups`, `backup...`, `kaart...`, `geschiedenisTerug` | | zie *Backups en SD-kaart* (build 73) |
| `importeer` | `beheerder`, `bestand` of `backup: { plek, naam }` (build 73), zo nodig `bestandPincode` | `app` (het deel van de app uit de backup, of `null`), `token` (10 minuten geldig), `gemaakt`, `build`, `account: { naam, bestaat, codes, regels }`, `regels: [{ l, nu, w }]` met elk verschil. `code: "pincode"` zonder `fout`: vraag de pincode van het bestand en stuur die mee |
| `overnemen` | `beheerder`, `token`, `metAccount` | `aantal` gewijzigde instellingen. Pas hier verandert er iets |

- `invoer`: `{ type, eigenW, eigenA, fasen, hoofdA, aantal, inA, uitA, kwh, accuA, auto, maxLaadA }`. `type` is een naam uit `types` of "eigen" (dan `eigenW` tot 10000 en `eigenA`). `auto`: er laadt 's nachts een auto. `maxLaadA` uit `herken`, mag ontbreken.
- `beheerder`: `{ naam, pincode }`. Zolang er nog geen actieve Beheerder is, mag die ontbreken (bij `importeer` en `overnemen` vanaf build 72, met toegangsmodule 1.2.7), behalve bij `exporteer`. Vijf keer fout is 15 minuten wachten (`code: "geblokkeerd"`). Bewaar de pincode niet in de app.
- Bewaar een export alleen op een plek die de gebruiker kiest: er staan sleutels in, ook al is het bestand versleuteld.
- Staat RESS uit of loopt er een leersessie, dan werken `stand`, `lijst`, `reken`, `herken`, `exporteer`, `importeer` en alles van *Backups en SD-kaart*. Alleen `geschiedenisTerug` kan niet tijdens een leersessie. `overnemen`, `bewaar` en `module` blijven dicht (`code: "uit"` of `"leersessie"`).

Controleert de Cerbo de pincode van de Beheerder?

| Opdracht | Controle op de Cerbo |
| --- | --- |
| `stand`, `lijst`, `reken`, `herken` | nee, die wijzigen niets |
| `module`, `bewaar` | ja (vanaf build 73), zodra er een actieve Beheerder is |
| `exporteer`, `importeer`, `overnemen` | ja, door de toegangsmodule |
| backups, SD-kaart en `geschiedenisTerug` | ja, door de toegangsmodule. `backups` mag zonder zolang er geen Beheerder is |
| `apparaten/cmd` | ja (build 78), zodra er een actieve Beheerder is |
| `laden/cmd`, `accugezondheid/cmd`, `cmd` | nee: de app bepaalt zelf wie dat mag |

Codes: `onbekend, tijd, velden, bezig, beheerder, geblokkeerd, pincode, geweigerd, ongeldig, module, mislukt, installatie, uit, leersessie, vol, media`.

### `status.zonnebonusMax` (build 78)

`null` (geen maximum ingevuld) of `{ max, gebruikt, bereikt, zonderDagen, tekst }`: het maximum van de zonnebonus in kWh per kalenderjaar. `gebruikt` is wat er dit jaar tussen zonsopkomst en zonsondergang is teruggeleverd (`null` tot de teller loopt), `bereikt` het tijdstip in ms waarop het maximum bereikt was of `null`, `zonderDagen` het aantal dagen zonder metingen. Instelling: `zonMaxKwh` in formulier 2, leeg = geen maximum, anders 100 t/m 1.000.000.

## Backups en SD-kaart: `robosoft/ress/installatie/cmd` (build 73)

Vraagt toegangsmodule 1.2.8 of nieuwer (`module.backup: true`; `logDagen` en `logDag` vragen 1.2.9). Alleen build 74 vroeg overal 1.2.9. Staat die er nog niet, dan `code: "module"`. Alle acties vragen `beheerder: { naam, pincode }`.

| `actie` | Velden | Antwoord |
| --- | --- | --- |
| `backups` | | `max: 5`, `plekken: [{ plek, soort, naam, totaalMb, vrijMb, schrijfbaar, reden, backups: [{ naam, gemaakt, build, door }] }]`. `soort`: cerbo, usb of sd. `plek`: "cerbo" of een id voor de stick of kaart. `reden`: waarom schrijven niet kan |
| `backupMaken` | `plek`, `app` (mag ontbreken) | `naam` en de nieuwe `plekken`. Al 5 op de Cerbo: `code: "vol"`; er wordt nooit vanzelf een backup gewist |
| `backupOphalen` | `plek`, `naam` | `naam` en `bestand` (JSON), gelijk aan `exporteer`: opslaan op de telefoon. Het origineel blijft staan |
| `backupToevoegen` | `bestand` (JSON) | een backup van de telefoon in de lijst op de Cerbo zetten: `naam` en `plekken`. Al 5: `code: "vol"`. Geen backup van RESS: `code: "ongeldig"`. Stond hij er al: `ok: true` met `overgeslagen: true` |
| `backupKopieren` | `van`, `naar` (een van beide is "cerbo"), `namen: []` | `gekopieerd: []`, `overgeslagen: []` (stond er al) en `plekken`. Passen ze niet alle op de Cerbo: `code: "vol"` met `vrij` en er wordt niets gekopieerd |
| `backupWissen` | `plek`, `namen: []` | `gewist` (aantal) en `plekken`. Vraag eerst om bevestiging |
| `kaartGezien` | | knop *Begrepen* bij `vol75` en `vol`: `sdKaart` |
| `kaartVergeten` | | knop *Kaart niet meer gebruiken*, voor een kaart die weg of kapot is. Wist niets op de kaart |
| `kaartAfmelden` | | `ok: true` zodra het afmelden begint; volg daarna `sdKaart` in `status`. Vraag eerst om bevestiging en meld dat ook een USB-stick wordt uitgeworpen. Geen kaart: `code: "media"` |
| `kaartGebruiken` | | neemt een afgemelde kaart weer in gebruik. Niet aangekoppeld: `code: "media"` met uitleg in `fout` |
| `geschiedenisTerug` | | vult op de Cerbo ontbrekende kwartieren en dagen aan vanaf de kaart: `kwartieren` en `dagen` (aantallen). Bestaande metingen blijven staan |
| `logDagen` | | `dagen: [{ dag: "JJJJ-MM-DD", kb }]`: van welke dagen er een logboek is (build 74, module 1.2.9) |
| `logDag` | `dag`, `deel` (1 of hoger, mag ontbreken: dan deel 1), `alles` (mag ontbreken) | `dag`, `deel`, `delen` en `tekst`: het logboek van die dag in stukken van hooguit 64 kB. Vraag de delen na elkaar op en plak ze aan elkaar. Per regel een stuk JSON: `{ t, s, kop, tekst, ... }`. Zonder `alles: true` ontbreken de metingen per minuut (build 74, module 1.2.9) |

- Bestandsnamen: `RESS-Backup_Pre-release-1.0.0_build79_2027-01-01_1210.json` (build 79, module 1.5.1), daarvoor `ress-backup_build73_2026-12-28_2210.json`. Beide namen kunnen naast elkaar in de lijst staan. Gebruik `naam` alleen zoals hij is en haal er niets uit; `build` en `gemaakt` staan als eigen velden in de lijst. Het formaat is gelijk aan een export van build 70 tot en met 72 (`ress: "instellingen"`, `v: 1`); oude bestanden blijven bruikbaar.
- `app`: het deel van de app, door de app zelf versleuteld, hooguit 64 kB als JSON (anders `code: "velden"`). RESS zet het ongewijzigd in het bestand en leest het niet. `importeer` geeft het terug in `app`.
- `door`: wie de backup maakte, of `null` als RESS dat niet weet (toegevoegd vanaf stick, kaart, computer of telefoon).
- Nog geen Beheerder: `backups` en `importeer` met `backup` werken dan zonder `beheerder` (wel met `bestandPincode`), de rest geeft `code: "beheerder"`.
- Codes: `vol` = 5 van 5 op de Cerbo. `media` = stick of kaart weg, vol, afgemeld of niet te beschrijven. `ongeldig` = onbekende plek, naam of bestand. `bezig` = er loopt al een opdracht of de kaart wordt afgemeld.

`status.sdKaart` is `null` als er geen kaart is en ook niet eerder een was, anders:

| Veld | Betekenis |
| --- | --- |
| `stand` | `gebruik`, `afmelden` (bezig, tot 60 s), `afgemeld` of `ongeschikt`: RESS heeft nog nooit op deze kaart kunnen schrijven |
| `reden` | alleen bij `ongeschikt`: `rechten` (FAT of exFAT, of geen eigen map), `lezen`, `schrijven` of `vol`; anders `null` |
| `probleem` | `null`, `weg`, `lezen`, `schrijven`, `vol75` (75% of meer) of `vol`. Bij `afgemeld` en `ongeschikt` altijd `null` |
| `tekst` | Nederlandse uitleg om te tonen, of `null` |
| `gezien` | `true`: op `vol75` of `vol` is al *Begrepen* gekozen. Bij 90% en bij vol wordt dit weer `false` |
| `aanwezig`, `schrijfbaar` | kaart gevonden, RESS kan erop schrijven |
| `magEruit` | `true` als RESS en de Cerbo de kaart hebben losgelaten. Toon alleen dan "Je mag de kaart eruit halen." |
| `totaalMb`, `vrijMb`, `pct` | ruimte op de hele kaart, `null` als de kaart weg is |
| `eigenMb` | wat RESS zelf gebruikt (kopie, logboek en backups), of `null` |
| `kopieMb` | alleen de kopie van de geschiedenis, of `null` (build 74) |
| `logboek` | `{ aan, van, tot, mb }`: loopt het logboek, eerste en laatste dag en de grootte; `null` zonder module 1.2.9 (build 74) |
| `oudste` | oudste maand op de kaart, `JJJJ-MM` of `null` (build 78) |
| `bijnaVol` | verwachting wanneer de kaart voor 90% vol is (build 78): `{ soort: "datum", maand: "JJJJ-MM" }`, of `soort` `lang` (over meer dan 20 jaar), `termijn` (niet binnen de termijn), `nu` of `onbekend` |
| `kopieTs`, `sinds`, `nummer` | laatste kopie van de geschiedenis, begin van het probleem (epoch-ms of `null`) en het nummer van de kaart |

Pop-up in de app: na inloggen als Beheerder, als `probleem` niet `null` is en `gezien` niet `true`. *Later* onthoudt de app zelf tot de volgende keer inloggen. Wordt `probleem` `null`, sluit de pop-up dan. Gebruik alleen een verse `status`.
Bij `stand: "ongeschikt"` komt er dus geen pop-up: toon `tekst` in het scherm van de SD-kaart. Backups op de Cerbo en op de telefoon werken dan gewoon.

## Pincode vergeten: `robosoft/ress/accounts/herstel` (build 76)

Vraag: `{ stap, id of naam, apparaat, ref, ... }`, QoS 1, niet retained. Antwoord op `robosoft/ress/accounts/herstel/antwoord`, ook niet retained: `{ ok, fout, tekst, stap, ref, ts, ... }`. `tekst` is een Nederlandse zin om te tonen. Dezelfde regels en grenzen als het inlogscherm van het dashboard; ze staan alleen in de Cerbo.
Dit werkt ook als RESS uit staat of tijdens een leersessie.

| `stap` | Mee te sturen | Antwoord bij `ok: true` |
| --- | --- | --- |
| `vraag` | `id` of `naam` | `weg`: `zelf`, `beheerder` (alleen met een tijdelijke pincode) of `nodered` (geen andere weg). `vraag`: 1 tot 5. `vragen`: `[{ id, tekst }]`. `code`: Authenticator-code nodig. `min`: nog zoveel minuten wachten. `hulp`: *Ik weet het niet meer* mag. `open`: er staat al een melding |
| `controleren` | `datum` ("JJJJ-MM-DD"), `antwoord`, bij `code: true` ook `code` | `token` (5 minuten geldig) en wat er gekozen moet worden, zoals in `instellen` |
| `kiezen` | `token`, `pincode` als `pincode: true`, en als `herstel: true` ook `datum`, `vraag` (getal) en `antwoord`. Of `later: true` als dat mag | `id`, `naam`. Log daarna gewoon in met de nieuwe pincode |
| `hulp` | `id` of `naam` | alle beheerders krijgen een melding |

- **`instellen` na het inloggen**: `soort` is `eerste` (account gemaakt door een beheerder: eigen pincode en herstelgegevens), `bestaand` (alleen herstelgegevens, *Later* mag) of `tijdelijk`. `magLeeg: true` = een gast mag de herstelgegevens leeg laten. Stuur de keuze met `stap: "kiezen"`.
- **Tijdelijke pincode**: `accounts/inloggen` geeft `ok: false` met `instellen` erbij. Eerst een eigen pincode kiezen, dan pas binnen. App 86 toont alleen de zin in `fout`, die naar het inlogscherm van het dashboard verwijst. `accounts/pincode` neemt een tijdelijke pincode niet aan als `oud`: dan zou de gebruiker de nieuwe controlevraag overslaan.
- `fout`: `account`, `herstel` (datum of antwoord klopt niet, met `over`; zeg nooit welke), `wacht` (met `min`), `dicht` (alleen nog via een beheerder), `code`, `geblokkeerd`, `verlopen`, `pin`, `zelfde`, `datum`, `vraag`, `antwoord`, `vol`, `nodered`, `stap`, `module`.
- **Beheerders**: `accounts/opdracht` met `oppakken` (bij de andere beheerders verdwijnt de melding 15 minuten), `vergetenAfwijzen` en `tijdelijk`, elk met `id` en `beheerder`. Alleen het antwoord op `tijdelijk` heeft `tijdelijk: { pincode, naam, tot }`: toon het één keer en bewaar het niet. Voor het eigen account weigert RESS dit.
- Bewaar geboortedatum, antwoord en tijdelijke pincode nooit in de app. Ze staan ook nooit in `accounts/lijst` of een ander bewaard bericht.

## Bedragen in Statistieken: `robosoft/ress/statistieken/kosten` (build 73)

Retained. Bij elk nieuw kwartier, elke minuut als de app Statistieken toont, en anders minstens elke 5 minuten. Loopt door als RESS uit staat. Alleen om te kijken: geen opdrachten, voor alle rollen.

`{ v, ts, ok, tekst, perioden: { gisteren, vandaag, morgen, week, maand } }`. `ok: false` = er zijn helemaal geen bedragen, met de reden in `tekst` (bijvoorbeeld bij bron VRM). Per periode:

| Veld | Betekenis |
| --- | --- |
| `ok`, `tekst` | `false` als die periode nu niet kan, bijvoorbeeld Morgen zonder prijzen of met RESS uit. `delen` en `saldo` zijn dan `null` |
| `verwacht` | `true` bij Morgen; `soort` is dan "te betalen" of "te ontvangen" |
| `van`, `tot`, `dagen`, `dagenMetPrijs`, `zonderPrijs` | begin en eind (epoch-ms), aantal dagen, en de dagen zonder prijs ("JJJJ-MM-DD") |
| `dagenMetKwh`, `zonderKwh` | dagen waarvan de Cerbo geen enkele meting heeft; die tellen niet mee in `kwh` |
| `achteraf` | dagen ("JJJJ-MM-DD") waarvan de prijzen later zijn opgehaald en met de formules van nu zijn berekend |
| `let` | kant-en-klare oranje regel, of leeg |
| `saldo`, `saldoTekst` | euro, ontvangen min betaald (negatief = betaald), en de tekst voor op het scherm |
| `delen` | `netIn`, `netUit`, `verbruik`, `accuIn`, `accuUit`, `laadpaal` (`null` zonder laadpaal) en `zon`, elk `{ kwh, eur, gem, soort, echt }`; `zon` ook `naarAccuKwh` |

- `eur`: over de dagen met prijs, op centen, kan negatief zijn; `null` = niet bekend. `gem`: gewogen gemiddelde in euro per kWh, alleen over de kWh waarvoor een bedrag is gerekend; `null` bij minder dan 0,05 kWh, toon dan een streepje. Reken `gem` niet zelf uit met `eur / kwh`.
- `echt: true`: groep "Echt betaald en ontvangen". `false`: groep "Verdeling over je installatie", met "berekend, niet optellen bij het net".
- Rekenregels zijn gelijk aan History: net tegen inkoop, teruglevering tegen verkoop, stroom uit de accu voor huis en auto tegen de gemiddelde laadprijs, zon gratis. Accu ontladen en zon tonen de bespaarde inkoop of ontvangen verkoop, zonder aftrek van laadkosten of slijtage. Vaste kosten tellen niet mee.
- Ontbreekt het bericht of is het ouder dan 15 minuten, toon dan alleen de kWh.

## Systeemrendement en herberekenen: `robosoft/ress/cmd` (build 70)

- `{ cmd: "rendement", auto, pct }`: `auto` (true of false) zet *Automatisch bijstellen*, `pct` (50 tot 100) het percentage; elk apart mag. In `instellingen.zonRendement`: `pct`, `auto`, `berekend` (uit de metingen, `null` bij minder dan 5 bruikbare dagen) en `dagen`.
- `{ cmd: "herbereken" }`: het antwoord komt als het klaar is, na enkele seconden tot 90 seconden, met `herbereken: { vandaag: { ok, kwartieren, verwacht, uurprijzen, fout }, morgen: { ... }, laden: { van, tot }, ontladen: { van, tot } }`. `laden` of `ontladen` is `null` als er niets gepland is.
  `melding` bevat dezelfde uitkomst als tekst. `code: "bezig"`: er loopt al een herberekening. Toon dus een laadmelding en wacht hier langer dan de gewone 10 seconden.

## Wekelijks vol laden: `robosoft/ress/cmd` en `instellingen` (build 74)

RESS laadt de accu één keer per week tot 100% en houdt hem daarna even op de laadspanning, zodat de cellen gelijk getrokken worden. Is de voorkeursdag duur en staat er dan geen laadsessie gepland, dan schuift RESS het door naar een geschikte dag, tot de uiterste termijn.

- `{ cmd: "volladen", aan, dag, maxDagen }`: `aan` true of false, `dag` 0 (zondag) tot en met 6 (zaterdag), `maxDagen` 7 tot en met 14. Wat ontbreekt, blijft gelijk. Aanzetten zonder dag wordt geweigerd. Het antwoord staat in `melding`.
- `instellingen.volLaden`: `aan`, `dag` (of `null`), `dagNaam`, `maxDagen`, `laatsteVol` (epoch-ms of `null`), `celverschilMv` (bij die keer), `uiterste` en `verwacht` (dag als "JJJJ-MM-DD" of `null`), `volTs` (verwacht vol, epoch-ms), `kosten` (extra kosten in euro),
  `doorgeschoven` (`null` of `{ van, dag, reden, kosten }`) en `regels`: kant-en-klare Nederlandse zinnen, in deze volgorde te tonen.
- Standaard staat het uit. Het werkt ook met een accu zonder JK-BMS: dan telt 60 minuten op 100%.

## Formules vanaf een datum en bedragen herstellen: `robosoft/ress/cmd` en `instellingen` (build 75)

**Formules vooraf invullen.** De gewone formules gelden tot en met de dag ervoor, daarna deze.

- `{ cmd: "formules", actie: "opslaan", vanaf: "JJJJ-MM-DD", inkoop, verkoop, verkoopZon }`: alle drie de formules zijn verplicht. `{ actie: "wis" }` haalt ze weg. `{ actie: "overnemen" }` maakt er de gewone formules van; dat kan pas na de ingangsdatum. Het antwoord staat in `melding`.
- `instellingen.formulesVanaf`: `{ vanaf, inkoop, verkoop, verkoopZon, actief, regels, bij10ct }`. Alles `null` als er niets is ingevuld. `actief: true` = ze gelden nu. `regels`: Nederlandse zinnen om te tonen. `bij10ct`: de drie uitkomsten bij een marktprijs van € 0,10, als controle.

**Bedragen herstellen.** Eerst bekijken, dan pas wijzigen.

- `{ cmd: "herstel", actie: "bekijk", van, tot }` haalt de marktprijzen van die dagen op (hoogstens 400 dagen). `{ actie: "herstel" }` voert het uit en `{ actie: "stop" }` breekt af. Zonder geslaagde `bekijk` weigert RESS `herstel`.
- `instellingen.herstel`: `{ ts, stand, van, tot, vandaag, bezig, uitkomst, fout, gelukt }`. `stand`: "rust" (niets bezig; `fout` of `gelukt` zegt hoe het afliep), "zoekt" (haalt prijzen op) of "klaar" (bekeken, wacht op `herstel` of `stop`); `bezig`: `{ klaar, totaal }` (dagen) tijdens "zoekt"; `uitkomst`: `{ niets, regels }`, zinnen om te tonen vóór de vraag "Ben je zeker?"; `niets: true` = alles klopt al. `null` zolang het onderdeel nog niets gemeld heeft.

## Slim laden: `robosoft/ress/laden`

`{ v, ts, slimStand, laadpaal, slimLoopt, startKan, stopKan, standKan: [bool x4], meldingen: [], redenen: [], doorladen, slim }`

- `slimStand`: de laadpaal staat op Slim laden. `slimLoopt`: er loopt een sessie. `laadpaal`: er is een laadpaal gevonden. `standKan`: of je stand 0 (Uit), 1 (Start/stop), 2 (Stop) en 3 (Slim laden) nu mag kiezen.
- `slim` is `null` vlak na een start, anders: `autos`, `gekozen`, `aanvang`, `doel`, `doelMin`, `doelVast`, `klaar`, `klaarSub`, `keuze` ("10" of "16"), `uitleg`, `sessie`, `samenvatting`, `fout`, `tekort`, `voorlopig`, `popup`, `voorstel`, `geenVoorstel`, `grafiek`, `grafiekAs`, `klaarI`, `vraag`, `duurDoel`, `doelTekst`, `laadmomenten`. `aanvang`, `sessie`, `samenvatting`, `popup`, `voorstel`, `vraag` en `duurDoel` kunnen `null` zijn.
- Accustand uit de auto via OBD2 (build 78). Ontbreken deze velden, dan is er geen lezer ingesteld of is de toegangsmodule ouder dan 1.5.0:
  - `slim.autos[]` heeft er dan bij: `dongle` (kenmerk van de gekoppelde dongle of `null`), `opnieuw` (`true`: er is een nieuwe lezersleutel, de dongle moet opnieuw gekoppeld worden), `type`, `volgen` (tijdens het laden de gemeten accustand volgen), `leren` (laadverlies bijstellen met de meting), `vin` (`null`, `"bekend"` of `"anders"`; het chassisnummer zelf staat nooit in een bericht),
    `meting` (`{ soc, km, ts, reden, geldig }` of `null`) en `details` (alle gelezen waarden, zoals `soh`, `spanning`, `celMin`, `celMax`, `km`, `foutcodes`, met `ts`; `null` = onbekend).
  - `slim.aanvangVan`: `{ bron: "auto" | "zelf", ts }` of `null`. `slim.aanvangTekst`: de regel onder *Accu bij aanvang*, klaar om te tonen, bijvoorbeeld *gemeten in de auto om 17:45*.
  - `slim.volgt`: `{ soc, ts, geldig, tekst }` tijdens een sessie die de meting volgt, anders `null`.
  - `slim.obd`: `{ lezer, nieuw: [{ dongle, soc, km, ts }], types: [{ id, naam }] }`. `lezer`: `true`, `false` of `null` (nog niets gehoord). `nieuw`: gemelde dongles die nog niet gekoppeld zijn.
- Het bericht is geen levensteken; dat is `heartbeat` in `robosoft/ress/status`.

Opdrachten: `{ id, ts, actie, ... }`

| `actie` | Velden |
| --- | --- |
| `stand` | `waarde`: 0, 1, 2 of 3. Staat `slimStand` aan, wissel dan hiermee en niet via `robosoft/evtimer/set` |
| `start` | alleen op Slim laden. Bij te weinig tijd is `tochTot` nodig, anders `code: "tekort"` |
| `stopTimer`, `stop` | sessie of timer beëindigen; `stop` stopt ook het laden zelf |
| `slimKies`, `slimAutoWeg` | `auto`: het `id` van het profiel uit `slim.autos` (niet `id`, dat is het nummer van de opdracht) |
| `slimAuto` | `auto` (weglaten = nieuw profiel), `naam`, `cap` (5 tot 250 kWh), `verlies` (0 tot 30%) |
| `standaard` | geen: niet gestarte keuzes terug naar de standaard (build 71) |
| `slimAanvang` | `waarde`: 0 tot 95 of `null` |
| `slimDoel` | `waarde`: 25 tot 100 |
| `slimKlaar` | `waarde`: "UU:MM" |
| `slimKeuze` | `waarde`: "10" of "16" |
| `dongleKoppel` | `auto`, `dongle` (uit `slim.obd.nieuw`), eventueel `toch: true` na `code: "vin"` (build 78) |
| `dongleLos` | `auto` (build 78) |
| `autoType` | `auto`, `type` (uit `slim.obd.types`, of `null`) (build 78) |
| `autoVolgen` | `auto`, `volgen` en/of `leren`: true of false (build 78) |
| `slimInzet` | `aan`: true of false (thuisaccu inzetten voor de auto) |
| `slimBereikt` | `start` (van `slim.vraag`), `waarde`: "ja", `null` (overslaan) of 0 tot 100 |

Codes: `onbekend, tijd, stand, bezig, tekort, ongeldig, naam, laadpaal, timer`. Vanaf build 78 ook `lezer` (geen lezer ingesteld of module te oud), `dongle` (hoort al bij een andere auto of is niet meer gemeld) en `vin` (het VIN is anders dan in het autoprofiel: vraag het de gebruiker, en stuur daarna `toch: true`).

De app stuurt schuifjes pas 600 ms na de laatste beweging. Tijdens Slim laden schrijft de app niet zelf naar de laadpaal: RESS zet dat binnen 5 tot 30 s terug. Schakelt een (oudere) app toch de timer in, dan gaat zonder sessie Slim laden uit; loopt er een sessie, dan zet RESS de timer uit en komt er een melding.

## History per dag

Vraag: `{ id, ts, dag: "JJJJ-MM-DD", kal }`. `kal: true` vraagt ook de kalender (ca. 7 kB per jaar): alleen bij de eerste keer openen en na een nieuwe dag.
Antwoord op `robosoft/ress/statistieken/history`: `{ v, id, ok, code, fout, ts, dag, vandaag, gisteren, eerste, van, q, ... }`, dezelfde gegevens als de pagina History. `q` zijn de kwartieren vanaf `van`; een dag kan 92, 96 of 100 kwartieren hebben.
Een datum die niet bestaat, nog moet komen of vóór `eerste` ligt geeft `code: "ongeldig"`.

## Waarschuwingen: `robosoft/ress/waarschuwingen` (build 80)

Retained, QoS 1: `{ v: 1, ts, controleTs, aan, items: [{ id, soort, niveau, titel, tekst, begin, eind, voor, pagina, gegevens }] }`. Komt bij elke wijziging, na elke controle (elk kwartier), na een herstart en anders elke 5 minuten, ook met lege `items`.

- `controleTs`: de laatste controle. Loopt door bij Dynamic ESS, een handmatige stand en een leersessie. `null` vlak na de eerste start. `aan: false` = RESS staat uit en controleert niet; dit bericht gaat dan toch door.
  Is `ts`, of `controleTs` bij `aan: true`, ouder dan 30 minuten, dan controleert RESS niet meer of is er geen verbinding.
- `id` blijft gelijk zolang het probleem duurt, ook na een herstart. `begin` is het begin van het eerste kwartier dat misging, `eind` het moment waarop het voorbij was; `null` = loopt nog. Open items blijven staan, opgeloste 48 uur, samen hooguit 20, nieuwste eerst.
- `soort`: nu alleen `planning`. Later mogelijk `storing`, `laadpaal`, `prijzen`, `opslag`, `account` en `onderhoud`: toon een onbekende soort gewoon met `titel` en `tekst`. `niveau`: `info`, `warn` of `err`. `voor`: `alle` of `beheerder`. `pagina`: zoals bij *Tempo en open pagina*.
- `gegevens` bij `planning`: `{ afwijking, soc, socGepland, kwh, kwhGepland, gemist, tot, reden }`. `afwijking`: `laadt_niet`, `laadt_te_weinig`, `ontlaadt_niet` of `ontlaadt_te_weinig`. `gemist` is het aantal kwartieren tot nu toe, `tot` het einde van het laatste. `reden`: nummer 9 (geen goede SoC van de accu) of `null`.
  `tekst`, `gemist`, `tot` en de kWh veranderen zolang de waarschuwing open staat. Stuur een pushmelding dus op een nieuw `id`, niet op elke wijziging.
- Wanneer: 2 geplande laad- of ontlaadkwartieren achter elkaar met minder dan de helft van de energie en geen bekende reden, 3 zulke kwartieren binnen 3 uur, of meer dan een kwart en minstens 1 kWh te weinig binnen 3 uur.

## Verloop van een dag: `robosoft/ress/verloop` (build 80)

Vraag op `robosoft/ress/verloop/vraag`: `{ id, ts, dag: "JJJJ-MM-DD" }`. Vraag dit pas als de gebruiker het Verloop opent (ongeveer 20 kB per dag).
Antwoord op `robosoft/ress/verloop` (niet retained): `{ v, id, ok, code, fout, ts, dag, totaal, week, panelen, kwartieren }`, alleen voorbije kwartieren.

- `kwartieren`: `[{ ts, gepland: { stand, accu, zon, verbruik, soc }, gemeten: { stand, accu, zon, verbruik, soc }, oordeel, reden }]`. Energie in kWh aan de accukant, `accu` met + voor laden en - voor ontladen; `verbruik` is zonder auto. `gepland` is `null` van vóór build 80 of als RESS gestopt was; een losse waarde is `null` als hij niet bekend is.
  `stand`: `wacht`, `laden`, `ontladen`, en bij `gemeten` ook `dess` of `uit`. `oordeel`: `goed`, `rood` (minder dan de helft, geen bekende reden), `oranje` (meer dan 20% anders), `reden` (anders, met een bekende reden) of `null` (geen planning). `reden`: Nederlandse tekst, of `null` bij `goed`.
- `totaal`: `{ n, laden: [gepland, gemeten], ontladen, zon, huis }` in kWh over de `n` kwartieren met een planning. Bij laden en ontladen tellen alleen de kwartieren die daarvoor gepland waren.
- `week`: de laatste 7 hele dagen. `{ dagen, laden: { pct, kant, aantal }, ontladen, zon, huis }`. `pct` is het verschil met de planning (`null` bij minder dan 3 dagen), `kant` 1 = 5 of meer dagen duidelijk hoger, -1 = lager, 0 = niet uit de pas.
- `panelen`: `{ nu, jaarEerder }`, het gemeten rendement van de zonnepanelen in procenten, `null` bij minder dan 5 bruikbare dagen. Het staat los van `instellingen.zonRendement`.
- `code`: `ongeldig` (datum bestaat niet of moet nog komen), `laden` (RESS leest de metingen nog in) of `uit` (RESS staat uit).

## Laadgrafiek van de auto: `robosoft/ress/statistieken/laden` (build 75)

Vraag op `robosoft/ress/statistieken/laden/vraag`: `{ id, ts, dag: "JJJJ-MM-DD" }`. Vraag dit pas als de gebruiker een laadsessie opent.
Antwoord op `robosoft/ress/statistieken/laden` (niet retained): `{ v, id, ok, code, fout, ts, dag, stap, sessies: [{ start, stop, loopt, kwh, piekW, stukken: [{ t, w: [] }], stroom: [[ts, A]], fase: [[ts, "l"]] }] }`.

- `stap` is het aantal seconden tussen twee metingen (10). `stukken`: aaneengesloten metingen, `t` is het begin (epoch-ms) en `w` het vermogen in W, elke `stap` één. Een gat tussen twee stukken is een pauze: teken daar geen lijn.
- `stroom`: de ingestelde laadstroom in A vanaf dat moment. `fase`: "l" laden, "p" pauze, "d" doorladen na 100%.
- `loopt: true` = de sessie is nog bezig. RESS schrijft elke 15 minuten; het antwoord bevat ook wat nog in het geheugen staat.
- Een sessie hoort bij de dag waarop hij begon. `sessies` leeg = voor die dag is geen grafiek bewaard (van vóór build 75): gebruik dan de gemiddelden per kwartier uit *History per dag*. `code: "ongeldig"`: de datum bestaat niet.

## Verwachting: `robosoft/ress/statistieken/verwachting`

`{ v, ts, socNu, planMorgen, metZon, metVerbruik, uren: [{ t, c, s, bi, bo, gi, go, ev, soc }], laadpaal: { vandaag, morgen }, morgen: { ok, tekst }, let: [] }`

- Per uur in kWh: `c` verbruik (zonder laadpaal), `s` zon, `bi` / `bo` in / uit de accu, `gi` / `go` van / naar het net, `ev` naar de auto (build 74), `soc` aan het einde (%). Het lopende uur bevat alleen de rest vanaf `ts`.
- `laadpaal` (build 74): `vandaag` en `morgen`, elk `{ kwh, eur, tekst }` of `null` als er niets gepland is. Dit is wat er nog komt, zonder wat al geladen is. Het geldt voor een planning met Start/stop, Stop of Slim laden die gestart is. `tekst` is een zin om te tonen of `null`; `eur` is `null` zonder prijzen.
- Bij elk nieuw kwartier, en tussendoor als er iets wijzigt. Is `morgen.ok` false, dan ontbreken de uren van morgen en staat de reden in `morgen.tekst`.
- `let`: zinnen om te tonen, zoals *Morgen is er geen rendabele cyclus omdat het prijsverschil te klein is.*
- `planMorgen` (build 78): stand van de planning voor morgen. `klaar`, `geen` (geen rendabele cyclus), `maken` (prijzen bekend, planning wordt nog gemaakt), `wacht` (nog geen prijzen) of `null` (accustand onbekend). Bij `maken` en `wacht` is `soc` van morgen nog geen planning. De zinnen in `let` blijven.
- `metZon: false`: geen zonvoorspelling, dus `s` is onbekend en niet 0. `socNu: null`: accustand onbekend, `uren` is dan leeg.

## Zon naar de accu: `zonAccu` in `robosoft/ress/schema`

Per kwartier de zon die naar de accu gaat in kWh, `null` bij ontladen. Dezelfde berekening als de gele helft in de RESS-grafiek; die kleurt vanaf 0,1 kWh. Niet hetzelfde als `zon`, de verwachte opbrengst.

## Accugezondheid: `robosoft/ress/accugezondheid`

`{ v, ts, pincode, id, fase, kan, ...pagina }`. Meteen bij een andere stand of fase, na een opdracht en na een sessie; tijdens een sessie verder hooguit 1 keer per minuut.

- `pincode`: true als RESS naam en pincode van een beheerder vraagt. `id`: de lopende of geplande sessie, of `null`. `fase`: `gepland`, `naarstart` (eerst vol), `rust1`, `helft1` (ontladen), `rust2`, `helft2` (weer laden) of `null`.
- `kan`: `{ plan, nu, stop, rendement, capaciteit, instellingen }`, elk `null` als het mag, anders de reden als tekst.
- `pagina`: dezelfde teksten en getallen als op het dashboard, zonder grafieken en zonder meldingen. `keuzes` hebben `start` en `eind` (epoch-ms) of `leeg` met de reden. `sessie` is altijd de laatste met metingen, of `null`. `uitkomst.rend.waarde` en `uitkomst.cap.waarde` zijn getallen. `id: 0` in `sessies` betekent dat er geen metingen bewaard zijn.
- `omvormers` (build 77): `null` zolang er niets gemeten is, anders `{ maanden: [{ m, n, rijen, let }], voet }`, de nieuwste maand eerst en hooguit 12. `m` is "JJJJ-MM", `n` de naam van de maand. `rijen`: `[{ n, laden, ontladen, samen }]`, percentages als getal met één decimaal, of `null` als er in die richting nog geen 5 kWh gemeten is
  (toon een streepje). De eerste rij is *Alles samen*, daarna een rij per vermogen. `let` is leeg of een zin om bij die maand te tonen. `voet` is de uitleg onder de tabel. Er is geen opdracht bij.

| `actie` | Velden | Pincode |
| --- | --- | --- |
| `plan` | `keuze`: "snel" of "voor", `start` en `eind` van het getoonde plan | ja |
| `nu` | `start` en `eind` van de getoonde keuze | ja |
| `stop` | `sessie`: het getoonde `id` | nee |
| `rendement`, `capaciteit` | `waarde`: de getoonde nieuwe waarde, ongewijzigd | ja |
| `instellingen` | `w` (testvermogen in W), `leegV` (2,80 tot 3,20), `herinnerMnd` (0, 6 of 12) | ja |
| `grafiek` | `wat`: "snel", "voor", "nu", "loopt", "gepland" of het `id` van een sessie | nee |

- Pincode "ja": stuur `beheerder: { naam, pincode }` mee zolang `pincode` true is. Na 5 fouten is het account 15 minuten geblokkeerd (`code: "geblokkeerd"`), ook op het dashboard.
- Wijkt het plan inmiddels meer dan 30 minuten af, dan `code: "gewijzigd"`: toon het nieuwe plan. Een `plan` kan aangenomen worden met bezwaren in `let`; toon die. `nu` wordt met bezwaren geweigerd.
- Antwoord op `grafiek`: `graf: { a, st: [[van, tot, kleur]], geen, p, v, bron, nu }`, met punten `[seconden na a, V, A, kW]` (`p` gemeten, `v` verwacht). Bij een sessie ook `sessie`. Is het bestand met metingen weg, dan `p: []` en een zin in `let`. Vraag bij `loopt` hooguit elke minuut opnieuw.

Codes: `onbekend, tijd, ongeldig, beheerder, geblokkeerd, bezig, geenSessie, geenMeting, gewijzigd, prijzen, auto, bezwaar`.

## Hoofdschakelaar RESS en leersessie: `robosoft/ress/status` (build 69)

| Veld | Inhoud |
| --- | --- |
| `build` | nummer van de RESS-build die draait, bijvoorbeeld 77 (vanaf build 77) |
| `laadvermogen` | `{ dag, nacht }`: gehaald laadvermogen in W aan de accukant, of `null` (vanaf build 81) |
| `versie` | versienaam (vanaf build 78): `{ nummer: "1.0.0", pre: true, tekst: "Pre-release 1.0.0" }`. Toon `tekst` zoals hij is, in elke taal gelijk, bijvoorbeeld *Pre-release 1.0.0 · Build 78*. Vergelijk altijd op `build`, nooit op `versie`. Ontbreekt het veld of is het `null`, toon dan alleen het buildnummer |
| `aan` | false: RESS staat uit (Node-RED, tabblad 0. Toegang). Victron regelt de accu zelf |
| `uitSinds` | epoch-ms, of `null` als RESS aan staat |
| `losgelaten` | true: alle instellingen van RESS staan weer op hun gewone waarde. `null` als RESS aan staat |
| `statTs` | laatste meting voor de statistieken (epoch-ms); loopt door als RESS uit staat |
| `dessCerbo` | echte stand van Dynamic ESS op de Cerbo: true, false of `null` (onbekend) |
| `leersessie` | `{ loopt, stap, klaar, tekst }`: `stap` is "laden", "ontladen" of "rust", `klaar` is epoch-ms. Loopt er geen, dan `loopt: false` en verder `null` |

- **RESS uit**: `modusTekst` is *RESS staat uit*, `volgende` is `null`. Alleen `status`, de statistieken, de accounts en antwoorden komen nog. `schema`, `laden` en de andere berichten blijven staan zoals ze waren: toon die dan niet als actueel.
  De app kan de schakelaar niet bedienen. Een laadtimer die de app toch aanzet (`robosoft/evtimer/set`) zet RESS weer uit, met een melding.
- **Opdrachten** worden geweigerd met `code: "uit"` (RESS staat uit) of `code: "leersessie"` (de accu wordt getest), met de reden in `fout` of `melding`. Dat geldt voor `cmd`, `laden/cmd`, `accugezondheid/cmd` en de accounts; `robosoft/ress/antwoord` en `accounts/antwoord` hebben daarvoor nu het veld `code`.
  Tijdens een leersessie blijven werken: `ververs`, History, `grafiek` en `stop` van Accugezondheid, inloggen en de eigen pincode wijzigen. Maak de knoppen in de app grijs op grond van `aan` en `leersessie.loopt`.
- Andere flows op de Cerbo kunnen de stand lezen in de global `ress_hoofdschakelaar`: `{ aan: true of false, uitSinds }`. Ontbreekt die, dan is de stand nog niet gelezen.

## Voorlopige planning en accu-lijn: `robosoft/ress/schema` (build 69)

- `voorlopig`: `[{ van, tot, modus, soc }]`, de planning na de laatste bekende prijs op gemiddelde prijzen, tot 48 uur vooruit. `modus` is "laden", "ontladen" of "wacht" en `soc` de verwachte SoC aan het einde. Toon dit als voorlopig: zodra de prijzen er zijn, plant RESS opnieuw.
- `prognose` per kwartier volgt nu de doorlopende planning, met het huisverbruik en de zon erin, ook tijdens het wachten. Daarvoor bleef de lijn bij wachten vlak.

- `autoLaden` per kwartier (build 75): `{ kwh, gepland }` of `null`, wat de auto laadt of al geladen heeft. Geldt voor Start/stop, Stop en Slim laden.

## Externe apparaten: `robosoft/ress/apparaten` (build 78)

Alles voor de app staat in dit ene bericht. De ruwe berichten van de apparaten (`robosoft/apparaat/#` en `robosoft/altherma/#`) zijn alleen voor RESS: gebruik ze niet. Abonneert de app zich alleen op `robosoft/ress/#` en `robosoft/evtimer/#`, dan scheelt dat gegevens.

Retained. Bij een wijziging: hooguit elke 15 s als de app de pagina `apparaten` open meldt, elke 30 s bij `instellingen`, en anders elke 5 minuten. `{ v, ts, apparaten, nieuw, auto }`:

- `apparaten`: de gekoppelde apparaten, elk `{ id, naam, merk, firmware, functies, online, vers, ts, leeg, viaWeg, teNieuw, velden }`. `ts` is de **meettijd** (epoch-ms, `null` zonder meting); de `ts` bovenaan is alleen het moment van het bericht. `online`: `true`, `false` of `null` (niet bekend).
  `vers: false` = al te lang geen waarden: toon ze als verouderd, met hoe oud ze zijn. `leeg: true` = het apparaat is er, maar krijgt zelf geen gegevens. `viaWeg: true` = de tussenschakel is weg. `teNieuw: true` = vraagt een nieuwere RESS.
- `velden`: `{ id, naam, groep, type, eenheid, hoofd, let, waarde, tekst }`. `type`: `getal`, `tekst`, `aan`, `tijd` of `keuze`. Toon `tekst` (al opgemaakt, `null` = onbekend) en reken met `waarde`. `hoofd: true` hoort bovenaan, `let: true` is een waarschuwing. Welke velden er zijn bepaalt het apparaat; houd rekening met nieuwe.
- `nieuw`: gevonden, nog niet gekoppeld: `{ id, naam, merk, firmware, aantal, teNieuw, online }`. Nog zonder waarden.
- `auto`: accustand van de auto via OBD2: `{ kan, sleutel, online, geldigUur, nieuw, autos: [{ naam, soc, ts }] }`. De lezersleutel en het VIN staan nooit in dit bericht.

Opdrachten op `/cmd`, elk met `id`, `ts`, `actie` en `beheerder: { naam, pincode }`. Het apparaat heet `apparaat`, want `id` is het nummer van de opdracht:

| `actie` | Velden | Doet |
| --- | --- | --- |
| `koppel` | `apparaat` | koppelen (hooguit tien) |
| `ontkoppel` | `apparaat` | ontkoppelen; de waarden worden gewist |
| `naam` | `apparaat`, `naam` (1 tot en met 40 tekens) | andere naam |
| `opslaan` | `geldigUur` (1 tot en met 48) | hoelang een gemeten accustand van de auto telt |

Antwoord op `/antwoord` met `tekst` als het gelukt is. Codes: `beheerder`, `pincode`, `geblokkeerd`, `velden`, `onbekend`, `tijd`, `uit`, `leersessie`, `installatie`.

**Wie mag wat.** Koppelen, ontkoppelen, een naam wijzigen en de geldigheid: alleen een Beheerder. RESS controleert naam en pincode bij elke opdracht; vijf keer fout is 15 minuten wachten. Alleen zonder actieve Beheerder of zonder toegangsmodule mag `beheerder` ontbreken.
**Bekijken: in de app alleen voor een Beheerder** (besluit van 31-12-2026), net als op het dashboard, waar het in Instellingen staat. Toon de pagina en de waarden niet aan een Gebruiker of Gast. RESS kan het kijken niet per rol afdwingen, want het bericht gaat naar elke telefoon. Apparaten worden alleen getoond: er is geen opdracht om iets te bedienen.

## Tempo en open pagina: `robosoft/ress/app/open` (build 69)

De app meldt `{ v: 1, toestel, pagina, ts }` (niet retained) bij het openen, bij het wisselen van pagina en daarna elke 60 seconden; op de achtergrond één keer met `pagina: null`. `toestel` is een vaste, willekeurige tekst tot 64 tekens.

- `pagina`: `dashboard`, `energie`, `analyse`, `ress`, `laadpaal`, `jkbms`, `accugezondheid`, `statistieken`, `instellingen` of `apparaten` (build 78). Een toestel telt 150 s mee.
- De ververstijden zijn die van het dashboard (Instellingen > 8), waar dat kan: `status` op het tempo van Energiebeheer (andere pagina's 30 s), `schema` op dat van RESS (Energiebeheer en Laadpaal 60 s), `analyse` en `meldingen` op dat van Accu-analyse, `laden` op dat van Laadpaal maar hooguit elke 15 s, `accugezondheid` op dat van Accugezondheid.
- Niets open: `status` elke minuut, de rest elke 5 minuten. Bij het openen van een pagina komt meteen wat voor die pagina gewijzigd is. Na een opdracht komen de nieuwe gegevens altijd meteen.
- Zolang geen enkele app dit bericht gestuurd heeft, geldt het tempo van build 68.

## Niet in de berichten

De buitentemperatuur die RESS vanaf build 69 per kwartier bewaart, gaat nog niet naar de app; er is ook nog geen pagina die hem toont.

## Bouwen

`tools/app-koppeling/controle.js` controleert de opdrachten, `dicht.js` weigert ze als RESS uit staat, bij een leersessie of als de eerste installatie nog niet af is, `tempo-app.js` bepaalt het tempo, `naar-app.js` verstuurt gegevens en antwoorden. Een nieuwe opdracht: onderwerp toevoegen in `controle.js` en `VRAGEN` in `bouw.py`, en de functie een uitgang naar *Naar Flow 6.0* geven die `{ app: msg.app, antwoord }` stuurt.
