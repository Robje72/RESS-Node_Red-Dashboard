// Proef van de planning en de sturing samen (build 79): een nacht en ochtend nagespeeld, met elke 5 minuten opnieuw plannen en elke 15 seconden sturen.
// Elk gepland laadkwartier moet ook echt laden, ook als de planning kwartieren vastmaakt aan een blok dat zijn doel al had gehaald.
//   node tools/balans/test-laadblok.js [flowbestand]
const fs = require("fs"), path = require("path"), MAP = path.join(__dirname, "../../flows/aangepast/"), flow = JSON.parse(fs.readFileSync(process.argv[2] || MAP + fs.readdirSync(MAP).find(f => f.startsWith("2.0")), "utf8"));
const bron = (id) => flow.find(n => n.id === id).func, maak = (id) => new Function("global", "flow", "context", "node", "msg", "env", "Date", bron(id));
let fouten = 0; const ok = (n, g, x) => { if (!g) fouten++; console.log((g ? "ok   " : "FOUT ") + n + (g ? "" : "  " + JSON.stringify(x))); };
const op = (o) => ({ get: (k) => o[k], set: (k, v) => { o[k] = v; } }), stil = { status() {}, warn() {}, error() {} }, Q = 900000, dag0 = Date.parse("2026-12-31T23:00:00Z"), D = "01-01-2027", T = (s) => dag0 + (+s.slice(0, 2) * 60 + +s.slice(3)) * 60000;
const hm = (i) => String((i % 96) / 4 | 0).padStart(2, "0") + ":" + String(i % 4 * 15).padStart(2, "0");
// Verzonnen prijzen: de hele nacht en ochtend ongeveer even goedkoop, met kleine dipjes, daarna duur
const P = [22, 22, 21.6, 21.2, 22.3, 22, 21.9, 21.9, 22, 21.8, 20.7, 19.8, 20.7, 20, 19, 18.3, 18.7, 18.7, 18.1, 17.6, 18.4, 18.2, 18.1, 17.9, 17.9, 18, 18.3, 18.4, 18.4, 18.3, 18.2, 18.1, 19, 18.8, 18.3, 17.7, 19, 17.7, 18, 17.8, 17.9, 18.2, 18, 17.5, 17.2, 17.3, 18, 19, 20, 20.5, 21, 20, 17.4, 17.6, 19, 20.5]
    .concat(Array.from({ length: 40 }, (_, i) => 27 - i / 10)).map(x => x / 100);
