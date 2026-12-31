// Proeven van de bedragen in Statistieken (build 73): zelfde uitkomst als History, onvolledige prijzen, morgen, en het aanvullen van oudere prijzen.
//   node tools/statistieken/test.js
const fs = require("fs"), path = require("path"), vm = require("vm"), map = path.join(__dirname, "..", "..", "flows", "aangepast");
const drie = JSON.parse(fs.readFileSync(path.join(map, fs.readdirSync(map).find(f => f.startsWith("3.0"))), "utf8")), KOSTEN = new Function(fs.readFileSync(path.join(__dirname, "kosten.js"), "utf8") + "; return KOSTEN;")();
let fouten = 0; const ok = (naam, goed, extra) => { if (!goed) fouten++; console.log((goed ? "ok   " : "FOUT ") + naam + (goed ? "" : "  " + JSON.stringify(extra))); };
const dicht = (a, b, d = 0.006) => Math.abs(a - b) <= d, TZ = "Europe/Amsterdam";
// hReken uit de pagina zelf
const vue = drie.find(n => n.id === "b3a0000000000001").format, js = vue.slice(vue.indexOf("export default") + 14, vue.lastIndexOf("</script>")), H = new Function("window", "return " + js.trim().replace(/;$/, ""))({}).methods;
const nu = new Date("2026-06-17T15:20:00Z").getTime(), nacht = (n) => Date.parse("2026-06-17T00:00:00Z") - 7200000 - n * 86400000;
let z = 7; const kans = () => (z = (z * 16807) % 2147483647) / 2147483647;
const dagRec = (van, prijs, extra) => Object.fromEntries(Array.from({ length: 96 }, (_, q) => { const p = prijs ? [0.2 + kans() * 0.2, 0.05 + kans() * 0.2] : [null, null]; return [van + q * 900000, [kans() * 300, kans() * 200, kans() * 400, kans() * 200, kans() * 100, kans() * 300, kans() * 150, q > 40 && q < 60 ? 900 : 0, 50, ...p, q % 7 ? 0.1 + kans() * 0.05 : null, null].slice(0, prijs ? 13 : 9).map((x, i) => i < 7 && x !== null ? Math.round(x * 10) / 10 : x)]; }).filter(([t], q) => !extra || extra(q)));
const wereld = (dagen) => { const G = { stat_geladen: true, stat_data: { "2026-06": {}, "2026-05": {} }, stat_dagen: {}, stat_lopend: null, accu_prijs: { prijs: 0.12 }, battery_soc: 50 }; Object.values(dagen).forEach(o => Object.entries(o).forEach(([t, r]) => { const m = new Date(+t).toLocaleDateString("sv-SE", { timeZone: TZ }).slice(0, 7); G.stat_data[m][t] = r; })); return G; };
{
    const G = wereld({ g: dagRec(nacht(1), true) }), p = KOSTEN.lezer((k) => G[k], TZ, nu, {})("gisteren");
    const q = Object.keys(G.stat_data["2026-06"]).sort().map(t => G.stat_data["2026-06"][t].slice(0, 12)), h = H.hReken({ q });
    const s = (f) => h.s(f), D = p.delen;
    ok("Gisteren is gelijk aan History: betaald en ontvangen", dicht(D.netIn.eur, h.betaald) && dicht(D.netUit.eur, h.terug) && dicht(p.saldo, h.terug - h.betaald, 0.011), [D, h.betaald, h.terug]);
    ok("huis en auto", dicht(D.verbruik.eur, s(x => x.kH)) && dicht(D.laadpaal.eur, s(x => x.kA)), [D.verbruik, D.laadpaal, s(x => x.kH), s(x => x.kA)]);
    ok("zon en accu", dicht(D.zon.eur, h.zonWaarde) && dicht(D.accuUit.eur, h.ontWaarde) && dicht(D.accuIn.eur, h.laadK), [D, h.zonWaarde, h.ontWaarde, h.laadK]);
    ok("kWh en gemiddelde", dicht(D.netIn.kwh, s(x => x.Gc + x.Gb), 0.06) && dicht(D.netIn.gem, h.betaald / s(x => x.Gc + x.Gb), 0.0006) && dicht(D.zon.naarAccuKwh, s(x => x.Pb), 0.06), D);
    ok("volledige dag: geen waarschuwing", p.let === "" && p.dagenMetPrijs === 1 && /^saldo € /.test(p.saldoTekst), p);
}
{
    const w = {}; for (let n = 0; n < 7; n++) w[n] = dagRec(nacht(n), n < 5, n ? null : (q) => q < 60);
    const G = wereld(w), L = KOSTEN.lezer((k) => G[k], TZ, nu, {}), p = L("week"), per = [1, 2, 3, 4].reduce((a, n) => a + KOSTEN.dag(Object.keys(w[n]).sort().map(t => w[n][t])).k.netIn[1], KOSTEN.dag(Object.keys(w[0]).sort().map(t => w[0][t])).k.netIn[1]);
    ok("Week: bedragen over 5 van de 7 dagen, met de datums", p.dagenMetPrijs === 5 && p.dagen === 7 && /^Bedragen over 5 van de 7 dagen: voor 11-06, 12-06 zijn geen prijzen bewaard\./.test(p.let), p.let);
    ok("Week: som van de dagen, kWh over alle dagen", dicht(p.delen.netIn.eur, per) && p.delen.netIn.kwh > 6 * 10 && p.zonderPrijs.join() === "2026-06-11,2026-06-12", p.delen.netIn);
    const m = L("maand"); ok("Maand: dagen zonder metingen apart", m.zonderKwh.length === 23 && m.dagenMetKwh === 7, m);
    ok("gemiddelde alleen over de dagen met prijs", p.delen.netIn.gem < 0.45 && p.delen.netIn.gem > 0.19, p.delen.netIn);
}
{
    const G = wereld({ g: dagRec(nacht(1), false) }), p = KOSTEN.lezer((k) => G[k], TZ, nu, {})("gisteren");
    ok("geen prijzen: alleen kWh, geen bedrag", p.saldo === null && p.delen.netIn.eur === null && p.delen.netIn.kwh > 0 && /geen prijzen/.test(p.let), p);
    G["stroomprijzen_tabel_16-06-2026"] = Object.keys(G.stat_data["2026-06"]).map(t => ({ start_ts: +t, prijs_inkoop_zonneplan: 0.3, prijs_verkoop_zonneplan: 0.1 }));
    ok("prijstabel van gisteren vult aan", dicht(KOSTEN.lezer((k) => G[k], TZ, nu, {})("gisteren").delen.netIn.gem, 0.3, 0.0001));
    const l = Math.floor(nu / 900000) * 900000; G.stat_lopend = { q: l, rec: [1000, 0, 0, 0, 0, 0, 0, null, 50] }; G["stroomprijzen_tabel_17-06-2026"] = [{ start_ts: l, prijs_inkoop_zonneplan: 0.25, prijs_verkoop_zonneplan: 0.1 }];
    const v = KOSTEN.lezer((k) => G[k], TZ, nu, {})("vandaag"); ok("Vandaag: het lopende kwartier telt mee", v.delen.netIn.eur === 0.25 && v.saldoTekst === "tot nu toe € 0,25 betaald" && v.delen.laadpaal === null, v);
}
{
    const van = nacht(-1), P = new Map(), q = []; for (let i = -8; i < 96; i++) { P.set(van + i * 900000, { prijs_inkoop_zonneplan: 0.2, prijs_verkoop_zonneplan: 0.1 }); q.push([van + i * 900000, i > 40 && i < 60 ? 1000 : 0, 100, i < 8 ? 500 : i > 80 ? -300 : 0]); }
    const m = KOSTEN.morgen(q, P, "2026-06-18", van, van + 86400000, 0.05, 10);
    ok("Morgen: verwacht, te betalen en te ontvangen", m.verwacht && m.delen.netIn.soort === "te betalen" && dicht(m.delen.accuIn.kwh, 4) && dicht(m.delen.accuIn.eur, 0.8) && /^€ .* te (betalen|ontvangen)$/.test(m.saldoTekst), m);
    ok("Morgen: kWh in balans", dicht(m.delen.netIn.kwh + m.delen.zon.kwh + m.delen.accuUit.kwh, m.delen.verbruik.kwh + m.delen.accuIn.kwh + m.delen.netUit.kwh, 0.15), m.delen);
}
{   // laadpaalplanning als verwachting (build 74)
    const LP = new Function(fs.readFileSync(path.join(__dirname, "laadpaal.js"), "utf8") + "; return LAADPAAL;")(), Q = 900000, u = (h) => nacht(0) + h * 3600000, som = (r) => [...r.wh.values()].reduce((a, b) => a + b, 0) / 1000;
    const L = (G, t) => LP((k) => G[k], t ?? u(17.4)), T = (o) => Object.assign({ aan: true, van: u(23), tot: u(26), alleenStop: false, gestart: false, schuift: true, ts: u(17.4) }, o), P = (o) => Object.assign({ status: 1, w: 0, a: 16, ts: u(17.4) }, o);
    let r = L({ ev_timer: T(), ev_laadpaal: P() }); ok("start/stop over middernacht: 3 uur x 11,04 kW", dicht(som(r), 33.12, 0.01) && r.wh.size === 12 && /auto eerder vol/.test(r.tekst), [som(r), r.tekst]);
    r = L({ ev_timer: T({ van: u(17), tot: u(19) }), ev_laadpaal: P({ status: 0 }) }); ok("auto niet aangesloten: schuift mee, met tekst", dicht(som(r), 22.08, 0.01) && /niet aangesloten/.test(r.tekst), [som(r), r.tekst]);
    r = L({ ev_timer: T({ van: u(17), tot: u(19), schuift: false }), ev_laadpaal: P({ status: 0 }) }); ok("zonder duur behouden: tot de stoptijd", dicht(som(r), 1.6 * 11.04, 0.01), som(r));
    r = L({ ev_timer: T({ van: u(17), tot: u(19), gestart: true }), ev_laadpaal: P({ status: 2, w: 7400 }) }); ok("laadt: gemeten vermogen, vanaf nu", dicht(som(r), 1.6 * 7.4, 0.01) && !r.wh.has(u(17)), som(r));
    ok("alleen stop: alleen als hij laadt", L({ ev_timer: T({ alleenStop: true }), ev_laadpaal: P() }).wh.size === 0 && dicht(som(L({ ev_timer: T({ alleenStop: true, tot: u(18.4) }), ev_laadpaal: P({ status: 2, w: 11000 }) })), 11, 0.01));
    ok("auto vol, timer klaar, RESS uit: niets", !L({ ev_timer: T(), ev_laadpaal: P({ status: 3 }) }).wh.size && !L({ ev_timer: T({ aan: false }) }).wh.size && !L({ ev_timer: T(), ress_hoofdschakelaar: { aan: false } }).wh.size && !L({}).wh.size);
    r = L({ ev_timer: T(), ev_laadpaal: P(), ev_instellingen: { autos: [{ id: 1, cap: 60, verlies: 10 }], gekozen: 1, aanvang: 40, doel: 70 } }); ok("auto met doel: nooit meer dan nodig", dicht(som(r), 20, 0.01) && r.tekst === "", som(r));
    const plan = { actief: true, kwartieren: [{ ts: u(17.25), w: 11040, kwh: 0.5, inzet: false }, { ts: u(20), w: 6900, kwh: 1.725, inzet: true }, { ts: u(16), w: 6900, kwh: 1.7 }] };
    r = L({ ev_sessie: { start: 1 }, ev_plan: plan, ev_timer: T() }); ok("slim laden: uit de planning, de timer telt niet mee", dicht(som(r), 2.225, 0.01) && r.inzet.has(u(20)), [...r.wh]);
    ok("slim laden nog niet gestart: niets", !L({ ev_plan: Object.assign({}, plan, { actief: false }) }).wh.size);
    // hele functie van 3.0: planning van 2.0, auto over middernacht, pagina en app
    const rk = drie.find(n => n.id === "b3a0000000000002").func, G = wereld({ v: dagRec(nacht(0), true, (q) => q < 69), g: dagRec(nacht(1), true), a: dagRec(nacht(2), true) }), FL = { st_morgen: { ok: true, tekst: "" } }, pd = [];
    const NU = u(17.4); let s0 = 50; for (let i = 69; i < 192; i++) { const ts = nacht(0) + i * Q, b = i > 100 && i < 110 ? 1.5 : -0.2; pd.push({ ts, kwh: b, c: 0.2, z: 0, socNa: s0 = Math.max(10, s0 + b * 3) }); for (const d of [0]) { const k = "stroomprijzen_tabel_" + (i < 96 ? "17" : "18") + "-06-2026"; (G[k] = G[k] || []).push({ start_ts: ts, prijs_inkoop_zonneplan: 0.2, prijs_verkoop_zonneplan: 0.1 }); } }
    Object.assign(G, { planning_doorlopend: { berekend: NU, kwartieren: pd }, victron_blok_instellingen: { accuCapaciteitKwh: 32, wachtMinSocPct: 10 }, tarief_instellingen: { timeZone: TZ }, ev_timer: T(), ev_laadpaal: P(), battery_soc: 50 });
    const op = (o) => ({ get: (k) => o[k], set: (k, v) => { o[k] = v; } }); class Datum extends Date { constructor(...a) { a.length ? super(...a) : super(NU); } static now() { return NU; } }
    const doe = (m) => vm.runInNewContext("(function(msg){" + rk + "\n})", { global: op(G), context: op({}), flow: op(FL), node: { status() {}, warn() {} }, Date: Datum, console })(m);
    const v = doe({ topic: "periode", payload: "vandaag" })[1].payload.verwachting, m = doe({ topic: "periode", payload: "morgen" })[1].payload;
    ok("Vandaag: 1 uur auto na 23:00, bedrag en net", dicht(v.laadpaal.kwh, 11) && dicht(v.laadpaal.eur, 11.04 * 0.2, 0.3) && dicht(v.uren.at(-1).ev, 11.04, 0.01) && dicht(v.net.at(-1)[1], 2.76, 0.01), v.laadpaal);
    ok("Morgen: de andere 2 uur, tegel, bedrag en net afname", dicht(m.totalen.laadpaal, 22.08, 0.01) && m.heeftLaadpaal && dicht(m.kosten.delen.laadpaal.kwh, 22.1) && dicht(m.kosten.delen.netIn.kwh, m.totalen.netIn, 0.06), [m.totalen, m.kosten.delen]);
    ok("SoC op de pagina gelijk aan de planner", m.verwachting.uren.every(x => dicht(x.soc, pd.find(k => k.ts === nacht(-1) + x.i * 3600000 + 3 * Q).socNa, 0.01)), m.verwachting.uren.map(x => x.soc));
    const a = JSON.parse(doe({ topic: "app-verwachting" })[2].payload), som1 = (k) => a.uren.reduce((x, h) => x + h[k], 0);
    ok("app: ev per uur, geteld in de netafname, bedragen per dag", dicht(som1("ev"), 33.12, 0.02) && dicht(som1("gi") - som1("go"), som1("c") + som1("ev") + som1("bi") - som1("bo") - som1("s"), 0.05) && dicht(a.laadpaal.vandaag.kwh, 11) && dicht(a.laadpaal.morgen.kwh, 22.1) && a.let.some(x => /auto eerder vol/.test(x)), [a.laadpaal, a.let]);
}
{   // aanvullen van oudere prijzen
    const code = drie.find(n => n.id === "b73b000000000003").func, dag = (n) => new Date(nacht(n) + 43200000).toLocaleDateString("sv-SE", { timeZone: TZ });
    const G = wereld({ a: dagRec(nacht(3), false), b: dagRec(nacht(4), false), c: dagRec(nacht(2), true) }), C = {}, FL = {}; G.tarief_instellingen = { formulaInkoop: "p*1.21+0.1", formulaVerkoop: "p", formulaVerkoopZonnebonus: "p*2", zonnebonusActief: true, lat: 52, lng: 5 };
    const op = (o) => ({ get: (k) => o[k], set: (k, v) => { o[k] = v; } }); class Datum extends Date { static now() { return nu; } }
    const f = vm.runInNewContext("(function(msg){" + code + "\n})", { global: op(G), context: op(C), flow: op(FL), node: { status() {} }, Date: Datum, JSON, Object, Number, String, Math, Map, Set, Buffer, Array });
    const antw = (d) => ({ topic: "prijs", dag: d, statusCode: 200, payload: { base: Array.from({ length: 96 }, (_, q) => { const s = Date.parse(d + "T00:00:00Z") - 7200000 + q * 900000; return { start: new Date(s).toISOString(), end: new Date(s + 900000).toISOString(), price: { value: "0.1" } }; }) } });
    let r = f({ topic: "kijk" }); ok("aanvullen: oudste dag eerst", r && r[0].dag === dag(4) && r[0].url.includes("date=13-06-2026"), r);
    r = f(antw(dag(4))); r = f(r[2]); ok("daarna de volgende dag", r[0].dag === dag(3), r); r = f(antw(dag(3))); r = f(r[2]);
    const rec = G.stat_data["2026-06"], a = rec[nacht(3)], b = rec[nacht(3) + 12 * 3600000];
    ok("prijzen met de formules van nu, zonnebonus overdag", a[9] === 0.221 && a[10] === 0.1 && b[10] === 0.2 && Number.isFinite(a[11]), [a, b]);
    ok("klaar: bestanden, merkteken en melding", r[1].length === 2 && G.stat_dagen[dag(3)].pn === 1 && /2 eerdere dagen/.test(G.ess_meldingen[0].tekst), r);
    ok("niet nog eens", f({ topic: "kijk" }) === null && KOSTEN.lezer((k) => G[k], TZ, nu, {})("week").achteraf.length === 2);
    G.stat_dagen = {}; for (const t in rec) rec[t][9] = null; f({ topic: "kijk" }); r = f({ topic: "prijs", dag: C.job.rij[0], statusCode: "ECONNREFUSED" }); ok("geen verbinding: stoppen, later opnieuw", r === null && !C.job && !Object.keys(G.stat_dagen).length, r);
    f({ topic: "kijk" }); r = f({ topic: "prijs", dag: C.job.rij[0], statusCode: 404, payload: {} }); ok("niet te krijgen: dag overslaan", G.stat_dagen[dag(4)].pn === 0 && r[2].topic === "volgende");
}
{   // tarieven van 2027: alleen voor nieuwe installaties, wat er al stond wijzigt nooit vanzelf
    const lees = (b) => JSON.parse(fs.readFileSync(path.join(map, fs.readdirSync(map).find(x => x.startsWith(b))), "utf8")), een = lees("1.0"), code = (l, id) => l.find(n => n.id === id).func;
    const tab = een.find(n => n.env && n.env.some(e => e.name === "FORMULE_INKOOP")).env, op = (o) => ({ get: (k) => o[k], set: (k, v) => { o[k] = v; } });
    const start = (tarief) => { const G = { ress_hoofdschakelaar: { aan: true } }, rand = { global: op(G), flow: op({}), context: op({}), node: { status() {}, warn() {}, send() {}, error() {} }, env: { get: (k) => (tab.find(e => e.name === k) || {}).value } };
        const doe = (c, msg) => new Function("msg", ...Object.keys(rand), c)(msg, ...Object.values(rand));
        doe(code(lees("2.0"), "84e2e7c031cfa4dd"), tarief === null ? { error: { code: "ENOENT", message: "ENOENT" } } : { payload: JSON.stringify({ versie: 1, tarief_instellingen: tarief }) }); doe(code(een, "c2cd0005d9ce7a66"), {}); return G.tarief_instellingen; };
    const eigen = { formulaInkoop: "p*1.21+0.03+0.12", formulaVerkoop: "p*1.21+0.12", formulaVerkoopZonnebonus: "p*1.3", energiebelasting: 0.12 };
    let r = start(eigen); ok("eigen formules blijven staan", Object.keys(eigen).every(k => r[k] === eigen[k]), r);
    r = start({ formulaInkoop: "p*1.21+0.02+0.11085", formulaVerkoop: "p*1.21+0.02+0.11085", formulaVerkoopZonnebonus: "(p*1.21+0.02)*1.10+0.11085" }); ok("oude standaard die bewaard was blijft staan, met de oude energiebelasting", r.formulaVerkoop === "p*1.21+0.02+0.11085" && r.energiebelasting === 0.11085, r);
    r = start({ btwPct: 21 }); ok("bestaand bestand zonder formules: de oude standaard", r.formulaInkoop === "p*1.21+0.02+0.11085" && r.formulaVerkoop === "p*1.21+0.02+0.11085" && r.formulaVerkoopZonnebonus === "(p*1.21+0.02)*1.10+0.11085" && r.energiebelasting === 0.11085, r);
    r = start(null); ok("nieuwe installatie: tarieven van 2027", r.formulaInkoop === "p*1.21+0.02+0.1065" && r.formulaVerkoop === "p", r);
}
console.log(fouten ? fouten + " fout" : "alles goed"); process.exit(fouten ? 1 : 0);
