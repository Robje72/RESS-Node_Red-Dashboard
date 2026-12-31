<template><div style="display:none"></div></template>

<script>
export default {
  // Instellingen: uitklapbare onderdelen in elke kolom (build 78). Standaard dicht, er mogen er meer tegelijk open. Wat open staat blijft open tot opnieuw inloggen:
  // het staat in sessionStorage 'ress-vakken', en het inlogscherm (cerbo/ress-toegang.js) wist dat.
  // Een onderdeel is een element met data-vak (sleutel) en data-vak-titel in een eigen template, of bij de drie formulieren alles vanaf een beginveld tot het volgende beginveld.
  // Verbergen gebeurt alleen met een attribuut: de velden blijven bestaan en houden hun waarde. Opslaan (data-vak-bij = de onderdelen waar het bij hoort) is er zodra er een open is
  // of iets niet bewaard is. Op de kop: data-vak-stand (korte stand), 'niet bewaard' en een uitroepteken bij een melding, een fout of een leeg verplicht veld.
  data() {
    return {
      formulieren: [
        { soc: ['dessMinSocPct', 'SoC en tijden'], vermogens: ['wachtAcSetpointW', 'Vermogens'], nacht: ['aansluitlimietNetKw', 'Laadpaal laden in de nacht'], huis: ['huisMargePct', 'Huisverbruik'] },
        { kosten: ['accuKostenPerKwh', 'Kosten en opslagen'], formules: ['formulaInkoop', 'Formules'] },
        { laden: ['laadDoelSocPct', 'Laden en accu'], veilig: ['maxWachtSetpointW', 'Wachtstand en veiligheid'], hand: ['handmatigOverrideDuurMin', 'Handmatige stand'], gx: ['gxMaxLaadvermogenW', 'GX-limieten'] }
      ],
      magLeeg: /^form-row-(gxMax|zonnebonusMaxKwh)/
    };
  },
  mounted() {
    let o = []; try { o = JSON.parse(sessionStorage.getItem('ress-vakken')) || []; } catch (e) { o = window.__ressVakken || []; }
    this.uit = new Set(Array.isArray(o) ? o : []); this.vuil = {}; this.lid = new Map(); this.geladen = new WeakSet();   // formulieren die hun waarden hebben: pas daarna 'nog invullen'
    this.typt = e => { if (!e.isTrusted) return; const k = this.sleutelVan(e.target); if (k && e.target.closest('.nrdb-ui-form-rows')) { this.vuil[k] = true; this.werk(); } };
    // Annuleren maakt een formulier leeg. Daarom hier onthouden wat er stond voor de eerste wijziging, en dat na Annuleren terugzetten
    this.stond = new Map();
    this.onthoud = e => {
      const f = e.target.closest && e.target.closest('.nrdb-ui-form'); if (!f || this.bijForm(f).some(k => this.vuil[k])) return;
      this.stond.set(f, [...f.querySelectorAll('[data-form] input')].map(i => [i, i.type === 'checkbox' ? i.checked : i.value]));
    };
    this.terug = f => {
      for (const [i, w] of this.stond.get(f) || []) {
        if (!i.isConnected) continue;
        if (i.type === 'checkbox') { if (i.checked !== w) i.click(); } else if (i.value !== w) { i.value = w; i.dispatchEvent(new Event('input', { bubbles: true })); }
      }
    };
    this.klik = e => {
      const b = e.target.closest && e.target.closest('.nrdb-ui-form .nrdb-ui-form-actions button'); if (!b || b.disabled) return;
      const f = b.closest('.nrdb-ui-form'); if (b !== f.querySelector('.nrdb-ui-form-actions button')) { setTimeout(() => { this.terug(f); for (const k of this.bijForm(f)) delete this.vuil[k]; this.werk(); }, 80); return; }
      setTimeout(() => { if (!f.querySelector('.v-input--error')) { for (const k of this.bijForm(f)) delete this.vuil[k]; this.werk(); } }, 60);
    };
    this.opVak = e => { const a = e.detail.closest('[data-vak-bij]'), k = this.sleutelVan(e.detail) || (a && a.dataset.vakBij.split(',')[0]); if (k && !this.uit.has(k)) this.zet(k, true); };
    document.addEventListener('input', this.typt, true); document.addEventListener('change', this.typt, true); document.addEventListener('click', this.klik, true); document.addEventListener('focusin', this.onthoud, true); document.addEventListener('pointerdown', this.onthoud, true);
    window.addEventListener('ress-vak-open', this.opVak);
    this.begin = Date.now(); const tik = () => { this.werk(); this.klok = setTimeout(tik, Date.now() - this.begin < 6000 ? 120 : 600); }; tik();
  },
  unmounted() {
    clearTimeout(this.klok); document.removeEventListener('input', this.typt, true); document.removeEventListener('change', this.typt, true); document.removeEventListener('click', this.klik, true); document.removeEventListener('focusin', this.onthoud, true); document.removeEventListener('pointerdown', this.onthoud, true);
    window.removeEventListener('ress-vak-open', this.opVak);
  },
  methods: {
    zet(k, open) {
      if (open) this.uit.add(k); else this.uit.delete(k);
      const o = [...this.uit]; window.__ressVakken = o; try { sessionStorage.setItem('ress-vakken', JSON.stringify(o)); } catch (e) { /* privévenster: dan alleen in het geheugen */ }
      this.werk();
    },
    sleutelVan(el) { for (let e = el; e && e !== document.body; e = e.parentElement) if (this.lid.has(e)) return this.lid.get(e); return null; },
    bijForm(f) { return [...f.querySelectorAll('.ress-vak')].map(b => b.dataset.k); },
    attr(e, n, aan) { if (aan !== e.hasAttribute(n)) { if (aan) e.setAttribute(n, ''); else e.removeAttribute(n); } },
    tekst(e, t) { if (e.dataset.nl !== t) { e.dataset.nl = t; e.textContent = t; } },
    // De kop hoort direct voor het eerste element van het onderdeel
    kop(voor, k, titel) {
      let b = voor.previousElementSibling;
      if (!b || !b.classList.contains('ress-vak') || b.dataset.k !== k) {
        b = [...voor.parentElement.children].find(x => x.classList.contains('ress-vak') && x.dataset.k === k);
        if (!b) {
          b = document.createElement('button'); b.type = 'button'; b.className = 'ress-vak'; b.dataset.k = k; b.setAttribute('data-kijk', '');
          b.innerHTML = '<span class="rv-t"></span><span class="rv-s"></span><span class="rv-v"></span><span class="rv-l" role="img" aria-label="Let op">!</span><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg>';
          b.addEventListener('click', () => this.zet(k, !this.uit.has(k)));
        }
        voor.before(b);
      }
      this.tekst(b.querySelector('.rv-t'), titel); return b;
    },
    werk() {
      const lid = new Map(), vakken = {}, stand = {};
      const erbij = (k, b, leden, el) => { vakken[k] = { b, leden, el }; for (const l of leden) lid.set(l, k); };
      // ESS-modus staat bij de GX-limieten
      const ess = document.getElementById('nrdb-ui-widget-6d0f2b4a8c1e3975'), gx = document.querySelector('.nrdb-ui-form-rows [data-form="form-row-gxMaxTerugleveringW"]');
      if (ess && gx && ess.parentElement !== gx.parentElement) gx.parentElement.appendChild(ess);
      for (const F of this.formulieren) {
        const eerste = document.querySelector('.nrdb-ui-form-rows [data-form="form-row-' + Object.values(F)[0][0] + '"]'); if (!eerste) continue;
        const rijen = eerste.parentElement, start = {}; if (!this.geladen.has(rijen) && [...rijen.querySelectorAll('[data-form] input')].some(i => i.type !== 'checkbox' && i.value !== '')) this.geladen.add(rijen);
        for (const [k, [veld]] of Object.entries(F)) start['form-row-' + veld] = k;
        let k = null, leden = [], b = null; const klaar = () => { if (k) erbij(k, b, leden); };
        for (const e of [...rijen.children]) {
          if (e.classList.contains('ress-vak')) continue;
          const s = start[e.dataset.form]; if (s) { klaar(); k = s; leden = []; b = this.kop(e, k, F[k][1]); }
          if (k) leden.push(e);
        }
        klaar();
        const a = rijen.closest('.nrdb-ui-form').querySelector('.nrdb-ui-form-actions'); if (a) a.dataset.vakBij = Object.keys(F).join();
      }
      for (const e of document.querySelectorAll('.nrdb-ui-group [data-vak]')) erbij(e.dataset.vak, this.kop(e, e.dataset.vak, e.dataset.vakTitel), [e], e);
      for (const b of document.querySelectorAll('.ress-vak')) if (!vakken[b.dataset.k] || vakken[b.dataset.k].b !== b) b.remove();
      this.lid = lid;
      for (const [k, v] of Object.entries(vakken)) {
        const open = this.uit.has(k), d = v.el ? v.el.dataset : {};
        for (const l of v.leden) this.attr(l, 'data-vak-dicht', !open);
        if (v.b.getAttribute('aria-expanded') !== String(open)) v.b.setAttribute('aria-expanded', String(open));
        const vuil = stand[k] = v.el ? d.vakVuil === 'true' : !!this.vuil[k], klaar = !!v.el || this.geladen.has(v.b.parentElement), leeg = !v.el && klaar && v.leden.some(l => this.isLeeg(l));
        this.tekst(v.b.querySelector('.rv-v'), vuil ? 'niet bewaard' : ''); this.tekst(v.b.querySelector('.rv-s'), leeg ? 'nog invullen' : d.vakStand || '');
        v.b.querySelector('.rv-s').className = 'rv-s ' + (leeg ? 'let' : d.vakSoort || '');
        this.attr(v.b.querySelector('.rv-l'), 'hidden', !(leeg || (klaar && this.fout(v))));
      }
      for (const a of document.querySelectorAll('[data-vak-bij]')) { const K = a.dataset.vakBij.split(',').filter(k => vakken[k]); this.attr(a, 'data-vak-dicht', K.length > 0 && !K.some(k => this.uit.has(k) || stand[k])); }
    },
    isLeeg(rij) {
      const f = rij.dataset.form, i = f && rij.querySelector('input'); if (!i || i.type === 'checkbox' || this.magLeeg.test(f)) return false;
      const w = String(i.value).trim(); return w === '' || (f === 'form-row-accuCapaciteitKwh' && Number(w.replace(',', '.')) === 0);
    },
    fout(v) {
      if (v.el && v.el.dataset.vakLet !== undefined) return v.el.dataset.vakLet === 'true';
      return v.leden.some(l => l.querySelector('.v-input--error') || (l.matches('.v-input--error')) || (l.id && /LET OP/.test(l.textContent)) || [...l.querySelectorAll('.fout, .let')].some(x => x.textContent.trim()));
    }
  }
};
</script>

