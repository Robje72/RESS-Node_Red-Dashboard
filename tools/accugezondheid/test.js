// Test van de leersessie met een nagebootste accu:  node tools/accugezondheid/test.js
// Draait de echte functies uit flows/aangepast (Accugezondheid, sturing, veiligheidscontrole en planning) op een versnelde klok.
// De spanningscurve is een algemene LFP-curve, niet die van de echte cellen.
const fs = require("fs"), path = require("path");
const MAP = path.join(__dirname, "..", "..", "flows", "aangepast");
const N = {};
fs.readdirSync(MAP).filter(f => f.endsWith(".json")).forEach(f => JSON.parse(fs.readFileSync(path.join(MAP, f), "utf8")).forEach(n => { N[n.id] = n; }));
const echteDate = Date;
let klok = echteDate.parse("2026-12-22T14:00:00+01:00");
global.Date = class extends echteDate { constructor(...a) { a.length ? super(...a) : super(klok); } static now() { return klok; } };

const functie = (id, G) => {
    const code = new Function("msg", "node", "global", "context", "flow", N[id].func), C = {};
    const opsl = (o) => ({ get: (k) => o[k], set: (k, v) => { o[k] = v; } });
    const fn = (msg) => code(msg, { status: (s) => { fn.status = s.text; }, warn: (t) => { fn.warn = (fn.warn || []).concat(String(t)); }, name: N[id].name }, opsl(G), opsl(C), opsl({}));
    return fn;
};
const OCV = [[0, 2.9], [2, 3.05], [5, 3.15], [10, 3.2], [20, 3.24], [40, 3.28], [60, 3.3], [80, 3.33], [95, 3.35], [99, 3.4], [100, 3.5]];
const ocv = (s) => { for (let i = 1; i < OCV.length; i++) if (s <= OCV[i][0]) { const [a, b] = [OCV[i - 1], OCV[i]]; return b[1] + (s - b[0]) / (b[0] - a[0]) * (b[1] - a[1]); } return 3.5; };

