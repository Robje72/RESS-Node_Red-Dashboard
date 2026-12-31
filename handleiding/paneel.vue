<template>
  <Teleport to="#app-bar-actions" v-if="balk">
    <button class="hl-vraag" :class="{ aan: open }" @click="wissel" :aria-expanded="open" :aria-label="t['ui.uitleg'] ? t['ui.uitleg'].t : 'Uitleg'">?</button>
  </Teleport>
  <Teleport to="body">
    <div class="ess-handleiding" @pointerdown.stop>
      <div v-if="kader" class="hl-kader" :style="kader"></div>

      <aside v-if="open" class="hl" :class="{ laag: laag && smal }" :aria-label="u('handleiding')">
        <div v-if="!geladen" class="hl-in"><p class="hl-dof">...</p></div>
        <template v-else>
          <div class="hl-kop"><h2>{{ tab === 'pagina' && !zoek && pag ? titel('p.' + pag) : u('handleiding') }}</h2><button class="hl-x" @click="sluit" :aria-label="u('sluit')">✕</button></div>
          <input class="hl-zoek" type="search" v-model.trim="zoek" @input="stopWijzen(); loop = null; item = ''" :placeholder="u('zoek')" :aria-label="u('zoek')">
          <div class="hl-tabs">
            <button v-for="x in tabs" :key="x" :class="{ aan: tab === x && !zoek, 'hl-toetstab': x === 'toetsen' }" @click="naarTab(x)">{{ u(x) }}</button>
          </div>
          <div class="hl-in" ref="binnen">
            <!-- Loop met me mee -->
            <template v-if="loop">
              <div class="hl-teller">{{ titel('s.' + loop.id) }} · {{ u('stap', { n: loop.n + 1, m: loop.stappen.length }) }}</div>
              <div class="hl-voort"><i v-for="(s, i) in loop.stappen" :key="i" :class="{ ja: i <= loop.n }"></i></div>
              <h3>{{ titel(stapSleutel) }}</h3>
              <div v-html="md(stapSleutel)"></div>
              <p v-if="weg" class="hl-weg">{{ u('nietzichtbaar') }}</p>
              <button class="hl-knop" :disabled="!loop.n" @click="zetStap(-1)">{{ u('vorige') }}</button>
              <button class="hl-knop vol" @click="zetStap(1)">{{ loop.n === loop.stappen.length - 1 ? u('klaar') : u('volgende') }}</button>
              <button v-if="loop.n < loop.stappen.length - 1" class="hl-knop stil" @click="stopLoop">{{ u('stop') }}</button>
            </template>

            <!-- Smal scherm: kaart onderin bij een aangewezen onderdeel -->
            <template v-else-if="laag && smal">
              <h3>{{ laagTitel }}</h3>
              <div v-html="md(laagSleutel)"></div>
              <p v-if="weg" class="hl-weg">{{ u('nietzichtbaar') }}</p>
              <button class="hl-knop vol" @click="laag = false; stopWijzen()">{{ u('terug') }}</button>
              <button class="hl-knop" @click="sluit">{{ u('sluit') }}</button>
            </template>

            <!-- Alles waar op te klikken is: één lijst met groepen -->
            <template v-else>
              <p v-if="tab === 'pagina' && !zoek && pag" class="hl-intro">{{ tekst('p.' + pag) }}</p>
              <template v-for="g in groepen" :key="g.kop">
                <div v-if="g.kop" class="hl-groep">{{ g.kop }}</div>
                <div v-for="r in g.rijen" :key="r.id" class="hl-rij" :class="{ open: item === r.id }">
                  <button @click="kies(r)" :aria-expanded="item === r.id">{{ r.titel }}<small v-if="r.sub">{{ r.sub }}</small></button>
                  <div v-if="item === r.id" class="hl-t">
                    <template v-if="r.stappen">
                      <ol><li v-for="(s, i) in r.stappen" :key="i">{{ titel(r.sleutel + '.' + (i + 1)) }}</li></ol>
                      <button class="hl-knop vol" @click="begin(r.stap)">{{ u('loop') }}</button>
                    </template>
                    <template v-else>
                      <div v-html="md(r.sleutel)"></div>
                      <p v-if="weg && !smal && !r.ga" class="hl-weg">{{ u('nietzichtbaar') }}</p>
                      <button v-if="r.ga" class="hl-knop" @click="openDeel(r.ga[0], r.ga[1])">{{ u('ganaar', { p: titel('p.' + r.ga[0]) }) }}</button>
                      <button v-else-if="r.veld || smal" class="hl-knop" @click="toon(r)">{{ u('toon') }}</button>
                    </template>
                  </div>
                </div>
              </template>
              <p v-if="zoek && !groepen.length">{{ u('niets', { q: zoek }) }}</p>
              <template v-if="tab === 'toetsen' && !zoek">
                <div v-for="(k, i) in opbouw.toetsen" :key="i" class="hl-toets"><span><kbd>{{ i === 4 || i === 5 ? '2×' : k }}</kbd><kbd v-if="i === 4 || i === 5">{{ k.slice(-1) }}</kbd></span><span>{{ titel('t.' + (i + 1)) }}</span></div>
                <p class="hl-dof">{{ u('pijltjes') }}</p>
              </template>
            </template>
          </div>
        </template>
      </aside>

      <div v-if="pop" class="hl-pop" ref="pop" role="dialog" :aria-label="pop.titel" :style="pop.stijl">
        <button class="hl-x" @click="sluitPop" :aria-label="u('sluit')">✕</button>
        <h3>{{ pop.titel }}</h3>
        <div v-html="md('v.' + pop.k)"></div>
        <dl v-if="pop.grens"><dt>{{ u('nu') }}</dt><dd><b>{{ pop.nu }}</b></dd><dt>{{ u('std') }}</dt><dd>{{ pop.std }}</dd><dt>{{ u('mag') }}</dt><dd>{{ pop.mag }}</dd></dl>
      </div>
    </div>
  </Teleport>
