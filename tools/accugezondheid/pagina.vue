<template>
  <div class="acg" ref="acg" :class="{ smal: maat.smal, laag: maat.laag, krap: maat.krap, nauw: maat.nauw }" :style="maat.smal ? {} : { height: maat.h + 'px' }" v-if="p">
    <div class="tegels">
      <div class="vak" v-for="t in p.tegels" :key="t.l" :class="t.k"><span class="l">{{ t.l }}</span><b>{{ t.w }}</b><span class="l">{{ t.s }}</span></div>
    </div>
    <div class="m">
      <section class="links">
        <template v-if="zicht === 'nieuw'">
          <div class="kop"><h2>Leersessie</h2><span class="l">{{ p.uitleg }}</span><button type="button" class="kn acg-r" v-if="p.sessie" @click="kijk = 'oud'">Terug naar de laatste leersessie</button></div>
          <table class="kies" v-if="p.keuzes && p.keuzes.length">
            <thead><tr><th>Keuze</th><th>Eerst vol</th><th>Ontladen</th><th>Weer laden</th><th>Totale duur</th><th>Geen reserve</th><th>Kosten</th></tr></thead>
            <tbody><tr v-for="k in p.keuzes" :key="k.id" :class="{ aan: keus === k.id }" tabindex="0" role="radio" :aria-checked="keus === k.id" @click="keus = k.id" @keydown.enter="keus = k.id" @keydown.space.prevent="keus = k.id">
              <td><i class="ro"></i>{{ k.n }}<span class="l start" v-if="k.dag">{{ k.dag }}</span></td>
              <template v-if="!k.leeg"><td v-for="(t, i) in k.t" :key="i"><span class="lb">{{ ['Eerst vol', 'Ontladen', 'Weer laden'][i] }}</span><span>{{ t }}</span></td>
                <td><span class="lb">Totale duur</span><span>{{ k.duur }}</span></td><td class="rd"><span class="lb">Geen reserve</span><span><b>{{ k.geen }}</b> ({{ k.geenUur }})</span></td>
                <td><span class="lb">Kosten</span><b>{{ k.kosten }}<template v-if="k.vl"> *</template></b></td></template>
              <td v-else colspan="6" class="l">{{ k.leeg }}</td></tr></tbody>
          </table>
          <div class="kop acg-bed" v-if="!vraag"><button type="button" class="kn g" :disabled="!kan" @click="vraag = 'start'">{{ keus === 'nu' ? 'Leersessie starten' : 'Leersessie inplannen' }}</button><span class="rd let">{{ p.reserve }}</span></div>
          <div class="l" v-if="gekozenRij && gekozenRij.vl">* Voorlopig: de prijzen van morgen zijn nog niet bekend.</div>
          <div class="rd" v-if="p.bezwaren && p.bezwaren.length">{{ p.bezwaren.join(' · ') }}</div>
        </template>
        <template v-else>
          <div class="kop"><h2>{{ zicht === 'loopt' ? p.kop : p.sessie.kop }}</h2><span class="l" v-if="zicht === 'loopt'">{{ p.sub }}</span>
            <button type="button" class="kn r acg-r acg-bed" v-if="zicht === 'loopt' && !vraag" @click="vraag = 'stop'">{{ p.loopt ? 'Leersessie stoppen' : 'Planning annuleren' }}</button>
            <button type="button" class="kn acg-r" v-if="zicht === 'oud' && bezig" @click="kijk = ''">Terug naar de lopende leersessie</button>
            <button type="button" class="kn acg-r acg-bed" v-if="zicht === 'oud' && !bezig" @click="kijk = 'nieuw'">Nieuwe leersessie</button></div>
          <div class="stap" v-if="beeld">
            <div class="st" v-for="s in beeld.stappen" :key="s.n" :class="[s.k, s.s]"><span class="l">{{ s.s === 'ok' ? '✓ ' : s.s === 'nu' ? '● ' : '' }}{{ s.n }}</span><b>{{ s.t }}</b><span class="l">{{ s.i }}</span><span class="rr" v-if="s.g">{{ s.g }}</span></div>
            <div class="st t"><span class="l">{{ beeld.totaal.l }}</span><b>{{ beeld.totaal.w }}</b><span class="l">{{ beeld.totaal.s }}</span></div>
          </div>
        </template>
        <div class="bevestig acg-bed" v-if="vraag">
          <span>{{ vraag === 'stop' ? 'Weet je het zeker? De gewone planning gaat dan meteen verder; de meting vervalt.' : 'De accu wordt helemaal leeg en vol gemaakt. Doorgaan?' }}</span>
          <button type="button" class="kn" :class="vraag === 'stop' ? 'r' : 'g'" @click="doe(vraag === 'stop' ? 'stop' : keus === 'nu' ? 'nu' : 'plan')">Ja</button><button type="button" class="kn" @click="vraag = ''">Nee</button>
        </div>
        <div class="melding" :class="{ rd: melding.fout }" v-if="melding" role="status">{{ melding.tekst }}</div>
        <div class="kop" v-if="graf"><h2>{{ zicht === 'nieuw' || !p.loopt && zicht === 'loopt' ? 'Verwacht verloop' : graf.bron === 'bms' ? 'Gemeten door de JK-BMS' : 'Gemeten door de omvormers' }}</h2><span class="l" v-if="graf.v.length">gestippeld = verwacht</span>
          <div class="btns acg-r"><button type="button" class="kn z" v-for="z in zooms" :key="z.v" :class="{ aan: zoom === z.v }" @click="zoom = z.v">{{ z.t }}</button></div></div>
        <div class="gr" ref="gr" v-if="graf" @pointermove="wijs" @pointerdown="wijs" @pointerleave="tip = null"><svg ref="svg"></svg>
          <div class="tip" v-if="tip" :style="{ left: tip.x + 'px' }"><b>{{ tip.t }}</b><br>{{ tip.kw }}<br>{{ tip.a }}<br>{{ tip.v }}</div></div>
      </section>

      <div class="rechts">
        <div class="vak" v-if="rend || om" data-uitleg="acg-uitkomst"><div class="kop"><h2>{{ perMaand ? 'Rendement omvormers' : rend.kop }}</h2>
          <div class="btns acg-r" v-if="rend && om"><button type="button" class="kn z" :class="{ aan: !perMaand }" @click="rendT = 'sessie'">Leersessie</button><button type="button" class="kn z" :class="{ aan: perMaand }" @click="rendT = 'maand'">Per maand</button></div></div>
          <template v-if="perMaand"><table class="omv"><thead><tr><th><button type="button" class="kn z" aria-label="Vorige maand" :disabled="omI >= p.omvormers.maanden.length - 1" @click="omM = p.omvormers.maanden[omI + 1].m">‹</button> <span>{{ om.n }}</span>
              <button type="button" class="kn z" aria-label="Volgende maand" :disabled="omI <= 0" @click="omM = p.omvormers.maanden[omI - 1].m">›</button></th><th>Laden</th><th>Ontladen</th><th>Samen</th></tr></thead>
            <tbody><tr v-for="r in om.rijen" :key="r.n"><td>{{ r.n }}</td><td>{{ pct(r.laden) }}</td><td>{{ pct(r.ontladen) }}</td><td><b>{{ pct(r.samen) }}</b></td></tr></tbody></table>
            <div class="l voet let" v-if="om.let">{{ om.let }}</div><div class="l voet">{{ p.omvormers.voet }}</div></template>
          <template v-else><table><thead><tr><th></th><th>Geladen</th><th>Ontladen</th><th v-if="rend.rijen[0].length > 3">Rendement</th></tr></thead>
            <tbody><tr v-for="r in rend.rijen" :key="r[0]"><td v-for="(c, i) in r" :key="i"><b v-if="i === 3">{{ c }}</b><template v-else>{{ c }}</template></td></tr></tbody></table>
          <div class="l voet">{{ rend.voet }}</div></template></div>
        <div class="vak" v-if="p.uitkomst && zicht !== 'loopt' && !(rend && perMaand)" data-uitleg="acg-overnemen"><h2>Overnemen in Instellingen</h2>
          <div class="over"><template v-if="p.uitkomst.rend"><span>Rendement laden+ontladen</span><span class="l"><span>nu</span> {{ p.uitkomst.rend.nu }} → <b>{{ p.uitkomst.rend.nieuw }}</b></span>
            <button type="button" class="kn z acg-bed" :disabled="p.uitkomst.rend.gelijk" @click="doe('rendement')">Overnemen</button></template>
            <span>Accucapaciteit</span><span class="l"><span>nu</span> {{ p.uitkomst.cap.nu }} → <b>{{ p.uitkomst.cap.nieuw }}</b></span>
            <button type="button" class="kn z acg-bed" :disabled="p.uitkomst.cap.gelijk" @click="doe('capaciteit')">Overnemen</button></div>
          <div class="l voet let" v-if="p.uitkomst.jk">{{ p.uitkomst.jk }}</div></div>
        <div class="vak hist" data-uitleg="acg-historie"><div class="kop"><h2>Historie</h2><span class="l">{{ p.herinner }}</span></div>
          <div class="scroll" v-if="p.sessies.length"><table><thead><tr><th>Datum</th><th>Capaciteit</th><th>Gezondheid</th><th>Rendement</th></tr></thead>
            <tbody><tr v-for="(s, i) in p.sessies" :key="i" :title="s.o" :class="{ kl: s.id, aan: s.id && zicht === 'oud' && p.sessie.id === s.id }" :tabindex="s.id ? 0 : null" @click="open(s)" @keydown.enter="open(s)">
              <td>{{ s.d }}</td><td>{{ s.a }}</td><td>{{ s.g }}<span class="let" v-if="s.let"> !</span></td><td>{{ s.r }}</td></tr></tbody></table></div>
          <div class="l" v-if="p.sessies.some(s => s.id)">Klik op een test voor de grafiek van toen.</div>
          <div class="l" v-else-if="!p.sessies.length">Nog geen leersessie gedaan. De eerste meting is 100% gezond.</div>
          <div class="tr" v-if="trends.length"><div class="btns"><button type="button" class="kn z" v-for="t in trends" :key="t.n" :class="{ aan: trend.n === t.n }" @click="trendNaam = t.n">{{ t.n }}</button></div>
            <svg viewBox="0 0 330 108" role="img" :aria-label="trend.n" v-if="lijn">
              <g v-for="r in lijn.raster" :key="r.t"><line x1="38" x2="316" :y1="r.y" :y2="r.y" /><text x="33" :y="r.y + 3.5" text-anchor="end">{{ r.t }}</text></g>
              <polyline :points="lijn.pt.map(c => c.x + ',' + c.y).join(' ')" />
              <circle v-for="(c, i) in lijn.pt" :key="i" :cx="c.x" :cy="c.y" r="4"><title>{{ c.t }}</title></circle>
              <text v-for="x in lijn.as" :key="'x' + x.x" :x="x.x" y="103" text-anchor="middle">{{ x.t }}</text>
              <text class="w" :x="lijn.w.x" :y="lijn.w.y - 8" text-anchor="middle">{{ lijn.w.v }}</text>
            </svg></div>
        </div>
        <div class="vak acg-bed" data-uitleg="acg-instellingen"><div class="kop"><h2>Instellingen leersessie</h2><button type="button" class="kn z acg-r" :class="{ g: vuil }" :disabled="!vuil || bezig" @click="slaOp">Opslaan</button></div>
          <div class="inst">
            <v-text-field v-model="inst.kw" label="Testvermogen" suffix="kW" inputmode="decimal" density="compact" variant="outlined" hide-details @update:model-value="vuil = true" />
            <v-text-field v-model="inst.leegV" label="Leeg bij laagste cel" suffix="V" inputmode="decimal" density="compact" variant="outlined" hide-details @update:model-value="vuil = true" />
            <v-select v-model="inst.herinnerMnd" :items="herinneringen" item-title="t" item-value="v" label="Herinnering" density="compact" variant="outlined" hide-details @update:model-value="vuil = true" />
          </div>
          <div class="l voet uitl">Houd testvermogen en leeg bij laagste cel elke sessie gelijk, dan zijn de metingen vergelijkbaar.</div></div>
      </div>
    </div>
  </div>
  <div v-else class="ress-laad"><i></i><span>Bezig met laden…</span><small>Nog geen gegevens ontvangen. RESS probeert het opnieuw.</small></div>
