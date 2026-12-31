    <v-dialog v-model="lb.open" max-width="1040" scrollable>
      <v-card class="ess-lb" data-kijk>
        <div class="lb-kop"><h2>Logboek</h2><div class="lb-dag">
          <button type="button" aria-label="Vorige dag" :disabled="!lbBuur(-1)" @click="lbDag(lbBuur(-1))">‹</button>
          <select aria-label="Dag" :value="lb.dag" @pointerdown="lb.muis = true" @keydown="lb.muis = false" @change="lbDag($event.target.value); if (lb.muis) $event.target.blur()"><option v-for="d in lbKeuze" :key="d.dag" :value="d.dag">{{ lbDatum(d.dag) }}</option></select>
          <button type="button" aria-label="Volgende dag" :disabled="!lbBuur(1)" @click="lbDag(lbBuur(1))">›</button></div></div>
        <v-card-text class="lb-in">
          <div class="melding fout" v-if="lb.fout">{{ lb.fout }}</div>
          <div class="uitleg" v-else-if="lb.bezig">Laden…</div>
          <div class="uitleg" v-else-if="!lb.dagen.length">Er is nog geen logboek. RESS schrijft elk kwartier.</div>
          <template v-else>
            <div class="lb-graf" v-if="lbGraf.kw.length">
              <span>Gepland</span><svg viewBox="0 0 960 20" preserveAspectRatio="none" height="20"><rect v-for="(x, i) in lbGraf.kw" :key="'p' + i" :x="x.x" :width="x.w" height="20" :fill="lbKleur(x.plan)" /></svg>
              <span>Gedaan</span><svg viewBox="0 0 960 20" preserveAspectRatio="none" height="20"><rect v-for="(x, i) in lbGraf.kw" :key="'g' + i" :x="x.x" :width="x.w" height="20" :fill="lbKleur(x.gedaan)" /><rect v-for="(x, i) in lbGraf.start" :key="'s' + i" :x="x" width="4" height="20" fill="#ef5350" /></svg>
              <span>Accu (SoC)</span><svg viewBox="0 0 960 90" preserveAspectRatio="none" height="90"><path v-for="y in [6, 46, 86]" :key="y" :d="'M0 ' + y + 'H960'" stroke="#39414a" vector-effect="non-scaling-stroke" /><path :d="lbGraf.verw" fill="none" stroke="#9aa4ae" stroke-width="2" stroke-dasharray="6 4" vector-effect="non-scaling-stroke" /><path :d="lbGraf.echt" fill="none" stroke="#eceff3" stroke-width="2" vector-effect="non-scaling-stroke" /></svg>
              <span></span><div class="lb-as"><span v-for="u in ['00:00', '06:00', '12:00', '18:00', '24:00']" :key="u">{{ u }}</span></div>
            </div>
            <div class="lb-leg" v-if="lbGraf.kw.length"><span><i style="background:#42a5f5"></i><span>Laden</span></span><span><i style="background:#43a047"></i><span>Ontladen</span></span><span><i style="background:#fb8c00"></i><span>Wachtstand</span></span><span><i class="s" style="background:#eceff3"></i><span>Werkelijk</span></span><span><i class="s" style="background:repeating-linear-gradient(90deg,#9aa4ae 0 5px,transparent 5px 8px)"></i><span>Verwacht</span></span><span><i style="background:#ef5350;width:3px"></i><span>Herstart</span></span></div>
            <div class="lb-filter"><button type="button" v-for="f in lbFilters" :key="f.k" :class="{ aan: lb.filter === f.k }" :aria-pressed="lb.filter === f.k" @click="lb.filter = f.k; lb.max = 100">{{ f.t }}</button></div>
            <div class="uitleg" v-if="!lbLijst.length">Hiervan is er deze dag niets.</div>
            <div class="lb-r" tabindex="-1" v-for="(r, i) in lbLijst.slice(0, lb.max)" :key="i" :class="{ let: r.s === 'fout' || r.afw || r.niveau === 'waarschuwing' }"><span class="t">{{ lbTijd(r.t) }}</span><span class="s"><span :class="r.s">{{ lbNaam(r.s) }}</span></span><div><b>{{ r.kop }}</b><p v-if="r.tekst">{{ r.tekst }}</p></div></div>
            <div class="knoppen" v-if="lbLijst.length > lb.max"><v-btn variant="outlined" @click="lb.max += 200">Meer tonen</v-btn></div>
          </template>
        </v-card-text>
        <div class="lb-periode" v-if="lb.periode"><label><span>Van</span> <select v-model="lb.van"><option v-for="d in lbKeuze" :key="d.dag" :value="d.dag">{{ lbDatum(d.dag) }}</option></select></label><label><span>Tot en met</span> <select v-model="lb.tot"><option v-for="d in lbKeuze" :key="d.dag" :value="d.dag">{{ lbDatum(d.dag) }}</option></select></label>
          <v-btn color="primary" :loading="lb.haalt" :disabled="!lbReeks.length || lbReeks.length > 31" @click="lbDownload(lbReeks)">Downloaden</v-btn><span class="uitleg" v-if="lbReeks.length > 31">Kies hooguit 31 dagen per keer.</span></div>
        <div class="lb-voet"><small>{{ lbVoet }}</small><v-btn variant="outlined" :disabled="!lb.dagen.length" @click="lb.periode = !lb.periode">Periode downloaden</v-btn><v-btn variant="outlined" :disabled="!lb.dag" :loading="lb.haalt" @click="lbDownload([lb.dag])">Dag downloaden</v-btn><v-btn color="primary" @click="lb.open = false">Sluiten</v-btn></div>
      </v-card>
    </v-dialog>
