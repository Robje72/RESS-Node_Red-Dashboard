<template>
  <Teleport to="body">
    <div v-if="p" class="rh-achter" @click.self="p = null">
      <div class="rh" role="dialog" aria-live="polite" data-kijk>
        <div class="rh-kop"><i v-if="bezig"></i><b v-else :class="p.stand">{{ p.stand === 'gelukt' ? '✓' : '!' }}</b><strong>{{ bezig ? p.regels[0] : p.kop }}</strong></div>
        <p v-for="(r, i) in (bezig ? p.regels.slice(1) : p.regels)" :key="i">{{ r }}</p>
        <button data-kijk type="button" @click="p = null">Sluiten</button>
      </div>
    </div>
  </Teleport>
</template>
<script>
export default {
  // Uitkomst van "Prijzen en blokken nu herberekenen" (build 70), alleen op het scherm dat klikte. Sluit 8 s na de uitkomst vanzelf.
  data() { return { p: null }; },
  computed: { bezig() { return this.p && (this.p.stand === 'bezig' || this.p.stand === 'traag'); } },
  watch: { msg(m) {
    const p = m && m.payload;
    // Antwoorden van tabblad 5.0 (eerste installatie, Snel instellen) gaan door naar die pop-up
    if (p && p.k) { if (!p.socket || !this.$socket || this.$socket.id === p.socket) window.dispatchEvent(new CustomEvent('ress-antwoord', { detail: p })); return; }
    if (!p || p.type !== 'herbereken' || (p.socket && this.$socket && this.$socket.id !== p.socket)) return;
    if (this.dicht === p.start && !['gelukt', 'mislukt'].includes(p.stand)) return;
    this.p = p; clearTimeout(this.klok);
    if (!this.bezig) this.klok = setTimeout(() => { this.p = null; }, 8000);
  }, p(n, o) { if (!n && o) this.dicht = o.start; } },
  mounted() { this.toets = (e) => { if (e.key === 'Escape' && this.p) { this.p = null; e.stopPropagation(); } }; window.addEventListener('keydown', this.toets, true); },
  unmounted() { clearTimeout(this.klok); window.removeEventListener('keydown', this.toets, true); }
};
</script>
<style>
.rh-achter { position: fixed; inset: 0; z-index: 2400; background: rgba(0,0,0,.55); display: flex; align-items: center; justify-content: center; padding: 16px; }
.rh { width: 420px; max-width: 100%; background: #262626; color: #e8e8e8; border-radius: 12px; padding: 20px; box-shadow: 0 10px 30px rgba(0,0,0,.6); font-size: 14px; line-height: 1.5; }
.rh-kop { display: flex; align-items: center; gap: 12px; font-size: 17px; margin-bottom: 8px; }
.rh-kop i { width: 22px; height: 22px; flex: none; border-radius: 50%; border: 3px solid rgba(128,128,128,.35); border-top-color: #2196f3; animation: ress-draai .9s linear infinite; }
.rh-kop b { width: 24px; height: 24px; flex: none; border-radius: 50%; text-align: center; line-height: 24px; color: #fff; background: #43a047; }
.rh-kop b.mislukt { background: #e53935; }
.rh p { margin: 4px 0; opacity: .9; }
.rh button { display: block; margin: 14px 0 0 auto; height: 36px; padding: 0 18px; border-radius: 6px; border: 1px solid #666; background: transparent; color: #e8e8e8; font-size: 14px; cursor: pointer; }
</style>