function wereld(o) {
    let nu = dag0; class X extends Date { constructor(...a) { a.length ? super(...a) : super(nu); } static now() { return nu; } }
    const kw = o.kw || 13.5, G = { ress_installatie: { nodig: false }, ess_ingeschakeld: false, ress_hoofdschakelaar: { aan: true }, tarief_instellingen: { timeZone: "Europe/Amsterdam" }, cyclus_instellingen: { accuKostenPerKwh: 0.03, minCyclusVerschil: 0.05 },
        victron_blok_instellingen: { rendementPct: 85, ladenMinSocPct: 10, ladenDagStart: "06:00", ladenNachtStart: "21:00", ladenDagAcSetpointW: kw * 1000, ladenNachtAcSetpointW: kw * 1000, ontlaadDagAcSetpointW: -9000, ontlaadNachtAcSetpointW: -9000, ontladenMinSocPct: 35, wachtMinSocPct: 10, wachtAcSetpointW: -50, accuCapaciteitKwh: 32, laadDoelSocPct: o.max || 100, nachtverbruikKw: 1, gxPlafondLaadW: 15000, gxPlafondOmvormerW: 15000 },
        ["stroomprijzen_tabel_" + D]: P.map((p, k) => ({ start_ts: dag0 + k * Q, kwartier: k, start: hm(k), eind: hm(k + 1), prijs_inkoop_zonneplan: p, prijs_verkoop_zonneplan: p - 0.12 })) };
    const w = { G, soc: o.soc || 14, kwartier: {}, plan: maak("b61a000000000001"), stuur: maak("00e7b331fea51c50"), C: {}, CP: {} };
    w.tot = (eind) => { for (; nu < eind; nu += 15000) {
        G.battery_soc = Math.round(w.soc); G.battery_soc_ts = nu;
        if (w.blokken) G["stroomprijzen_blokken_" + D] = w.blokken(nu); else if ((nu - dag0) % 300000 === 0) w.plan(op(G), op({}), op(w.CP), stil, {}, {}, X);
        const r = w.stuur(op(G), op({}), op(w.C), stil, { payload: {} }, {}, X), s = r && r[0] && r[0].payload; if (!s) continue;
        const laden = String(s.modus).startsWith("laden"), q = hm(Math.floor((nu - dag0) / Q)), k = w.kwartier[q] = w.kwartier[q] || { gepland: 0, laden: 0, soc: w.soc };
        const nuPlan = (G["stroomprijzen_blokken_" + D] || []).some(c => c.laad_blok && c.laad_blok.kwartieren.some(x => x.start === q));
        if (nuPlan) k.gepland++; if (laden) k.laden++; if (/bereikt -> WACHT/.test(s.omschrijving)) k.bereikt = true;
        w.soc += laden ? kw / 240 / 32 * 100 : w.soc > 10 ? -1 / 240 / 32 * 110 : 0;
    } return w; };
    return w;
}
for (const o of [{}, { soc: 30 }, { kw: 6 }, { max: 80 }, { soc: 12, kw: 9 }]) {
    const w = wereld(o).tot(T("13:30")), lijst = Object.entries(w.kwartier).filter(([, k]) => k.gepland >= 55), overgeslagen = lijst.filter(([, k]) => k.laden < 20).map(([q]) => q);
    ok(`alle ${lijst.length} geplande laadkwartieren laden (start ${o.soc || 14}%, ${o.kw || 13.5} kW, max ${o.max || 100}%)`, lijst.length > 3 && !overgeslagen.length, { overgeslagen, soc: Math.round(w.soc) });
}
// Vaste blokken: na het doel wachten tot het eind van de aaneengesloten kwartieren, ook als de SoC zakt; wat er later bij komt laadt wel
const blok = (doel, ...l) => [{ cyclus: 1, datum: D, alleen_laden: true, laad_blok: { start: l[0], eind: hm(l.at(-1).slice(0, 2) * 4 + l.at(-1).slice(3) / 15 + 1), doel_soc_pct: doel, kwartieren: l.map(s => ({ start: s, eind: hm(s.slice(0, 2) * 4 + s.slice(3) / 15 + 1) })) }, ontlaad_blok: null }];
let w = wereld({ soc: 18 }); w.blokken = () => blok(20, "01:00", "01:15", "01:30"); w.tot(T("01:20")); ok("doel gehaald in het eerste kwartier", w.kwartier["01:00"].bereikt && w.G.blok_doel_bereikt === D + "#105", w.G.blok_doel_bereikt);
w.soc = 15; w.tot(T("01:45")); ok("de SoC zakt: tot het eind van die kwartieren niet opnieuw laden", w.kwartier["01:30"].laden === 0, w.kwartier["01:30"]);
w.blokken = () => blok(38, "01:00", "01:15", "01:30", "01:45", "02:30"); w.tot(T("02:45")); ok("er later aan vastgemaakte kwartieren laden", w.kwartier["01:45"].laden > 50 && w.kwartier["02:30"].laden > 20, w.kwartier);
w = wereld({ soc: 15 }); w.G.blok_doel_bereikt = D + "#01:00"; w.blokken = () => blok(38, "01:00", "01:15"); w.tot(T("01:15")); ok("stand van build 78 na het bijwerken: houdt het laden niet tegen", w.kwartier["01:00"].laden > 50, w.kwartier["01:00"]);
w = wereld({ soc: 15 }); w.G.blok_doel_bereikt = "31-12-2026#1440"; w.blokken = () => blok(38, "00:00", "00:15"); w.tot(T("00:15")); ok("stand van gisteren telt niet", w.kwartier["00:00"].laden > 50, w.kwartier["00:00"]);
console.log(fouten ? fouten + " FOUT" : "alles goed"); process.exit(fouten ? 1 : 0);
