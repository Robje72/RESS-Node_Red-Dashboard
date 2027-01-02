// Proeven van Verloop en de controle van de planning (build 80): planning, sturing, meten en controleren samen nagespeeld met verzonnen prijzen.
//   node tools/verloop/test.js [flowbestand 2.0]     (met een ouder bestand van 2.0 zie je of de fout van 1 januari 2027 een waarschuwing had gegeven)
const fs = require("fs"), path = require("path"), MAP = path.join(__dirname, "../../flows/aangepast/"), laad = (p) => JSON.parse(fs.readFileSync(p, "utf8")), zoek = (v) => MAP + fs.readdirSync(MAP).find(f => f.startsWith(v));
const oud = !!process.argv[2], f2 = laad(process.argv[2] || zoek("2.0")), f3 = laad(zoek("3.0")), lees = (n) => fs.readFileSync(path.join(__dirname, n), "utf8");
const maakT = (code) => new Function("global", "flow", "context", "node", "msg", "env", "Date", code), van = (f, id) => maakT(f.find(n => n.id === id).func);
let fouten = 0; const ok = (n, g, x) => { if (!g) fouten++; console.log((g ? "ok   " : "FOUT ") + n + (g ? "" : "  " + JSON.stringify(x))); };
const op = (o) => ({ get: (k) => o[k], set: (k, v) => { o[k] = v; } }), stil = { status() {}, warn() {}, error() {}, send() {} }, Q = 900000, dag0 = Date.parse("2026-12-31T23:00:00Z"), D = "01-01-2027", DK = "2027-01-01", T = (s) => dag0 + (+s.slice(0, 2) * 60 + +s.slice(3)) * 60000;
const hm = (i) => String((i % 96) / 4 | 0).padStart(2, "0") + ":" + String(i % 4 * 15).padStart(2, "0");
// Met een ouder bestand: de prijzen van tools/balans/test-laadblok.js, waarbij build 78 kwartieren oversloeg
const P = oud ? [22, 22, 21.6, 21.2, 22.3, 22, 21.9, 21.9, 22, 21.8, 20.7, 19.8, 20.7, 20, 19, 18.3, 18.7, 18.7, 18.1, 17.6, 18.4, 18.2, 18.1, 17.9, 17.9, 18, 18.3, 18.4, 18.4, 18.3, 18.2, 18.1, 19, 18.8, 18.3, 17.7, 19, 17.7, 18, 17.8, 17.9, 18.2, 18, 17.5, 17.2, 17.3, 18, 19, 20, 20.5, 21, 20, 17.4, 17.6, 19, 20.5].concat(Array.from({ length: 40 }, (_, i) => 27 - i / 10)).map(x => x / 100) : Array.from({ length: 96 }, (_, i) => (i < 48 ? 18 + Math.sin(i * 1.7) : i >= 68 && i < 84 ? 45 : 27) / 100);
const plan = van(f2, "b61a000000000001"), stuur = van(f2, "00e7b331fea51c50"), meet = van(f3, "b3a0000000000012"), OORDEEL = lees("oordeel.js"), controle = maakT(OORDEEL + lees("controle.js")), verloop = maakT(OORDEEL + lees("lezen.js")), bericht = maakT(lees("waarschuwingen.js"));
const KW = oud ? 13500 : 9000;
function wereld(o = {}) {
    let nu = dag0; class X extends Date { constructor(...a) { a.length ? super(...a) : super(nu); } static now() { return nu; } }
    const G = { ress_geheugen: { gelezen: true }, ress_installatie: { nodig: false }, ess_ingeschakeld: false, stat_geladen: true, stat_data: {}, stat_dagen: {}, ress_hoofdschakelaar: { aan: true }, tarief_instellingen: { timeZone: "Europe/Amsterdam" }, cyclus_instellingen: { accuKostenPerKwh: 0.03, minCyclusVerschil: 0.05 },
        victron_blok_instellingen: { rendementPct: oud ? 85 : 90, ladenMinSocPct: 10, ladenDagStart: "06:00", ladenNachtStart: "21:00", ladenDagAcSetpointW: KW, ladenNachtAcSetpointW: KW, ontlaadDagAcSetpointW: -9000, ontlaadNachtAcSetpointW: -9000, ontladenMinSocPct: oud ? 35 : 15, wachtMinSocPct: 10, wachtAcSetpointW: -50, accuCapaciteitKwh: 32, laadDoelSocPct: oud ? 80 : 100, nachtverbruikKw: 1, gxPlafondLaadW: 15000, gxPlafondOmvormerW: 15000 },
        ["stroomprijzen_tabel_" + D]: P.map((p, k) => ({ start_ts: dag0 + k * Q, kwartier: k, start: hm(k), eind: hm(k + 1), prijs_inkoop_zonneplan: p, prijs_verkoop_zonneplan: p - (oud ? 0.12 : 0.05) })) };
    const w = { G, soc: o.soc || 14, kwartier: {}, uit: [], storing: () => false, C: { p: {}, s: {}, m: {}, c: {}, v: {}, b: {} }, nu: () => nu, berichten: [] };
    w.tot = (t) => { for (const eind = T(t); nu < eind; nu += 5000) {
        const s15 = (nu - dag0) % 15000 === 0, uit = G.ress_hoofdschakelaar.aan === false;
        G.battery_soc = Math.round(w.soc); G.battery_soc_ts = nu;
        if ((nu - dag0) % 300000 === 0) plan(op(G), op({}), op(w.C.p), stil, {}, {}, X);
        if (s15) { const r = stuur(op(G), op({}), op(w.C.s), stil, { payload: {} }, {}, X), s = r && r[0] && r[0].payload; if (s && s.modus) G.ess_huidige_status = s; }
        const st = G.ess_huidige_status || {}, kan = !uit && !w.storing(nu) ? 1 : o.deel || 0, laden = String(st.modus).startsWith("laden"), a = laden ? KW * kan : st.modus === "ontladen" ? -10000 * kan /* ontlaad-setpoint en het huis */ : w.soc > 10 ? -1000 : 0;
        w.soc = Math.min(100, w.soc + a / 720 / 32000 * 100 * (a > 0 ? 0.95 : 1.05));
        const q = hm(Math.floor((nu - dag0) / Q)), k = w.kwartier[q] = w.kwartier[q] || { laden: 0, n: 0 }; k.n++; if (laden) k.laden++;
        G.battery_power_w = a; G.pv_vermogen = { w: 0, ts: nu }; G.accu_omvormer_live = { netL1: { v: 1000 + a, ts: nu } };
        if (w.leeg) { w.leeg = false; for (const x of ["p", "s", "m", "c"]) w.C[x] = {}; }
        meet(op(G), op({}), op(w.C.m), stil, {}, {}, X);
        const r = controle(op(G), op({}), op(w.C.c), stil, { topic: "tik" }, {}, X); if (r) w.uit.push(r.payload);
        const b = bericht(op(G), op({}), op(w.C.b), stil, {}, {}, X); if (b) w.berichten.push(Object.assign({ retain: b.retain }, JSON.parse(b.payload)));
    } return w; };
    w.dag = (dag, app) => verloop(op(G), op({}), op(w.C.v), stil, app ? { topic: "app-verloop", app: { id: 1 }, payload: { dag } } : { topic: "verloop", dag, socket: "s" }, {}, X);
    w.rec = () => Object.entries(G.stat_data["2027-01"] || {}).sort((a, b) => a[0] - b[0]).map(([, r]) => r); w.items = () => (G.ress_waarschuwingen || {}).items || [];
    return w;
}
if (oud) {
    const w = wereld({ soc: 14 }).tot("13:00"), m = w.rec().filter(r => r[13] === 1 && r[18] !== 1).length;
    console.log(`geplande laadkwartieren: ${w.rec().filter(r => r[13] === 1).length}, niet geladen: ${m}, SoC ${Math.round(w.soc)}%`); w.items().forEach(x => console.log(x.tekst, "begin", new Date(x.begin).toISOString(), "eind", x.eind && new Date(x.eind).toISOString()));
    w.rec().forEach((r, i) => { if (r[13] !== null && r[13] !== r[18]) console.log(hm(i), JSON.stringify(r.slice(8))); }); process.exit(0);
}
let w = wereld().tot("23:59:55".slice(0, 5));
ok("een gewone dag: elk kwartier heeft een planning", w.rec().length >= 94 && w.rec().every(r => r.length === 20), w.rec()[0]);
ok("een gewone dag: geen waarschuwing", !w.items().length && !(w.G.ess_meldingen || []).some(m => /Controle/.test(m.bron)), w.items());
ok("alle waarden zijn een getal of leeg (SD-kaart en terughalen)", w.rec().every(r => r.every(x => x === null || Number.isFinite(x))));
{ const r = w.dag(DK)[0].payload, v = r.rijen.filter(x => x[2] === 1), o = r.rijen.filter(x => x[2] === 2); ok("er is geladen en ontladen", v.length > 4 && o.length > 2, [v.length, o.length]); ok("Verloop: gepland en gemeten liggen dicht bij elkaar", r.kaarten.slice(0, 2).every(k => Math.abs(k.pct) <= 15), r.kaarten); ok("Verloop: geen rode kwartieren", !r.rijen.some(x => x[11] === "rood"), r.rijen.filter(x => x[11] === "rood")); }

