<template>
  <div class="esp" :data-geladen="!!s">
    <div class="esp-uit">Een extern apparaat, zoals een ESP32, vertelt RESS zelf wat het kan tonen. Wat het meldt, stuurt niets aan.</div>
    <template v-if="s">
      <div data-vak="esp.apparaten" data-vak-titel="Apparaten" :data-vak-let="s.apparaten.some(a => a.online === false || letOp(a))">
      <div v-if="melding" :class="['esp-let', melding.fout ? 'fout' : 'goed']">{{ melding.tekst }}</div>
      <div v-for="a in s.apparaten" :key="a.id" class="esp-kaart">
        <button type="button" class="esp-kop esp-open" @click="uit[a.id] = !uit[a.id]"><b>{{ a.naam }}</b><span :class="['esp-st', kleur(a.online === null ? null : a.online && (a.vers || !a.ts) && !a.leeg && !letOp(a))]">{{ a.online === null ? 'nog niets ontvangen' : a.viaWeg ? 'tussenschakel offline' : !a.online ? 'offline' : a.ts && !a.vers ? 'verouderd' : a.leeg ? 'geen waarden' : letOp(a) ? 'let op' : 'online' }}</span></button>
        <div class="esp-uit">{{ a.merk }}<template v-if="a.firmware">{{ a.merk ? ' · ' : '' }}{{ a.firmware }}</template></div>
        <div v-if="a.teNieuw" class="esp-let">Dit apparaat vraagt een nieuwere versie van RESS.</div>
        <template v-for="g in groepen(a)" :key="g.naam"><div v-if="uit[a.id] && g.naam" class="esp-groep">{{ g.naam }}</div>
          <div v-for="v in g.velden" :key="v.id" class="esp-rij laag"><span>{{ v.naam }}</span><b :class="{ dim: v.tekst === null || !a.vers, letop: v.let && a.vers }">{{ v.tekst === null ? 'onbekend' : v.tekst }}</b></div></template>
        <div class="esp-voet"><span>{{ a.tijd ? 'Gemeten op ' + a.tijd : 'Nog geen meting' }}</span><button type="button" class="esp-link" @click="uit[a.id] = !uit[a.id]">{{ uit[a.id] ? 'Minder tonen' : 'Alles tonen' }}</button></div>
        <div v-if="uit[a.id]" class="esp-voet"><button type="button" class="esp-link" @click="vraag = { soort: 'naam', id: a.id, naam: a.naam }">Naam wijzigen</button><button type="button" class="esp-link rood" @click="vraag = { soort: 'weg', id: a.id, naam: a.naam }">Ontkoppelen</button></div>
      </div>
      <div class="esp-kaart stippel">
        <div class="esp-kop"><b>Apparaat koppelen</b></div>
        <div v-if="!s.nieuw.length" class="esp-uit" style="margin:0">Geen nieuw apparaat gevonden. Sluit het aan en verbind het met de Cerbo, dan verschijnt het hier vanzelf.</div>
        <div v-for="n in s.nieuw" :key="n.id" class="esp-rij"><span>{{ n.naam }}<small>{{ n.teNieuw ? 'vraagt een nieuwere versie van RESS' : (n.merk || n.id) + ' · ' + n.aantal + ' waarden' }}</small></span><button v-if="!n.teNieuw" type="button" class="esp-knop" @click="melding = null; send({ payload: { actie: 'koppel', id: n.id } })">Koppelen</button></div>
      </div>
      </div>
      <div data-vak="esp.auto" data-vak-titel="Accustand van de auto (OBD2)" :data-vak-vuil="vuil" :data-vak-let="!!s.auto.sleutel && (s.auto.online === false || !!s.auto.nieuw)">
        <div class="esp-kop"><span>Dongle</span><span :class="['esp-st', kleur(s.auto.sleutel ? s.auto.online : 'uit')]">{{ !s.auto.sleutel ? 'niet ingesteld' : s.auto.online === null ? 'nog niets ontvangen' : s.auto.online ? 'online' : 'offline' }}</span></div>
        <div class="esp-uit">RESS gebruikt de accustand voor Slim laden. Dongles koppel je bij Laadpaal, in het autoprofiel.</div>
        <div v-if="!s.auto.kan" class="esp-let">Hiervoor is toegangsmodule 1.5.0 of nieuwer nodig, zie kolom 5.</div>
        <template v-else>
          <div class="esp-rij"><span>Lezersleutel<small>{{ s.auto.sleutel ? 'gemaakt op ' + s.auto.gemaakt : 'nog geen sleutel' }}</small></span><button type="button" class="esp-knop" @click="maak">{{ s.auto.sleutel ? 'Nieuwe sleutel' : 'Sleutel maken' }}</button></div>
          <div v-for="a in s.auto.autos" :key="a.naam" class="esp-rij"><span>{{ a.naam }}<small>{{ a.tijd ? 'gemeten op ' + a.tijd : 'nog geen meting' }}</small></span><b>{{ a.soc === null ? '-' : a.soc + '%' }}</b></div>
          <div v-if="s.auto.nieuw" class="esp-let">Er is een nieuwe dongle gemeld. Koppel hem bij Laadpaal.</div>
          <label class="esp-rij"><span>Meting geldig<small>daarna vul je de accustand zelf in</small></span><span class="esp-in"><input type="number" min="1" max="48" step="1" v-model="f.geldigUur" @input="vuil = true"> uur</span></label>
          <div class="esp-onder"><button type="button" :disabled="!vuil" @click="opslaan">Opslaan</button></div>
        </template>
      </div>
    </template>
    <v-dialog :model-value="!!vraag" max-width="420" @update:model-value="vraag = null">
      <v-card v-if="vraag" class="esp-dlg"><v-card-title>{{ vraag.soort === 'weg' ? 'Apparaat ontkoppelen?' : 'Naam wijzigen' }}</v-card-title>
        <v-card-text><p v-if="vraag.soort === 'weg'">RESS toont daarna geen waarden meer van {{ vraag.naam }}. Je kunt het altijd opnieuw koppelen.</p><input v-else class="esp-naam" maxlength="40" v-model="vraag.naam"></v-card-text>
        <v-card-actions><v-spacer></v-spacer><v-btn variant="text" @click="vraag = null">Annuleren</v-btn><v-btn variant="flat" color="warning" @click="doe">{{ vraag.soort === 'weg' ? 'Ontkoppelen' : 'Opslaan' }}</v-btn></v-card-actions>
      </v-card>
    </v-dialog>
    <v-dialog v-model="open" max-width="460" :persistent="!!sleutel">
      <v-card class="esp-dlg"><v-card-title>{{ sleutel ? 'Lezersleutel' : 'Nieuwe lezersleutel maken?' }}</v-card-title>
        <v-card-text>
          <template v-if="sleutel"><p>Neem deze sleutel nu over in de instellingen van de ESP32 (config.h). Hij komt maar één keer in beeld.</p><div class="esp-sl">{{ sleutel }}</div><button type="button" class="esp-knop" @click="kopieer">{{ gekopieerd ? 'Gekopieerd' : 'Kopiëren' }}</button></template>
          <p v-else>De oude sleutel werkt daarna niet meer. Zet de nieuwe sleutel in de ESP32 en koppel daarna alle dongles opnieuw.</p>
          <p v-if="fout" class="fout">{{ fout }}</p>
        </v-card-text>
        <v-card-actions><v-spacer></v-spacer><v-btn v-if="!sleutel" variant="text" @click="open = false">Annuleren</v-btn><v-btn v-if="!sleutel" variant="flat" color="warning" :loading="bezig" @click="haal(true)">Nieuwe sleutel</v-btn><v-btn v-else variant="flat" color="warning" @click="klaar">Ik heb hem overgenomen</v-btn></v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>
