<template>
  <Teleport to="body">
    <div v-if="wat" :class="['rb-dek', { vast: eerste }]" @click.self="eerste || sluit()">
      <div class="rb-in" data-kijk>
        <div v-if="eerste" class="rb-balk"><b>Nog niet klaar met de eerste installatie.</b> <span>De accu staat in de wachtstand (−50 W). De andere pagina's gaan open als de Beheerder en je omvormers zijn ingesteld.</span></div>
        <div class="rb" role="dialog" :aria-label="kop">
          <h1>{{ kop }}</h1>
          <div v-if="eerste" class="rb-stap"><span v-for="(t, i) in ['1. Toegangsmodule', '2. Beheerder', '3. Omvormers en aansluiting']" :key="t" :class="i === nr ? 'nu' : i < nr ? 'af' : ''">{{ t }}</span></div>

          <!-- Alleen een beheerder mag verder -->
          <div v-if="eerste && kijker" class="rb-een"><p>Alleen een beheerder kan de eerste installatie afmaken.</p></div>

          <!-- Er staan backups klaar (build 76): vragen, nooit vanzelf terugzetten -->
          <div v-else-if="wat === 'aanbod'" class="rb-een">
            <div class="rb-m i"><b>RESS heeft backups gevonden. Wil je er een terugzetten?</b> <span>Dan hoef je niet alles opnieuw in te vullen.</span></div>
            <button v-for="x in aanbod" :key="x.plek + x.naam" type="button" class="rb-kies" :disabled="bezig" @click="terugzetten(x)"><b>{{ wanneer(x.gemaakt) }}</b><small>{{ x.waar }}<template v-if="x.build"> · {{ kort(x.build) }}</template></small></button>
            <p class="grijs">Je hebt de pincode nodig waarmee de backup is gemaakt. Je ziet eerst wat er wijzigt. Er verandert pas iets als je op Doorgaan klikt.</p>
          </div>

          <!-- Toegangsmodule plaatsen of bijwerken -->
          <div v-else-if="wat === 'module'" class="rb-een">
            <div v-if="draait" class="rb-m g">Toegangsmodule {{ draait }} draait.</div>
            <template v-else>
            <template v-if="!s.module.klaargezet && !gelukt">
              <p v-if="qr">RESS zet het ontbrekende bestand voor QR-codes terug. De toegangsmodule zelf blijft zoals hij is.</p>
              <template v-else-if="s.module.versie && !eerste"><p><b>Er staat een nieuwe toegangsmodule klaar: versie {{ s.module.nieuw }}.</b></p><p v-if="s.module.backup">Op deze Cerbo draait versie {{ s.module.versie }}. Backups, importeren en de SD-kaart blijven werken. Tot de nieuwe versie is geplaatst, komen de laadgrafieken nog niet op de SD-kaart.</p><p v-else>Op deze Cerbo draait versie {{ s.module.versie }}. Zolang de nieuwe versie niet is geplaatst, kun je geen backup maken, terugzetten of importeren.</p></template>
              <p v-else-if="s.module.versie">Op deze Cerbo staat toegangsmodule {{ s.module.versie }}. Versie {{ s.module.nieuw }} is nodig om vanaf dit scherm de eerste Beheerder te maken en voor backups en importeren.</p>
              <p v-else>De toegangsmodule zorgt voor het inloggen met een pincode. Hij staat nog niet op deze Cerbo.</p>
              <p>Bestaande bestanden krijgen eerst een back-up. Je accounts blijven staan. Er is geen wachtwoord nodig.</p>
              <div class="rb-kn"><button type="button" :disabled="bezig" @click="installeer">{{ bezig ? 'Bezig…' : 'Installeren via het dashboard' }}</button><button type="button" class="w" @click="ssh = !ssh">Zelf doen via SSH</button></div>
            </template>
            <template v-else>
              <div class="rb-m g">De module staat klaar.</div>
              <p><b>Zet Node-RED op de GX één keer uit en weer aan.</b></p><p>Op de GX: Instellingen, Integraties of Venus OS Large, Node-RED. Dit scherm gaat daarna vanzelf verder.</p>
            </template>
            <div v-if="fout" class="rb-m">{{ fout }}</div>
            <div v-if="ssh || fout"><p>Vanuit de map van RESS op je computer:</p><pre>scp cerbo/ress-toegang.js cerbo/ress-toegang-qrcode.js root@venus.local:/data/home/nodered/.node-red/</pre>
              <p>Zet daarna in /data/home/nodered/.node-red/settings-user.js:</p><pre>module.exports = { ...require('./ress-toegang.js') };</pre><p>Staat er al iets in dat bestand, laat dat dan staan. Zet Node-RED daarna uit en weer aan.</p>
              <div class="rb-kn"><button type="button" class="w" @click="vraag('stand')">Opnieuw controleren</button></div></div>
            <div v-if="klaarBestand" class="rb-m i">Het bestand {{ klaarBestand.naam }} staat klaar. RESS opent het zodra de toegangsmodule draait.</div>
            <div v-else-if="eerste" class="rb-m i">Heb je een backup van RESS? Kies hem hieronder. RESS opent hem zodra de toegangsmodule draait. Staat er een backup op een SD-kaart of USB-stick in de Cerbo, dan vraagt RESS daar na deze stap om.</div>
            </template>
          </div>

          <!-- Eerste Beheerder -->
          <div v-else-if="wat === 'beheerder'" class="rb-een">
            <h2>Maak een Beheerder aan</h2><p>Met dit account wijzig je later de instellingen. Er is geen standaardpincode: je kiest hem zelf.</p>
            <label class="rb-v"><span>Naam</span><input v-model="b.naam" type="text" maxlength="20" autocomplete="off"></label>
            <div class="rb-r"><label class="rb-v"><span>Pincode (4 tot 8 cijfers)</span><input v-model="b.p1" type="password" inputmode="numeric" maxlength="8" autocomplete="new-password"></label>
              <label class="rb-v"><span>Pincode nog een keer</span><input v-model="b.p2" type="password" inputmode="numeric" maxlength="8" autocomplete="new-password" @keydown.enter="maak"></label></div>
            <div v-if="pinFout || fout" class="rb-m">{{ pinFout || fout }}</div>
          </div>

          <!-- Omvormers en aansluiting (ook Snel instellen) -->
          <div v-else-if="wat === 'omvormers'" class="rb-k">
            <div><h2>Jouw installatie</h2>
              <div v-if="zoek" :class="['rb-m', zoek.gevonden ? 'g' : 'i']">{{ zoek.bezig ? 'Omvormers zoeken op de Cerbo…' : zoek.gevonden ? 'Gevonden: ' + (zoek.aantal ? zoek.aantal + ' × ' : '') + zoek.omvormer + '. Controleer dit en vul de rest in.' : zoek.fout }}</div>
              <label class="rb-v"><span>Type omvormer (per stuk, tot 10 kW)</span><select v-model="i.type"><option value="" disabled>Kies...</option><option v-for="t in R.T" :key="t[0]" :value="t[0]">{{ t[0] }}</option><option value="eigen">Mijn omvormer staat er niet bij</option></select></label>
              <div v-if="i.type === 'eigen'" class="rb-r"><label class="rb-v"><span>Continu vermogen per stuk (W)</span><input v-model="i.eigenW" type="number" min="500" max="10000"></label><label class="rb-v"><span>Laadstroom per stuk (A)</span><input v-model="i.eigenA" type="number" min="5" max="300"></label></div>
              <label class="rb-v"><span>Netaansluiting (hoofdzekering)</span><select :value="i.fasen ? i.fasen + 'x' + i.hoofdA : ''" @change="net($event.target.value)"><option value="" disabled>Kies...</option><option v-for="n in netten" :key="n.v" :value="n.v">{{ n.t }}</option></select></label>
              <label class="rb-v"><span>Aantal omvormers in totaal</span><select v-model="i.aantal" :disabled="!i.fasen"><option value="" disabled>Kies...</option><option v-for="n in (i.fasen ? R.aantallen(i.fasen) : [])" :key="n" :value="n">{{ i.fasen === 3 && n >= 3 ? n + ' (' + n / 3 + ' per fase)' : n }}</option></select></label>
              <div class="rb-r"><label class="rb-v"><span>Zekering vóór elke omvormer (AC-in)</span><select v-model="i.inA"><option value="" disabled>Kies...</option><option v-for="z in R.ZEK" :key="z" :value="z">{{ z }} A</option></select></label>
                <label class="rb-v"><span>Zekering ná elke omvormer (AC-out)</span><select v-model="i.uitA"><option value="" disabled>Kies...</option><option v-for="z in R.ZEK" :key="z" :value="z">{{ z }} A</option></select></label></div>
              <div class="rb-r"><label class="rb-v"><span>Accucapaciteit (kWh)</span><input v-model="i.kwh" type="number" min="1" step="0.1"></label><label class="rb-v"><span>Max laad- en ontlaadstroom accu (A)</span><input v-model="i.accuA" type="number" min="1"></label></div>
              <label class="rb-c"><input v-model="i.auto" type="checkbox"><span>Er laadt 's nachts een auto (ruimte vrijhouden)</span></label>
              <button type="button" class="w klein" :disabled="zoek && zoek.bezig" @click="herken">Omvormers opnieuw zoeken</button></div>
            <div><h2>Voorstel</h2>
              <template v-if="r.ok"><table><tr v-for="x in rijen" :key="x.l"><td>{{ x.l }}<small>{{ x.u }}</small></td><td>{{ x.w }}</td></tr></table></div>
                <div v-for="m in r.let" :key="m[0]" class="rb-m">{{ zin(m) }}</div><div v-for="m in r.info" :key="m[0]" class="rb-m i">{{ zin(m) }}</div></template>
              <div v-else class="rb-m i">Vul links alles in. Daarna staan hier de waardes die RESS gaat gebruiken.</div>
              <div v-if="fout" class="rb-m">{{ fout }}</div></div>
          </div>

          <!-- Backup: maken, terugzetten, downloaden, kopiëren en wissen (build 73) -->
          <div v-else-if="wat === 'backup'" class="rb-een">
            <p>De backup wordt versleuteld met jouw pincode.</p>
            <h2>Waar opslaan?</h2>
            <label v-for="x in keuzes" :key="x.id" :class="['rb-plek', { aan: plek === x.id, dicht: x.dicht }]"><input v-model="plek" type="radio" name="rb-plek" :value="x.id" :disabled="x.dicht"><span><b>{{ x.t }}</b><small>{{ x.u }}</small></span></label>
            <div v-if="klaar" class="rb-m g">{{ klaar }}</div>
            <div v-if="vol && plek === 'cerbo'" class="rb-m">Er staan al 5 backups op de Cerbo. Kies hieronder welke je wilt wissen. Bewaren kan eerst met Downloaden.</div>
            <label v-if="vraagPin" class="rb-v"><span>Jouw pincode (Beheerder)</span><input v-model="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="off" @keydown.enter="maakBackup"></label>
            <div v-if="fout" class="rb-m">{{ fout }}</div>
            <template v-if="P">
              <div class="rb-kop"><h2>{{ P.soort === 'cerbo' ? 'Backups op de Cerbo' : P.soort === 'sd' ? 'Backups op de SD-kaart' : 'Backups op de USB-stick' }}</h2><span>{{ P.soort === 'cerbo' ? P.backups.length + ' / ' + max : P.backups.length }}</span></div>
              <p v-if="!P.backups.length" class="grijs">Hier staan nog geen backups.</p>
              <p v-else-if="!keuze.length" class="grijs">Kies een backup om hem terug te zetten, te downloaden, te kopiëren of te wissen.</p>
              <label v-for="x in P.backups" :key="x.naam" class="rb-bu"><input v-model="keuze" type="checkbox" :value="x.naam"><span><b>{{ wanneer(x.gemaakt) }}</b><small>{{ kort(x.build) }}<template v-if="x.door"> · {{ x.door }}</template></small></span></label>
              <template v-if="keuze.length"><p class="grijs">{{ keuze.length + ' gekozen' }}</p>
                <div v-if="wis" class="rb-m"><b>Ben je zeker?</b> <span>{{ keuze.length === 1 ? 'Deze backup wordt gewist. Dat is niet terug te draaien.' : 'Deze ' + keuze.length + ' backups worden gewist. Dat is niet terug te draaien.' }}</span>
                  <div class="rb-kn"><button type="button" class="r" :disabled="bezig" @click="wissen">Ja, wissen</button><button type="button" class="w" @click="wis = false">Nee</button></div></div>
                <div v-else class="rb-kn k"><button type="button" class="w" :disabled="bezig || keuze.length > 1" @click="terugzetten">Terugzetten</button><button type="button" class="w" :disabled="bezig" @click="downloaden">Downloaden</button>
                  <button v-for="d in doelen" :key="d.id" type="button" class="w" :disabled="bezig" @click="kopieer(d.id)">{{ d.t }}</button><button type="button" class="r" :disabled="bezig || !P.schrijfbaar" @click="wis = true">{{ keuze.length === 1 ? 'Backup wissen' : 'Backups wissen' }}</button></div></template>
              <template v-if="P.soort === 'cerbo' && !vol"><div class="rb-kn"><label class="rb-best"><input type="file" accept=".json,application/json" multiple @change="toevoegen"><span>Bestand toevoegen</span></label></div>
                <p class="grijs">Een backup van deze telefoon of computer in de lijst zetten, zonder hem terug te zetten.</p></template>
              <p v-if="P.soort === 'cerbo' ? !vol : keuze.length" class="grijs">{{ vrij === 1 ? 'Op de Cerbo is nog 1 plaats vrij.' : 'Op de Cerbo zijn nog ' + vrij + ' plaatsen vrij.' }}</p>
            </template>
            <template v-else-if="plek === 'download'"><h2>Dit gaat mee</h2><p>Alle instellingen, VRM-token, API-keys, Authenticator-codes en je eigen account (Beheerder).</p><p class="grijs">Niet: statistieken, andere accounts en een lopende laadsessie.</p>
              <div class="rb-m">Deel dit bestand niet: er staan sleutels in.</div></template>
          </div>

          <!-- SD-kaart: probleem of bijna vol (build 73) -->
          <div v-else-if="wat === 'kaart' && K" class="rb-een">
            <template v-if="volK"><div class="rb-m"><b>{{ K.probleem === 'vol' ? 'De SD-kaart is vol.' : 'De SD-kaart is voor ' + K.pct + '% vol.' }}</b></div>
              <p v-if="K.vrijMb !== null">{{ 'Nog ' + mb(K.vrijMb) + ' van ' + mb(K.totaalMb) + ' vrij.' }} <template v-if="K.eigenMb !== null">{{ 'RESS gebruikt zelf ' + mb(K.eigenMb) + '.' }}</template></p>
              <p>Is de kaart helemaal vol, dan stoppen de kopie van RESS en de logbestanden van Victron op de kaart. Op de Cerbo gaat alles gewoon door.</p></template>
            <template v-else><div class="rb-m"><b>{{ K.probleem === 'weg' ? 'RESS vindt de SD-kaart niet meer.' : K.probleem === 'lezen' ? 'RESS kan de SD-kaart niet lezen.' : 'RESS kan niet schrijven op de SD-kaart.' }}</b></div>
              <p>{{ K.kopieTs ? 'De laatste kopie van je geschiedenis is van ' + wanneer(K.kopieTs) + '.' : 'Er is nog geen kopie van je geschiedenis gemaakt.' }} <span>Op de Cerbo zelf is niets verloren gegaan.</span></p>
              <p v-if="K.probleem === 'weg'">Controleer of de kaart goed in de Cerbo zit. Heb je hem zelf weggehaald, kies dan Kaart niet meer gebruiken.</p>
              <p v-else>Controleer of de kaart goed in de Cerbo zit en niet op slot staat. Blijft dit terugkomen, plaats dan een andere kaart.</p></template>
            <div v-if="fout" class="rb-m">{{ fout }}</div>
          </div>

          <!-- Na een backup bij de eerste installatie: ook de geschiedenis van de SD-kaart? (build 76) -->
          <div v-else-if="wat === 'geschiedenis'" class="rb-een">
            <div v-if="klaar" class="rb-m g">{{ klaar }}</div>
            <template v-else><div class="rb-m i"><b>Je instellingen staan terug. Wil je ook je geschiedenis van de SD-kaart terughalen?</b> <span>Dan zie je de oude dagen weer bij Statistieken.</span></div>
              <p class="grijs">Vult alleen kwartieren en dagen aan die op de Cerbo ontbreken. Het kan een paar minuten duren.</p></template>
            <div v-if="fout" class="rb-m">{{ fout }}</div>
          </div>

          <!-- Importeren -->
          <div v-else-if="wat === 'import'" class="rb-een">
            <template v-if="klaar"><div class="rb-m g">{{ klaar }}</div></template>
            <template v-else-if="over"><div class="rb-m g">{{ metPin ? 'De backup is geopend met de ingevulde pincode.' : 'Jouw pincode past op deze backup. Hij is vanzelf geopend.' }}</div>
              <p>{{ over.account ? 'Gemaakt op ' + wanneer(over.gemaakt) + ' door ' + over.account.naam + ' (Beheerder).' : 'Gemaakt op ' + wanneer(over.gemaakt) + '.' }}</p><p class="grijs">{{ over.build }}</p>
              <h2>{{ verschillen.length === 1 ? '1 verschil' : verschillen.length ? verschillen.length + ' verschillen' : 'Geen verschillen' }}</h2><div v-if="verschillen.length" class="rb-lijst"><table class="drie"><tr><th>Instelling</th><th>Nu</th><th>Wordt</th></tr><tr v-for="(x, n) in verschillen" :key="n"><td>{{ x.l }}</td><td>{{ x.nu }}</td><td>{{ x.w }}</td></tr></table></div>
              <p v-else>Alle instellingen zijn al gelijk.</p>
              <label v-if="over.account" class="rb-c"><input v-model="metAccount" type="checkbox" :disabled="s.nodig && !s.beheerder"><span>Ook het account van de Beheerder en de Authenticator-codes overnemen</span></label>
              <div class="rb-m"><b>Ben je zeker?</b> <span>Er verandert pas iets als je op Doorgaan klikt.</span></div></template>
            <template v-else><template v-if="!bron"><p>Kies een backup van RESS. Je ziet eerst wat er wijzigt.</p><label class="rb-best"><input type="file" accept=".json,application/json" @change="kies"><span>{{ naam || 'Bestand kiezen' }}</span></label>
              <template v-if="opPlek.length && !naam"><h2>Of kies een backup van de Cerbo, een USB-stick of SD-kaart</h2><button v-for="x in opPlek" :key="x.plek + x.naam" type="button" class="rb-kies" :disabled="bezig" @click="terugzetten(x)"><b>{{ wanneer(x.gemaakt) }}</b><small>{{ x.waar }}<template v-if="x.build"> · {{ kort(x.build) }}</template></small></button></template></template>
              <p v-else>{{ 'Backup van ' + naam }}</p>
              <template v-if="vraagPin"><p v-if="s.beheerder">Deze backup is met een andere pincode gemaakt. Vul de pincode in waarmee hij is gemaakt.</p><p v-else>Vul de pincode in waarmee deze backup is gemaakt.</p><label class="rb-v"><span>Pincode van de backup</span><input v-model="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="off" @keydown.enter="openen"></label></template></template>
            <div v-if="fout" class="rb-m">{{ fout }}</div>
          </div>

          <div class="rb-voet">
            <span><button v-if="!kijker && !draait && (eerste ? wat !== 'import' : wat === 'module' && naImport && !klaarBestand)" type="button" class="w" @click="ga('import')">{{ klaarBestand || wat === 'aanbod' ? 'Ander bestand kiezen' : 'Een backup importeren' }}</button></span>
            <span><button v-if="wat === 'kaart' && !volK" type="button" class="w" :disabled="bezig" @click="kaart('kaartVergeten')">Kaart niet meer gebruiken</button>
              <button v-if="!eerste || wat === 'import'" type="button" :class="wat === 'kaart' && !volK ? '' : 'w'" @click="sluit">{{ wat === 'geschiedenis' && !klaar ? 'Nee' : klaar || draait || wat === 'backup' || (wat === 'module' && (s.module.klaargezet || gelukt)) ? 'Sluiten' : wat === 'module' || wat === 'kaart' ? 'Later' : 'Annuleren' }}</button>
              <button v-if="wat === 'kaart' && volK" type="button" :disabled="bezig" @click="kaart('kaartGezien')">Begrepen</button>
              <button v-if="wat === 'geschiedenis' && !klaar" type="button" :disabled="bezig" @click="haalGeschiedenis">Ja, terughalen</button>
              <button v-if="wat === 'aanbod'" type="button" class="w" @click="weiger">Nee, opnieuw instellen</button>
              <button v-if="wat === 'beheerder' && !kijker" type="button" :disabled="bezig || !kanBeheerder" @click="maak">Verder</button>
              <button v-if="wat === 'omvormers' && !kijker" type="button" :disabled="bezig || !r.ok" @click="bewaar">{{ eerste ? 'Opslaan en starten' : 'Opslaan' }}</button>
              <button v-if="wat === 'backup'" type="button" :disabled="bezig || !magMaken || (vraagPin && !pinOk(pin))" @click="maakBackup">Backup maken</button>
              <button v-if="wat === 'import' && vraagPin && !over && !klaar" type="button" :disabled="bezig || !pinOk(pin)" @click="openen">Openen</button>
              <button v-if="wat === 'import' && over && !klaar" type="button" :disabled="bezig" @click="overnemen">Doorgaan</button></span>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script>
