<template>
  <div :data-geladen="!!v"><div class="ress-ver" v-if="v">
    <div data-veld="ver.scherm" data-vak="ver.scherm" data-vak-titel="Dashboard en app" :data-vak-vuil="vuil">
    <div class="kop"><span></span><em>MB per uur, open pagina</em></div>
    <div class="vr p k"><span></span><span></span><em>Dashboard</em><em>App</em></div>
    <div class="vr p" v-for="r in schermen" :key="r.k">
      <span>{{ r.n }}</span>
      <select v-model.number="v.scherm[r.k]" @change="vuil = true" :aria-label="r.n"><option v-for="t in tijden(r.k)" :key="t" :value="t">{{ duur(t) }}</option></select>
      <b>{{ getal(perUur(r.k)) }}</b><b>{{ getal(appUur(r.k)) }}</b>
    </div>
    <label class="sw"><input type="checkbox" v-model="v.alleenOpen" @change="vuil = true"><u></u><span class="v" data-veld="ver.open">Alleen de open pagina verversen</span></label>

    </div>
    <div data-veld="ver.internet" data-vak="ver.internet" data-vak-titel="Internet" :data-vak-vuil="vuil">
    <div class="kop"><span></span><em>per dag, altijd</em></div>
    <div class="vr">
      <span>Zonvoorspelling</span>
      <select v-model.number="v.zonUur" @change="vuil = true" aria-label="Zonvoorspelling"><option v-for="t in s.keuzes.zon" :key="t" :value="t">{{ t }} uur</option></select>
      <b>{{ mb(zonDag) }}</b>
    </div>
    <div class="vr"><span>Stroomprijzen</span><i>vanaf 13:00</i><b>{{ mb(0.15) }}</b></div>
    <div class="vr"><span>Verkoopschema VRM</span><i>elke nacht</i><b>{{ mb(0.01) }}</b></div>

    </div>
    <div data-veld="ver.vast" data-vak="ver.vast" data-vak-titel="Meten en sturen">
    <div class="kop"><span></span><em>ligt vast</em></div>
    <div class="vr"><span>Energie meten</span><i>5 s</i><b>0 MB</b></div>
    <div class="vr"><span>Omvormers sturen</span><i>15 s</i><b>0 MB</b></div>

    </div>
    <div data-veld="ver.dag" data-vak="ver.dag" data-vak-titel="Verwacht per dag" :data-vak-vuil="vuil">
    <div class="vr"><span>Dashboard open</span><span class="inv"><input type="number" min="0" max="24" step="0.5" v-model.number="v.uurDashboard" @input="vuil = true" aria-label="Dashboard open"> uur</span><b>{{ mb(dashboard) }}</b></div>
    <div class="vr"><span>App open</span><span class="inv"><input type="number" min="0" max="24" step="0.5" v-model.number="v.uurApp" @input="vuil = true" aria-label="App open"> uur</span><b>{{ mb(appDag) }}</b></div>
    <div class="vr"><span>Internet, altijd</span><span></span><b>{{ mb(zonDag + 0.16) }}</b></div>
    <div class="vr tot"><span>Dagtotaal</span><b><small v-if="v.alleenOpen">hooguit</small> {{ mb(dashboard + appDag + zonDag + 0.16) }}</b></div>
    </div>
    <div class="nrdb-ui-form-actions" data-vak-bij="ver.scherm,ver.internet,ver.dag">
      <v-btn color="primary" size="large" variant="flat" :loading="bezig" @click="slaOp">Opslaan</v-btn>
      <v-btn size="large" variant="outlined" @click="standaard">Standaard</v-btn>
    </div>
    <div class="melding" :class="{ fout: isFout }" v-if="melding">{{ melding }}</div>
  </div></div>
