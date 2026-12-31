<template>
  <div class="trf-anker" :data-geladen="!!s" :class="{ leeg: plek }">
    <!-- Klikbare tekst met de stand in kolom 2, onder de formules (build 78). Lukt het plaatsen niet, dan staat hij hier. -->
    <Teleport :to="plek || 'body'" :disabled="!plek">
      <div class="trf-kort" data-veld="tarieven">
        <a role="button" tabindex="0" @click="open" @keydown.enter.prevent="open" @keydown.space.prevent="open">Formules vanaf een datum</a>
        <div v-for="(r, i) in kort" :key="i" class="trf-stand" :class="r.k">{{ r.t }}</div>
      </div>
    </Teleport>
    <!-- Onder Maximum zonnebonus: hoeveel er dit jaar al gebruikt is -->
    <Teleport v-if="plekB && s && s.bonus" :to="plekB"><div class="trf-stand" :class="s.bonus.vol ? 'let' : ''">{{ s.bonus.tekst }}</div></Teleport>
    <Teleport to="body">
      <div v-if="toon" class="trf-achter" @pointerdown.self="sluit">
        <div class="trf" role="dialog" aria-modal="true" aria-labelledby="trf-kop">
          <div class="trf-kop"><strong id="trf-kop">Formules vanaf een datum</strong><button data-kijk type="button" class="trf-x" aria-label="Sluiten" @click="sluit">✕</button></div>
          <div class="trf-uit">Veranderen je tarieven, vul de nieuwe formules dan hier vooraf in. Ze gaan pas in op de dag die je kiest. RESS vult hier zelf niets in.</div>
          <label class="trf-veld"><span>Geldt vanaf</span><input ref="eerste" type="date" :disabled="!s" v-model="f.vanaf" @input="vuil = true"></label>
          <label class="trf-veld"><span>Formule inkoop (p = kwartiertarief)</span><input type="text" :disabled="!s" v-model="f.inkoop" @input="vuil = true" autocomplete="off" spellcheck="false"></label>
          <label class="trf-veld"><span>Formule verkoop</span><input type="text" :disabled="!s" v-model="f.verkoop" @input="vuil = true" autocomplete="off" spellcheck="false"></label>
          <label class="trf-veld"><span>Formule verkoop (inclusief zonnebonus)</span><input type="text" :disabled="!s" v-model="f.verkoopZon" @input="vuil = true" autocomplete="off" spellcheck="false"></label>
          <div class="trf-vb"><div>Voorbeeld voor 2027, particulier bij Zonneplan:</div><div><span>Inkoop</span>: <code>p*1.21+0.02+0.1065</code></div><div><span>Verkoop</span>: <code>p</code></div><div><span>Met zonnebonus</span>: <code>(p+0.02)*1.10</code></div><div>Andere leveranciers kunnen anders rekenen. Kijk in je contract.</div></div>
          <div v-if="s" class="trf-info" :class="{ let: s.regels.length > 1 || s.actief }"><div v-for="(r, i) in s.regels" :key="i">{{ r }}</div></div>
          <div v-if="melding && melding.fout" class="trf-meld fout" role="alert">{{ melding.tekst }}</div>
          <div class="trf-knop"><button type="button" :disabled="!s || !vuil" @click="doe('opslaan')">Opslaan</button><button v-if="s && s.actief" type="button" class="stil" @click="doe('overnemen')">Overnemen</button><button v-if="s && s.vanaf" type="button" class="stil" @click="doe('wis')">Wissen</button><button data-kijk type="button" class="stil rechts" @click="sluit">Annuleren</button></div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
