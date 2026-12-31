// Veilig loslaten (build 69): na RESS UIT de waarden die RESS op de Cerbo zet één keer terug naar rust, en teruglezen tot ze kloppen.
// Daarna schrijft RESS niets meer, zodat je ze zelf op de Cerbo kunt wijzigen. Staat Dynamic ESS aan, dan schrijft RESS niets.
// Uitgangen: 1 grid setpoint  2 Min SoC  3 max laadvermogen  4 max omvormervermogen  5 DVCC max laadstroom  6 bewaren
const nu = Date.now(), H = global.get("ress_hoofdschakelaar"), uit = [null, null, null, null, null, null];
if (!H || H.aan !== false) { context.set("w", null); node.status(H ? { fill: "grey", shape: "ring", text: "RESS staat aan" } : { fill: "yellow", shape: "ring", text: "wacht op de stand" }); return null; }
const klaarTot = global.get("ress_losgelaten") || {};
if (klaarTot.klaar) { context.set("w", null); node.status({ fill: "green", shape: "dot", text: klaarTot.dess ? "Dynamic ESS staat aan: niets geschreven" : "losgelaten" + (klaarTot.waarden && klaarTot.waarden.length ? `: ${klaarTot.waarden.filter(x => x.ok).length} van ${klaarTot.waarden.length} waarden bevestigd` : "") }); return null; }
const D = global.get("dess_cerbo"), w = context.get("w") || { sinds: nu, ts: {}, gemeld: false };
const klaar = (o) => {
    global.set("ress_losgelaten", Object.assign({ klaar: true, ts: nu, waarden: [] }, o)); context.set("w", null);
    uit[5] = { payload: JSON.stringify({ aan: false, uitSinds: H.uitSinds, dess: global.get("ess_ingeschakeld"), losgelaten: nu }) };
};
if (!D && nu - w.sinds < 30000) { context.set("w", w); node.status({ fill: "yellow", shape: "ring", text: "wacht op de stand van Dynamic ESS" }); return null; }
if (D && D.mode !== 0) { klaar({ dess: true }); node.status({ fill: "green", shape: "dot", text: "Dynamic ESS staat aan: niets geschreven" }); return uit; }

const vi = global.get("victron_blok_instellingen") || {}, gx = global.get("gx_limieten") || {}, terug = global.get("gx_teruglezen") || {};
const g = (x) => x === null || x === undefined || x === "" || !Number.isFinite(Number(x)) ? null : Number(x);
const sp = g(vi.neutraalDessSetpointW), ms = g(vi.dessMinSocPct);
const lijst = [
    { k: "setpoint", naam: "Grid setpoint", doel: sp !== null && Math.abs(sp) <= 2000 ? Math.round(sp) : -50, nu: g(terug.setpoint) },
    { k: "minSoc", naam: "Min SoC", doel: Math.min(100, Math.max(5, Math.round(ms === null ? 10 : ms))), nu: g(terug.minSoc) },
    { k: "laadW", naam: "Max laadvermogen", doel: g(vi.gxPlafondLaadW), nu: g(gx.maxChargePower) },
    { k: "omvW", naam: "Max omvormervermogen", doel: g(vi.gxPlafondOmvormerW), nu: g(gx.maxDischargePower) },
    { k: "dvccA", naam: "DVCC max laadstroom", doel: g(vi.gxPlafondDvccA), nu: g(gx.dvccMaxChargeCurrent) },
];
const waarden = lijst.map((x, i) => {
    if (x.doel === null) return { naam: x.naam, ok: false, onbekend: true };   // plafond onbekend: niet schrijven, wel tonen
    // Pas goed als er geschreven is en de waarde daarna minstens 10 s klopt; anders elke 15 s opnieuw
    const ok = w.ts[x.k] && nu - w.ts[x.k] > 10000 && x.nu !== null && Math.abs(x.nu - x.doel) < 0.6;
    if (!ok && (!w.ts[x.k] || nu - w.ts[x.k] > 14000)) { uit[i] = { payload: x.doel }; w.ts[x.k] = nu; }
    return { naam: x.naam, ok: !!ok };
});
const open = waarden.filter(x => !x.ok && !x.onbekend), onb = waarden.filter(x => x.onbekend);
if (!open.length) {
    klaar({ waarden });
    if (onb.length) { const l = global.get("ess_meldingen") || []; l.unshift({ ts: nu, bron: "Hoofdschakelaar", niveau: "waarschuwing", tekst: `Niet teruggezet, want de gewone waarde is onbekend: ${onb.map(x => x.naam).join(", ")}. Controleer dit op de Cerbo` }); global.set("ess_meldingen", l.slice(0, 50)); }
    node.status({ fill: onb.length ? "yellow" : "green", shape: "dot", text: `losgelaten: ${waarden.length - onb.length} van ${waarden.length} waarden bevestigd${onb.length ? " · onbekend: " + onb.map(x => x.naam).join(", ") : ""}` });
    return uit;
}
const traag = nu - w.sinds > 120000, tekst = open.map(x => x.naam).join(", ");
if (traag && !w.gemeld) { w.gemeld = true; const l = global.get("ess_meldingen") || []; l.unshift({ ts: nu, bron: "Hoofdschakelaar", niveau: "fout", tekst: `RESS staat uit, maar deze waarden zijn nog niet teruggezet: ${tekst}. RESS blijft het proberen` }); global.set("ess_meldingen", l.slice(0, 50)); }
global.set("ress_losgelaten", { klaar: false, ts: null, traag, waarden }); context.set("w", w);
node.status({ fill: traag ? "red" : "yellow", shape: traag ? "dot" : "ring", text: `${traag ? "NIET GELUKT, probeert opnieuw" : "bezig"}: ${tekst}` });
return uit;