const eersteLaad = (w0) => w0.rec().findIndex(r => r[13] === 1), E0 = eersteLaad(w);
// Storing: de sturing vraagt te laden, maar de accu doet niets
const uu = (t) => { const m = (t - dag0) / 60000; return String(m / 60 | 0).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }, rode = (w) => Object.entries(w.G.stat_data["2027-01"] || {}).filter(([, r]) => r[13] === 1 && Math.abs(r[14]) > 1).map(([t]) => +t).sort((a, b) => a - b);
w = wereld(); w.storing = () => true; for (let i = 0; i < 700 && rode(w).length < 1; i++) w.tot(uu(w.nu() + 60000)); w.tot(uu(w.nu() + 120000)); ok("na 1 gemist kwartier nog geen waarschuwing", !w.items().length, w.items());
for (let i = 0; i < 700 && rode(w).length < 2; i++) w.tot(uu(w.nu() + 60000)); ok("na 2 gemiste kwartieren achter elkaar: waarschuwing binnen 1 minuut", w.items().length === 1 && w.nu() - rode(w)[1] - Q <= 60000, [w.items(), w.nu() - rode(w)[1] - Q]);
let x = w.items()[0] || { gegevens: {} }; ok("waarschuwing: laadt niet, sinds het eerste gemiste kwartier", x.gegevens.afwijking === "laadt_niet" && x.begin === T(hm(E0)) && x.id === "planning-" + x.begin && x.eind === null && x.gegevens.gemist === 2, x);
ok("het scherm krijgt hem, met reden", w.uit.at(-1).item && w.uit.at(-1).item.regels[3][1] === "Geen bekende reden", w.uit.at(-1));
ok("de app krijgt hem, bewaard", (w.berichten.at(-1).items[0] || {}).titel === "Accu laadt niet volgens planning" && w.berichten.at(-1).retain && w.berichten.at(-1).aan && w.berichten.at(-1).controleTs > 0, w.berichten.at(-1));
const idVoor = x.id; w.leeg = true; w.tot(hm(E0 + 9)); ok("na een herstart en meer gemiste kwartieren: dezelfde waarschuwing", w.items().length === 1 && w.items()[0].id === idVoor, w.items());
w.storing = () => false; w.tot(hm(E0 + 18)); ok("laadt weer: waarschuwing voorbij, met eindtijd", w.items().length === 1 && w.items()[0].eind > 0 && w.uit.at(-1).item === null && /volgt de planning weer/.test(w.G.ess_meldingen[0].tekst), [w.items(), w.G.ess_meldingen]);
{ const a = w.dag(DK, true)[1].antwoord; ok("vraag van de app: per kwartier gepland en gemeten", a.ok && a.kwartieren.some(k => k.oordeel === "rood" && k.reden === "Niet geladen, geen bekende reden" && k.gepland.accu > 1 && k.gemeten.accu <= 0), a.kwartieren[E0]); }
ok("vraag van de app: datum die niet bestaat", w.dag("2027-13-01", true)[1].antwoord.code === "ongeldig" && w.dag("2027-01-02", true)[1].antwoord.code === "ongeldig");

