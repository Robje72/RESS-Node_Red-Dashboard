// Proeven van het maximum van de zonnebonus (build 78): node tools/tarieven/test-bonus.js
const fs = require("fs"), path = require("path"), lees = f => fs.readFileSync(path.join(__dirname, f), "utf8");
let fout = 0; const ok = (n, a) => { console.log((a ? "goed  " : "FOUT  ") + n); if (!a) fout++; };
process.env.TZ = "Europe/Amsterdam";
const Q = 900000, ts = s => Date.parse(s), D = Date;
const maak = (nuStr, T, data) => {
    const G = { ess_tijdzone: "Europe/Amsterdam", ress_installatie: { nodig: false }, ress_geheugen: { gelezen: true }, stat_geladen: true, tarief_instellingen: Object.assign({ lat: 52.1, lng: 5.4, zonnebonusActief: true }, T), stat_data: data }, C = {};
    const o = { G, C, nu: ts(nuStr) }; o.draai = () => { class N extends D { constructor(...a) { a.length ? super(...a) : super(o.nu); } static now() { return o.nu; } }
        return new Function("global", "context", "node", "Date", lees("bonus.js"))({ get: k => G[k], set: (k, v) => { G[k] = v; } }, { get: k => C[k], set: (k, v) => { C[k] = v; } }, { status() {} }, N); };
    return o;
};
// Elke dag van 10:00 tot 14:00 plaatselijk 4 kWh per kwartier uit zon + accu, en 's nachts 3 kWh per kwartier uit de accu
const vul = (van, tot, sla = []) => { const d = {}; for (let t = ts(van); t < ts(tot); t += Q) { const l = new D(t).toLocaleString("sv-SE", { timeZone: "Europe/Amsterdam" }), dag = l.slice(0, 10), u = Number(l.slice(11, 13)); if (sla.includes(dag)) continue; (d[dag.slice(0, 7)] = d[dag.slice(0, 7)] || {})[t] = [0, 0, 0, 0, u >= 10 && u < 14 ? 3000 : 0, 0, u >= 10 && u < 14 ? 1000 : u < 2 ? 3000 : 0, null, 50, .2, .1, .1, null]; } return d; };
const start = "2027-01-01T00:00:00+01:00";
let o = maak("2027-01-20T12:00:00+01:00", {}, vul(start, "2027-01-20T12:00:00+01:00"));
ok("geen maximum ingevuld: er wordt niets geteld of gewijzigd", o.draai() === null && !o.G.zonnebonus_teller);
o.G.tarief_instellingen.zonnebonusMaxKwh = 7500; let r = o.draai(), J = o.G.zonnebonus_teller.jaren["2027"];
ok("telt zon en accu tussen op- en ondergang (19 dagen x 64 + 32), niet de nacht", J.kwh === 19 * 64 + 32 && !J.vol && r === null && J.zonder === 0);
o = maak("2027-01-20T12:00:00+01:00", { zonnebonusMaxKwh: 130 }, vul(start, "2027-01-20T12:00:00+01:00")); r = o.draai(); J = o.G.zonnebonus_teller.jaren["2027"];
ok("bereikt in het 1e kwartier van dag 3: daarna geen bonus", J.vol === ts("2027-01-03T10:15:00+01:00"));
ok("planning opnieuw en een melding", Array.isArray(r) && r[0].payload === "tarieven_save" && r[1] && /bereikt \(130 kWh\)/.test(o.G.ess_meldingen[0].tekst));
o.nu += Q; r = o.draai(); ok("daarna geen tweede keer", r === null && o.G.ess_meldingen.length === 1);
o.G.tarief_instellingen.zonnebonusMaxKwh = 7500; r = o.draai(); ok("maximum verhoogd: bonus geldt weer, planning opnieuw", Array.isArray(r) && !o.G.zonnebonus_teller.jaren["2027"].vol);
o = maak("2027-01-20T12:00:00+01:00", { zonnebonusMaxKwh: 7500 }, vul(start, "2027-01-20T12:00:00+01:00", ["2027-01-05", "2027-01-06"])); o.draai(); J = o.G.zonnebonus_teller.jaren["2027"];
ok("twee dagen zonder metingen: niet geschat, wel gemeld", J.zonder === 2 && J.kwh === 17 * 64 + 32);
o = maak("2027-03-10T12:00:00+01:00", { zonnebonusMaxKwh: 7500 }, vul(start, "2027-03-10T12:00:00+01:00")); o.draai(); const vol = o.G.zonnebonus_teller.jaren["2027"].kwh;
delete o.G.stat_data["2027-01"]; o.C.kw = null; o.draai(); ok("maand niet meer op de Cerbo: de telling blijft", o.G.zonnebonus_teller.jaren["2027"].kwh === vol);
o.nu = ts("2028-01-01T00:16:00+01:00"); o.draai(); ok("nieuw jaar: weer vanaf 0, vorig jaar blijft bekend", o.G.zonnebonus_teller.jaren["2028"].kwh === 0 && o.G.zonnebonus_teller.jaren["2027"].kwh === vol);
o = maak("2027-01-20T12:00:00+01:00", { zonnebonusMaxKwh: 130 }, {}); o.G.stat_geladen = false; ok("geschiedenis nog niet gelezen: wachten", o.draai() === null && !o.G.zonnebonus_teller);
// Prijstabel uit 2.0
const N = Object.fromEntries(["1.0 DESS-RESS Zonnetijden en Verkoopprijs", "2.0 Prijzen Blokken en Victron Uitsturing", "4.0 Dashboard 2.0"].flatMap(f => JSON.parse(lees("../../flows/aangepast/" + f + ".json"))).map(n => [n.id, n]));
const prijzen = (teller, T, p = .1) => { const G = { tarief_instellingen: Object.assign({ formulaInkoop: "p", formulaVerkoop: "p", formulaVerkoopZonnebonus: "(p+0.02)*1.10", zonnebonusActief: true, zonnebonusMaxKwh: 7500 }, T), zonnebonus_teller: teller, sell_price_schedule: { sunrise: "09:00", sunset: "16:00" }, ess_tijdzone: "Europe/Amsterdam" }, s = ts("2027-02-03T00:00:00+01:00");
    new Function("msg", "global", "node", N.a1a3f6bf632c0bc7.func)({ datumStr: "03-02-2027", statusCode: 200, payload: { base: Array.from({ length: 96 }, (_, i) => ({ start: new D(s + i * Q).toISOString(), price: { value: p } })) } }, { get: k => G[k], set: (k, v) => { G[k] = v; } }, { status() {}, warn() {} });
    const t = G["stroomprijzen_tabel_03-02-2027"]; return u => t[u * 4].prijs_verkoop_zonneplan; };
