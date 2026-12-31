// Proef: keuzes op de laadpaalpagina worden pas opgeslagen bij Start timer (build 71).   node tools/laadpaal/test.js
const vm = require("vm"), fs = require("fs"), path = require("path"), map = path.join(__dirname, "..", "..", "flows", "aangepast");
const lees = (f) => JSON.parse(fs.readFileSync(path.join(map, f), "utf8")), func = (l, id) => l.find(n => n.id === id).func;
const zeven = lees("7.0 Dashboard Laadpaal.json"), twee = lees("2.0 Prijzen Blokken en Victron Uitsturing.json"), zes = lees("6.0 App-koppeling (MQTT).json");
let fouten = 0; const ok = (naam, goed, extra) => { if (!goed) fouten++; console.log((goed ? "ok   " : "FOUT ") + naam + (goed ? "" : "  " + JSON.stringify(extra))); };
const wereld = (cerbo) => {
    const G = { ress_installatie: { nodig: false }, ev_instellingen: { autos: [{ id: "a", naam: "Auto", cap: 60, verlies: 10 }], gekozen: "a" } }, FL = { lp_portal: "p", lp_ev: { inst: "1", waarden: { SetCurrent: 16, MaxCurrent: 32, Status: 1, Mode: 0 } }, lp_cerbo: { timer: cerbo || {}, heartbeat: Date.now(), savedAt: 1, ack: 0 } }, C = {}, los = [];
    const op = (o) => ({ get: (k) => o[k], set: (k, v) => { o[k] = v; } });
    const draai = (code, msg) => vm.runInNewContext("(function(msg){" + code + "\n})", { global: op(G), flow: op(FL), context: op(C[code.length] = C[code.length] || {}), node: { status() {}, warn() {}, send: (m) => los.push(m) }, setTimeout: () => 0, clearTimeout() {}, Date, JSON, Math, Object, Number, String, Array })(msg);
    const doe = (actie, extra, app) => { const r = draai(func(zeven, "b7a0000000000006"), { payload: Object.assign({ actie, k: "1", scherm: "een" }, extra), app });
        const mqtt = (r[0] || []).map(m => m.topic.includes("evtimer") ? JSON.parse(m.payload).timer : m.topic.split("/").pop()); return { mqtt, bewaar: !!r[3], fout: (FL.lp_antw || {}).fout, app: r[4] && r[4].antwoord }; };
    const toon = () => draai(func(zeven, "b7a0000000000005"), {})[0].payload;
    return { G, FL, doe, toon, draai };
};
const stand = (p) => p.standen.find(s => s.aan).label;
{
    const w = wereld(), stil = (r) => !r.mqtt.length && !r.bewaar;
    ok("begin: Uit", stand(w.toon()) === "Uit");
    ok("Start/stop kiezen slaat niets op", stil(w.doe("stand", { waarde: 1 })) && stand(w.toon()) === "Start/stop", w.toon().standen);
    const voor = w.toon().tijden; ok("tijden wijzigen slaat niets op", stil(w.doe("startPlus")) && stil(w.doe("stopPlus")) && stil(w.doe("stopPlus")));
    const na = w.toon(); ok("de nieuwe tijden en kosten staan er wel", na.tijden.start.tijd !== voor.start.tijd && na.tijden.stop.tijd !== voor.stop.tijd && na.kosten.regel1 !== "-" && na.cerbo.sub === "nog niet opgeslagen", na.tijden);
    ok("ander scherm opent de pagina: concept blijft", (w.doe("paginaOpen", { scherm: "twee" }), stand(w.toon()) === "Start/stop"));
    ok("pagina wisselen: terug naar Uit, niets opgeslagen", stil(w.doe("paginaWeg")) && stand(w.toon()) === "Uit");
    w.doe("stand", { waarde: 1 }); w.doe("startPlus"); const gek = w.toon().tijden.start.tijd, r = w.doe("start"), t = r.mqtt[0];
    ok("Start timer slaat alles in een keer op", t && t.enabled === true && t.mode === 1 && t.plannedStop > t.plannedStart && w.toon().tijden.start.tijd === gek, r);
    ok("gestart: verversen verandert niets", stil(w.doe("paginaOpen")) && w.toon().timerLoopt === true);
    ok("gestart: tijd wijzigen gaat meteen", w.doe("stopPlus").mqtt.length === 1);
    ok("gestart: de stand kan niet wisselen", w.doe("stand", { waarde: 0 }).fout !== null);
    const s = w.doe("stopTimer"); ok("Stop timer gaat meteen, planning blijft staan", s.mqtt[0].enabled === false && stand(w.toon()) === "Start/stop" && !w.toon().timerLoopt, s);
    ok("daarna verversen: Uit", (w.doe("paginaOpen"), stand(w.toon()) === "Uit"));
    ok("wissen: ook op de Cerbo", w.doe("wis").mqtt[0].mode === 0); ok("nog eens wissen: niets te doen", stil(w.doe("wis")));
}
{
    const w = wereld({ enabled: false, mode: 1, plannedStart: Date.now() + 3600000, plannedStop: Date.now() + 7200000 });
    ok("oude niet gestarte planning: Uit", stand(w.toon()) === "Uit");
    const stil = (r) => !r.mqtt.length && !r.bewaar;
    ok("Slim laden en invoer slaan niets op", [["stand", 3], ["slimAanvang", 40], ["slimDoel", 80], ["slimKlaar", "08:15"], ["slimKeuze", "16"]].every(([a, waarde]) => stil(w.doe(a, { waarde }))) && stand(w.toon()) === "Slim laden", w.G.ev_instellingen);
    const bestand = () => JSON.parse(w.draai(func(twee, "37556318669f1f61"), {}).payload).ev_instellingen;
    ok("ook niet als iets anders het bestand bewaart", bestand().slimStand === false && bestand().keuze === "10" && bestand().aanvang === null && bestand().autos.length === 1, bestand());
    ok("RESS rekent wel met de keuzes", w.G.ev_instellingen.keuze === "16" && w.G.ev_instellingen.aanvang === 40);
    ok("pagina wisselen: 10 A, 100%, 07:00, aanvang leeg", (w.doe("paginaWeg"), JSON.stringify([w.G.ev_instellingen.keuze, w.G.ev_instellingen.doel, w.G.ev_instellingen.klaar, w.G.ev_instellingen.aanvang, w.G.ev_instellingen.slimStand, w.G.ev_instellingen.gekozen])) === '["10",100,"07:00",null,false,"a"]', w.G.ev_instellingen);
    w.doe("stand", { waarde: 3 }); w.doe("slimAanvang", { waarde: 40 }); w.doe("slimKeuze", { waarde: "16" }); w.G.ev_plan = { klaarTs: Date.now() + 36000000, doel: 100, berekend: Date.now() + 1000 };
    const r = w.doe("start"); ok("Start timer bewaart de sessie met alle keuzes", r.bewaar && bestand().sessie.keuze === "16" && bestand().sessie.aanvang === 40, r);
    ok("gestart: verversen verandert niets", (w.doe("paginaOpen"), !!w.G.ev_sessie && w.G.ev_instellingen.aanvang === 40));
    ok("gestart: 10 A kiezen gaat meteen en wordt bewaard", w.doe("slimKeuze", { waarde: "10" }).bewaar && w.G.ev_sessie.keuze === "10");
    ok("Stop timer wordt bewaard", w.doe("stopTimer").bewaar && !w.G.ev_sessie);
    ok("autoprofiel wijzigen wordt meteen bewaard", w.doe("slimAuto", { id: "a", naam: "Bus", cap: 70, verlies: 10 }).bewaar);
    const a = { id: 1 }; w.doe("slimKeuze", { waarde: "16" }, a);
    ok("app: standaard zet alles terug", w.doe("standaard", {}, a).app.ok && w.G.ev_instellingen.keuze === "10");
}
{   // uitkomst van herberekenen hoort bij de eigen opdracht
    const w = wereld(), opdr = zes.find(n => n.id === "a0e60000000000c1").func, antw = zes.find(n => n.id === "a0e60000000000a1").func;
    const h = w.draai(opdr, { payload: { cmd: "herbereken", sentAt: 11 } })[2]; w.draai(opdr, { payload: { cmd: "zonnebonus", aan: true, sentAt: 22 } });
    const a = JSON.parse(w.draai(antw, { opdracht: h.opdracht, payload: { ok: true, melding: "klaar" } }).payload), b = JSON.parse(w.draai(antw, { payload: "Opgeslagen" }).payload);
    const wacht = []; const f1 = zes.find(n => n.id === "a0e60000000000f1").func;
    for (const [wat, waarden] of [["opgeslagen", { payload: {} }], ["geweigerd", { payload: { ladenDagAcSetpointW: "x" } }]]) { const r = w.draai(f1, Object.assign({ opdracht: { cmd: "instellingen", sentAt: 33 } }, waarden)); r.slice(2).filter(Boolean).forEach(m => { const u = w.draai(antw, m); if (u) wacht.push(JSON.parse(u.payload)); }); }
    ok("app: instellingen antwoordt met zijn eigen opdracht", wacht.length >= 1 && wacht.every(u => u.cmd === "instellingen" && u.sentAt === 33), wacht);
    const re = w.draai(opdr, { payload: { cmd: "rendement", pct: 80, sentAt: 44 } })[9]; w.draai(opdr, { payload: { cmd: "ververs", sentAt: 55 } }); const ru = JSON.parse(w.draai(antw, re).payload);
    ok("app: rendement antwoordt met zijn eigen opdracht", ru.cmd === "rendement" && ru.sentAt === 44 && ru.ok, ru);
    ok("app: herberekenen antwoordt met zijn eigen opdracht", a.cmd === "herbereken" && a.sentAt === 11 && b.cmd === "zonnebonus" && b.sentAt === 22, [a, b]);
}
{   // build 72: Start timer vlak na een wijziging rekent eerst en start dan met de nieuwe uitkomst
    const w = wereld(), id = "b7a0000000000006", uur = (n) => Date.now() + n * 3600000;
    w.FL.lp_slim = { samenvatting: {}, popup: null }; w.FL.lp_slim_nl = w.FL.lp_slim;
    const plan = (doel, klaarTs, popup) => { w.G.ev_plan = { berekend: Date.now() + 1, doel, klaarTs }; for (const n of ["lp_slim", "lp_slim_nl"]) w.FL[n] = Object.assign({}, w.FL[n], { popup: popup || null }); };
    w.doe("stand", { waarde: 3 }); w.doe("slimAanvang", { waarde: 50 }); w.FL.lp_wijzig = Date.now() - 5; plan(100, uur(5));
    w.FL.lp_wijzig = w.G.ev_plan.berekend + 1;   // daarna nog gewijzigd
    let r = w.draai(func(zeven, id), { payload: { actie: "start", k: "9", scherm: "een" } });
    ok("start na een wijziging wacht op de berekening", !w.G.ev_sessie && r[2] && r[2].topic === "plan" && r[2].daarna && !r[4] && (w.FL.lp_antw || {}).k !== "9", r);
    const nieuw = uur(9); plan(80, nieuw); w.draai(func(zeven, id), r[2].daarna);
    ok("daarna start hij met het nieuwe doel en de nieuwe eindtijd", w.G.ev_sessie && w.G.ev_sessie.doel === 80 && w.G.ev_sessie.klaarTs === nieuw && w.FL.lp_antw.k === "9" && !w.FL.lp_antw.fout, w.G.ev_sessie);
    w.G.ev_sessie = null; w.G.ev_instellingen.slimStand = true; w.G.ev_instellingen.aanvang = 50;
    w.FL.lp_wijzig = 0; plan(100, uur(1), { titel: "Te weinig tijd", tekst: "x", tochPct: 61 });
    ok("dashboard: past het niet, dan eerst de keuze", (w.doe("start"), !w.G.ev_sessie && w.FL.lp_antw.code === "tekort"), w.FL.lp_antw);
    ok("app: idem", w.doe("start", {}, { id: 1 }).app.code === "tekort" && !w.G.ev_sessie);
    w.doe("start", { tochTot: 99 }); ok("toch starten: het percentage van dit moment", w.G.ev_sessie && w.G.ev_sessie.tochTot === 61, w.G.ev_sessie);
}
{   // build 76: na afloop terug naar Uit; na Stop timer blijft de stand staan om iets te wijzigen
    const nu = Date.now(), oud = { enabled: true, mode: 1, plannedStart: nu - 9e6, plannedStop: nu - 6e6, actualStart: nu - 9e6, actualStop: nu - 6e6 };
    const w = wereld(Object.assign({}, oud, { mode: 0 })); ok("Start/stop is klaar: Uit", stand(w.toon()) === "Uit");
    const start = () => { const w = wereld(Object.assign({}, oud)); w.doe("stand", { waarde: 3 }); Object.assign(w.G.ev_instellingen, { aanvang: 40 }); w.FL.lp_wijzig = 0; w.G.ev_plan = { berekend: Date.now() + 1, klaarTs: nu + 9e6, doel: 80 }; w.FL.lp_slim = { samenvatting: {}, autos: [{ id: "a" }] }; w.r = w.doe("start"); return w; };
    let s = start(); ok("Slim laden gestart, de oude afgelopen timer is opgeruimd", s.G.ev_sessie && s.r.mqtt.length === 1 && s.r.mqtt[0].enabled === false && s.r.mqtt[0].mode === 0, s.r);
    s.G.ev_sessie = null; s.G.ev_instellingen.slimStand = false; ok("Slim laden klaar: Uit, niet de oude Start/stop", stand(s.toon()) === "Uit" && s.toon().slimStand === false, s.toon().standen);
    s = start(); s.doe("stopTimer"); ok("zelf Stop timer: Slim laden blijft open", stand(s.toon()) === "Slim laden" && !s.G.ev_sessie); s.doe("paginaWeg"); ok("daarna pagina wisselen: Uit", stand(s.toon()) === "Uit", s.toon().standen);
}
{   // build 73: het blok Slim laden staat er net zo als in de app
    const w = wereld(), hulp = () => w.toon().rekenhulp; w.FL.lp_slim = { autos: [{ id: "a" }] };
    ok("Uit en Stop: geen auto en doel", !hulp() && (w.doe("stand", { waarde: 2 }), !hulp()));
    ok("Start/stop: auto en doel tot Start timer", (w.doe("stand", { waarde: 1 }), hulp()) && (w.doe("start"), !hulp()));
    ok("na Stop timer weer wel", (w.doe("stopTimer"), hulp())); w.FL.lp_slim = { autos: [] }; ok("zonder auto niet", !hulp());
    w.FL.lp_slim = { autos: [{ id: "a" }] }; ok("Slim laden: het volledige blok", (w.doe("stand", { waarde: 3 }), !hulp() && w.toon().slimStand));
    const losse = /losse flow/, m = () => w.toon().meldingen.some(x => losse.test(x.tekst)); ok("losse flow: melding zolang hij draait", !m() && (w.G.lp_losse_flow = Date.now() - 20000, m()) && (w.G.lp_losse_flow = Date.now() - 100000, !m()));
}
console.log(fouten ? fouten + " fout" : "alles goed"); process.exit(fouten ? 1 : 0);
