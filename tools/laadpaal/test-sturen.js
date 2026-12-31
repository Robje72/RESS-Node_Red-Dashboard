// Proeven van Slim laden: laadpaal sturen (build 75): wanneer is de auto klaar, komt hij op gang, doorladen en de aansluitlimiet.   node tools/laadpaal/test-sturen.js
const fs = require("fs"), path = require("path"), Q = 9e5, T0 = 1800000000000;   // T0 valt op een heel kwartier
const code = JSON.parse(fs.readFileSync(path.join(__dirname, "../../flows/aangepast/7.0 Dashboard Laadpaal.json"), "utf8")).find(n => n.id === "b7a0000000000012").func;
let fouten = 0; const ok = (n, g, x) => { if (!g) fouten++; console.log((g ? "ok   " : "FOUT ") + n + (g ? "" : "  " + JSON.stringify(x))); };
const op = (o) => ({ get: (k) => o[k], set: (k, v) => { o[k] = v; } });
// paal(w): geeft per tik status en vermogen (kW), uit de laatste opdracht
const speel = (kwartieren, min, paal, o = {}) => {
    const w = { nu: T0, los: [], aan: 0, wissels: 0, amp: 10, terug: [], C: {}, FL: { lp_portal: "p", lp_ev: { inst: 40, waarden: { Mode: 0, SetCurrent: 10, Status: 3 } } }, G: { ress_hoofdschakelaar: { aan: true }, victron_blok_instellingen: { evDoorladenMin: o.max ?? 60, aansluitlimietNetKw: 14 }, ev_instellingen: { autos: [{ id: "a", naam: "Auto", cap: 60 }], sessies: [] },
        ev_sessie: { start: T0, autoId: "a", aanvang: 30, doel: o.doel || 80, keuze: "10", klaarTs: T0 + (o.klaar || 40) * Q, gemetenKwh: 0 }, ev_plan: { actief: true, nodig: o.nodig || 30, gemeten: 0, kwartieren: kwartieren.map(i => ({ ts: T0 + i * Q, a: 10 })) } } };
    class D extends Date { static now() { return w.nu; } }
    const f = new Function("global", "flow", "context", "node", "msg", "Date", code);
    for (; w.nu < T0 + min * 60000 && w.G.ev_sessie; w.nu += 5000) {
        const [st, kw, net] = paal(w, (w.nu - T0) / 6e4); Object.assign(w.FL.lp_ev.waarden, { Status: st, "Ac/Power": kw * 1000, SetCurrent: w.amp });
        w.G.accu_omvormer_live = net === undefined ? {} : Object.fromEntries(["netL1", "netL2", "netL3"].map(k => [k, { v: net * 1000 / 3, ts: w.nu }]));
        const u = f(op(w.G), op(w.FL), op(w.C), { status() {} }, {}, D); if ((w.FL.lp_slimStaat || {}).terug) w.terug.push([(w.nu - T0) / 1000, w.FL.lp_slimStaat.terug.a]);
        if (w.G.ev_doorladen) w.door = w.G.ev_doorladen;
        ((u && u[0]) || []).forEach(m => { const p = m.topic.split("/").pop(), v = JSON.parse(m.payload).value; w.los.push([p, v, (w.nu - T0) / 1000]); if (p === "SetCurrent") w.amp = v; if (p === "StartStop") { if (w.aan !== v) w.wissels++; w.aan = v; } });
    }
    w.meld = (w.G.ess_meldingen || []).map(m => m.tekst); w.min = (w.nu - T0) / 60000; w.s = (w.G.ev_sessies || [])[0] || {}; return w;
};
const ss = (w, v) => w.los.filter(x => x[0] === "StartStop" && (v === undefined || x[1] === v)), gaat = (w) => w.aan ? [2, 6.9] : [3, 0];
let w = speel([0, 1], 10, gaat); ok("Geladen in een laadkwartier, laadpaal reageert: laadt", w.G.ev_sessie && w.G.ev_sessie.gemetenKwh > 1 && ss(w, 1)[0][2] < 10, w.los);
w = speel([2, 3], 40, gaat); ok("Geladen in een wachtkwartier: sessie blijft, start in het laadkwartier", w.G.ev_sessie && ss(w, 1)[0][2] === 1800 && w.G.ev_sessie.gemetenKwh > 1, w.los);
w = speel([0, 1], 14, (w) => w.wissels >= 3 ? [2, 6.9] : [3, 0]); ok("reageert pas na uit en weer aan: laadt", w.G.ev_sessie && w.G.ev_sessie.gemetenKwh > 0.5 && !w.meld.length, [w.los, w.meld]);
w = speel([0, 1, 2, 3], 59, () => [3, 0]); ok("auto laadt nooit: 3 pogingen, een melding, daarna elk laadkwartier nog een keer; de sessie blijft", w.G.ev_sessie && ss(w, 0).filter(x => x[2] < 1500).length === 3 && ss(w, 0).length === 5 && w.meld.length === 1 && /stekker/.test(w.meld[0]) && w.FL.lp_slimStaat.hulp, [w.los, w.meld]);
w = speel([0, 1, 2, 3], 59, (w, m) => m < 20 ? [2, 6.9] : [3, 0]); ok("auto is vol: klaar na 5 minuten zonder vermogen", !w.G.ev_sessie && w.min >= 25 && w.min < 25.5 && w.s.einde === "vol" && /geen stroom meer/.test(w.meld[0]), [w.min, w.meld]);
w = speel([0, 1, 2, 3], 59, (w, m) => m < 20 ? [2, 6.9] : [2, 0]); ok("vol terwijl de status Laden blijft: ook klaar, laden uit", !w.G.ev_sessie && w.min < 25.5 && w.aan === 0, w.min);
w = speel([0, 1, 4, 5], 80, gaat); ok("twee laadmomenten met Geladen ertussen: gaat verder", w.G.ev_sessie && w.G.ev_sessie.gemetenKwh > 5, [w.min, w.los]);
w = speel([0, 4, 5, 6], 104, (w, m) => m < 15 && w.aan ? [2, 6.9] : [3, 0]); ok("na een pauze niet meer op gang, nog lang niet vol: sessie blijft, vraagt hulp", w.G.ev_sessie && /stekker/.test(w.meld[0]), [w.min, w.meld]);
w = speel([0, 4, 5, 6], 104, (w, m) => m < 15 && w.aan ? [2, 6.9] : [3, 0], { nodig: 1.9 }); ok("na een pauze niet meer op gang en vrijwel vol: klaar, geen melding om hulp", !w.G.ev_sessie && w.meld.length === 1 && w.s.einde === "vol", [w.min, w.meld]);
w = speel([0, 1, 2], 40, (w, m) => m > 5 && m < 7 ? [3, 0] : [2, 6.9]); ok("kort Geladen tijdens het laden: gaat verder", w.G.ev_sessie && w.G.ev_sessie.gemetenKwh > 4 && !w.meld.length, [w.min, w.meld]);
w = speel([0, 1], 30, () => [2, 6.9], { nodig: 2 }); ok("na afloop van Slim laden staat de laadpaal op Uit (build 76)", w.G.ev_instellingen.slimStand === false && w.G.ev_instellingen.aanvang === null, w.G.ev_instellingen); ok("doel 80%: stopt op de berekende kWh", !w.G.ev_sessie && w.aan === 0 && w.s.einde === "doel" && !w.door, w.los);
w = speel([0, 1], 10, () => [0, 0]); ok("auto niet aangesloten: wacht, geen opdrachten", w.G.ev_sessie && !w.los.length, w.los);
w = speel([0], 700, () => [3, 0]); ok("eindtijd voorbij zonder laden: heeft niet geladen", !w.G.ev_sessie && w.s.einde === "niets" && /heeft niet geladen/.test(w.meld[0]), w.meld);
w = speel([0, 1, 2], 40, (w, m) => m < 8 ? [0, 0] : w.aan ? [2, 6.9] : [1, 0]); ok("auto later aangesloten: start gewoon", w.G.ev_sessie && w.G.ev_sessie.gemetenKwh > 2, w.los);
const d = { doel: 100, nodig: 2 };   // 2 kWh = 17,4 minuten
w = speel([0, 1], 200, (w, m) => [2, m < 17.4 ? 6.9 : 0.8], d); ok("doel 100%: laadt door, zonder pauze, tot de hoogste duur", !w.G.ev_sessie && Math.abs(w.min - 77.5) < 0.5 && w.s.einde === "doorladen" && w.s.door === 60 && w.aan === 0 && !w.meld.some(x => /stekker/.test(x)), [w.min, w.s, w.meld]);
w = speel([0, 1], 200, (w, m) => [2, m < 17.4 ? 6.9 : m < 40 ? 0.8 : 0], d); ok("vol tijdens doorladen: klaar na 5 minuten niets", w.s.einde === "vol" && Math.abs(w.min - 45) < 0.5, [w.min, w.s]);
w = speel([0, 1], 200, (w, m) => [2, m < 17.4 ? 6.9 : m % 6 < 3 ? 0 : 0.3], d); ok("balanceren met pauzes van 3 minuten: laadt door", w.s.einde === "doorladen", [w.min, w.s]);
w = speel([0, 1], 200, (w, m) => m < 16.9 ? [2, 6.9] : m < 20 ? [3, 0.6] : [2, 0.8], d); ok("Geladen precies als de berekende kWh erin zit: toch doorladen (build 76)", w.s.einde === "doorladen" && w.min > 77, [w.min, w.s]);
w = speel([0, 1], 200, (w, m) => m < 30 ? [2, 6.9] : [0, 0], d); ok("stekker eruit tijdens doorladen: meteen klaar", Math.abs(w.min - 30) < 0.5, w.min);
w = speel([0, 1], 200, () => [2, 6.9], Object.assign({ max: 0 }, d)); ok("doorladen op 0 minuten: stopt op de berekende kWh", w.s.einde === "doel" && w.min < 18, w.min);
w = speel([0, 1], 200, () => [2, 6.9], Object.assign({ klaar: 1 }, d)); ok("doorladen mag na Klaar om", w.s.einde === "doorladen" && w.min > 77, w.min);
// aansluitlimiet 14 kW; de auto vraagt wat er is ingesteld, het huis de rest
const net = (huis) => (w, m) => { const kw = w.aan ? w.amp * 0.69 : 0; return [w.aan ? 2 : 1, kw, kw + huis(m)]; };
w = speel([0], 14, net((m) => m > 3 && m < 3.7 ? 8 : 5)); ok("40 s iets te veel: de auto blijft op 10 A", !w.terug.length, w.terug);
w = speel([0], 14, net((m) => m > 3 && m < 6 ? 8 : 5)); ok("langer iets te veel: terug na een minuut, na 5 minuten ruimte weer omhoog", w.terug[0] && w.terug[0][0] >= 240 && w.terug[0][1] === 8 && w.amp === 10 && w.terug.at(-1)[0] < 780, [w.terug[0], w.terug.at(-1), w.amp]);
w = speel([0], 14, net((m) => m > 3 ? 12 : 5)); ok("ver boven de limiet: binnen 20 s naar 6 A", w.terug[0] && w.terug[0][0] <= 200 && w.amp === 6, w.terug.slice(0, 3));
// Aaneen laden en balanceren op 6 A (build 76)
{
    const plan = (w, l, b) => { w.G.ev_plan.kwartieren = l.map(([i, a, p]) => ({ ts: T0 + i * Q, a, ...(p ? { laag: true } : {}) })); w.G.ev_plan.berekend = b ?? w.nu; };
    let red = null; w = speel([0], 44, (w, m) => { plan(w, [[0, 10], [1, 6, 1], [2, 10]]); if (m > 20 && m < 21) red = w.FL.lp_slimStaat.laag; return w.aan ? [2, w.amp * 0.69] : [3, 0]; });
    ok("duurder kwartier: 6 A, laadpaal niet uit, daarna 10 A", !ss(w, 0).length && w.los.filter(x => x[0] === "SetCurrent").map(x => x[1]).join() === "6,10" && red && red.a === 6 && red.tot === T0 + 2 * Q, [w.los, red]);
    w = speel([0], 40, (w, m) => { plan(w, m < 15.1 ? [[0, 10]] : [[1, 10], [2, 10]], m < 15.1 ? T0 : undefined); return w.aan ? [2, w.amp * 0.69] : [3, 0]; }); ok("grens van een kwartier: wacht op de nieuwe planning", !ss(w, 0).length, w.los);
    w = speel([0], 40, (w) => { plan(w, [[0, 10]], T0); return w.aan ? [2, 6.9] : [3, 0]; }); ok("komt die planning niet, dan na 2 minuten uit", ss(w, 0)[0] && ss(w, 0)[0][2] >= 1020 && ss(w, 0)[0][2] <= 1030, w.los);
    w = speel([0], 40, (w) => { plan(w, [[0, 10], [2, 10]]); return w.aan ? [2, 6.9] : [3, 0]; }); ok("geen 6 A over op de aansluiting: uit, daarna weer aan", ss(w, 0).length === 1 && ss(w, 0)[0][2] <= 905 && ss(w, 1).length === 2, w.los);
    w = speel([0], 14, (w, m) => m < 8 ? [2, 6.9] : m < 10 ? [0, 0] : [2, 6.9]); ok("laadt: onderbreken mag niet meer", w.G.ev_sessie.loopt === true, w.G.ev_sessie);
    w = speel([0], 9, (w, m) => m < 8 ? [2, 6.9] : [0, 0]); ok("stekker eruit: planning weer vrij", w.G.ev_sessie.loopt === false, w.G.ev_sessie);
    w = speel([0, 1], 60, (w, m) => [2, m < 17.4 ? 6.9 : 0.8], d); ok("balanceren op 6 A", w.amp === 6 && w.G.ev_doorladen, w.los);
    // na afloop: de laadstroom van voor de sessie terug, pas als het laden uit is
    w = speel([0], 200, (w, m) => { plan(w, [[0, 16], [1, 16], [2, 16]]); return [w.aan === 0 && m > 1 ? 3 : 2, 6.9]; }, d);
    const f = new Function("global", "flow", "context", "node", "msg", "Date", code), na = []; class D extends Date { static now() { return w.nu; } }
    for (let i = 0; i < 12; i++) { w.nu += 5000; Object.assign(w.FL.lp_ev.waarden, { Status: 3, "Ac/Power": 0, SetCurrent: w.amp }); const u = f(op(w.G), op(w.FL), op(w.C), { status() {} }, {}, D); ((u && u[0]) || []).forEach(m => { na.push([m.topic.split("/").pop(), JSON.parse(m.payload).value, i]); if (/SetCurrent/.test(m.topic)) w.amp = JSON.parse(m.payload).value; }); }
    ok("na afloop de oude laadstroom terug, een keer", na.length === 1 && na[0][0] === "SetCurrent" && na[0][1] === 10 && na[0][2] >= 2, na);
}
console.log(fouten ? fouten + " FOUT" : "alles goed"); process.exit(fouten ? 1 : 0);