function draai(o) {
    klok = echteDate.parse("2026-12-22T14:00:00+01:00");
    const gezond = o.gezond || 1, capAh = 628 * gezond;
    let ah = capAh * (o.soc ?? 60) / 100, bmsAh = 628 * (o.soc ?? 60) / 100, I = 0;
    const G = {
        ress_hoofdschakelaar: { aan: true, uitSinds: null },
        ess_ingeschakeld: false, ui_taal: "nl", ess_tijdzone: "Europe/Amsterdam", tarief_instellingen: { timeZone: "Europe/Amsterdam" },
        cyclus_instellingen: { accuKostenPerKwh: 0.03, minCyclusVerschil: 0.05 }, gx_limieten: { dvccMaxChargeCurrent: 200, maxChargePower: -1, maxDischargePower: -1, maxFeedInPower: -1 },
        victron_blok_instellingen: Object.assign({ wachtMinSocPct: 10, ontladenMinSocPct: 35, ladenMinSocPct: 100, laadDoelSocPct: 100, accuCapaciteitKwh: 32, rendementPct: 100, aansluitlimietNetKw: 13.75,
            ladenDagStart: "07:00", ladenNachtStart: "23:00", ladenDagAcSetpointW: 10000, ladenNachtAcSetpointW: 10000, ontlaadDagAcSetpointW: -10000, ontlaadNachtAcSetpointW: -10000, wachtAcSetpointW: 0,
            gxPlafondDvccA: 200, gxPlafondOmvormerW: -1, gxPlafondLaadW: -1, naladenMaxMin: 60 }, o.inst)
    };
    const prijs = (ts) => 0.25 + 0.08 * Math.sin((new Date(ts).getUTCHours() - 10) / 24 * 2 * Math.PI);
    for (let d = 0; d < 3; d++) {
        const dag = new Date(klok + d * 864e5).toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" }), [j, m, dd] = dag.split("-"), b = echteDate.parse(dag + "T00:00:00+01:00");
        const hh = (q) => String(Math.floor(q / 4) % 24).padStart(2, "0") + ":" + String(q % 4 * 15).padStart(2, "0");
        G[`stroomprijzen_tabel_${dd}-${m}-${j}`] = Array.from({ length: 96 }, (_, q) => ({ start_ts: b + q * 9e5, kwartier: q, start: hh(q), eind: hh(q + 1), prijs_inkoop_zonneplan: prijs(b + q * 9e5), prijs_verkoop_zonneplan: prijs(b + q * 9e5) - 0.02 }));
    }
    if (o.global) Object.assign(G, o.global);
    if (o.vooraf) o.vooraf(G);
    let A = functie("b9a0000000000008", G);
    const S = functie("00e7b331fea51c50", G), V = functie("45cbdf3c98246457", G), P = functie("b61a000000000001", G);
    const Cap = functie("8d3f1b6e2a4c9057", G), Om = functie("b9a0000000000014", G);
    let limLaad = 200, limOmv = 1e9, minSoc = 10, sp = 0, bestand = {}, laagsteMin = 100;
    const lees = [], log = Object.assign([], { app: [] }), modi = new Set();
    const verwerk = (u) => { if (!u) return; [].concat(u[1] || []).forEach(m => { bestand[m.filename] = m.payload; }); if (u[5]) delete bestand[u[5].filename]; if (u[4]) lees.push(u[4]); if (u[2]) { P({}); stuur(); } if (u[0]) log.pagina = u[0].payload; if (u[6]) log.app.push(...u[6]);
        while (lees.length) { const m = lees.shift(); verwerk(A(Object.assign({}, m, { payload: bestand[m.filename] }))); } };
    const stuur = () => {
        const u = S({}); if (!u || !u[0]) return;
        const w = V(u[0]); if (!w) return;
        if (w[0]) sp = w[0].payload; if (w[1]) { minSoc = w[1].payload; laagsteMin = Math.min(laagsteMin, minSoc); }
        if (w[4]) limOmv = w[4].payload < 0 ? 1e9 : w[4].payload; if (w[5]) { limLaad = w[5].payload; G.gx_limieten.dvccMaxChargeCurrent = limLaad; G.dvcc_laatst_geschreven = limLaad; G.dvcc_schrijf_ts = klok; }
        modi.add(G.ess_huidige_status.modus);
    };
    const meet = () => {
        const s = ah / capAh * 100, rI = 0.00012;   // per cel, ohm (6 mOhm over 16 cellen is 0,00038; met rust erbij)
        const cel = ocv(s) + I * rI, volt = Math.min(cel * 16, 55.2);
        const soc = Math.max(0, Math.min(100, Math.round(bmsAh / 628 * 100)));
        const Im = I + (o.drift || 0) * (I !== 0);
        if (!(o.weg && o.weg(klok, G))) G.jk_bms = { spanning: volt, stroom: Im, cvl: 55.2, cvlBulk: 55.2, soc, ts: klok, gezien: klok, cel: [cel, cel + 0.01], temp: [o.temp ? o.temp(klok, G) : 15, 18], nominaalAh: 628, celMinId: { pakket: 1, cel: 16 }, celMaxId: { pakket: 2, cel: 3 }, alarmen: o.alarm ? o.alarm(klok, G, cel) : [] };
        else G.jk_bms.ts = klok;
        G.battery_soc = soc; G.battery_soc_ts = klok; Cap({ payload: volt * I });
        const accuW = volt * I, eta = 0.95, acW = accuW > 0 ? accuW / eta : accuW * eta, dc = accuW;
        const l = (v) => ({ v, ts: klok });
        G.accu_omvormer_live = { spanning: l(volt), stroom: l(I), temperatuur: l(15), omvormerW: l(dc), systeemstatus: l(252), netL1: l((acW + 500) / 3), netL2: l((acW + 500) / 3), netL3: l((acW + 500) / 3) };
        G.huisverbruik_ac = { w: 500, ts: klok }; G.pv_vermogen = { w: 0, ac: 0, dc: 0, ts: klok };
        if (!o.zonderOmvormers) [["Dc/0/Voltage", volt], ["Dc/0/Current", I], ["Dc/0/Power", dc], ["Ac/ActiveIn/P", acW + 500], ["Ac/Out/P", 500]].forEach(([k, v]) => Om({ topic: `N/x/vebus/276/${k}`, payload: { value: v } }));
        return { s, soc, volt, cel };
    };
    A({ topic: "laad", payload: o.laad || [] });
    meet(); P({}); stuur(); verwerk(A({ topic: "tick" })); verwerk(A({ payload: { actie: o.actie || "nu", keuze: o.keuze } }));
    const start = klok; let klaarTs = null, planLeer = 0;
    for (let i = 0; i < 12 * 60 * 60; i++) {
        klok += 5000;
        const gat = o.gat ? o.gat(klok, G) : 0;
        if (gat) { klok += gat; if (o.herstart) { A = functie("b9a0000000000008", G); const b = Object.entries(bestand).filter(([k]) => /gezondheid/.test(k)).map(x => x[1]); G.accu_leersessie = null; G.accu_gezondheid = undefined; verwerk(A({ topic: "laad", payload: b })); } }
        const x = meet();
        // Accu en omvormer: setpoint aan het net, begrensd door de laadstroom, omvormer en MinSoC
        const doelW = sp - 500; let Id = doelW > 0 ? Math.min(limLaad, doelW * 0.95 / x.volt) : -Math.min(limOmv + 0, -doelW) / 0.95 / x.volt;
        if (Id < 0 && (x.soc <= minSoc && minSoc > 0 || x.cel < 2.8)) Id = 0;
        if (Id > 0 && x.volt >= 55.15) Id = Math.min(Id, Math.max(0, I * 0.985));
        if (Id < 0 && o.knijp && x.cel < o.knijp) Id = Math.max(Id, I < 0 ? I * 0.9 : -20);   // de BMS knijpt het ontladen af, tot bijna 0 A
        if (Id < 0 && o.stopV && x.volt < o.stopV) Id = 0;
        I = Id; const dAh = I * 5 / 3600; ah = Math.max(0, Math.min(capAh * 1.0005, ah + dAh * (I > 0 ? 0.996 : 1)));
        bmsAh = Math.max(0, Math.min(628, bmsAh + dAh)); if (x.volt >= 55.15) bmsAh = Math.max(bmsAh, Math.min(628, bmsAh + 1)); if (x.cel < 3.0) bmsAh = 0;
        meet(); if (o.stap) o.stap(klok, G, start, (m) => verwerk(A(m)), log);
        verwerk(A({ topic: "tick" })); if (i % 3 === 0) stuur(); if (i % 60 === 0) { P({}); planLeer = Math.max(planLeer, ((G.planning_doorlopend || {}).kwartieren || []).filter(k => k.leer).length); }
        if (!G.accu_leersessie) { if (!klaarTs) klaarTs = klok; if (klok - klaarTs > 3 * 60000) break; }
    }
    const g = G.accu_gezondheid;
    return { sessie: g.sessies.at(-1) || null, G, uur: (klok - start) / 36e5, laagsteMin, eindMin: minSoc, limLaad, limOmv, modi, planLeer, warn: [...(V.warn || []), ...(S.warn || [])], meld: (G.ess_meldingen || []).map(m => m.tekst), pagina: log.pagina, app: log.app, bestand };
}

