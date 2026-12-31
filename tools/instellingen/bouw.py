#!/usr/bin/env python3
"""Uitklapbare onderdelen bij Instellingen (build 78): zet het widget vakken.vue op de pagina en verdeelt de templates van kolom 3, 5, 6 en 7 in onderdelen (data-vak).
  python3 tools/instellingen/bouw.py   (als eerste van de vaste volgorde, voor tools/laadtimer/bouw.py)
Kolom 2 (herstellen), 4 (wekelijks vol laden), 8 en 9 hebben hun data-vak in hun eigen bronbestand. Opnieuw draaien mag: een template die al is aangepast blijft zoals hij is."""
import glob, json, os
HIER = os.path.dirname(os.path.abspath(__file__)); MAP = os.path.join(HIER, "..", "..", "flows", "aangepast")
P = {b: glob.glob(os.path.join(MAP, b + "*.json"))[0] for b in ("4.0", "5.0")}
RUW = {b: open(p, encoding="utf-8").read() for b, p in P.items()}; D = {b: json.loads(t) for b, t in RUW.items()}
N = {n["id"]: n for l in D.values() for n in l}

def zet(id, regels, klaar, veld="format"):
    t = N[id][veld]
    if klaar in t: return
    for a, b in regels:
        assert t.count(a) == 1, (id, t.count(a), a)
        t = t.replace(a, b)
    N[id][veld] = t

# ---- 3. Locatie en VRM: twee onderdelen met samen een Opslaan; de GX-limieten staan weer in kolom 4 ----
t = N["4e8b2d6a1f9c7053"]["format"]
if "data-vak" not in t:
    a, b = t.index("    <!-- Vervolg van kolom 4"), t.index("  </div>\n</template>"); t = t[:a] + t[b:]
    a, b = t.index("  mounted() {\n    this.verplaats();"), t.index("  methods: {"); t = t[:a] + t[b:]
    a, b = t.index("    // Zet de laatste velden van formulier 4"), t.index("    zoekAdres() {"); t = t[:a] + t[b:]
    t = "".join(r for r in t.splitlines(True) if ".ess-vervolg" not in r); N["4e8b2d6a1f9c7053"]["format"] = t
zet("4e8b2d6a1f9c7053", [
    ('    <div class="sectie" style="margin-top:0;">VRM</div>\n', '    <div class="deel" data-vak="vrm" data-vak-titel="VRM" :data-vak-vuil="vuilVrm" data-vak-let="false">\n'),
    ('\n    <div class="sectie" style="margin-top:14px;">Locatie</div>\n', '    </div>\n\n    <div class="deel" data-vak="locatie" data-vak-titel="Locatie" :data-vak-vuil="vuilLoc" data-vak-let="false">\n'),
    ("""    <div class="rij knoppen">
      <v-btn size="small" color="primary" :loading="zoeken" @click="zoekAdres" prepend-icon="mdi-map-search">Zoek GPS-locatie</v-btn>
      <v-btn color="success" :loading="opslaan" :disabled="!gevuld" @click="slaOp" prepend-icon="mdi-content-save" style="margin-left:auto;">Opslaan</v-btn>
    </div>
""", """    <div><v-btn size="small" color="primary" :loading="zoeken" @click="zoekAdres" prepend-icon="mdi-map-search">Zoek GPS-locatie</v-btn></div>
"""),
    ("<b>{{ tz || 'onbekend' }}</b></div>\n", """<b>{{ tz || 'onbekend' }}</b></div>
    </div>
    <div class="nrdb-ui-form-actions" data-vak-bij="vrm,locatie">
      <v-btn color="primary" size="large" variant="flat" :loading="opslaan" :disabled="!gevuld" @click="slaOp">Opslaan</v-btn>
      <v-btn size="large" variant="outlined" :disabled="!gevuld || opslaan" @click="annuleer">Annuleren</v-btn>
    </div>
"""),
    ("  watch: {\n", """  computed: {
    vuilVrm() { return !!this.bewaard && (this.token !== '' || String(this.siteId) !== this.bewaard.siteId); },
    vuilLoc() { return !!this.bewaard && ['adres', 'lat', 'lng'].some(k => String(this[k]) !== this.bewaard[k]); }
  },
  watch: {
"""),
    ("        if (p.wisToken) this.token = '';\n", "        if (p.wisToken) this.token = '';\n        this.bewaard = { adres: String(this.adres), lat: String(this.lat), lng: String(this.lng), siteId: String(this.siteId) };\n"),
    ("zoeken: false, opslaan: false, gevuld: false }", "zoeken: false, opslaan: false, gevuld: false, bewaard: null }"),
    ("    slaOp() {\n", "    annuleer() { if (this.bewaard) Object.assign(this, this.bewaard); this.token = ''; this.gevonden = ''; this.melding = ''; },\n    slaOp() {\n"),
    (".ess-locvrm .hint {", ".ess-locvrm .deel { display: flex; flex-direction: column; gap: 14px; }\n.ess-locvrm .hint {"),
], "data-vak=")
N["6d0f2b4a8c1e3975"].update(group="db2_group_accu", order=3)   # ESS-modus: het widget zet hem bij de GX-limieten

