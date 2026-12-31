// Proeven van de laadtimer (build 73) met een nagebootste broker en een verzonnen klok.   node tools/laadtimer/test.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(path.join(__dirname, "laadtimer.js"), "utf8");
let fouten = 0; const ok = (naam, goed, extra) => { if (!goed) fouten++; console.log((goed ? "ok   " : "FOUT ") + naam + (goed ? "" : "  " + JSON.stringify(extra))); };
const T0 = 1800000000000, M = 60000;
// oud: draait de losse flow ook? bewaard: wat er retained op /state staat
const wereld = ({ bewaard = null, status = 1, mode = 1, ress = true, inst = "40" } = {}) => {
    const w = { nu: T0, FL: { lp_ev: { inst, waarden: { Status: status, Mode: mode } }, lp_portal: "p1" }, G: { ress_hoofdschakelaar: { aan: ress } }, los: [], bewaard, klok: [] };
    const op = (o) => ({ get: (k) => o[k], set: (k, v) => { o[k] = v; } });
    class Datum extends Date { static now() { return w.nu; } }
    const f = vm.runInNewContext("(function(msg){" + code + "\n})", { global: op(w.G), flow: { get: (k) => w.FL[k], set: (k, v) => { w.FL[k] = v; } }, node: { status: (s) => { w.stand = s.text; }, send: (m) => w.uit(m) }, setTimeout: (g, ms) => w.klok.push([w.nu + ms, g]), Date: Datum, JSON, Number, String, Object });
    w.uit = (m) => { const H = w.G.ress_hoofdschakelaar; if (!(H && H.aan) && !m.loslaten) { w.dicht = (w.dicht || 0) + 1; return; }   // de poort voor de uitgang
        if (m.topic === "robosoft/evtimer/state") { w.bewaard = JSON.parse(m.payload); w.laatst = w.nu; f({ topic: m.topic, payload: JSON.parse(m.payload), retain: false }); } else w.los.push([m.topic.split("/").slice(3).join("/"), JSON.parse(m.payload).value, w.nu - T0]); };
    w.f = f;
    w.start = () => { delete w.FL.lp_tm; f({ topic: "N/p1/system/0/Serial", payload: { value: "p1" } }); if (w.bewaard) f({ topic: "robosoft/evtimer/state", payload: w.bewaard, retain: true }); };
    w.door = (sec, oud) => { for (let s = 0; s < sec; s += 5) { w.nu += 5000; w.klok = w.klok.filter(([t, g]) => t > w.nu || (g(), false)); if (oud && (w.nu - T0) % 30000 === 10000) f({ topic: "robosoft/evtimer/state", payload: oud(w), retain: false }); if ((w.nu - T0) % 30000 === 5000) f({ topic: "tick" }); } };
    w.zet = (timer, extra) => f({ topic: "robosoft/evtimer/set", payload: Object.assign({ portal: "P1", sentAt: w.nu, timer }, extra) });
    w.timer = () => (w.bewaard || {}).timer || {};
    w.start();
    return w;
};
const plan = (van, tot, extra) => Object.assign({ enabled: true, mode: 1, stopOnly: false, plannedStart: T0 + van * M, plannedStop: T0 + tot * M, keepDuration: true, startAttempts: 0, stopAttempts: 0 }, extra);
const schakel = (w) => w.los.filter(x => x[0].endsWith("StartStop"));
{
    const w = wereld(); w.door(60);
    ok("nieuwe installatie: levensteken met van ress", w.bewaard && w.bewaard.van === "ress" && w.timer().enabled === false, w.bewaard);
    w.zet(plan(10, 70)); ok("planning: meteen bevestigd", w.bewaard.ack === w.nu && w.timer().enabled === true);
    w.door(11 * 60); ok("start op tijd, eerst op Handmatig", schakel(w).length === 1 && w.los[0][0].endsWith("Mode") && w.los[0][1] === 0 && schakel(w)[0][1] === 1 && Math.abs(schakel(w)[0][2] - 10 * M) < 60000, w.los);
    w.door(60 * 60); const s = schakel(w); ok("na afloop staat de laadpaal op Uit (build 76)", w.timer().mode === 0 && w.timer().actualStop > 0, w.timer()); ok("stopt op tijd", s.length === 2 && s[1][1] === 0 && Math.abs(s[1][2] - 70 * M) < 60000 && w.timer().actualStop, s);
}
{
    const w = wereld({ status: 0 }); w.door(20); w.zet(plan(5, 65)); w.door(10 * 60);
    ok("auto niet aangesloten: wacht", !schakel(w).length && w.timer().waitingForCar === true, w.timer());
    w.FL.lp_ev.waarden.Status = 1; w.door(6 * 60); const st = schakel(w)[0]; ok("start zodra de auto er is", st && st[1] === 1);
    w.door(60 * 60); ok("de stoptijd schuift mee", schakel(w)[1] && schakel(w)[1][2] - st[2] > 58 * M, w.los);
}
{   // herstart tijdens het laden
    const w = wereld({ bewaard: { timer: plan(-30, 30, { actualStart: T0 - 30 * M }), heartbeat: T0 - 20000, savedAt: 5, ack: 9, portal: "p1", van: "ress" } }); w.door(31 * 60);
    ok("herstart: lopende timer gaat door en stopt op tijd", schakel(w).length === 1 && schakel(w)[0][1] === 0 && w.bewaard.ack === 9, w.los);
}
{   // overname van de losse flow
    const oud = { timer: plan(-30, 30, { actualStart: T0 - 30 * M }), heartbeat: T0 - 10000, savedAt: 5, ack: 9, portal: "p1" }, w = wereld({ bewaard: oud });
    w.door(60); ok("overname: eerst 75 s luisteren, niets overschrijven", w.bewaard === oud);
    w.door(60); ok("daarna neemt RESS over met dezelfde timer", w.bewaard.van === "ress" && w.timer().actualStart === T0 - 30 * M && !w.los.length);
    w.door(30 * 60); ok("en stopt op tijd", schakel(w).length === 1 && schakel(w)[0][1] === 0, w.los);
}
{   // de losse flow draait nog
    const w = wereld(), t = plan(5, 20), oud = (x) => ({ timer: x.oudT || t, heartbeat: x.nu, savedAt: 1, ack: x.oudAck || 1, portal: "p1" });
    w.door(30 * 60, oud); ok("losse flow draait nog: RESS stuurt en meldt niets", !w.los.length && !w.bewaard && w.G.lp_losse_flow > T0 && /losse flow/.test(w.stand), [w.los, w.stand]);
    w.zet(plan(40, 100)); ok("planning tijdens de losse flow: niet dubbel", !w.los.length && !w.bewaard);
    w.oudT = plan(40, 100); w.oudAck = w.nu; w.door(60, oud); w.door(120); ok("losse flow weg: RESS neemt over", w.bewaard && w.bewaard.van === "ress" && w.timer().plannedStart === T0 + 40 * M);
    w.door(12 * 60); ok("en start een keer", schakel(w).length === 1 && schakel(w)[0][1] === 1, w.los);
    const n = w.los.length; w.door(90 * 60, () => ({ timer: w.timer(), heartbeat: w.nu, savedAt: 1, ack: 1, portal: "p1" })); ok("komt de losse flow terug, dan doet RESS weer een stap terug", w.los.length === n, w.los);
}
{   // planning kwijt tussen losse flow en overname
    const w = wereld(); w.door(30, (x) => ({ timer: { enabled: false }, heartbeat: x.nu, savedAt: 1, ack: 1, portal: "p1" })); w.zet(plan(10, 40)); w.door(120);
    ok("planning vlak voor de overname gaat niet verloren", w.timer().enabled === true && w.bewaard.ack > T0, w.bewaard);
}
{   // RESS uit
    const w = wereld(); w.door(20); w.zet(plan(5, 20)); w.door(6 * 60); w.G.ress_hoofdschakelaar = { aan: false }; w.door(20 * 60);
    ok("RESS uit tijdens laden: stoppen gaat door", schakel(w).length === 2 && schakel(w)[1][1] === 0 && !w.dicht, w.los);
    const v = wereld({ ress: false }); v.door(20); v.zet(plan(2, 20)); v.door(300); ok("RESS uit: niet starten, met reden", !v.los.length && v.timer().startSkipped && /RESS staat uit/.test(v.timer().lastError) && v.bewaard.heartbeat > T0, v.timer());
    const o = wereld(); o.G.ress_hoofdschakelaar = undefined; o.door(20); o.zet(plan(1, 20)); o.door(120); ok("stand nog onbekend: nog niet starten", !o.los.length && o.timer().actualStart == null, o.timer()); o.G.ress_hoofdschakelaar = { aan: true }; o.door(60); ok("daarna wel", schakel(o).length === 1);
}
{
    const w = wereld({ inst: null }); w.door(20); w.zet(plan(1, 20)); w.door(180); ok("geen laadpaal: reden en opnieuw proberen", !w.los.length && w.timer().lastError === "laadpaal niet gevonden" && w.timer().nextRetry > w.nu, w.timer());
    const s = wereld(); s.door(20); s.zet(plan(0, 10, { mode: 2, stopOnly: true })); s.door(12 * 60); ok("alleen Stop: alleen een stop", schakel(s).length === 1 && schakel(s)[0][1] === 0, s.los);
    const u = wereld(); u.door(20); u.zet(plan(5, 20)); u.door(60); u.zet(Object.assign(plan(5, 20), { enabled: false })); u.door(600); ok("uitgezet: niets", !u.los.length);
}
{   // build 75: klaar bij geen vermogen, en doorladen om te balanceren
    const EV = (doel, aanvang = 40) => ({ autos: [{ id: "a", cap: 10, verlies: 10 }], gekozen: "a", aanvang, doel });   // van 40 naar 100%: 6,67 kWh
    const auto = (w, kw, min) => { for (let m = 0; m < min; m += 0.5) { const v = w.FL.lp_ev.waarden, aan = (schakel(w).at(-1) || [0, 0])[1] === 1 || w.stopStand, P = aan ? kw : 0; Object.assign(v, { Status: aan ? 2 : 1, "Ac/Power": P * 1000, "Session/Energy": (v["Session/Energy"] || 0) + P / 120 }); w.door(30); } };
    const start = (ev, max) => { const w = wereld(); w.G.ev_instellingen = ev; w.G.victron_blok_instellingen = max === undefined ? {} : { evDoorladenMin: max }; w.door(20); w.zet(plan(1, 61)); w.door(120); w.klaarMin = () => (schakel(w).at(-1)[1] === 0 ? schakel(w).at(-1)[2] / M : null); return w; };
    let w = start(EV(100)); auto(w, 7, 58); w.G.ev_instellingen.aanvang = null; auto(w, 0.8, 30);
    ok("doel 100%: laadt door na de stoptijd, en meldt dat", w.klaarMin() === null && w.bewaard.doorladen && w.G.ev_doorladen && /laadt door/.test(w.stand), [w.klaarMin(), w.bewaard]);
    auto(w, 0.8, 60); ok("hoogstens 60 minuten", Math.abs(w.klaarMin() - 121) < 2.5 && w.FL.lp_slot.einde === "doorladen" && !w.bewaard.doorladen && !w.G.ev_doorladen, w.klaarMin());
    w = start(EV(100)); auto(w, 7, 58); auto(w, 0.8, 10); auto(w, 0, 8); ok("auto vol tijdens doorladen: na 5 minuten klaar", w.klaarMin() > 70 && w.klaarMin() < 78 && w.FL.lp_slot.einde === "vol", w.klaarMin());
    // build 76: de laadpaal meldt tijdens het doorladen Geladen (3), terwijl de auto nog af en toe stroom vraagt
    const geladen = (w, kw, min) => { for (let m = 0; m < min; m += 0.5) { const v = w.FL.lp_ev.waarden, aan = (schakel(w).at(-1) || [0, 0])[1] === 1, P = aan ? kw : 0; Object.assign(v, { Status: aan ? 3 : 1, "Ac/Power": P * 1000, "Session/Energy": (v["Session/Energy"] || 0) + P / 120 }); w.door(30); } };
    w = start(EV(100)); auto(w, 7, 58); auto(w, 0.8, 20); geladen(w, 0, 3); ok("Geladen tijdens doorladen, 3 minuten geen stroom: niet stoppen", w.klaarMin() === null && !!w.bewaard.doorladen, w.klaarMin());
    auto(w, 0.8, 10); ok("auto vraagt weer stroom: laadt door", w.klaarMin() === null, w.klaarMin()); auto(w, 0.8, 60); ok("dan pas na de hoogste duur klaar", Math.abs(w.klaarMin() - 121) < 2.5 && w.FL.lp_slot.einde === "doorladen", w.klaarMin());
    w = start(EV(100)); auto(w, 7, 58); auto(w, 0.8, 20); const g0 = w.nu / M; geladen(w, 0, 10); ok("Geladen en 5 minuten geen stroom: klaar, met de goede reden", w.FL.lp_slot && w.FL.lp_slot.einde === "vol" && w.klaarMin() > 80, [w.klaarMin(), w.FL.lp_slot]);
    w = start(EV(100)); auto(w, 7, 58); geladen(w, 0, 2); auto(w, 0.8, 10); ok("Geladen precies op de stoptijd: toch doorladen", w.klaarMin() === null && !!w.bewaard.doorladen, w.klaarMin());
    w = start(EV(100)); auto(w, 7, 70); w.FL.lp_ev.waarden.Status = 0; w.FL.lp_ev.waarden["Ac/Power"] = 0; w.door(60); ok("stekker eruit tijdens doorladen: klaar", w.klaarMin() !== null, w.klaarMin());
    w = start(EV(80)); auto(w, 7, 80); ok("doel 80%: stopt op de stoptijd", w.klaarMin() < 62.5, w.klaarMin());
    w = start(EV(100, null)); auto(w, 7, 80); ok("zonder Accu bij aanvang: stopt op de stoptijd", w.klaarMin() < 62.5 && w.FL.lp_slot.einde === "tijd", w.klaarMin());
    w = start(EV(100)); auto(w, 3, 80); ok("nog lang niet vol op de stoptijd: stopt", w.klaarMin() < 62.5, w.klaarMin());
    // build 76: balanceren op 6 A, daarna de ingestelde laadstroom terug
    const amps = (w) => w.los.filter(x => x[0].endsWith("SetCurrent")).map(x => [x[1], x[2] / M]), volg = (w, kw, min) => { for (let m = 0; m < min; m += 0.5) { const a = amps(w).at(-1); if (a && w.volgt !== false) w.FL.lp_ev.waarden.SetCurrent = a[0]; auto(w, kw, 0.5); } };
    const metA = (max) => { const w = start(EV(100), max); w.FL.lp_ev.waarden.SetCurrent = 16; return w; };
    w = metA(); volg(w, 7, 58); ok("tot het doel: laadstroom blijft", !amps(w).length, amps(w)); volg(w, 0.8, 10); ok("balanceren: naar 6 A", amps(w).length === 1 && amps(w)[0][0] === 6 && w.bewaard.doorladen.stroomTerug === 16, amps(w));
    volg(w, 0.8, 60); ok("daarna de laadstroom terug, na het uitzetten", amps(w).length === 2 && amps(w)[1][0] === 16 && amps(w)[1][1] > w.klaarMin(), [amps(w), w.klaarMin()]);
    w = metA(); volg(w, 7, 58); volg(w, 0.8, 10); w.start(); volg(w, 0.8, 70); ok("ook na een herstart tijdens het balanceren", amps(w).at(-1)[0] === 16 && amps(w).filter(x => x[0] === 16).length === 1, amps(w));
    w = metA(); volg(w, 7, 58); volg(w, 0.8, 10); w.volgt = false; w.FL.lp_ev.waarden.SetCurrent = 10; volg(w, 0.8, 70); ok("zelf tussendoor 10 A gekozen: RESS blijft eraf", amps(w).length === 1, amps(w));
    w = metA(); volg(w, 7, 58); volg(w, 0.8, 10); w.G.ress_hoofdschakelaar = { aan: false }; volg(w, 0.8, 3); ok("RESS uit tijdens het balanceren: uit en laadstroom terug", w.klaarMin() !== null && amps(w).at(-1)[0] === 16, [amps(w), w.klaarMin()]);
    w = start(EV(100), 0); auto(w, 7, 80); ok("doorladen op 0: stopt op de stoptijd", w.klaarMin() < 62.5, w.klaarMin());
    w = start(EV(80)); auto(w, 7, 20); auto(w, 0, 10); ok("auto eerder vol: niet wachten op de stoptijd", w.klaarMin() < 30 && w.timer().actualStop, w.klaarMin());
    w = start(EV(100)); auto(w, 7, 62); w.G.ress_hoofdschakelaar = { aan: false }; auto(w, 7, 2); ok("RESS uit tijdens doorladen: stopt meteen", w.klaarMin() < 66, w.klaarMin());
    w = start(EV(100)); auto(w, 7, 70); w.start(); w.door(60); ok("herstart tijdens doorladen: gaat door met dezelfde eindtijd", w.bewaard.doorladen && Math.abs(w.bewaard.doorladen.sinds - (T0 + 61 * M)) < 90000 && w.klaarMin() === null, w.bewaard);
    w = wereld(); w.door(20); w.FL.lp_direct = { ts: 1 }; w.stopStand = true; auto(w, 7, 20); auto(w, 0, 6); ok("Start laden op het dashboard: klaar als de auto niets meer vraagt", (schakel(w)[0] || [0, 1, 9e9])[2] < 28 * M && !w.FL.lp_direct, w.los);
    w = wereld(); w.door(20); w.stopStand = true; auto(w, 7, 20); auto(w, 0, 10); ok("laden zonder RESS gestart: RESS blijft eraf", !schakel(w).length, w.los);
}
console.log(fouten ? fouten + " fout" : "alles goed"); process.exit(fouten ? 1 : 0);
