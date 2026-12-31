// Bediening (build 69, gemaakt met tools/hoofdschakelaar/bouw.py): wijzigen kan niet als RESS uit staat of zolang een leersessie loopt.
// Het scherm houdt de knoppen al tegen; dit is voor een tweede scherm of een oude pagina. KIJK = acties die alleen gegevens opvragen of de leersessie stoppen.
const KIJK = __KIJK__, H = global.get("ress_hoofdschakelaar"), l = global.get("accu_leersessie_sturing");
const uit = H && H.aan === false, leer = l && Date.now() - Number(l.ts) < 60000;
const nieuw = !__INST__ && (global.get("ress_installatie") || {}).nodig === true;   // eerste installatie nog niet klaar (build 70)
if (nieuw) { node.status({ fill: "yellow", shape: "ring", text: `${new Date().toLocaleTimeString("nl-NL")} geweigerd: eerste installatie nog niet klaar` }); return null; }
const actie = (msg.payload || {}).actie, kijkt = KIJK.includes(actie);
if ((!uit && !leer) || kijkt) {
    // Logboek (build 74): welke knop, en de rol. Geen naam en geen waarden; gewijzigde instellingen ziet het logboek zelf
    if (!kijkt && !/^(status|stand|kijk|open|laad|haal|lijst|vul)/.test(String(actie || ""))) {
        const T = global.get("ressToegang"), L = global.get("ress_log") || [], id = ((msg._client || {}).socketId), nu = Date.now(), l0 = L[L.length - 1];
        if (id && !(l0 && l0.wat === __NAAM__ && nu - l0.t < 1000)) { L.push({ t: nu, s: "bediening", waar: "dashboard", wat: __NAAM__, actie: /^\w{2,30}$/.test(String(actie || "")) ? String(actie) : null, rol: T && typeof T.rolVan === "function" ? T.rolVan(id) : null }); global.set("ress_log", L.slice(-200)); }
    }
    return msg;
}
node.status({ fill: "yellow", shape: "ring", text: `${new Date().toLocaleTimeString("nl-NL")} geweigerd: ${uit ? "RESS staat uit" : "leersessie loopt"}` });
return null;