let fout = 0;
const toets = (naam, r, ok, extra) => { if (!ok) fout++; console.log((ok ? "ok   " : "FOUT ") + naam + "  " + (extra || "") + (ok ? "" : "\n     " + r.meld.slice(0, 4).join("\n     ") + "\n     " + r.warn.slice(0, 3).join("\n     "))); };
const kort = (r) => r.sessie ? `${r.sessie.ah} Ah, verschil ${r.sessie.verschil}%, accu ${r.sessie.rendAccu}%, totaal ${r.sessie.rendTotaal}%, ${r.sessie.duurUur} u, ${r.sessie.soort}` : "geen meting";
const terug = (r) => r.eindMin >= 10 && r.G.accu_leersessie_sturing === null && r.limOmv >= 1000 && r.limLaad >= 100 && r.G.ess_huidige_status.leersessie === false;   // terug bij de planning (die mag meteen laden of ontladen)
module.exports = { draai };
const { fork } = require("child_process"), os = require("os");
const fase = (f, u) => (k, G) => { const s = G.accu_leersessie; return Boolean(s && s.status === "loopt" && s.fase === f && k - s.faseStart > u * 36e5); };
const gestopt = (r) => r.meld.find(m => /Leersessie gestopt/.test(m)) || "";
const herstart = (ms, f = "helft1", extra) => { let n = 0; return Object.assign({ herstart: true, gat: (k, G) => fase(f, f === "rust1" ? 0.7 : 1)(k, G) && n++ === 0 ? ms : 0 }, extra); };
const uurVan = (ts) => new Date(ts).toLocaleTimeString("nl-NL", { timeZone: "Europe/Amsterdam", hour: "2-digit", minute: "2-digit" });
const logVan = (r) => { const k = Object.keys(r.bestand).filter(x => /leersessie_/.test(x)); return k.length === 1 ? JSON.parse(r.bestand[k[0]]) : { p: [] }; };
const oud = { versie: 1, ts: 1, sessie: null, gezondheid: { instellingen: {}, referentie: { ts: 1, ah: 618, leegV: 3, temp: 15 }, sessies: [{ ts: 1, goed: true, ah: 618, kwhUit: 31, opm: [], gezondheid: 100, rendTotaal: 88, rendAccu: 97, soort: "vol", temp: 15 }], maanden: {} } };
const eerste = (w, wRef) => ({ versie: 2, ts: 1, sessie: null, gezondheid: Object.assign({}, oud.gezondheid, { versie: 2, instellingen: { w }, referentie: { ts: 1, ah: 618, leegV: 3, temp: 15, w: wRef } }) });
// Opdrachten van de app: na elke stap een antwoord met code. Dashboard in het Duits, de app krijgt altijd Nederlands (build 68)
const appProef = () => {
    const uitk = [], T = { status: () => ({ actieveBeheerders: 1 }), pogingen: 0, controleerBeheerder: (n, p) => { T.pogingen++; return n === "Voorbeeld" && p === "1234" ? { ok: true } : n === "Dicht" ? { ok: false, fout: "Account geblokkeerd tot 15:00." } : { ok: false, fout: "Naam of pincode klopt niet." }; } };
    const B = { naam: "Voorbeeld", pincode: "1234" };
    let stapNr = 0, planId = null;
    return { actie: "geen", global: { ui_taal: "de", ui_vertalingen: { de: { "Opgeslagen.": "Gespeichert.", "Snelste": "Schnellste", "Leersessie gestopt.": "Lernsitzung gestoppt." } }, ressToegang: T },
        stap: (k, G, start, m, log) => {
            const vraag = (naam, payload, code) => { const n = log.app.length; m({ app: { id: naam }, topic: "app", payload }); const a = log.app.slice(n).filter(x => x.app), r = a.length === 1 ? a[0].antwoord : null;
                uitk.push([naam, Boolean(r) && (code === null ? r.ok === true : r.ok === false && r.code === code && typeof r.fout === "string"), r && (r.code || r.tekst || "ok"), r]); return r || {}; };
            const stand = () => JSON.parse(log.app.filter(x => x.topic === "robosoft/ress/accugezondheid").at(-1).payload);
            const zie = (naam, ok) => uitk.push([naam, Boolean(ok)]);
            G.proefApp = uitk;
            if (stapNr === 0) {
                stapNr = 1;
                const s = stand(), snel = s.keuzes.find(x => x.id === "snel");
                zie("bericht: Nederlands, zonder grafiek", s.v === 1 && s.pincode === true && snel.n === "Snelste" && !snel.graf && s.kan.plan === null && s.kan.stop && log.pagina.keuzes.find(x => x.id === "snel").n === "Schnellste" && log.pagina.keuzes[0].graf && !s.melding);
                vraag("onbekend", { actie: "wissen" }, "onbekend");
                const P = { actie: "plan", keuze: "snel", start: snel.start, eind: snel.eind };
                vraag("plan zonder pincode", P, "beheerder"); zie("lege pincode is geen poging", T.pogingen === 0);
                vraag("plan met foute pincode", Object.assign({ beheerder: { naam: "Voorbeeld", pincode: "0" } }, P), "beheerder");
                vraag("geblokkeerd", Object.assign({ beheerder: { naam: "Dicht", pincode: "0" } }, P), "geblokkeerd");
                vraag("plan met foute keuze", Object.assign({}, P, { beheerder: B, keuze: "x" }), "ongeldig");
                vraag("plan zonder tijden", { actie: "plan", keuze: "snel", beheerder: B }, "ongeldig");
                vraag("plan gewijzigd", Object.assign({}, P, { beheerder: B, start: P.start - 45 * 6e4 }), "gewijzigd");
                vraag("stop zonder sessie", { actie: "stop" }, "geenSessie");
                vraag("rendement zonder meting", { actie: "rendement", waarde: 88, beheerder: B }, "geenMeting");
                vraag("instellingen fout", { actie: "instellingen", instellingen: { ladenV: 9 }, beheerder: B }, "ongeldig");
                const g = vraag("grafiek snelste", { actie: "grafiek", wat: "snel" }, null); zie("grafiek heeft punten", g.graf && g.graf.v.length > 10);
                vraag("grafiek zonder sessie", { actie: "grafiek", wat: "loopt" }, "geenSessie");
                vraag("grafiek onbekend", { actie: "grafiek", wat: 5 }, "ongeldig");
                zie("nog niets gepland", !G.accu_leersessie);
                vraag("plan", Object.assign({ beheerder: B }, P), null);
                planId = G.accu_leersessie && G.accu_leersessie.id; zie("gepland, dashboard zonder melding", planId && stand().id === planId && stand().fase === "gepland" && !log.pagina.melding);
                vraag("nog een plan", Object.assign({ beheerder: B }, P), "bezig");
                vraag("grafiek gepland", { actie: "grafiek", wat: "gepland" }, null);
            } else if (stapNr === 1 && fase("helft1", 0.5)(k, G)) {
                stapNr = 2;
                zie("fase in het bericht", stand().fase === "helft1" && stand().loopt && stand().kan.stop === null);
                const g = vraag("grafiek loopt", { actie: "grafiek", wat: "loopt" }, null); zie("gemeten punten", g.graf && g.graf.p.length > 10 && g.graf.p.length <= 401);
                vraag("rendement tijdens sessie", { actie: "rendement", waarde: 88, beheerder: B }, "bezig");
                vraag("stop andere sessie", { actie: "stop", sessie: 12 }, "gewijzigd");
                const n = log.app.length; for (let q = 0; q < 6; q++) m({ topic: "tick" }); zie("hooguit één bericht per minuut", log.app.length - n <= 1);
                G.proefPlanId = planId;
            } else if (stapNr === 2 && G.accu_gezondheid.sessies.length && !G.accu_leersessie) {
                stapNr = 3;
                const s = stand(), e = G.accu_gezondheid.sessies.at(-1);
                zie("uitkomst in het bericht", s.sessie && s.sessie.id === e.id && !s.sessie.graf && /^Laatste leersessie/.test(s.sessie.kop) && s.uitkomst.rend.waarde === Math.round(e.rendTotaal) && s.uitkomst.cap.waarde === e.kwhUit);
                const g = vraag("grafiek van een sessie", { actie: "grafiek", wat: e.id }, null); zie("met metingen", g.graf && g.graf.p.length > 200 && g.graf.p.length <= 401 && g.sessie && !g.sessie.graf);
                vraag("rendement gewijzigd", { actie: "rendement", waarde: 12, beheerder: B }, "gewijzigd");
                vraag("rendement overnemen", { actie: "rendement", waarde: s.uitkomst.rend.waarde, beheerder: B }, null);
                zie("rendement staat goed", G.victron_blok_instellingen.rendementPct === s.uitkomst.rend.waarde);
                vraag("capaciteit overnemen", { actie: "capaciteit", waarde: s.uitkomst.cap.waarde, beheerder: B }, null);
                zie("daarna uitgegrijsd", stand().kan.rendement === "Deze waarde is al ingesteld." && stand().kan.capaciteit === "Deze waarde is al ingesteld.");
                const nu3 = stand().keuzes.find(x => x.id === "nu");
                vraag("nu starten", { actie: "nu", start: nu3.start, eind: nu3.eind, beheerder: B }, stand().kan.nu ? "bezwaar" : null);
                if (G.accu_leersessie) { const r = vraag("stop met pincodevrije knop", { actie: "stop", sessie: G.accu_leersessie.id }, null); zie("stop in het Nederlands", r.tekst === "Leersessie gestopt."); }
                G.proefKlaar = true;
            }
        } };
};
// Gepland id blijft geldig voor stoppen nadat de sessie begonnen is
const stopProef = () => { let id = null; return { actie: "plan", keuze: "snel", stap: (k, G, s, m, log) => {
    if (!id && G.accu_leersessie) id = G.accu_leersessie.id;
    if (fase("helft1", 0.2)(k, G)) { G.proefAnders = G.accu_leersessie.id !== id; m({ app: { id: "s" }, topic: "app", payload: { actie: "stop", sessie: id } }); G.proefStop = log.app.find(x => x.app).antwoord; } } }; };