# ---- 5. Toegang ----
zet("a7c1e5f90b3d2301", [
    ('    <div class="sub">Accounts, pincodes en Authenticator</div>\n', """    <div data-vak="toegang" data-vak-titel="Accounts, pincodes en Authenticator" :data-vak-let="geladen && (!geinstalleerd || !!fout || (!geenRecht && (moduleOud || !st.hoofd || !!st.openAanvragen || !!vergeten.length)))"
      :data-vak-stand="st.openAanvragen ? st.openAanvragen + (st.openAanvragen === 1 ? ' open aanvraag' : ' open aanvragen') : ''" data-vak-soort="let">
"""),
    ("    </template>\n\n    <!-- Accounts -->\n", "    </template>\n    </div>\n\n    <!-- Accounts -->\n"),
    # Module actueel, maar het QR-bestand ontbreekt (Robert, 30-12-2026: "Ja, voeg toe")
    ("""      <div v-if="!st.hoofd" class="uitleg let">""", """      <div v-if="!moduleOud && st.qrBeschikbaar === false" class="uitleg let">Op de Cerbo ontbreekt het bestand voor QR-codes. Een Authenticator koppelen kan nu alleen met de sleutel.</div>
      <div v-if="!moduleOud && st.qrBeschikbaar === false" class="rij"><v-btn color="primary" @click="qr">QR-bestand plaatsen</v-btn></div>
      <div v-if="!st.hoofd" class="uitleg let">"""),
    ("    module() { window.dispatchEvent(new CustomEvent('ress-open', { detail: 'module' })); },", "    module() { window.dispatchEvent(new CustomEvent('ress-open', { detail: 'module' })); },\n    qr() { window.dispatchEvent(new CustomEvent('ress-open', { detail: 'qr' })); },"),
], "data-vak=")

# ---- 6. API's: allebei tegelijk open mag ----
regels = [('    <div class="sub">Externe bronnen</div>\n\n', "")]
for k, naam, s, f, m in (("prijzen", "Stroomprijzen", "ps", "pr", "mp"), ("zon", "Zonvoorspelling", "zs", "zo", "mz")):
    regels.append((f"""    <div class="kop" @click="open = open === '{k}' ? '' : '{k}'">
      <v-icon size="small">{{{{ open === '{k}' ? 'mdi-chevron-down' : 'mdi-chevron-right' }}}}</v-icon>
      <span class="titel">{naam}</span>
      <span class="st" :class="{s}.soort">{{{{ {s}.tekst }}}}</span>
    </div>
    <div v-if="open === '{k}'" class="blok">
""", f"""    <div class="blok" data-vak="api.{k}" data-vak-titel="{naam}" :data-vak-stand="{s}.tekst" :data-vak-soort="{s}.soort" :data-vak-let="{s}.soort === 'let' || {s}.soort === 'fout' || !!{m}.fout" :data-vak-vuil="!!oud.{k} && JSON.stringify({f}) !== oud.{k}">
"""))
regels += [
    ("open: 'prijzen', toonP", "oud: { prijzen: '', zon: '' }, toonP"),
    ("      if (p.type === 'standaard') {\n", "      if (p.vul) this.$nextTick(() => { if (!p.deel || p.deel === 'prijzen') this.oud.prijzen = JSON.stringify(this.pr); if (!p.deel || p.deel === 'zon') this.oud.zon = JSON.stringify(this.zo); });\n      if (p.type === 'standaard') {\n"),
]
zet("a7c1e5f90b3d2304", regels, "data-vak=")

