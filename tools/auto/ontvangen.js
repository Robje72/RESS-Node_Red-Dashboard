// Gegevens van de auto (build 78, uit tools/auto/ontvangen.js): berichten van de ESP32 met OBD2-dongle controleren en verwerken.
// Erin: robosoft/ress/auto/meting, aankomst, identiteit, details en lezer (MQTT), en elke 5 s een tik. Een meting start nooit het laden.
// Handtekeningen controleert de toegangsmodule (1.5.0); de sleutel komt hier nooit. Zonder lezer, zonder dongle of met een oudere module verandert er niets.
// Alles staat in global ev_obd: { metingen: { <auto-id>: { laatst, start, details, aankomst } }, nieuw: { <kenmerk>: {...} }, lezer, aan, vorig, geladenTs }.
//   laatst = laatste meting (tonen); start = de aankomstmeting zolang die nog telt voor Accu bij aanvang.
// Uitgang 1: naar MQTT. Uitgang 2: opdrachten voor 7.0 (Laadpaal: opdracht). Uitgang 3: opnieuw plannen. Uitgang 4: pagina verversen.
const NAAM = "oprit", BASIS = "robosoft/ress/auto/", MAX_MS = 30000, HERHAAL_MS = 300000, LAADT_W = 500, SPRONG = 12;
const nu = Date.now(), T = global.get("ressToegang"), L = T && T.lezers, RESS = global.get("ress_hoofdschakelaar"), uitgezet = !!(RESS && RESS.aan === false);
const O = global.get("ev_obd") || {}; O.metingen = O.metingen || {}; O.nieuw = O.nieuw || {};
const lezer = L ? L.stand()[NAAM] || null : null;
const inst = global.get("ev_instellingen") || {}, autos = Array.isArray(inst.autos) ? inst.autos : [], sessie = global.get("ev_sessie") || null;
// Een koppeling geldt alleen met de sleutel waarmee hij gemaakt is: na een nieuwe sleutel is elk kenmerk anders
const geldig = (a) => !!(a && a.dongle && lezer && a.dongleVan === lezer.gemaakt), autoVan = (k) => autos.find(a => geldig(a) && a.dongle === k) || null;
const bewaar = () => global.set("ev_obd", O);
const getal = (x, min, max) => typeof x === "number" && Number.isFinite(x) && x >= min && x <= max ? x : null;
const meld = (niveau, tekst) => { const l = global.get("ess_meldingen") || []; if (l[0] && l[0].tekst === tekst && nu - l[0].ts < 600000) return; l.unshift({ ts: nu, bron: "Auto", niveau, tekst }); global.set("ess_meldingen", l.slice(0, 50)); };
const mqtt = [], opdracht = []; let plan = false, ververs = false;
const klaar = () => (mqtt.length || opdracht.length || plan || ververs) ? [mqtt.length ? mqtt : null, opdracht.length ? opdracht : null, plan ? { topic: "plan" } : null, ververs ? { topic: "ververs" } : null] : null;
const w = (flow.get("lp_ev") || {}).waarden || {}, heeft = (x) => x !== null && x !== undefined && x !== "" && Number.isFinite(Number(x));
const status = heeft(w.Status) ? Number(w.Status) : null;

