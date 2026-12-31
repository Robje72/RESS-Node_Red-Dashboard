<template>
  <Teleport to="body">
    <div v-if="uit" class="ress-uit" role="alert">
      <div class="ru">
        <div class="ru-i"><v-icon icon="mdi-power" size="56"></v-icon></div>
        <h2>{{ uit.kop }}</h2>
        <div>{{ uit.sinds }}</div><div>{{ uit.wat }}</div>
        <div class="ru-d">{{ uit.dess.l }}: <b>{{ uit.dess.w }}</b></div>
        <div :class="'ru-' + uit.los.k"><template v-if="uit.los.k === 'ok'">✓ </template>{{ uit.los.t }}</div>
        <div>{{ uit.timer }}</div>
        <div class="ru-s"><b>{{ uit.stat.kop }}</b><small>{{ uit.stat.sub }}</small>
          <div class="ru-g"><div v-for="r in uit.stat.rij" :key="r.l"><small>{{ r.l }}</small><b>{{ r.w }}</b></div></div></div>
        <small>{{ uit.hoe }}</small>
      </div>
    </div>
    <div v-if="leer && pop" class="ress-leerpop" ref="pop" role="alertdialog" :aria-label="leer.kop" :style="{ left: pop.x + 'px', top: pop.y + 'px' }">
      <b>{{ leer.kop }}</b><p>{{ leer.tekst }}<template v-if="kijker"><br>{{ leer.beheer }}</template></p>
      <button type="button" class="n" @click="naar">{{ leer.naar }}</button><button type="button" @click="pop = null">{{ leer.sluit }}</button>
    </div>
  </Teleport>
</template>

<script>
export default {
  // Op alle pagina's (build 69). RESS uit (hoofdschakelaar): alleen de melding, menu en taal blijven werken.
  // Leersessie loopt: alles wat bedient of wijzigt is grijs en geeft een pop-up. Rondkijken blijft werken; kijkknoppen staan in VRIJ of hebben data-kijk.
  // De flows weigeren zelf ook (tools/hoofdschakelaar). Een nieuwe knop valt hier dus vanzelf onder.
  data() { return { uit: null, leer: null, pop: null, kijker: false }; },
  watch: { msg: { immediate: true, handler(m) { const p = m && m.payload; if (!p || p.type !== 'ress') return; this.uit = p.uit; this.leer = p.leer; if (!p.leer) this.pop = null; this.pas(); } } },
  mounted() {
    this.BEDIEN = 'button, a[role=button], input, select, textarea, label, [role=button], [role=radio], [role=switch], [role=slider], [role=combobox], .v-selection-control, .v-field, .lp-optie';
    this.VRIJ = '[data-kijk], [data-kijk] *, .ress-leerpop *, .v-navigation-drawer *, .v-app-bar *, #app-bar-actions *, .ess-handleiding *, [class^="hl-"], [class*=" hl-"], .ess-lang-menu *, #ress-afmelden *, #ress-knoppen *, .ess-pijl, .ress-kol *';
    this.soorten = ['pointerdown', 'mousedown', 'touchstart', 'click', 'dblclick', 'beforeinput', 'change', 'keydown'];
    this.vang = (e) => this.stop(e);
    this.soorten.forEach(s => window.addEventListener(s, this.vang, true));
    this.klok = setInterval(() => this.pas(), 1000);
    this.pas();
  },
  unmounted() { this.soorten.forEach(s => window.removeEventListener(s, this.vang, true)); clearInterval(this.klok); this.uit = this.leer = null; this.pas(); },
  methods: {
    pagina() { return String((this.$route && this.$route.path) || '').replace(/\/+$/, '').split('/').pop(); },
    dicht(el) {
      if (!el || !el.closest || !el.matches(this.BEDIEN) || el.matches(this.VRIJ)) return false;
      const p = this.pagina();
      if (p === 'statistieken' || p === 'jkbms') return false;                     // hier valt alleen te kijken
      if (p === 'accugezondheid') return !!el.closest('[data-uitleg="acg-overnemen"], [data-uitleg="acg-instellingen"], .v-overlay-container');
      return !!el.closest('.v-main, .v-overlay-container');
    },
    pas() {
      const h = document.querySelector('.v-main'); if (!h || !this.BEDIEN) return;
      if (this.uit) h.setAttribute('inert', ''); else h.removeAttribute('inert');
      document.body.classList.toggle('ress-leer', !!this.leer);
      this.kijker = document.body.classList.contains('ress-kijken') || document.body.classList.contains('ress-geen-inst');
      document.querySelectorAll('[data-dicht]').forEach(el => { if (!this.leer || !this.dicht(el)) el.removeAttribute('data-dicht'); });
      if (this.leer) document.querySelectorAll('.v-main, .v-overlay-container').forEach(w => w.querySelectorAll(this.BEDIEN).forEach(el => { if (!el.hasAttribute('data-dicht') && this.dicht(el)) el.setAttribute('data-dicht', ''); }));
    },
    stop(e) {
      if (!this.leer) return;
      if (e.type === 'keydown' && (e.key === 'Tab' || e.key === 'Escape' || e.key === 'Shift')) { if (e.key === 'Escape') this.pop = null; return; }
      let el = e.target && e.target.closest ? e.target.closest(this.BEDIEN) : null;
      while (el && !this.dicht(el)) { if (el.matches(this.VRIJ)) return; el = el.parentElement && el.parentElement.closest(this.BEDIEN); }
      // Een uitgeschakelde knop geeft zelf geen klik: kijk of er een onder de aanwijzer ligt
      if (!el && e.type === 'click' && e.clientX) el = [...document.querySelectorAll('[data-dicht]:disabled, [data-dicht].v-btn--disabled')].find(k => { const r = k.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; });
      if (!el) { if (e.type === 'pointerdown' && this.pop && !(e.target.closest && e.target.closest('.ress-leerpop'))) this.pop = null; return; }
      e.stopImmediatePropagation();
      if (e.cancelable && e.type !== 'touchstart') e.preventDefault();   // scrollen met de vinger blijft kunnen
      if (e.type === 'click' || e.type === 'keydown') this.toon(el, e);
    },
    toon(el, e) {
      if (el.tagName !== 'BODY' && document.activeElement && document.activeElement.blur) document.activeElement.blur();
      const r = el.getBoundingClientRect();
      this.pop = { x: 8, y: r.bottom + 8 };
      this.$nextTick(() => { const p = this.$refs.pop; if (!p) return; const b = p.offsetWidth, h = p.offsetHeight, m = e.clientX || (r.left + r.right) / 2;
        this.pop = { x: Math.max(8, Math.min(window.innerWidth - b - 8, m - b / 2)), y: r.bottom + 8 + h <= window.innerHeight ? r.bottom + 8 : Math.max(8, r.top - h - 8) }; });
    },
    naar() { this.pop = null; this.$router.push(String(this.$route.path).replace(/[^/]+\/?$/, 'accugezondheid')); }
  }
};
</script>

