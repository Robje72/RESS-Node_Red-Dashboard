# Voorwaarden voor apparaten die met RESS koppelen

**Afspraak versie 1 · concept.** Houdt de firmware van een apparaat zich aan deze voorwaarden, dan vindt RESS het vanzelf en toont RESS wat het meldt. In RESS zelf hoeft daarvoor niets aangepast te worden.

De afspraak geldt voor elk apparaat dat MQTT spreekt: een ESP32, een andere microcontroller of een klein computertje. *Moet* is verplicht. *Hoort* is een sterk advies.

## 1. Wie doet wat

- RESS beslist. Een apparaat meet en meldt. Wat een apparaat meldt, stuurt in RESS niets aan.
- Een nieuw apparaat komt vanzelf in de lijst bij *Instellingen > 9. Externe apparaten*. Pas nadat een beheerder daar één keer op *Koppelen* drukt, toont RESS de waarden.
- Na een update van de firmware blijft de koppeling bestaan. Nieuwe velden verschijnen vanzelf.
- Versie 1 is voor melden en tonen. Aansturen vanuit RESS zit er nog niet in, zie hoofdstuk 9.

## 2. Drie niveaus, elk met eigen eisen

| Niveau | Wat | Versleuteld (TLS) | Ondertekend |
|---|---|---|---|
| 1. Melden | RESS toont de waarde alleen | hoort; zonder mag alleen achter een tussenschakel | nee |
| 2. Gebruiken | RESS rekent of beslist met de waarde | moet | moet |
| 3. Aansturen (later) | RESS stuurt opdrachten | moet | hoort; kan het apparaat het niet, dan meldt RESS dat bij het aanzetten |

Waarom dit verschil: een vervalste waarde op niveau 1 geeft alleen een verkeerd getal op het scherm. Op niveau 2 en 3 kan hij geld kosten of een apparaat verkeerd laten werken.

### Via een tussenschakel

Een klein apparaat kan vaak geen TLS. Een tussenschakel, bijvoorbeeld een kleine computer in huis, neemt dan de verbinding met het GX-apparaat over. De tussenschakel meldt het apparaat aan en geeft de metingen door. Het apparaat zelf hoeft deze afspraak dan niet te kennen: de tussenschakel mag zijn eigen berichten omzetten.

- Tussen tussenschakel en GX-apparaat gelden alle eisen uit dit document, dus ook TLS.
- Tussen apparaat en tussenschakel mag het zonder TLS, alleen op niveau 1. Die verbinding blijft in het eigen netwerk, is niet vanaf internet te bereiken en heeft per apparaat een eigen inlog.
- Elk apparaat achter de tussenschakel houdt een eigen id en eigen berichten. In `info` staat in `via` het id van de tussenschakel.
- De tussenschakel zet voor zichzelf `online` op `robosoft/apparaat/<eigen id>/status`, met `offline` als laatste wil. Valt hij weg, dan toont RESS bij de apparaten achter hem *tussenschakel offline*. Valt alleen het apparaat weg, dan staat er *offline*. Zo is te zien welk van de twee het is. Een eigen `info` is niet nodig.
- Hoort de tussenschakel een apparaat niet meer, dan zet hij `offline` op de status van dat apparaat. Hij herhaalt nooit een oude meting alsof die nieuw is.
- Van het GX-apparaat geeft hij niets door aan het apparaat, tenzij de beheerder dat bewust instelt, en dan alleen om te lezen.
- Voor niveau 2 ondertekent het apparaat zelf. De tussenschakel geeft dat bericht ongewijzigd door.

Rechten van een tussenschakel op het GX-apparaat:

| Onderwerp | Schrijven | Lezen |
|---|---|---|
| `robosoft/apparaat/<eigen id>/status` | ja | nee |
| `robosoft/apparaat/<id van een apparaat erachter>/info`, `status`, `waarden` | ja | nee |
| `N/...` (meetwaarden van het GX-apparaat) | nee | alleen wat nodig is |
| `R/...` (verzoek om meetwaarden) | alleen als het lezen dat vraagt | nee |
| `robosoft/ress/status` (stand van RESS) | nooit | alleen als de beheerder dat bewust instelt, zie hieronder |
| `W/...` en al het andere, ook de rest van `robosoft/` | nooit | nee |