// ---- elke 5 s: hangt er een auto aan, wat vervalt er, en wat moet de ESP32 weten ----
if (msg.topic === "tik") {
    if (!lezer) { node.status({ fill: "grey", shape: "ring", text: L ? "geen lezer ingesteld" : "toegangsmodule te oud (1.5.0 nodig)" }); return null; }
    const vorig = O.vorig; if (status !== null) O.vorig = status;
    // Welke auto: pas bekend als de laadpaal een auto meldt en daarna Slim laden start (Start timer is de bevestiging)
    if (status === 0) O.aan = null;
    else if (status !== null && sessie && O.sessie !== sessie.start && sessie.start >= (O.stekkerTs || 0) && vorig !== undefined && vorig !== 0) O.aan = sessie.autoId;
    if (vorig === 0 && status !== null && status !== 0) O.stekkerTs = nu;
    if (sessie && status !== null) O.sessie = sessie.start;
    if (O.aan && !autos.some(a => a.id === O.aan)) O.aan = null;
    const aan = O.aan || null;
    // Geladen of losgekoppeld: de aankomstmeting telt niet meer. Weet RESS niet welke auto het was, dan vervallen ze allemaal.
    const los = vorig > 0 && status === 0, laadt = Number(w["Ac/Power"]) > LAADT_W && status !== 0, wie = los ? O.vorigAan : aan;
    if (los || laadt) for (const [id, m] of Object.entries(O.metingen)) if (m.start && (!wie || wie === id)) { m.start = null; ververs = true; }
    O.vorigAan = aan;
    for (const [k, n] of Object.entries(O.nieuw)) if (nu - n.ts > 7 * 86400000 || autoVan(k)) delete O.nieuw[k];
    for (const id of Object.keys(O.metingen)) if (!autos.some(a => a.id === id)) delete O.metingen[id];
    // Laadverlies: de laatste meting van het laden, of anders die bij vertrek, is het antwoord op de vraag naar het bereikte percentage
    for (const s of (inst.sessies || []).slice(-5)) {
        const a = autos.find(x => x.id === s.autoId), M = a && O.metingen[a.id] || {}, m = M.laatst;
        if (s.gevraagd || !geldig(a) || a.leren === false || s.vanBron !== "auto") continue;
        if (s.ijk && s.ijk.kwh > 0.5 && s.ijk.soc - s.van >= 20) opdracht.push({ intern: true, payload: { actie: "slimBereikt", start: s.start, waarde: s.ijk.soc, kwh: s.ijk.kwh } });
        // Vertrek telt alleen als de accustand echt steeg (anders laadde er een andere auto) en er na het laden niet gereden is
        else if (m && m.reden === "vertrek" && m.ts > s.stop && m.soc - s.van >= 20 && !(M.aankomst > s.stop && !(m.km !== null && m.km === M.kmAan)) && !((inst.sessies || []).some(x => x.autoId === a.id && x.start > s.start))) opdracht.push({ intern: true, payload: { actie: "slimBereikt", start: s.start, waarde: m.soc } });
    }
    bewaar();
    if (!uitgezet) {
        const a = aan && autos.find(x => x.id === aan), wat = !aan ? null : geldig(a) ? a.dongle : "anders", ctx = context.get("zend") || {};
        if (ctx.wat !== wat || !ctx.ts || nu - ctx.ts >= HERHAAL_MS || ctx.van !== lezer.gemaakt) { mqtt.push({ topic: BASIS + "aangesloten", payload: JSON.stringify(L.bericht(NAAM, "aangesloten", wat)), retain: false, qos: 1 }); ctx.wat = wat; ctx.ts = nu; }
        const lijst = autos.filter(x => geldig(x) && x.type).map(x => ({ auto: x.dongle, type: x.type, accuWh: Number(x.cap) * 1000 })), kort = JSON.stringify(lijst);
        const online = !!(O.lezer && O.lezer.online);
        if (ctx.lijst !== kort || !ctx.lts || nu - ctx.lts >= HERHAAL_MS || (online && !ctx.online) || ctx.van !== lezer.gemaakt) { mqtt.push({ topic: BASIS + "dongles", payload: JSON.stringify(L.bericht(NAAM, "dongles", lijst)), retain: false, qos: 1 }); ctx.lijst = kort; ctx.lts = nu; }
        ctx.online = online; ctx.van = lezer.gemaakt; context.set("zend", ctx);
    }
    node.status({ fill: O.lezer && O.lezer.online ? "green" : "yellow", shape: "dot", text: (O.lezer && O.lezer.online ? "lezer online" : "lezer offline") + (aan ? " · auto bekend" : "") });
    return klaar();
}

