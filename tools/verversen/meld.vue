<template>
  <span style="display:none;"></span>
</template>
<script>
export default {
  // Meldt aan Node-RED welke pagina open staat (build 68), voor Instellingen > 8. Verversen. Geen vaste herhaling: alleen bij wisselen van pagina,
  // weer zichtbaar worden, verbinden en een klik (hooguit eens per 3 s). Anders zou een onbemand scherm nooit automatisch vergrendelen.
  watch: {
    $route() { this.meld(); },
    msg(m) { if (m && m.payload && m.payload.meld) this.meld(); }
  },
  mounted() {
    this.zicht = () => this.meld();
    this.klik = () => { const nu = Date.now(); if (nu - (this.laatst || 0) < 3000) return; this.laatst = nu; this.meld(true); };
    document.addEventListener('visibilitychange', this.zicht);
    document.addEventListener('click', this.klik, true);
    if (this.$socket) this.$socket.on('connect', this.zicht);
    this.meld();
    // Laatste stand per tabblad bewaren (build 71): na opnieuw laden van de pagina (F5, of vanzelf na een weggevallen verbinding) staan de
    // vorige gegevens er meteen, tot de nieuwe er zijn. Hooguit 10 minuten oud en nooit iets van Instellingen.
    this.herstel(); this.leg = () => this.bewaar();
    window.addEventListener('pagehide', this.leg); this.legKlok = setInterval(this.leg, 20000);
    // Alle pagina's vooraf laden (build 70): kort na openen, inloggen of opnieuw verbinden, zodat elke pagina meteen de laatste stand toont.
    this.plan = () => { clearTimeout(this.voorKlok); this.voorKlok = setTimeout(this.vooraf, 1200); };
    if (this.$socket) this.$socket.on('connect', this.plan);
    this.plan();
    // Instellingen leeg (build 71): de formulieren worden alleen gevuld bij het openen van de pagina. Valt de verbinding dan net weg of is Node-RED
    // bezet, dan bleven ze leeg. Elke 4 s kijken, en alleen als ze echt leeg zijn opnieuw opvragen.
    this.vulKlok = setInterval(() => {
      if (document.hidden || !this.$socket || !this.$socket.connected || !/\/instellingen\/?$/.test(location.pathname)) { this.leeg = 0; return; }
      const v = ['ladenDagStart', 'formulaInkoop', 'accuCapaciteitKwh'].map(k => document.querySelector('[data-form="form-row-' + k + '"] input, [data-form="form-row-' + k + '"] textarea')).filter(Boolean);
      if (!v.length || v.some(e => e === document.activeElement) || !v.some(e => e.value === '')) { this.leeg = 0; return; }
      if (++this.leeg < 2) return;
      this.leeg = 0;
      this.$socket.emit('ui-event', '081d29e402eb30bc', { topic: '$pageview', payload: { page: { path: '/dashboard/instellingen', name: 'Instellingen' } } });
      this.$socket.emit('widget-action', 'c699a41c7d7d1d5b', { actie: 'haal_nu_op' });   // kolom 1 en 2 lopen via dit widget
    }, 2000);
  },
  unmounted() {
    document.removeEventListener('visibilitychange', this.zicht);
    document.removeEventListener('click', this.klik, true);
    clearTimeout(this.voorKlok); clearInterval(this.vulKlok); clearInterval(this.legKlok); window.removeEventListener('pagehide', this.leg);
    if (this.$socket && this.$socket.off) { this.$socket.off('connect', this.zicht); this.$socket.off('connect', this.plan); }
  },
  methods: {
    bewaar() {
      try {
        const m = this.$store.state.data.messages, uit = {};
        if (document.querySelector('.ress-uit')) return sessionStorage.removeItem('ress-laatste');
        for (const [pagina, id] of __WIDGETS__) if (pagina !== 'instellingen' && m[id]) uit[id] = m[id];
        if (Object.keys(uit).length) sessionStorage.setItem('ress-laatste', JSON.stringify({ ts: Date.now(), uit }));
      } catch (e) { /* geen opslag in deze browser: dan zoals voorheen */ }
    },
    herstel() {
      try {
        const o = JSON.parse(sessionStorage.getItem('ress-laatste') || 'null');
        if (!o || !(Date.now() - o.ts < 600000)) return;
        for (const [id, msg] of Object.entries(o.uit)) if (!this.$store.state.data.messages[id]) this.$store.commit('data/bind', { widgetId: id, msg });
      } catch (e) { /* onleesbaar: gewoon opnieuw laden */ }
    },
    // De Cerbo rekent hier niets extra voor uit: het is de laatste stand die hij al heeft. Alleen Statistieken (Vandaag en Gisteren) wordt gevraagd.
    // Een Gebruiker mag niet op Instellingen en krijgt die gegevens dus ook niet vooraf. Met RESS uit wordt er niets geladen.
    async vooraf() {
      const so = this.$socket, st = this.$store, ronde = this.ronde = (this.ronde || 0) + 1;
      if (!so || !st || document.querySelector('.ress-uit')) return;
      let ik = null;
      try { const r = await fetch('/dashboard/__toegang/ik', { credentials: 'same-origin', cache: 'no-store' }); ik = r.ok ? await r.json() : null; } catch (e) { ik = null; }
      if (ik && ik.toegang && (!ik.ingelogd || ik.vergrendeld)) return;
      const beheer = !(ik && ik.toegang) || ik.rol !== 'gebruiker', wacht = (ms) => new Promise(r => setTimeout(r, ms));
      const open = String((this.$route && this.$route.path) || '').replace(/\/+$/, '').split('/').pop();
      so.emit('ui-event', '__EVENT__', { topic: 'ress-vooraf', payload: true });
      await wacht(600);
      const lijst = __WIDGETS__.filter(w => w[0] !== open && (beheer || w[0] !== 'instellingen'));
      for (const [, id] of lijst) {
        if (ronde !== this.ronde || !so.connected) return;
        so.once('widget-load:' + id, (m) => { if (m) st.commit('data/bind', { widgetId: id, msg: m }); });
        so.emit('widget-load', id);
        await wacht(60);
      }
      if (open === 'statistieken') return;
      const STAT = 'b3a0000000000001';
      so.on('msg-input:' + STAT, (m) => { const p = m && m.topic === 'statistieken' && m.payload; if (p && !p.bezig && !p.fout && p.periode) (window.ressStat = window.ressStat || {})[p.periode] = { dag: new Date().toDateString(), p }; });
      for (const p of ['gisteren', 'vandaag']) { if (ronde !== this.ronde || !so.connected) return; so.emit('widget-action', STAT, { topic: 'ververs', payload: p }); await wacht(1500); }
    },
    meld(klik) {
      const pagina = String((this.$route && this.$route.path) || '').replace(/\/+$/, '').split('/').pop();
      if (this.$socket) this.$socket.emit('ui-event', '__EVENT__', { topic: 'ress-open', payload: { pagina, zichtbaar: !document.hidden, klik: klik === true } });
    }
  }
};
</script>
<style>
/* Laadblok (build 70): op elke pagina zolang er nog niets te tonen is; na 10 s ook de reden */
.ress-laad { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 10px; min-height: 120px; padding: 16px; font-size: 14px; opacity: .85; }
.ress-laad i { width: 20px; height: 20px; border-radius: 50%; border: 2px solid rgba(128,128,128,.35); border-top-color: #2196f3; animation: ress-draai .9s linear infinite; }
.ress-laad small { flex-basis: 100%; text-align: center; font-size: 12px; opacity: 0; animation: ress-later 0s linear 10s forwards; }
@keyframes ress-draai { to { transform: rotate(360deg); } }
@keyframes ress-later { to { opacity: .8; } }
</style>