De broker van het GX-apparaat dwingt deze rechten waarschijnlijk niet per onderwerp af. De tussenschakel moet ze daarom zelf instellen, met een vaste lijst en zonder `#` over alles.

**De stand van RESS lezen.** Een tussenschakel mag `robosoft/ress/status` lezen om de stand door te geven, bijvoorbeeld via een radio. Daarvoor geldt:

- Alleen dit ene onderwerp, alleen lezen, en alleen als de beheerder het aanzet.
- Het bericht bevat meer dan nodig is, zoals of er een auto aan de laadpaal hangt en hoe die heet. Neem alleen de velden over die je gebruikt, en bewaar of verstuur de rest niet.
- Gaat het buiten het eigen netwerk, dan alleen versleuteld en alleen naar bekende ontvangers. Geef daar alleen vaste velden door: `heartbeat`, `aan`, `dess`, `modus`, `modusTekst`, `soc`, `minSoc`, `setpoint`, `volgende.titel`, `handmatig` en `waarschuwingen` (het aantal). `waarschuwingTekst` niet: dat is vrije tekst, met soms een foutmelding van een andere dienst.
- `heartbeat` is de tijd van het bericht in milliseconden. RESS stuurt het minstens elke 65 seconden. Is het ouder dan 150 seconden, dan is het verouderd.
- Een veld kan `null` zijn. Staat RESS uit (`aan` is `false`), toon dan alleen dat. Antwoord op een vraag over de stand is nooit een opdracht aan RESS.
- Velden kunnen erbij komen. Sla over wat je niet kent.

Met een Mosquitto-bridge: zet `notification_topic` op de eigen `status`. De `1` en `0` die Mosquitto daar neerzet, leest RESS als online en offline.

RESS levert geen tussenschakel mee.

## 3. Verbinden

- MQTT 3.1.1 of 5, met bewaarde berichten (retained) en een laatste wil (last will).
- Rechtstreeks met de broker van het GX-apparaat (Venus OS). Staat het beveiligingsprofiel daar op *Secured*, dan loopt dat via poort 8883, met TLS en wachtwoord.
- Bij TLS *hoort* de firmware het certificaat van het GX-apparaat te controleren; een tussenschakel *moet* dat. Het GX-apparaat gebruikt een zelf gemaakt certificaat. Neem het bij het instellen één keer over, in het eigen netwerk, en vertrouw daarna alleen dat ene certificaat (bij Mosquitto `bridge_cafile`). De SHA-256-vingerafdruk van het certificaat vastleggen mag ook; dat past vaak beter bij kleine apparaten en als je op IP-adres verbindt. Klopt alleen de naam in het certificaat niet met het adres, dan mag de naamcontrole uit (`bridge_insecure true`), zolang het certificaat zelf wel vastligt. Na een update van Venus OS kan het certificaat veranderen; neem het dan opnieuw over en zet de controle niet uit. Controleert de firmware niets, zet het dan in de beschrijving van de firmware: de verbinding is dan wel versleuteld, maar het apparaat merkt niet of het met het echte GX-apparaat praat.
- Geef elk apparaat waar mogelijk een eigen inlog die in te trekken is. Venus OS kent vanaf versie 3.80 koppelen met een eigen code per apparaat; met RESS is dat nog niet beproefd.
- Adres, inlog en wifigegevens *moeten* instelbaar zijn en staan nooit vast in gedeelde broncode.
- Maak ook de gebruikersnaam instelbaar en stuur altijd een naam mee, ook als alleen het wachtwoord telt. Een lege naam *hoort* niet.
- Na het wegvallen van de verbinding *moet* het apparaat zelf opnieuw verbinden, met pauzes van hooguit 1 minuut. De pauzes *horen* op te lopen.

## 4. Het kenmerk (id)

Elk apparaat heeft een eigen, vast id: 3 tot en met 32 tekens, alleen kleine letters, cijfers en streepjes, en het begint met een letter of cijfer. Het *moet* hetzelfde blijven na een herstart of update. RESS herkent een apparaat aan het id, niet aan de naam. Twee apparaten mogen niet hetzelfde id hebben. `altherma` is bezet.

## 5. De drie berichten