<script>
export default {
  data() { return { s: null, f: { geldigUur: 12 }, uit: {}, vraag: null, vuil: false, melding: null, open: false, sleutel: '', fout: '', bezig: false, gekopieerd: false } },
  watch: {
    msg: { immediate: true, handler(m) {
      const p = m && m.payload; if (!p || p.type !== 'esp32') return;
      this.s = p; if (p.melding) { this.melding = p.melding; if (!p.melding.fout) this.vuil = false; }
      if (!this.vuil) this.f = { geldigUur: p.auto.geldigUur };
    } }
  },
  methods: {
    letOp(a) { return a.vers && a.velden.some(v => v.let); },
    kleur(o) { return o === true ? 'aan' : o === 'uit' ? 'uit' : 'let'; },
    // Ingeklapt alleen de hoofdwaarden (of de eerste drie), uitgeklapt alles per groep
    groepen(a) {
      const h = a.velden.filter(v => v.hoofd); if (!this.uit[a.id]) { const k = (h.length ? h : a.velden).slice(0, 4); return [{ naam: '', velden: k.concat(a.velden.filter(v => v.let && !k.includes(v))) }]; }
      const g = []; for (const v of a.velden) { let x = g.find(y => y.naam === v.groep); if (!x) g.push(x = { naam: v.groep, velden: [] }); x.velden.push(v); } return g;
    },
    doe() { const v = this.vraag; this.vraag = null; this.melding = null; this.send({ payload: v.soort === 'weg' ? { actie: 'ontkoppel', id: v.id } : { actie: 'naam', id: v.id, naam: v.naam } }) },
    opslaan() { this.melding = null; this.send({ payload: { actie: 'opslaan', velden: { geldigUur: this.f.geldigUur === '' ? '' : Number(this.f.geldigUur) } } }) },
    maak() { this.fout = ''; this.sleutel = ''; this.gekopieerd = false; this.open = true; if (!this.s.auto.sleutel) this.haal(false); },
    // Rechtstreeks bij de toegangsmodule: de sleutel gaat niet door Node-RED en staat in geen enkel bericht
    async haal(vervang) {
      this.bezig = true; this.fout = '';
      try {
        const r = await (await fetch('/dashboard/__toegang/beheer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ actie: 'lezerSleutel', lezer: 'oprit', vervang }) })).json();
        if (r.ok && r.sleutel) { this.sleutel = r.sleutel; this.send({ payload: { actie: 'stand' } }); } else this.fout = r.fout || 'Het maken van de sleutel is mislukt.';
      } catch (e) { this.fout = 'Geen antwoord van de Cerbo. Probeer het opnieuw.'; }
      this.bezig = false;
    },
    async kopieer() {
      try { await navigator.clipboard.writeText(this.sleutel); this.gekopieerd = true; } catch (e) {   // zonder https mag dat niet: dan selecteren
        const r = document.createRange(); r.selectNodeContents(document.querySelector('.esp-sl')); const x = getSelection(); x.removeAllRanges(); x.addRange(r); this.gekopieerd = document.execCommand('copy');
      }
    },
    klaar() { this.open = false; this.sleutel = ''; }
  }
}
</script>
<style>
.esp { font-size: 14px; }
.esp-uit { opacity: .75; font-size: 13px; line-height: 1.4; margin-bottom: 8px; }
.esp-kaart { border: 1px solid rgba(128,128,128,.3); border-radius: 10px; padding: 10px 12px; margin-bottom: 12px; }
.esp-kop { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 4px; }
.esp-st { font-size: 12px; padding: 2px 10px; border-radius: 10px; background: rgba(128,128,128,.25); white-space: nowrap; }
.esp-st.aan { background: rgba(67,160,71,.25); color: #66bb6a; } .esp-st.let { background: rgba(251,140,0,.2); color: #fb8c00; }
.esp-rij { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 40px; } .esp-rij.laag { min-height: 26px; }
.esp-rij small { display: block; font-size: 12px; opacity: .65; } .esp-rij b.letop { color: #fb8c00; } .esp-rij b.dim { font-weight: 400; opacity: .5; }
.esp-rij input[type=checkbox] { width: 20px; height: 20px; flex: none; accent-color: #43a047; }
.esp-in { white-space: nowrap; } .esp-in input { width: 64px; padding: 6px 8px; border: 1px solid rgba(128,128,128,.5); border-radius: 6px; background: transparent; color: inherit; font: inherit; text-align: right; }
.esp-knop { height: 32px; padding: 0 14px; border-radius: 16px; border: 1px solid #fb8c00; color: #fb8c00; font-weight: 600; font-size: 13px; white-space: nowrap; }
.esp-let { background: rgba(251,140,0,.15); border-radius: 8px; padding: 8px 10px; font-size: 13px; line-height: 1.4; margin: 4px 0; }
.esp-onder { display: flex; align-items: center; gap: 12px; } .esp-onder button { background: #43a047; color: #fff; border-radius: 6px; padding: 8px 18px; font-weight: 600; } .esp-onder button:disabled { opacity: .45; }
.esp-kop.esp-open { width: 100%; text-align: left; color: inherit; } .esp-kaart.stippel { border-style: dashed; }
.esp-groep { font-size: 12px; font-weight: 600; opacity: .7; margin: 8px 0 2px; } .esp-groep.groot { font-size: 14px; opacity: 1; margin: 16px 0 8px; }
.esp-voet { display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 12px; margin-top: 6px; } .esp-voet > span { opacity: .65; } .esp-link { color: #42a5f5; font-size: 13px; min-height: 28px; } .esp-link.rood { color: #ef5350; }
.esp-let.goed { background: rgba(67,160,71,.2); } .esp-naam { width: 100%; padding: 8px 10px; border: 1px solid rgba(128,128,128,.5); border-radius: 6px; color: inherit; }
.esp .fout, .esp-dlg .fout { color: #e53935; }
.esp-dlg .esp-sl { font-family: monospace; font-size: 15px; line-height: 1.6; word-break: break-all; background: rgba(128,128,128,.15); border-radius: 8px; padding: 10px 12px; margin: 10px 0; user-select: all; }
</style>
