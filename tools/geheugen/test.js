// Proeven van het geheugen over een herstart, de bewaker en het ophalen van de prijzen (build 74).
//   node tools/geheugen/test.js
const fs = require("fs"), path = require("path"), vm = require("vm"), glob = path.join(__dirname, "..", "..", "flows", "aangepast");
let fouten = 0; const ok = (n, g, x) => { if (!g) fouten++; console.log((g ? "ok   " : "FOUT ") + n + (g ? "" : "  " + JSON.stringify(x))); };
const bron = (n) => fs.readFileSync(path.join(__dirname, n + ".js"), "utf8"), nodes = JSON.parse(fs.readFileSync(path.join(glob, fs.readdirSync(glob).find(f => f.startsWith("2.0"))), "utf8"));
const func = (id) => nodes.find(n => n.id === id).func, URLS = func("3c8ade197629768b");
let klok = 0; class D extends Date { constructor(...a) { a.length ? super(...a) : super(klok); } static now() { return klok; } }
const kopie = (x) => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
function draai(code, G, ctx, msg) {
    const op = (o) => ({ get: (k) => o[k], set: (k, v) => { if (v === undefined) delete o[k]; else o[k] = v; } });
    return vm.runInNewContext("(function(msg){" + code + "\n})", { global: op(G), context: op(ctx || {}), flow: op({}), node: { status() {}, warn() {}, error() {} }, Date: D, console })(msg || {});
}
const zet = (iso) => { klok = Date.parse(iso); }, KW = 900000;
const dagTabel = (iso, basis) => Array.from({ length: 96 }, (_, i) => ({ start_ts: Date.parse(iso + "T00:00:00+01:00") + i * KW, basis_prijs: basis + i / 1000 }));
const wereld = () => ({ ress_geheugen: { gelezen: true }, ress_hoofdschakelaar: { aan: true }, "stroomprijzen_tabel_28-12-2026": dagTabel("2026-12-28", 0.1), "stroomprijzen_tabel_29-12-2026": dagTabel("2026-12-29", 0.2),
    zon_voorspelling: { opgehaald: klok - 3600000, uren: [{ eind: klok + 7200000, w: 100 }] }, ess_meldingen: [{ ts: klok - 5000, bron: "x", tekst: "oude melding" }], handmatige_override: { actief: true, modus: "laden", eindTimestamp: klok + 1800000 },
    planning_doorlopend: { berekend: klok, kwartieren: Array.from({ length: 8 }, (_, i) => ({ ts: Math.floor(klok / KW) * KW + (i - 4) * KW, m: "w" })) }, blok_doel_bereikt: "28-12-2026#x", balans: { laatsteVol: 5 } });

zet("2026-12-28T20:20:00Z");   // 21:20 in Nederland
let G = wereld(), uit = draai(bron("bewaren"), G, {}); ok("bewaren schrijft het bestand", uit && /ress_geheugen\.json$/.test(uit.filename) && JSON.parse(uit.payload).v === 1);
ok("zonder verandering niet nog eens", draai(bron("bewaren"), G, {}) === null);
const bestand = uit.payload; ok("geen sleutels of adres in het bestand", !/token|adres|"lat"|"key"/.test(bestand));
ok("nooit schrijven voordat er gelezen is", draai(bron("bewaren"), Object.assign(wereld(), { ress_geheugen: undefined }), {}) === null);

klok += 6 * 60000; let N = { ress_hoofdschakelaar: { aan: true } }; draai(bron("terugzetten"), N, {}, { payload: bestand });
ok("na een herstart: prijzen, zon, stand, meldingen en planning terug", Object.keys(N.prijs_geheugen).length === 2 && N.zon_voorspelling && N.handmatige_override.modus === "laden" && N.ess_ingeschakeld === false && N.ess_meldingen.some(m => m.tekst === "oude melding") && N.planning_doorlopend.bewaard && N.balans.laatsteVol === 5, N);
let r = draai(URLS, N, {}, { topic: "start" }), lijst = [].concat(...[].concat(r || []).map(x => [].concat(x || [])));
ok("daarna niets op internet ophalen", lijst.length === 2 && lijst.every(m => m.uitGeheugen), lijst.map(m => m.url));
N = { ress_hoofdschakelaar: { aan: false } }; draai(bron("terugzetten"), N, {}, { payload: bestand }); ok("RESS uit: geen handmatige stand terug", !N.handmatige_override);
N = { api_instellingen: { prijzen: { naam: "Anders" } } }; draai(bron("terugzetten"), N, {}, { payload: bestand }); ok("andere prijsbron: prijzen niet terug", !N.prijs_geheugen);
N = {}; uit = draai(bron("terugzetten"), N, {}, { payload: bestand.slice(0, 500) }); ok("beschadigd bestand: opzij, en RESS start gewoon", /onleesbaar/.test(uit.payload) && N.ress_geheugen.gelezen);
N = {}; ok("nog geen bestand", draai(bron("terugzetten"), N, {}, { error: { code: "ENOENT" } }) === null && N.ress_geheugen.nieuw && !(N.ess_meldingen || []).length);
klok += 3 * 86400000; N = {}; draai(bron("terugzetten"), N, {}, { payload: bestand }); ok("na drie dagen: geen oude prijzen of zon", !N.prijs_geheugen && !N.zon_voorspelling);