| Onderwerp | Bewaard (retained) | Wanneer |
|---|---|---|
| `robosoft/apparaat/<id>/info` | ja | bij elke verbinding, en zodra de inhoud verandert |
| `robosoft/apparaat/<id>/status` | ja | `online` bij elke verbinding, `offline` als laatste wil |
| `robosoft/apparaat/<id>/waarden` | **nee** | elke `interval` seconden |

Alle berichten zijn UTF-8. `info` en `waarden` zijn JSON van hooguit 20.000 tekens. `status` is alleen het woord, zonder aanhalingstekens. Gebruik voor `info` en `status` qos 1 als de firmware dat kan.

Een MQTT-verbinding heeft maar één laatste wil. Die *moet* op `status` staan.

Eén uitzondering: een apparaat met de functie `auto-obd2` heeft zijn laatste wil al op `robosoft/ress/auto/lezer`. RESS leidt *offline* dan daaruit af. Het apparaat zet wel zelf `online` op zijn `status` bij elke verbinding.

Een bewaard bericht met waarden negeert RESS, omdat niet te zien is hoe oud het is.

### Info: wie ben ik en wat kan ik tonen

```json
{
  "v": 1,
  "naam": "Meterkast",
  "merk": "Eigen bouw",
  "firmware": "1.0.0",
  "interval": 30,
  "functies": [],
  "velden": [
    { "id": "temperatuur", "naam": "Temperatuur", "type": "getal", "eenheid": "°C", "dec": 1, "groep": "Klimaat", "hoofd": true },
    { "id": "ventilator", "naam": "Ventilator", "type": "aan", "groep": "Klimaat" },
    { "id": "deur", "naam": "Deur", "type": "keuze", "opties": { "open": "Open", "dicht": "Dicht" }, "groep": "Kast" },
    { "id": "laatstOpen", "naam": "Laatst open", "type": "tijd", "groep": "Kast" },
    { "id": "melding", "naam": "Melding", "type": "tekst", "groep": "Kast" }
  ]
}
```

| Sleutel | Verplicht | Betekenis |
|---|---|---|
| `v` | ja | versie van deze afspraak, nu 1 |
| `naam` | ja | voorstel voor de naam, hooguit 40 tekens; de beheerder kan hem in RESS wijzigen |
| `merk` | nee | korte omschrijving van het apparaat, hooguit 60 tekens |
| `firmware` | ja | versie van de firmware, hooguit 20 tekens |
| `interval` | ja | aantal seconden tussen twee metingen, 5 tot en met 86400; hoort niet korter te zijn dan 10 |
| `functies` | nee | zie hoofdstuk 8 |
| `via` | bij een tussenschakel | id van de tussenschakel, zie hoofdstuk 2 |
| `velden` | ja | hooguit 60 velden, in de volgorde waarin RESS ze toont |

### Velden

| Sleutel | Verplicht | Betekenis |
|---|---|---|
| `id` | ja | begint met een kleine letter, daarna letters en cijfers, samen hooguit 24 tekens; verandert nooit van betekenis |
| `naam` | ja | tekst op het scherm, in het Nederlands, hooguit 40 tekens |
| `type` | ja | zie de volgende tabel |
| `eenheid` | nee | hooguit 8 tekens, bijvoorbeeld `°C`, `kW`, `%` |
| `dec` | nee | aantal decimalen, 0 tot en met 3; zonder opgave 1 |
| `groep` | nee | kopje waaronder het veld staat, hooguit 24 tekens |
| `hoofd` | nee | `true`: ook zichtbaar als de kaart ingeklapt is; de eerste vier tellen |
| `opties` | bij `keuze` | hooguit 20 codes, elk met de tekst die RESS toont |
| `goed` | nee | lijst met waarden waarbij niets aan de hand is, bij `aan`, `keuze` en `tekst`; zie hieronder |

| `type` | Waarde |
|---|---|
| `getal` | getal, zonder aanhalingstekens |
| `aan` | `true` of `false` |
| `keuze` | een code uit `opties` |
| `tijd` | milliseconden sinds 1-1-1970 (UTC) |
| `tekst` | hooguit 60 tekens |