<style>
html body [data-vak-dicht][data-vak-dicht][data-vak-dicht][data-vak-dicht] { display: none !important; }
button.ress-vak { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 48px; padding: 8px 12px 8px 14px; margin: 0 0 10px; border: 1px solid rgba(128,128,128,.4); border-radius: 12px; background: rgba(128,128,128,.08); color: inherit; font: inherit; text-align: left; cursor: pointer; grid-column: 1 / -1 !important; }
button.ress-vak:hover { background: rgba(128,128,128,.16); } button.ress-vak:focus-visible { outline: 2px solid #42a5f5; outline-offset: 1px; }
.ress-vak .rv-t { flex: 1 1 auto; min-width: 0; font-size: 14px; font-weight: 600; line-height: 1.3; }
.ress-vak .rv-s, .ress-vak .rv-v { font-size: 12px; line-height: 1.3; text-align: right; } .ress-vak .rv-s { color: #9ca3af; }
.ress-vak .rv-s:empty, .ress-vak .rv-v:empty { display: none; }
.ress-vak .rv-s.ok { color: #4ade80; } .ress-vak .rv-s.let, .ress-vak .rv-v { color: #F5A623; } .ress-vak .rv-s.fout { color: #ef5350; }
.ress-vak .rv-l { flex: none; width: 18px; height: 18px; border-radius: 50%; background: #F5A623; color: #111; font-size: 13px; font-weight: 700; line-height: 18px; text-align: center; } .ress-vak .rv-l[hidden] { display: none; }
.ress-vak svg { flex: none; opacity: .7; transition: transform .15s; } .ress-vak[aria-expanded="true"] svg { transform: rotate(180deg); }
[data-vak] { padding: 2px 0 14px; }
.ress-vak { margin-top: 0; } .nrdb-ui-form-rows > .ress-vak { margin-bottom: 2px !important; } .nrdb-ui-form-rows > .ress-vak[aria-expanded="true"] { margin-bottom: 8px !important; }
html body .ess-geg.ess-geg, html body .ess-locvrm.ess-locvrm, html body .ess-apis.ess-apis { gap: 0; }
html body .ess-locvrm > .nrdb-ui-form-actions, html body .ress-ver > .nrdb-ui-form-actions { margin: 4px 0; }
html body .nrdb-ui-form .nrdb-ui-form-label { display: none !important; } .nrdb-ui-form-rows { padding-top: 8px; } .hst > .ress-vak, .bal > .ress-vak { margin-top: 6px; }
#nrdb-ui-widget-6d0f2b4a8c1e3975 { grid-column: 1 / -1 !important; grid-row: auto !important; font-size: 14px; }
/* Het vraagteken van een heel onderdeel staat op de kop, naast het pijltje */
.ress-vak:has(+ [data-vak][data-veld])[aria-expanded="true"] svg { margin-left: 26px; } html body [data-vak] > .hl-v { top: -44px !important; right: 42px !important; }
</style>
