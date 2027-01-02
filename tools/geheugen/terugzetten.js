// Geheugen terugzetten (build 74, uit tools/geheugen/terugzetten.js). Na een herstart van Node-RED staat er niets meer in het geheugen. Deze node leest
// ress_geheugen.json meteen na de instellingen, voor het eerste ophalen (5 s) en voor de eerste sturing. Alleen wat nog geldt telt:
// prijzen van vandaag en morgen van dezelfde prijsbron, een zonverwachting van hooguit 24 uur oud. Wat al in het geheugen staat (Deploy) blijft staan.
// Een handmatige stand gaat altijd terug: is hij verlopen, dan ruimt 1.0 hem op en zet Dynamic ESS terug als die ervoor aan stond.
// Uitgang 1: een onleesbaar bestand opzij zetten.
const PAD = "/data/home/nodered/.node-red/ress_geheugen.json", nu = Date.now();
const TZ = global.get("ess_tijdzone") || "Europe/Amsterdam";
const meld = (niveau, tekst) => { const l = global.get("ess_meldingen") || []; l.unshift({ ts: nu, bron: "Geheugen", niveau, tekst }); global.set("ess_meldingen", l.slice(0, 50)); };
const klaar = (o) => { global.set("ress_geheugen", Object.assign({ gelezen: true, ts: nu, terug: [] }, o)); };
if ((global.get("ress_geheugen") || {}).gelezen) return null;   // Deploy: alles staat er nog
let d = null;
if (msg.error) {
    const weg = /ENOENT|no such file/i.test(String(msg.error.code || "") + " " + String(msg.error.message || msg.error));
    klaar({ nieuw: weg });
    node.status({ fill: weg ? "grey" : "yellow", shape: "ring", text: weg ? "nog geen bestand" : "bestand niet te lezen" });
    if (!weg) meld("waarschuwing", "Het geheugenbestand is niet te lezen: RESS haalt de prijzen en de zonverwachting opnieuw op");
    return null;
}
try { d = JSON.parse(msg.payload); if (!d || typeof d !== "object" || Array.isArray(d) || Number(d.v) !== 1) d = null; } catch (e) { d = null; }
if (!d) {
    klaar({});
    node.status({ fill: "red", shape: "ring", text: "bestand onleesbaar, opzij gezet" });
    meld("waarschuwing", "Het geheugenbestand was beschadigd en is opzij gezet: RESS haalt de prijzen en de zonverwachting opnieuw op");
    return { payload: `${PAD} ${PAD}.onleesbaar` };
}
const obj = (o) => o && typeof o === "object" && !Array.isArray(o);
const getal = (x) => x !== null && x !== undefined && x !== "" && Number.isFinite(Number(x));
const terug = [];
// ---- meldingen: die van voor de herstart achter die van nu ----
if (Array.isArray(d.meldingen)) {
    const nieuw = global.get("ess_meldingen") || [], er = new Set(nieuw.map(m => m.ts + m.tekst));
    const oud = d.meldingen.filter(m => obj(m) && getal(m.ts) && typeof m.tekst === "string" && !er.has(m.ts + m.tekst));
    global.set("ess_meldingen", nieuw.concat(oud).sort((a, b) => b.ts - a.ts).slice(0, 50));
    if (oud.length) terug.push("meldingen");
}
const RESS = global.get("ress_hoofdschakelaar");
// ---- prijzen: kaal bewaard, de tarieven worden met de formules van nu berekend (Bouw prijs-URLs -> Bereken tarieven) ----
const bron = ((global.get("api_instellingen") || {}).prijzen || {}).naam || "EnergyZero", sjabloon = (global.get("prijsbron_instellingen") || {}).urlSjabloon || "";
const dmj = (ts) => { const [j, m, dd] = new Date(ts).toLocaleDateString("sv-SE", { timeZone: TZ }).split("-"); return `${dd}-${m}-${j}`; };
const vandaag = dmj(nu), morgen = dmj(Date.parse(new Date(nu).toLocaleDateString("sv-SE", { timeZone: TZ }) + "T12:00:00Z") + 86400000);
const goed = {};
if (obj(d.prijzen) && d.bron === bron && (d.sjabloon || "") === sjabloon) for (const ds of [vandaag, morgen]) {
    const p = d.prijzen[ds];
    if (!p || !Array.isArray(p.prijzen) || p.prijzen.length < 92 || p.prijzen.length > 100) continue;
    if (!p.prijzen.every((x, i) => Array.isArray(x) && getal(x[0]) && getal(x[1]) && Math.abs(x[1]) < 20 && Number(x[0]) % 900000 === 0 && dmj(Number(x[0])) === ds && (i === 0 || x[0] - p.prijzen[i - 1][0] === 900000))) continue;
    goed[ds] = { ts: Number(p.ts) || nu, uur: p.uur === true, bron, prijzen: p.prijzen.map(x => [Number(x[0]), Number(x[1])]) };
}
if (Object.keys(goed).length) { global.set("prijs_geheugen", goed); terug.push(Object.keys(goed).length === 2 ? "prijzen van vandaag en morgen" : goed[vandaag] ? "prijzen van vandaag" : "prijzen van morgen"); }
if (obj(d.dagStatus) && !global.get("prijs_dag_status")) global.set("prijs_dag_status", d.dagStatus);
// ---- zonverwachting ----
if (obj(d.zon) && Array.isArray(d.zon.uren) && nu - Number(d.zon.opgehaald) < 86400000 && Number(d.zon.opgehaald) <= nu + 60000 && !global.get("zon_voorspelling")) { global.set("zon_voorspelling", d.zon); terug.push("zonverwachting"); }
// ---- gemeten capaciteit en doel van het lopende laadblok ----
if (obj(d.capaciteit) && getal(d.capaciteit.kwh) && getal(d.capaciteit.ts) && nu - d.capaciteit.ts < 48 * 3600000 && !global.get("accu_capaciteit_effectief")) { global.set("accu_capaciteit_effectief", d.capaciteit); terug.push("accucapaciteit"); }
if (typeof d.blokDoel === "string" && d.blokDoel.startsWith(vandaag + "#") && !global.get("blok_doel_bereikt")) global.set("blok_doel_bereikt", d.blokDoel);
if (obj(d.balans) && !global.get("balans")) { global.set("balans", d.balans); terug.push("wekelijks vol laden"); }
if (obj(d.controle) && Array.isArray(d.controle.items) && obj(d.controle.pas) && !global.get("ress_waarschuwingen")) global.set("ress_waarschuwingen", d.controle);   // waarschuwingen over de planning (build 80)
if (obj(d.bonus) && obj(d.bonus.jaren) && !global.get("zonnebonus_teller")) { global.set("zonnebonus_teller", d.bonus); if (d.bonus.max) terug.push("telling van de zonnebonus"); }
// ---- gegevens van de auto (build 78). Stond RESS langer dan 10 minuten stil, dan is niet zeker dat dezelfde auto er nog aan hangt ----
if (obj(d.obd) && obj(d.obd.metingen) && !global.get("ev_obd")) {
    const o = d.obd; o.lezer = null; if (!(nu - Number(d.ts) < 600000 || global.get("ev_sessie"))) { o.aan = null; o.vorigAan = null; delete o.vorig; }
    global.set("ev_obd", o); if (Object.keys(o.metingen).length) terug.push("gegevens van de auto");
}
// ---- planning: de voorbije kwartieren van vandaag en de keuze in het lopende kwartier; de rest wordt opnieuw berekend ----
const gisteren = (d.planning && d.planning.kwartieren || []).filter(k => obj(k) && getal(k.ts));
if (gisteren.length && !global.get("planning_doorlopend")) {
    const nuQ = Math.floor(nu / 900000) * 900000, ooit = Number(d.ts) || 0;
    // Kwartieren die voorbij gingen terwijl RESS stil lag zijn niet uitgevoerd: die niet als gedaan tonen
    const kw = gisteren.filter(k => k.ts <= ooit || k.ts >= nuQ);
    if (kw.length) { global.set("planning_doorlopend", { berekend: Number(d.planning.berekend) || 0, kwartieren: kw, cycli: [], verwacht: [], bewaard: true }); terug.push("planning"); }
}
// ---- handmatige stand (niet als RESS uit staat) ----
const o = d.override;
if (obj(o) && o.actief === true && ["laden", "ontladen", "wacht"].includes(o.modus) && getal(o.eindTimestamp) && Number(o.eindTimestamp) < nu + 24 * 3600000 && !(RESS && RESS.aan === false) && !global.get("handmatige_override")) {
    global.set("handmatige_override", o);
    global.set("ess_ingeschakeld", false);   // tijdens een handmatige stand staat Dynamic ESS uit; anders ziet 1.4 dat als een omschakeling en stopt de handmatige stand
    terug.push(Number(o.eindTimestamp) > nu ? "handmatige stand" : "einde van de handmatige stand");
}
if (goed[vandaag]) global.set("sturing_wacht_tot", nu + 40000);   // eerst de planning, dan sturen; de planning haalt dit weg
const stil = Math.max(0, Math.round((nu - (Number(d.ts) || nu)) / 60000));
klaar({ terug, bewaardTs: Number(d.ts) || null });
global.set("ress_geheugen_kern", null);
if (terug.length) meld("info", `Na de herstart teruggezet: ${terug.join(", ")}`);
node.status({ fill: "green", shape: "dot", text: `teruggezet (${stil} min oud): ${terug.join(", ") || "niets"}`.slice(0, 120) });
return null;