{ const f6 = laad(zoek("6.0")), ctrl = f6.find(n => /Controleer opdracht/.test(n.name || "")), cm = f6.find(n => n.topic === "robosoft/ress/verloop/vraag"), nu = Date.now(), vraag = (G) => maakT(ctrl.func)(op(Object.assign({ ress_hoofdschakelaar: { aan: true }, ress_installatie: { nodig: false } }, G)), op({}), op({}), stil, { topic: cm.topic, payload: JSON.stringify({ id: "a", ts: nu, dag: DK }) }, {}, Date);
  const r = vraag({}); ok("6.0 stuurt de vraag van de app naar 3.0", cm.wires[0][0] === ctrl.id && r[1] && r[1].topic === "app-verloop" && r[1].payload.dag === DK && r[1].app.topic === "robosoft/ress/verloop", r);
  const u = vraag({ ress_hoofdschakelaar: { aan: false } }); ok("6.0 weigert met reden als RESS uit staat", JSON.parse(u[3].payload).code === "uit", u); }
{ const B = (n) => maakT(fs.readFileSync(path.join(__dirname, "../geheugen/" + n), "utf8")), G = Object.assign({}, w.G, { ress_geheugen_kern: null }); delete G.ess_huidige_status; const b = B("bewaren.js")(op(G), op({}), op({}), stil, {}, {}, Date), N = {}; B("terugzetten.js")(op(N), op({}), op({}), stil, { payload: b.payload }, {}, Date); ok("waarschuwing overleeft een herstart van Node-RED", N.ress_waarschuwingen && N.ress_waarschuwingen.items[0].id === idVoor, N.ress_waarschuwingen); }

