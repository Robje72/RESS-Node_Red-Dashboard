<template>
  <Teleport to="body">
    <div v-if="w && !open" class="vl-achter" role="alertdialog" :aria-label="w.kop">
      <div class="vl vl-w" data-kijk>
        <div class="vl-wk"><b>!</b><strong>{{ w.kop }}</strong></div>
        <p>{{ w.tekst }}</p>
        <div class="vl-wr"><template v-for="(r, i) in w.regels" :key="i"><span>{{ r[0] }}</span><b>{{ r[1] }}</b></template></div>
        <p class="vl-stil">{{ w.wat }}</p>
        <div class="vl-wv"><button data-kijk type="button" @click="zie">{{ w.gezien }}</button><button data-kijk type="button" class="h" @click="naar">{{ w.bekijk }}</button></div>
      </div>
    </div>
    <div v-if="open" class="vl-achter" @click.self="dicht">
      <div class="vl vl-v" role="dialog" :aria-label="v ? v.t.titel : 'Verloop'" data-kijk>
        <div class="vl-kop"><h2>{{ v ? v.t.titel : 'Verloop' }}</h2><div v-if="v">
          <button data-kijk type="button" :aria-label="v.t.vorige" @click="stap(-1)">‹</button><span class="vl-dag">{{ dmj(v.dag) }}</span><button data-kijk type="button" :aria-label="v.t.volgende" :disabled="v.dag >= v.vandaag" @click="stap(1)">›</button>
          <button data-kijk type="button" class="vl-x" @click="dicht">{{ v.t.sluit }} ✕</button></div><button v-else data-kijk type="button" class="vl-x" aria-label="✕" @click="dicht">✕</button></div>
        <div v-if="!v" class="vl-laad"><i></i></div>
        <template v-else>
          <div class="vl-kaarten"><div v-for="c in v.kaarten" :key="c.k" :class="c.kleur"><small>{{ c.l }} ({{ c.sub }})</small>
            <div class="vl-g">{{ n(c.w, 1) }} <small>{{ v.t.van }} {{ n(c.p, 1) }} kWh</small></div>
            <div class="vl-m"><i :style="{ width: c.p ? Math.min(100, c.w / c.p / 1.2 * 100) + '%' : 0 }"></i><u></u></div>
            <div class="vl-pct"><b>{{ pct(c.pct) }}</b><small>{{ v.t.dagen7 }}: {{ pct(c.week) }}</small></div></div></div>
          <div v-if="v.af.length || v.zonder" class="vl-let"><div v-for="(a, i) in v.af" :key="i"><b :class="a.k">{{ a.l }}:</b> {{ a.t }}</div><div v-if="v.zonder" class="vl-stil">{{ v.t.zonder }}</div></div>
          <div class="vl-balken"><template v-for="b in [[2, v.t.gepland], [3, v.t.echt]]" :key="b[0]"><span>{{ b[1] }}</span><div class="vl-b"><i v-for="(k, i) in balk(b[0])" :key="i" :style="{ background: k }"></i></div></template>
            <span></span><div class="vl-as"><span v-for="(u, i) in v.eindUur" :key="i">{{ u }}</span></div></div>
          <div class="vl-filter"><button v-for="f in ['alles', 'laden', 'ontladen', 'wacht', 'afw']" :key="f" data-kijk type="button" :class="{ a: filter === f }" @click="filter = f; vouw = {}">{{ v.t[f] }}</button></div>
          <div class="vl-tabel"><table v-if="lijst.length"><thead><tr><th></th><th colspan="2">{{ v.t.stand }}</th><th colspan="2" class="l m">{{ v.t.accu }}</th><th colspan="2" class="l m">{{ v.t.zon }}</th><th colspan="2" class="l m">{{ v.t.huis }}</th><th class="l">SoC</th><th></th></tr>
            <tr><th>{{ v.t.vanaf }}</th><th>{{ v.t.gepland }}</th><th>{{ v.t.echt }}</th><template v-for="i in 3" :key="i"><th class="n l">{{ v.t.gepland }}</th><th class="n">{{ v.t.echt }}</th></template><th class="l"></th><th>{{ v.t.reden }}</th></tr></thead>
            <tbody><template v-for="(r, i) in lijst" :key="i">
              <tr v-if="r.groep" class="v"><td colspan="11"><button data-kijk type="button" @click="vouw[r.id] = !vouw[r.id]">{{ vouw[r.id] ? '▾' : '▸' }} {{ r.van }}–{{ r.tot }} · {{ r.n }} {{ v.t.volgens }}</button></td></tr>
              <tr v-else :class="r[11]"><td>{{ r[1] }}</td><td><span v-if="r[2] !== null" class="vl-s"><i :style="{ background: K[r[2]] }"></i>{{ naam(r[2]) }}</span><template v-else>-</template></td><td><span v-if="r[3] !== null" class="vl-s"><i :style="{ background: K[r[3]] }"></i>{{ naam(r[3]) }}</span><template v-else>-</template></td>
                <td class="n l">{{ n(r[4], 2) }}</td><td class="n">{{ n(r[5], 2) }}</td><td class="n l">{{ n(r[6], 2) }}</td><td class="n">{{ n(r[7], 2) }}</td><td class="n l">{{ n(r[8], 2) }}</td><td class="n">{{ n(r[9], 2) }}</td><td class="n l">{{ r[10] === null ? '-' : r[10] + '%' }}</td><td :class="{ 'vl-stil': !r[11] || r[11] === 'goed' }">{{ r[12] }}</td></tr>
            </template></tbody></table>
            <p v-else class="vl-stil">{{ v.rijen.length ? v.t.geen : v.t.leeg }}</p></div>
        </template>
      </div>
    </div>
  </Teleport>
