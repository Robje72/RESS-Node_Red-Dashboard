// Proef van het schema voor de app (build 79): voorbije laad- en ontlaadkwartieren tonen de gemeten kWh.   node tools/app-koppeling/test-schema.js
const fs = require("fs"), path = require("path"), MAP = path.join(__dirname, "../../flows/aangepast/"), code = JSON.parse(fs.readFileSync(MAP + fs.readdirSync(MAP).find(f => f.startsWith("6.0")), "utf8")).find(n => n.name === "Bouw gegevens voor de app").func;
let fouten = 0; const ok = (n, g, x) => { if (!g) fouten++; console.log((g ? "ok   " : "FOUT ") + n + (g ? "" : "  " + JSON.stringify(x))); };
const Q = 900000, dag0 = Date.parse("2026-06-16T22:00:00Z"), D = "17-06-2026", hm = (i) => String((i % 96) / 4 | 0).padStart(2, "0") + ":" + String(i % 4 * 15).padStart(2, "0"), op = (o) => ({ get: (k) => o[k], set: (k, v) => { o[k] = v; } });
const laden = [3, 11, 15], ontladen = [20], kw = (l) => l.map(i => ({ index: i, start: hm(i), eind: hm(i + 1), doel_soc_pct: 30 }));
const speel = (stat, soc) => {
    let nu = dag0; class X extends Date { constructor(...a) { a.length ? super(...a) : super(nu); } static now() { return nu; } }
    const G = { ress_hoofdschakelaar: { aan: true }, ess_ingeschakeld: false, ess_tijdzone: "Europe/Amsterdam", victron_blok_instellingen: { accuCapaciteitKwh: 32, rendementPct: 81, wachtMinSocPct: 10, ontladenMinSocPct: 15, ladenDagAcSetpointW: 13500, ladenNachtAcSetpointW: 13500 }, stat_data: { "2026-06": stat },
        ["stroomprijzen_tabel_" + D]: Array.from({ length: 96 }, (_, i) => ({ start_ts: dag0 + i * Q, start: hm(i), eind: hm(i + 1), prijs_inkoop_zonneplan: 0.2, prijs_verkoop_zonneplan: 0.1 })),
        ["stroomprijzen_blokken_" + D]: [{ cyclus: 1, datum: D, laad_blok: { start: hm(3), eind: hm(16), doel_soc_pct: 30, kwartieren: kw(laden) }, ontlaad_blok: { start: hm(20), eind: hm(21), kwartieren: kw(ontladen) }, wacht_blokken: [] }] }, C = {};
    const f = new Function("global", "flow", "context", "node", "msg", "env", "Date", code); let schema = null;
    for (; nu < dag0 + 24 * Q; nu += Q / 3) { G.battery_soc = soc((nu - dag0) / Q); G.battery_soc_ts = nu; const r = f(op(G), op({}), op(C), { status() {}, warn() {}, error() {} }, { topic: "nu" }, { get() {} }, X); (r ? r[0] : []).forEach(m => { if (/schema$/.test(m.topic)) schema = JSON.parse(m.payload); }); }
    return schema.dagen[0].kwartieren.map(k => k.kwh);
};
const rec = (i, r) => [dag0 + i * Q, r.concat([null, 20])];
// Gemeten: Gc, Gb, Pc, Pb, Pg, Bc, Bg (Wh). Kwartier 3 en 11 laden echt, 15 niet, 20 ontlaadt
let k = speel(Object.fromEntries([rec(3, [200, 1300, 0, 100, 0, 0, 0]), rec(4, [0, 0, 0, 0, 0, 250, 0]), rec(11, [200, 1400, 0, 0, 0, 0, 0]), rec(15, [250, 0, 0, 0, 0, 0, 0]), rec(20, [0, 0, 0, 0, 0, 250, 1750])]), () => 20);
ok("laden: net en zon naar de accu", k[3] === 1.4 && k[11] === 1.4, k); ok("gepland maar niet geladen: 0", k[15] === 0, k); ok("ontladen: naar huis en net", k[20] === 2, k); ok("wachtstand: 0", k[4] === 0 && k[5] === 0, k);
// Zonder metingen: uit de accustand; kwartier 3 stijgt van 10 naar 15%, daarna zakt hij weer
k = speel({}, (q) => q < 3 ? 10 : q < 4 ? 10 + (q - 3) * 7.5 : 14); ok("zonder meting: een los laadkwartier komt uit de accustand", k[3] > 1.5 && k[3] < 2, k[3]);
console.log(fouten ? fouten + " FOUT" : "alles goed"); process.exit(fouten ? 1 : 0);
