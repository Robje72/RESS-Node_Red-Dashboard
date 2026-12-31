// Proeven van de laadgrafiek (build 75): opnemen, een stroomstoring, teruglezen.   node tools/laadgrafiek/test.js
const fs = require("fs"), path = require("path"), os = require("os"), { execSync } = require("child_process");
const N = JSON.parse(fs.readFileSync(path.join(__dirname, "../../flows/aangepast/3.0 Dashboard Statistieken.json"), "utf8")), func = (id) => N.find(n => n.id === id).func;
let fouten = 0; const ok = (n, g, x) => { if (!g) fouten++; console.log((g ? "ok   " : "FOUT ") + n + (g ? "" : "  " + JSON.stringify(x)).slice(0, 600)); };
const op = (o) => ({ get: (k) => o[k], set: (k, v) => { o[k] = v; } }), MAP = fs.mkdtempSync(path.join(os.tmpdir(), "laad-")), hier = (p) => p.replace("/data/home/nodered/.node-red/ress-statistieken", MAP);
const T = (d, t) => Date.parse(d + "T" + t + ":00+01:00"), M = 60000;
const wereld = () => {
    const w = { nu: 0, G: { ess_tijdzone: "Europe/Amsterdam" }, FL: {}, C: {}, n: 0, bytes: 0 };
    class D extends Date { constructor(...a) { a.length ? super(...a) : super(w.nu); } static now() { return w.nu; } }
    const maak = (id) => new Function("global", "flow", "context", "node", "msg", "Date", func(id)), neem = maak("b75b000000000002"), leesF = maak("b75b000000000005");
    w.tik = () => { const u = neem(op(w.G), op(w.FL), op(w.C), { status() {} }, {}, D); if (u && u[0]) { fs.appendFileSync(hier(u[0].filename), u[0].payload); w.n++; w.bytes += u[0].payload.length; } };
    // auto(minuut) -> [status, W, A]
    w.door = (van, min, auto, dt = 5000) => { for (w.nu = van; w.nu < van + min * M; w.nu += dt) { const [status, W, a] = auto((w.nu - van) / M); w.G.ev_laadpaal = { status, w: W, a, ts: w.nu }; w.tik(); } };
    w.vraag = (dag, app) => { const e = leesF(op(w.G), op(w.FL), op({}), { status() {} }, app ? { app, topic: "app-laden", payload: { dag } } : { topic: "laden", dag }, D); if (!e || !e[0]) return e && e[2] && e[2].antwoord;
        let t = ""; try { t = execSync("grep -h " + hier(e[0].payload), { encoding: "utf8" }); } catch (x) { /* niets */ }
        const u = leesF(op(w.G), op(w.FL), op({}), { status() {} }, Object.assign(e[0], { payload: t }), D); return u[1] ? u[1].payload : u[2].antwoord; };
    return w;
};
{
    const w = wereld(), van = T("2026-12-28", "23:00"); w.G.ev_sessie = { start: van };
    w.door(van, 300, m => m < 2 ? [1, 0, 10] : m < 120 ? [2, 6900, 10] : m < 180 ? [1, 0, 10] : m < 270 ? [2, m < 200 ? 5500 : 6900, m < 200 ? 8 : 10] : [2, 60, 10]);
    const tussen = w.vraag("2026-12-28"); ok("tijdens het laden: de lopende sessie staat er al", tussen.sessies.length === 1 && tussen.sessies[0].loopt, tussen.sessies.length);
    delete w.G.ev_sessie; w.door(van + 300 * M, 15, () => [3, 0, 10]);
    const r = w.vraag("2026-12-28"), s = r.sessies[0];
    ok("een sessie, bij de dag waarop hij begon", r.sessies.length === 1 && w.vraag("2026-12-29").sessies.length === 0 && !s.loopt, r.sessies.length);
    ok("kWh klopt", Math.abs(s.kwh - (118 * 6.9 + 20 * 5.5 + 70 * 6.9) / 60) < 0.1, s.kwh);
    ok("begin, einde en hoogste vermogen", Math.abs(s.start - van - 2 * M) <= 10000 && Math.abs(s.stop - van - 270 * M) <= 10000 && s.piekW === 6900, [s.start - van, s.stop - van, s.piekW]);
    ok("pauze en ingestelde stroom", s.stukken.some((x, i) => i && x.t - s.stukken[i - 1].t - s.stukken[i - 1].w.length * 10000 >= 45 * M) && s.stroom.map(x => x[1]).join() === "10,8,10", [s.fase, s.stroom]);
    ok("schrijft hooguit een keer per kwartier, ongeveer 9 kB per 5 uur", w.n <= 22 && w.bytes < 11000, [w.n, w.bytes]);
    fs.appendFileSync(path.join(MAP, "laden_2026-12.jsonl"), '\n{"d":"2026-12-28","s":1,"t":2,"w":[1,2'); w.n = 0;
    w.door(van + 1200 * M, 30, () => [2, 6900, 10]); w.door(van + 1230 * M, 1, () => [0, 0, 10]);
    ok("half geschreven regel (stroomstoring) kost alleen die regel", w.vraag("2026-12-28").sessies.length === 1 && w.vraag("2026-12-29").sessies.length === 1, w.vraag("2026-12-29"));
}
{
    const w = wereld(), van = T("2026-11-10", "10:00"); w.door(van, 40, () => [2, 6900, 10]); w.FL = {}; w.C = {};   // herstart van Node-RED: het laatste stukje is weg
    w.door(van + 42 * M, 30, () => [2, 6900, 10]); w.door(van + 72 * M, 1, () => [0, 0, 10]);
    const r = w.vraag("2026-11-10"); ok("herstart tijdens het laden: blijft een sessie, hooguit een kwartier kwijt", r.sessies.length === 1 && r.sessies[0].kwh > 60 / 60 * 6.9 - 1.9 && r.sessies[0].stukken.length > 1, [r.sessies.length, r.sessies[0].kwh]);
    w.door(van + 200 * M, 20, () => [2, 3600, 6]); w.door(van + 220 * M, 1, () => [0, 0, 6]); ok("later opnieuw laden: tweede sessie", w.vraag("2026-11-10").sessies.length === 2);
    w.G.ev_doorladen = { ts: 0 }; const v2 = van + 300 * M; w.door(v2, 40, m => { if (m > 20) w.G.ev_doorladen = { ts: w.nu }; return [2, m > 20 ? 500 : 6900, 10]; }); w.door(v2 + 40 * M, 1, () => [0, 0, 10]);
    ok("doorladen staat erbij", w.vraag("2026-11-10").sessies[2].fase.some(x => x[1] === "d" && Math.abs(x[0] - v2 - 20 * M) <= 10000));
    const a = w.vraag("2026-11-10", { id: 1 }); ok("app krijgt hetzelfde", a.ok && a.sessies.length === 3 && a.stap === 10);
    ok("app: onzin geweigerd", w.vraag("2026-13-40", { id: 1 }).code === "ongeldig" && !w.vraag("x' ; rm"));
    ok("lege dag", w.vraag("2020-01-01").sessies.length === 0);
}
{
    const w = wereld(), van = T("2026-10-10", "10:00"); w.door(van, 60, () => [2, 6900, 10], 30000); w.door(van + 60 * M, 2, () => [0, 0, 10]);
    const s = w.vraag("2026-10-10").sessies[0]; ok("Node-RED kijkt maar elke 30 s: kWh klopt toch", Math.abs(s.kwh - 6.9) < 0.3, s.kwh);
}
fs.rmSync(MAP, { recursive: true }); console.log(fouten ? fouten + " FOUT" : "alles goed"); process.exit(fouten ? 1 : 0);
