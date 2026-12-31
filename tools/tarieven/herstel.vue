<template>
  <div class="hst"><div data-veld="herstel" data-vak="herstel" data-vak-titel="Bedragen in Statistieken herstellen">
      <div class="hst-uit">Waren je formules een tijd niet goed, dan kloppen de bedragen van die dagen niet. RESS rekent ze opnieuw uit met de formules die nu zijn ingevuld. Zet dus eerst je formules goed. Er wijzigt pas iets als je op Herstellen drukt.</div>
      <div class="hst-rij"><label><span>Van</span><input type="date" v-model="van" :max="s && s.vandaag" :disabled="druk" @input="zelf = true"></label><label><span>Tot en met</span><input type="date" v-model="tot" :max="s && s.vandaag" :disabled="druk" @input="zelf = true"></label></div>
      <div v-if="druk && s.bezig" class="hst-info"><span>Prijzen ophalen</span>: {{ s.bezig.klaar }} / {{ s.bezig.totaal }}</div>
      <div v-if="s && s.uitkomst" class="hst-info"><div v-for="(r, i) in s.uitkomst.regels" :key="i">{{ r }}</div></div>
      <div v-if="s && s.fout" class="hst-info fout">{{ s.fout }}</div>
      <div v-if="s && s.gelukt" class="hst-info goed">{{ s.gelukt }}</div>
      <div class="hst-knop">
        <button v-if="!druk" type="button" class="stil" @click="doe('bekijk')">Bekijk wat er wijzigt</button>
        <button v-if="kan" type="button" @click="doe('herstel')">Herstellen</button>
        <button v-if="druk || kan" type="button" class="stil" @click="doe('stop')">Annuleren</button>
      </div>
  </div></div>
</template>
<script>
export default {
  data() { return { s: null, van: '', tot: '', zelf: false } },
  computed: { druk() { return !!this.s && this.s.stand === 'zoekt' }, kan() { return !!this.s && this.s.stand === 'klaar' && this.s.uitkomst && !this.s.uitkomst.niets } },
  watch: {
    msg(m) {
      const p = m && m.payload; if (!p || p.type !== 'herstel') return;
      this.s = p;
      if (!this.zelf) { this.van = p.van; this.tot = p.tot }
    }
  },
  methods: { doe(actie) { this.send({ payload: { actie, van: this.van, tot: this.tot } }) } }
}
</script>
<style scoped>
.hst { font-size: 14px }
.hst-uit { opacity: .75; font-size: 13px; line-height: 1.4; margin-bottom: 8px }
.hst-rij { display: flex; gap: 12px; margin-bottom: 8px } .hst-rij label { flex: 1; min-width: 0 }
.hst-rij span { display: block; font-size: 12px; opacity: .75 }
.hst-rij input { width: 100%; height: 38px; box-sizing: border-box; padding: 6px 8px; border: 1px solid rgba(128,128,128,.5); border-radius: 4px; background: transparent; color: inherit; font: inherit; color-scheme: dark }
.hst-info { background: rgba(128,128,128,.15); border-radius: 8px; padding: 8px 10px; line-height: 1.45; margin-bottom: 10px }
.hst-info.fout { color: #e57373 } .hst-info.goed { background: rgba(67,160,71,.15) }
.hst-knop { display: flex; flex-wrap: wrap; gap: 8px }
.hst-knop button { background: #43a047; color: #fff; border-radius: 6px; padding: 8px 18px; font-weight: 600 }
.hst-knop button.stil { background: transparent; color: inherit; border: 1px solid rgba(128,128,128,.5) }
</style>
