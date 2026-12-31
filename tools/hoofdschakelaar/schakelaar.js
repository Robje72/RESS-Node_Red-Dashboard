// Hoofdschakelaar RESS (build 69). UIT = RESS stuurt, plant en haalt niets meer op; Victron regelt de accu zelf en de statistieken meten door.
// Knoppen: topic "aan" of "uit". Bij het starten van Node-RED: topic "bestand" met de bewaarde stand.
// Stand in global ress_hoofdschakelaar { aan, uitSinds }. Ontbreekt die (nog niet gelezen), dan stuurt RESS ook niets.
// Geen bestand = AAN (de eerste keer). Een onleesbaar bestand = UIT, met een melding.
// Uitgangen: 1 bestand bewaren  2 loslaten en controleren  3 RESS / Dynamic ESS terug zoals het was (1.0)  4 prijzen ophalen (2.0)
const nu = Date.now(), H = global.get("ress_hoofdschakelaar") || null;
const TZ = global.get("ess_tijdzone") || "Europe/Amsterdam";
const meld = (niveau, tekst) => { const l = global.get("ess_meldingen") || []; l.unshift({ ts: nu, bron: "Hoofdschakelaar", niveau, tekst }); global.set("ess_meldingen", l.slice(0, 50)); };
const bewaar = (o) => ({ payload: JSON.stringify(o) });
const toon = (h, extra) => node.status(h.aan ? { fill: "green", shape: "dot", text: "AAN · RESS stuurt" }
    : { fill: "red", shape: "dot", text: `UIT sinds ${new Date(h.uitSinds).toLocaleString("nl-NL", { timeZone: TZ, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).replace(",", "")} · Victron regelt zelf${extra || ""}` });
const zetUit = (sinds, losgelaten) => { const h = { aan: false, uitSinds: sinds }; global.set("ress_hoofdschakelaar", h); global.set("ress_losgelaten", losgelaten ? { klaar: true, ts: losgelaten, waarden: [] } : { klaar: false, ts: null, waarden: [] }); return h; };

if (msg.topic === "bestand") {
    if (H) { toon(H); return null; }   // deploy zonder herstart: de stand is al bekend
    let b = null, fout = "";
    if (msg.error) { if (!/ENOENT|no such file/i.test(String(msg.error.code || "") + " " + String(msg.error.message || msg.error))) fout = "niet te lezen"; }
    else { try { b = JSON.parse(msg.payload); if (!b || typeof b.aan !== "boolean") throw 0; } catch (e) { b = null; fout = "beschadigd"; } }
    if (fout) {
        const h = zetUit(nu, null); toon(h, ` · bestand ${fout}`);
        meld("fout", `Het bestand van de hoofdschakelaar is ${fout}: RESS staat voor de zekerheid uit. Zet hem aan in Node-RED, tabblad 0. Toegang`);
        return [null, { topic: "loslaten" }, null, null];
    }
    if (!b || b.aan) { const h = { aan: true, uitSinds: null }; global.set("ress_hoofdschakelaar", h); toon(h); return null; }
    if (typeof b.dess === "boolean") global.set("ess_ingeschakeld", b.dess);   // keuze van vóór het uitzetten, voor RESS AAN
    toon(zetUit(Number(b.uitSinds) || nu, Number(b.losgelaten) || null));
    return [null, { topic: "loslaten" }, null, null];
}
if (msg.topic === "uit") {
    if (H && H.aan === false) { toon(H); return [null, { topic: "loslaten" }, null, null]; }
    const ov = global.get("handmatige_override");
    // Stond Dynamic ESS vóór een handmatige stand aan, dan is dat de keuze die bij RESS AAN terugkomt
    if (ov && ov.actief && typeof ov.essVoorOverride === "boolean") global.set("ess_ingeschakeld", ov.essVoorOverride);
    const h = zetUit(nu, null);          // eerst alle sturing dicht, dan pas loslaten
    global.set("handmatige_override", null);
    global.set("ress_uit_timer", null);
    meld("waarschuwing", "RESS is uitgezet met de hoofdschakelaar: Victron regelt de accu zelf");
    toon(h);
    return [bewaar({ aan: false, uitSinds: h.uitSinds, dess: global.get("ess_ingeschakeld"), losgelaten: null }), { topic: "loslaten" }, null, null];
}
if (msg.topic === "aan") {
    if (H && H.aan) { toon(H); return null; }
    const h = { aan: true, uitSinds: null };
    // De sturing wacht nog 20 s (2.0), zodat prijzen en planning er eerst zijn
    global.set("ress_aan_sinds", nu); global.set("ress_hoofdschakelaar", h); global.set("ress_losgelaten", null); global.set("ress_uit_timer", null);
    meld("info", "RESS is aangezet met de hoofdschakelaar");
    toon(h);
    return [bewaar({ aan: true, uitSinds: null }), { topic: "stop" }, { payload: global.get("ess_ingeschakeld") === true }, { topic: "handmatig" }];
}
return null;