</template>

<script>
export default {
  // Bron: tools/accugezondheid/pagina.vue. Alle getallen en zinnen met getallen komen (vertaald) van de functie Accugezondheid (9.0).
  data() {
    return { p: null, keus: 'snel', kijk: '', vraag: '', melding: null, meldTs: 0, vuil: false, inst: { kw: '5', leegV: '3,00', herinnerMnd: 12 }, zoom: 'alles', tip: null, trendNaam: '', rendT: 'sessie', omM: '',
      maat: { smal: false, laag: false, krap: false, nauw: false, h: 600 },
      zooms: [{ v: 'alles', t: 'Hele test' }, { v: 'o', t: 'Ontladen' }, { v: 'l', t: 'Weer laden' }],
      herinneringen: [{ t: 'elke 12 maanden', v: 12 }, { t: 'elke 6 maanden', v: 6 }, { t: 'geen herinnering', v: 0 }] };
  },
  computed: {
    bezig() { return !!this.p && (this.p.loopt || this.p.gepland); },
    // loopt: de geplande of lopende leersessie, oud: een eerdere, nieuw: een moment kiezen
    zicht() {
      const p = this.p;
      if (!p) return '';
      if (this.kijk === 'oud' && p.sessie) return 'oud';
      if (this.bezig) return 'loopt';
      return this.kijk === 'nieuw' || !p.sessie ? 'nieuw' : 'oud';
    },
    beeld() { return this.zicht === 'oud' ? this.p.sessie : this.zicht === 'loopt' ? this.p : null; },
    gekozenRij() { return ((this.p || {}).keuzes || []).find(k => k.id === this.keus); },
    graf() { return this.zicht === 'nieuw' ? (this.gekozenRij && this.gekozenRij.graf) || null : this.beeld ? this.beeld.graf : null; },
    rend() { return this.zicht === 'oud' ? this.p.sessie.rend : this.p.loopt ? this.p.rend : null; },
    // Rendement van de omvormers per maand (build 77); zonder leersessie staat dat er meteen
    omI() { const l = ((this.p || {}).omvormers || {}).maanden || [], i = l.findIndex(x => x.m === this.omM); return i < 0 ? 0 : i; },
    om() { return (((this.p || {}).omvormers || {}).maanden || [])[this.omI] || null; },
    perMaand() { return !!this.om && (!this.rend || this.rendT === 'maand'); },
    kan() { const k = this.gekozenRij; return !!(k && !k.leeg && (this.keus !== 'nu' || !(this.p.bezwaren || []).length)); },
    trends() { return (this.p.trend || []).filter(t => t.p.length > 1); },
    trend() { return this.trends.find(t => t.n === this.trendNaam) || this.trends[0]; },
    lijn() {
      const t = this.trend; if (!t) return null;
      const w = t.p.map(x => x[1]), f = v => v.toFixed(t.d).replace('.', ','); let st = t.st;
      let hi = Math.ceil(Math.max(...w) / st) * st, lo = Math.floor(Math.min(...w) / st) * st;
      while ((hi - lo) / st > 3) { st *= 2; hi = Math.ceil(Math.max(...w) / st) * st; lo = Math.floor(Math.min(...w) / st) * st; }
      if (hi - lo < 2 * st) lo = hi - 2 * st;
      if (t.max !== null && hi > t.max) hi = t.max;
      const X = i => 52 + i * 246 / (t.p.length - 1), Y = v => 18 + (hi - v) / (hi - lo) * 66, raster = [];
      for (let v = hi; v >= lo - 1e-9; v -= st) raster.push({ y: Y(v), t: f(v) });
      const pt = t.p.map((x, i) => ({ x: X(i), y: Y(x[1]), v: f(x[1]) + t.e, t: x[0] + ': ' + f(x[1]) + t.e })), om = Math.max(1, Math.ceil(t.p.length / 5));
      return { raster, pt, as: pt.map((c, i) => ({ x: c.x, t: t.p[i][0] })).filter((_, i) => (t.p.length - 1 - i) % om === 0), w: pt[pt.length - 1] };
    }
  },
  watch: {
    msg(m) { this.lees(m); },
    graf() { this.plan(); },
    zoom() { this.tip = null; this.plan(); }
  },
  mounted() {
    if (this.msg) this.lees(this.msg);
    this.meetFn = () => this.meet(); window.addEventListener('resize', this.meetFn);
    this.meetTimer = setInterval(this.meetFn, 1000);
    this.$nextTick(this.meetFn);
  },
  unmounted() { window.removeEventListener('resize', this.meetFn); clearInterval(this.meetTimer); clearTimeout(this.meldTimer); if (this.kijker) this.kijker.disconnect(); },
  methods: {
    lees(m) {
      const p = m && m.payload;
      if (!p || p.type !== 'gezondheid') return;
      const was = this.p;
      this.p = p;
      if (was && (was.loopt !== p.loopt || was.gepland !== p.gepland)) { this.vraag = ''; this.kijk = ''; }
      if (p.melding && p.melding.ts !== this.meldTs) { this.meldTs = p.melding.ts; this.melding = p.melding; this.vraag = ''; clearTimeout(this.meldTimer); this.meldTimer = setTimeout(() => { this.melding = null; }, 12000); }
      if (!this.vuil && p.instellingen) this.inst = { kw: String(Math.round(p.instellingen.w / 100) / 10).replace('.', ','), leegV: Number(p.instellingen.leegV).toFixed(2).replace('.', ','), herinnerMnd: p.instellingen.herinnerMnd };
      this.$nextTick(this.meet);
    },
    // Alles in één beeld: de hoogte die er onder de titelbalk over is. Gemeten aan de kolom zelf, zodat het ook klopt met de handleiding ernaast.
    meet() {
      const el = this.$refs.acg; if (!el) return;
      if (!this.kijker && window.ResizeObserver) { this.kijker = new ResizeObserver(() => { cancelAnimationFrame(this.rit); this.rit = requestAnimationFrame(() => this.meet()); }); this.kijker.observe(el); }
      const r = el.getBoundingClientRect(), h = Math.max(520, Math.floor(window.innerHeight - r.top - 22)), smal = r.width < 860;
      const n = { smal, laag: !smal && h < 660, krap: !smal && r.width < 1450, nauw: !smal && r.width < 1180, h: r.top > 0 ? h : this.maat.h };
      if (Object.keys(n).some(k => n[k] !== this.maat[k])) this.maat = n;
      const g = this.$refs.gr, s = g ? g.clientWidth + 'x' + g.clientHeight : '';
      if (s !== this.grMaat) { this.grMaat = s; this.teken(); }
    },
    pct(x) { return x === null || x === undefined ? '-' : String(Math.round(x)) + '%'; },
    plan() { this.$nextTick(() => { this.meet(); this.teken(); }); },
    doe(actie) { this.vraag = ''; this.send({ payload: { actie, keuze: this.keus } }); },
    open(s) { if (!s.id) return; this.kijk = 'oud'; this.send({ payload: { actie: 'grafiek', id: s.id } }); },
    slaOp() { this.vuil = false; this.send({ payload: { actie: 'instellingen', w: Math.round(Number(String(this.inst.kw).replace(',', '.')) * 1000), leegV: this.inst.leegV, herinnerMnd: this.inst.herinnerMnd } }); },
    hm(ts) { return new Date(ts).toLocaleTimeString('nl-NL', { timeZone: this.p.tz, hour: '2-digit', minute: '2-digit', hour12: false }); },
    // Drie vlakken onder elkaar (vermogen, stroom, spanning) met één tijdas. Rood: de tijd zonder reserve.
    teken() {
      const el = this.$refs.gr, svg = this.$refs.svg, G = this.graf;
      if (!el || !svg || !G || !el.clientWidth || !G.st.length) return;
      const W = el.clientWidth, H = el.clientHeight, U = this.p.woord, K = { l: '#2788e5', o: '#43a047', w: '#fb8c00' };
      const deel = this.zoom === 'o' ? G.st.find(s => s[2] === 'o') : this.zoom === 'l' ? G.st[G.st.length - 1] : null;
      let a = G.st[0][0], b = G.st[G.st.length - 1][1]; if (deel) { a = deel[0]; b = deel[1]; }
      const rand = Math.max(60000, (b - a) * (deel ? .06 : .03)); a -= rand; b += rand;
      const L = 46, R = W - 14, X = t => L + (t - a) / (b - a) * (R - L), top = 22, bot = H - 20, ph = (bot - top) / 3;
      const op = l => l.map(x => [G.a + x[0] * 1000, x[1], x[2], x[3]]), gemeten = op(G.p), later = op(G.v);
      this.reeks = gemeten.map(x => x.concat(0)).concat(later.map(x => x.concat(1))); this.as = { a, b, L, R, W };
      const alle = this.reeks.length ? this.reeks : [[a, 52, 0, 0]];
      const bereik = (i, stappen, minimaal) => {
        const w = alle.map(x => x[i]); let lo = Math.min(minimaal[0], ...w), hi = Math.max(minimaal[1], ...w); const st = stappen.find(s => (hi - lo) / s <= (H > 380 ? 4.2 : 3.2)) || stappen[stappen.length - 1];
        const r = []; for (let v = Math.ceil(lo / st) * st; v <= hi + 1e-9; v += st) r.push(v); return [lo - (hi - lo) * .06, hi + (hi - lo) * .06, r];
      };
      const P = [[U.v, 3, bereik(3, [2, 5, 10, 20], [-1, 1]), '#3987e5'], [U.a, 2, bereik(2, [50, 100, 200, 400], [-20, 20]), '#d95926'], [U.u, 1, bereik(1, [1, 2, 4, 8, 10], [51, 53]), '#199e70']];
      let h = `<defs><clipPath id="acgc"><rect x="${L}" y="0" width="${Math.max(0, R - L)}" height="${H}"/></clipPath></defs><g clip-path="url(#acgc)">`;
      const vlak = (x0, x1, y, hg, extra) => `<rect x="${X(x0).toFixed(1)}" y="${y}" width="${Math.max(0, X(x1) - X(x0)).toFixed(1)}" height="${hg}" ${extra}/>`;
      G.st.forEach(s => { h += vlak(s[0], s[1], 6, 7, `rx="2" fill="${K[s[2]]}"`); if (s[2] !== 'w') h += vlak(s[0], s[1], top, bot - top, `fill="${K[s[2]]}" opacity=".07"`); });
      if (G.geen) { h += vlak(G.geen[0], G.geen[1], top - 4, bot - top + 4, 'fill="#ff1744" opacity=".26"'); G.geen.forEach(t => { h += `<line x1="${X(t)}" x2="${X(t)}" y1="${top - 4}" y2="${bot}" stroke="#ff5252" stroke-width="1.5"/>`; }); }
      h += '</g>';
      const uren = (b - a) / 36e5, st = [.25, .5, 1, 2, 3, 6, 12].find(s => uren / s <= Math.max(3, (R - L) / 62)) * 36e5;
      const nul = new Date(a); nul.setMinutes(0, 0, 0); const uur0 = Number(this.hm(nul.getTime()).slice(0, 2));
      for (let t = nul.getTime() - (uur0 * 36e5) % st; t <= b; t += st) if (t >= a) h += `<text x="${X(t).toFixed(1)}" y="${H - 6}" text-anchor="middle">${this.hm(t)}</text>`;
      P.forEach((q, i) => {
        const y0 = top + i * ph, y = v => y0 + ph - 5 - (v - q[2][0]) / (q[2][1] - q[2][0]) * (ph - 22);
        q[2][2].forEach(v => { h += `<line x1="${L}" x2="${R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="#7b8290" stroke-width="${v === 0 ? 1 : .5}" opacity=".8"/><text x="${L - 6}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${String(v).replace('-', '−')}</text>`; });
        const pad = l => { let d = '', vorig = 0; l.forEach(x => { d += (vorig && x[0] - vorig < 6e5 || vorig && l === later ? 'L' : 'M') + X(x[0]).toFixed(1) + ',' + y(x[q[1]]).toFixed(1); vorig = x[0]; }); return d; };
        h += '<g clip-path="url(#acgc)">';
        if (later.length) h += `<path d="${pad(later)}" fill="none" stroke="${q[3]}" stroke-width="1.6" stroke-dasharray="5 4" opacity=".8"/>`;
        if (gemeten.length) { h += `<path d="${pad(gemeten)}" fill="none" stroke="${q[3]}" stroke-width="2" stroke-linejoin="round"/>`; if (later.length) { const e = gemeten[gemeten.length - 1]; h += `<circle cx="${X(e[0])}" cy="${y(e[q[1]])}" r="4.5" fill="${q[3]}" class="nupunt"/>`; } }
        h += `</g><text class="ti" x="${L + 6}" y="${(y0 + 11).toFixed(1)}">${q[0]}</text>`;
      });
      if (G.geen && G.geen[1] > a && G.geen[0] < b) {
        const x0 = Math.max(L, X(G.geen[0])), x1 = Math.min(R, X(G.geen[1])), tijd = this.hm(G.geen[0]) + ' – ' + this.hm(G.geen[1]), breed = x1 - x0, een = breed >= U.geen.length * 6.6 + 96, br = een ? U.geen.length * 6.6 + 92 : Math.max(88, U.geen.length * 6.8 + 10);
        const m = Math.max(L + br / 2, Math.min(R - br / 2, (x0 + x1) / 2)), y = top + ph * 1.42;
        h += `<rect x="${m - br / 2}" y="${y - 14}" width="${br}" height="${een ? 21 : 34}" rx="4" fill="#c62828"/><text class="gn" x="${m}" y="${y}" text-anchor="middle">${U.geen}${een ? ' ' + tijd : ''}</text>` + (een ? '' : `<text class="gn" x="${m}" y="${y + 14}" text-anchor="middle">${tijd}</text>`);
      }
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = h + `<line class="kr" y1="${top}" y2="${bot}" stroke="currentColor" visibility="hidden"/>`;
    },
    wijs(e) {
      const A = this.as, svg = this.$refs.svg; if (!A || !svg || !(this.reeks || []).length) return;
      const x = e.clientX - this.$refs.gr.getBoundingClientRect().left, kr = svg.querySelector('.kr');
      if (x < A.L || x > A.R) { this.tip = null; if (kr) kr.setAttribute('visibility', 'hidden'); return; }
      const t = A.a + (x - A.L) / (A.R - A.L) * (A.b - A.a), q = this.reeks.reduce((m, z) => Math.abs(z[0] - t) < Math.abs(m[0] - t) ? z : m), f = (v, d) => v.toFixed(d).replace('.', ',').replace('-', '−');
      if (kr) { kr.setAttribute('x1', x); kr.setAttribute('x2', x); kr.setAttribute('visibility', 'visible'); }
      this.tip = { x: x > A.W - 150 ? x - 128 : x + 12, t: this.hm(q[0]) + (q[4] ? ' ' + this.p.woord.verwacht : ''), kw: f(q[3], 1) + ' kW', a: f(q[2], 0) + ' A', v: f(q[1], 1) + ' V' };
    }
  }
};
</script>

