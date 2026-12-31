// Laadtimer (build 73, gemaakt met tools/laadtimer/bouw.py): voert de planning van het dashboard en de app uit en bedient de laadpaal op tijd.
// Dit was tot build 72 de losse flow "Victron custom laadplanner"; de berichten robosoft/evtimer/set en /state zijn gelijk gebleven. Nieuw: van "ress".
// Alleen de stand op de broker (retained) overleeft een herstart. Daarom eerst lezen, dan pas sturen of publiceren.
// Draait de losse flow nog (een nieuw bericht op /state zonder van "ress"), dan doet deze groep niets, tot het 75 s stil is.
// Build 75: vraagt de auto na echt geladen te hebben 5 minuten vrijwel geen vermogen meer, dan is hij klaar en gaat het laden uit (ook na Start laden op het dashboard).
// Op de stoptijd laadt hij door om de cellen te balanceren als "Accu bij aanvang" was ingevuld, het doel 100% is en de berekende kWh er vrijwel in zitten; hoogstens evDoorladenMin minuten.
// Staat RESS uit: starten nooit, een lopende sessie stoppen en de stand melden wel (msg.loslaten).
const GELADEN_W = 500, NIETS_W = 100, VOL_MS = 300000;
const RETRY_MS = 5 * 60000, MARGE = 30000, STIL_MS = 75000, LEES_MS = 10000;
const now = Date.now(), topic = String(msg.topic || "");
const obj = (p) => { if (p && typeof p === "object") return p; try { return JSON.parse(String(p)); } catch (e) { return null; } };
const uur = (ts) => new Date(ts).toLocaleTimeString("nl-NL", { timeZone: global.get("ess_tijdzone") || "Europe/Amsterdam", hour: "2-digit", minute: "2-digit" });
const st = flow.get("lp_tm") || { timer: null, savedAt: 0, ack: 0, gelezen: false, begin: 0, ander: 0, wacht: null };
const bewaar = () => flow.set("lp_tm", st);
const ev = flow.get("lp_ev") || {}, w = ev.waarden || {};
if (!st.portal && flow.get("lp_portal")) st.portal = flow.get("lp_portal");

const startKlaar = (t) => t.stopOnly || t.actualStart != null;
const klaar = (t) => t.actualStop != null || !!t.startSkipped;
const stopTijd = (t) => (!t.stopOnly && t.keepDuration && t.actualStart != null && t.actualStart > t.plannedStart) ? t.actualStart + Math.max(0, t.plannedStop - t.plannedStart) : t.plannedStop;
const meldStand = () => node.send({ topic: "robosoft/evtimer/state", retain: true, qos: 1, loslaten: true,
    payload: JSON.stringify({ timer: st.timer || { enabled: false }, heartbeat: now, savedAt: st.savedAt, ack: st.ack, portal: st.portal || "", van: "ress", doel: st.doel || null, doorladen: st.door ? { sinds: st.door, tot: st.door + doorMax() * 60000, stroomTerug: st.a0 || null } : null }) });
const schrijf = (pad, value, loslaten) => node.send(Object.assign({ topic: `W/${st.portal}/evcharger/${ev.inst}/${pad}`, retain: false, qos: 0, payload: JSON.stringify({ value }) }, loslaten ? { loslaten: true } : {}));
const getal = (x) => (x === null || x === undefined || x === "" || !Number.isFinite(Number(x))) ? null : Number(x);
const doorMax = () => Math.min(240, Math.max(0, getal((global.get("victron_blok_instellingen") || {}).evDoorladenMin) ?? 60));
// Het doel hoort bij de start van de timer: auto, accu bij aanvang en "Laden tot" zoals ze dan zijn ingevuld
const leesDoel = () => {
    const I = global.get("ev_instellingen") || {}, auto = (I.autos || []).find(a => a.id === I.gekozen), av = getal(I.aanvang);
    if (!auto || av === null) return null;
    const pct = av >= 75 ? 100 : Math.min(100, Math.max(av + 25, getal(I.doel) ?? 100));
    return { pct, kwh: Math.round(auto.cap * (pct - av) / (1 - Math.min(0.3, Math.max(0, (getal(auto.verlies) ?? 10) / 100)))) / 100 };
};
const loopt = (t) => !!(t && t.enabled && t.actualStop == null && !t.startSkipped);
const neem = (p) => {
    if (!loopt(st.timer) && loopt(p.timer)) Object.assign(st, { doel: leesDoel(), geladen: false, stil: null, door: null, kwh0: 0 });
    if (!loopt(p.timer)) Object.assign(st, { door: null, stil: null });
    st.timer = p.timer; st.ack = Number(p.sentAt) || 0; st.savedAt = now; if (p.portal) st.portal = String(p.portal).toLowerCase(); };