let v = prijzen(null, {}); ok("zonder teller: bonus overdag, 's nachts de gewone formule", v(12) === .132 && v(2) === .1);
v = prijzen({ max: 7500, jaren: { 2027: { vol: ts("2027-02-03T13:00:00+01:00") } } }, {}); ok("maximum bereikt om 13:00: ervoor bonus, erna gewoon", v(12) === .132 && v(13) === .1);
v = prijzen({ max: 7500, jaren: { 2027: { vol: 1 } } }, { zonnebonusMaxKwh: null }); ok("maximum weer leeg: bonus geldt", v(13) === .132);
v = prijzen(null, {}, -.1); ok("negatief: zonder de extra 10% (-0,08 en niet -0,088)", v(12) === -.08);
v = prijzen(null, { formulaVerkoopZonnebonus: "(p*1.21+0.02)*1.10+0.11085" }, -.2); ok("formule met een andere vorm: ongewijzigd uitgerekend", v(12) === Number(((-.2 * 1.21 + .02) * 1.1 + .11085).toFixed(5)));
// Opslaan in formulier 2
const F = { accuKostenPerKwh: .03, minCyclusVerschil: .05, btwPct: 21, energiebelasting: .1065, inkoopOpslag: .02, verkoopOpslag: .02, zonnebonusFactor: 1.1, formulaInkoop: "p", formulaVerkoop: "p", formulaVerkoopZonnebonus: "(p+0.02)*1.10" };
const op = (extra, oud) => { const G = { tarief_instellingen: Object.assign({ inkoopOpslag: .02, verkoopOpslag: .02 }, oud) }; const r = new Function("msg", "global", "node", N["544a017b17ecf157"].func)({ payload: Object.assign({}, F, extra) }, { get: k => G[k], set: (k, v) => { G[k] = v; } }, { status() {}, warn() {} }); return [G.tarief_instellingen, r]; };
ok("opslaan: 7500", op({ zonnebonusMaxKwh: 7500 })[0].zonnebonusMaxKwh === 7500); ok("opslaan: leeg veld (0) is geen maximum", op({ zonnebonusMaxKwh: 0 }, { zonnebonusMaxKwh: 7500 })[0].zonnebonusMaxKwh === null);
ok("oudere app zonder het veld: blijft staan", op({}, { zonnebonusMaxKwh: 7500 })[0].zonnebonusMaxKwh === 7500); ok("onzin wordt geweigerd", /maximum zonnebonus/.test(op({ zonnebonusMaxKwh: 5 })[1][3].payload));
// Tekst en waarschuwing
const tar = (T, nu, teller) => { class X extends D { constructor(...a) { a.length ? super(...a) : super(ts(nu)); } static now() { return ts(nu); } } const G = { tarief_instellingen: T, zonnebonus_teller: teller }; return new Function("global", "Date", lees("instellen.js") + "return TARIEVEN({}, true).uit;")({ get: k => G[k], set() {} }, X); };
const B = { energiebelasting: .11085, btwPct: 21 };
ok("btw in de verkoopformule: waarschuwing", /btw en energiebelasting/.test(tar(Object.assign({}, B, { formulaVerkoop: "p*1.21+0.02", formulaVerkoopZonnebonus: "(p*1.21+0.02)*1.10" }), "2026-12-31T14:00:00+01:00").let));
ok("kale prijs: geen waarschuwing", !tar(Object.assign({}, B, { formulaVerkoop: "p", formulaVerkoopZonnebonus: "(p+0.02)*1.10" }), "2026-12-31T14:00:00+01:00").let);
ok("goede formules al gepland: geen waarschuwing", !tar(Object.assign({}, B, { formulaVerkoop: "p*1.21+0.02+0.11085", formulaVerkoopZonnebonus: "x", volgendVanaf: "2027-01-01", volgendInkoop: "p", volgendVerkoop: "p", volgendVerkoopZon: "(p+0.02)*1.10" }), "2026-12-31T14:00:00+01:00").let);
const u = tar(Object.assign({ zonnebonusMaxKwh: 7500 }, B), "2027-05-31T14:00:00+01:00", { max: 7500, jaren: { 2027: { kwh: 3214.6, vol: null, zonder: 2 } } }); ok("tekst: " + u.bonus.tekst, /3.215 van 7.500 kWh/.test(u.bonus.tekst) && /2 dagen/.test(u.bonus.tekst));
console.log(fout ? fout + " fout" : "alles goed"); process.exit(fout ? 1 : 0);
