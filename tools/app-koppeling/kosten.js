// Bedragen in Statistieken voor de app (build 73): robosoft/ress/statistieken/kosten, retained. Zelfde rekenregels als het dashboard (tools/statistieken/kosten.js).
// Elke minuut als de app Statistieken toont, anders minstens elke 5 minuten, en bij elk nieuw kwartier. Loopt door als RESS uit staat; morgen dan niet.
if (!global.get("stat_geladen")) return null;
const nu = Date.now(), kwartier = Math.floor(nu / 900000), bijOpen = msg.topic === "open" && APPTEMPO.van(msg.pagina).includes("kosten");
if (!bijOpen && kwartier === context.get("kwartier") && nu - (context.get("ts") || 0) < APPTEMPO.sec("kosten") * 1000 - 2500) return null;
// Een nieuw kwartier pas na 20 s: dan is het vorige kwartier afgesloten en in de metingen gezet
if (!bijOpen && kwartier !== context.get("kwartier") && nu % 900000 < 20000 && context.get("ts")) return null;
context.set("ts", nu); context.set("kwartier", kwartier);
const TZ = (global.get("tarief_instellingen") || {}).timeZone || global.get("ess_tijdzone") || "Europe/Amsterdam";
const RESS = global.get("ress_hoofdschakelaar"), uit = RESS && RESS.aan === false, bron = (global.get("stat_instellingen") || {}).bron === "vrm" ? "vrm" : "cerbo";
const stuur = (ok, tekst, perioden) => {
    const bericht = { topic: "robosoft/ress/statistieken/kosten", retain: true, payload: JSON.stringify({ v: 1, ts: nu, ok, tekst, perioden }) };
    const maat = global.get("verversen_maat") || {}, o = maat.app_kosten = maat.app_kosten || {}, b = bericht.payload.length + bericht.topic.length + 6;
    o.app = Math.round(o.app === undefined ? b : o.app * 0.95 + b * 0.05); global.set("verversen_maat", maat);
    return bericht;
};
if (bron === "vrm") { node.status({ fill: "grey", shape: "dot", text: "bron VRM: geen bedragen" }); return stuur(false, "Met bron VRM zijn er geen bedragen.", {}); }
const C = context.get("dagen") || {}; context.set("dagen", C);
const lees = KOSTEN.lezer((k) => global.get(k), TZ, nu, C), p = {};
for (const n of ["gisteren", "vandaag", "week", "maand"]) {
    p[n] = lees(n);
    // Dagen zonder enkele meting erbij noemen: de app vult haar grafiek soms aan uit VRM
    const mist = p[n].zonderKwh.length;
    if (mist) p[n].let = [p[n].let, p[n].dagen === 1 ? "Voor deze dag heeft de Cerbo geen metingen." : `De Cerbo heeft metingen van ${p[n].dagenMetKwh} van de ${p[n].dagen} dagen.`].filter(Boolean).join(" ");
}
const w = global.get("stat_verwacht") || {}, nee = (tekst) => ({ ok: false, tekst, verwacht: true, delen: null, saldo: null });
p.morgen = uit ? nee("RESS staat uit. Er is geen verwachting voor morgen.") : !w.ok ? nee(w.tekst || "Er is nog geen verwachting voor morgen.")
    : !w.kosten || nu - w.ts > 1200000 || w.kosten.van <= nu ? nee("Er is nog geen verwachting voor morgen.") : w.kosten;
node.status({ fill: "green", shape: "dot", text: `bedragen: ${p.maand.dagenMetPrijs} dagen met prijs` });
return stuur(true, "", p);
