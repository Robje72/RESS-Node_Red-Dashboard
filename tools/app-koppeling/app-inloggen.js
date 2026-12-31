// Inloggen en eigen pincode wijzigen vanuit de app (build 56). Dezelfde regels als het startscherm van het dashboard:
// de toegangsmodule op de Cerbo controleert de pincode (alleen als hash bewaard) en bij een beheerder met
// "Authenticator inschakelen" ook de Authenticator-code. 5 keer fout = 15 minuten geblokkeerd (gedeeld met het dashboard).
// In:  robosoft/ress/accounts/inloggen  {"id" of "naam", "pincode", "code" (beheerder met Authenticator), "apparaat", "ref"}
//      met "alleenCode": true controleert de Cerbo alleen de code (module 1.2.3); het antwoord heeft dan "bewijs", 5 minuten geldig,
//      dat de app bij het inloggen met de pincode meestuurt in plaats van een nog geldige code.
//      robosoft/ress/accounts/pincode   {"id" of "naam", "oud", "nieuw", "apparaat", "ref"}
// Uit: robosoft/ress/accounts/inloggen/antwoord {"ok", "fout", "id", "naam", "rol", "code", "geblokkeerdMin", "over", "ref", "ts"}
//      robosoft/ress/accounts/antwoord          {"ok", "fout", "actie": "pincode", "ref", "ts"}
// Werkt ook als de hoofdschakelaar Toegang uit staat (de app beveiligt zichzelf). Alleen live: zonder verbinding geen wijziging.
const T = global.get("ressToegang");
let c = msg.payload;
if (typeof c === "string") { try { c = JSON.parse(c); } catch (e) { c = null; } }
c = (c && typeof c === "object") ? c : {};
const isPin = msg.topic === "robosoft/ress/accounts/pincode";
const uit = (r) => isPin
    ? { topic: "robosoft/ress/accounts/antwoord", retain: false, payload: { ok: !!r.ok, fout: r.fout || null, actie: "pincode", geblokkeerdMin: r.geblokkeerdMin || 0, over: r.over ?? null, ref: c.ref || null, ts: Date.now() } }
    : { topic: "robosoft/ress/accounts/inloggen/antwoord", retain: false, payload: { ok: !!r.ok, fout: r.fout || null, id: r.id || null, naam: r.naam || null, rol: r.rol || null,
        code: !!r.code, alleenCode: !!r.alleenCode, bewijs: r.bewijs || null, geblokkeerdMin: r.geblokkeerdMin || 0, over: r.over ?? null, instellen: r.instellen || null, ref: c.ref || null, ts: Date.now() } };   // instellen (build 76): nog een eigen pincode en/of herstelgegevens kiezen
if (!T || typeof T.appInloggen !== "function") {
    node.status({ fill: "grey", shape: "ring", text: T ? "ress-toegang.js te oud (1.2.0 nodig)" : "toegangsmodule niet geïnstalleerd" });
    return uit({ ok: false, fout: T ? "Toegangsmodule op de Cerbo te oud (versie 1.2.0 nodig)" : "Toegangsmodule niet geïnstalleerd op de Cerbo" });
}
const r = isPin ? T.eigenPincode(c, c.apparaat) : T.appInloggen(c, c.apparaat);
const wie = (r.naam || c.naam || c.id || "?");
node.status({ fill: r.ok ? "green" : "red", shape: "dot", text: `${new Date().toLocaleTimeString("nl-NL")} ${isPin ? "pincode" : r.alleenCode ? "code" : "inloggen"} ${wie}: ${r.ok ? "ok" : r.fout}` });
return uit(r);
