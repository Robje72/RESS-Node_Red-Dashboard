// SD-kaart en geschiedenis (build 73, uit tools/opslag/opslag.js). De toegangsmodule (1.2.8) doet het werk op de kaart; deze node geeft hem wat hij uit de
// flows nodig heeft: de tijdzone, het uitwerpen via MQTT (dezelfde waarde als Eject op de GX) en het terughalen van geschiedenis van de kaart.
// Elke minuut opnieuw, zodat het ook na een Deploy blijft kloppen. Uitgang 1: MQTT naar de Cerbo  2: bestanden schrijven  3: opslag bewaken
const DIR = "/data/home/nodered/.node-red/ress-statistieken", T = global.get("ressToegang"), O = T && T.opslag;
if (!O || typeof O.zetFlow !== "function") { node.status({ fill: "grey", shape: "ring", text: "vraagt toegangsmodule 1.2.8" }); return null; }
const TZ = () => global.get("ess_tijdzone") || "Europe/Amsterdam";
let vuil = {};
const BEKEND = (global.get("ress_installatie") || {}).nodig === false, SI = global.get("stat_instellingen") || {};
O.zetFlow({
    tijdzone: TZ(),
    // Bewaren op de SD-kaart (alles) en op de Cerbo. Zolang de instellingen niet gelezen zijn gaat er niets mee en wist de module niets.
    logJaren: BEKEND ? Number(SI.logJaren ?? 5) : null, terugMaanden: BEKEND ? Number(SI.terugMaanden ?? 12) : null,
    uitwerpen: () => {
        const portal = global.get("cerbo_portal"); if (!portal) return false;
        node.send([{ topic: `W/${portal}/logger/0/Storage/MountState`, payload: JSON.stringify({ value: 2 }), qos: 0, retain: false, loslaten: true }, null, null]);   // mag ook als RESS uit staat
        return true;
    },
    // Alleen kwartieren en dagen die op de Cerbo ontbreken, en niet ouder dan "Terugkijken tot"
    neemGeschiedenis: (naam, o) => {
        const l = global.get("accu_leersessie_sturing");
        if (l && Date.now() - Number(l.ts) < 60000) return { code: "leersessie", fout: "Er loopt een leersessie van de accu. Probeer het daarna opnieuw." };
        if (!global.get("stat_geladen")) return { code: "bezig", fout: "Statistieken worden nog ingelezen, probeer het zo opnieuw." };
        if (!o || typeof o !== "object" || Array.isArray(o)) return {};
        const n = Number((global.get("stat_instellingen") || {}).terugMaanden ?? 12), [j, m] = new Date().toLocaleDateString("sv-SE", { timeZone: TZ() }).split("-").map(Number), g = new Date(Date.UTC(j, m - 1 - n, 1));
        const grens = n > 0 ? g.toISOString().slice(0, 7) : "";
        if (/^\d{4}-\d{2}$/.test(naam)) {
            if (naam < grens) return {};
            const data = global.get("stat_data") || {}, mnd = data[naam] || {}; let kwartieren = 0;
            for (const t in o) if (!mnd[t] && /^\d{13}$/.test(t) && Number(t) % 900000 === 0 && Array.isArray(o[t]) && o[t].length >= 9 && o[t].every(x => x === null || Number.isFinite(x))) { mnd[t] = o[t]; kwartieren++; }
            if (kwartieren) { data[naam] = mnd; global.set("stat_data", data); vuil[naam] = true; }
            return { kwartieren };
        }
        const dagen = global.get("stat_dagen") || {}; let nieuw = 0;
        for (const d in o) if (!dagen[d] && /^\d{4}-\d{2}-\d{2}$/.test(d) && d.slice(0, 7) >= grens && o[d] && typeof o[d] === "object" && !Array.isArray(o[d])) { dagen[d] = o[d]; nieuw++; vuil["dagen_" + d.slice(0, 4)] = true; }
        if (nieuw) global.set("stat_dagen", dagen);
        return { dagen: nieuw };
    },
    klaarGeschiedenis: (r) => {
        const data = global.get("stat_data") || {}, dagen = global.get("stat_dagen") || {}, bytes = global.get("stat_bytes") || {}, db = global.get("stat_dagbytes") || {};
        const schrijf = Object.keys(vuil).map(n => {
            const jaar = n.startsWith("dagen_") ? n.slice(6) : null, t = JSON.stringify(jaar ? Object.fromEntries(Object.entries(dagen).filter(([d]) => d.startsWith(jaar))) : data[n]);
            if (jaar) db[n] = Buffer.byteLength(t); else bytes[n] = Buffer.byteLength(t);
            return { filename: `${DIR}/${n}.json`, payload: t, maand: n };
        });
        vuil = {}; global.set("stat_bytes", bytes); global.set("stat_dagbytes", db); flow.set("st_hkal", null);
        const l = global.get("ess_meldingen") || [];
        l.unshift({ ts: Date.now(), bron: "Statistieken", niveau: "info", tekst: `Geschiedenis van de SD-kaart teruggehaald: ${r.kwartieren} kwartieren en ${r.dagen} dagen` });
        global.set("ess_meldingen", l.slice(0, 50));
        if (schrijf.length) node.send([null, schrijf, { topic: "bewaken" }]);
    }
});
const k = O.kaart();
node.status(!k ? { fill: "grey", shape: "dot", text: "geen SD-kaart" } : { fill: k.probleem ? "yellow" : "green", shape: "dot", text: k.probleem ? "SD-kaart: " + k.probleem : k.stand === "gebruik" ? "SD-kaart in gebruik" : "SD-kaart " + k.stand });
return null;
