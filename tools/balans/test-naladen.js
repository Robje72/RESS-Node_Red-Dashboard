// Proeven van het doorladen van de thuisaccu tot de laadspanning (build 75): pas vanaf een instelbare SoC, en Automatisch bijstellen.   node tools/balans/test-naladen.js
const fs = require("fs"), path = require("path"), MAP = path.join(__dirname, "../../flows/aangepast/"), src = JSON.parse(fs.readFileSync(MAP + fs.readdirSync(MAP).find(f => f.startsWith("2.0")), "utf8")).find(n => n.id === "00e7b331fea51c50").func;
let fouten = 0; const ok = (n, g, x) => { if (!g) fouten++; console.log((g ? "ok   " : "FOUT ") + n + (g ? "" : "  " + JSON.stringify(x))); };
const op = (o) => ({ get: (k) => o[k], set: (k, v) => { o[k] = v; } }), D = "29-12-2026", T = (s) => Date.parse("2026-12-29T" + s + ":00+01:00");
const kw = (...l) => l.map(s => { const m = +s.slice(0, 2) * 60 + +s.slice(3) + 15; return { start: s, eind: String(m / 60 | 0).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0") }; });
const blok = (doel, ...l) => [{ cyclus: 1, datum: D, alleen_laden: true, laad_blok: { start: l[0], eind: kw(l.at(-1))[0].eind, doel_soc_pct: doel, kwartieren: kw(...l) }, ontlaad_blok: null }];
const speel = (s) => {
    let nu = T("05:01"), start = null, eind = null; class X extends Date { constructor(...a) { a.length ? super(...a) : super(nu); } static now() { return nu; } }
    const G = { ress_installatie: { nodig: false }, ess_ingeschakeld: false, ress_hoofdschakelaar: { aan: true }, tarief_instellingen: { timeZone: "Europe/Amsterdam" }, victron_blok_instellingen: Object.assign({ ladenMinSocPct: 10, ladenDagStart: "06:00", ladenDagAcSetpointW: 13500, ontlaadDagAcSetpointW: -13500, ladenNachtStart: "21:00", ladenNachtAcSetpointW: 6000, ontlaadNachtAcSetpointW: -6000, ontladenMinSocPct: 35, wachtMinSocPct: 10, wachtAcSetpointW: -50, accuCapaciteitKwh: 32, laadDoelSocPct: 100, naladenMaxMin: 60, gxPlafondLaadW: 9000, gxPlafondOmvormerW: 9000 }, s.inst) }, C = {};
    const f = new Function("global", "flow", "context", "node", "msg", "env", "Date", src);
    for (; nu < T("07:30"); nu += 15000) {
        Object.assign(G, { battery_soc: s.soc, battery_soc_ts: nu, jk_bms: { ts: nu, cvlBulk: 57, spanning: 54.2 } }); G["stroomprijzen_blokken_" + D] = s.bl(nu); G["stroomprijzen_tabel_" + D] = [];
        if (/NALADEN tot/.test(JSON.stringify(f(op(G), op({}), op(C), { status() {}, warn() {}, error() {} }, { payload: {} }, { get() {} }, X) || ""))) { start = start || nu; eind = nu; }
    }
    return { min: start ? Math.round((eind - start) / 60000) : 0, vi: G.victron_blok_instellingen, mel: (G.ess_meldingen || []).map(m => m.tekst) };
};
const vol = () => blok(100, "05:00", "05:15", "05:30"); let r;
r = speel({ soc: 80, bl: () => blok(80, "05:00", "05:15", "05:30") }); ok("doel 80%: niet doorladen", r.min === 0 && r.vi.naladenMaxMin === 60, r);
r = speel({ soc: 78, bl: (t) => t < T("05:20") ? blok(80, "05:00", "05:30") : [] }); ok("doel 80%, einde in een wachtkwartier: niet doorladen", r.min === 0 && r.vi.naladenMaxMin === 60, r);
r = speel({ soc: 88, bl: vol }); ok("doel 100%, bij het einde pas 88%: niet doorladen, duur blijft gelijk", r.min === 0 && r.vi.naladenMaxMin === 60, r);
r = speel({ soc: 99, bl: vol }); ok("99% bij grens 100: niet doorladen", r.min === 0, r);
r = speel({ soc: 99, bl: vol, inst: { naladenVanafSocPct: 98 } }); ok("99% bij grens 98: wel doorladen", r.min >= 59, r);
r = speel({ soc: 100, bl: vol }); ok("100%: doorladen; bijstellen niet ingesteld (dus aan): 75 min", r.min >= 59 && r.vi.naladenMaxMin === 75 && /verlengd naar 75/.test(r.mel[0]), r);
r = speel({ soc: 100, bl: vol, inst: { naladenAuto: false } }); ok("bijstellen uit: ingevulde waarde blijft, advies erbij", r.min >= 59 && r.vi.naladenMaxMin === 60 && r.vi.naladenAdviesMin === 75 && /Advies/.test(r.mel[0]), r);
console.log(fouten ? fouten + " FOUT" : "alles goed"); process.exit(fouten ? 1 : 0);
