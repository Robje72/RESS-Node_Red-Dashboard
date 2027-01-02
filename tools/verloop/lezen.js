// Verloop van een dag (build 80, uit tools/verloop/lezen.js): de voorbije kwartieren met gepland en gemeten, voor de pop-up op de pagina RESS en voor de app.
// In: { topic: "verloop", dag, socket } van het widget, of { app, topic: "app-verloop", payload: { dag } } uit 6.0. Uitgang 1: het widget. 2: de app.
if (msg.topic !== "verloop" && msg.topic !== "app-verloop") return null;
const app = msg.topic === "app-verloop" ? msg.app : null, nu = Date.now(), TZ = global.get("ess_tijdzone") || "Europe/Amsterdam", data = global.get("stat_data") || {}, info = global.get("stat_dagen") || {}, { r2 } = VERLOOP;
const D = VERLOOP.dagen(TZ, data), vandaag = D.dagVan(nu), vraag = String((app ? (msg.payload || {}).dag : msg.dag) || vandaag);
const weiger = (code, fout) => app ? [null, { app, antwoord: { ok: false, code, fout } }] : null;
if (!/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(vraag) || vraag > vandaag) return weiger("ongeldig", "Deze datum bestaat niet.");
if (!global.get("stat_geladen")) return weiger("laden", "RESS leest de metingen nog in. Probeer het zo opnieuw.");
const taal = app ? "nl" : global.get("ui_taal") || "nl", woord = (global.get("ui_vertalingen") || {})[taal] || {};
const tr = (t, v) => Object.entries(v || {}).reduce((a, [k, x]) => a.split("{" + k + "}").join(x), woord[t] || t);
const off = (ts) => Date.parse(new Date(ts).toLocaleString("sv-SE", { timeZone: TZ }).replace(" ", "T") + "Z") - Math.floor(ts / 1000) * 1000, s = D.nacht(vraag), e = D.nacht(D.erbij(vraag, 1)), oS = off(s), oE = off(e - 1000);
const hm = (ts) => { const o = oS === oE ? oS : off(ts), m = Math.floor((((ts + o) % 86400000) + 86400000) % 86400000 / 60000); return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };   // een tijdzone opzoeken is traag op de Cerbo
const kw = D.kwartieren(vraag, nu), som = VERLOOP.totaal(kw), week = VERLOOP.week(D, nu, vraag === vandaag ? D.erbij(vraag, -1) : vraag);
const reden = (x) => x.oordeel === null ? "Geen planning bewaard" : x.oordeel === "goed" ? (x.reden === 12 ? VERLOOP.REDEN[12] : "Volgens planning") : x.reden ? VERLOOP.REDEN[x.reden] : x.plan.m === 1 ? (x.oordeel === "rood" ? "Niet geladen, geen bekende reden" : x.accu > x.plan.accu ? "Meer geladen dan gepland" : "Minder geladen dan gepland")
    : x.plan.m === 2 ? (x.oordeel === "rood" ? "Niet ontladen, geen bekende reden" : x.accu < x.plan.accu ? "Meer ontladen dan gepland" : "Minder ontladen dan gepland") : x.gedaan === 1 ? "Geladen, niet gepland" : "Ontladen, niet gepland";
// Gemeten rendement van de panelen, een keer per dag uitgerekend
let R = context.get("R"); if (!R || R.dag !== vandaag) { const wp = ((l) => l.length ? Number(info[l[l.length - 1]].zonWp) : 0)(Object.keys(info).filter(d => info[d] && info[d].zonWp).sort()), g = D.erbij(vandaag, -1); R = { dag: vandaag, nu: VERLOOP.panelen(D, data, info, g, 45, wp), jaar: VERLOOP.panelen(D, data, info, D.erbij(g, -365), 45, wp) }; context.set("R", R); }
const KAART = [["laden", "Geladen", "laadkwartieren"], ["ontladen", "Ontladen", "ontlaadkwartieren"], ["zon", "Zon", "van de panelen"], ["huis", "Verbruik", "huis, zonder auto"]];
if (app) return [null, { app, antwoord: { ok: true, dag: vraag, totaal: som, week, panelen: { nu: R.nu, jaarEerder: R.jaar },
    kwartieren: kw.map(x => ({ ts: x.ts, gepland: x.plan ? { stand: ["wacht", "laden", "ontladen"][x.plan.m], accu: r2(x.plan.accu), zon: r2(x.plan.zon), verbruik: r2(x.plan.huis), soc: x.plan.soc } : null,
        gemeten: { stand: x.gedaan === null ? null : ["wacht", "laden", "ontladen", "dess", "uit"][x.gedaan], accu: x.accu, zon: x.zon, verbruik: x.huis, soc: x.soc }, oordeel: x.oordeel, reden: x.oordeel === "goed" ? null : reden(x) })) } }];
