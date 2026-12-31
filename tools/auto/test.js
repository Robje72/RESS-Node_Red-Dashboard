// Proeven van de gegevens van de auto (build 78): echte toegangsmodule en echte functies van 7.0, met een nagebootste ESP32.   node tools/auto/test.js
const fs = require("fs"), os = require("os"), path = require("path"), crypto = require("crypto"), http = require("http"), Q = 9e5, U = 3600000, MIN = 60000;
const map = fs.mkdtempSync(path.join(os.tmpdir(), "ress-auto-")), KEY = "voorbeeldsleutel-niet-gebruiken-0001", VIN = "TESTVAN0000000001", GEHEIM = "000102030405060708090a0b2e750e76e252316342fa6ae6dc322c77b62a48f9009e66c9824cc8ad943ed17796";
fs.writeFileSync(path.join(map, "t.json"), JSON.stringify({ versie: 1, lezers: { oprit: { sleutel: KEY, gemaakt: 1000 } }, vins: {} }));
process.env.RESS_TOEGANG_BESTAND = path.join(map, "t.json");
let klok = 1798400000000; const echt = Date; class D extends echt { constructor(...a) { a.length ? super(...a) : super(klok); } static now() { return klok; } }
global.Date = D;
const mod = require("../../cerbo/ress-toegang.js"), T = mod.functionGlobalContext.ressToegang, L = T.lezers, regels = [];
const nodes = JSON.parse(fs.readFileSync(path.join(__dirname, "../../flows/aangepast/7.0 Dashboard Laadpaal.json"), "utf8")), func = (id) => nodes.find(n => n.id === id).func;
const maak = (c) => new Function("global", "flow", "context", "node", "msg", "setTimeout", "clearTimeout", c);
const F = { in: maak(fs.readFileSync(path.join(__dirname, "ontvangen.js"), "utf8")), opdracht: maak(func("b7a0000000000006")), plan: maak(func("b7a0000000000011")), stuur: maak(func("b7a0000000000012")) };
let fouten = 0, n = 0; const ok = (naam, g, x) => { n++; if (!g) fouten++; console.log((g ? "ok   " : "FOUT ") + naam + (g ? "" : "  " + JSON.stringify(x))); };
const hmac = (s, k = KEY) => crypto.createHmac("sha256", k).update(s).digest("hex"), DONGLE = hmac("dongle|aa:bb:cc:dd:ee:ff").slice(0, 32), DONGLE2 = hmac("dongle|11:22:33:44:55:66").slice(0, 32);
const op = (o) => ({ get: (k) => o[k], set: (k, v) => { if (v === undefined) delete o[k]; else o[k] = v; } });