</template>
<script>
export default {
  // Kolom 8. Verversen. Eén tempo per pagina, voor dashboard en app (build 69). Verbruik = gemeten grootte van een verversing x hoe vaak per uur. Gemaakt met tools/verversen/bouw.py
  data() {
    return {
      v: null, s: null, vuil: false, bezig: false, melding: '', isFout: false,
      schermen: [{ k: 'energie', n: 'Energiebeheer' }, { k: 'analyse', n: 'Accu-analyse' }, { k: 'ress', n: 'RESS-grafiek' }, { k: 'laadpaal', n: 'Laadpaal' }, { k: 'jkbms', n: 'JK-BMS' }, { k: 'accugezondheid', n: 'Accugezondheid' }, { k: 'statistieken', n: 'Statistieken' }, { k: 'instellingen', n: 'Instellingen' }]
    };
  },
  computed: {
    zonDag() { return 0.02 * 24 / (this.v.zonUur || 2); },
    dashboard() {   // één scherm toont één pagina: met de schakelaar aan telt de grootste pagina
      const u = this.schermen.map(r => this.perUur(r.k)), som = this.v.alleenOpen ? Math.max(u[0] + u[1], ...u.slice(2)) : u.reduce((a, b) => a + b, 0);
      return som * this.uur(this.v.uurDashboard);
    },
    appDag() { return Math.max(...this.schermen.map(r => this.appUur(r.k))) * this.uur(this.v.uurApp); }
  },
  watch: {
    msg: { immediate: true, handler(m) {
      const p = (m && m.payload) || {};
      if (p.type !== 'verversen') return;
      this.s = p;
      if (p.melding) { this.melding = p.melding.tekst; this.isFout = !!p.melding.fout; this.bezig = false; if (!p.melding.fout) this.vuil = false; clearTimeout(this.wis); this.wis = setTimeout(() => { this.melding = ''; }, 8000); }
      if (!this.vuil || !this.v) this.v = JSON.parse(JSON.stringify(p.instellingen));
    } }
  },
  unmounted() { clearTimeout(this.wis); clearTimeout(this.wacht); },
  methods: {
    tijden(k) { const min = (this.s.minimaal.scherm || {})[k] || 0; return this.s.keuzes.scherm.filter(t => t >= min); },
    duur(t) { return t < 60 ? t + ' s' : (t / 60) + ' min'; },
    uur(x) { return Math.min(24, Math.max(0, Number(x) || 0)); },
    perUur(k) {
      const sec = this.v.scherm[k] || 30, basis = Math.min(sec, this.s.standaard.scherm[k]);
      return this.s.grootte.scherm[k].reduce((a, x) => a + x.b * Math.min(3600 / sec, x.deel * 3600 / basis), 0) / 1e6;
    },
    // App op deze pagina: de berichten van die pagina op hun tempo, de andere elke 5 minuten (zelfde lijst als tools/app-koppeling/tempo-app.js)
    appUur(k) {
      const S = this.v.scherm, L = { energie: { status: S.energie, schema: 60 }, analyse: { analyse: S.analyse, meldingen: S.analyse }, ress: { schema: S.ress, kwartieren: 60 }, laadpaal: { laden: Math.max(15, S.laadpaal), schema: 60 },
        jkbms: {}, accugezondheid: { accugezondheid: S.accugezondheid }, statistieken: { kwartieren: 60, kosten: 60, verwachting: 60 }, instellingen: {} }[k] || {};
      return Object.entries(this.s.grootte.app).reduce((a, [n, g]) => {
        const keer = 3600 / Math.min(300, L[n] || (n === 'status' ? 30 : 300));
        return a + g.b * (g.uur === null ? keer : Math.max(12, Math.min(keer, g.uur)));
      }, 0) / 1e6;
    },
    getal(x) { return x.toFixed(x < 0.095 ? 2 : x < 100 ? 1 : 0).replace('.', ','); },
    mb(x) { return this.getal(x) + ' MB'; },
    standaard() { this.v = JSON.parse(JSON.stringify(this.s.standaard)); this.vuil = true; this.melding = ''; },
    slaOp() {
      this.melding = ''; this.bezig = true;
      this.send({ payload: { actie: 'opslaan', velden: JSON.parse(JSON.stringify(this.v)) } });
      clearTimeout(this.wacht); this.wacht = setTimeout(() => { this.bezig = false; }, 10000);
    }
  }
};
</script>

<style scoped>
.ress-ver { font-size: 13px; width: 100%; }
.ress-ver .kop { display: flex; justify-content: space-between; align-items: baseline; font-weight: 700; font-size: 13.5px; margin: 9px 0 2px; padding-bottom: 3px; border-bottom: 1px solid rgba(128,128,128,.45); }
.ress-ver .kop:first-child { margin-top: 0; }
.ress-ver .v { display: inline-block; padding-right: 26px; }
.ress-ver em { font-style: normal; font-weight: 400; font-size: 12px; opacity: .75; }
.ress-ver .vr { display: grid; grid-template-columns: minmax(0, 1fr) 104px 70px; gap: 8px; align-items: center; min-height: 27px; }
.ress-ver .vr.p { grid-template-columns: minmax(0, 1fr) 92px minmax(52px, auto) 40px; }
.ress-ver .vr.k { min-height: 18px; } .ress-ver .vr.k em { text-align: right; }
.ress-ver .vr > b { text-align: right; font-weight: 500; white-space: nowrap; }
.ress-ver select, .ress-ver input[type=number] { appearance: auto; background: rgb(var(--v-theme-surface)); color: inherit; border: 1px solid rgba(160,160,160,.6); border-radius: 4px; height: 24px; padding: 0 6px; font: inherit; width: 100%; }
.ress-ver option { background: rgb(var(--v-theme-surface)); }
.ress-ver .inv { display: flex; gap: 6px; align-items: center; }
.ress-ver .inv input { width: 60px; }
.ress-ver .vr > i { font-style: normal; background: rgba(255,255,255,.09); border: 1px solid rgba(255,255,255,.14); border-radius: 4px; height: 24px; line-height: 22px; padding: 0 7px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ress-ver .sw { display: flex; gap: 9px; align-items: center; margin-top: 7px; cursor: pointer; }
.ress-ver .sw input { position: absolute; opacity: 0; }
.ress-ver .sw u { width: 34px; height: 18px; border-radius: 9px; background: #4a5160; position: relative; flex: none; }
.ress-ver .sw u::after { content: ""; position: absolute; left: 2px; top: 2px; width: 14px; height: 14px; border-radius: 50%; background: #fff; transition: left .12s; }
.ress-ver .sw input:checked + u { background: #2196f3; }
.ress-ver .sw input:checked + u::after { left: 18px; }
.ress-ver .sw input:focus-visible + u { outline: 2px solid #90caf9; outline-offset: 1px; }
.ress-ver .tot { border-top: 1px solid rgba(160,160,160,.6); margin-top: 4px; padding-top: 3px; grid-template-columns: 1fr auto; font-size: 15px; }
.ress-ver .tot span, .ress-ver .tot > b { font-weight: 700; }
.ress-ver .tot small { font-weight: 400; font-size: 12px; opacity: .8; }
.ress-ver .knoppen { display: flex; gap: 8px; margin-top: 10px; }
.ress-ver .knoppen > * { flex: 1 1 0; }
.ress-ver .melding { font-size: 13px; color: #43a047; margin-top: 8px; }
.ress-ver .melding.fout { color: #e53935; }
</style>
