// Proeven van het rendement van de omvormers per maand (build 77): tellen, laden en ontladen apart, onmogelijke uitkomsten en de app.
//   node tools/accugezondheid/test-omvormers.js
const vm = require("vm"), fs = require("fs"), path = require("path");
const code = fs.readFileSync(path.join(__dirname, "gezondheid.js"), "utf8");
let fout = 0; const ok = (n, g, x) => { if (!g) fout++; console.log((g ? "ok   " : "FOUT ") + n + (g ? "" : "  " + JSON.stringify(x).slice(0, 600))); };
const wereld = (o = {}) => {
    let klok = Date.parse("2026-12-10T10:00:00Z"); const C = {}, G = Object.assign({ victron_blok_instellingen: { accuCapaciteitKwh: 32 }, ress_installatie: { nodig: false } }, o.G), op = (x) => ({ get: (k) => x[k], set: (k, v) => { x[k] = v; } });
    const sb = vm.createContext({ console, global: op(G), flow: op({}), context: op(C), node: { status() {}, warn() {}, error(e) { throw e; }, send() {} }, K: () => klok, setTimeout, clearTimeout });
    const f = vm.runInContext("const _D=Date;(function(msg){class Date extends _D{constructor(...a){a.length?super(...a):super(K())}static now(){return K()}}\n" + code + "\n})", sb);
    // accuW: vermogen volgens de JK-BMS (+ = laden), eta: echt rendement van de omvormer, afw: fout in de stroommeting van de BMS
    const meet = (accuW, eta, afw = 1) => { const ac = accuW > 0 ? accuW / eta : accuW * eta, l = (v) => ({ v, ts: klok });
        G.jk_bms = { spanning: 52, stroom: accuW / 52 * afw, soc: 50, ts: klok, gezien: klok, cel: [3.3, 3.31], temp: [18, 19], nominaalAh: 628, alarmen: [] };
        G.battery_soc = 50; G.battery_soc_ts = klok; G.huisverbruik_ac = { w: 400, ts: klok }; G.pv_vermogen = { w: 0, ac: 0, dc: o.dc || 0, ts: klok };
        G.accu_omvormer_live = { omvormerW: l(accuW), netL1: l(ac + 400) }; };
    const uur = (n, accuW, eta, afw) => { for (let i = 0; i < n * 720; i++) { klok += 5000; meet(accuW, eta, afw); f({ topic: "tick" }); } };
    f({ topic: "laad", payload: o.bestand ? [JSON.stringify({ ts: 1, gezondheid: o.bestand })] : [] });
    return { G, uur, zet: (t) => { klok = Date.parse(t); }, tik: () => { klok += 5000; let p = null, a = null; C.vorigePagina = null; C.app = null; const u = f({ topic: "tick" }) || []; if (u[0]) p = u[0].payload; [].concat(u[6] || []).forEach(x => { if (x.topic === "robosoft/ress/accugezondheid") a = JSON.parse(x.payload); }); return { p, a }; } };
};
let w = wereld(); w.uur(2, 5000, .95); w.uur(2, -5000, .94); w.uur(4, -1800, .88); let r = w.tik(), m = r.p.omvormers.maanden[0], rij = (n) => m.rijen.find(x => x.n === n);
ok("laden en ontladen apart, per vermogen", rij("4 tot 6 kW").laden === 95 && rij("4 tot 6 kW").ontladen === 94 && rij("4 tot 6 kW").samen === 89.3, m);
ok("tot 2 kW: alleen ontladen", rij("tot 2 kW").laden === null && rij("tot 2 kW").ontladen === 88 && rij("tot 2 kW").samen === null, m);
ok("alles samen telt alle kWh", rij("Alles samen").laden === 95 && Math.abs(rij("Alles samen").ontladen - (10000 * .94 + 7200 * .88) / 172) < .06, m);
ok("de app krijgt dezelfde cijfers", JSON.stringify(r.a.omvormers.maanden) === JSON.stringify(r.p.omvormers.maanden) && !!r.a.omvormers.voet, r.a);
w = wereld(); w.uur(2, 5000, .95, 1.02); w.uur(2, -5000, .94, 1.02); m = w.tik().p.omvormers.maanden[0];
ok("BMS meet 2% te veel: laden te hoog, ontladen te laag, samen gelijk", m.rijen[0].laden === 96.9 && m.rijen[0].ontladen === 92.2 && Math.abs(m.rijen[0].samen - 89.3) < .1, m);
w = wereld(); w.uur(2, 5000, .95, 1.08); m = w.tik().p.omvormers.maanden[0];
ok("boven 100%: geen getal maar een uitleg", m.rijen[0].laden === null && /kan niet/.test(m.let), m);
w = wereld(); w.uur(.5, 5000, .95); m = w.tik().p.omvormers.maanden[0]; ok("nog geen 5 kWh: streepje, geen uitleg", m.rijen.length === 1 && m.rijen[0].laden === null && !m.let, m);
w = wereld({ dc: 500 }); w.uur(2, 5000, .95); ok("zon via de MPPT op de accu: niet geteld", w.tik().p.omvormers === null, w.G.accu_gezondheid);
// een afgeronde maand van een oudere build heeft alleen de klassen; die komt er meteen bij
w = wereld({ bestand: { versie: 2, instellingen: { w: null, leegV: 3, herinnerMnd: 12 }, referentie: null, sessies: [], maanden: { "2026-11": { af: true, totaal: 87, accu: 97, klas: { "6": [100000, 95000, 87000, 92500] } }, "2026-10": { af: true, totaal: null, accu: null } } } });
w.uur(2, 5000, .95); r = w.tik().p; ok("eerdere maanden erbij, nieuwste eerst", r.omvormers.maanden.map(x => x.m).join() === "2026-12,2026-11" && r.omvormers.maanden[1].rijen[0].ontladen === 94.1, r.omvormers);
ok("tegel: laden en ontladen van dezelfde maand als het totaal", r.tegels[3].s === "laden 95%, ontladen 94%", r.tegels[3]);
w.zet("2027-01-05T10:00:00Z"); w.uur(2, -5000, .93); r = w.tik().p; ok("na de maandwissel blijft december staan", r.omvormers.maanden.map(x => x.m).join() === "2027-01,2026-12,2026-11" && r.omvormers.maanden[1].rijen[0].laden === 95, r.omvormers);
console.log(fout ? fout + " fout" : "alles goed"); process.exit(fout ? 1 : 0);