const PROEVEN = [
    ["app: alle opdrachten, antwoorden en berichten", appProef, r => r.G.proefKlaar && r.G.proefApp.every(x => x[1]), r => `${r.G.proefApp.filter(x => x[1]).length} van ${r.G.proefApp.length} stappen` + r.G.proefApp.filter(x => !x[1]).map(x => "\n     niet goed: " + x[0] + " " + JSON.stringify(x[3] || x[2] || "").slice(0, 300)).join("")],
    ["app: stoppen met het geplande id na de start", stopProef, r => r.G.proefStop && r.G.proefStop.ok && terug(r), r => `ander id na de start: ${r.G.proefAnders}`],
    ...[1, 0.95, 0.9, 0.8].map(h => [`gezondheid ${h * 100}%`, () => ({ gezond: h }), r => r.sessie && r.sessie.goed && Math.abs(r.sessie.ah / 628 - h) < 0.02 && terug(r) && r.laagsteMin === 0 && !r.warn.length && r.planLeer > 10, kort]),
    ["80% ten opzichte van de eerste meting: melding", () => ({ gezond: 0.795, laad: [JSON.stringify(oud), "{kapot"] }), r => r.sessie && Math.abs(r.sessie.gezondheid - 79.6) < 1.5 && r.meld.some(m => /denk aan vervanging/.test(m)), r => `${r.sessie && r.sessie.gezondheid}%`],
    ["vanaf 25%: ook eerst vol", () => ({ soc: 25 }), r => r.sessie && r.sessie.goed && r.sessie.tijden.naarstart && terug(r), kort],
    ["snelste: alles na elkaar", () => ({ actie: "plan", keuze: "snel" }), r => r.sessie && r.sessie.goed && terug(r) && ["rust1", "rust2"].every(f => r.sessie.tijden[f][1] - r.sessie.tijden[f][0] < 32 * 6e4),
        r => kort(r) + `, start ${uurVan(r.sessie.id)}, zonder reserve ${((r.sessie.geen[1] - r.sessie.geen[0]) / 6e4).toFixed(0)} min`],
    ["voordeligste: hooguit 12 en 4 uur wachten", () => ({ actie: "plan", keuze: "voor" }), r => r.sessie && r.sessie.goed && terug(r) && r.sessie.tijden.rust1[1] - r.sessie.tijden.rust1[0] <= 12.1 * 36e5 && r.sessie.tijden.rust2[1] - r.sessie.tijden.rust2[0] <= 4.1 * 36e5,
        r => kort(r) + `, start ${uurVan(r.sessie.id)}, ontladen ${uurVan(r.sessie.tijden.helft1[0])}, weer laden ${uurVan(r.sessie.tijden.helft2[0])}`],
    ["voordeligste zonder prijzen van morgen: voorlopig, daarna opnieuw", () => { const K = "stroomprijzen_tabel_23-12-2026"; let w = null; return { actie: "plan", keuze: "voor", vooraf: (G) => { w = G[K]; delete G[K]; delete G["stroomprijzen_tabel_24-12-2026"]; },
        stap: (k, G, s) => { if (w && k - s > 36e5) { G.proefVoorlopig = Boolean(G.accu_leersessie && G.accu_leersessie.voorlopig); G[K] = w; w = null; } } }; }, r => r.sessie && r.sessie.goed && r.G.proefVoorlopig, kort],
    ["herstart van 20 minuten tijdens het wachten: gaat verder", () => herstart(1200000, "rust1", { actie: "plan", keuze: "voor" }), r => r.sessie && r.sessie.goed && terug(r), kort],
    ["vol vermogen, kosten en metingen per minuut", () => ({}), r => r.sessie && r.sessie.w === 10000 && r.sessie.volKwh > 0.85 * r.sessie.kwhUit && r.sessie.log && logVan(r).p.length > 300 && r.sessie.stap.helft1[1] < 0 && r.sessie.stap.helft2[1] > 0
        && r.sessie.geen[1] > r.sessie.geen[0] && r.pagina.sessie.graf.p.length > 300, r => kort(r) + `, ${r.sessie.volKwh} kWh op vol vermogen, ${JSON.stringify(r.sessie.stap)}, ${logVan(r).p.length} metingen`],
    ["BMS knijpt af: telt als leeg", () => ({ knijp: 3.02 }), r => r.sessie && r.sessie.goed && r.sessie.leegV >= 3 && terug(r), r => kort(r) + `, leeg bij ${r.sessie && r.sessie.leegV} V, ${r.sessie && r.sessie.volKwh} kWh op vol vermogen`],
    ["versleten accu die boven 20% stopt: telt als leeg", () => ({ gezond: 0.7, knijp: 3.1 }), r => r.sessie && r.sessie.goed && r.sessie.ah < 460 && terug(r), kort],
    ["ander vermogen dan de eerste meting: niet vergelijkbaar", () => ({ laad: [JSON.stringify(eerste(10000, 5000))] }), r => r.sessie && r.sessie.gezondheid === null && r.sessie.opm.some(x => /ander testvermogen/.test(x)), r => r.sessie && r.sessie.opm.join("; ")],
    ["zelfde vermogen als de eerste meting", () => ({ laad: [JSON.stringify(eerste(null, 7000))] }), r => r.sessie && r.sessie.w === 7000 && r.sessie.gezondheid > 98, kort],
    ["zonder gegevens van de omvormers: meet met de BMS", () => ({ zonderOmvormers: true }), r => r.sessie && r.sessie.goed && logVan(r).bron === "bms", kort],
    ["stroommeter wijkt 4 A af: afgekeurd", () => ({ drift: 4 }), r => r.sessie && !r.sessie.goed, kort],
    ["Victron stopt eerder: andere waarde voor leeg", () => ({ stopV: 50.6 }), r => r.sessie && r.sessie.leegV > 3.01 && r.sessie.opm.length, r => kort(r) + `, leeg bij ${r.sessie && r.sessie.leegV} V`],
    ["alarm: stopt", () => ({ alarm: (k, G) => fase("helft1", 1)(k, G) ? [{ k: "HighTemperature", s: 2 }] : [] }), r => !r.sessie && terug(r), gestopt],
    ["te koud: stopt", () => ({ temp: (k, G) => fase("helft1", 1)(k, G) ? 4 : 15 }), r => !r.sessie && terug(r), gestopt],
    ["koud vooraf: start niet", () => ({ temp: () => 8 }), r => !r.sessie && r.uur < 0.2, r => r.pagina.bezwaren.join("; ")],
    ["JK-BMS valt weg: stopt", () => ({ weg: fase("helft1", 1) }), r => !r.sessie && terug(r), gestopt],
    ["DESS aan: stopt", () => ({ stap: (k, G) => { if (fase("helft1", 1)(k, G)) G.ess_ingeschakeld = true; } }), r => !r.sessie && !r.G.accu_leersessie, gestopt],
    ["handmatig: stopt", () => ({ stap: (k, G) => { if (fase("helft1", 1)(k, G)) G.handmatige_override = { actief: true, modus: "wacht", eindTimestamp: k + 36e5, eindTijd: "x" }; } }), r => !r.sessie && !r.G.accu_leersessie, gestopt],
    ["zelf gestopt", () => ({ stap: (k, G, s, m) => { if (fase("helft1", 1)(k, G)) m({ payload: { actie: "stop" } }); } }), r => !r.sessie && terug(r), gestopt],
    ["herstart van 3 minuten: gaat verder", () => herstart(180000), r => r.sessie && r.sessie.goed && Math.abs(r.sessie.ah - 628) < 16, kort],
    ["herstart van 20 minuten: ongeldig", () => herstart(1200000), r => !r.sessie, gestopt],
    ["RESS uit: stopt", () => ({ stap: (k, G) => { if (fase("helft1", 1)(k, G)) G.ress_hoofdschakelaar = { aan: false, uitSinds: k }; } }), r => !r.sessie && !r.G.accu_leersessie && !r.G.accu_leersessie_sturing, gestopt],
    ["auto laadt: start niet", () => ({ global: { ev_laadpaal: { w: 7000, status: 2, ts: echteDate.parse("2026-12-22T20:00:00+01:00") } } }), r => !r.sessie && r.uur < 0.2 && r.pagina.bezwaren.some(x => /auto laadt/.test(x)), r => r.pagina.bezwaren.join("; ")],
    ["laadtimer in die uren: start niet", () => ({ global: { ev_timer: { aan: true, van: echteDate.parse("2026-12-22T18:00:00+01:00"), tot: echteDate.parse("2026-12-22T21:00:00+01:00") } } }), r => !r.sessie && r.uur < 0.2, r => r.pagina.bezwaren.join("; ")],
    ["auto gepland: start niet", () => ({ global: { ev_plan: { actief: true, kwartieren: [{ ts: echteDate.parse("2026-12-22T22:00:00+01:00"), w: 7000 }] } } }), r => !r.sessie && r.uur < 0.2, () => ""],
];
module.exports = { draai };
if (process.argv[2] === "deel") {
    const [naam, opties, ok, tekst] = PROEVEN[Number(process.argv[3])];
    const r = draai(opties()); toets(naam, r, ok(r), tekst(r)); process.exit(fout ? 1 : 0);
} else if (require.main === module) {
    // elke proef in een eigen proces, zoveel tegelijk als er processorkernen zijn
    // node test.js <tekst>: alleen de proeven met die tekst in de naam
    const kies = PROEVEN.map((p, n) => n).filter(n => !process.argv[2] || new RegExp(process.argv[2]).test(PROEVEN[n][0]));
    let i = 0, mis = 0, bezig = 0;
    const volgende = () => {
        while (bezig < os.cpus().length && i < kies.length) { bezig++; fork(__filename, ["deel", String(kies[i++])]).on("exit", c => { bezig--; if (c) mis++; volgende(); }); }
        if (!bezig && i >= kies.length) { console.log(mis ? `${mis} van ${kies.length} fout` : `alle ${kies.length} proeven goed`); process.exitCode = mis ? 1 : 0; }
    };
    volgende();
}