Met `goed` maak je van een veld een waarschuwing, bijvoorbeeld voor een vol filter of een storing. Bij elke andere waarde toont RESS het veld in oranje, ook als de kaart ingeklapt is, en staat er *let op* bij het apparaat. `null` geeft geen waarschuwing. RESS toont het alleen en doet er verder niets mee.

- Filter vuil: `"type": "aan", "goed": [false]`
- Storing: `"type": "tekst", "goed": ["geen"]`

### Waarden

```json
{ "v": 1, "ts": 1798650000000, "w": { "temperatuur": 21.4, "ventilator": false, "deur": "dicht", "laatstOpen": 1798640000000, "melding": "Alles in orde" } }
```

- `w` bevat per veld-id de waarde. Stuur elke keer alle velden.
- Onbekend of mislukt gemeten is `null`. Stuur nooit 0 of een oude waarde alsof die net gemeten is.
- `ts` is de tijd van de meting in milliseconden. Laat hem weg als het apparaat geen goede klok heeft; RESS neemt dan de tijd van ontvangst.

### Het minimum, voor een klein apparaat

Dit is genoeg. `info` verandert niet en kan als vaste tekst in de firmware staan. Een klok, TLS en ondertekenen zijn op niveau 1 niet nodig, zie hoofdstuk 2.

```json
{"v":1,"naam":"MeshCore-repeater","firmware":"1.0","interval":60,"velden":[{"id":"temp","naam":"Temperatuur","type":"getal","eenheid":"°C"},{"id":"vocht","naam":"Vochtigheid","type":"getal","eenheid":"%"}]}
```

```json
{"v":1,"w":{"temp":21.4,"vocht":48.2}}
```

Samen met `online` en `offline` op `status` is dat ongeveer 210 bytes voor `info` en 40 bytes per meting.

## 6. Wat RESS ermee doet

- Komt er drie keer het `interval` niets binnen (en minstens 2 minuten), dan toont RESS *verouderd*, ook als de status online is.
- Komen er wel metingen, maar is elke waarde `null`, dan toont RESS *geen waarden*.
- Bij `offline` blijven de laatste waarden staan, met de tijd erbij.
- Een waarde van het verkeerde type toont RESS als *onbekend*. Velden, sleutels en waarden die niet aan de afspraak voldoen, slaat RESS over.
- RESS toont tekst altijd als gewone tekst, nooit als HTML.
- RESS onthoudt hooguit 20 gevonden apparaten; er kunnen er 10 gekoppeld zijn.
- Haal je een apparaat voorgoed weg, stuur dan een leeg bewaard bericht op `info` en `status`. Na het ontkoppelen verdwijnt het uit de lijst.

## 7. Veiligheid en privacy

- Zet *nooit* wachtwoorden, sleutels, een chassisnummer (VIN), adres, locatie of accountnaam in deze berichten. Iedereen met toegang tot de broker kan ze lezen.
- Schrijf alleen onder `robosoft/apparaat/<id>/` met je eigen id, of als tussenschakel met de id's van de apparaten erachter. Alleen een apparaat met een functie uit hoofdstuk 8 mag ook schrijven op de eigen onderwerpen van die functie, zoals `robosoft/ress/auto/` bij `auto-obd2`. Schrijf nooit in de onderwerpen van het GX-apparaat zelf (`W/...`).
- Valt RESS, de broker of het netwerk uit, dan *moet* wat er aan het apparaat hangt veilig blijven werken.

## 8. Functies: als RESS een waarde ook gebruikt

Tonen werkt voor elk apparaat. Gebruikt RESS een waarde ook (niveau 2), dan is daar een functie in RESS voor nodig, met eigen regels. De firmware noemt die in `functies`. Een onbekende naam mag en doet niets.

| Functie | Wat RESS doet | Extra voorwaarden |
|---|---|---|
| `auto-obd2` | de accustand van de auto gebruiken voor Slim laden | ondertekende berichten met een eigen sleutel, op eigen onderwerpen (beschrijving volgt) |
| `warmtepomp` | nu alleen tonen | gebruik de vaste veld-id's hieronder |

Vaste veld-id's voor een warmtepomp. Laat weg wat het apparaat niet kent; eigen velden erbij mag.

