// Proeven van het rekenwerk van build 70: Snel instellen (rekenen.js), systeemrendement (rendement.js), het plaatsen van de module (installeer.js)
// en het exporteren en importeren in de toegangsmodule.   node tools/beginnen/test.js
const fs = require("fs"), os = require("os"), path = require("path"), zlib = require("zlib"), { execFileSync } = require("child_process");
const lees = (n) => fs.readFileSync(path.join(__dirname, n), "utf8");
let fout = 0; const toets = (naam, ok, extra) => { console.log((ok ? "ok   " : "FOUT ") + naam + (ok ? "" : "  " + JSON.stringify(extra))); if (!ok) fout++; };

// ---- Snel instellen ----
const R = new Function(lees("rekenen.js") + "; return RESSINST;")();
const inv = (o) => Object.assign({ type: "MultiPlus-II 48/5000/70-50", fasen: 3, hoofdA: 25, aantal: 3, inA: 25, uitA: 40, kwh: 30, accuA: 300 }, o), w = (o) => R.reken(inv(o)).waarden;
toets("3-fase 5000: laden en ontladen", w().ladenDagAcSetpointW === 10900 && w().ontlaadDagAcSetpointW === -12000 && w().aansluitlimietNetKw === 13.8, w());
toets("kleine accu begrenst", w({ accuA: 100 }).ladenDagAcSetpointW === 5200 && w({ accuA: 100 }).ontlaadDagAcSetpointW === -5200, w({ accuA: 100 }));
toets("auto 's nachts: ruimte vrij", w({ auto: true }).ladenNachtAcSetpointW === 8300, w({ auto: true }));
toets("1-fase aansluiting met 1 omvormer", w({ fasen: 1, hoofdA: 35, aantal: 1, inA: 32 }).ladenDagAcSetpointW === 3600, w({ fasen: 1, hoofdA: 35, aantal: 1, inA: 32 }));
toets("nooit boven de aansluitlimiet", R.NET.every(([f, a]) => R.aantallen(f).every(n => R.T.every(t => R.ZEK.every(z => { const x = R.reken(inv({ type: t[0], fasen: f, hoofdA: a, aantal: n, inA: z, accuA: 2000 })), v = x.waarden; return x.ok && v.ladenDagAcSetpointW <= v.aansluitlimietNetKw * 1000 + 1 && -v.ontlaadDagAcSetpointW <= v.aansluitlimietNetKw * 1000 + 1 && v.ladenDagAcSetpointW >= 0; })))));
toets("eigen omvormer: hooguit 10 kW", !R.reken(inv({ type: "eigen", eigenW: 12000, eigenA: 100 })).ok && R.reken(inv({ type: "eigen", eigenW: 10000, eigenA: 100 })).ok);
toets("leeg: zegt wat er mist", R.reken({}).mist.length === 8, R.reken({}));
toets("naam van de Cerbo herkend", R.zoek("MultiPlus-II 48/5000/70-50") === 1 && R.zoek("EasySolar-II 48/5000/70-50 GX") >= 0 && R.zoek("EasySolar-II 48/5000/70-50") >= 0 && R.zoek("Quattro 48/15000/200-2x100") === -1);

