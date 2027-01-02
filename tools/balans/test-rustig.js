// Proeven van build 81: rustige planning (Starttijd wisselen vanaf), het gehaalde laadvermogen en de instelling vanuit een oudere app.
//   node tools/balans/test-rustig.js
const fs = require("fs"), path = require("path"), MAP = path.join(__dirname, "../../flows/aangepast/"), lees = (v) => JSON.parse(fs.readFileSync(MAP + fs.readdirSync(MAP).find(f => f.startsWith(v)), "utf8"));
const f2 = lees("2.0"), f6 = lees("6.0"), maak = (f, id) => new Function("global", "flow", "context", "node", "msg", "env", "Date", f.find(n => n.id === id).func);
let fouten = 0; const ok = (n, g, x) => { if (!g) fouten++; console.log((g ? "ok   " : "FOUT ") + n + (g ? "" : "  " + JSON.stringify(x))); };
const op = (o) => ({ get: (k) => o[k], set: (k, v) => { o[k] = v; } }), stil = { status() {}, warn() {}, error() {}, send() {} }, Q = 900000, dag0 = Date.parse("2026-12-31T23:00:00Z"), D = "01-01-2027";
const hm = (i) => String((i % 96) / 4 | 0).padStart(2, "0") + ":" + String(i % 4 * 15).padStart(2, "0"), plan = maak(f2, "b61a000000000001"), stuur = maak(f2, "00e7b331fea51c50");
// Verzonnen prijzen: een nacht en ochtend met bijna even dure kwartieren, daarna duur
const P = Array.from({ length: 96 }, (_, i) => i < 44 ? 0.19 + [0, 0.002, -0.003, 0.001, -0.002, 0.003, -0.001][i * 5 % 7] + (i % 9 === 0 ? -0.006 : 0) : 0.27 - (i - 44) / 1000);
function wereld(o = {}) {
    let nu = dag0; class X extends Date { constructor(...a) { a.length ? super(...a) : super(nu); } static now() { return nu; } }
    const prijs = (o.prijs || P).slice(), G = { ress_installatie: { nodig: false }, ess_ingeschakeld: false, ress_hoofdschakelaar: { aan: true }, tarief_instellingen: { timeZone: "Europe/Amsterdam" }, cyclus_instellingen: Object.assign({ accuKostenPerKwh: 0.03, minCyclusVerschil: 0.05 }, o.cyclus),
        victron_blok_instellingen: { rendementPct: 88, ladenMinSocPct: 10, ladenDagStart: "06:00", ladenNachtStart: "21:00", ladenDagAcSetpointW: 9000, ladenNachtAcSetpointW: 6000, ontlaadDagAcSetpointW: -9000, ontlaadNachtAcSetpointW: -9000, ontladenMinSocPct: 35, wachtMinSocPct: 10, wachtAcSetpointW: -50,
            accuCapaciteitKwh: 32, laadDoelSocPct: 100, nachtverbruikKw: 1, gxPlafondLaadW: 15000, gxPlafondOmvormerW: 15000 }, stat_data: o.stat || {} };
    const w = { G, soc: o.soc || 15, wissels: 0, kost: 0, geladen: 0, C: {}, CP: {}, prijs, nu: () => nu };
    w.tabel = () => { G["stroomprijzen_tabel_" + D] = prijs.map((p, k) => ({ start_ts: dag0 + k * Q, kwartier: k, start: hm(k), eind: hm(k + 1), prijs_inkoop_zonneplan: p, prijs_verkoop_zonneplan: p - 0.12 })); }; w.tabel();
    w.komend = () => G.planning_doorlopend.kwartieren.filter(k => k.datum === D && k.m === "l" && k.ts > nu).map(k => k.start).join(" ");
    w.reken = () => { G.battery_soc = Math.round(w.soc); G.battery_soc_ts = nu; plan(op(G), op({}), op(w.CP), stil, {}, {}, X); };
    w.zet = (ts) => { nu = ts; };
    w.tot = (uur) => { let vorig = null; for (; nu < dag0 + uur * 4 * Q; nu += 15000) {
        G.battery_soc = Math.round(w.soc); G.battery_soc_ts = nu;
        if ((nu - dag0) % 300000 === 0) { w.reken(); const l = w.komend(); if (vorig !== null && l !== vorig.split(" ").filter(s => dag0 + (+s.slice(0, 2) * 4 + s.slice(3) / 15) * Q > nu).join(" ")) w.wissels++; vorig = l; }
        const r = stuur(op(G), op({}), op(w.C), stil, { payload: {} }, {}, X), s = r && r[0] && r[0].payload; if (!s) continue;
        const q = Math.floor((nu - dag0) / Q), laadt = String(s.modus).startsWith("laden"), kw = q >= 24 ? 9 : 6, huis = (q * 7 % 5 < 2 ? 1.6 : 0.9) + 0;
        if (laadt) { w.soc = Math.min(100, w.soc + kw / 240 / 32 * 100); w.geladen += kw / 240; w.kost += (huis + kw / 0.94) / 240 * prijs[q]; } else if (w.soc > 10) w.soc -= huis / 240 / 32 * 106; else w.kost += huis / 240 * prijs[q];
    } w.netto = w.kost - (w.soc - 10) * 0.32 * 0.94 * 0.19; return w; };
    return w;
}
const los = wereld({ cyclus: { wisselVoordeel: 0 } }).tot(11), rust = wereld().tot(11);
ok(`rustiger: ${los.wissels} wijzigingen met 0, ${rust.wissels} met de standaard van 2 cent`, los.wissels >= 6 && rust.wissels <= los.wissels / 2, [los.wissels, rust.wissels]);
ok(`niet duurder (€ ${los.netto.toFixed(2)} en € ${rust.netto.toFixed(2)})`, rust.netto <= los.netto + 0.05 && rust.geladen > 3, [los.netto, rust.netto]);
ok("ontbreekt de instelling, dan geldt 0,02", wereld({ cyclus: { wisselVoordeel: 0.02 } }).tot(4).komend() === wereld().tot(4).komend());
// De grens geldt voor het totaal: een kwartier van 1,5 kWh dat 0,5 cent per kWh goedkoper is wisselt niet, 6 cent per kWh wel
for (const [cent, wisselt] of [[0.5, false], [6, true]]) {
    const vlak = P.map((p, i) => i < 24 ? 0.2 : 0.27), w = wereld({ soc: 16, prijs: vlak.map((p, i) => i === 10 ? 0.19 : p) }); w.reken(); const voor = w.komend(), eerst = voor.split(" ")[0];
    const vrij = Array.from({ length: 24 }, (_, i) => i).find(i => i > 3 && !voor.split(" ").includes(hm(i))); w.prijs[vrij] = w.prijs[(+eerst.slice(0, 2)) * 4 + eerst.slice(3) / 15] - cent / 100; w.tabel(); w.reken();
    ok(`${String(cent).replace(".", ",")} cent per kWh goedkoper: ${wisselt ? "wel" : "niet"} wisselen`, (w.komend() !== voor) === wisselt, [voor, w.komend(), hm(vrij)]);
}
{ const w = wereld({ soc: 45, prijs: P.map((p, i) => i < 30 ? 0.24 : p) }), vroeg = () => w.komend().split(" ").filter(x => x && x < "06:00").length; w.reken(); const voor = vroeg(); w.soc = 11; w.reken(); ok("accu dreigt leeg te raken: wel wisselen", voor === 0 && vroeg() > 0, [voor, w.komend()]); }
// ---- gehaald laadvermogen ----
const metingen = (n, netWh, o = {}) => { const uit = {}; for (let i = 0; i < n; i++) { const ts = dag0 - (o.terug || 12 * 4) * Q + i * Q, m = new Date(ts + 3600000).toISOString().slice(0, 7), r = [250, netWh(i), 0, 0, 0, 0, 0, 0, o.soc || 50]; if (o.reden) r[19] = o.reden; (uit[m] = uit[m] || {})[ts] = r; } return uit; };
const verm = (stat) => { const w = wereld({ stat }); w.reken(); return w.G.planning_doorlopend.laadvermogen; };
ok("zonder metingen: null, dus het ingestelde vermogen", JSON.stringify(verm({})) === '{"dag":null,"nacht":null}');
let l = verm(metingen(8, i => i === 0 || i === 7 ? 1200 : 1700)); ok("gemeten 6,8 kW overdag; halve kwartieren tellen niet mee", l.dag === 6800 && l.nacht === null, l);
ok("nacht: 5,6 kW gemeten bij 6 kW ingesteld", verm(metingen(8, () => 1400, { terug: 8 })).nacht === 5600, verm(metingen(8, () => 1400, { terug: 8 })));
ok("setpoint gehaald: null", verm(metingen(8, () => 2230)).dag === null); ok("2 kwartieren is te weinig", verm(metingen(2, () => 1700)).dag === null);
ok("bijna volle accu en leersessie tellen niet mee", verm(metingen(8, () => 1700, { soc: 97 })).dag === null && verm(metingen(8, () => 1700, { reden: 5 })).dag === null);
{ const a = wereld(), b = wereld({ stat: metingen(8, () => 1700) }); a.reken(); b.reken(); const k = (w) => w.G.planning_doorlopend.kwartieren.filter(x => x.m === "l" && x.start >= "06:00" && x.start < "21:00")[0];
    ok("de planning rekent met het gemeten vermogen", k(a) && k(b) && Math.abs(k(b).socNa - k(b).socVoor - 1.7 / 32 * 100) < 0.3 && k(a).socNa - k(a).socVoor > 6.5, [k(a), k(b)]); }
