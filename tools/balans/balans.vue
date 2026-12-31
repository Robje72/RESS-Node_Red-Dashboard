<template>
  <div class="bal" :data-geladen="!!s"><div data-veld="balans" data-vak="balans" data-vak-titel="Wekelijks vol laden" :data-vak-vuil="vuil">
    <div class="bal-uit">Eén keer per week tot 100% en daarna even op de laadspanning houden. Zo krijgt de accu tijd om de cellen gelijk te trekken. Is de gekozen dag duur en staat er geen laadsessie gepland, dan schuift RESS het door naar een geschikte dag.</div>
    <label class="bal-rij"><span>Wekelijks vol laden</span><input type="checkbox" :disabled="!s" v-model="f.aan" @change="vuil = true"></label>
    <label class="bal-rij"><span>Voorkeursdag</span>
      <select :disabled="!s" v-model="f.dag" @change="vuil = true"><option :value="null">Kies een dag</option><option v-for="d in [1,2,3,4,5,6,0]" :key="d" :value="d">{{ dagen[d] }}</option></select></label>
    <label class="bal-rij"><span>Uiterlijk na (dagen sinds de laatste keer vol)</span>
      <select :disabled="!s" v-model="f.maxDagen" @change="vuil = true"><option v-for="n in [7,8,9,10,11,12,13,14]" :key="n" :value="n">{{ n }}</option></select></label>
    <div v-if="s" class="bal-info" :class="{ door: s.doorgeschoven }"><div v-for="(r, i) in s.regels" :key="i">{{ r }}</div></div>
    <div class="bal-knop"><button type="button" :disabled="!s || !vuil" @click="opslaan">Opslaan</button><span v-if="melding" :class="{ fout: melding.fout }">{{ melding.tekst }}</span></div>
  </div></div>
</template>
<script>
export default {
  data() { return { s: null, f: { aan: false, dag: null, maxDagen: 14 }, vuil: false, melding: null, dagen: ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'] } },
  watch: {
    msg(m) {
      const p = m && m.payload; if (!p || p.type !== 'balans') return;
      this.s = p; if (p.melding) { this.melding = p.melding; if (!p.melding.fout) this.vuil = false; }
      if (!this.vuil) this.f = { aan: p.aan, dag: p.dag, maxDagen: p.maxDagen };
    }
  },
  methods: {
    opslaan() { this.melding = null; this.send({ payload: { actie: 'opslaan', velden: this.f } }) }
  }
}
</script>
<style scoped>
.bal { font-size: 14px }
.bal-uit { opacity: .75; font-size: 13px; line-height: 1.4; margin-bottom: 8px }
.bal-rij { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 40px }
.bal-rij input[type=checkbox] { width: 20px; height: 20px; flex: none; accent-color: #43a047 }
.bal-rij select { min-width: 110px; max-width: 160px; padding: 6px 8px; border: 1px solid rgba(128,128,128,.5); border-radius: 6px; background: transparent; color: inherit; font: inherit }
.bal-rij select option { color: #111; background: #fff }
.bal-info { background: rgba(67,160,71,.12); border-radius: 8px; padding: 8px 10px; line-height: 1.45; margin: 6px 0 10px }
.bal-info.door { background: rgba(251,140,0,.15) }
.bal-knop { display: flex; align-items: center; gap: 12px }
.bal-knop button { background: #43a047; color: #fff; border-radius: 6px; padding: 8px 18px; font-weight: 600 }
.bal-knop button:disabled { opacity: .45 }
.bal-knop .fout { color: #e53935 }
</style>