// De sturing zegt zelf "bereikt" terwijl de accu bijna leeg is (1 januari 2027): dat telt niet als reden
w = wereld(); w.storing = () => true; w.tot(hm(E0)); { const st = { get modus() { return "wacht"; }, omschrijving: "LADEN tot 38%: bereikt -> WACHT" }; Object.defineProperty(w.G, "ess_huidige_status", { get: () => st, set() {} }); w.tot(hm(E0 + 8)); ok("\"bereikt\" bij een lege accu is geen reden", w.items().length === 1 && w.items()[0].gegevens.reden === null, [w.items(), w.rec().at(-1)]); }
// Bekende redenen geven geen waarschuwing
const metReden = (naam, doe, code) => { const w = wereld(); w.storing = () => true; w.tot(hm(E0)); doe(w); w.tot(hm(E0 + 8)); ok(`geen waarschuwing: ${naam}`, !w.items().length && w.rec().slice(E0 + 1).some(r => r[19] === code), [w.items(), w.rec().slice(E0).map(r => r.slice(13))]); return w; };
metReden("Dynamic ESS aan", w => { w.G.ess_ingeschakeld = true; }, 6);
w = metReden("RESS uit", w => { w.G.ress_hoofdschakelaar = { aan: false }; }, 7); ok("RESS uit: de app hoort dat er niet gecontroleerd wordt", w.berichten.at(-1).aan === false);
metReden("handmatige stand", w => { w.G.handmatige_override = { actief: true, modus: "wacht", eindTimestamp: T("20:00"), eindTijd: "20:00" }; }, 4);
metReden("accu laat minder toe", w => { Object.defineProperty(w.G, "jk_bms", { get: () => ({ ts: w.nu(), ccl: 2, spanning: 52 }) }); }, 10);
// Te weinig: de accu laadt op minder dan de helft, en op 65%
w = wereld({ deel: 0.65 }); w.storing = () => true; w.tot(hm(E0 + 10)); ok("structureel minder geladen: waarschuwing te weinig", w.items().length === 1 && w.items()[0].gegevens.afwijking === "laadt_te_weinig", w.items());
// Zon uit de pas en het rendement van de panelen
{ const G = { ress_geheugen: { gelezen: true }, ess_tijdzone: "Europe/Amsterdam", stat_geladen: true, stat_data: {}, stat_dagen: {}, ress_hoofdschakelaar: { aan: true } }, nacht = (d) => Date.parse(d + "T00:00:00Z") - (/-0[4-9]-/.test(d) ? 7200000 : 3600000), dagen = (n, tot) => Array.from({ length: n }, (_, i) => new Date(Date.parse(tot + "T12:00:00Z") - i * 86400000).toISOString().slice(0, 10));
  const vul = (lijst, pct, rend) => lijst.forEach(d => { const m = G.stat_data[d.slice(0, 7)] = G.stat_data[d.slice(0, 7)] || {}; for (let i = 0; i < 96; i++) m[nacht(d) + i * Q] = [100, 0, 20000 * pct / 96, 0, 0, 0, 0, 0, 50, .2, .1, .1, 15, 0, 0, 20 * rend / 96, .1, 50, 0, 0]; G.stat_dagen[d] = { zonV: 20 * rend, zonR: rend * 100, zonWp: 5000 }; });
  vul(dagen(20, "2026-06-16"), .62, .8); vul(dagen(20, "2025-06-16"), .70, .8);
  const nu = Date.parse("2026-06-17T10:02:00Z"); class X extends Date { constructor(...a) { a.length ? super(...a) : super(nu); } static now() { return nu; } }
  const r = verloop(op(G), op({}), op({}), stil, { topic: "verloop", dag: "2026-06-16" }, {}, X)[0].payload; ok("zon 7 dagen lager dan gepland", r.af.some(a => a.l === "Zon" && /^7 van/.test(a.t)) && r.kaarten[2].week === -22, [r.af, r.kaarten[2]]); ok("rendement van de panelen: nu en een jaar eerder", r.af.some(a => a.t === "gemeten rendement 62%, een jaar eerder 70%."), r.af);
  controle(op(G), op({}), op({}), stil, { topic: "tik" }, {}, X); ok("één melding per dag dat de zon uit de pas loopt", (G.ess_meldingen || []).filter(m => /^Zon: 7/.test(m.tekst)).length === 1, G.ess_meldingen); }
console.log(fouten ? fouten + " FOUT" : "alles goed"); process.exit(fouten ? 1 : 0);
