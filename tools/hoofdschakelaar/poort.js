// Hoofdschakelaar (build 69, gemaakt met tools/hoofdschakelaar/bouw.py): laatste controle vlak voor een uitgang.
// Staat RESS uit of is de stand nog niet gelezen, dan gaat er niets naar buiten. Uitzonderingen: het loslaten zelf (msg.loslaten) en
// opvragen bij de Cerbo (R/...), want het meten loopt door.
const H = global.get("ress_hoofdschakelaar");
if ((H && H.aan === true) || msg.loslaten === true || String(msg.topic || "").startsWith("R/")) { if (context.get("dicht")) { context.set("dicht", false); node.status({}); }
    // Logboek (build 74): elke wijziging die RESS stuurt, met de reden. Alleen de naam van de uitgang en de waarde, nooit een adres of heel bericht
    const NAAM = __NAAM__;
    if (NAAM) {
        const v = msg.payload, w = typeof v === "number" ? v : typeof v === "string" && /"value":(-?\d+(\.\d+)?)\}$/.test(v) ? Number(RegExp.$1) : null, pad = /^W\/[^/]+\/(\w+)\/\d+\/([\w/]+)$/.exec(String(msg.topic || "")), oud = context.get("log") || {}, k = pad ? pad[2] : "";
        if (w !== null && oud[k] !== w) {
            const L = global.get("ress_log") || []; L.push({ t: Date.now(), s: "opdracht", naam: pad ? `${pad[1] === "evcharger" ? "Laadpaal" : NAAM} ${pad[2]}` : NAAM, van: oud[k] ?? null, naar: w, reden: pad ? "" : String((global.get("ess_huidige_status") || {}).omschrijving || "").slice(0, 300) });
            if (L.length > 200) L.splice(0, L.length - 200); global.set("ress_log", L); oud[k] = w; context.set("log", oud);
        }
    }
    return msg;
}
context.set("dicht", true);
node.status({ fill: "red", shape: "ring", text: "tegengehouden: " + (H ? "RESS staat uit" : "stand hoofdschakelaar nog onbekend") });
return null;