// ---- systeemrendement ----
const rend = (dagen, zon, staat, extra) => {
    const DAG = 86400000, nu = new Date().setHours(12, 0, 0, 0), dv = (t) => new Date(t).toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" }), G = { stat_geladen: true, stat_dagen: {}, stat_data: { x: {} }, api_instellingen: { zon: Object.assign({ rendementPct: 85, rendAuto: true, richtingen: { Z: { aan: true, wp: 5000 } } }, zon) }, zon_rendement: staat, ress_hoofdschakelaar: { aan: true } };
    dagen.forEach((pct, i) => { const d0 = new Date(new Date(dv(nu - (i + 1) * DAG) + "T00:00:00Z").getTime() - 3600000).getTime(); G.stat_dagen[dv(nu - (i + 1) * DAG)] = Object.assign({ zonV: 17, zonR: 85, zonWp: 5000 }, (extra || {})[i]); for (let q = 0; q < 96; q++) G.stat_data.x[d0 + q * 900000] = [0, 0, pct / 100 * 20000 / 96, 0, 0]; });
    const r = new Function("global", "node", lees("rendement.js").replace("nu = Date.now()", "nu = " + nu))({ get: k => G[k], set: (k, v) => { G[k] = v; } }, { status() {} });
    return { r, pct: G.api_instellingen.zon.rendementPct, z: G.zon_rendement };
};
const gisteren = { dag: "2000-01-01" };
let x = rend([78, 78, 79, 77, 78, 78], {}, gisteren); toets("rendement: 2 procentpunt per dag omlaag", x.r && x.pct === 83 && x.z.berekend === 78, x);
x = rend([78, 78, 78, 78], {}, gisteren); toets("rendement: te weinig dagen", !x.r && x.z.berekend === null && x.z.dagen === 4, x);
x = rend([78, 78, 79, 77, 78], { rendAuto: false }, gisteren); toets("rendement: schakelaar uit, wel berekend", !x.r && x.pct === 85 && x.z.berekend === 78, x);
x = rend([78, 78, 79, 77, 78], {}, undefined); toets("rendement: na een herstart niet meteen bijstellen", !x.r && x.pct === 85 && x.z.berekend === 78, x);
x = rend([78, 78, 79, 77, 78, 20, 20, 20, 20, 20, 20, 20], {}, gisteren, Object.fromEntries([5, 6, 7, 8, 9, 10, 11].map(i => [i, { zonX: true }]))); toets("rendement: begrensde dagen tellen niet mee", x.z.berekend === 78 && x.z.dagen === 5, x);
x = rend([78, 78, 79, 77, 78], {}, gisteren, { 0: { zonR: undefined } }); toets("rendement: oude dagen zonder rendement tellen niet mee", x.z.dagen === 4, x);

// ---- module plaatsen ----
const CERBO = path.join(__dirname, "..", "..", "cerbo"), bron = Object.fromEntries(["ress-toegang.js", "ress-toegang-qrcode.js"].map(n => [n, fs.readFileSync(path.join(CERBO, n))]));
const versie = /const VERSIE = '([\d.]+)'/.exec(bron["ress-toegang.js"])[1];
const script = lees("installeer.js").replace("__MODULE__", versie).replace("__BESTANDEN__", JSON.stringify(Object.fromEntries(Object.entries(bron).map(([n, b]) => [n, zlib.gzipSync(b).toString("base64")]))));
const plaats = (vooraf) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "ress-")); Object.entries(vooraf).forEach(([n, t]) => fs.writeFileSync(path.join(d, n), t)); fs.writeFileSync(path.join(d, "i.js"), script); const uit = execFileSync(process.execPath, [path.join(d, "i.js")], { encoding: "utf8" });
    const l = () => { const u = execFileSync(process.execPath, ["-e", `const m=require(${JSON.stringify(d + "/settings-user.js")});console.log(JSON.stringify(Object.keys(m)),JSON.stringify(Object.keys(m.functionGlobalContext||{})),JSON.stringify(Object.keys(m.dashboard||{})));process.exit()`], { encoding: "utf8" }); return u; }; return { d, uit, l, f: fs.readdirSync(d), s: (n) => fs.readFileSync(path.join(d, n), "utf8") }; };