</template>
<script>
export default {
  // Verloop en waarschuwing (build 80, uit tools/verloop/venster.vue). Op alle pagina's aanwezig; de knop op de pagina RESS opent het met window-event "ress-verloop".
  // Alleen kijken: er gaat niets naar de sturing. "Gezien" geldt voor deze browser; komt er weer een gemist kwartier bij, dan verschijnt de waarschuwing opnieuw.
  data() { return { w: null, v: null, open: false, filter: 'alles', vouw: {}, K: ['#fb8c00', '#1e88e5', '#43a047', '#8e24aa', '#6b7280'] }; },
  watch: { msg(m) {
    const p = m && m.payload; if (!p) return;
    if (p.type === 'waarschuwing') {
      this.laatste = p.item; let g = null; try { g = localStorage.getItem('ress-gezien'); } catch (e) { /* geen opslag */ }
      this.w = p.item && g !== p.item.sleutel ? p.item : null;
      window.dispatchEvent(new CustomEvent('ress-waarschuwing', { detail: !!p.item }));
      if (this.open && this.v && this.v.dag === this.v.vandaag && p.controle && p.controle !== this.controle) this.vraag(null);
      this.controle = p.controle || this.controle;
    } else if (p.type === 'verloop' && this.open && (!p.socket || !this.$socket || this.$socket.id === p.socket)) { if (!this.v || this.v.dag !== p.dag) this.vouw = {}; this.v = p; }
  } },
  computed: {
    // Aaneengesloten kwartieren volgens planning staan in een regel die je kunt openklappen
    lijst() {
      const F = { laden: 1, ontladen: 2, wacht: 0 }, goed = r => r[11] === 'goed' && !(r[11] === null);
      const R = this.v.rijen.filter(r => this.filter === 'alles' ? true : this.filter === 'afw' ? r[11] && r[11] !== 'goed' : (r[2] !== null ? r[2] : r[3]) === F[this.filter]), uit = [];
      for (let i = 0; i < R.length;) {
        let j = i; while (j < R.length && goed(R[j]) && (j === i || R[j][0] === R[j - 1][0] + 1)) j++;
        if (j - i < 3) { uit.push(R[i]); i++; continue; }
        const id = R[i][0]; uit.push({ groep: true, id, van: R[i][1], tot: this.na(R[j - 1]), n: j - i }); if (this.vouw[id]) uit.push(...R.slice(i, j)); i = j;
      }
      return uit;
    }
  },
  mounted() {
    this.doeOpen = (e) => { this.open = true; this.filter = 'alles'; this.vraag((e && e.detail) || null); };
    this.toets = (e) => { if (e.key !== 'Escape' || !(this.open || this.w)) return; if (this.open) this.dicht(); else this.zie(); e.stopPropagation(); e.preventDefault(); };
    this.stand = () => { window.dispatchEvent(new CustomEvent('ress-waarschuwing', { detail: !!this.laatste })); };
    window.addEventListener('ress-verloop', this.doeOpen); window.addEventListener('ress-verloop-stand', this.stand); window.addEventListener('keydown', this.toets, true);
    this.send({ topic: 'stand' });
  },
  unmounted() { window.removeEventListener('ress-verloop', this.doeOpen); window.removeEventListener('ress-verloop-stand', this.stand); window.removeEventListener('keydown', this.toets, true); },
  methods: {
    vraag(dag) { this.send({ topic: 'verloop', dag: dag || (this.v && this.open ? this.v.dag : null), socket: (this.$socket && this.$socket.id) || null }); },
    stap(n) { this.vraag(new Date(Date.parse(this.v.dag + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10)); },
    dicht() { this.open = false; this.v = null; },
    zie() { try { localStorage.setItem('ress-gezien', this.w.sleutel); } catch (e) { /* geen opslag */ } this.w = null; },
    naar() { const d = this.w.dag; this.zie(); this.doeOpen({ detail: d }); },
    dmj(d) { return d.split('-').reverse().join('-'); },
    na(r) { const m = (Number(r[1].slice(0, 2)) * 60 + Number(r[1].slice(3)) + 15) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); },
    n(x, d) { if (x === null || x === undefined) return '-'; const t = Math.abs(x).toFixed(d); return (x < 0 && Number(t) ? '−' : '') + (this.v.taal === 'en' ? t : t.replace('.', ',')); },
    pct(x) { return x === null || x === undefined ? '-' : (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x) + '%'; },
    naam(m) { return [this.v.t.wacht, this.v.t.laden, this.v.t.ontladen, 'Dynamic ESS', 'RESS 0'][m]; },
    balk(k) { const b = Array(this.v.totaal).fill('transparent'); this.v.rijen.forEach(r => { if (r[k] !== null) b[r[0]] = this.K[r[k]]; }); return b; }
  }
};
</script>
<style>
.vl-achter { position: fixed; inset: 0; z-index: 2390; background: rgba(0,0,0,.6); display: flex; align-items: center; justify-content: center; padding: 16px; }
.vl { background: #23282f; color: #f1f3f5; border: 1px solid #4a5160; border-radius: 10px; box-shadow: 0 16px 50px rgba(0,0,0,.7); font-size: 14px; line-height: 1.45; max-height: 100%; overflow: auto; }
.vl button { background: #2b3038; color: inherit; border: 1px solid #4a5160; border-radius: 5px; min-height: 34px; padding: 4px 14px; font: inherit; cursor: pointer; }
.vl button:disabled { opacity: .35; cursor: default; }
.vl button:focus-visible { outline: 2px solid #8ab4f8; outline-offset: 1px; }
.vl small, .vl-stil { color: #a7b0ba; }
.vl small { font-size: 12.5px; }
.vl-w { width: 480px; max-width: 100%; padding: 20px 22px; border-color: #ef5350; }
.vl-wk { display: flex; align-items: center; gap: 12px; font-size: 18px; margin-bottom: 8px; }
.vl-wk b { flex: none; width: 26px; height: 26px; border-radius: 50%; background: #e53935; color: #fff; text-align: center; line-height: 26px; }
.vl-wr { display: grid; grid-template-columns: auto 1fr; gap: 6px 16px; margin: 14px 0; padding: 12px 14px; background: #1b1f24; border-radius: 6px; }
.vl-wr span { color: #a7b0ba; }
.vl-wr b { font-weight: 500; }
.vl-wv { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; margin-top: 16px; }
.vl button.h, .vl-filter button.a { background: #5e35b1; border-color: #7e57c2; color: #fff; }
.vl-v { width: 1180px; max-width: 100%; padding: 18px 22px; }
.vl-kop { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }
.vl-kop h2 { font-size: 20px; font-weight: 500; margin: 0; }
.vl-kop > div { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.vl-dag { min-width: 92px; text-align: center; font-variant-numeric: tabular-nums; }
.vl-laad { padding: 60px; text-align: center; }
.vl-laad i { display: inline-block; width: 30px; height: 30px; border-radius: 50%; border: 3px solid rgba(128,128,128,.35); border-top-color: #2196f3; animation: ress-draai .9s linear infinite; }
.vl-kaarten { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; margin: 14px 0 12px; }
.vl-kaarten > div { background: #1b1f24; border: 1px solid #3a414b; border-radius: 8px; padding: 10px 14px; }
.vl-kaarten > .rood { border-color: #ef5350; } .vl-kaarten > .oranje { border-color: #ffb020; }
.vl-kaarten .rood b, .vl-let .rood { color: #ff8a86; } .vl-kaarten .oranje b, .vl-let .oranje { color: #ffb020; }
.vl-g { font-size: 22px; margin: 3px 0 7px; }
.vl-m { position: relative; height: 7px; border-radius: 4px; background: #343a43; margin-bottom: 7px; }
.vl-m i { display: block; height: 7px; border-radius: 4px; background: #7f8b99; }
.vl-m u { position: absolute; left: 83.3%; top: -3px; width: 2px; height: 13px; background: #fff; }
.vl-pct { display: flex; justify-content: space-between; align-items: center; }
.vl-let { background: #1b1f24; border-radius: 6px; padding: 9px 14px; margin-bottom: 12px; }
.vl-balken { display: grid; grid-template-columns: max-content 1fr; gap: 5px 10px; align-items: center; color: #b8c0ca; }
.vl-b { display: flex; height: 15px; background: #343a43; border-radius: 3px; overflow: hidden; }
.vl-b i { flex: 1 1 0; }
.vl-as { display: flex; justify-content: space-between; font-size: 12px; }
.vl-filter { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0; }
.vl-tabel { overflow-x: auto; }
.vl table { width: 100%; border-collapse: collapse; }
.vl th, .vl td { text-align: left; padding: 6px 9px; border-bottom: 1px solid #343a43; font-weight: 400; white-space: nowrap; }
.vl th { color: #b8c0ca; font-size: 13px; }
.vl .n { text-align: right; font-variant-numeric: tabular-nums; } .vl .m { text-align: center; } .vl .l { border-left: 1px solid #3a414b; }
.vl tr.rood td { background: #47211f; } .vl tr.oranje td { background: #40321a; } .vl tr.v td { background: #1e2228; padding: 0; }
.vl tr.v button { background: none; border: none; color: #8ab4f8; width: 100%; text-align: left; padding: 6px 9px; }
.vl-s i { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 6px; }
@media (max-width: 600px) { .vl-achter { padding: 6px; } .vl-v { padding: 12px; } .vl-kaarten { grid-template-columns: 1fr 1fr; gap: 8px; } .vl-kaarten > div { padding: 8px 10px; } .vl-g { font-size: 18px; } }
</style>
