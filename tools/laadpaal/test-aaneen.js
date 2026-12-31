// Proeven van aaneen laden (build 76): de planning van de auto (7.0) en die van de thuisaccu (2.0) samen, een hele nacht kwartier voor kwartier.
//   node tools/laadpaal/test-aaneen.js [aantal nachten]
const vm = require("vm"), fs = require("fs"), path = require("path");
const lees = (f, id) => JSON.parse(fs.readFileSync(path.join(__dirname, "../../flows/aangepast", f), "utf8")).find(n => n.id === id).func;
const AUTO = process.env.AUTO ? JSON.parse(fs.readFileSync(process.env.AUTO, "utf8")).find(n => n.id === "b7a0000000000011").func : lees("7.0 Dashboard Laadpaal.json", "b7a0000000000011"), ACCU = lees("2.0 Prijzen Blokken en Victron Uitsturing.json", "b61a000000000001");
const Q = 900000, KW = 0.69, dag0 = Date.parse("2026-12-26T23:00:00Z");
let fouten = 0; const ok = (n, g, x) => { if (!g) fouten++; console.log((g ? "ok   " : "FOUT ") + n + (g ? "" : "  " + JSON.stringify(x).slice(0, 900))); };
let zaad = 11; const rnd = () => (zaad = zaad * 16807 % 2147483647) / 2147483647, tussen = (a, b) => a + rnd() * (b - a);
const maak = (code, W) => { const sb = { W, node: { status() {}, warn() {}, error(e) { throw e; } } }, C = {}; const op = (o) => ({ get: (k) => o[k], set: (k, v) => { o[k] = v; } });
    vm.createContext(sb); Object.assign(sb, { global: op(W.G), flow: op(W.FL), context: op(C) });
    const f = vm.runInContext("const _D=Date;(function(msg){class Date extends _D{constructor(...a){a.length?super(...a):super(W.nu)}static now(){return W.nu}}\n" + code + "\n})", sb); return (msg) => f(msg || {}); };