// ---- berichten van de ESP32 ----
const soort = String(msg.topic || "").slice(BASIS.length);
let p = msg.payload;
if (typeof p === "string") { if (p.length > 4000) return null; try { p = JSON.parse(p); } catch (e) { p = null; } }
if (!p || typeof p !== "object" || Array.isArray(p)) return null;
if (soort === "lezer") {   // retained, niet ondertekend: alleen om te tonen
    const online = p.online === true; if (!O.lezer || O.lezer.online !== online) { O.lezer = { online, ts: nu }; bewaar(); ververs = true; }
    return klaar();
}
if (msg.retain || !["meting", "aankomst", "identiteit", "details"].includes(soort)) return null;
if (typeof p.id !== "string" || !/^[0-9a-f]{16}$/.test(p.id)) return null;   // zonder id is er ook niets te antwoorden
const antwoord = (ok, code, x) => {
    const pl = JSON.stringify(Object.assign({ v: 1, id: p.id, ok, code: code || null }, x));
    mqtt.push({ topic: BASIS + soort + "/antwoord", payload: pl, retain: false, qos: 1 });
    if (code !== "sleutel") { const g = (context.get("ids") || []).filter(y => nu - y.ts < 3600000).slice(-200); g.push({ k: soort + p.id, ts: nu, pl }); context.set("ids", g); }
    node.status({ fill: ok ? "green" : "yellow", shape: "dot", text: `${new Date(nu).toLocaleTimeString("nl-NL")} ${soort}: ${ok ? "ok" : code}` });
    return klaar();
};
if (!L || !lezer || p.lezer !== NAAM) return antwoord(false, "sleutel");
const deel = { meting: `${p.reden}|${p.soc}`, aankomst: "aankomst", identiteit: p.vinGeheim, details: "details" }[soort];
if (p.v !== 1 || typeof p.auto !== "string" || !/^[0-9a-f]{32}$/.test(p.auto) || L.klopt(NAAM, `1|${p.id}|${p.ts}|${p.lezer}|${p.auto}|${deel}`, p.mac) !== true) return antwoord(false, "sleutel");
const eerder = (context.get("ids") || []).find(x => x.k === soort + p.id);
if (eerder) { mqtt.push({ topic: BASIS + soort + "/antwoord", payload: eerder.pl, retain: false, qos: 1 }); return klaar(); }   // al verwerkt: hetzelfde antwoord, verder niets
if (typeof p.ts !== "number" || !Number.isInteger(p.ts) || Math.abs(nu - p.ts) > MAX_MS) return antwoord(false, "tijd");
if ((global.get("ress_installatie") || {}).nodig) return antwoord(false, "installatie");
const auto = autoVan(p.auto), M = auto ? (O.metingen[auto.id] = O.metingen[auto.id] || {}) : null;