# ---- 7. Gegevens: Logboek bewaren hoort bij de SD-kaart, met een eigen Opslaan (Robert, 31-12-2026) ----
UITLOG = "In het logboek staat wat RESS plande en deed, elke minuut de metingen, en meldingen. Geen pincodes, sleutels of adres. Oudere dagen gaan vanzelf weg."
UITTERUG = "Ouder dan de termijn, of boven de maximale opslag: het oudste maandbestand wordt verwijderd."
UITCERBO = "Daarna gaat de oudste maand van de Cerbo af. Zit er een SD-kaart in, dan pas als die maand daarop staat. Bij Onbeperkt pas als de maximale opslag bereikt is."
UITKAART = "Voor alles op de kaart: geschiedenis, laadgrafieken en logboek. Daarna gaat de oudste maand eraf, bij Onbeperkt pas als de kaart bijna vol is (90%). Wat op de Cerbo wordt gewist, blijft hier staan. Backups van de instellingen wist RESS nooit."
# Logboek met de toetsen (Robert, 31-12-2026): links/rechts door de soorten, op/neer door de regels, Esc sluit. Alleen als het logboek open is, en nooit in een keuzelijst of invoerveld (Esc wel).
LOGTOETS = """    lbToets(e) {
      if (!this.lb.open || e.ctrlKey || e.altKey || e.metaKey) return;
      const veld = /^(SELECT|INPUT|TEXTAREA)$/.test((e.target && e.target.tagName) || ''), H = document.querySelector('.ess-lb');
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); this.lb.open = false; return; }
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      e.stopImmediatePropagation();   // de pagina eronder luistert niet mee
      if (veld || !H) return;
      e.preventDefault(); if (this.lb.bezig || !this.lb.dagen.length) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const F = this.lbFilters, i = F.findIndex(f => f.k === this.lb.filter) + (e.key === 'ArrowRight' ? 1 : -1); if (!F[i] || e.repeat) return;
        this.lb.filter = F[i].k; this.lb.max = 100; this.$nextTick(() => { const b = H.querySelectorAll('.lb-filter button')[i]; if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } });
        return;
      }
      const R = [...H.querySelectorAll('.lb-r')], nu = R.indexOf(document.activeElement), i = e.key === 'ArrowDown' ? nu + 1 : nu - 1;
      if (i >= R.length && this.lbLijst.length > this.lb.max) this.lb.max += 200;
      this.$nextTick(() => {
        const r = H.querySelectorAll('.lb-r')[i]; if (r) { r.focus({ preventScroll: true }); r.scrollIntoView({ block: 'nearest' }); }
        else if (i < 0) { const b = H.querySelector('.lb-filter .aan'); if (b) { b.focus({ preventScroll: true }); H.querySelector('.lb-in').scrollTop = 0; } }   // boven de eerste regel: terug naar de soorten
      });
    },
"""
zet("a7c1e5f90b3d2320", [
    ("    async lbOpen() {\n", LOGTOETS + "    async lbOpen() {\n"),
    ("  unmounted() { clearTimeout(this.sdKlok); },", "  mounted() { window.addEventListener('keydown', this.lbToets, true); },\n  unmounted() { clearTimeout(this.sdKlok); window.removeEventListener('keydown', this.lbToets, true); },"),
    (".ess-lb .lb-r.let {", ".ess-lb .lb-r:focus { outline: none; background: rgba(66,165,245,.16); }\n.ess-lb .lb-r.let {"),
    ('    <div class="sub">Statistieken en opslag</div>\n', '    <div class="deel" data-vak="geg.cerbo" data-vak-titel="Geschiedenis op de Cerbo" :data-vak-vuil="vuil(eigenCerbo)">\n'),
    (UITTERUG, UITCERBO),
    ('label="Terugkijken tot"', 'label="Bewaren op de Cerbo"'),
    ("{ t: 'Altijd', v: 0 }", "{ t: 'Onbeperkt', v: 0 }"),
    ("""      <div class="r klein"><span>Vrij op de Cerbo</span>""", """      <div class="r klein" v-if="s.bijnaVol"><span>Verwacht bijna vol</span><span>{{ volTekst(s.bijnaVol) }}</span></div>
      <div class="r klein"><span>Vrij op de Cerbo</span>"""),
    ("""        <div class="r klein" v-if="k.eigenMb !== null"><span>Gebruikt door RESS</span>""", """        <div class="r klein" v-if="k.bijnaVol && !k.reden"><span>Verwacht bijna vol</span><span>{{ volTekst(k.bijnaVol) }}</span></div>
        <div class="r klein" v-if="k.eigenMb !== null"><span>Gebruikt door RESS</span>"""),
    ("    mb(v) { return v === null", """    volTekst(x) { return x.soort === 'datum' ? new Date(x.maand + '-15T12:00:00').toLocaleDateString(this.s.taal || 'nl', { month: 'long', year: 'numeric' }) : { lang: 'over meer dan 20 jaar', termijn: 'niet binnen de termijn', nu: 'nu' }[x.soort] || 'nog niet bekend'; },
    mb(v) { return v === null"""),
    ("""    <div class="knoppen">
      <v-btn color="primary" :loading="bezig" :disabled="!gevuld" @click="slaOp(false)">Opslaan</v-btn>
    </div>
""", """    <div class="nrdb-ui-form-actions">
      <v-btn color="primary" size="large" variant="flat" :loading="bezig" :disabled="!gevuld" @click="slaOp(false)">Opslaan</v-btn>
      <v-btn size="large" variant="outlined" :disabled="!gevuld || bezig" @click="annuleer(eigenCerbo)">Annuleren</v-btn>
    </div>
"""),
    ("""    <div class="melding" :class="{ fout: isFout }" v-if="melding">{{ melding }}</div>

    <div class="kopje" data-veld="geg.sdkaart">SD-kaart</div>
""", """    <div class="melding" :class="{ fout: isFout }" v-if="melding && waar !== 'log'">{{ melding }}</div>
    </div>

    <div class="deel" data-veld="geg.sdkaart" data-vak="geg.kaart" data-vak-titel="SD-kaart en logboek" :data-vak-vuil="vuil(['logJaren'])" :data-vak-let="!!k && !!(k.probleem || k.reden)">
"""),
    ("""        <v-select data-veld="geg.logjaren" v-model="v.logJaren" :items="logJaren" item-title="t" item-value="v" label="Logboek bewaren" density="compact" variant="outlined" hide-details />
        <div class="uitleg">%s Bewaren met Opslaan.</div>
""" % UITLOG, """        <v-select data-veld="geg.logjaren" v-model="v.logJaren" :items="logJaren" item-title="t" item-value="v" label="Bewaren op de SD-kaart" density="compact" variant="outlined" hide-details />
        <div class="uitleg">%s</div>
        <div class="nrdb-ui-form-actions">
          <v-btn color="primary" size="large" variant="flat" :loading="bezig" :disabled="!gevuld || !vuil(['logJaren'])" @click="slaOp(false, true)">Opslaan</v-btn>
          <v-btn size="large" variant="outlined" :disabled="bezig || !vuil(['logJaren'])" @click="annuleer(['logJaren'])">Annuleren</v-btn>
        </div>
        <div class="bevestig" v-if="vraag && waar === 'log'"><div>{{ vraag }}</div><div class="knoppen"><v-btn color="error" @click="slaOp(true, true)">Ja</v-btn><v-btn variant="outlined" @click="vraag = ''">Nee</v-btn></div></div>
        <div class="melding" :class="{ fout: isFout }" v-if="melding && waar === 'log'">{{ melding }}</div>
""" % UITKAART),
    ('<div class="bevestig" v-if="vraag">', """<div class="bevestig" v-if="vraag && waar !== 'log'">"""),
    ("""
    <div class="kopje" data-veld="geg.vrm">Geschiedenis uit VRM ophalen</div>
""", """    </div>

    <div class="deel" data-veld="geg.vrm" data-vak="geg.vrm" data-vak-titel="Geschiedenis uit VRM ophalen">
"""),
    ("""
    <div class="kopje" data-veld="geg.export">Backup van de instellingen</div>
""", """    </div>

    <div class="deel" data-veld="geg.export" data-vak="geg.backup" data-vak-titel="Backup van de instellingen">
"""),
    ("""@click="popup('import')">Importeren</v-btn></div>\n""", """@click="popup('import')">Importeren</v-btn></div>\n    </div>\n"""),
    ("      bronnen: [", "      bewaard: null, waar: '', eigenCerbo: ['bron', 'terugMaanden', 'maxMB'],\n      bronnen: ["),
    # Wat hier nog niet bewaard is, blijft staan als er een nieuwe stand binnenkomt
    ("if (p.vul && p.instellingen) { this.v = Object.assign({ logJaren: 5 }, p.instellingen); this.gevuld = true; }", """if (p.vul && p.instellingen) {
          const nieuw = Object.assign({ logJaren: 5 }, p.instellingen), blijft = p.melding !== undefined ? (this.waar === 'log' ? this.eigenCerbo : ['logJaren']) : Object.keys(nieuw);
          for (const k of Object.keys(nieuw)) if (!this.vuil([k]) || !blijft.includes(k)) this.v[k] = nieuw[k];
          this.bewaard = nieuw; this.gevuld = true;
        }"""),
    ("    slaOp(bevestigd) {\n", """    vuil(K) { return !!this.bewaard && K.some(k => this.v[k] !== this.bewaard[k]); },
    annuleer(K) { for (const k of K) if (this.bewaard) this.v[k] = this.bewaard[k]; this.vraag = ''; this.melding = ''; },
    // Elk onderdeel bewaart alleen zijn eigen velden
    slaOp(bevestigd, log) {
      this.waar = log ? 'log' : 'cerbo'; const velden = Object.assign({}, this.bewaard || this.v); for (const k of log ? ['logJaren'] : this.eigenCerbo) velden[k] = this.v[k];
"""),
    ("velden: Object.assign({}, this.v), bevestigd", "velden, bevestigd"),
    (".ess-geg .rij {", ".ess-geg .deel { display: flex; flex-direction: column; gap: 12px; }\n.ess-geg .rij {"),
    (".ess-geg .kopje { font-weight: 700; font-size: 14px; margin-top: 6px; padding-top: 10px; border-top: 1px solid #2e3440; }\n", ""),
    # Ophalen uit VRM (Robert, 31-12-2026): een fout zonder tekst was onzichtbaar, en na afloop hoort de verste datum erbij. Geen pop-up.
    ('v-if="s.vrm && s.vrm.tekst" :class="{ fout: !!s.vrm.fout }">{{ s.vrm.fout || s.vrm.tekst }}</div>', 'v-if="s.vrm && (s.vrm.fout || s.vrm.tekst)" :class="{ fout: !!s.vrm.fout }"><div>{{ s.vrm.fout || s.vrm.tekst }}</div><div v-if="!s.vrm.fout && !s.vrm.bezig && s.oudste"><span>Gegevens vanaf</span> <span>{{ s.oudste }}</span></div></div>'),
], "data-vak=")

