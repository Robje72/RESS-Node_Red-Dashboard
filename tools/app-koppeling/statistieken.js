// Statistieken voor de app (retained), uit de eigen metingen van tabblad 3.0 (global stat_data en stat_lopend).
//   robosoft/ress/statistieken/kwartieren  gisteren en vandaag, elke minuut als de app ze toont, anders elke 5 minuten, met het lopende kwartier
//   robosoft/ress/statistieken/dagen       de laatste 30 dagen t/m gisteren, elke 5 minuten
// Energie in Wh, verdeeld zoals VRM (G = net, P = zon, B = accu; c = verbruik, b = accu, g = net). Afspraak: docs/ress-mqtt.md in github.com/Robje72/RESS-App.
if (!global.get("stat_geladen")) return null;
// Tempo van de open pagina in de app (tempo-app.js). Loopt door als RESS uit staat, want het meten loopt door.
const bijOpen = msg.topic === "open" ? APPTEMPO.van(msg.pagina).includes("kwartieren") : false;
if (!bijOpen && Date.now() - (context.get("ts") || 0) < APPTEMPO.sec("kwartieren") * 1000 - 2500) return null;
context.set("ts", Date.now());
const TZ = (global.get("tarief_instellingen") || {}).timeZone || global.get("ess_tijdzone") || "Europe/Amsterdam";
const nu = Date.now();
const data = global.get("stat_data") || {};
const lopend = global.get("stat_lopend");
const bron = (global.get("stat_instellingen") || {}).bron === "vrm" ? "vrm" : "cerbo";

// Middernacht (epoch-ms) van de dag die ts bevat, ook bij zomer- en wintertijd
const offset = (ts) => Date.parse(new Date(ts).toLocaleString("sv-SE", { timeZone: TZ }).replace(" ", "T") + "Z") - ts;
const middernacht = (ts) => { const g = Date.parse(new Date(ts).toLocaleDateString("en-CA", { timeZone: TZ }) + "T00:00:00Z"); return g - offset(g - offset(g)); };
const maand = (ts) => new Date(ts).toLocaleDateString("sv-SE", { timeZone: TZ }).slice(0, 7);
const vandaag = middernacht(nu);
const dag = (n) => middernacht(vandaag - n * 86400000 + 43200000);

// Kwartieren [ts, record] van een dag; een dag valt altijd in één maandbestand
const kwartieren = (van, tot) => {
    const m = data[maand(van)] || {}, uit = [];
    for (let t = van; t < tot; t += 900000) if (Array.isArray(m[t])) uit.push([t, m[t]]);
    return uit;
};
const getal = (x) => (x === null || x === undefined || !Number.isFinite(Number(x))) ? null : Math.round(Number(x) * 10) / 10;
const rij = (t, r) => [t, ...[0, 1, 2, 3, 4, 5, 6].map(i => getal(r[i]) || 0), getal(r[7]), getal(r[8])];

const nuKw = kwartieren(vandaag, nu);
if (lopend && Array.isArray(lopend.rec) && lopend.q >= vandaag && lopend.q <= nu && !(nuKw.length && nuKw[nuKw.length - 1][0] === lopend.q)) nuKw.push([lopend.q, lopend.rec]);
const uit = [{ topic: "robosoft/ress/statistieken/kwartieren", retain: true,
    payload: JSON.stringify({ ts: nu, bron, kwartieren: kwartieren(dag(1), vandaag).concat(nuKw).map(([t, r]) => rij(t, r)) }) }];

if (nu - (context.get("dagen_ts") || 0) >= 297000 - 60000) {   // hooguit 5 minuten, ook bij een tempo van 60 s
    context.set("dagen_ts", nu);
    const dagen = [];
    for (let n = 29; n >= 1; n--) {
        const van = dag(n), k = kwartieren(van, dag(n - 1));
        if (!k.length) continue;
        const e = [0, 0, 0, 0, 0, 0, 0]; let ev = null; const soc = [];
        k.forEach(([, r]) => {
            for (let i = 0; i < 7; i++) e[i] += Number(r[i]) || 0;
            if (getal(r[7]) !== null) ev = (ev || 0) + Number(r[7]);
            if (getal(r[8]) !== null) soc.push(Number(r[8]));
        });
        // eigen = zelf gemeten kwartieren; uit VRM aangevulde kwartieren hebben geen SoC en geen laadpaal
        dagen.push([van, k.length, soc.length, ...e.map(x => getal(x)), getal(ev), soc.length ? getal(soc.reduce((a, b) => a + b, 0) / soc.length) : null]);
    }
    uit.push({ topic: "robosoft/ress/statistieken/dagen", retain: true, payload: JSON.stringify({ ts: nu, bron, dagen }) });
}
const maat = global.get("verversen_maat") || {};   // gemeten grootte, voor kolom 8
uit.forEach(m => { const k = "app_" + m.topic.split("/").pop(), o = maat[k] = maat[k] || {}, b = m.payload.length + m.topic.length + 6; o.app = Math.round(o.app === undefined ? b : o.app * 0.95 + b * 0.05); });
global.set("verversen_maat", maat);
node.status({ fill: "green", shape: "dot", text: `${nuKw.length} kwartieren vandaag, ${uit.length} bericht(en)` });
return [uit];