</template>
<script>
export default {
  // Handleiding (build 65): ? in de bovenbalk opent een zijpaneel, ? bij elk veld in Instellingen een kaartje.
  // De teksten komen uit handleiding/*.txt via tools/handleiding.py in functie b50a000000000003 en worden pas bij het eerste openen gevraagd.
  // De vertaler (5.0) slaat alles binnen .ess-handleiding over. Pagina's en velden worden aangewezen op het echte scherm.
  data() {
    return { balk: false, open: false, geladen: false, taal: '', t: {}, namen: {}, opbouw: {}, tab: 'pagina', tabs: ['pagina', 'stappen', 'meldingen', 'toetsen'],
      zoek: '', item: '', loop: null, laag: false, laagSleutel: '', laagTitel: '', smal: false, pad: '', geenInst: false, kader: null, weg: false, pop: null };
  },
  computed: {
    pag() { return Object.keys(this.opbouw.paden || {}).find(p => this.pad.endsWith(this.opbouw.paden[p])) || ''; },
    stapSleutel() { return this.loop ? 's.' + this.loop.id + '.' + (this.loop.n + 1) : ''; },
    // De rijen van het open tabblad, of de zoekresultaten van alles samen
    groepen() {
      if (!this.geladen) return [];
      const o = this.opbouw, uit = [];
      const deel = (p, d) => ({ id: 'p.' + p + '.' + d[0], sleutel: 'p.' + p + '.' + d[0], titel: this.titel('p.' + p + '.' + d[0]), pagina: p, doel: d[1] });
      const stap = (s) => ({ id: 's.' + s[0], sleutel: 's.' + s[0], titel: this.titel('s.' + s[0]), sub: this.u('nstappen', { n: s[1].length }), stappen: s[1], stap: s });
      const meld = (ga, i) => ({ id: 'm.' + (i + 1), sleutel: 'm.' + (i + 1), titel: this.titel('m.' + (i + 1)), ga: this.mag(ga[0]) ? ga : null });
      const stappen = o.stappen.filter(s => s[1].every(x => this.mag(x[0])));
      if (!this.zoek) {
        if (this.tab === 'pagina' && this.pag && this.mag(this.pag)) uit.push({ kop: '', rijen: o.paginas[this.pag].map(d => deel(this.pag, d)) });
        if (this.tab === 'stappen') uit.push({ kop: '', rijen: stappen.map(stap) });
        if (this.tab === 'meldingen') uit.push({ kop: '', rijen: o.meldingen.map(meld) });
        return uit;
      }
      const q = this.zoek.toLowerCase(), in_ = (...s) => s.join(' ').toLowerCase().includes(q);
      const erbij = (kop, rijen) => { if (rijen.length) uit.push({ kop, rijen }); };
      if (this.mag('instellingen')) erbij(this.u('velden'), Object.keys(this.namen).filter(k => in_(this.namen[k], this.tekst('v.' + k))).slice(0, 15)
        .map(k => ({ id: 'v.' + k, sleutel: 'v.' + k, titel: this.namen[k], veld: k })));
      erbij(this.u('stappen'), stappen.filter(s => in_(this.titel('s.' + s[0]), ...s[1].map((x, i) => this.titel('s.' + s[0] + '.' + (i + 1)) + ' ' + this.tekst('s.' + s[0] + '.' + (i + 1))))).map(stap));
      for (const p of Object.keys(o.paginas)) if (this.mag(p)) erbij(this.titel('p.' + p), o.paginas[p].map(d => deel(p, d)).filter(r => in_(r.titel, this.tekst(r.sleutel))));
      erbij(this.u('meldingen'), o.meldingen.map(meld).filter(r => in_(r.titel, this.tekst(r.sleutel))));
      return uit;
    },
  },
  watch: {
    open(j) { document.body.classList.toggle('hl-open', j); window.dispatchEvent(new Event('resize')); },
    laag(j) { document.body.classList.toggle('hl-laag', j && this.smal); },
    pad() { this.sluitPop(); if (!this.loop && !this.gaat) { this.stopWijzen(); this.item = ''; this.laag = false; } },
  },
  mounted() {
    this.ontvang = (m) => {
      const p = m && m.payload;
      if (!p) return;                                   // null: alleen om het bewaarde bericht te legen
      if (p.wissel) { if (this.geladen && p.wissel !== this.taal) { this.geladen = false; if (this.open) this.vraag(); } return; }
      if (!p.teksten) return;
      this.taal = p.taal; this.t = p.teksten; this.namen = p.namen; this.opbouw = p.opbouw; this.geladen = true;
      const w = this.wacht; this.wacht = null; if (w) this.$nextTick(w);
    };
    // Rechtstreeks van de socket: tekst en de null erachteraan kunnen samen binnenkomen, een watch op msg ziet dan alleen de null
    this.kanaal = 'msg-input:' + this.id;
    this.$socket.on(this.kanaal, this.ontvang);
    this.toets = (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key === 'Escape') {
        if (this.pop) { this.sluitPop(true); e.preventDefault(); } else if (this.open && !document.querySelector('.v-overlay--active, .ess-lang-menu')) { this.sluit(); e.preventDefault(); }
        return;
      }
      if (e.key !== '?') return;
      const a = document.activeElement;
      if (a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
      e.preventDefault(); this.wissel();
    };
    this.buiten = (e) => { if (this.pop && !(e.target.closest && e.target.closest('.hl-v'))) this.sluitPop(); };
    this.klikVeld = (e) => {
      const b = e.target.closest && e.target.closest('.hl-v');
      if (!b) return;
      e.preventDefault(); e.stopPropagation();
      if (this.pop && this.pop.bron === b) { this.sluitPop(); return; }
      this.metTekst(() => this.toonVeld(b));
    };
    this.maat = () => { this.smal = window.innerWidth < 1100; this.teken(); if (this.pop) this.sluitPop(); };
    this.schuift = (e) => { this.teken(); if (this.pop && !this.smal && !(e.target.closest && e.target.closest('.hl-pop'))) this.sluitPop(); };
    this.kijk = () => {
      this.balk = !!document.getElementById('app-bar-actions');
      this.pad = this.$router ? this.$router.currentRoute.value.path : location.pathname;
      this.geenInst = document.body.classList.contains('ress-geen-inst');
      this.zetVragen(); this.teken();
    };
    window.addEventListener('keydown', this.toets);
    window.addEventListener('pointerdown', this.buiten, true);
    window.addEventListener('click', this.klikVeld, true);
    window.addEventListener('resize', this.maat);
    window.addEventListener('scroll', this.schuift, true);
    this.klok = setInterval(this.kijk, 400);
    this.maat(); this.kijk();
  },
  unmounted() {
    clearInterval(this.klok); clearTimeout(this.wijsKlok);
    this.$socket.off(this.kanaal, this.ontvang);
    window.removeEventListener('keydown', this.toets);
    window.removeEventListener('pointerdown', this.buiten, true);
    window.removeEventListener('click', this.klikVeld, true);
    window.removeEventListener('resize', this.maat);
    window.removeEventListener('scroll', this.schuift, true);
    document.body.classList.remove('hl-open', 'hl-laag');
    document.querySelectorAll('.hl-v').forEach(b => b.remove());
  },
  methods: {
    // ---- teksten ----
    u(k, v) { let s = this.titel('ui.' + k); for (const x in v || {}) s = s.replace('{' + x + '}', v[x]); return s; },
    titel(k) { return (this.t[k] && this.t[k].t) || ''; },
    tekst(k) { return ((this.t[k] && this.t[k].x) || '').replace(/\*\*/g, ''); },
    md(k) {
      const s = ((this.t[k] && this.t[k].x) || '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
      return s.split(' // ').map(p => '<p>' + p.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>') + '</p>').join('');
    },
    mag(p) { return p !== 'instellingen' || !this.geenInst; },
    vraag() { this.send({ payload: { actie: 'teksten' } }); },
    metTekst(f) { if (this.geladen) f(); else { this.wacht = f; this.vraag(); } },

    // ---- paneel ----
    wissel() { if (this.open) { this.sluit(); return; } this.open = true; this.sluitPop(); this.metTekst(() => {}); },
    sluit() { this.open = false; this.loop = null; this.laag = false; this.item = ''; this.zoek = ''; this.stopWijzen(); },
    naarTab(x) { this.tab = x; this.zoek = ''; this.loop = null; this.item = ''; this.stopWijzen(); },
    kies(r) {
      if (this.item === r.id) { this.item = ''; this.stopWijzen(); return; }
      this.item = r.id;
      if (r.doel && !this.smal) this.wijsOp(r.pagina, r.doel); else this.stopWijzen();
    },
    toon(r) {
      this.laagSleutel = r.sleutel; this.laagTitel = r.titel; this.laag = true;
      if (r.veld) this.wijsOp('instellingen', this.veldKeuze(r.veld), '.nrdb-ui-group:has(#nrdb-ui-widget-a7c1e5f90b3d2304)'); else this.wijsOp(r.pagina, r.doel);
    },
    openDeel(p, id) {
      const d = this.opbouw.paginas[p].find(x => x[0] === id); if (!d) return;
      this.zoek = ''; this.tab = 'pagina'; this.item = 'p.' + p + '.' + id;
      if (this.smal) { this.laagSleutel = this.item; this.laagTitel = this.titel(this.item); this.laag = true; }
      this.wijsOp(p, d[1]);
    },
    begin(s) { this.zoek = ''; this.loop = { id: s[0], stappen: s[1], n: 0 }; this.laag = true; this.wijsStap(); },
    wijsStap() { const s = this.loop.stappen[this.loop.n]; this.wijsOp(s[0], s[1]); if (this.$refs.binnen) this.$refs.binnen.scrollTop = 0; },
    zetStap(d) { const n = this.loop.n + d; if (n >= this.loop.stappen.length) { this.stopLoop(); return; } this.loop = { ...this.loop, n }; this.wijsStap(); },
    stopLoop() { this.item = 's.' + this.loop.id; this.tab = 'stappen'; this.loop = null; this.laag = false; this.stopWijzen(); },

    // ---- aanwijzen op het echte scherm ----
    stopWijzen() { clearTimeout(this.wijsKlok); this.doel = null; this.kader = null; this.weg = false; },
    zichtbaar(sel) { return [...document.querySelectorAll(sel)].filter(e => !e.closest('.ess-handleiding') && e.getClientRects().length); },
    wijsOp(pagina, doel, terugval) {
      this.stopWijzen();
      if (pagina !== this.pag && this.$router) {
        const pad = this.opbouw.paden[pagina], r = this.$router.getRoutes().find(x => String(x.path || '').endsWith(pad));
        if (r) { this.gaat = true; this.$router.push(r.path); }
      }
      let keer = 0;
      const zoek = () => {
        const op = this.$router ? this.$router.currentRoute.value.path.endsWith(this.opbouw.paden[pagina]) : true;
        let els = op ? this.zichtbaar(doel) : [];
        if (!els.length && ++keer < 25) { if (keer === 4 && op) this.weg = true; this.wijsKlok = setTimeout(zoek, 200); return; }
        this.gaat = false; this.weg = !els.length;
        if (!els.length) { if (!terugval || !(els = this.zichtbaar(terugval)).length) return; doel = terugval; }
        const groep = els[0].closest('.nrdb-ui-group'), alle = [...document.querySelectorAll('.nrdb-layout--grid > .nrdb-ui-group')];
        if (pagina === 'instellingen' && groep) window.dispatchEvent(new CustomEvent('ress-kolom', { detail: alle.indexOf(groep) }));
        this.doel = doel; this.rol(els); this.teken();
        // Nog eens als de pagina klaar is met opschuiven (paneel net open, andere pagina)
        this.wijsKlok = setTimeout(() => { const e = this.zichtbaar(doel); if (e.length) { this.rol(e); this.teken(); } }, 500);
      };
      this.$nextTick(zoek);   // eerst de kaart onderin en de ruimte eronder laten tekenen
    },
    vak(els) {
      const R = els.map(e => e.getBoundingClientRect());
      return { l: Math.min(...R.map(r => r.left)), t: Math.min(...R.map(r => r.top)), r: Math.max(...R.map(r => r.right)), b: Math.max(...R.map(r => r.bottom)) };
    },
    // Het onderdeel in het vrije deel van het scherm zetten (onder de bovenbalk, op een smal scherm boven de kaart)
    rol(els) {
      const a = this.vak(els), boven = 60, onder = this.smal && this.laag ? window.innerHeight * 0.46 : window.innerHeight - 16;
      if (a.t >= boven && a.b <= onder) return;
      const h = a.b - a.t, wens = h > onder - boven ? boven : boven + (onder - boven - h) / 2;
      let p = els[0].parentElement;
      while (p && p !== document.body && !(p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY))) p = p.parentElement;
      (p && p !== document.body ? p : window).scrollBy({ top: a.t - wens });
    },
    teken() {
      if (!this.doel) { if (this.kader) this.kader = null; return; }
      const els = this.zichtbaar(this.doel);
      if (!els.length) { this.kader = null; return; }
      const a = this.vak(els), s = { left: a.l - 5 + 'px', top: a.t - 5 + 'px', width: a.r - a.l + 10 + 'px', height: a.b - a.t + 10 + 'px' };
      if (JSON.stringify(s) !== JSON.stringify(this.kader)) this.kader = s;
    },

    // ---- ? bij elk veld in Instellingen ----
    sleutel(e) { const d = e.dataset; return d.veld || (d.af ? 'af:' + (d.af.startsWith('gs-') ? 'gs' : d.af) : (d.form || '').replace('form-row-', '')); },
    veldKeuze(k) { return k === 'af:gs' ? '[data-af^="gs-"]' : k.startsWith('af:') ? '[data-af="' + k.slice(3) + '"]' : '[data-veld="' + k + '"], [data-form="form-row-' + k + '"]'; },
    zetVragen() {
      if (this.geenInst || !this.pad.endsWith('/instellingen')) return;
      document.querySelectorAll('[data-form^="form-row-"], .ess-af[data-af], [data-veld]').forEach(e => {
        e.classList.add('hl-ouder');                    // elke keer: het formulier zet zijn eigen classes soms opnieuw
        if (e.querySelector(':scope > .hl-v')) return;
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'hl-v ess-handleiding'; b.textContent = '?';
        b.setAttribute('aria-label', 'Uitleg');
        e.appendChild(b);
      });
    },
    naam(e, k) {
      const l = e.querySelector('.ess-af-label') || e.querySelector('label'), s = l ? l.textContent : '';
      return (s || this.namen[k] || k).replace(/^\*\s*/, '').replace(/\s*\([^)]*\)\s*$/, '').trim();
    },
    invoer(k) { const e = document.querySelector('[data-form="form-row-' + k + '"] input'); return e ? e.value : ''; },
    // Standaard en grenzen staan zonder taal in opbouw.json; {veld} neemt de waarde van dat veld over
    grens(s, eenheid) {
      s = s.replace(/\{(\w+)\}/g, (_, k) => this.invoer(k) || this.opbouw.velden[k][0]);
      const cijfer = /\d$/.test(s) && !/[p*]/.test(s);
      const w = [['aan of uit', 'aanofuit'], ['geldige formule', 'formule'], ['UU:MM', 'uumm'], ['aansluitlimiet', 'grens'], ['gemeten', 'gemeten'], [' t/m ', 'tm'], [' of ', 'of']];
      for (const [a, b] of w) s = s.split(a).join(a[0] === ' ' ? ' ' + this.u(b) + ' ' : this.u(b));
      if (s === 'aan' || s === 'uit') return this.u(s);
      if (this.taal === 'en') s = s.replace(/(\d),(\d)/g, '$1.$2');
      return s + (cijfer ? eenheid : '');
    },
    toonVeld(b) {
      const e = b.parentElement, k = this.sleutel(e);
      if (!this.t['v.' + k]) return;
      const g = this.opbouw.velden[k], i = e.querySelector('input'), eh = (e.querySelector('.ess-eenheid') || {}).textContent || '', E = eh && !/:/.test(eh) ? ' ' + eh : '';
      let nu = '';
      if (g && i) {
        if (i.type === 'checkbox') nu = this.u(i.checked ? 'aan' : 'uit');
        else { const w = i.value.trim(); nu = w === '' ? this.u('leeg') : (this.taal !== 'en' && /^-?\d+\.\d+$/.test(w) ? w.replace('.', ',') : w) + (/^-?[\d.,]+$/.test(w) ? E : ''); }
      }
      document.querySelectorAll('.hl-v.aan').forEach(x => x.classList.remove('aan'));
      b.classList.add('aan');
      this.pop = { k, bron: b, titel: this.naam(e, k), grens: !!g, nu, std: g ? this.grens(g[0], E) : '', mag: g ? this.grens(g[1], E) : '', stijl: { visibility: 'hidden' } };
      this.$nextTick(() => {
        const p = this.$refs.pop; if (!p) return;
        if (!this.smal) {
          const r = b.getBoundingClientRect(), breed = window.innerWidth - (this.open ? document.querySelector('.hl').offsetWidth : 0);
          let x = r.right - 330; if (x < 8) x = r.left - 10;
          x = Math.max(8, Math.min(x, breed - 350));
          const h = p.offsetHeight, y = r.bottom + 10 + h > window.innerHeight && r.top - h - 10 > 50 ? r.top - h - 10 : r.bottom + 10;
          this.pop = { ...this.pop, stijl: { left: x + 'px', top: Math.max(50, Math.min(y, window.innerHeight - h - 8)) + 'px' } };
        } else this.pop = { ...this.pop, stijl: {} };
        p.querySelector('.hl-x').focus({ preventScroll: true });
      });
    },
    sluitPop(terug) { if (!this.pop) return; const b = this.pop.bron; b.classList.remove('aan'); this.pop = null; if (terug === true && b.isConnected) b.focus({ preventScroll: true }); },
  },
};
</script>
<style>
/* Even breed als één kolom van Instellingen: (scherm - 12 px rand - 3 x 6 px tussenruimte) / 4, plus 6 px. De andere drie kolommen houden zo hun breedte (build 67) */
body { --hl-breed: calc((100vw - 30px) / 4 + 6px); }
#app-bar-actions { display: flex; align-items: center; }
.hl-vraag { order: 99; width: 30px; height: 30px; margin: 0 6px 0 10px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.45); background: transparent; color: inherit; font-size: 16px; font-weight: 700; cursor: pointer; line-height: 1; flex: none; }
.hl-vraag:hover, .hl-vraag.aan { border-color: #64b5f6; color: #64b5f6; }
.ess-handleiding { color: #fff; font: 14px/1.45 Roboto, Helvetica, Arial, sans-serif; }
.ess-handleiding button { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; letter-spacing: normal; }
.ess-handleiding :focus-visible, .hl-vraag:focus-visible, .hl-v:focus-visible { outline: 2px solid #64b5f6; outline-offset: 2px; }
.hl-kader { position: fixed; z-index: 1700; border: 3px solid #64b5f6; border-radius: 8px; pointer-events: none; box-shadow: 0 0 0 200vmax rgba(8,10,13,.48); box-sizing: border-box; }
.hl { position: fixed; z-index: 1800; right: 0; top: 0; bottom: 0; width: var(--hl-breed); background: #1e2229; border-left: 1px solid #4a5160; display: flex; flex-direction: column; box-sizing: border-box; }
.hl *, .hl-pop * { box-sizing: border-box; }
.hl-kop { display: flex; align-items: center; gap: 10px; padding: 12px 12px 8px 18px; }
.hl-kop h2 { font-size: 18px; font-weight: 600; margin: 0 auto 0 0; line-height: 1.3; }
.ess-handleiding .hl-x { width: 32px; height: 32px; border: 1px solid #4a5160; border-radius: 50%; flex: none; font-size: 14px; }
.ess-handleiding .hl-zoek { margin: 0 18px 10px; height: 40px; border: 1px solid #4a5160; border-radius: 8px; background: #14171c; color: #fff; font: inherit; font-size: 16px; padding: 0 12px; flex: none; }
.hl-zoek::placeholder { color: #8b95a5; opacity: 1; }
.hl-tabs { display: flex; flex-wrap: wrap; border-bottom: 1px solid #2e3440; padding: 0 10px; flex: none; }
.ess-handleiding .hl-tabs button { padding: 9px 7px 10px; color: #a9b0bb; border-bottom: 2px solid transparent; margin-bottom: -1px; white-space: nowrap; }
.ess-handleiding .hl-tabs button.aan { color: #fff; border-color: #64b5f6; font-weight: 600; }
.hl-in { overflow: auto; padding: 14px 18px 28px; flex: 1; overscroll-behavior: contain; }
.hl-in p { margin: 0 0 10px; }
.hl-intro { color: #d5d9e0; font-size: 15px; }
.hl-dof { color: #a9b0bb; margin-top: 12px !important; }
.hl-weg { color: #ffb74d; }
.hl-rij { border-top: 1px solid #2e3440; } .hl-rij:last-child { border-bottom: 1px solid #2e3440; }
.ess-handleiding .hl-rij > button { width: 100%; text-align: left; padding: 11px 26px 11px 0; font-size: 15px; position: relative; }
.hl-rij > button::after { content: ""; position: absolute; right: 6px; top: 50%; width: 7px; height: 7px; border: solid #a9b0bb; border-width: 0 2px 2px 0; transform: translateY(-70%) rotate(45deg); }
.ess-handleiding .hl-rij.open > button { font-weight: 600; } .hl-rij.open > button::after { transform: translateY(-20%) rotate(225deg); }
.hl-rij > button small { display: block; color: #a9b0bb; font-weight: 400; font-size: 12.5px; }
.hl-t { padding: 0 0 8px; color: #d5d9e0; } .hl-t ol { margin: 0 0 12px; padding-left: 20px; }
.ess-handleiding .hl-knop { border: 1px solid #64b5f6; color: #90caf9; border-radius: 18px; padding: 7px 14px; font-weight: 600; margin: 0 8px 8px 0; }
.ess-handleiding .hl-knop.vol { background: #1e88e5; border-color: #1e88e5; color: #fff; }
.ess-handleiding .hl-knop.stil { border-color: #4a5160; color: #fff; }
.ess-handleiding .hl-knop:disabled { opacity: .35; cursor: default; }
.hl-groep { font-size: 12.5px; color: #a9b0bb; margin: 16px 0 6px; } .hl-groep:first-child { margin-top: 0; }
.hl kbd { display: inline-block; font: inherit; font-size: 13px; border: 1px solid #4a5160; border-radius: 5px; padding: 3px 8px; margin-right: 4px; background: #2b3240; color: #fff; white-space: nowrap; box-shadow: none; }
.hl-toets { display: grid; grid-template-columns: 92px 1fr; gap: 12px; align-items: center; padding: 9px 0; border-top: 1px solid #2e3440; }
.hl-teller { color: #a9b0bb; font-size: 13px; margin-bottom: 4px; } .hl-in h3 { font-size: 17px; margin: 0 0 6px; }
.hl-voort { display: flex; gap: 5px; margin: 2px 0 14px; } .hl-voort i { height: 4px; flex: 1; border-radius: 2px; background: #3a404a; } .hl-voort i.ja { background: #64b5f6; }
.hl-ouder { position: relative; }
button.hl-v { position: absolute; right: 5px; top: -9px; width: 18px; height: 18px; border-radius: 50%; border: 1px solid #7d8796; background: #1e2229; color: #c3c8d0; font: 700 11px/1 Roboto, Helvetica, Arial, sans-serif; padding: 0; cursor: pointer; z-index: 3; display: grid; place-items: center; }
.hl-v::after { content: ""; position: absolute; inset: -9px; }
button.hl-v:hover, button.hl-v.aan { border-color: #64b5f6; color: #64b5f6; }
.hl-ouder:has(.v-switch) > button.hl-v { top: 50%; margin-top: -9px; }
html body .ess-af.hl-ouder { overflow: visible !important; }
html body .ess-af.hl-ouder .ess-af-label { max-width: calc(100% - 38px) !important; }
html body .hl-ouder .v-field__outline__notch { max-width: calc(100% - 42px) !important; }
.hl-pop { position: fixed; z-index: 1900; width: 340px; max-height: calc(100vh - 60px); overflow: auto; background: #262b34; border: 1px solid #4a5160; border-radius: 10px; padding: 14px 16px; box-shadow: 0 12px 30px rgba(0,0,0,.55); box-sizing: border-box; }
.hl-pop h3 { margin: 0 36px 6px 0; font-size: 16px; } .ess-handleiding .hl-pop .hl-x { position: absolute; right: 8px; top: 8px; border: 0; }
.hl-pop p { margin: 0 0 10px; color: #d5d9e0; }
.hl-pop dl { display: grid; grid-template-columns: auto 1fr; gap: 4px 16px; margin: 0 0 4px; padding-top: 9px; border-top: 1px solid #4a5160; }
.hl-pop dt { color: #a9b0bb; } .hl-pop dd { margin: 0; overflow-wrap: anywhere; }
@media (min-width: 1100px) {
  body.hl-open .v-app-bar { width: calc(100% - var(--hl-breed)) !important; }
  body.hl-open .v-main { padding-right: var(--hl-breed) !important; }
}
@media (max-width: 1099px) {
  .hl { left: 0; width: auto; border-left: 0; }
  .hl.laag { top: auto; max-height: 52vh; border-top: 2px solid #64b5f6; border-radius: 14px 14px 0 0; box-shadow: 0 -10px 30px rgba(0,0,0,.5); }
  .hl.laag .hl-kop, .hl.laag .hl-zoek, .hl.laag .hl-tabs { display: none; } .hl.laag .hl-in { padding-bottom: 18px; }
  body.hl-laag .v-main { padding-bottom: 54vh !important; }
  .ess-handleiding .hl-tabs button { padding: 11px 9px 12px; }
  button.hl-v { width: 22px; height: 22px; top: -11px; }
  .hl-pop { left: 0; right: 0; bottom: 0; top: auto; width: auto; max-height: 70vh; border-radius: 14px 14px 0 0; padding-bottom: 24px; }
}
@media (hover: none) and (max-width: 1099px) { .hl-toetstab { display: none; } }
</style>