# Verwerk Gegevens: prognose van de Cerbo, en vragen voordat een kortere termijn op de kaart iets wist
zet("a7c1e5f90b3d2321", [
    ('    const vrm = global.get("stat_vrm_status") || {};\n', """    const vrm = global.get("stat_vrm_status") || {};
    // Wanneer is de maximale opslag bereikt? Gemeten groei per maand, vanaf een week metingen (build 78)
    const over = Number(si.maxMB) * 1048576 - totaal, duur = over / perMaand;
    const nuM = new Date().toLocaleDateString("sv-SE", { timeZone: TZ }).split("-").map(Number);
    const bijnaVol = kw < 672 ? { soort: "onbekend" } : over <= 0 ? { soort: "nu" } : verwacht !== null && verwacht <= Number(si.maxMB) * 1048576 ? { soort: "termijn" }
        : duur > 240 ? { soort: "lang" } : { soort: "datum", maand: new Date(Date.UTC(nuM[0], nuM[1] - 1 + Math.floor(duur), 1)).toISOString().slice(0, 7) };
"""),
    ('        type: "status", tz: TZ,', '        type: "status", bijnaVol, tz: TZ,'),
    ('    global.set("stat_instellingen", nieuw);\n', """    // Een kortere termijn op de SD-kaart: eerst vragen als daar iets door weggaat
    const K = kaart(), nuK = new Date().toLocaleDateString("sv-SE", { timeZone: TZ }).slice(0, 7);
    if (!p.bevestigd && K && K.oudste && nieuw.logJaren > 0 && (Number(si.logJaren) === 0 || nieuw.logJaren < Number(si.logJaren)) && K.oudste < `${Number(nuK.slice(0, 4)) - nieuw.logJaren}${nuK.slice(4)}`)
        return [{ payload: { type: "bevestig", tekst: "Hiermee worden oudere gegevens verwijderd. Doorgaan?" } }, null, null];
    global.set("stat_instellingen", nieuw);
"""),
], "bijnaVol", "func")