const af = [], n = (k, m) => kw.filter(x => x.plan && x.plan.m === m && x.oordeel === k).length;
for (const [m, l, t] of [[1, "Laden", "{n} kwartieren niet gelukt zonder bekende reden."], [2, "Ontladen", "{n} kwartieren niet gelukt zonder bekende reden."]]) if (n("rood", m)) af.push({ k: "rood", l: tr(l), t: tr(n("rood", m) === 1 ? "1 kwartier niet gelukt zonder bekende reden." : t, { n: n("rood", m) }) });
for (const [k, l] of [["laden", "Laden"], ["ontladen", "Ontladen"], ["zon", "Zon"], ["huis", "Verbruik"]]) if (week[k].kant) af.push({ k: "oranje", l: tr(l), t: tr(week[k].kant > 0 ? "{n} van de laatste 7 dagen duidelijk hoger dan gepland." : "{n} van de laatste 7 dagen duidelijk lager dan gepland.", { n: week[k].aantal }) });
if (R.nu !== null) af.push({ k: "stil", l: tr("Zonnepanelen"), t: R.jaar !== null ? tr("gemeten rendement {a}%, een jaar eerder {b}%.", { a: R.nu, b: R.jaar }) : tr("gemeten rendement {a}%.", { a: R.nu }) });
const T = {}; for (const [k, x] of Object.entries({ titel: "Verloop", sluit: "Sluiten", gepland: "Gepland", echt: "Werkelijk", vanaf: "Vanaf", stand: "Stand", accu: "Accu (kWh)", zon: "Zon (kWh)", huis: "Verbruik (kWh)", reden: "Reden", alles: "Alles", laden: "Laden", ontladen: "Ontladen", wacht: "Wachtstand", afw: "Alleen afwijkingen",
    dagen7: "7 dagen", van: "van", volgens: "kwartieren volgens planning", leeg: "Nog geen voorbije kwartieren op deze dag.", geen: "Geen kwartieren in deze keuze.", zonder: "De planning wordt bewaard vanaf build 80. Voor eerdere kwartieren staat alleen de meting hier.", vorige: "Vorige dag", volgende: "Volgende dag" })) T[k] = tr(x);
node.status({ fill: "green", shape: "dot", text: `${vraag}: ${kw.length} kwartieren` });
return [{ topic: "verloop", payload: { type: "verloop", socket: msg.socket || null, taal, dag: vraag, vandaag, t: T, af, zonder: kw.some(x => !x.plan), totaal: Math.round((e - s) / 900000),
    kaarten: KAART.map(([k, l, sub]) => { const [p, w] = som[k]; return { k, l: tr(l), sub: tr(sub), p, w, pct: som.n && p >= 0.1 ? Math.round((w / p - 1) * 100) : null, kleur: VERLOOP.kant(som[k]) ? "oranje" : "", week: week[k].pct }; }).map(c => (c.k === "laden" && n("rood", 1)) || (c.k === "ontladen" && n("rood", 2)) ? Object.assign(c, { kleur: "rood" }) : c),
    // [volgnummer, vanaf, gepland, gedaan, accu p, accu, zon p, zon, huis p, huis, SoC, oordeel, reden]
    rijen: kw.map(x => [Math.round((x.ts - s) / 900000), hm(x.ts), x.plan ? x.plan.m : null, x.gedaan, x.plan ? r2(x.plan.accu) : null, x.accu, x.plan ? r2(x.plan.zon) : null, x.zon, x.plan ? r2(x.plan.huis) : null, x.huis, x.soc === null ? null : Math.round(x.soc), x.oordeel, tr(reden(x))]),
    eindUur: [0, .25, .5, .75, 1].map(f => f === 1 ? "24:00" : hm(s + Math.round((e - s) / 900000 * f) * 900000)) } }, null];