<style scoped>
.acg { display: grid; grid-template-rows: auto minmax(0, 1fr); gap: 10px; width: 100%; font-size: 13.5px; line-height: 1.35; }
.acg * { min-width: 0; box-sizing: border-box; }
.acg h2 { font-size: 15.5px; font-weight: 500; margin: 0; }
.acg .l { font-size: 12px; opacity: .75; }
.acg .rd { color: #ff8a80; } .acg .let { font-size: 12px; } .acg .rd.let { flex: 1 1 260px; }
.acg .hist .let, .acg .voet.let { color: #ffcc80; opacity: 1; }
.acg .vak { background: rgba(128,128,128,.14); border-radius: 9px; padding: 8px 12px; }
.acg .tegels { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; }
.acg .tegels .vak { padding: 6px 12px; } .acg .tegels b { font-size: 21px; display: block; line-height: 1.25; white-space: nowrap; }
.acg .tegels .l { display: block; }
.acg .tegels .rood { background: #b71c1c66; box-shadow: inset 0 0 0 1.5px #ff5252; } .acg .tegels .rood .l { opacity: 1; }
.acg .m { display: grid; grid-template-columns: minmax(0, 2.25fr) minmax(300px, 1fr); gap: 14px; min-height: 0; }
.acg .links, .acg .rechts { display: flex; flex-direction: column; gap: 9px; min-height: 0; }
.acg .kop { display: flex; gap: 6px 12px; align-items: center; flex-wrap: wrap; } .acg .acg-r { margin-left: auto; } .acg .btns { display: flex; gap: 6px; flex-wrap: wrap; }
.acg .kn { border: 1px solid rgba(128,128,128,.7); background: none; color: inherit; border-radius: 5px; padding: 5px 11px; font: inherit; font-size: 12.5px; cursor: pointer; }
.acg .kn.g { background: #a5d84a; color: #111; border-color: #a5d84a; } .acg .kn.r { color: #ff8a80; border-color: #ff8a80; } .acg .kn.z { padding: 3px 9px; } .acg .kn.z.aan { background: rgba(128,128,128,.35); }
.acg .kn:disabled { opacity: .45; cursor: default; } .acg .kn:focus-visible, .acg tr:focus-visible { outline: 2px solid #fb8c00; outline-offset: -1px; }
.acg table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
.acg th { font-size: 11.5px; font-weight: 500; opacity: .75; text-align: left; padding: 2px 6px; } .acg td { padding: 5px 6px; border-top: 1px solid rgba(128,128,128,.3); }
.acg td:last-child, .acg th:last-child { text-align: right; }
.acg .kies tr, .acg .kl { cursor: pointer; } .acg tr.aan td { background: #fb8c0022; } .acg tr.aan td:first-child { box-shadow: inset 3px 0 #fb8c00; } .acg .kies td { padding: 6px 8px; }
.acg .kies .start { display: block; padding-left: 21px; } .acg .lb { display: none; }
.acg .ro { display: inline-block; width: 13px; height: 13px; border: 2px solid currentColor; border-radius: 50%; margin-right: 8px; vertical-align: -2px; } .acg .aan .ro { border-color: #fb8c00; background: radial-gradient(#fb8c00 45%, transparent 50%); }
.acg .stap { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)) auto; gap: 8px; }
.acg .st { border-top: 4px solid #8a919d; background: rgba(128,128,128,.14); border-radius: 0 0 7px 7px; padding: 5px 9px; font-variant-numeric: tabular-nums; }
.acg .st.l { font-size: inherit; opacity: 1; border-color: #2788e5; } .acg .st.o { border-color: #43a047; } .acg .st.w { border-color: #fb8c00; } .acg .st.t { min-width: 104px; } .acg .st.nu { outline: 1px solid currentColor; }
.acg .st b { display: block; font-size: 14px; } .acg .st .l { display: block; } .acg .st .rr { display: block; margin-top: 3px; background: #c62828; color: #fff; border-radius: 4px; padding: 1px 6px; font-size: 11.5px; }
.acg .gr { flex: 1; min-height: 190px; position: relative; background: rgba(128,128,128,.09); border-radius: 9px; touch-action: pan-y; }
.acg .gr svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.acg .tip { position: absolute; top: 28px; pointer-events: none; background: #12151aee; color: #fff; border: 1px solid #4a5160; border-radius: 6px; padding: 5px 9px; font-size: 12px; white-space: nowrap; font-variant-numeric: tabular-nums; z-index: 2; }
.acg .over { display: grid; grid-template-columns: 1fr auto auto; gap: 4px 12px; align-items: center; margin-top: 6px; } .acg .voet { margin-top: 5px; }
.acg .omv th { white-space: nowrap; opacity: 1; } .acg .omv th .kn { padding: 0 7px; } .acg .omv th span { opacity: .85; }
.acg .hist { flex: 1; display: flex; flex-direction: column; gap: 4px; min-height: 96px; overflow: hidden; } .acg .hist td { padding: 4px 6px; white-space: nowrap; } .acg .scroll { overflow-y: auto; min-height: 58px; flex: 0 1 auto; }
.acg .tr { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 4px; margin-top: 4px; } .acg .tr svg { flex: 1; min-height: 0; width: 100%; }
.acg .tr text { fill: currentColor; opacity: .75; font-size: 9.5px; } .acg .tr text.w { opacity: 1; font-weight: 600; } .acg .tr line { stroke: rgba(128,128,128,.4); stroke-width: .6; } .acg .tr polyline { fill: none; stroke: #3987e5; stroke-width: 2; } .acg .tr circle { fill: #3987e5; }
.acg .inst { display: grid; grid-template-columns: .85fr 1.15fr 1.3fr; gap: 8px; margin-top: 12px; }
.acg .bevestig { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; border: 1px solid #F5A623; border-radius: 8px; padding: 6px 12px; } .acg .melding { color: #66bb6a; } .acg .melding.rd { color: #ff8a80; }
.acg.krap .st .rr { font-size: 10px; padding: 1px 3px; margin-left: -5px; margin-right: -5px; letter-spacing: -.1px; }
.acg.laag { gap: 7px; } .acg.laag .rechts, .acg.laag .links { gap: 7px; } .acg.laag .tr, .acg.laag .uitl { display: none; } .acg.laag td { padding: 3px 6px; }
.acg.nauw { font-size: 12.5px; } .acg.nauw .m { gap: 10px; } .acg.nauw .vak { padding: 6px 9px; } .acg.nauw .st { padding: 5px 7px; } .acg.nauw .rechts { overflow-y: auto; } .acg.nauw .rechts > * { flex-shrink: 0; } .acg.nauw .rechts td, .acg.nauw .rechts th { padding: 3px 4px; } .acg.nauw .rechts td:first-child { font-size: 12px; } .acg.nauw .kies td { padding: 5px 6px; } .acg.nauw .tegels .l { font-size: 11.5px; } .acg.nauw .uitl { display: none; }
.acg.nauw .over { grid-template-columns: 1fr auto; grid-auto-flow: dense; gap: 0 10px; } .acg.nauw .over > * { grid-column: 1; } .acg.nauw .over > .kn { grid-column: 2; grid-row: span 2; }
.acg.smal { display: block; } .acg.smal .tegels { grid-template-columns: 1fr 1fr; margin-bottom: 12px; } .acg.smal .m { display: block; } .acg.smal .links { margin-bottom: 14px; }
.acg.smal .stap { grid-template-columns: 1fr 1fr; } .acg.smal .gr { min-height: 340px; flex: none; } .acg.smal .acg-r { margin-left: 0; } .acg.smal .tr svg { flex: none; height: 150px; } .acg.smal .scroll { max-height: 260px; }
.acg.smal .kies thead { display: none; } .acg.smal .kies tr { display: block; padding: 6px 0; border-top: 1px solid rgba(128,128,128,.3); } .acg.smal .kies tr.aan { background: #fb8c0022; box-shadow: inset 3px 0 #fb8c00; }
.acg.smal .kies td, .acg.smal .kies tr.aan td { display: flex; justify-content: space-between; border: 0; padding: 2px 10px; background: none; box-shadow: none; text-align: left; } .acg.smal .kies tr td:first-child, .acg.smal .kies tr.aan td:first-child { justify-content: flex-start; font-weight: 500; }
.acg.smal .kies .start { padding-left: 10px; } .acg.smal .lb { display: inline; opacity: .75; font-size: 12px; } .acg.smal .inst { grid-template-columns: 1fr; }
</style>
<style>
/* De grafiek wordt in code getekend: die krijgt geen scoped opmaak */
.acg .gr text { fill: currentColor; opacity: .75; font-size: 11px; } .acg .gr text.ti { opacity: 1; font-size: 12px; font-weight: 500; } .acg .gr text.gn { fill: #fff; opacity: 1; font-weight: 700; }
.acg .inst .v-field { font-size: 13.5px; --v-field-padding-start: 9px; --v-field-padding-end: 6px; } .acg .inst .v-field-label { font-size: 13px; } .acg .inst .v-field-label--floating { font-size: 11px; letter-spacing: -.1px; margin-inline: 2px; } .acg .inst .v-field__outline__start { flex-basis: 6px; }
/* Gasten en gebruikers: alleen kijken op deze pagina (de server weigert de bediening ook) */
body.ress-kijken .acg-bed, body.ress-geen-inst .acg-bed { display: none !important; }
</style>