# ---- Rekenvelden: geen gelijke knophoogte meer (Robert, 31-12-2026: "gewoon er direct onder"), kopje Laadpaal laden in de nacht is nu de kop van een onderdeel ----
t = N["a7c1e5f90b3d2213"]["format"]
if "lijnUit" in t:
    a, b = t.index("    // Opslaan/Annuleren van alle formulieren op dezelfde hoogte"), t.index("  }\n};\n</script>")
    t = t[:a].rstrip().rstrip(",") + "\n" + t[b:]
    a, b = t.index("          let kop = doos.querySelector('.ess-af-kop');"), t.index("          const a = this.vak(net, 'a',"); t = t[:a] + t[b:]
    for x, y in (("      this.lijnUit();\n", ""), ("  // Alle formulieren: Opslaan/Annuleren op dezelfde hoogte (de laagste).\n", ""), ("""  // Kolom 1: Grid setpoint naast laden/ontladen dag/nacht max, kopje "Laadpaal laden in de nacht",""", "  // Kolom 1: Grid setpoint naast laden/ontladen dag/nacht max,"), ("rekenvelden (alleen-lezen) en uitlijning", "rekenvelden (alleen-lezen)")):
        assert t.count(x) == 1, x
        t = t.replace(x, y)
    N["a7c1e5f90b3d2213"]["format"] = t
t = N["a7c1e5f90b3d2211"]["format"]
N["a7c1e5f90b3d2211"]["format"] = "".join(r for r in t.splitlines(True) if ".ess-af-vul" not in r and ".ess-vervolg" not in r and ".ess-af-kop" not in r)