<style>
.ress-uit { position: fixed; inset: 0; top: var(--v-layout-top, 48px); z-index: 900; background: rgb(var(--v-theme-background)); color: rgb(var(--v-theme-on-background)); overflow: auto; display: flex; padding: 16px; }
.ress-uit .ru { margin: auto; max-width: 560px; text-align: center; border: 1px solid #d32f2f; border-radius: 14px; background: rgb(var(--v-theme-surface)); padding: 28px 32px; font-size: 16px; line-height: 1.55; }
.ress-uit .ru-i { color: #ef5350; line-height: 1; }
.ress-uit h2 { font-size: 26px; font-weight: 600; margin: 10px 0 8px; }
.ress-uit small { display: block; font-size: 13.5px; opacity: .75; }
.ress-uit .ru-d { display: inline-block; margin: 12px 0 2px; padding: 4px 16px; border: 1px solid rgba(128,128,128,.7); border-radius: 99px; }
.ress-uit .ru-ok { color: #66bb6a; margin: 10px 0; } .ress-uit .ru-let { color: #ffb74d; margin: 10px 0; } .ress-uit .ru-fout { color: #ef5350; margin: 10px 0; }
.ress-uit .ru-s { border-top: 1px solid rgba(128,128,128,.4); margin: 16px 0 14px; padding-top: 14px; }
.ress-uit .ru-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 10px; }
.ress-uit .ru-g > div { background: rgba(0,0,0,.25); border-radius: 8px; padding: 8px 4px; }
@media (max-width: 520px) { .ress-uit .ru { padding: 20px 14px; } .ress-uit .ru-g { grid-template-columns: repeat(2, 1fr); } }
body.ress-leer [data-dicht] { cursor: not-allowed !important; }
body.ress-leer [data-dicht]:not([data-dicht] [data-dicht]) { filter: grayscale(1); opacity: .5; }
body.ress-leer [data-dicht]:disabled { pointer-events: none; }
.ress-leerpop { position: fixed; z-index: 3000; width: 330px; max-width: calc(100vw - 16px); background: #24282e; color: #eee; border: 1px solid #ffa726; border-radius: 10px; padding: 14px 16px; box-shadow: 0 6px 24px rgba(0,0,0,.6); font-size: 14px; line-height: 1.45; }
.ress-leerpop p { margin: 6px 0 12px; }
.ress-leerpop button { border: 1px solid #777; border-radius: 99px; padding: 5px 14px; margin-right: 8px; background: transparent; color: inherit; cursor: pointer; }
.ress-leerpop button.n { border-color: #42a5f5; color: #64b5f6; }
</style>