// ---- opslaan: dashboard en app, ook een app die de instelling niet kent ----
const f4 = lees("4.0"), form = { accuKostenPerKwh: 0.03, minCyclusVerschil: 0.05, btwPct: 21, energiebelasting: 0.1, inkoopOpslag: 0.02, verkoopOpslag: 0.02, zonnebonusFactor: 1.1, formulaInkoop: "p", formulaVerkoop: "p", formulaVerkoopZonnebonus: "p" };
for (const [naam, f, id] of [["dashboard", f4, "544a017b17ecf157"], ["app", f6, "a0e60000000000f2"]]) {
    const sla = (extra, oud) => { const G = { cyclus_instellingen: Object.assign({}, oud), tarief_instellingen: {} }; maak(f, id)(op(G), op({}), op({}), stil, { payload: Object.assign({}, form, extra) }, {}, Date); return G.cyclus_instellingen; };
    ok(naam + ": waarde bewaren", sla({ wisselVoordeel: "0.05" }, {}).wisselVoordeel === 0.05); ok(naam + ": 0 mag", sla({ wisselVoordeel: 0 }, { wisselVoordeel: 0.05 }).wisselVoordeel === 0);
    ok(naam + ": veld ontbreekt, dan blijft de waarde staan", sla({}, { wisselVoordeel: 0.07 }).wisselVoordeel === 0.07); ok(naam + ": buiten de grenzen geweigerd", sla({ wisselVoordeel: 9 }, { wisselVoordeel: 0.07 }).wisselVoordeel === 0.07);
}
{ const G = { ress_hoofdschakelaar: { aan: true }, cyclus_instellingen: { accuKostenPerKwh: 0.03, minCyclusVerschil: 0.05, wisselVoordeel: 0.07 }, tarief_instellingen: {}, victron_blok_instellingen: {} }, gestuurd = [];
    const node = Object.assign({}, stil, { send: (x) => gestuurd.push(x) }), c = { cmd: "instellingen", sentAt: Date.now(), id: "p1", ts: Date.now(), waarden: { slijtage: 0.04 } };
    const r = new Function("global", "flow", "context", "node", "msg", "env", "setTimeout", f6.find(n => n.id === "a0e60000000000c1").func)(op(G), op({}), op({}), node, { topic: "robosoft/ress/cmd", payload: c }, { get: () => "" }, (fn) => fn());
    const alles = [r, ...gestuurd].flat(3).filter(x => x && x.payload && x.payload.minCyclusVerschil !== undefined); ok("opdracht van app-build 91 (zonder de instelling): 0,07 blijft", alles.length === 1 && Number(alles[0].payload.wisselVoordeel) === 0.07 && Number(alles[0].payload.accuKostenPerKwh) === 0.04, [r, gestuurd]); }
console.log(fouten ? fouten + " FOUT" : "alles goed"); process.exit(fouten ? 1 : 0);