// ---- de wereld: globals, flow en de vier functies aan elkaar ----
const wereld = (o = {}) => {
    const g = { ressToegang: Object.assign({}, T, { lezers: Object.assign({}, L, { meting: (r) => { regels.push(r); return true; } }) }), ress_hoofdschakelaar: { aan: true }, victron_blok_instellingen: {}, planning_doorlopend: {},
        ev_instellingen: { autos: [{ id: "a", naam: "Voorbeeldauto", cap: 43.2, verlies: 10, n: 0 }, { id: "b", naam: "Tweede", cap: 60, verlies: 10, n: 0 }], gekozen: "a", keuze: "16", doel: 100, klaar: "07:00", aanvang: null, sessies: [] } };
    for (const d of [-1, 0, 1, 2]) { const s = new echt(klok + d * 86400000).toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" }), [j, m, dd] = s.split("-"), t0 = echt.parse(s + "T00:00:00+01:00"); g[`stroomprijzen_tabel_${dd}-${m}-${j}`] = Array.from({ length: 96 }, (_, i) => ({ start_ts: t0 + i * Q, prijs_inkoop_zonneplan: 0.2 + 0.1 * Math.sin(i / 8), prijs_verkoop_zonneplan: 0.1 })); }
    const W = { g, fl: { lp_portal: "p", lp_ev: { inst: 40, waarden: { Mode: 0, SetCurrent: 16, MaxCurrent: 16, Status: 0, "Ac/Power": 0 } }, lp_cerbo: { heartbeat: klok, timer: { mode: 0, enabled: false } } }, c: { in: {}, opdracht: {}, plan: {}, stuur: {} }, uit: [], paal: [] };
    const run = (f, msg) => F[f](op(W.g), op(W.fl), op(W.c[f]), { status() {}, warn() {}, send() {} }, msg, () => 0, () => 0);
    W.bezorg = (msg) => { const u = run("in", msg); if (!u) return null; (u[0] || []).forEach(m => W.uit.push(Object.assign({}, m, { p: JSON.parse(m.payload) }))); (u[1] || []).forEach(m => { run("opdracht", m); }); if (u[1] || u[2]) run("plan", {}); return u; };
    W.doe = (p, x) => { W.fl.lp_antw = null; W.fl.lp_cerbo.heartbeat = klok; let u = run("opdracht", Object.assign({ payload: p }, x)); if (u && u[2] && u[2].daarna) { run("plan", {}); u = run("opdracht", u[2].daarna); } run("plan", {}); return x && x.app ? u[4].antwoord : W.fl.lp_antw; };
    W.esp = (soort, v, x = {}) => {   // nagebootste ESP32
        const p = Object.assign({ v: 1, id: crypto.randomBytes(8).toString("hex"), ts: klok, lezer: "oprit", auto: DONGLE }, v), deel = { meting: `${p.reden}|${p.soc}`, aankomst: "aankomst", identiteit: p.vinGeheim, details: "details" }[soort];
        if (!p.mac) p.mac = hmac(`1|${p.id}|${p.ts}|${p.lezer}|${p.auto}|${deel}`, x.key); W.uit = [];
        W.bezorg({ topic: "robosoft/ress/auto/" + soort, payload: x.obj ? p : JSON.stringify(p), retain: !!x.retain });
        const a = W.uit.find(m => m.topic === `robosoft/ress/auto/${soort}/antwoord`); return a ? Object.assign({ pakket: p }, a.p) : null;
    };
    W.tik = () => { W.uit = []; W.bezorg({ topic: "tik" }); return W.uit; };
    W.i = () => W.g.ev_instellingen; W.m = (id = "a") => ((W.g.ev_obd || {}).metingen || {})[id] || {};
    W.koppel = (id = "a", d = DONGLE) => { W.esp("meting", { reden: "handmatig", soc: 50, auto: d }); return W.doe({ actie: "dongleKoppel", id, dongle: d }); };
    // speel(minuten, soc-van-de-auto): laadpaal en auto nabootsen, elke 5 s
    W.speel = (min, elke) => { for (const eind = klok + min * MIN; klok < eind; klok += 5000) {
        const v = W.fl.lp_ev.waarden; if (W.aan && v.Status !== 0) { v.Status = 2; v["Ac/Power"] = v.SetCurrent * 690; W.kwh = (W.kwh || 0) + v["Ac/Power"] * 5 / 3.6e6; } else { if (v.Status === 2) v.Status = 1; v["Ac/Power"] = 0; }
        const u = run("stuur", {}); ((u && u[0]) || []).forEach(m => { const k = m.topic.split("/").pop(), x = JSON.parse(m.payload).value; W.paal.push([k, x]); if (k === "SetCurrent") v.SetCurrent = x; if (k === "StartStop") W.aan = x === 1; });
        if (u && u[1]) run("plan", {}); W.tik(); if (elke) elke(W); } };
    W.run = run; if (o.gekoppeld !== false) W.koppel(); if (o.type) W.doe({ actie: "autoType", id: "a", type: "byd-dolphin-surf" });
    klok += 1000; return W;
};

(async () => {
// ---- 1. controlewaarden van het ESP32-project ----
const V = { id: "0011223344556677", ts: 1798400000000 }, basis = `1|${V.id}|${V.ts}|oprit|${DONGLE}|`;
ok("kenmerk van de dongle", DONGLE === "69c02ed6dcaa2bcb4102bc2a3629d2ca", DONGLE);
for (const [wat, deel, mac] of [["meting", "aankomst|42", "6e55a756a71a2594ba9954a17f8c273dfb8ee56c11f34583bc2c64637f2ebea2"], ["aankomst", "aankomst", "2fc7e0cc60a28bc246f0bd937118f3d09e8962144b47f3d914a5596a06aae6bf"], ["details", "details", "98904286369f42bb67891fa733b5d482b117546aeacd049b70d507915b829b3a"], ["identiteit", GEHEIM, "7ecd1b2f6c31902e794f2cd5bfacd0faa5e54b12721cded027bcdb92fcde676d"]])
    ok("controlewaarde " + wat, L.klopt("oprit", basis + deel, mac) === true && L.klopt("oprit", basis + deel + "x", mac) === false);
const vast = { id: "8899aabbccddeeff", ts: 1798400000000 };
ok("controlewaarde aangesloten", L.bericht("oprit", "aangesloten", DONGLE, vast).mac === "998d2cace1ff93b855aed0abbde40cd070dbafb1c958ee4a0d9829cffba013ac");
ok("controlewaarde dongles", L.bericht("oprit", "dongles", [{ auto: DONGLE, type: "byd-dolphin-surf", accuWh: 43.2 * 1000 }], vast).mac === "05deb00703aec9e8a58fa5433319e5054572cca007b1b6c74b09f68c6b798278");
const dicht = (vin, k = KEY) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", crypto.createHmac("sha256", k).update("vin-sleutel").digest(), iv); return Buffer.concat([iv, c.update(vin, "latin1"), c.final(), c.getAuthTag()]).toString("hex"); };
const inBestand = () => JSON.parse(fs.readFileSync(path.join(map, "t.json"), "utf8")).vins;
ok("controlewaarde versleuteld VIN: goed te openen", L.vinOntvang("oprit", "proef", GEHEIM) === "nieuw" && inBestand().proef.vin === VIN); L.vinWeg("proef");
ok("VIN met een wijziging, verkeerde sleutel, verkeerde lengte of letter O: geweigerd", [GEHEIM.replace(/6$/, "7"), GEHEIM.slice(2), dicht(VIN, "anders"), dicht("TESTVAN000000000O"), null].every(x => L.vinOntvang("oprit", "proef", x) === null) && !inBestand().proef);
ok("andere lezernaam of rare naam: geen lezer", L.klopt("laadpaal", "x", "y") === null && L.klopt("__proto__", "x", "y") === null && L.bericht("constructor", "aangesloten", null) === null);

// ---- 2. berichten controleren ----
let w = wereld({ gekoppeld: false }), r = w.esp("meting", { reden: "aankomst", soc: 42, km: 1200 });
ok("onbekende dongle: geweigerd, wel te koppelen", !r.ok && r.code === "onbekend" && w.g.ev_obd.nieuw[DONGLE].soc === 42 && w.i().aanvang === null, r);
w.doe({ actie: "stand", waarde: 3 }); r = w.doe({ actie: "dongleKoppel", id: "a", dongle: DONGLE }); ok("koppelen", !r.fout && w.i().autos[0].dongle === DONGLE && !w.g.ev_obd.nieuw[DONGLE], r);
r = w.esp("meting", { reden: "aankomst", soc: 42 }); ok("daarna: ok en Accu bij aanvang ingevuld", r.ok && w.i().aanvang === 42 && w.i().aanvangVan.bron === "auto" && w.fl.lp_slim.aanvang === 42 && /gemeten in de auto om/.test(w.fl.lp_slim.aanvangTekst), [r, w.i()]);
ok("een meting zet de laadpaal niet aan en start geen sessie", !w.g.ev_sessie && !w.paal.length);
const p1 = r.pakket, voor = JSON.stringify(w.g.ev_obd); klok += 5000; r = w.esp("meting", p1); ok("zelfde bericht nog eens: zelfde antwoord, niets verwerkt", r.ok && JSON.stringify(w.g.ev_obd) === voor);
klok += 40000; ok("buiten 30 s: tijd", w.esp("meting", { reden: "aankomst", soc: 43, ts: klok - 31000 }).code === "tijd" && w.esp("meting", { reden: "aankomst", soc: 43, ts: klok + 31000 }).code === "tijd");
ok("verkeerde sleutel", w.esp("meting", { reden: "aankomst", soc: 43 }, { key: "anders" }).code === "sleutel"); ok("andere lezer", w.esp("meting", { reden: "aankomst", soc: 43, lezer: "laadpaal" }).code === "sleutel");
ok("accustand aangepast onderweg: sleutel", w.esp("meting", Object.assign({}, p1, { id: "aaaaaaaaaaaaaaaa", soc: 90 })).code === "sleutel");
ok("bewaard (retained) bericht: genegeerd", w.esp("meting", { reden: "aankomst", soc: 43 }, { retain: true }) === null);
ok("accustand 0, 101, 42,5 of tekst: ongeldig", [0, 101, 42.5, "42", null].every(soc => w.esp("meting", { reden: "aankomst", soc }).code === "ongeldig")); ok("onbekende reden: ongeldig", w.esp("meting", { reden: "zomaar", soc: 40 }).code === "ongeldig");
ok("rommel geeft geen fout", ["", "{", "[]", "null", "x".repeat(5000), Buffer.from("{}"), 5].every(x => { w.bezorg({ topic: "robosoft/ress/auto/meting", payload: x }); return true; }) && w.i().aanvang === 42);
w.g.ress_hoofdschakelaar.aan = false; ok("RESS uit: meting geweigerd", w.esp("meting", { reden: "aankomst", soc: 44 }).code === "uit"); r = w.esp("aankomst", {}); ok("RESS uit: aankomst laat de oude meting wel vervallen", r.ok && w.m().start === null && w.m().laatst.soc === 42, [r, w.m()]); ok("RESS uit: niets versturen", !w.tik().length); w.g.ress_hoofdschakelaar.aan = true;
w.g.ress_installatie = { nodig: true }; ok("eerste installatie niet klaar", w.esp("meting", { reden: "aankomst", soc: 44 }).code === "installatie"); w.g.ress_installatie = null;

// ---- 3. wanneer telt een meting ----
w = wereld(); w.koppel("b", DONGLE2); w.doe({ actie: "stand", waarde: 3 }); w.esp("meting", { reden: "aankomst", soc: 60, auto: DONGLE2 }); w.esp("meting", { reden: "aankomst", soc: 42 }); klok += 1000;
r = w.esp("aankomst", { ts: w.m().start.ts - 500 }); ok("late aankomst laat een nieuwere meting staan", r.ok && w.m().start && w.i().aanvang === 42); klok += 1000; w.esp("aankomst", {}); ok("nieuwe aankomst: meting vervalt, aanvang leeg, andere auto blijft", !w.m().start && w.i().aanvang === null && w.m("b").start.soc === 60);
r = w.esp("meting", { reden: "aankomst", soc: 50, ts: klok - 2000 }); ok("meting van voor de aankomst telt niet", r.ok && r.gebruikt === false && w.i().aanvang === null, r);
klok += 1000; w.esp("meting", { reden: "aankomst", soc: 45 }); w.doe({ actie: "slimAanvang", waarde: 30 }); klok += 1000; w.esp("meting", { reden: "aankomst", soc: 46 }); ok("zelf ingevuld gaat voor", w.i().aanvang === 30 && /zelf ingevuld, gemeten: 46%/.test(w.fl.lp_slim.aanvangTekst), w.fl.lp_slim.aanvangTekst);
w.doe({ actie: "slimAanvang", waarde: null }); ok("leeg gemaakt: de meting komt terug", w.i().aanvang === 46); w.doe({ actie: "slimKies", id: "b" }); ok("andere auto kiezen: diens meting", w.i().aanvang === 60 && w.i().doel >= 85); w.doe({ actie: "slimKies", id: "a" });
klok += 1000; w.esp("meting", { reden: "aankomst", soc: 97 }); ok("97%: leeg, bijna vol", w.i().aanvang === null && /bijna vol: 97%/.test(w.fl.lp_slim.aanvangTekst), w.fl.lp_slim.aanvangTekst); klok += 1000; w.esp("meting", { reden: "aankomst", soc: 82 }); ok("82%: Slim laden tot 100% (keuze van 12:48)", w.i().aanvang === 82 && w.fl.lp_slim.doel === 100 && w.fl.lp_slim.samenvatting && !w.fl.lp_slim.fout, w.fl.lp_slim.fout);
w.doe({ actie: "paginaWeg" }); ok("naar de standaard: leeg", w.i().aanvang === null); w.doe({ actie: "stand", waarde: 3 }); ok("Slim laden weer open: meting weer ingevuld", w.i().aanvang === 82);
klok += 11.9 * U; w.fl.lp_cerbo.heartbeat = klok; ok("net geen 12 uur: nog geldig", w.doe({ actie: "slimKies", id: "a" }) && w.i().aanvang === 82); klok += 0.2 * U; r = w.doe({ actie: "start" }); ok("ouder dan 12 uur: Start timer weigert en zegt het", !w.g.ev_sessie && /niet meer geldig/.test(r.fout) && w.i().aanvang === null, r);
w.g.victron_blok_instellingen.evMetingGeldigUur = 24; w.doe({ actie: "slimKies", id: "a" }); ok("zelf ingesteld op 24 uur: geldt weer", w.i().aanvang === 82);
const S = (v) => { w.fl.lp_ev.waarden.Status = v; w.tik(); }; S(0); S(1); S(0); ok("onbekende auto losgekoppeld: alle aankomstmetingen vervallen", !w.m().start && !w.m("b").start);
w = wereld(); w.koppel("b", DONGLE2); w.esp("meting", { reden: "aankomst", soc: 60, auto: DONGLE2 }); S(0); S(1); w.doe({ actie: "stand", waarde: 3 }); w.doe({ actie: "slimAanvang", waarde: 40 }); klok += 1000; w.doe({ actie: "start" }); w.tik();
w.fl.lp_ev.waarden["Ac/Power"] = 7000; w.tik(); ok("bekende auto laadt: de meting van de andere auto blijft", w.m("b").start && w.m("b").start.soc === 60);

w = wereld(); w.doe({ actie: "stand", waarde: 3 }); r = w.esp("meting", { reden: "handmatig", soc: 33 }); ok("handmatig zonder auto aan de laadpaal: telt als aankomst", r.ok && w.i().aanvang === 33);
for (const st of [1, 2, null]) { w = wereld(); w.doe({ actie: "stand", waarde: 3 }); w.fl.lp_ev.waarden.Status = st; r = w.esp("meting", { reden: "handmatig", soc: 33 }); ok(`handmatig bij laadpaalstatus ${st}: alleen bewaard en getoond`, r.ok && w.i().aanvang === null && !w.m().start && w.m().laatst.soc === 33, r); }

// ---- 4. welke auto hangt eraan ----
const laatste = (l, t) => (l.filter(m => m.topic.endsWith(t)).at(-1) || {}).p;
w = wereld({ type: true }); S(0); let u = w.tik(); klok += HER(); u = w.tik(); ok("niets aangesloten: null, elke 5 minuten", laatste(u, "aangesloten") && laatste(u, "aangesloten").auto === null); klok += 5000; ok("ertussen niet", !w.tik().length);
S(1); w.doe({ actie: "stand", waarde: 3 }); w.doe({ actie: "slimAanvang", waarde: 40 }); ok("aangesloten, nog niet gestart: onbekend", !w.tik().length && !w.g.ev_obd.aan); klok += 1000; w.doe({ actie: "start" }); u = w.tik(); const a = laatste(u, "aangesloten");
ok("na Start timer: kenmerk van de auto, ondertekend, niet bewaard", a && a.auto === DONGLE && a.mac === hmac(`1|${a.id}|${a.ts}|${DONGLE}`) && u[0].retain === false, u); w.doe({ actie: "stopTimer" }); w.tik(); ok("sessie voorbij, stekker erin: blijft bekend", w.g.ev_obd.aan === "a"); w.fl.lp_ev.waarden.Status = 0; u = w.tik(); ok("stekker eruit: null", laatste(u, "aangesloten").auto === null, u);
w = wereld(); S(0); w.doe({ actie: "stand", waarde: 3 }); w.doe({ actie: "slimAanvang", waarde: 40 }); w.doe({ actie: "start" }); klok += MIN; S(0); S(1); u = w.tik(); ok("gestart voor het insteken: onbekend", !w.g.ev_obd.aan, w.g.ev_obd);
w = wereld(); S(1); S(1); w.doe({ actie: "slimKies", id: "b" }); w.doe({ actie: "stand", waarde: 3 }); w.doe({ actie: "slimAanvang", waarde: 40 }); klok += 1000; w.doe({ actie: "start" }); ok("auto zonder dongle: anders", laatste(w.tik(), "aangesloten").auto === "anders");
w = wereld(); w.g.ev_obd = JSON.parse(JSON.stringify(Object.assign(w.g.ev_obd, { vorig: 1, aan: "a" }))); w.c.in = {}; S(1); ok("na een herstart: nog bekend", w.g.ev_obd.aan === "a");
w = wereld({ type: true }); w.c.in = {}; w.bezorg({ topic: "robosoft/ress/auto/lezer", payload: '{"online":true}', retain: true }); const d = laatste(w.tik(), "dongles"); ok("lezer online: lijst met type en accu-inhoud, ondertekend", d && d.dongles.length === 1 && d.dongles[0].accuWh === 43200 && d.mac === hmac(`1|${d.id}|${d.ts}|dongles|${DONGLE}:byd-dolphin-surf:43200`), d); ok("lezer online op de pagina", (w.run("plan", {}), w.fl.lp_slim.obd.lezer === true));
w.bezorg({ topic: "robosoft/ress/auto/lezer", payload: '{"online":false}', retain: true }); w.run("plan", {}); ok("lezer offline op de pagina", w.fl.lp_slim.obd.lezer === false);

// ---- 5. volgen tijdens het laden ----
const laden = (o = {}) => {   // echte auto: echteSoc loopt met een eigen verlies
    const w = wereld(); w.fl.lp_ev.waarden.Status = 0; w.tik(); w.fl.lp_ev.waarden.Status = 1; w.tik(); if (o.volgen === false) w.doe({ actie: "autoVolgen", id: "a", volgen: false }); w.doe({ actie: "stand", waarde: 3 });
    if (o.meting !== false) { w.esp("meting", { reden: "aankomst", soc: 30 }); } else w.doe({ actie: "slimAanvang", waarde: o.ingevuld || 30 });
    w.doe({ actie: "slimDoel", waarde: o.doel || 60 }); w.doe({ actie: "slimKlaar", waarde: new echt(klok + 10 * U).toLocaleTimeString("nl-NL", { timeZone: "Europe/Amsterdam", hour: "2-digit", minute: "2-digit" }) }); klok += 1000; w.startFout = w.doe({ actie: "start" });
    w.soc = () => 30 + (w.kwh || 0) * (1 - (o.verlies ?? 0.1)) / 43.2 * 100; let volgende = klok;
    w.speel(o.min || 660, (w) => { if (!w.klaarOp && !w.g.ev_sessie) { w.klaarOp = w.soc(); w.kwhOp = w.kwh; } if (w.aan && w.fl.lp_ev.waarden["Ac/Power"] > 0 && klok >= volgende && (!o.tot || w.soc() < o.tot)) { volgende = klok + 120000; w.laatst = w.esp("meting", { reden: "laden", soc: Math.max(1, Math.min(100, Math.floor(w.soc()) + (o.fout ? o.fout(w) : 0))), interval: 120, spanning: 390, stroom: 25, lpVermogen: 11000 }); } });
    return w;
};
w = laden({ volgen: false, verlies: 0.2 }); const zonder = w.klaarOp; w = laden({ verlies: 0.2 }); ok(`stopt op het gemeten doel (60%): met volgen ${w.klaarOp.toFixed(1)}%, zonder ${zonder.toFixed(1)}%`, w.klaarOp >= 60 && w.klaarOp < 60.7 && zonder < 57.5, [w.klaarOp, zonder, w.startFout]);
r = w.i().sessies[0]; ok("History houdt de aanvang en het doel", r.van === 30 && r.tot === 60 && r.vanBron === "auto", r); ok("laadverlies leert van de meting", r.gevraagd && w.i().autos[0].n === 1 && Math.abs(w.i().autos[0].verlies - 20) < 2, w.i().autos[0]);
w = laden({ meting: false, ingevuld: 50, verlies: 0.1, doel: 80 }); ok(`verkeerd ingevuld (50% in plaats van 30%): de meting herstelt het, klaar op ${w.klaarOp.toFixed(1)}%`, w.klaarOp >= 80 && w.klaarOp < 80.7, w.klaarOp); ok("aanvang zelf ingevuld: laadverlies niet vanzelf bijgesteld", w.i().autos[0].n === 0 && !w.i().sessies[0].gevraagd);
let keer = 0; w = laden({ fout: () => ++keer === 5 ? 35 : 0 }); ok(`een onlogische meting ertussen: genegeerd, klaar op ${w.klaarOp.toFixed(1)}%`, w.klaarOp >= 60 && w.klaarOp < 60.7, w.klaarOp);
w = laden({ tot: 45 }); ok(`metingen vallen weg bij 45%: verder op kWh, klaar op ${w.klaarOp.toFixed(1)}%`, w.klaarOp > 59 && w.klaarOp < 61.5, w.klaarOp);
w = laden({ doel: 100 }); ok("doel 100%: laadt daarna door zoals nu", w.i().sessies[0].einde === "doorladen" && w.i().sessies[0].door === 60, w.i().sessies[0]);
const kaart = JSON.stringify(regels); ok(`${regels.length} regels voor de SD-kaart, zonder kenmerk, VIN of handtekening`, regels.length > 50 && !kaart.includes(DONGLE) && !kaart.includes("mac") && !kaart.includes("TESTVAN") && regels.some(x => x.kwh > 1 && x.spanning === 390), regels[0]);
w = wereld(); w.fl.lp_ev.waarden.Status = 1; w.tik(); klok += 1000; w.g.ev_sessie = { start: klok, autoId: "b", aanvang: 20, doel: 80, keuze: "16", klaarTs: klok + U, gemetenKwh: 1 }; r = w.esp("meting", { reden: "laden", soc: 70 }); ok("meting van een andere auto dan die laadt: telt niet", r.gebruikt === false && !w.g.ev_sessie.ijk, r);

// vertrek na een sessie van 30% met 14,4 kWh (43,2 kWh, 10% verlies: naar 60%)
const vertrek = (o) => { const w = wereld(); w.doe({ actie: "stand", waarde: 3 }); w.esp("meting", { reden: "aankomst", soc: 30, km: 1000 }); w.i().sessies = [{ start: klok, stop: klok + U, autoId: "a", auto: "x", cap: 43.2, van: 30, tot: 60, kwh: 16, gevraagd: false, vanBron: "auto" }]; klok += 2 * U; if (o.aankomst) w.esp("aankomst", {}); klok += 1000; w.r = w.esp("meting", { reden: "vertrek", soc: o.soc, km: o.km }); w.tik(); return w; };
w = vertrek({ soc: 60, km: 1000 }); ok("vertrekmeting: laadverlies bijgesteld", w.i().autos[0].n === 1 && Math.abs(w.i().autos[0].verlies - 19) < 0.1, w.i().autos[0]); ok("vertrekmeting: niet voor Accu bij aanvang", !w.m().start && w.i().aanvang === null);
w = vertrek({ soc: 30, km: 1000 }); ok("wel geleverd, accustand en kilometerstand gelijk (andere auto): laadverlies blijft, de vraag ook", w.r.ok && w.i().autos[0].n === 0 && !w.i().sessies[0].gevraagd);
w = vertrek({ soc: 60, km: 1000, aankomst: true }); ok("aankomst en dan vertrek, niet gereden: telt voor het laadverlies, niet voor de aanvang", w.i().autos[0].n === 1 && !w.m().start && w.i().aanvang === null);
w = vertrek({ soc: 55, km: 1030, aankomst: true }); ok("aankomst en dan vertrek, wel gereden: telt niet", w.i().autos[0].n === 0); w = vertrek({ soc: 55, km: null, aankomst: true }); ok("en ook niet als de kilometerstand onbekend is", w.i().autos[0].n === 0);

// ---- 6. koppelen, rechten van de gegevens, sleutel ----
w = wereld(); r = w.koppel("b"); ok("dongle hoort al bij een ander profiel: niet te koppelen", r.fout && w.i().autos[1].dongle == null, r); w.doe({ actie: "dongleLos", id: "a" }); ok("ontkoppelen: meting weg", w.i().autos[0].dongle === null && !w.m().laatst);
ok("app: koppelen met antwoord en reden", w.doe({ actie: "dongleKoppel", id: "a", dongle: "bestaatniet" }, { app: { id: 1 } }).code === "dongle" && w.doe({ actie: "dongleKoppel", id: "zz", dongle: DONGLE }, { app: { id: 2 } }).code === "ongeldig" && w.doe({ actie: "slimMeting" }, { app: { id: 3 } }).code === "onbekend");
w = wereld({ gekoppeld: false }); w.i().autos.push({ id: "v", naam: "Met VIN", cap: 40, verlies: 10 }); r = w.esp("identiteit", { vinGeheim: GEHEIM }); ok("VIN van een nog niet gekoppelde dongle: wacht op het koppelen", r.code === "onbekend" && inBestand()["d:" + DONGLE].vin === VIN);
r = w.doe({ actie: "dongleKoppel", id: "v", dongle: DONGLE }, { app: { id: 1 } }); ok("koppelen: VIN staat in het profiel", r.ok && inBestand().v.vin === VIN && !inBestand()["d:" + DONGLE] && (w.run("plan", {}), w.fl.lp_slim.autos[2].vin === "bekend"), r);
klok += 1000; ok("zelfde VIN nog eens: goed", w.esp("identiteit", { vinGeheim: dicht(VIN) }).ok && L.vinStaat("v") === "bekend"); const VIN2 = "TESTVAN0000000002"; r = w.esp("identiteit", { vinGeheim: dicht(VIN2) });
ok("ander VIN: melding zonder VIN, het oude blijft tot bevestiging", r.ok && inBestand().v.vin === VIN && inBestand().v.wacht === VIN2 && /ander VIN/.test(w.g.ess_meldingen[0].tekst) && !/TESTVAN/.test(JSON.stringify(w.g.ess_meldingen)));
w.doe({ actie: "dongleLos", id: "v" }); w.esp("identiteit", { vinGeheim: dicht(VIN2) }); r = w.doe({ actie: "dongleKoppel", id: "v", dongle: DONGLE }, { app: { id: 3 } }); ok("koppelen met een ander VIN: eerst waarschuwen", r.code === "vin" && !w.i().autos[2].dongle); r = w.doe({ actie: "dongleKoppel", id: "v", dongle: DONGLE, toch: true }, { app: { id: 4 } }); ok("bevestigd: gekoppeld, nieuw VIN", r.ok && inBestand().v.vin === VIN2); L.vinOntvang("oprit", "v", dicht(VIN));
w.esp("details", { soc: 42, soh: 98, km: 1200, celMin: 3301, celMax: 99999, vin: VIN, foutcodes: [{ code: "P0A80", actief: true }, { code: "<b>", actief: true }] }); w.run("plan", {}); const dt = w.fl.lp_slim.autos[2].details; ok("details: getoond met tijd, onmogelijke waarden onbekend, rare codes weg", dt.soh === 98 && dt.celMax === null && dt.cycli === null && dt.foutcodes.length === 1 && dt.ts === klok, dt);
const alles = JSON.stringify([w.g.ev_obd, w.g.ev_instellingen, w.fl.lp_slim, w.g.ess_meldingen]); ok("nergens het VIN of de sleutel in het geheugen van Node-RED", !alles.includes("TESTVAN") && !alles.includes(KEY));
w = wereld(); w.g.ressToegang = { status: T.status }; w.run("plan", {}); ok("oudere toegangsmodule: geen fout, niets te zien", w.bezorg({ topic: "tik" }) === null && w.fl.lp_slim.obd === undefined && !("meting" in w.fl.lp_slim.autos[0])); w.doe({ actie: "stand", waarde: 3 }); w.doe({ actie: "slimAanvang", waarde: 40 }); r = w.doe({ actie: "start" }); ok("en Slim laden start gewoon", !!w.g.ev_sessie, r);

// ---- 7. sleutel maken in het dashboard (echte HTTP) en de SD-kaart ----
const srv = http.createServer((q, s) => mod.dashboard.middleware(q, s, () => s.end("open"))); await new Promise(k => srv.listen(0, "127.0.0.1", k));
const vraag = (pad, b, koek) => new Promise((k) => { const q = http.request({ host: "127.0.0.1", port: srv.address().port, path: "/dashboard/__toegang" + pad, method: "POST", headers: Object.assign({ "Content-Type": "application/json" }, koek ? { Cookie: koek } : {}) }, s => { let t = ""; s.on("data", x => t += x); s.on("end", () => k({ code: s.statusCode, j: JSON.parse(t), koek: (s.headers["set-cookie"] || []).map(x => x.split(";")[0]).join("; ") })); }); q.end(JSON.stringify(b)); });
w = wereld(); let gebeurd = []; T.on("wijziging", x => gebeurd.push(x)); T.on("melding", x => gebeurd.push(x));
const beheer = (await vraag("/eerste", { naam: "Alex", pincode: "1111" })).koek; T.zet("hoofd", true);
ok("zonder beheerder geen sleutel", (await vraag("/beheer", { actie: "lezerSleutel", vervang: true })).code === 403);
r = (await vraag("/beheer", { actie: "lezerSleutel" }, beheer)).j; ok("er is al een sleutel: eerst waarschuwen", r.code === "bestaat" && /opnieuw koppelen/.test(r.fout) && !r.sleutel, r);
r = (await vraag("/beheer", { actie: "lezerSleutel", vervang: true }, beheer)).j; const nieuw = r.sleutel; ok("nieuwe sleutel van 64 tekens, een keer in beeld", /^[0-9a-f]{64}$/.test(nieuw) && !JSON.stringify([gebeurd, T.status(), L.stand(), (await vraag("/beheer", { actie: "zet", naam: "x" }, beheer)).j]).includes(nieuw), r.fout);
w.run("plan", {}); ok("nieuwe sleutel: koppeling geldt niet meer, profiel vraagt opnieuw koppelen", w.esp("meting", { reden: "aankomst", soc: 40 }).code === "sleutel" && w.fl.lp_slim.autos[0].dongle === null && w.fl.lp_slim.autos[0].opnieuw === true);
r = w.esp("meting", { reden: "aankomst", soc: 40, auto: hmac("dongle|aa:bb:cc:dd:ee:ff", nieuw).slice(0, 32) }, { key: nieuw }); ok("met de nieuwe sleutel is de dongle nieuw", r.code === "onbekend");
r = (await vraag("/beheer", { actie: "vins" }, beheer)).j; ok("beheerder ziet het VIN en het wachtende VIN", r.vins.v.vin === "TESTVAN0000000002" && r.vins.v.wacht === VIN); ok("zonder inloggen niet", !JSON.stringify((await vraag("/beheer", { actie: "vins" })).j).includes("TESTVAN"));
r = (await vraag("/beheer", { actie: "vinKeuze", auto: "v", vervang: true }, beheer)).j; ok("vervangen na bevestiging", r.ok && inBestand().v.vin === VIN && !inBestand().v.wacht); w.i().autos.push({ id: "v", naam: "x", cap: 40, verlies: 10 }); w.doe({ actie: "slimAutoWeg", id: "v" }); ok("profiel weg: VIN weg", !inBestand().v);
ok("sleutelbestand alleen voor Node-RED leesbaar", (fs.statSync(path.join(map, "t.json")).mode & 0o077) === 0); srv.close();

// echte SD-kaart (nagebootst): alleen in ress-backups/auto, niets na afmelden
{ const d = path.join(map, "sd"); for (const x of ["blok/mmcblk0/device", "ress-statistieken", "kaart/sd"]) fs.mkdirSync(path.join(d, x), { recursive: true }); fs.writeFileSync(d + "/blok/mmcblk0/device/type", "SD\n"); fs.writeFileSync(d + "/mounts", `/dev/mmcblk1p2 / ext4 rw 0 0\n/dev/mmcblk0p1 ${d}/kaart/sd ext4 rw 0 0\n`);
const Op = T._test.maakOpslag({ map: d + "/ress-backups", statMap: d + "/ress-statistieken", mounts: d + "/mounts", blok: d + "/blok", mediaPad: /\/kaart\//, tik: 5, nu: () => klok, statfs: async () => ({ blocks: 1000, bavail: 900, bsize: 1048576 }) }); Op.zetFlow({ tijdzone: "Europe/Amsterdam" }); Op.stop();
Op.meting({ v: 1, ts: klok, soc: 40 }); await Op.controle(); Op.meting({ v: 1, ts: klok, soc: 41 }); await Op.metingNu(); const M = d + "/kaart/sd/ress-backups/auto/" + new echt(klok).toISOString().slice(0, 7) + ".jsonl", lees = () => fs.existsSync(M) ? fs.readFileSync(M, "utf8").trim().split("\n").map(x => JSON.parse(x).soc).join() : null;
ok("metingen op de SD-kaart, ook die van voor de eerste controle", lees() === "40,41", lees()); fs.appendFileSync(M, '{"half'); Op.meting({ v: 1, ts: klok, soc: 42 }); await Op.metingNu(); ok("na stroomuitval: nieuwe regel", fs.readFileSync(M, "utf8").trim().split("\n").at(-1).includes('"soc":42'));
const voorA = fs.readFileSync(M, "utf8"); r = await Op.doe("kaartAfmelden", {}); ok("na afmelden schrijft hij niets", Op.meting({ v: 1, ts: klok, soc: 43 }) === false && fs.readFileSync(M, "utf8") === voorA, r); ok("alleen in ress-backups", fs.readdirSync(d + "/kaart/sd").join() === "ress-backups"); Op.stop(); }
console.log(fouten ? `${fouten} van ${n} FOUT` : `alles goed (${n})`); fs.rmSync(map, { recursive: true, force: true }); process.exit(fouten ? 1 : 0);
})();
function HER() { return 300000; }
