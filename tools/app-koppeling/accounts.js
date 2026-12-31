// Accountbeheer vanuit de app (build 53; build 56: rol gebruiker, aanvragen goedkeuren/afwijzen). Dezelfde regels als Instellingen > 5. Toegang: de toegangsmodule op de Cerbo controleert alles.
// In:  robosoft/ress/accounts/opdracht  {"actie":"nieuw|wijzig|actief|verwijder|goedkeuren|afwijzen|oppakken|vergetenAfwijzen|tijdelijk", "id", "naam", "rol":"beheerder|gebruiker|gast", "pincode", "actief",
//                                        "ref", "beheerder":{"naam","pincode"}}
//      robosoft/ress/toegang/gast       {"aan":true|false, "ref", "beheerder":{"naam","pincode"}}
// Uit: 1 robosoft/ress/accounts/antwoord {"ok", "fout", "actie", "ref"}   2 robosoft/ress/accounts/lijst (retained)
// Elke opdracht moet de naam en pincode van een actieve beheerder meesturen (telt mee voor de blokkade van 5 keer fout).
// Alleen zolang er nog geen actieve beheerder is, mag de app de eerste aanmaken zonder controle.
// Pincodes kunnen alleen gezet worden, nooit teruggelezen. Wijzigingen komen in de meldingen (tabblad 0. Toegang).
const T = global.get("ressToegang");
let c = msg.payload;
if (typeof c === "string") { try { c = JSON.parse(c); } catch (e) { c = null; } }
c = (c && typeof c === "object") ? c : {};
const antwoord = (r) => ({ topic: "robosoft/ress/accounts/antwoord", retain: false,
    payload: { ok: !!r.ok, fout: r.fout || null, code: r.code || null, actie: msg.topic === "robosoft/ress/toegang/gast" ? "gast" : (c.actie || null), ref: c.ref || null, tijdelijk: r.tijdelijk || null, ts: Date.now() } });   // tijdelijk (build 76): { pincode, naam, tot }, alleen in dit ene antwoord
if (!T) {
    node.status({ fill: "grey", shape: "ring", text: "toegangsmodule niet geïnstalleerd" });
    return [antwoord({ ok: false, fout: "Toegangsmodule niet geïnstalleerd op de Cerbo" }), null];
}
if (DICHT && DICHT.code !== "installatie") return [antwoord({ ok: false, fout: DICHT.fout, code: DICHT.code }), null];   // build 69; inloggen en de eigen pincode blijven werken
let door = "app", wie = null;
if (T.status().actieveBeheerders > 0) {
    const b = c.beheerder || {};
    const k = T.controleerBeheerder(b.naam, b.pincode);
    if (!k.ok) {
        node.status({ fill: "red", shape: "ring", text: `${new Date().toLocaleTimeString("nl-NL")} geweigerd: ${k.fout}` });
        return [antwoord(k), null];
    }
    door = "app, " + k.naam; wie = k.id || null;
}
const r = msg.topic === "robosoft/ress/toegang/gast" ? T.zet("gast", c.aan === true || c.aan === "true", door) : T.opdracht(c, door, wie);
// Eerste installatie (build 70): met de eerste Beheerder gaan Toegang en Pincode vragen meteen aan, net als op het dashboard
if (r.ok && DICHT && T.status().actieveBeheerders > 0 && !T.status().hoofd) { T.zet("hoofd", true, door); T.zet("pincode", true, door); }
node.status({ fill: r.ok ? "green" : "red", shape: "dot", text: `${new Date().toLocaleTimeString("nl-NL")} ${c.actie || "gast"}: ${r.ok ? "ok" : r.fout}` });
return [antwoord(r), null];