let p = plaats({}); toets("module: lege Cerbo", /RESS-KLAAR/.test(p.uit) && p.f.includes("settings-user.js") && !p.f.includes("i.js") && !p.f.some(n => /bak|ress$|tmp/.test(n)) && /ressToegang/.test(p.l()), [p.uit, p.f]);
p = plaats({ "settings-user.js": "module.exports = { ...require('./ress-toegang.js') };", "ress-toegang.js": "const VERSIE = '1.2.5'; module.exports = {};", "ress-toegang-qrcode.js": bron["ress-toegang-qrcode.js"] });
toets("module: 1.2.5 bijgewerkt met back-up, settings-user.js blijft", /RESS-KLAAR/.test(p.uit) && p.s("ress-toegang.js").includes(versie) && p.f.filter(n => /bak-/.test(n)).length === 1 && p.s("settings-user.js").startsWith("module.exports = { ...req"), [p.uit, p.f]);
p = plaats({ "settings-user.js": "// eigen\nmodule.exports = { credentialSecret: 'abc', functionGlobalContext: { os: 1 } }" }); toets("module: eigen instellingen blijven staan", /RESS-KLAAR/.test(p.uit) && /credentialSecret/.test(p.l()) && /"os","ressToegang"/.test(p.l()) && p.s("settings-user.js").startsWith("// eigen"), [p.uit, p.l()]);
p = plaats({ "settings-user.js": "module.exports = { kapot" }); toets("module: kapot settings-user.js niet aangeraakt", /RESS-FOUT: instellingen/.test(p.uit) && p.s("settings-user.js") === "module.exports = { kapot", [p.uit, p.f]);
p = plaats({ "settings-user.js": "module.exports = { dashboard: { middleware: (q, r, n) => n() } }" }); toets("module: eigen beveiliging niet overschreven", /RESS-FOUT: instellingen/.test(p.uit) && !/ress-toegang/.test(p.s("settings-user.js")), p.uit);
p = plaats({ "settings-user.js": "module.exports = { ...require('./ress-toegang.js') };", "ress-toegang.js": "const VERSIE = '9.0.0'; module.exports = {};" }); toets("module: nieuwere versie blijft staan", /RESS-KLAAR/.test(p.uit) && p.s("ress-toegang.js").includes("9.0.0"), p.uit);