// prijs(k): inkoop in kwartier k vanaf middernacht 27-12; vanaf = uur waarop de sessie begint
const nodigVoor = (cap, doel) => cap * (doel - 20) / 100 / 0.9;
let W_NU = () => 0;   // het kwartier dat nu loopt, voor prijzen die onderweg veranderen
const nacht = (o) => {
    const W = { nu: dag0 + (o.vanaf ?? 20) * 3600000 + 5000, FL: { lp_ev: { inst: 1, waarden: { MaxCurrent: 16, SetCurrent: 16 } } }, G: {} }, G = W.G;
    W_NU = () => (W.nu - dag0) / Q;
    const tab = (d) => Array.from({ length: 96 }, (_, k) => ({ start_ts: dag0 + (d * 96 + k) * Q, kwartier: k, start: "", eind: "", prijs_inkoop_zonneplan: o.prijs(d * 96 + k), prijs_verkoop_zonneplan: o.prijs(d * 96 + k) - 0.01 }));
    G["stroomprijzen_tabel_27-12-2026"] = tab(0); G["stroomprijzen_tabel_28-12-2026"] = tab(1);
    G.battery_soc = o.soc ?? 50; G.cyclus_instellingen = { accuKostenPerKwh: 0.03, minCyclusVerschil: 0.05 };
    G.victron_blok_instellingen = { rendementPct: 88, accuCapaciteitKwh: o.accu ?? 32, laadDoelSocPct: 100, ontladenMinSocPct: 20, wachtMinSocPct: 10, ladenDagStart: "06:00", ladenNachtStart: "21:00", ladenDagAcSetpointW: o.stil ? 0 : 6000, ladenNachtAcSetpointW: o.stil ? 0 : 6000,
        ontlaadDagAcSetpointW: o.stil ? 0 : -6000, ontlaadNachtAcSetpointW: o.stil ? 0 : -6000, wachtAcSetpointW: -50, aansluitlimietNetKw: o.net ?? 17.25, nachtverbruikKw: o.huis ?? 0.5, evDoorladenMin: o.balans ?? 60 };
    G.ev_instellingen = { autos: [{ id: "a", naam: "Auto", cap: o.cap ?? 60, verlies: 10 }], gekozen: "a" };
    G.ev_sessie = { start: W.nu, autoId: "a", aanvang: 20, doel: o.doel ?? 70, keuze: o.keuze || "10", klaarTs: dag0 + (24 + (o.klaar ?? 7)) * 3600000, gemetenKwh: 0 };
    let nodig = nodigVoor(o.cap ?? 60, o.doel ?? 70); let auto = maak(AUTO, W), accu = maak(ACCU, W); const cap = o.cap ?? 60, r = { k: [], euro: 0, accuEuro: 0, ms: 0, uitBij: [] };
    // zoals in het echt: de auto plant, vraagt de accu om opnieuw te rekenen (hooguit 2 keer per 5 minuten) en plant dan weer
    const plan = () => { G["stroomprijzen_tabel_27-12-2026"] = tab(0); G["stroomprijzen_tabel_28-12-2026"] = tab(1); for (let i = 0; i < 4; i++) { const t = performance.now(), u = auto(); r.ms = Math.max(r.ms, performance.now() - t); if (!u || !u[1]) break; accu({ topic: u[1].topic }); } };
    accu({ topic: "" });
    for (let k = 0; W.nu < G.ev_sessie.klaarTs && G.ev_sessie.gemetenKwh < nodig - 0.05; k++) {
        if (o.elk) { const x = o.elk(k, G, W); if (x === 'herstart') { delete G.ev_plan; delete G.planning_doorlopend; delete G.planning_proef; W.FL = { lp_ev: W.FL.lp_ev }; auto = maak(AUTO, W); accu = maak(ACCU, W); accu({ topic: '' }); } nodig = nodigVoor(o.cap ?? 60, G.ev_sessie.doel); }
        let begin = null; for (const min of [0, 5, 10]) { const t0 = W.nu; W.nu += min * 60000; if (min) { const e = W.G.ev_sessie.gemetenKwh; const n = (G.ev_plan.kwartieren || []).find(x => x.ts === Math.floor(W.nu / Q) * Q); W.G.ev_sessie.gemetenKwh = e + (n ? n.a * KW * min / 60 : 0); plan(); W.G.ev_sessie.gemetenKwh = e; } else { plan(); begin = (G.ev_plan.kwartieren || []).find(x => x.ts === Math.floor(W.nu / Q) * Q); } W.nu = t0; }
        const q = Math.floor(W.nu / Q) * Q, n = begin, h = (G.planning_doorlopend.kwartieren || []).find(x => x.ts === q), p = o.prijs(Math.round((q - dag0) / Q));
        const kwh = n ? Math.min(n.a * KW / 4, nodig - G.ev_sessie.gemetenKwh) : 0, accuKw = Math.max(0, h.kwh) * 4;
        r.k.push({ t: new Date(q + 3600000).toISOString().slice(11, 16), a: n ? n.a : 0, laag: !!(n && n.laag), balans: (G.ev_plan.balans || []).slice(), m: h.m, p, net: (n ? n.a * KW : 0) + h.c * 4 + (h.m === "l" ? accuKw : 0), haalt: G.ev_plan.genoeg });
        if (kwh > 0) G.ev_sessie.loopt = true; r.euro += kwh * p; G.ev_sessie.gemetenKwh += kwh; G.battery_soc = h.socNa;
        const ps = G.planning_doorlopend.kwartieren.find(x => x.ts === q); r.accuEuro += ps.kwh > 0 ? ps.kwh * p : ps.kwh * (p - 0.01);
        W.nu += Q; plan();
    }
    r.klaar = G.ev_sessie.gemetenKwh >= nodig - 0.06; r.soc = G.battery_soc; r.lijn = r.k.map(x => x.a).join(" "); r.net = Math.max(...r.k.map(x => x.net));
    const aan = r.k.map(x => x.a > 0), e = aan.indexOf(true), l = aan.lastIndexOf(true); r.begin = r.k[e] && r.k[e].t; r.gaten = e < 0 ? 0 : aan.slice(e, l + 1).filter(x => !x).length; r.vanaf = e;
    r.slot = r.k.at(-1); return r;
};
const dal = (k) => 0.3 - (k >= 100 && k < 104 || k >= 108 && k < 113 ? 0.12 : k >= 104 && k < 108 ? 0.04 : 0) + (k % 7) * 1e-4;   // goedkoop 01:00-02:00 en 03:00-04:15, ertussen duurder
if (!process.env.AUTO) {
    let r = nacht({ prijs: dal, stil: 1, doel: 60 }); const max = Math.max(...r.k.map(x => x.a));
    ok("begint in het dal, laadt aaneen, in het dure uur op 6 A", r.klaar && !r.gaten && r.begin >= "00:30" && r.begin <= "01:00" && r.k.filter(x => x.t >= "02:00" && x.t < "03:00").every(x => x.a === 6 && x.laag) && max === 16, [r.begin, r.lijn]);
    r = nacht({ prijs: dal, stil: 1, vanaf: 23, doel: 100, klaar: 5 }); ok("weinig tijd: op tijd klaar en aaneen", r.klaar && !r.gaten, [r.begin, r.lijn]);
    const vlak = nacht({ prijs: () => 0.25, stil: 1 }); ok("overal dezelfde prijs: geen onnodige 6 A", vlak.klaar && vlak.k.filter(x => x.laag).length <= 1, vlak.lijn);
    // aansluiting vol: geen 6 A naast het huis
    r = nacht({ prijs: dal, stil: 1, net: 6, huis: 2.4 }); ok("nooit 6 A over op de aansluiting: laadt niet", r.k.every(x => x.a === 0), r.lijn);
    r = nacht({ prijs: dal, net: 10, accu: 40, soc: 15 }); ok("thuisaccu laadt ook, 10 kW: aaneen, onder de limiet", r.klaar && !r.gaten && r.net <= 10.05, [r.net, r.lijn]);
    // prijzen veranderen onderweg
    const later = (k) => W_NU() < 96 ? dal(k) : k >= 116 && k < 126 ? 0.02 : dal(k); r = nacht({ prijs: later, stil: 1 }); ok("nieuwe prijzen vóór het begin: schuift naar het nieuwe dal", r.klaar && !r.gaten && r.begin >= "03:00", [r.begin, r.lijn]);
    const onderweg = (k) => W_NU() < 103 ? dal(k) : k >= 116 && k < 126 ? 0.02 : dal(k); r = nacht({ prijs: onderweg, stil: 1 }); ok("nieuwe prijzen tijdens het laden: onderbreekt niet, houdt op 6 A over voor het nieuwe dal", r.klaar && !r.gaten && r.k.filter(x => x.t >= "03:15" && x.t < "05:00").some(x => x.laag) && r.k.filter(x => x.t >= "05:00" && x.a > 6).length, [r.begin, r.lijn]);
    // doel en eindtijd veranderen onderweg
    r = nacht({ prijs: dal, stil: 1, elk: (k, G) => { if (G.ev_sessie.gemetenKwh > 8) G.ev_sessie.doel = 90; } }); ok("hoger doel tijdens het laden: aaneen door tot het nieuwe doel", r.klaar && !r.gaten && r.euro > 0, r.lijn);
    r = nacht({ prijs: dal, stil: 1, elk: (k, G) => { if (G.ev_sessie.gemetenKwh > 8) G.ev_sessie.doel = 50; } }); ok("lager doel tijdens het laden: stopt op het nieuwe doel", r.klaar && !r.gaten, r.lijn);
    r = nacht({ prijs: dal, stil: 1, elk: (k, G) => { if (G.ev_sessie.gemetenKwh > 8) G.ev_sessie.klaarTs = dag0 + 27.5 * 3600000; } }); ok("vroegere eindtijd: gaat naar vol vermogen", !r.gaten && r.k.filter(x => x.a === 16).length >= 7, r.lijn);
    r = nacht({ prijs: dal, stil: 1, elk: (k, G) => { if (G.ev_sessie.gemetenKwh > 8) G.ev_sessie.klaarTs = dag0 + 33 * 3600000; } }); ok("latere eindtijd: blijft aaneen", r.klaar && !r.gaten, r.lijn);
    // herstart
    let h = 0; r = nacht({ prijs: dal, stil: 1, elk: (k, G) => { if (G.ev_sessie.gemetenKwh > 8 && !h++) return "herstart"; } }); ok("herstart tijdens het laden: gaat aaneen door", h > 0 && r.klaar && !r.gaten, r.lijn);
    h = 0; r = nacht({ prijs: dal, stil: 1, elk: (k) => { if (k === 6) return "herstart"; } }); ok("herstart tijdens het wachten: begint gewoon in het dal", r.klaar && !r.gaten && r.begin >= "00:30", [r.begin, r.lijn]);
    // stekker eruit: opnieuw het gunstigste moment
    r = nacht({ prijs: dal, stil: 1, elk: (k, G, W) => { if (k === 3) G.ev_sessie.loopt = false; } }); ok("nog niet begonnen: wacht", r.begin >= "00:30", r.begin);
    // balanceren
    r = nacht({ prijs: dal, doel: 100, cap: 40 }); const b = r.k[0].balans; ok("doel 100%: 6 A vrijgehouden na het einde", b.length === 4 && b.every(x => x.w === 4140), b);
    ok("doel 70%, of balanceren op 0: niets vrijgehouden", !nacht({ prijs: dal }).k[0].balans.length && !nacht({ prijs: dal, doel: 100, cap: 40, balans: 0 }).k[0].balans.length);
}
const N = Number(process.argv[2]) || 40, m = { n: 0, ms: 0, net: 0, laag: 0 }, slecht = [];
for (let i = 0; i < N; i++) {
    const ruis = Array.from({ length: 200 }, () => tussen(-0.03, 0.03)), f = tussen(0, 6), g = tussen(0.03, 0.12), net = [17.25, 17.25, 13.75, 10][i % 4];
    const r = nacht({ prijs: (k) => 0.25 + g * Math.sin(k / 96 * 6.28 * 2 + f) + ruis[k], vanaf: Math.round(tussen(18, 23)), soc: tussen(15, 95), doel: Math.round(tussen(50, 95)), net, huis: tussen(0.3, 1.5), keuze: i % 3 ? "10" : "16" });
    m.n++; m.ms = Math.max(m.ms, r.ms); m.laag += r.k.filter(x => x.laag).length;
    if (r.net > net + 0.36) slecht.push(["boven de aansluiting", i, r.net, net]);
    if (r.gaten) slecht.push(["onderbroken", i, r.lijn]);
    if (!r.klaar && r.slot.haalt) slecht.push(["niet op tijd", i, r.lijn]);
}
ok(`${N} wisselende nachten met thuisaccu: aaneen, nooit boven de aansluiting, op tijd klaar`, !slecht.length, slecht);
console.log(`     gemiddeld ${(m.laag / m.n).toFixed(1)} kwartieren op 6 A; zwaarste berekening ${m.ms.toFixed(1)} ms`);
console.log(fouten ? fouten + " FOUT" : "alles goed"); process.exit(fouten ? 1 : 0);
