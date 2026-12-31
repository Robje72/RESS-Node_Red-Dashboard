// Pincode vergeten en eerste keer inloggen vanuit de app (build 76). Zelfde regels en grenzen als het startscherm; alles gebeurt in de toegangsmodule (1.4.0).
// In:  robosoft/ress/accounts/herstel  {"stap", "id" of "naam", "apparaat", "ref"} met per stap:
//      vraag        -> antwoord met "weg" (zelf | beheerder | nodered), "vraag" (1 t/m 5), "code" (Authenticator-code nodig), "min" (nog wachten), "hulp"
//      controleren  "datum" (JJJJ-MM-DD), "antwoord", "code" (beheerder) -> "token", 5 minuten geldig
//      kiezen       "token", "pincode", en als het gevraagd is "datum", "vraag", "antwoord"; of "later": true
//      hulp         alle beheerders krijgen een melding
// Uit: robosoft/ress/accounts/herstel/antwoord (niet retained). Geboortedatum, antwoord en pincode komen nooit terug en staan niet in de status hieronder.
const T = global.get("ressToegang");
let c = msg.payload;
if (typeof c === "string") { try { c = JSON.parse(c); } catch (e) { c = null; } }
c = (c && typeof c === "object") ? c : {};
const uit = (r) => ({ topic: "robosoft/ress/accounts/herstel/antwoord", retain: false, payload: Object.assign({}, r, { ok: !!r.ok, fout: r.fout || null, tekst: r.tekst || null, stap: c.stap || null, ref: c.ref || null, ts: Date.now() }) });
if (!T || typeof T.appHerstel !== "function") {
    node.status({ fill: "grey", shape: "ring", text: T ? "ress-toegang.js te oud (1.4.0 nodig)" : "toegangsmodule niet ge\u00efnstalleerd" });
    return uit({ ok: false, fout: "module", tekst: T ? "De toegangsmodule op de Cerbo is te oud (versie 1.4.0 nodig)" : "De toegangsmodule staat niet op de Cerbo" });
}
const r = T.appHerstel(c, c.apparaat);
node.status({ fill: r.ok ? "green" : "red", shape: "dot", text: `${new Date().toLocaleTimeString("nl-NL")} ${["vraag", "controleren", "kiezen", "hulp"].includes(c.stap) ? c.stap : "?"}: ${r.ok ? "ok" : r.fout}` });
return uit(r);
