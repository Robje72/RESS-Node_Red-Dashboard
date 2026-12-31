// Proef van de snelle planning (build 71): dezelfde uitkomst als stap() op wisselende prijzen, accu's en instellingen.
//   node tools/sneller/test.js [aantal]
const vm = require("vm"), fs = require("fs"), path = require("path");
const flow = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "flows", "aangepast", "2.0 Prijzen Blokken en Victron Uitsturing.json"), "utf8"));
const snel = flow.find(n => n.id === "b61a000000000001").func, langzaam = snel.replace("    if (q.leer) {\n        for (let k = 0", "    if (true) {\n        for (let k = 0");
if (langzaam === snel) throw new Error("Vergelijken kan niet: de lus is gewijzigd");
let zaad = 7; const rnd = () => (zaad = zaad * 16807 % 2147483647) / 2147483647, tussen = (a, b) => a + rnd() * (b - a);
const nu = Date.parse("2026-12-26T21:07:00Z"), Q = 900000, datum = (d) => ["26-12-2026", "27-12-2026"][d], dag0 = Date.parse("2026-12-25T23:00:00Z");
const functie = (code) => { const sb = { g: {}, node: { status() {}, warn() {}, error() {} }, flow: { get() {}, set() {} }, context: { get() {}, set() {} } };
    sb.global = { get: (k) => sb.g[k], set: (k, v) => { sb.g[k] = v; } }; vm.createContext(sb); const f = vm.runInContext("(function(msg){Date.now=()=>" + nu + ";" + code + "\n})", sb); return (g, topic) => { sb.g = structuredClone(g); f({ topic }); return JSON.stringify([sb.g.planning_doorlopend, sb.g.planning_proef]); }; };
const a = functie(snel), b = functie(langzaam), n = Number(process.argv[2]) || 60; let fout = 0, ta = 0, tb = 0, laden = 0, ontladen = 0;
for (let i = 0; i < n; i++) {
    const w = Math.round(tussen(1000, 13000)), g = { battery_soc: tussen(5, 100), cyclus_instellingen: { accuKostenPerKwh: tussen(0, .05), minCyclusVerschil: tussen(0, .1) },
        victron_blok_instellingen: { rendementPct: tussen(75, 100), accuCapaciteitKwh: Math.round(tussen(5, 60)), laadDoelSocPct: rnd() < .5 ? 100 : 85, ontladenMinSocPct: tussen(5, 45), wachtMinSocPct: tussen(5, 20), ladenDagStart: "06:00", ladenNachtStart: "21:00",
            ladenDagAcSetpointW: w, ladenNachtAcSetpointW: rnd() < .1 ? 0 : w, ontlaadDagAcSetpointW: -w, ontlaadNachtAcSetpointW: rnd() < .1 ? 0 : -w, wachtAcSetpointW: rnd() < .5 ? -50 : 400, aansluitlimietNetKw: tussen(4, 18), huisMargePct: tussen(0, 40), altijdHuisBewaren: rnd() < .5, nachtverbruikKw: tussen(.1, 2), ...(rnd() < .3 ? { balansAan: true, balansDag: 0, balansMaxDagen: 7 } : {}) },
        zon_voorspelling: { uren: Array.from({ length: 48 }, (_, u) => ({ eind: dag0 + (u + 1) * 3600000, w: u % 24 > 8 && u % 24 < 17 ? tussen(0, 6000) : 0 })) },
        ev_proef: { sleutel: "x", keuzes: { 10: Array.from({ length: 12 }, (_, k) => ({ ts: Math.floor(nu / Q) * Q + (k + 4) * Q, w: 6900 })) } } };
    for (const d of rnd() < .8 ? [0, 1] : [0]) g["stroomprijzen_tabel_" + datum(d)] = Array.from({ length: 96 }, (_, k) => { const p = .22 + .12 * Math.sin((k - 20) / 96 * 6.28 * 2) + tussen(-.04, .04); return { start_ts: dag0 + (d * 96 + k) * Q, kwartier: k, start: "", eind: "", prijs_inkoop_zonneplan: p, prijs_verkoop_zonneplan: p * tussen(.8, 1.05) }; });
    if (rnd() < .15) g.accu_leersessie_plan = { berekend: nu, w: 5000, kwartieren: Array.from({ length: 8 }, (_, k) => ({ ts: Math.floor(nu / Q) * Q + (k + 6) * Q, m: k < 4 ? "o" : "l", deel: 1 })) };
    for (const t of ["", "proef"]) { let s = performance.now(); const x = a(g, t); ta += performance.now() - s; s = performance.now(); const y = b(g, t); tb += performance.now() - s; if (x !== y) { fout++; console.log("FOUT ronde", i, t); } laden += (x.match(/"m":"l"/g) || []).length; ontladen += (x.match(/"m":"o"/g) || []).length; }
}
console.log(`${n} installaties, ${fout} verschillen; ${laden} laadkwartieren en ${ontladen} ontlaadkwartieren; ${Math.round(ta / n / 2)} ms per berekening tegen ${Math.round(tb / n / 2)} ms`);
if (fout || !laden || !ontladen) process.exit(1);
