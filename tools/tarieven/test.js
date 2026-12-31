// Proeven van de formules met een ingangsdatum, het herstellen van bedragen en Automatisch bijstellen (build 75).   node tools/tarieven/test.js
const fs = require("fs"), path = require("path"), MAP = path.join(__dirname, "../../flows/aangepast/");
const N = {}; for (const f of fs.readdirSync(MAP)) for (const n of JSON.parse(fs.readFileSync(MAP + f, "utf8"))) N[n.id] = n;
let fouten = 0; const ok = (n, g, x) => { if (!g) fouten++; console.log((g ? "ok   " : "FOUT ") + n + (g ? "" : "  " + JSON.stringify(x))); };
const op = (o) => ({ get: (k) => o[k], set: (k, v) => { o[k] = v; } }), kl = (o) => JSON.parse(JSON.stringify(o));
const doe = (id, w, msg, nu) => { class D extends Date { constructor(...a) { a.length ? super(...a) : super(nu); } static now() { return nu; } }
    w.C = w.C || {}; w.C[id] = w.C[id] || {}; w.F = w.F || {};
    return new Function("global", "flow", "context", "node", "msg", "env", "Date", "Buffer", N[id].func)(op(w.G), op(w.F), op(w.C[id]), { status() {}, warn(t) { (w.warn = w.warn || []).push(t); }, name: "x", send() {} }, msg, { get() {} }, D, Buffer); };