if (topic.startsWith("N/")) {   // alleen het portal-ID: vanaf nu is er verbinding met de broker
    if (!st.begin) st.begin = now;
    bewaar();
    return null;
}
if (topic === "robosoft/evtimer/state") {
    const p = obj(msg.payload);
    if (!st.begin) st.begin = now;
    if (!p || !p.timer) { bewaar(); return null; }
    if (p.van === "ress") {
        // Na een herstart de eigen laatste stand; daarna is dit het eigen bericht dat terugkomt
        if (msg.retain && !st.gelezen) Object.assign(st, { timer: p.timer, savedAt: Number(p.savedAt) || 0, ack: Number(p.ack) || 0, portal: st.portal || p.portal, gelezen: true, doel: p.doel || null, door: p.doorladen ? Number(p.doorladen.sinds) || null : null, a0: p.doorladen ? Number(p.doorladen.stroomTerug) || null : null });
        bewaar();
        return null;
    }
    // Stand van de losse flow: overnemen, zodat een lopende timer straks gewoon doorgaat
    Object.assign(st, { timer: p.timer, savedAt: Number(p.savedAt) || 0, ack: Number(p.ack) || 0, portal: st.portal || p.portal, gelezen: true });
    if (!msg.retain || !st.ander) st.ander = now;   // de bewaarde stand van de losse flow: 75 s luisteren of hij nog draait
    if (!msg.retain) { st.live = true; global.set("lp_losse_flow", now); }
    bewaar();
    return null;
}
if (!st.gelezen && st.begin && now - st.begin > LEES_MS) st.gelezen = true;   // er staat niets op de broker: nieuwe installatie
const opzij = !st.gelezen || (st.ander && now - st.ander < STIL_MS);

if (topic === "robosoft/evtimer/set") {
    const p = obj(msg.payload);
    if (!p || !p.timer) return null;
    if (opzij) { st.wacht = p; bewaar(); return null; }   // de losse flow voert hem uit; is die er niet meer, dan straks alsnog
    neem(p);
    node.status({ fill: "green", shape: "dot", text: "planning ontvangen " + uur(now) });
} else if (topic !== "tick") return null;

if (opzij) {
    node.status(st.live && st.ander && now - st.ander < STIL_MS ? { fill: "yellow", shape: "ring", text: "de losse flow Victron custom laadplanner draait nog: deze groep doet niets" }
        : { fill: "grey", shape: "ring", text: "leest de laatste stand" });
    bewaar();
    return null;
}
st.live = false;
if (st.wacht) { if ((Number(st.wacht.sentAt) || 0) > st.ack) neem(st.wacht); st.wacht = null; }