if (soort === "aankomst") {   // laat oudere metingen van deze auto vervallen, ook als RESS uit staat
    if (M) { if (M.start && M.start.ts < p.ts) { M.start = null; opdracht.push({ intern: true, payload: { actie: "slimMeting" } }); } M.aankomst = Math.max(M.aankomst || 0, p.ts); }
    else O.nieuw[p.auto] = Object.assign({}, O.nieuw[p.auto], { ts: nu });
    bewaar(); ververs = true; return antwoord(!!M, M ? null : "onbekend");
}
if (uitgezet) return antwoord(false, "uit");
if (soort === "identiteit") {   // het VIN zelf ziet alleen de toegangsmodule
    const v = L.vinOntvang(NAAM, auto ? auto.id : "d:" + p.auto, p.vinGeheim); if (!v) return antwoord(false, "ongeldig");
    if (!auto) { O.nieuw[p.auto] = Object.assign({}, O.nieuw[p.auto], { ts: nu }); bewaar(); }
    else if (v === "anders") meld("waarschuwing", `De dongle van ${auto.naam} meldt een ander VIN dan in het autoprofiel. Bevestig het nieuwe VIN of controleer de koppeling`);
    ververs = true; return antwoord(!!auto, auto ? null : "onbekend");
}
if (soort === "details") {
    if (!auto) return antwoord(false, "onbekend");
    if (M.details && M.details.ts >= p.ts) return antwoord(true);
    const g = { soc: [0, 100], socFijn: [0, 100], spanning: [0, 1000], stroom: [-1000, 1000], temp: [-60, 100], tempMin: [-60, 100], tempMax: [-60, 100], km: [0, 3e6], v12: [0, 20], soh: [0, 120], capNu: [0, 2000], capNieuw: [0, 2000], celMin: [0, 5000], celMinNr: [0, 1000],
        celMax: [0, 5000], celMaxNr: [0, 1000], cycli: [0, 1e5], volGeladen: [0, 1e6], laadsessies: [0, 1e6], kwhGeladen: [0, 1e7], kwhOntladen: [0, 1e7], foutcodesAantal: [0, 1000] };
    M.details = { ts: p.ts }; for (const k in g) M.details[k] = getal(p[k], g[k][0], g[k][1]);
    M.details.foutcodes = Array.isArray(p.foutcodes) ? p.foutcodes.slice(0, 20).filter(x => x && /^[A-Z0-9-]{3,10}$/.test(String(x.code))).map(x => ({ code: String(x.code), actief: x.actief === true })) : null;
    // p.vin slaan we bewust over: niets ervan bewaren of tonen
    bewaar(); ververs = true; return antwoord(true);
}
// ---- meting ----
if (!["aankomst", "vertrek", "laden", "handmatig"].includes(p.reden) || !Number.isInteger(p.soc) || p.soc < 1 || p.soc > 100) return antwoord(false, "ongeldig");
const m = { soc: p.soc, ts: p.ts, reden: p.reden, socFijn: getal(p.socFijn, 0, 100), km: getal(p.km, 0, 3e6), temp: getal(p.temp, -60, 100), v12: getal(p.v12, 0, 20), spanning: getal(p.spanning, 0, 1000), stroom: getal(p.stroom, -1000, 1000), lpVermogen: getal(p.lpVermogen, 0, 50000), interval: getal(p.interval, 60, 300) };
if (!auto) { O.nieuw[p.auto] = Object.assign({}, O.nieuw[p.auto], { ts: nu, soc: m.soc, km: m.km }); bewaar(); ververs = true; return antwoord(false, "onbekend"); }
if ((M.laatst && M.laatst.ts >= p.ts) || (M.aankomst && M.aankomst > p.ts)) return antwoord(true, null, { gebruikt: false });   // ingehaald door een nieuwer bericht
let gebruikt = true;
if (p.reden === "laden") {
    gebruikt = false;
    if (sessie && sessie.autoId === auto.id && O.aan === auto.id && auto.volgen !== false) {
        const kwh = Number(sessie.gemetenKwh) || 0, vl = Math.min(0.3, Math.max(0, (Number(auto.verlies) || 10) / 100)), ijk = sessie.ijk;
        // Past hij bij de geladen kWh sinds de vorige meting? Zo niet, dan telt hij pas als de volgende meting hem bevestigt. De eerste meting geldt altijd: de aanvang kan geschat zijn.
        const past = (o) => Math.abs(p.soc - (o.soc + (kwh - o.kwh) * (1 - vl) / auto.cap * 100)) <= SPRONG && p.soc >= o.soc - 2;
        if (!ijk || past(ijk) || (sessie.ijkTwijfel && past(sessie.ijkTwijfel))) { sessie.ijk = { soc: p.soc, kwh, ts: p.ts, interval: m.interval }; sessie.ijkTwijfel = null; gebruikt = true; plan = true; }
        else sessie.ijkTwijfel = { soc: p.soc, kwh };
        global.set("ev_sessie", sessie);
    }
} else if ((p.reden === "aankomst" || (p.reden === "handmatig" && status === 0))   // handmatig (testen): alleen zonder auto aan de laadpaal
    && !(sessie && sessie.autoId === auto.id) && !(O.aan === auto.id)) {
    M.start = { soc: m.soc, ts: m.ts }; M.kmAan = m.km; opdracht.push({ intern: true, payload: { actie: "slimMeting" } });
}
if (p.reden === "vertrek" && M.start) { M.start = null; opdracht.push({ intern: true, payload: { actie: "slimMeting" } }); }   // ook na een aankomst: nooit voor Accu bij aanvang
M.laatst = m; bewaar(); ververs = true;
// Op de SD-kaart: elke meting, zonder kenmerk of VIN. kwh = wat de laadpaal deze sessie al gaf, voor het rendement later.
L.meting(Object.assign({ v: 1, auto: auto.id }, m, { kwh: sessie && sessie.autoId === auto.id ? Math.round((Number(sessie.gemetenKwh) || 0) * 1000) / 1000 : null, gebruikt }));
return antwoord(true, null, gebruikt ? null : { gebruikt: false });