const T = (s) => Date.parse(s + "+01:00"), WI = { formulaInkoop: "p*1.21+0.02+0.11085", formulaVerkoop: "p*1.21+0.02+0.11085", formulaVerkoopZonnebonus: "(p*1.21+0.02)*1.10+0.11085", zonnebonusActief: true, energiebelasting: 0.11085, timeZone: "Europe/Amsterdam" };
const NW = { vanaf: "2027-01-01", inkoop: "p*1.21+0.02+0.1065", verkoop: "p*1.21+0.02", verkoopZon: "(p*1.21+0.02)*1.10" }, SCH = "b75a000000000010", ZON = "c2cd0005d9ce7a66", TAB = "a1a3f6bf632c0bc7", HER = "b75a000000000021";
const wereld = () => ({ G: { ress_installatie: { nodig: false }, ress_hoofdschakelaar: { aan: true }, tarief_instellingen: kl(WI), sell_price_schedule: { sunrise: "09:00", sunset: "16:15" }, ess_tijdzone: "Europe/Amsterdam" } });
const prijzen = (d, p = 0.1) => { const s = T(d + "T00:00:00"); return { base: Array.from({ length: 96 }, (_, i) => ({ start: new Date(s + i * 9e5).toISOString(), end: new Date(s + (i + 1) * 9e5).toISOString(), price: { value: p } })) }; };
const tabel = (w, d, nu, label) => { const s = d.split("-").reverse().join("-"); doe(TAB, w, { datumStr: s, dagLabel: label, statusCode: 200, payload: prijzen(d), url: "INTERVAL_QUARTER" }, nu); return (w.G["stroomprijzen_tabel_" + s] || [])[0]; };
const nuD = T("2026-12-29T12:00:00");
{   // niets ingevuld
    const w = wereld(); let r = doe(SCH, w, { payload: null }, nuD); ok("niets ingevuld: gewone formules, met de herinnering aan het salderen", r[0].payload.vanaf === null && r[0].payload.regels.length === 2 && !r[1], r[0].payload);
    const a = tabel(w, "2026-12-29", nuD, "vandaag"), b = tabel(w, "2027-01-01", nuD, "morgen"); ok("ook op 1 januari dezelfde formules", a.prijs_verkoop_zonneplan === 0.25185 && b.prijs_verkoop_zonneplan === 0.25185, [a, b]);
}
{   // vooraf ingevuld
    const w = wereld(); let r;
    for (const [n, v] of [["zonder datum", { ...NW, vanaf: "" }], ["verkeerde datum", { ...NW, vanaf: "2027-02-31" }], ["datum in het verleden", { ...NW, vanaf: "2026-12-01" }], ["formule fout", { ...NW, verkoop: "p*x" }], ["formule leeg", { ...NW, inkoop: "" }]]) { r = doe(SCH, w, { payload: { actie: "opslaan", velden: v } }, nuD); ok("geweigerd: " + n, r[0].payload.melding.fout && !r[1] && !w.G.tarief_instellingen.volgendVanaf, r[0].payload); }
    r = doe(SCH, w, { payload: { actie: "opslaan", velden: NW } }, nuD); ok("opgeslagen, bewaren en herberekenen", !r[0].payload.melding.fout && r[1] && r[2] && r[3] && r[0].payload.bij10ct[1] === 0.141, r);
    ok("gewone formules blijven staan", ["formulaInkoop", "formulaVerkoop", "formulaVerkoopZonnebonus", "energiebelasting"].every(k => w.G.tarief_instellingen[k] === WI[k]));
    const d31 = T("2026-12-31T13:10:00"), a = tabel(w, "2026-12-31", d31, "vandaag"), b = tabel(w, "2027-01-01", d31, "morgen");
    ok("31 december nog 2026, 1 januari al 2027 (om 13:10 opgehaald)", a.prijs_verkoop_zonneplan === 0.25185 && b.prijs_verkoop_zonneplan === 0.141 && b.prijs_inkoop_zonneplan === 0.2475, [a, b]);
    doe(ZON, w, {}, T("2026-12-31T23:59:50")); ok("verkoopprijs naar Victron: tot middernacht oud", w.G.sell_price_schedule.formulaVerkoop === WI.formulaVerkoop);
    doe(ZON, w, {}, T("2027-01-01T00:00:00")); ok("en precies vanaf middernacht nieuw", w.G.sell_price_schedule.schedule[0].formula === NW.verkoop && w.G.sell_price_schedule.schedule[1].formula === NW.verkoopZon, w.G.sell_price_schedule.schedule);
    ok("ook dan blijven de ingevulde velden gelijk", w.G.tarief_instellingen.formulaInkoop === WI.formulaInkoop && w.G.tarief_instellingen.volgendVanaf === "2027-01-01"); ok("klok staat op 00:00", N["dac0dd151ebdaaa5"].crontab === "00 00 * * *");
    doe("a8058ecc3e72b91f", w, { payload: true }, T("2027-01-02T10:00:00")); ok("zonnebonus schakelen houdt de nieuwe formule", w.G.sell_price_schedule.schedule[1].formula === NW.verkoopZon);
    // bewaren en teruglezen
    const best = JSON.parse(doe("37556318669f1f61", w, {}, nuD).payload), w2 = { G: {} }; doe("84e2e7c031cfa4dd", w2, { payload: JSON.stringify(best) }, nuD); ok("bewaard en teruggelezen", w2.G.tarief_instellingen.volgendVerkoopZon === NW.verkoopZon && w2.G.tarief_instellingen.volgendVanaf === NW.vanaf);
    r = doe(SCH, w, { payload: { actie: "overnemen" } }, nuD); ok("overnemen kan pas na de ingangsdatum", r[0].payload.melding.fout);
    r = doe(SCH, w, { payload: { actie: "overnemen" } }, T("2027-01-05T10:00:00")); const t = w.G.tarief_instellingen; ok("overnemen: nieuw wordt gewoon, oud blijft voor eerdere dagen", !r[0].payload.melding.fout && t.formulaVerkoop === NW.verkoop && t.vorigeVerkoop === WI.formulaVerkoop && !t.volgendVanaf, t);
    ok("een dag van voor de datum rekent nog met de oude formules", tabel(w, "2026-12-30", T("2027-01-05T10:00:00"), "vandaag").prijs_verkoop_zonneplan === 0.25185);
}
{   // wissen
    const w = wereld(); doe(SCH, w, { payload: { actie: "opslaan", velden: NW } }, nuD); doe(SCH, w, { payload: { actie: "wis" } }, nuD); ok("wissen: alles weer zoals het was", JSON.stringify(w.G.tarief_instellingen) === JSON.stringify(WI), w.G.tarief_instellingen);
}
{   // bedragen herstellen: 28 en 29 december gemeten met de formules van 2027
    const w = wereld(), p = 0.1, r5 = (x) => Math.round(x * 1e5) / 1e5, goedI = r5(p * 1.21 + 0.13085), foutI = r5(goedI - 0.00435), goedV = goedI, foutV = r5(goedI - 0.11085), m = {};
    for (let t = T("2026-12-27T00:00:00"); t < T("2026-12-29T10:00:00"); t += 9e5) { const f = t >= T("2026-12-28T00:00:00"), u = (t - T("2026-12-27T00:00:00")) / 36e5 % 24, laad = u >= 2 && u < 4, uit = u >= 8 && u < 10; m[t] = [100, laad ? 2000 : 0, 0, 0, 0, uit ? 100 : 0, uit ? 1500 : 0, null, laad ? 60 : 50, f ? foutI : goedI, f ? foutV : goedV, f ? foutI : goedI, 5]; }
    Object.assign(w.G, { stat_geladen: true, stat_data: { "2026-12": m }, stat_dagen: {}, accu_prijs: { prijs: foutI, kwh: 10 }, victron_blok_instellingen: { accuCapaciteitKwh: 32 } }); const oud = kl(m);
    let r = doe(HER, w, { payload: { actie: "herstel" } }, nuD); ok("herstellen zonder eerst te bekijken kan niet", r[0].payload.fout && !r[2]);
    r = doe(HER, w, { payload: { actie: "bekijk", van: "2026-12-27", tot: "2026-12-29" } }, nuD); let n = 0;
    while (n++ < 10) { if (!r[1]) { if (r[3]) { r = doe(HER, w, r[3], nuD); continue; } break; } const v = r[1]; r = doe(HER, w, { ...v, statusCode: 200, payload: prijzen(v.dag, p) }, nuD); }
    const s = r[0].payload; ok("bekijken: alleen 28 en 29 december anders, nog niets gewijzigd", s.stand === "klaar" && /136 kwartieren op 2 dagen/.test(s.uitkomst.regels[0]) && /0,00435/.test(s.uitkomst.regels[1]) && /0,11[1-6]/.test(s.uitkomst.regels[2]) && JSON.stringify(m) === JSON.stringify(oud), s);
    r = doe(HER, w, { payload: { actie: "herstel" } }, nuD); const na = w.G.stat_data["2026-12"], k = T("2026-12-28T02:00:00");
    ok("herstellen: eerst een kopie van het oude, dan de maand", r[2].length === 2 && /voor-herstel/.test(r[2][0].filename) && r[2][0].payload === JSON.stringify(oud) && r[2][1].filename.endsWith("2026-12.json"), r[2].map(x => x.filename));
    ok("inkoop en verkoop kloppen, kWh en temperatuur gelijk", Object.entries(na).every(([t, x]) => x[9] === goedI && (x[10] === goedV || x[10] === 0.26595) && x.slice(0, 9).join() === oud[t].slice(0, 9).join() && x[12] === 5), na[k]);
    ok("prijs in de accu loopt naar de goede waarde", na[k][11] > foutI && w.G.accu_prijs.prijs > foutI && na[T("2026-12-27T05:00:00")][11] === goedI, [na[k][11], w.G.accu_prijs]);
    r = doe(HER, w, { payload: { actie: "bekijk", van: "2026-12-28", tot: "2026-12-28" } }, nuD); r = doe(HER, w, { ...r[1], statusCode: 200, payload: prijzen("2026-12-28", p) }, nuD); ok("daarna is er niets meer te herstellen", r[0].payload.uitkomst.niets, r[0].payload);
    r = doe(HER, w, { payload: { actie: "bekijk", van: "2026-12-28", tot: "2026-12-28" } }, nuD); r = doe(HER, w, { ...r[1], statusCode: 503, payload: "" }, nuD); ok("prijsbron stuk: niets gewijzigd, melding", !!r[0].payload.fout && !r[2]);
}
{   // Automatisch bijstellen: nachtverbruik
    for (const aan of [undefined, true, false]) {
        const w = wereld(); w.G.victron_blok_instellingen = { ladenDagStart: "06:00", ladenNachtStart: "21:00", nachtverbruikKw: 0.7, ...(aan === undefined ? {} : { nachtverbruikAuto: aan }) }; let u = null;
        for (let t = T("2026-12-29T04:00:00"); t < T("2026-12-29T06:02:00"); t += 60000) for (const f of ["L1", "L2", "L3"]) u = doe("a38c0e7b51d2f011", w, { topic: `Lees Huisverbruik ${f} (W)`, payload: 100 }, t) || u;
        const vi = w.G.victron_blok_instellingen; ok(`nachtverbruik, bijstellen ${aan === undefined ? "nog niet ingesteld (dus aan)" : aan ? "aan" : "uit"}`, vi.nachtverbruikGemetenKw === 0.3 && vi.nachtverbruikKw === (aan === false ? 0.7 : 0.3) && u, vi);
    }
}
{   // eerst lezen, dan pas bewaren of sturen
    const w = { G: { ress_hoofdschakelaar: { aan: true }, victron_blok_instellingen: { x: 1 } } };
    ok("bestand nog niet gelezen: niets bewaren, geen standaardwaarden", doe("37556318669f1f61", w, {}, nuD) === null && doe(ZON, w, {}, nuD) === null && doe("10c83790474bc685", w, {}, nuD) === null && !w.G.tarief_instellingen && !w.G.cyclus_instellingen);
    const r = doe("84e2e7c031cfa4dd", w, { payload: JSON.stringify({ versie: 1, tarief_instellingen: WI, victron_blok_instellingen: {}, cyclus_instellingen: {} }) }, nuD); ok("na het lezen alsnog een seintje", r.length === 4 && r[1] && r[2] && r[3] && N["84e2e7c031cfa4dd"].wires[2][0] && N["84e2e7c031cfa4dd"].outputs === 4, r);
    ok("geen enkele node zet bij het starten instellingen klaar", Object.values(N).every(n => !/global\.set\("[a-z_]*instellingen"/.test(n.initialize || "")));
}
console.log(fouten ? fouten + " FOUT" : "alles goed"); process.exit(fouten ? 1 : 0);