// ---- vermogen volgen (build 75) ----
const evW = Math.max(0, getal(w["Ac/Power"]) || 0), status = getal(w.Status), direct = flow.get("lp_direct") || null;
const T = st.timer, bezig = loopt(T) && (T.stopOnly ? status === 2 || status === 3 : T.actualStart != null);
if (status === 0) { st.geladen = false; st.stil = null; if (direct) flow.set("lp_direct", null); }
if ((bezig || direct) && evW > GELADEN_W) st.geladen = true;
if (!bezig && !direct) { st.geladen = false; st.stil = null; }
st.stil = st.geladen && evW < NIETS_W ? st.stil || now : null;
const vol = !!st.stil && now - st.stil >= VOL_MS;
if (direct && !loopt(T) && !global.get("ev_sessie") && vol && st.portal && ev.inst != null) {   // Start laden op het dashboard: ook klaar als de auto niets meer vraagt
    schrijf("StartStop", 0, true);
    flow.set("lp_direct", null); flow.set("lp_slot", { ts: now, einde: "vol", kwh: getal(w["Session/Energy"]) });
    Object.assign(st, { geladen: false, stil: null });
}
const t = st.timer, RESS = global.get("ress_hoofdschakelaar");
if (t && t.enabled && !klaar(t) && st.portal) {
    const aanDeBeurt = t.nextRetry ? now >= t.nextRetry : now >= (startKlaar(t) ? stopTijd(t) : t.plannedStart) - MARGE;
    if (!startKlaar(t) && RESS && RESS.aan === false) {
        Object.assign(t, { startSkipped: true, nextRetry: null, waitingForCar: false, lastError: "Niet gestart: RESS staat uit. Zet RESS aan en start de timer opnieuw." });
    } else if (aanDeBeurt && !startKlaar(t)) {
        if (!t.keepDuration && now >= t.plannedStop) {
            Object.assign(t, { startSkipped: true, nextRetry: null, lastError: t.waitingForCar ? "De auto was niet aangesloten vóór de stoptijd." : "Starten lukte niet vóór de stoptijd." });
        } else if (!RESS) {
            // vlak na een herstart: de stand van de hoofdschakelaar is nog niet gelezen; de volgende ronde opnieuw
        } else if (ev.inst == null) {
            Object.assign(t, { startAttempts: (t.startAttempts || 0) + 1, nextRetry: now + RETRY_MS, lastError: "laadpaal niet gevonden", waitingForCar: false });
        } else if (Number(w.Status) === 0 && w.Status !== null && w.Status !== undefined) {
            Object.assign(t, { waitingForCar: true, nextRetry: now + RETRY_MS, lastError: null });   // auto niet aangesloten: elke 5 minuten kijken
        } else {
            if (Number(w.Mode) !== 0) schrijf("Mode", 0);   // eerst Handmatig
            setTimeout(() => schrijf("StartStop", 1), 1000);
            st.kwh0 = getal(w["Session/Energy"]) || 0;   // wat er eerder deze aansluiting al geladen was telt niet mee
            Object.assign(t, { actualStart: now, startAttempts: (t.startAttempts || 0) + 1, nextRetry: null, lastError: null, waitingForCar: false });
        }
    } else if (startKlaar(t) && (aanDeBeurt || vol)) {
        const e = getal(w["Session/Energy"]), gemeten = e !== null && Number(st.kwh0) > 0 && e >= st.kwh0 ? e - st.kwh0 : e, d = st.doel, max = doorMax();
        // Geladen (3) zegt niets over het balanceren: alleen 5 minuten geen stroom, de hoogste duur of de stekker eruit is het einde (build 76)
        const kan = st.door ? status !== 0 : status === 2 || (status === 3 && st.geladen);
        const mag = !vol && !(RESS && RESS.aan === false) && d && d.pct >= 100 && max > 0 && kan && gemeten !== null && gemeten >= 0.95 * d.kwh;
        if (mag && !st.door) Object.assign(st, { door: now, a0: getal(w.SetCurrent), laag: false });
        if (mag && now - st.door < max * 60000) { /* doorladen om de cellen te balanceren */ }
        else if (ev.inst == null) Object.assign(t, { stopAttempts: (t.stopAttempts || 0) + 1, nextRetry: now + RETRY_MS, lastError: "laadpaal niet gevonden" });
        else {
            schrijf("StartStop", 0, true);
            flow.set("lp_slot", { ts: now, einde: vol ? "vol" : st.door ? "doorladen" : "tijd", kwh: gemeten });
            Object.assign(st, { door: null, stil: null, geladen: false });
            Object.assign(t, { mode: 0, actualStop: now, stopAttempts: (t.stopAttempts || 0) + 1, nextRetry: null, lastError: null });   // mode 0: de laadpaal staat daarna weer op Uit (build 76)
        }
    }
}
if (!loopt(t) || (st.door && now < stopTijd(t) - MARGE)) st.door = null;   // klaar, of de stoptijd is verlengd
// Balanceren op de laagste stroom (build 76), daarna de ingestelde laadstroom terug. Kies je tussendoor zelf een andere stroom, dan blijft die staan.
if (st.portal && ev.inst != null) {
    const A = getal(w.SetCurrent);
    if (st.door) { st.doorUit = null; if (!st.laag) { if (A === 6) st.laag = true; else if (now - st.door < 60000) schrijf("SetCurrent", 6); else st.laag = true; } }
    else if (st.a0) {
        st.doorUit = st.doorUit || now;
        if (now - st.doorUit >= 10000) { if (A === 6 && st.a0 !== 6) schrijf("SetCurrent", st.a0, true); Object.assign(st, { a0: null, laag: false, doorUit: null }); }
    }
}
if (!global.get("ev_sessie")) global.set("ev_doorladen", st.door ? { ts: now, sinds: st.door, tot: st.door + doorMax() * 60000 } : null);
const tekst = st.door ? "laadt door, hoogstens tot " + uur(st.door + doorMax() * 60000) : !t ? (st.portal ? "wacht op planning" : "wacht op planning (portal-ID nog onbekend)") : !t.enabled ? "uit" : t.startSkipped ? "niet gestart" : t.actualStop != null ? "klaar"
    : t.waitingForCar ? "wacht op auto" : !startKlaar(t) ? "start " + uur(t.plannedStart) : "stopt " + uur(stopTijd(t));
node.status({ fill: t && t.enabled ? "yellow" : "grey", shape: "dot", text: tekst });
bewaar();
meldStand();
return null;