export default {
  // Eerste installatie, Snel instellen, toegangsmodule, backups, importeren en de SD-kaart (build 70, 72 en 73). Op alle pagina's aanwezig, openen met window-event "ress-open".
  data() {
__REKENEN__
    return { s: { module: {} }, qr: false, open: null, kijker: false, i: this.leeg(), b: { naam: '', p1: '', p2: '' }, zoek: null, gelukt: false, bezig: false, ssh: false, fout: '', klaar: '', pin: '', vraagPin: false, naam: '', bestand: null, over: null, metPin: false, metAccount: true, klaarBestand: null, naImport: false, draait: '', plekken: [], max: 5, plek: 'cerbo', keuze: [], wis: false, bron: null, opSchijf: [], nee: false, R: Object.freeze(RESSINST) };
  },
  computed: {
    eerste() { return this.s.nodig === true; },
    wat() { return this.open || (this.eerste ? (this.aanbod.length ? 'aanbod' : this.s.stap) : null); },
    aanbod() { return this.magAanbod && !this.nee ? this.opSchijf : []; },
    magAanbod() { return this.eerste && this.s.stap !== 'module' && !!(this.s.module && this.s.module.backup) && !this.klaarBestand && !this.kijker; },
    verschillen() { const o = this.over; return o ? o.regels.concat(this.metAccount && o.account && o.account.regels || []) : []; },
    // Backups: de gekozen plek, de andere plekken en hoeveel er nog bij kan
    P() { return this.plekken.find(x => x.plek === this.plek) || null; },
    vrij() { const c = this.plekken.find(x => x.plek === 'cerbo'); return c ? Math.max(0, this.max - c.backups.length) : 0; },
    vol() { return this.plekken.length > 0 && this.vrij === 0; },
    keuzes() {
      const l = this.plekken.map(x => ({ id: x.plek, t: x.soort === 'cerbo' ? 'Op de Cerbo' : x.naam, dicht: x.soort !== 'cerbo' && !x.schrijfbaar && !x.backups.length,
        u: x.soort === 'cerbo' ? x.backups.length + ' van ' + this.max + ' bewaard' + (this.vol ? ': vol' : '') : x.reden || (x.vrijMb === null ? '' : this.mb(x.vrijMb) + ' vrij') }));
      return l.concat({ id: 'download', t: 'Downloaden', u: 'Naar deze telefoon of computer' });
    },
    doelen() { return this.P && this.P.soort !== 'cerbo' ? [{ id: 'cerbo', t: 'Naar Cerbo' }] : this.plekken.filter(x => x.soort !== 'cerbo' && x.schrijfbaar).map(x => ({ id: x.plek, t: 'Naar ' + x.naam })); },
    magMaken() { return this.plek === 'download' || !!(this.P && this.P.schrijfbaar && !(this.P.soort === 'cerbo' && this.vol)); },
    opPlek() { return this.plekken.flatMap(p => p.backups.map(b => Object.assign({ plek: p.plek, waar: p.soort === 'cerbo' ? 'Cerbo' : p.naam }, b))).slice(0, 12); },
    K() { return this.s.sdKaart || null; },
    volK() { return !!this.K && /^vol/.test(this.K.probleem); },
    nr() { return ['module', 'beheerder', 'omvormers'].indexOf(this.s.stap); },
    kop() { return ({ backup: 'Backup', import: 'Instellingen importeren', geschiedenis: 'Geschiedenis terughalen', kaart: this.volK ? (this.K.probleem === 'vol' ? 'SD-kaart is vol' : 'SD-kaart raakt vol') : 'Probleem met de SD-kaart' })[this.wat] || (this.eerste ? 'Eerste installatie' : this.wat === 'module' ? (this.s.module.versie && this.s.module.oud ? 'Nieuwe toegangsmodule' : 'Toegangsmodule') : 'Snel instellen'); },
    pinFout() { const { p1, p2 } = this.b; return p1 && !this.pinOk(p1) && p2 ? 'De pincode moet 4 tot 8 cijfers zijn.' : p2 && p2.length >= p1.length && p1 !== p2 ? 'De pincodes zijn niet gelijk.' : ''; },
    kanBeheerder() { return this.b.naam.trim() && this.pinOk(this.b.p1) && this.b.p1 === this.b.p2; },
    netten() { return this.R.NET.map(([f, a]) => ({ v: f + 'x' + a, t: `${f} × ${a} A (${(f * a * 0.23).toFixed(1).replace('.', ',')} kW)` })); },
    r() { return this.R.reken(this.i); },
    rijen() {
      const w = this.r.waarden, d = this.r.door, W = (x) => String(x).replace('-', '−') + ' W', door = { omvormers: 'bepaald door de omvormers', zekering: 'bepaald door de zekering vóór de omvormers', net: 'bepaald door de netaansluiting', accu: 'bepaald door de accu' };
      return [{ l: 'Aansluitlimiet net in', w: w.aansluitlimietNetKw.toFixed(2).replace('.', ',') + ' kW', u: '80% van de hoofdzekering, voor langdurige belasting' }, { l: 'Laden dag max', w: W(w.ladenDagAcSetpointW), u: door[d.laden] },
        { l: 'Laden nacht max', w: W(w.ladenNachtAcSetpointW), u: d.nacht === 'auto' ? 'ruimte voor de auto (6 A per fase) en het huis' : 'gelijk aan de dag' }, { l: 'Ontladen dag max', w: W(w.ontlaadDagAcSetpointW), u: door[d.ontladen] },
        { l: 'Ontladen nacht max', w: W(w.ontlaadNachtAcSetpointW), u: 'gelijk aan de dag' }, { l: 'Accucapaciteit', w: String(w.accuCapaciteitKwh).replace('.', ',') + ' kWh', u: 'kolom 4' }];
    }
  },
  watch: {
    msg: { immediate: true, handler(m) { const p = m && m.payload; if (!p || p.type !== 'beginnen') return; const oud = this.s.module && this.s.module.oud; this.s = p; if (oud && !p.module.oud) this.moduleDraait(); if (this.open === 'kaart' && !(p.sdKaart && p.sdKaart.probleem && !p.sdKaart.gezien)) this.open = null; this.pas(); } },
    plek() { this.keuze = []; this.wis = false; this.fout = ''; this.klaar = ''; }, keuze() { this.wis = false; },
    wat(n, o) { if (n === o) return; this.fout = ''; this.bezig = false; if (n === 'omvormers') { if (this.s.omvormers) this.i = Object.assign(this.leeg(), this.s.omvormers); if (this.eerste || !this.s.omvormers) this.herken(); } },
    $route() { this.getypt = false; this.pas(); }
  },
  mounted() {
    this.vang = (e) => { const d = (e && e.detail) || {}; this.antwoord(d); };
    this.doeOpen = (e) => this.ga(e.detail);
    this.toets = (e) => { if (e.key === 'Escape' && this.open) { this.sluit(); e.stopPropagation(); } };
    window.addEventListener('ress-antwoord', this.vang); window.addEventListener('ress-open', this.doeOpen); window.addEventListener('keydown', this.toets, true);
    this.typt = () => { if (!this.open) this.getypt = true; }; document.addEventListener('input', this.typt, true);   // niets openen over een half ingevuld formulier heen
    this.sinds = Date.now(); try { const b = JSON.parse(sessionStorage.getItem('ress-importbestand') || 'null'); if (b && b.naam && b.bestand) this.klaarBestand = b; } catch (e) { /* geen opslag */ }
    this.klok = setInterval(() => this.pas(), 2000); this.pas();
  },
  unmounted() { window.removeEventListener('ress-antwoord', this.vang); window.removeEventListener('ress-open', this.doeOpen); window.removeEventListener('keydown', this.toets, true); document.removeEventListener('input', this.typt, true); clearInterval(this.klok); clearTimeout(this.wacht); document.body.classList.remove('ress-begin'); },
  methods: {
    herlaad() { if (window.ressHerlaad) window.ressHerlaad(); else location.reload(); },   // de demo bouwt zijn eigen scherm opnieuw op
    leeg() { return { type: '', eigenW: '', eigenA: '', fasen: '', hoofdA: '', aantal: '', inA: '', uitA: '', kwh: '', accuA: '', auto: false }; },
    pinOk(p) { return /^\d{4,8}$/.test(p); },
    zin([t, v]) { return Object.entries(v || {}).reduce((a, [k, x]) => a.split('{' + k + '}').join(x), t); },
    kort(b) { return (/\bBuild \d+/.exec(b || '') || [''])[0] || b || ''; },
    mb(v) { return (v >= 1000 ? (v / 1000).toFixed(1) + ' GB' : (v >= 10 ? Math.round(v) : Math.round(v * 10) / 10) + ' MB').replace('.', ','); },
    wanneer(t) { return t ? new Date(t).toLocaleString('nl-NL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '') : '-'; },
    // Tijdens de eerste installatie alleen Instellingen; de andere pagina's staan grijs in het menu
    pas() {
      const c = document.body.classList; this.kijker = c.contains('ress-kijken') || c.contains('ress-geen-inst');
      c.toggle('ress-begin', this.eerste);
      const h = document.querySelector('.v-main'); if (h && !document.querySelector('.ress-uit')) { if (this.eerste) h.setAttribute('inert', ''); else if (this.dicht) h.removeAttribute('inert'); this.dicht = this.eerste; }
      const pad = String((this.$route && this.$route.path) || ''); if (this.eerste && !this.kijker && pad && !/instellingen\/?$/.test(pad)) this.$router.push(pad.replace(/[^/]+\/?$/, 'instellingen')).catch(() => {});
      this.vanzelf(pad); this.zoekBackups();
    },
    // Eerste installatie of een Cerbo die is teruggezet (build 76): alleen als er geen instellingenbestand is (nodig, gezet na het lezen in 2.0). Elke 10 s, want een kaart
    // kan later klaar zijn. Vult iemand al iets in, dan komt de vraag niet meer. Beschadigde bestanden staan niet in de lijst van de toegangsmodule.
    async zoekBackups() {
      if (!this.magAanbod || this.nee || this.open || this.getypt || this.zoektB || document.hidden || Date.now() - (this.zoekTs || 0) < 10000) return;
      if (this.later('ress-backup-nee') === '1') { this.nee = true; return; }
      this.zoektB = true; this.zoekTs = Date.now();
      try {
        const r = await (await fetch('/dashboard/__toegang/backups', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ actie: 'lijst' }) })).json();
        if (r && r.ok && !this.getypt) this.opSchijf = (r.plekken || []).flatMap(p => p.backups.map(b => Object.assign({ plek: p.plek, waar: p.soort === 'cerbo' ? 'Cerbo' : p.naam }, b))).sort((a, b) => Date.parse(b.gemaakt) - Date.parse(a.gemaakt)).slice(0, 8);
      } catch (e) { /* geen verbinding: straks opnieuw */ } finally { this.zoektB = false; }
    },
    weiger() { this.nee = true; this.later('ress-backup-nee', '1'); },
    // Vanzelf openen (build 72): het bestand dat klaarstaat, importeren na het inlogscherm, en een nieuwe toegangsmodule (met de pagina Instellingen erbij)
    async vanzelf(pad) {
      const m = this.s.module || {}; if (!m.nieuw || this.open || this.kijker || this.zoekt || document.hidden || document.querySelector('.ress-uit') || Date.now() - this.sinds < 3000) return;
      let login = false; try { login = sessionStorage.getItem('ress-import') === '1'; } catch (e) { /* geen opslag */ }
      const bestand = this.klaarBestand && m.backup, module = !this.eerste && m.oud && m.versie && window.ressModuleLater !== m.nieuw && !this.s.leersessie && !this.getypt && !(m.klaargezet && this.later('ress-module-klaar') === m.nieuw);
      const k = this.K, kaart = !this.eerste && m.backup && k && k.probleem && !k.gezien && this.later('ress-kaart-later') !== k.probleem && !this.getypt;
      const verleden = !this.eerste && m.backup && this.later('ress-geschiedenis') === '1' && k && k.aanwezig && k.stand === 'gebruik' && !this.getypt;
      if (!bestand && !login && !module && !kaart && !verleden) return;
      this.zoekt = true;
      try {   // alleen wie mag instellen
        const ik = await (await fetch('/dashboard/__toegang/ik', { credentials: 'same-origin' })).json();
        if (ik.toegang && (ik.rol !== 'beheerder' || ik.vergrendeld)) return;
        if (this.open) return;
        if (login) sessionStorage.removeItem('ress-import');
        if (bestand) { const b = this.klaarBestand; this.ga('import'); this.zetKlaar(null); this.naam = b.naam; this.bestand = b.bestand; this.openen(); }
        else if (login) this.ga('import');
        else if (!module && !kaart) this.ga('geschiedenis');
        else if (!module) this.ga('kaart');
        else { this.ga('module'); if (pad && this.$router && !/instellingen\/?$/.test(pad)) this.$router.push(pad.replace(/[^/]+\/?$/, 'instellingen')).catch(() => {}); }
      } catch (e) { /* geen toegangsmodule of geen verbinding: straks opnieuw */ } finally { this.zoekt = false; }
    },
    later(sleutel, w) { try { if (w === undefined) return sessionStorage.getItem(sleutel); sessionStorage.setItem(sleutel, w); } catch (e) { /* geen opslag */ } return (this.bewaard = this.bewaard || {}, w === undefined ? this.bewaard[sleutel] : this.bewaard[sleutel] = w); },
    zetKlaar(b) { this.klaarBestand = b; try { if (b) sessionStorage.setItem('ress-importbestand', JSON.stringify(b)); else sessionStorage.removeItem('ress-importbestand'); } catch (e) { /* te groot: dan alleen zolang de pagina open is */ } },
    moduleDraait() { if (this.wat !== 'module') return; if (this.eerste) { this.open = null; return; } this.draait = this.s.module.versie; setTimeout(() => { this.draait = ''; if (this.open === 'module') this.open = null; }, 5000); },
    ga(w) { if (w === 'export') w = 'backup'; this.qr = w === 'qr'; if (this.qr) w = 'module'; Object.assign(this, { open: w, fout: '', klaar: '', pin: '', vraagPin: false, naam: '', bestand: null, over: null, metPin: false, metAccount: true, bezig: false, gelukt: false, plekken: [], plek: 'cerbo', keuze: [], wis: false, bron: null }); this.naImport = w === 'import'; const oud = this.s.module && !this.s.module.backup; if (w === 'backup' && oud) this.open = 'module'; else if (w === 'backup' || (w === 'import' && !oud)) this.laadLijst(w); },
    sluit() {
      if (this.open === 'module' && this.s.module.oud) { window.ressModuleLater = this.s.module.nieuw; if (this.s.module.klaargezet || this.gelukt) this.later('ress-module-klaar', this.s.module.nieuw); }
      if (this.open === 'geschiedenis') this.later('ress-geschiedenis', '0');
      if (this.open === 'kaart' && this.K) this.later('ress-kaart-later', this.K.probleem);
      this.open = null;
    },
    vraag(actie, extra, ms) {
      this.k = Math.random().toString(36).slice(2); this.send({ payload: Object.assign({ actie, k: this.k }, extra || {}) });
      clearTimeout(this.wacht); if (ms) this.wacht = setTimeout(() => { this.bezig = false; if (this.zoek && this.zoek.bezig) this.zoek = null; this.fout = 'Geen antwoord van de Cerbo. Probeer het opnieuw.'; }, ms);
    },
    antwoord(p) {
      if (!p.k || p.k !== this.k) return;
      clearTimeout(this.wacht); this.bezig = false;
      if (p.type === 'herkend') {
        this.zoek = p; const i = this.i;
        if (p.gevonden) i.type = p.omvormer;
        if (p.aantal && !i.aantal && i.fasen === p.fasen) i.aantal = p.aantal;
        this.gevonden = p;
      }
      if (p.type === 'module') { this.gelukt = p.ok; this.fout = p.ok ? '' : p.fout; }
      if (p.type === 'bewaard') { if (p.ok) setTimeout(() => this.herlaad(), 600); else this.fout = p.fout; }
    },
    net(v) { const [f, a] = v.split('x').map(Number), g = this.gevonden; this.i.fasen = f; this.i.hoofdA = a; if (!this.R.aantallen(f).includes(this.i.aantal)) this.i.aantal = g && g.aantal && this.R.aantallen(f).includes(g.aantal) && g.fasen === f ? g.aantal : ''; },
    herken() { this.zoek = { bezig: true }; this.vraag('herken', null, 12000); },
    installeer() { this.bezig = true; this.fout = ''; this.vraag('module', null, 60000); },
    bewaar() { this.bezig = true; this.fout = ''; this.vraag('bewaar', { invoer: Object.assign({}, this.i, { maxLaadA: this.gevonden && this.gevonden.maxLaadA }) }, 10000); },
    async post(pad, b) { this.bezig = true; this.fout = ''; try { const r = await fetch('/dashboard/__toegang' + pad, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(b) }); return await r.json(); } catch (e) { return { ok: false, fout: 'Geen antwoord van de Cerbo. Probeer het opnieuw.' }; } finally { this.bezig = false; } },
    async maak() { if (!this.kanBeheerder || this.bezig) return; const r = await this.post('/eerste', { naam: this.b.naam.trim(), pincode: this.b.p1 }); if (r.ok) { this.bezig = true; this.herlaad(); } else this.fout = r.fout; },
    // Backups (build 73): alles loopt via de toegangsmodule, die ook controleert of dit mag
    neem(r) { if (r.plekken) { this.plekken = r.plekken; this.max = r.max || 5; this.keuze = this.keuze.filter(n => this.P && this.P.backups.some(b => b.naam === n)); } return r; },
    async laadLijst(w) { const r = await this.post('/backups', { actie: 'lijst' }); if (this.open !== w) return; if (r.ok) this.neem(r); else if (w === 'backup') this.fout = r.fout; },
    async bu(actie, extra) { const r = this.neem(await this.post('/backups', Object.assign({ actie, plek: this.plek }, extra || {}))); this.klaar = ''; if (!r.ok) { if (r.code === 'pincode') this.vraagPin = true; this.fout = r.fout || ''; } return r; },
    bewaarBestand(naam, b) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(b)], { type: 'application/json' })); a.download = naam; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); },
    async maakBackup() {
      if (this.bezig || !this.magMaken || (this.vraagPin && !this.pinOk(this.pin))) return;
      const pin = this.vraagPin ? { pincode: this.pin } : {}, los = this.plek === 'download';
      const r = los ? await this.post('/exporteren', pin) : await this.bu('maken', pin); this.pin = '';
      if (!r.ok) { if (r.code === 'pincode') this.vraagPin = true; this.fout = r.fout || ''; return; }
      if (los) this.bewaarBestand(r.naam, r.bestand);
      this.vraagPin = false; this.klaar = 'Backup gemaakt: ' + r.naam;
    },
    async downloaden() { let n = 0; for (const naam of this.keuze.slice()) { const r = await this.bu('ophalen', { naam }); if (!r.ok) return; this.bewaarBestand(r.naam, r.bestand); n++; await new Promise(k => setTimeout(k, 300)); } this.klaar = n === 1 ? '1 backup gedownload.' : n + ' backups gedownload.'; },
    async kopieer(naar) { const r = await this.bu('kopieren', { van: this.plek, naar, namen: this.keuze.slice() }); if (!r.ok) return; const n = r.gekopieerd.length, o = r.overgeslagen.length; this.klaar = (n === 1 ? '1 backup gekopieerd.' : n + ' backups gekopieerd.') + (o ? ' ' + (o === 1 ? '1 stond er al.' : o + ' stonden er al.') : ''); },
    async wissen() { const r = await this.bu('wissen', { namen: this.keuze.slice() }); this.wis = false; if (r.ok) this.klaar = r.gewist === 1 ? '1 backup gewist.' : r.gewist + ' backups gewist.'; },
    async toevoegen(e) {
      const l = [...(e.target.files || [])]; e.target.value = ''; this.klaar = ''; this.fout = ''; if (!l.length) return;
      if (l.length > this.vrij) { this.fout = 'Er is nog plaats voor ' + this.vrij + ' op de Cerbo. Er is niets toegevoegd.'; return; }
      let n = 0, o = 0; for (const f of l) { let b; try { if (f.size > 1500000) throw 0; b = JSON.parse(await f.text()); } catch (x) { this.fout = 'Dit is geen backup van RESS.'; continue; } const r = await this.bu('toevoegen', { bestand: b }); if (r.ok) { if (r.overgeslagen) o++; else n++; } else break; }
      if (n || o) this.klaar = (n === 1 ? '1 backup toegevoegd.' : n + ' backups toegevoegd.') + (o ? ' ' + (o === 1 ? '1 stond er al.' : o + ' stonden er al.') : '');
    },
    terugzetten(x) { const p = x && x.naam ? x : Object.assign({ plek: this.plek }, this.P.backups.find(b => b.naam === this.keuze[0])); const l = this.plekken; this.ga('import'); this.plekken = l; this.bron = { plek: p.plek, naam: p.naam }; this.naam = this.wanneer(p.gemaakt); this.openen(); },
    async kaart(actie) { const r = await this.post('/backups', { actie }); if (r.ok) { this.s = Object.assign({}, this.s, { sdKaart: r.sdKaart }); this.open = null; } else this.fout = r.fout; },
    async kies(e) { const f = e.target.files && e.target.files[0]; if (!f) return; this.naam = f.name; this.vraagPin = false; this.pin = ''; try { if (f.size > 1500000) throw 0; this.bestand = JSON.parse(await f.text()); } catch (x) { this.bestand = null; this.fout = 'Dit is geen backup van RESS.'; return; } e.target.value = '';
      if (!this.bestand || this.bestand.ress !== 'instellingen') { this.fout = 'Dit is geen backup van RESS.'; return; }
      if (this.s.module && !this.s.module.backup) { this.zetKlaar({ naam: this.naam, bestand: this.bestand }); this.open = this.eerste ? null : 'module'; return; }   // openen kan pas met de toegangsmodule
      this.openen(); },
    async openen() {
      const p = this.vraagPin ? this.pin : ''; const r = await (this.bron ? this.post('/backups', Object.assign({ actie: 'openen', pincode: p }, this.bron)) : this.post('/importeren', { bestand: this.bestand, pincode: p }));
      if (r.ok) { this.over = r; this.metPin = !!p; } else { if (r.code === 'pincode') this.vraagPin = true; this.fout = !r.fout ? '' : r.over ? r.fout + ' Nog ' + r.over + ' pogingen, daarna 15 minuten wachten.' : r.fout; this.pin = ''; }
    },
    async haalGeschiedenis() { const r = await this.post('/backups', { actie: 'geschiedenisTerug' }); if (!r.ok) { this.fout = r.fout; return; } this.later('ress-geschiedenis', '0'); this.klaar = r.kwartieren || r.dagen ? 'Teruggehaald: ' + r.kwartieren + ' kwartieren en ' + r.dagen + ' dagen.' : 'Er ontbreekt niets op de Cerbo.'; },
    async overnemen() { const eerst = this.eerste, r = await this.post('/overnemen', { token: this.over.token, metAccount: this.metAccount }); if (r.ok) { if (eerst) this.later('ress-geschiedenis', '1');   // vraag na het inloggen
      this.klaar = 'Geïmporteerd: ' + r.aantal + ' instellingen gewijzigd.'; setTimeout(() => this.herlaad(), 2500); } else { this.fout = r.fout; this.over = null; this.naam = ''; this.bron = null; } }
  }
};
</script>

