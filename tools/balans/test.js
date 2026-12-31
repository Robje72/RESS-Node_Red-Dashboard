// Proeven van wekelijks vol laden (build 74): planner, sturing en meting samen op een nagebootste accu, per kwartier plannen en elke 5 minuten sturen.
//   node tools/balans/test.js [naam]
const fs = require("fs"), path = require("path"), vm = require("vm");
const flow = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "flows", "aangepast", "2.0 Prijzen Blokken en Victron Uitsturing.json"), "utf8")), F = (id) => flow.find(n => n.id === id).func;
const TZ = "Europe/Amsterdam", KW = 900000, iso = (t) => new Date(t).toLocaleDateString("sv-SE", { timeZone: TZ }), dmj = (t) => iso(t).split("-").reverse().join("-"), hm = (t) => new Date(t).toLocaleTimeString("nl-NL", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
const bron = fs.readFileSync(path.join(__dirname, "instellen.js"), "utf8");
function wereld(start, o) {
    let klok = start; const G = {}, ctx = {}, flowC = {}; const sb = { node: { status() {}, warn() {}, error() {}, send() {} }, env: { get() {} } };
    vm.createContext(sb); vm.runInContext("const __D=Date; Date=class extends __D{constructor(...a){a.length?super(...a):super(__nu())} static now(){return __nu()}};", Object.assign(sb, { __nu: () => klok }));
    const opsl = (x) => ({ get: k => x[k], set: (k, v) => { x[k] = v === undefined ? undefined : typeof v === "object" && v ? structuredClone(v) : v; }, keys: () => Object.keys(x) });
    sb.global = opsl(G); sb.flow = opsl(flowC); const maak = (id, code) => { const c = opsl(ctx[id] = {}); const f = vm.runInContext("(function(msg,context){" + code + "\n})", sb); return (m) => f(m || {}, c); };
    const plan = maak("p", F("b61a000000000001")), stuur = maak("s", F("00e7b331fea51c50")), meet = maak("m", F("b74c00000000" + "0002"));
    const tekst = () => { const f = vm.runInContext("(function(){" + bron + "return BALANS({},true).uit})", sb); return f(); };
    Object.assign(G, { ress_hoofdschakelaar: { aan: true }, ess_ingeschakeld: false, gx_limieten: { maxChargePower: -1, maxDischargePower: -1, dvccMaxChargeCurrent: 200, maxFeedInPower: -1 }, cyclus_instellingen: { accuKostenPerKwh: 0.03, minCyclusVerschil: 0.05 }, tarief_instellingen: { timeZone: TZ },
        victron_blok_instellingen: Object.assign({ rendementPct: 90, accuCapaciteitKwh: 32, laadDoelSocPct: 100, naladenMaxMin: 60, ontladenMinSocPct: 20, wachtMinSocPct: 10, ladenMinSocPct: 10, ladenDagStart: "06:00", ladenNachtStart: "21:00", ladenDagAcSetpointW: 8000, ladenNachtAcSetpointW: 8000, ontlaadDagAcSetpointW: -8000, ontlaadNachtAcSetpointW: -8000, wachtAcSetpointW: 0, aansluitlimietNetKw: 17, huisMargePct: 10, nachtverbruikKw: 0.5,
            gxPlafondLaadW: -1, gxPlafondOmvormerW: -1, gxPlafondDvccA: 200, balansAan: true, balansDag: 0, balansMaxDagen: 14 }, o.inst) });
    G.stat_data = {}; for (let t = start - 8 * 86400000; t < start; t += KW) { const u = ((t - T("2026-12-01T00:00")) / 3600000) % 24, p = (o.hist || goedkoop)(u); (G.stat_data[iso(t).slice(0, 7)] = G.stat_data[iso(t).slice(0, 7)] || {})[t] = [125, 0, 0, 0, 0, 0, 0, 0, 50, p, p - 0.1, p]; }
    if (o.vol) G.balans = { sinds: o.vol, laatsteVol: o.vol };
    let soc = o.soc ?? 40, volt = 54; const log = { vol: [], stand: [] };
    const nacht = (t) => { const x = Date.parse(iso(t) + "T00:00:00Z"), off = (y) => Date.parse(new Date(y).toLocaleString("sv-SE", { timeZone: TZ }).replace(" ", "T") + "Z") - y; return x - off(x - off(x)); };
    const zetPrijzen = () => { for (const [d, ok] of [[0, true], [1, Number(hm(klok).slice(0, 2)) >= 13]]) { const n = nacht(nacht(klok) + d * 86400000 + 43200000), k = "stroomprijzen_tabel_" + dmj(n + 43200000); if (!ok || G[k]) continue;
        const e = nacht(n + 108000000); G[k] = []; for (let t = n, i = 0; t < e; t += KW, i++) { const p = o.prijs((t - n) / 3600000, iso(n + 43200000)); G[k].push({ start_ts: t, kwartier: i, start: hm(t), eind: hm(t + KW), prijs_inkoop_zonneplan: p, prijs_verkoop_zonneplan: p - 0.1 }); } } };
    return { G, log, tekst, soc: () => soc, zet: (f) => f(G), loop(dagen, elk) {
        const eind = klok + dagen * 86400000;
        for (; klok < eind; klok += 60000) {
            const min = Math.round(klok / 60000);
            if (min % 15 === 0) { zetPrijzen(); }
            G.battery_soc = Math.round(soc * 10) / 10; G.battery_soc_ts = klok; G.jk_bms = o.geenBms ? {} : { ts: klok, spanning: volt, cvlBulk: 57, cel: [3.55, 3.55 + (o.mV ?? 6) / 1000], soc };
            if (elk) elk(klok, G);
            if (min % 15 === 0) plan({});
            if (min % 5 === 0) { const r = stuur({}); const p = r && r[0] && r[0].payload; if (p && p.modus) { G.PROEF = p; if (log.stand.at(-1)?.t !== p.omschrijving.split(" ")[0]) log.stand.push({ ts: klok, t: p.omschrijving.split(" ")[0], o: p.omschrijving }); } }
            const m = G.PROEF ? G.PROEF.modus : "wacht", huis = 0.5, kw = m.startsWith("laden") ? 8 * 0.95 : m === "ontladen" ? G.PROEF.gridSetpointW / 1000 / 0.95 - huis : (soc > 10 ? -huis / 0.95 : 0);
            soc = Math.max(0, Math.min(100, soc + kw / 60 / (G.victron_blok_instellingen.accuCapaciteitKwh) * 100)); volt = m.startsWith("laden") && soc >= 99.5 ? Math.min(57, volt + 0.3) : m.startsWith("laden") ? 54 + soc / 100 : 53;
            const voor = (G.balans || {}).laatsteVol; for (let i = 0; i < 1; i++) meet({}); 
            if ((G.balans || {}).laatsteVol !== voor && G.balans.laatsteVol) log.vol.push(iso(klok) + " " + hm(klok));
        } } };
}
let fout = 0; const ok = (c, t, x) => { console.log((c ? "  ok   " : "  FOUT ") + t + (c ? "" : " " + JSON.stringify(x))); if (!c) fout++; };
const T = (s) => Date.parse(s + ":00+01:00");
// 3 januari 2027 is een zondag
const goedkoop = (u) => u >= 2 && u < 5 ? 0.12 : u >= 17 && u < 20 ? 0.45 : 0.28, vlak = (h) => (u) => h + 0.01 * Math.sin(u);
const P = {
    "gewone week, voorkeursdag goedkoop"() { const w = wereld(T("2027-01-01T12:00"), { prijs: goedkoop, vol: T("2026-12-27T04:00") }); w.loop(3); ok(w.log.vol.some(v => v.startsWith("2027-01-03")), "zondag echt vol", w.log); ok(w.log.vol.length >= 1 && !(w.G.balans.door), "niet doorgeschoven", w.G.balans); ok(w.log.stand.every(s => !/NaN/.test(s.o)), "geen NaN"); },
    "dure zondag, daarna goedkoop"() { const w = wereld(T("2027-01-02T12:00"), { soc: 85, prijs: (u, d) => d <= "2027-01-04" ? vlak(d === "2027-01-04" ? 0.55 : 0.6)(u) : goedkoop(u), vol: T("2026-12-27T04:00"), inst: { accuCapaciteitKwh: 80 } });
        w.loop(1.1); const t = w.tekst(); ok(w.G.balans.door && w.G.balans.door.reden === "duur" && w.G.balans.door.van === "2027-01-03", "zondag doorgeschoven", w.G.balans); ok(t.regels.some(r => /Doorgeschoven van zondag 3 januari/.test(r)) && t.regels.some(r => /€ \d+,\d\d extra/.test(r)) && t.regels.some(r => /Nu verwacht/.test(r)), "uitleg", t.regels); console.log("      ", t.regels.join(" | "));
        w.loop(3); ok(w.log.vol.length >= 1 && w.log.vol[0].startsWith("2027-01-05"), "dinsdag vol", [w.log.vol, w.G.balans]); ok(w.G.balans.door === null, "daarna weer gewoon", w.G.balans); },
    "altijd duur: uiterste termijn"() { const w = wereld(T("2027-01-02T12:00"), { soc: 90, prijs: vlak(0.6), vol: T("2026-12-27T04:00"), inst: { balansMaxDagen: 10, accuCapaciteitKwh: 90 } }); w.loop(5); ok(w.log.vol.length === 1 && /^2027-01-0[56]/.test(w.log.vol[0]), "uiterlijk na 10 dagen vol", [w.log.vol, w.G.balans]); },
    "al vol geweest op vrijdag telt mee"() { const w = wereld(T("2027-01-02T12:00"), { prijs: vlak(0.6), vol: T("2027-01-01T04:00") }); w.loop(1.5); ok(!w.log.vol.length && !w.G.balans.door && !w.G.balans.gekozen, "zondag overgeslagen", [w.log.vol, w.G.balans]); ok(/zondag 10 januari/.test(w.tekst().regels.at(-1)), "volgende zondag", w.tekst().regels); },
    "lagere Maximale SoC"() { const w = wereld(T("2027-01-02T12:00"), { prijs: goedkoop, vol: T("2026-12-27T04:00"), inst: { laadDoelSocPct: 80 } }); let max = {}; w.loop(3, (t, G) => { const d = iso(t); max[d] = Math.max(max[d] || 0, G.battery_soc); }); ok(max["2027-01-03"] >= 99.5 && w.log.vol[0]?.startsWith("2027-01-03"), "zondag 100%", max); ok(max["2027-01-05"] <= 82, "andere dagen 80%", max); },
    "uit, handmatig, RESS uit en leersessie"() {
        let w = wereld(T("2027-01-02T12:00"), { prijs: goedkoop, vol: T("2026-12-27T04:00"), inst: { balansAan: false } }); w.loop(1); ok(!w.G.balans.gekozen && /Staat uit/.test(w.tekst().regels.at(-1)), "uit: kiest niets", w.G.balans);
        w = wereld(T("2027-01-02T12:00"), { prijs: goedkoop, vol: T("2026-12-27T04:00") }); w.loop(1.6, (t, G) => { G.ress_hoofdschakelaar = { aan: iso(t) !== "2027-01-03" }; if (iso(t) === "2027-01-03") G.PROEF = { modus: "wacht" }; }); ok(w.G.balans.door && w.G.balans.door.reden === "nietgelukt" || w.log.vol.length > 0, "RESS uit op zondag: niet gelukt, maandag opnieuw", w.G.balans); w.loop(0.8); ok(w.log.vol.some(v => v.startsWith("2027-01-04")), "maandag vol", [w.log.vol, w.G.balans]);
        w = wereld(T("2027-01-02T23:00"), { prijs: goedkoop, vol: T("2026-12-27T04:00") }); w.loop(0.5, (t, G) => { const u = hm(t); G.handmatige_override = u >= "04:00" && u < "05:30" ? { actief: true, modus: "wacht", eindTimestamp: t + 600000, eindTijd: "05:30" } : null; }); w.loop(1.5); ok(w.log.vol.length > 0, "handmatige stand ertussen: later alsnog", [w.log.vol, w.G.balans]);
        w = wereld(T("2027-01-02T12:00"), { prijs: goedkoop, vol: T("2026-12-27T04:00") }); w.loop(0.9, (t, G) => { if (t < T("2027-01-03T23:59")) G.accu_leersessie_plan = { berekend: t, kwartieren: Array.from({ length: 8 }, (_, k) => ({ ts: T("2027-01-03T10:00") + k * KW, m: k < 4 ? "o" : "l", w: 5000 })) }; }); ok(w.G.balans.door && w.G.balans.door.reden === "leersessie", "leersessie gaat voor", w.G.balans);
    },
    "celverschil groot, en zonder JK-BMS"() { let w = wereld(T("2027-01-02T23:00"), { prijs: goedkoop, vol: T("2026-12-27T04:00"), mV: 40 }); w.loop(0.7); ok(w.log.vol.length === 1 && w.G.balans.vol.min >= 59, "40 mV: 60 minuten op spanning", w.G.balans); w = wereld(T("2027-01-02T23:00"), { prijs: goedkoop, vol: T("2026-12-27T04:00"), geenBms: true }); w.loop(0.7); ok(w.log.vol.length === 1, "zonder BMS: 60 minuten op 100%", [w.log.vol, w.G.balans, w.log.stand.slice(-4)]); },
};
for (const [k, f] of Object.entries(P)) { if (process.argv[2] && !k.includes(process.argv[2])) continue; console.log(k); f(); }
console.log(fout ? fout + " fout" : "alles goed"); process.exit(fout ? 1 : 0);