# ---- Wachtscherm: velden in een dicht onderdeel tellen mee; kaarten zo hoog als hun inhoud ----
OUD = N["c699a41c7d7d1d5b"]["format"]; a, z = OUD.index("    zijnAlleVeldenGetoond() {"), OUD.index("    startDomControle() {")
zet("c699a41c7d7d1d5b", [
    # Klaar = elk van de drie formulieren heeft waarden en elke eigen kolom meldt data-geladen="true"
    (OUD[a:z], """    zijnAlleVeldenGetoond() {
      const F = ['dessMinSocPct', 'accuKostenPerKwh', 'laadDoelSocPct'].map(k => document.querySelector('.nrdb-ui-form [data-form="form-row-' + k + '"] input'));
      return F.every(i => i && String(i.value).trim() !== '') && Array.from(document.querySelectorAll('[data-geladen]')).every(e => e.dataset.geladen === 'true');
    },
"""),
    ("      this.noodTimer = setTimeout(() => this.sluitDirect(), 9000);\n", """      this.traag = false;
      this.noodTimer = setTimeout(() => { this.traag = true; }, 12000);   // nog niet alles binnen: zeggen, en blijven wachten
"""),
    ("this.sluitenGestart = false; },", "this.sluitenGestart = false; this.traag = false; },"),
    ("openStartTs: 0,", "traag: false, openStartTs: 0,"),
    # 'niet zichtbaar' hoort bij een andere pagina (het bewaarde bericht, of een tweede scherm): bij het verlaten van Instellingen verdwijnt deze melding vanzelf
    ("      if (!p.zichtbaar) { this.sluitDirect(); return; }\n", "      if (!p.zichtbaar || (p.dataGereed && !this.tonen)) return;\n"),
    ('<div v-if="tonen" @click="sluitDirect()" ', '<div v-if="tonen" '),
    ('<div style="font-size:14px;font-weight:500;opacity:0.94;">{{ tekst }}</div>', """<div style="font-size:14px;font-weight:500;opacity:0.94;">{{ tekst }}</div>
        <div v-if="traag" role="alert" style="margin-top:14px;font-size:13px;line-height:1.45;">
          <div>De Cerbo antwoordt nog niet. RESS wacht nog.</div>
          <div style="display:flex;gap:10px;justify-content:center;margin-top:14px;">
            <button data-kijk type="button" style="background:#1e88e5;color:#fff;border-radius:6px;padding:9px 14px;font-weight:600;" @click="herlaad">Opnieuw laden</button>
            <button data-kijk type="button" style="border:1px solid rgba(255,255,255,.35);border-radius:6px;padding:9px 14px;" @click="sluitDirect()">Sluiten</button>
          </div>
        </div>"""),
    ("    sluitDirect() {", "    herlaad() { window.location.reload(); },\n    sluitDirect() {"),
    ("      const maxH = Math.max(...cards.map(c => c.getBoundingClientRect().height));\n      if (maxH > 100) {\n        cards.forEach(c => { c.style.minHeight = Math.ceil(maxH) + 'px'; });\n      }\n", ""),
    ("      if (window.innerWidth < 960) return;\n", "")], "data-geladen")
for id, a, v in (("4e8b2d6a1f9c7053", 'class="ess-locvrm"', "gevuld"), ("a7c1e5f90b3d2304", 'class="ess-apis"', "gevuld"), ("a7c1e5f90b3d2320", 'class="ess-geg"', "gevuld"), ("a7c1e5f90b3d2301", 'class="ress-tg"', "geladen")):
    zet(id, [("<div " + a, f'<div :data-geladen="{v}" ' + a)], "data-geladen=")

# ---- Toetsen van het zijmenu (Robert, 31-12-2026): menu en vergrendelen pas als de tweede druk minstens 0,5 s wordt vastgehouden; niets doen als het logboek open is ----
t = N["b50a000000000001"]["format"]
if "HOUD_MS" not in t:
    a, z = t.index("      if (e.key === 'ArrowRight' && !open) {\n"), t.index("      if (open) {\n        const lijst = items();")
    t = t[:a] + """      // Links en rechts: de eerste druk en elke korte druk bladeren gewoon. Pas een tweede druk (binnen 0,6 s na de vorige) die HOUD_MS wordt vastgehouden opent of sluit het menu, of vergrendelt.
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        if (e.repeat) { stop(e); return; }   // vasthouden bladert niet door en telt niet als nieuwe druk
        const nu = Date.now(), tweede = this.vorige && this.vorige.key === e.key && nu - this.vorige.ts < 600;
        this.los(); this.vorige = { key: e.key, ts: nu };
        if (tweede && (e.key === 'ArrowLeft' || !open)) this.houd = setTimeout(() => {
          this.houd = null; this.vorige = null; if (menuOpen() !== open) return;
          if (e.key === 'ArrowRight') { window.dispatchEvent(new CustomEvent('ress-vergrendel')); return; }
          if (!open) { this.sel = Math.max(0, items().findIndex(el => el.classList.contains('v-list-item--active'))); setTimeout(markeer, 250); }
          else items().forEach(el => el.classList.remove('ess-menu-sel'));
          wissel();
        }, HOUD_MS);
        if (open) stop(e);
        return;
      }
""" + t[z:]
    for x, y in [
        ("    this.laatsteRechts = 0;\n", ""), ("    this.laatsteLinks = 0;\n", "    const HOUD_MS = 500;\n    this.vorige = null; this.houd = null; this.los = () => { clearTimeout(this.houd); this.houd = null; };\n"),
        ("    // - 2x snel pijltje links: zijmenu openen of sluiten\n", "    // - 2x pijltje links, de tweede keer vasthouden: zijmenu openen of sluiten\n"),
        ("    // - 2x snel pijltje rechts: vergrendelen", "    // - 2x pijltje rechts, de tweede keer vasthouden: vergrendelen"),
        ("      if (e.ctrlKey || e.altKey", "      if (!e.repeat) this.los();   // een andere toets breekt het vasthouden af\n      if (e.ctrlKey || e.altKey"),
        ("        if (e.key === 'ArrowRight') { stop(e); return; }\n", ""),
        ("      if (document.querySelector('.v-overlay--active .v-dialog,", "      if ([...document.querySelectorAll('.ess-lb')].some(x => x.getClientRects().length)) return;   // het logboek heeft eigen toetsen\n      if (document.querySelector('.v-overlay--active .v-dialog,"),
        ("    window.addEventListener('keydown', this.toets, true);\n", "    window.addEventListener('keydown', this.toets, true); window.addEventListener('keyup', this.los, true); window.addEventListener('blur', this.los); window.addEventListener('pointerdown', this.los, true);\n"),
        ("unmounted() { window.removeEventListener('keydown', this.toets, true); }", "unmounted() { this.los(); window.removeEventListener('keydown', this.toets, true); window.removeEventListener('keyup', this.los, true); window.removeEventListener('blur', this.los); window.removeEventListener('pointerdown', this.los, true); }")]:
        assert t.count(x) == 1, (t.count(x), x); t = t.replace(x, y)
    N["b50a000000000001"]["format"] = t