<style>
.rb-dek { position: fixed; inset: 0; z-index: 2300; background: rgba(0,0,0,.6); overflow: auto; display: flex; padding: 16px; color: #eceff3; font-size: 15px; line-height: 1.4; }
.rb-dek.vast { top: var(--v-layout-top, 48px); left: var(--v-layout-left, 0px); z-index: 850; background: rgb(var(--v-theme-background)); }
.rb-in { margin: auto; width: 1080px; max-width: 100%; }
.rb-balk { margin-bottom: 14px; background: #3a2f12; border: 1px solid #e0a52e; border-radius: 6px; padding: 12px 16px; } .rb-balk b { color: #ffcf66; }
.rb { background: #242a31; border: 1px solid #46505a; border-radius: 8px; margin: 0 auto; width: fit-content; max-width: 100%; min-width: min(560px, 100%); }
.rb h1 { font-size: 20px; font-weight: 500; margin: 0; padding: 16px 20px; border-bottom: 1px solid #39414a; line-height: 1.3; } .rb h2 { font-size: 16px; font-weight: 600; margin: 0 0 14px; line-height: 1.3; } .rb p { margin: 8px 0; } .rb p + h2, .rb .rb-m + h2 { margin-top: 18px; }
.rb-stap { display: flex; gap: 8px; padding: 12px 20px; border-bottom: 1px solid #39414a; flex-wrap: wrap; } .rb-stap span { padding: 5px 13px; border-radius: 16px; border: 1px solid #4a535d; color: #9aa4ae; } .rb-stap .nu { background: #1e88e5; border-color: #1e88e5; color: #fff; } .rb-stap .af { border-color: #66bb6a; color: #8fd694; }
.rb-een { padding: 18px 20px; max-width: 620px; } .rb-k { display: grid; grid-template-columns: 1fr 1fr; } .rb-k > div { padding: 16px 20px; min-width: 0; } .rb-k > div + div { border-left: 1px solid #39414a; }
.rb-v { position: relative; display: block; margin: 16px 0 0; } .rb-v > span { position: absolute; top: -9px; left: 10px; background: #242a31; padding: 0 5px; font-size: 12.5px; color: #b8c0c9; max-width: calc(100% - 20px); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rb select, .rb input[type=number], .rb input[type=text], .rb input[type=password] { width: 100%; height: 44px; background: #242a31; color: #eceff3; border: 1px solid #6b747e; border-radius: 4px; padding: 0 12px; font-size: 16px; } .rb select { appearance: auto; }
.rb :focus-visible { outline: 2px solid #42a5f5; outline-offset: 1px; }
.rb-r { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; } .rb-c { display: flex; gap: 10px; align-items: center; margin: 16px 0 12px; cursor: pointer; } .rb-c input { width: 18px; height: 18px; flex: none; }
.rb table { width: 100%; border-collapse: collapse; } .rb td, .rb th { padding: 8px 4px; border-bottom: 1px solid #39414a; vertical-align: top; text-align: left; } .rb td:not(:first-child), .rb th:not(:first-child) { text-align: right; } .rb td:last-child { font-weight: 600; } .rb table:not(.drie) td:last-child { white-space: nowrap; font-size: 17px; } .rb .drie td:last-child { color: #8fd694; } .rb td small { display: block; color: #9aa4ae; font-size: 12.5px; } .rb th { color: #9aa4ae; font-weight: 500; font-size: 13px; }
.rb-lijst { max-height: 45vh; overflow: auto; border-bottom: 1px solid #39414a; } .rb-lijst td { overflow-wrap: anywhere; } .rb-lijst td:first-child { min-width: 110px; } .rb-lijst td + td { padding-left: 10px; }
.rb-lijst th { position: sticky; top: 0; background: #242a31; }
.rb-m { margin: 12px 0; padding: 9px 12px; border-radius: 5px; background: #3a2f12; border-left: 3px solid #e0a52e; } .rb-m.i { background: #1c2c3c; border-color: #1e88e5; } .rb-m.g { background: #1d3324; border-color: #66bb6a; }
.rb .grijs { color: #9aa4ae; font-size: 13.5px; } .rb pre { background: #14171b; border: 1px solid #39414a; border-radius: 5px; padding: 10px 12px; white-space: pre-wrap; word-break: break-all; font-size: 13px; user-select: all; }
.rb-kn { display: flex; gap: 10px; flex-wrap: wrap; margin: 16px 0 6px; } .rb-voet { display: flex; justify-content: space-between; gap: 12px; padding: 14px 20px; border-top: 1px solid #39414a; flex-wrap: wrap; } .rb-voet span { display: flex; gap: 10px; flex-wrap: wrap; }
.rb button { border: 1px solid transparent; border-radius: 4px; min-height: 44px; padding: 0 22px; font-size: 16px; color: #fff; background: #1e88e5; cursor: pointer; } .rb button.w { background: none; border-color: #cfd6dd; color: #eceff3; } .rb button.r { background: #c62828; } .rb button.klein { min-height: 34px; font-size: 14px; padding: 0 14px; } .rb button:disabled { background: #39414a; color: #7d8791; border-color: #39414a; cursor: default; }
.rb-kn.k button { min-height: 40px; padding: 0 16px; font-size: 15px; } .rb-kop { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; margin-top: 22px; } .rb-kop h2 { margin: 0; } .rb-kop span { color: #9aa4ae; font-size: 14px; }
.rb-plek, .rb-bu { display: flex; gap: 12px; align-items: center; cursor: pointer; } .rb-plek { border: 1px solid #46505a; border-radius: 5px; padding: 10px 12px; margin: 0 0 8px; } .rb-plek.aan { border-color: #1e88e5; background: #1c2c3c; } .rb-plek.dicht { opacity: .55; cursor: default; }
.rb-plek input, .rb-bu input { width: 18px; height: 18px; flex: none; } .rb-plek b, .rb-bu b, .rb-kies b { display: block; font-weight: 400; } .rb small { color: #9aa4ae; font-size: 13px; } .rb-bu { padding: 10px 8px; border-bottom: 1px solid #39414a; }
.rb button.rb-kies { display: block; width: 100%; height: auto; padding: 8px 12px; margin: 0 0 8px; text-align: left; background: none; border-color: #46505a; font-size: 15px; }
.rb-best { display: inline-flex; margin: 8px 0; cursor: pointer; } .rb-best input { position: absolute; opacity: 0; width: 1px; height: 1px; } .rb-best span { border: 1px solid #cfd6dd; border-radius: 4px; padding: 10px 20px; word-break: break-all; } .rb-best input:focus-visible + span { outline: 2px solid #42a5f5; }
body.ress-begin .v-navigation-drawer a.v-list-item:not([href$="instellingen"]) { opacity: .35; pointer-events: none; }
@media (max-width: 760px) { .rb-dek { padding: 8px; } .rb-k { grid-template-columns: 1fr; } .rb-k > div + div { border-left: 0; border-top: 1px solid #39414a; } .rb { min-width: 100%; } }
</style>