// ---- exporteren en importeren ----
(async () => {
    process.env.RESS_TOEGANG_BESTAND = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "ress-")), "t.json");
    const T = require(path.join(CERBO, "ress-toegang.js")).functionGlobalContext.ressToegang, inst = { a: 1 }; let over = null;
    T.zetFlows({ exporteer: () => inst, controleer: () => ({ fouten: [], regels: [{ l: "A", nu: "0", w: "1" }] }), neemOver: (b) => { over = b; return { ok: true, aantal: 1 }; } });
    T.opdracht({ actie: "nieuw", naam: "Robin", rol: "beheerder", pincode: "1357" }, "proef");
    const b = { naam: "Robin", pincode: "1357" }, e = await T.appExport(b), t = JSON.stringify(e);
    toets("export: versleuteld, geen pincode of inhoud leesbaar", e.ok && !/1357|"a":1|Robin/.test(JSON.stringify(e.bestand)) && /^RESS-Backup_(Pre-release-1\.0\.0_)?build\d+_\d{4}-\d\d-\d\d_\d{4}\.json$/.test(e.naam), t.slice(0, 200));
    let i = await T.appImport({ ...b, bestand: e.bestand }); toets("import: eigen pincode opent vanzelf", i.ok && i.account.naam === "Robin", i);
    toets("import: niet zonder overnemen gewijzigd", over === null); const n = await T.appImport({ ...b, token: i.token }); toets("import: overgenomen", n.ok && over.a === 1, n); toets("import: token werkt één keer", !(await T.appImport({ ...b, token: i.token })).ok);
    T.opdracht({ actie: "nieuw", naam: "Kim", rol: "beheerder", pincode: "2468" }, "proef"); const k = { naam: "Kim", pincode: "2468" };
    i = await T.appImport({ ...k, bestand: e.bestand }); toets("import: andere pincode wordt gevraagd", !i.ok && i.code === "pincode" && !i.fout, i);
    i = await T.appImport({ ...k, bestand: e.bestand, bestandPincode: "1357" }); toets("import: met de pincode van het bestand", i.ok, i);
    const kapot = { ...e.bestand, data: "AAAA" + e.bestand.data.slice(4) }; i = await T.appImport({ ...b, bestand: kapot }); toets("import: gewijzigd bestand geweigerd", !i.ok, i);
    for (let j = 0; j < 5; j++) i = await T.appImport({ ...k, bestand: e.bestand, bestandPincode: "0000" }); toets("import: 5 keer fout is 15 minuten wachten", i.code === "geblokkeerd" && i.min === 15, i);
    toets("import: ook de goede pincode wacht dan", (await T.appImport({ ...k, bestand: e.bestand, bestandPincode: "1357" })).code === "geblokkeerd"); toets("import: iets anders geweigerd", !(await T.appImport({ ...b, bestand: { x: 1 } })).ok);
    // build 72: importeren zonder Beheerder (nieuwe Cerbo), en elk verschil apart
    const nieuweCerbo = () => { process.env.RESS_TOEGANG_BESTAND = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "ress-")), "t.json"); const f = path.join(CERBO, "ress-toegang.js"); delete require.cache[require.resolve(f)];
        const X = require(f).functionGlobalContext.ressToegang; X.zetFlows({ exporteer: () => inst, controleer: () => ({ fouten: [], regels: [] }), neemOver: () => ({ ok: true, aantal: 1 }) }); return X; };
    const L = nieuweCerbo(); i = await L.appImport({ bestand: { ...e.bestand, app: { v: 1 } } }); toets("lege Cerbo, app: vraagt de pincode van het bestand", !i.ok && i.code === "pincode", i);
    i = await L.appImport({ bestand: e.bestand, bestandPincode: "1357" }); toets("lege Cerbo, app: bestand gaat open, het account staat bij de verschillen", i.ok && i.account.regels.some(x => x.w === "Robin"), i);
    const tok = i.token, L2 = nieuweCerbo(); i = await L2.appImport({ bestand: e.bestand, bestandPincode: "1357" }); L2.opdracht({ actie: "nieuw", naam: "Sam", rol: "beheerder", pincode: "2468" }, "proef");
    toets("is er intussen een Beheerder, dan niet overnemen zonder pincode", (await L2.appImport({ token: i.token })).code === "beheerder" && !L2.lijst()[0].geblokkeerdMin && !L2.lijst().some(a => a.naam === "Robin"));
    const o2 = await L.appImport({ token: tok }), s2 = L.status(); toets("lege Cerbo, app: Beheerder uit het bestand, Toegang en Pincode vragen aan", o2.ok && s2.actieveBeheerders === 1 && s2.hoofd && s2.pincode && L.controleerBeheerder("Robin", "1357").ok, s2);
    toets("exporteren vraagt altijd een Beheerder", !(await nieuweCerbo().appExport({})).ok);
    i = await L.appImport({ ...b, bestand: e.bestand }); toets("zelfde Cerbo: geen verschillen in het account", i.ok && i.account.regels.length === 0, i.account);
    const G = { victron_blok_instellingen: { accuCapaciteitKwh: 30 }, api_instellingen: { zon: { aan: false, key: "geheim-1111", url: "https://a.nl/x?key=geheim", richtingen: { Z: { aan: true, wp: 4000, hoek: 35 } } } }, ev_instellingen: { autos: [{ id: "a", naam: "Een", cap: 60, verlies: 10, n: 1 }, { id: "b", naam: "Twee", cap: 40, verlies: 10 }], gekozen: "a" }, omvormers_instellingen: { aantal: 3 }, verversen: { scherm: { energie: 5 } }, ui_taal: "en", ui_vertalingen: { en: { "Autoprofiel": "Car profile" } } };
    let F = null; G.ressToegang = { zetFlows: (x) => { F = x; } };
    new Function("msg", "node", "global", "context", fs.readFileSync(path.join(__dirname, "bundel.js"), "utf8"))({}, { status() {}, send() {} }, { get: (k) => G[k], set: (k, v) => { G[k] = v; } }, { get() {}, set() {} });
    toets("verschillen: geen", F.controleer(F.exporteer()).regels.length === 0, F.controleer(F.exporteer()).regels);
    const nw = F.exporteer(), z = nw.api_instellingen.zon; z.aan = true; z.key = "ander-1111"; z.url = "https://a.nl/x?key=anders"; z.richtingen.Z.wp = 5000;
    nw.ev_instellingen = { autos: [{ id: "a", naam: "Een", cap: 77, verlies: 10, n: 1 }], gekozen: "a" }; nw.omvormers_instellingen = { aantal: 6 }; nw.verversen = { scherm: { energie: 10 } }; nw.victron_blok_instellingen.accuCapaciteitKwh = 45;
    const vr = F.controleer(nw, { app: true }).regels, t2 = JSON.stringify(vr); toets("verschillen: elk veld apart", vr.length === 9 && /77 kWh/.test(t2) && /vervalt/.test(t2) && /5000 Wp/.test(t2) && /"nu":"3","w":"6"/.test(t2) && /10 s/.test(t2), vr);
    toets("verschillen: geen sleutels te zien", !/geheim|ander-|key=/.test(t2) && /gewijzigd/.test(t2), vr); toets("verschillen: app Nederlands, dashboard in de gekozen taal", /Autoprofiel/.test(t2) && /Car profile/.test(JSON.stringify(F.controleer(nw).regels)));
    // build 73: de app moet ook bij "module" en "bewaar" een Beheerder meesturen, met een oude en een nieuwe toegangsmodule; zonder Beheerder of module niet
    const flow5 = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "flows", "aangepast", "5.0 Dashboard Taal en Vertaling.json"), "utf8")), code = flow5.find(n => n.type === "function" && /Opdracht van de app die iets wijzigt/.test(n.func)).func.replace(/^\/\/ >>> dicht[\s\S]*?\/\/ <<< dicht\n/, "");
    const app = (T, c) => { const G = { ressToegang: T, ress_installatie: { nodig: false }, ui_taal: "en", ui_vertalingen: { en: {} } }, m = new Map(); let r = null;
        const node = { status() {}, warn() {}, send(x) { r = r || x; } }, win = { get: (k) => G[k], set: (k, v) => { G[k] = v; } }, los = { get: (k) => m.get(k), set: (k, v) => m.set(k, v) };
        const u = new Function("msg", "node", "global", "flow", "context", "setTimeout", code)({ app: { t: 1 }, topic: "app", payload: c }, node, win, los, los, () => 0) || r; return { antwoord: u && u[7] && u[7].antwoord, module: !!(u && u[6]), formulier: !!(u && (u[4] || u[5])) }; };
    const N1 = nieuweCerbo(); N1.opdracht({ actie: "nieuw", naam: "Robin", rol: "beheerder", pincode: "1357" }, "proef"); N1.opdracht({ actie: "nieuw", naam: "Kim", rol: "gebruiker", pincode: "2468" }, "proef");
    const oudT = { status: () => Object.assign({}, N1.status(), { versie: "1.2.5" }), lijst: N1.lijst, controleerBeheerder: N1.controleerBeheerder }, goed = { naam: "Robin", pincode: "1357" };
    for (const [wat, T] of [["nieuwe", N1], ["oude", oudT]]) {
        for (const actie of ["module", "bewaar"]) { const z = app(T, { actie }); toets(`app ${actie}, ${wat} module: zonder Beheerder geweigerd`, z.antwoord && z.antwoord.code === "beheerder" && !z.antwoord.ok && z.antwoord.fout && !z.module && !z.formulier, z); }
        const g = app(T, { actie: "module", beheerder: { naam: "Kim", pincode: "2468" } }); toets(`app module, ${wat} module: een Gebruiker mag niet`, !g.module && !g.antwoord.ok, g);
        toets(`app module, ${wat} module: met Beheerder wel`, app(T, { actie: "module", beheerder: goed }).module); toets(`app module, ${wat} module: ook met het id`, app(T, { actie: "module", beheerder: { id: N1.lijst().find(x => x.naam === "Robin").id, pincode: "1357" } }).module); }
    let pf = app(N1, { actie: "module", beheerder: { naam: "Robin", pincode: "0000" } }).antwoord; toets("app module: foute pincode heeft code pincode en een tekst, zonder over", pf.code === "pincode" && pf.fout && pf.over === undefined, pf);
    for (let j = 0; j < 5; j++) pf = app(N1, { actie: "module", beheerder: { naam: "Robin", pincode: "0000" } }).antwoord; toets("app module: na 5 keer fout geblokkeerd, ook met de goede pincode", pf.code === "geblokkeerd" && app(N1, { actie: "module", beheerder: goed }).antwoord.code === "geblokkeerd", pf);
    toets("app module: zonder toegangsmodule of zonder Beheerder mag het", app(undefined, { actie: "module" }).module && app(nieuweCerbo(), { actie: "module" }).module);
    console.log(fout ? `${fout} fout` : "alles goed"); process.exit(fout ? 1 : 0);
})();