<script>
export default {
  data() { return { s: null, f: { vanaf: '', inkoop: '', verkoop: '', verkoopZon: '' }, vuil: false, melding: null, toon: false, plek: null, plekB: null } },
  computed: {
    // In de kolom: wat er gepland staat, de waarschuwing over het salderen, en even de bevestiging na het opslaan
    kort() {
      const l = []; if (this.s) { if (this.s.kort) l.push({ t: this.s.kort, k: this.s.actief ? 'let' : 'goed' }); if (this.s.let) l.push({ t: this.s.let, k: 'let' }); }
      if (this.melding && !this.melding.fout && !this.toon) l.push({ t: this.melding.tekst, k: '' });
      return l;
    }
  },
  watch: {
    msg(m) {
      const p = m && m.payload; if (!p || p.type !== 'tarieven') return;
      this.s = p;
      if (p.melding) { this.melding = p.melding; if (!p.melding.fout) { this.vuil = false; this.toon = false; clearTimeout(this.weg); this.weg = setTimeout(() => { this.melding = null; }, 6000); } }
      if (!this.vuil) this.vul();
    }
  },
  mounted() {
    this.zoek = () => {
      const r = document.querySelector('.nrdb-ui-form-rows > [data-form="form-row-formulaVerkoopZonnebonus"]');
      if (!r) { this.plek = null; return; }
      if (!this.host) { this.host = document.createElement('div'); this.host.className = 'trf-plek'; }
      if (r.nextElementSibling !== this.host) r.after(this.host);
      this.plek = this.host;
      const b = document.querySelector('.nrdb-ui-form-rows > [data-form="form-row-zonnebonusMaxKwh"]'); if (!b) { this.plekB = null; return; }
      if (!this.hostB) { this.hostB = document.createElement('div'); this.hostB.className = 'trf-plek trf-kort'; }
      if (b.nextElementSibling !== this.hostB) b.after(this.hostB);
      this.plekB = this.hostB;
    };
    this.zoek(); this.klok = setInterval(this.zoek, 700);
    this.toets = (e) => { if (e.key === 'Escape' && this.toon) { this.sluit(); e.stopPropagation(); } }; window.addEventListener('keydown', this.toets, true);
  },
  unmounted() { clearInterval(this.klok); clearTimeout(this.weg); window.removeEventListener('keydown', this.toets, true); if (this.host) this.host.remove(); if (this.hostB) this.hostB.remove(); },
  methods: {
    vul() { const p = this.s || {}; this.f = { vanaf: p.vanaf || '', inkoop: p.inkoop || '', verkoop: p.verkoop || '', verkoopZon: p.verkoopZon || '' }; },
    open() { this.melding = null; this.vuil = false; this.vul(); this.toon = true; this.$nextTick(() => { if (this.$refs.eerste) this.$refs.eerste.focus(); }); },
    sluit() { this.toon = false; this.vuil = false; this.melding = null; this.vul(); },
    doe(actie) { this.melding = null; this.send({ payload: { actie, velden: this.f } }) }
  }
}
</script>
<style scoped>
.trf-kort { font-size: 13px; line-height: 1.4; margin: 0 0 12px }
.trf-kort a { color: #64b5f6; cursor: pointer; text-decoration: underline; text-underline-offset: 3px; display: inline-block; padding: 4px 0 }
.trf-stand.goed { color: #81c784 }
.trf-stand.let { background: rgba(251,140,0,.15); border-radius: 8px; padding: 6px 10px; margin-top: 4px }
.trf-achter { position: fixed; inset: 0; z-index: 2400; background: rgba(0,0,0,.55); display: flex; align-items: center; justify-content: center; padding: 16px }
.trf { width: 520px; max-width: 100%; max-height: 100%; overflow: auto; box-sizing: border-box; background: #262626; color: #e8e8e8; border-radius: 12px; padding: 20px; box-shadow: 0 10px 30px rgba(0,0,0,.6); font-size: 14px }
.trf-kop { display: flex; align-items: center; justify-content: space-between; font-size: 17px; margin-bottom: 6px }
.trf .trf-x { width: 36px; height: 36px; border-radius: 50%; background: transparent; color: inherit; font-size: 16px; flex: none }
.trf-uit, .trf-vb { opacity: .8; font-size: 13px; line-height: 1.4; margin-bottom: 10px }
.trf-vb code { font-size: 12px; overflow-wrap: anywhere }
.trf-veld { display: block; margin-bottom: 10px }
.trf-veld span { display: block; font-size: 12px; opacity: .8; margin-bottom: 2px }
.trf-veld input { width: 100%; height: 38px; box-sizing: border-box; padding: 6px 10px; border: 1px solid rgba(160,160,160,.5); border-radius: 4px; background: transparent; color: inherit; font: inherit; color-scheme: dark }
.trf-info { background: rgba(67,160,71,.12); border-radius: 8px; padding: 8px 10px; line-height: 1.45; margin: 6px 0 12px }
.trf-info.let { background: rgba(251,140,0,.15) }
.trf-knop { display: flex; flex-wrap: wrap; gap: 8px }
.trf-knop button { background: #43a047; color: #fff; border-radius: 6px; padding: 8px 18px; font-weight: 600; cursor: pointer }
.trf-knop button.stil { background: transparent; color: inherit; border: 1px solid rgba(160,160,160,.5) }
.trf-knop button.rechts { margin-left: auto }
.trf-knop button:disabled { opacity: .45; cursor: default }
.trf-meld { margin: 0 0 10px } .trf-meld.fout { color: #ef9a9a }
</style>
<style>
/* De tekst staat in het formulier: het vak onder de knoppen neemt dan geen ruimte in */
.nrdb-ui-widget:has(> .trf-anker.leeg), .nrdb-ui-widget:has(> div > .trf-anker.leeg) { display: none !important }
</style>