// ---- wanneer de prijzen van morgen opgehaald worden ----
const vraagt = (iso, topic, morgenEr) => {
    zet(iso); const g = { ress_hoofdschakelaar: { aan: true }, "stroomprijzen_tabel_28-12-2026": dagTabel("2026-12-28", 0.1) }; if (morgenEr) g["stroomprijzen_tabel_29-12-2026"] = dagTabel("2026-12-29", 0.2);
    const l = [].concat(...[].concat(draai(URLS, g, { gestart: true }, { topic }) || []).map(x => [].concat(x || []))); return l.some(m => m && m.dagLabel === "morgen" && m.url);
};
ok("elk heel uur van 13:00 tot en met 21:00", [13, 14, 17, 20, 21].every(u => vraagt(`2026-12-28T${String(u - 1).padStart(2, "0")}:00:05Z`, "auto_fetch")));
ok("vanzelf niet voor 13:00 en niet na 21:00", !vraagt("2026-12-28T11:00:05Z", "auto_fetch") && !vraagt("2026-12-28T21:00:05Z", "auto_fetch"));
ok("zelf opvragen kan ook na 21:00, niet voor 13:00", vraagt("2026-12-28T22:30:00Z", "handmatig") && !vraagt("2026-12-28T10:00:00Z", "handmatig"));
ok("na een herstart laat op de avond een poging", vraagt("2026-12-28T22:30:00Z", "start") && !vraagt("2026-12-28T22:30:00Z", "start", true));

// ---- bewaker ----
zet("2026-12-28T14:30:00Z"); G = wereld(); delete G["stroomprijzen_tabel_29-12-2026"]; G.prijs_ophalen_status = { morgen: { datum: "29-12-2026", ts: klok, fout: "HTTP 500" } };
const ctx = { start: klok - 3600000 }; draai(bron("bewaker"), G, ctx); const m1 = G.ess_meldingen.length; draai(bron("bewaker"), G, ctx);
ok("prijzen van morgen weg: reden, volgende poging en één melding", G.prijs_bewaker.morgen.code === "bron" && /16:00/.test(G.prijs_bewaker.morgen.tekst) && G.ess_meldingen.length === m1 && G.ess_meldingen[0].bron === "Bewaker", G.prijs_bewaker);
G["stroomprijzen_tabel_29-12-2026"] = dagTabel("2026-12-29", 0.2); draai(bron("bewaker"), G, ctx); ok("weer binnen: een melding", /binnen/.test(G.ess_meldingen[0].tekst) && G.prijs_bewaker.morgen.ok);
delete G["stroomprijzen_tabel_28-12-2026"]; draai(bron("bewaker"), G, ctx); ok("prijzen van vandaag weg: fout, accu in de wachtstand", G.prijs_bewaker.vandaag.ok === false && G.ess_meldingen[0].niveau === "fout");
G.victron_blok_instellingen = Object.assign({}, G.victron_blok_instellingen, { accuCapaciteitKwh: 0 }); draai(bron("bewaker"), G, ctx); { const n = G.ess_meldingen.length; draai(bron("bewaker"), G, ctx);
    ok("accucapaciteit 0: melding, waarde blijft staan (build 77)", G.prijs_bewaker.accu.code === "capaciteit" && /Instellingen > 4/.test(G.ess_meldingen[0].tekst) && G.ess_meldingen[0].niveau === "fout" && G.ess_meldingen.length === n && G.victron_blok_instellingen.accuCapaciteitKwh === 0, G.prijs_bewaker); }
G.victron_blok_instellingen.accuCapaciteitKwh = 20; draai(bron("bewaker"), G, ctx); ok("accucapaciteit ingevuld: gemeld", G.prijs_bewaker.accu.ok && /is ingevuld/.test(G.ess_meldingen[0].tekst));
delete G.victron_blok_instellingen.accuCapaciteitKwh; draai(bron("bewaker"), G, ctx); ok("accucapaciteit leeg telt als 32", G.prijs_bewaker.accu.ok);
G.ress_hoofdschakelaar.aan = false; draai(bron("bewaker"), G, ctx); ok("RESS uit: bewaker stil", G.prijs_bewaker === null);
console.log(fouten ? `${fouten} fout` : "Alles goed"); process.exit(fouten ? 1 : 0);