# ---- Handleiding: een plek in een dicht onderdeel gaat eerst open ----
zet("b50a000000000002", [("        let els = op ? this.zichtbaar(doel) : [];\n", """        if (op && pagina === 'instellingen') document.querySelectorAll(doel).forEach(e => { if (e.closest('[data-vak-dicht]')) window.dispatchEvent(new CustomEvent('ress-vak-open', { detail: e })); });
        let els = op ? this.zichtbaar(doel) : [];
""")], "ress-vak-open")

# ---- Vertaaltabel ----
RIJEN = [
    ["De Cerbo antwoordt nog niet. RESS wacht nog.", "The Cerbo is not answering yet. RESS is still waiting.", "Der Cerbo antwortet noch nicht. RESS wartet noch.", "Le Cerbo ne répond pas encore. RESS attend encore.", "El Cerbo aún no responde. RESS sigue esperando."],
    ["Opnieuw laden", "Reload", "Neu laden", "Recharger", "Volver a cargar"],
    ["SoC en tijden", "SoC and times", "SoC und Zeiten", "SoC et horaires", "SoC y horarios"],
    ["Vermogens", "Power levels", "Leistungen", "Puissances", "Potencias"],
    ["Kosten en opslagen", "Costs and surcharges", "Kosten und Aufschläge", "Coûts et majorations", "Costes y recargos"],
    ["Formules", "Formulas", "Formeln", "Formules", "Fórmulas"],
    ["Laden en accu", "Charging and battery", "Laden und Batterie", "Charge et batterie", "Carga y batería"],
    ["Wachtstand en veiligheid", "Standby and safety", "Wartemodus und Sicherheit", "Veille et sécurité", "Espera y seguridad"],
    ["Handmatige stand", "Manual mode", "Manueller Modus", "Mode manuel", "Modo manual"],
    ["Geschiedenis op de Cerbo", "History on the Cerbo", "Verlauf auf dem Cerbo", "Historique sur le Cerbo", "Historial en el Cerbo"],
    ["SD-kaart en logboek", "SD card and logbook", "SD-Karte und Logbuch", "Carte SD et journal", "Tarjeta SD y registro"],
    ["Apparaten", "Devices", "Geräte", "Appareils", "Dispositivos"],
    ["niet bewaard", "not saved", "nicht gespeichert", "non enregistré", "sin guardar"],
    ["Bewaren op de Cerbo", "Keep on the Cerbo", "Aufbewahren auf dem Cerbo", "Conserver sur le Cerbo", "Conservar en el Cerbo"],
    ["Bewaren op de SD-kaart", "Keep on the SD card", "Aufbewahren auf der SD-Karte", "Conserver sur la carte SD", "Conservar en la tarjeta SD"],
    [UITCERBO, "After that, the oldest month is removed from the Cerbo. If there is an SD card, only once that month is on it. With Unlimited, only when the maximum storage is reached.",
     "Danach wird der älteste Monat vom Cerbo gelöscht. Mit SD-Karte erst, wenn dieser Monat darauf steht. Bei Unbegrenzt erst, wenn der maximale Speicher erreicht ist.",
     "Ensuite, le mois le plus ancien est supprimé du Cerbo. Avec une carte SD, seulement une fois que ce mois s'y trouve. Avec Illimité, seulement lorsque le stockage maximal est atteint.",
     "Después se elimina del Cerbo el mes más antiguo. Con una tarjeta SD, solo cuando ese mes ya está en ella. Con Ilimitado, solo cuando se alcanza el almacenamiento máximo."],
    [UITKAART, "For everything on the card: history, charging graphs and logbook. After that, the oldest month is removed; with Unlimited only when the card is almost full (90%). What is deleted on the Cerbo stays here. RESS never deletes backups of the settings.",
     "Für alles auf der Karte: Verlauf, Ladekurven und Logbuch. Danach wird der älteste Monat gelöscht, bei Unbegrenzt erst, wenn die Karte fast voll ist (90%). Was auf dem Cerbo gelöscht wird, bleibt hier erhalten. Backups der Einstellungen löscht RESS nie.",
     "Pour tout ce qui est sur la carte : historique, graphiques de charge et journal. Ensuite, le mois le plus ancien est supprimé ; avec Illimité, seulement lorsque la carte est presque pleine (90%). Ce qui est supprimé sur le Cerbo reste ici. RESS ne supprime jamais les sauvegardes des paramètres.",
     "Para todo lo que hay en la tarjeta: historial, gráficos de carga y registro. Después se elimina el mes más antiguo; con Ilimitado, solo cuando la tarjeta está casi llena (90%). Lo que se borra en el Cerbo permanece aquí. RESS nunca borra las copias de los ajustes."],
    ["Verwacht bijna vol", "Expected to be almost full", "Voraussichtlich fast voll", "Presque plein (prévision)", "Casi llena (previsión)"],
    ["over meer dan 20 jaar", "in more than 20 years", "in mehr als 20 Jahren", "dans plus de 20 ans", "dentro de más de 20 años"],
    ["niet binnen de termijn", "not within the period", "nicht innerhalb der Frist", "pas pendant la durée choisie", "no dentro del plazo"],
    ["nog niet bekend", "not known yet", "noch nicht bekannt", "pas encore connu", "aún no se sabe"],
    ["nu", "now", "jetzt", "maintenant", "ahora"],
    ["VRM weigert de token ({n}). Controleer de token in kolom 3.", "VRM refuses the token ({n}). Check the token in column 3.", "VRM lehnt den Token ab ({n}). Prüfe den Token in Spalte 3.", "VRM refuse le jeton ({n}). Vérifiez le jeton dans la colonne 3.", "VRM rechaza el token ({n}). Comprueba el token en la columna 3."],
    ["Gegevens vanaf", "Data from", "Daten ab", "Données depuis le", "Datos desde el"],
    ["nog invullen", "to fill in", "noch ausfüllen", "à remplir", "por rellenar"],
]
f = N["633108476cf52e8b"]["func"].split("\n"); rij = lambda r: "    " + json.dumps(r, ensure_ascii=False) + ","; heeft = lambda w: next((i for i, l in enumerate(f) if l.startswith('    ["' + w)), None)
f = [l for l in f if not l.startswith(('    ["' + UITLOG[:60], '    ["' + UITTERUG[:60]))]
# Alleen de tabel met schermteksten telt: wat bij WOORDEN staat, gaat niet naar het scherm
top = next(i for i, l in enumerate(f) if l.startswith("const TABEL")); eind = next(i for i, l in enumerate(f) if l.startswith("const WOORDEN"))
staat = {l.split('", "')[0] for l in f[top:eind]}
V = json.load(open(os.path.join(HIER, "vertalingen.json"), encoding="utf-8")); eerste = lambda r: rij(r).split('", "')[0]; nieuw = lambda l, al: [rij(r) for r in l if eerste(r) not in al]
alles = {l.split('", "')[0] for l in f}
f[eind + 1:eind + 1] = nieuw(V["woorden"], alles)   # teksten die de functies zelf vertalen (tr): losse woorden mogen niet midden in schermteksten vervangen worden
f[top + 1:top + 1] = nieuw(RIJEN + V["scherm"], staat)
N["633108476cf52e8b"]["func"] = "\n".join(f)

# ---- het widget ----
D["4.0"] = [n for n in D["4.0"] if n["id"] != "b78c000000000001"]
stijl = N["a7c1e5f90b3d2213"]
D["4.0"].append(dict(stijl, id="b78c000000000001", name="Instellingen: uitklapbare onderdelen", format=open(os.path.join(HIER, "vakken.vue"), encoding="utf-8").read(), y=stijl["y"] + 40, wires=[]))
for b, p in P.items(): open(p, "w", encoding="utf-8").write(json.dumps(D[b], indent=4, ensure_ascii=False) + ("\n" if RUW[b].endswith("\n") else ""))
print("Instellingen: onderdelen uitklapbaar (4.0 en 5.0)")