| Groep | Veld-id's |
|---|---|
| Bedrijf | `stand`, `tapwater` (keuze), `compressor` (getal, rps), `pomp`, `ontdooien`, `stil`, `bijverwarming` (aan) |
| Temperaturen | `aanvoer`, `retour`, `boiler`, `binnen`, `buiten`, `aanvoerDoel`, `boilerDoel` (getal, °C) |
| Water | `doorstroming` (getal, l/min), `waterdruk` (getal, bar) |
| Energie | `warmte`, `stroom` (getal, kW), `cop` (getal), `warmteVerwarmen`, `warmteWater`, `warmteKoelen`, `stroomVerwarmen`, `stroomWater`, `stroomKoelen` (getal, kWh vandaag), `starts` (getal, vandaag) |
| Storing | `foutBuiten`, `foutBinnen` (tekst) |

`stand` is wat het binnendeel doet: de codes zijn `uit`, `verwarmen`, `koelen`, `water`, `verwarmenWater` en `koelenWater`. `tapwater` is de stand van de driewegklep: `water` of `ruimte`. Zet bij beide in `opties` de tekst voor het scherm. `bijverwarming` is aan als een van de elektrische stappen voor de verwarming aan is; het element in de tank telt niet mee. Is er geen storing, stuur dan `geen` bij de storingsvelden, en zet daar `"goed": ["geen"]` bij.

Zet bij een schatting *(geschat)* in de `naam`, zodat niemand hem voor een meting houdt.

## 9. Later: aansturen

Dit zit niet in versie 1. De onderwerpen `robosoft/apparaat/<id>/zet` en `robosoft/apparaat/<id>/antwoord` zijn ervoor gereserveerd. Uitgangspunten:

- RESS beslist, het apparaat bewaakt. Aansturen is een aparte toestemming per functie, los van het koppelen.
- Elke stuurfunctie heeft in het apparaat zelf een minimum, een maximum en een tijdslimiet. Zonder nieuwe opdracht gaat het apparaat terug naar zijn eigen regeling.
- Een stuurfunctie heeft een minimum en maximum, of een lijst met toegestane keuzes. Een opdracht zonder waarde, zoals een filter terugzetten, kan ook; daarvoor geldt geen tijdslimiet, en RESS geeft hem nooit vanzelf.
- Een functie zonder tijdslimiet toont RESS als zodanig en gebruikt RESS niet vanzelf.
- RESS heeft daarnaast eigen grenzen, die alleen de beheerder invult.
- Opdrachten zijn nooit bewaard (retained). Een opdracht telt pas als uitgevoerd als het apparaat de nieuwe waarde meldt.
- Ondertekende opdrachten hebben een id en een tijd en gelden 30 seconden. Een apparaat zonder goede klok weigert ze, maar valt wel gewoon terug op de eigen regeling.

## 10. Versies

- Nieuwe, niet verplichte sleutels kunnen erbij komen zonder nieuwe versie. RESS en de firmware slaan over wat zij niet kennen.
- Verandert de betekenis van iets of wordt iets verplicht, dan gaat `v` omhoog. RESS blijft versie 1 dan ondersteunen.
- Meldt een apparaat een hogere versie dan RESS kent, dan toont RESS dat het een nieuwere versie van RESS vraagt.

## 11. Bestaande firmware

De beste weg is dat firmware zich volgens deze afspraak meldt. Kan dat niet, dan is er een vertaling in RESS nodig. Voor de standaardversie van ESPAltherma is die er (basisonderwerp `robosoft/altherma`), dus die werkt ook zonder aanpassing.

Aanmelden met MQTT Discovery van Home Assistant, zoals ESPHome en Tasmota kunnen, leest RESS in versie 1 niet. Dat kan er later als tweede manier van aanmelden bij komen.

## 12. Controleren

1. Zet het apparaat aan. Het staat binnen een minuut bij *Apparaat koppelen*, met de juiste naam en het juiste aantal waarden.
2. Druk op *Koppelen*. Na één interval staan alle waarden in beeld, met eenheid.
3. Haal de stroom van het apparaat. RESS toont *offline*.
4. Sluit het weer aan. RESS toont *online*, zonder opnieuw koppelen.
5. Herstart het GX-apparaat. Het apparaat verbindt vanzelf opnieuw en stuurt `info` en `status` nog een keer.
