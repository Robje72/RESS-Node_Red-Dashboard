// Proeven van backups, SD-kaart en veilig schrijven (build 73), met nagebootste kaarten in een tijdelijke map.   node tools/opslag/test.js
const fs = require("fs"), os = require("os"), path = require("path"), CERBO = path.join(__dirname, "..", "..", "cerbo", "ress-toegang.js");
let fouten = 0; const ok = (naam, goed, extra) => { if (!goed) fouten++; console.log((goed ? "ok   " : "FOUT ") + naam + (goed ? "" : "  " + JSON.stringify(extra))); };
const wacht = (ms) => new Promise(r => setTimeout(r, ms));
const nieuwe = () => { process.env.RESS_TOEGANG_BESTAND = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "ress-")), "t.json"); delete require.cache[require.resolve(CERBO)]; return require(CERBO).functionGlobalContext.ressToegang; };
const M = nieuwe()._test, { maakOpslag } = M;
// Een Cerbo met een SD-kaart (mmcblk0), een stick (sda1) en het interne geheugen (mmcblk1)
function wereld() {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), "ress-")), w = { d, nu: Date.parse("2026-12-28T10:00:00Z"), meldingen: [], kaarten: {}, vol: null, opvraag: {} };
    fs.mkdirSync(d + "/blok/mmcblk0/device", { recursive: true }); fs.writeFileSync(d + "/blok/mmcblk0/device/type", "SD\n"); fs.mkdirSync(d + "/ress-statistieken");
    w.koppel = (dev, naam, opties) => { fs.mkdirSync(d + "/kaart/" + naam, { recursive: true }); w.kaarten[dev] = [naam, opties || "rw"]; w.schrijf(); return d + "/kaart/" + naam; };
    w.weg = (dev) => { delete w.kaarten[dev]; w.schrijf(); };
    w.schrijf = () => fs.writeFileSync(d + "/mounts", `/dev/mmcblk1p2 / ext4 rw 0 0\n/dev/mmcblk1p5 /data ext4 rw 0 0\n/dev/mmcblk1p7 ${d}/kaart/intern ext4 rw 0 0\n` + Object.entries(w.kaarten).map(([k, [n, o]]) => `/dev/${k} ${d}/kaart/${n} vfat ${o},relatime 0 0\n`).join(""));
    w.schrijf(); w.gebruikt = 10;
    w.maak = (extra) => maakOpslag(Object.assign({ map: d + "/ress-backups", statMap: d + "/ress-statistieken", mounts: d + "/mounts", blok: d + "/blok", mediaPad: /\/kaart\//, tik: 5, nu: () => w.nu, meld: (n, t) => w.meldingen.push(n + ": " + t),
        statfs: async () => ({ blocks: 1000, bavail: 1000 - w.gebruikt * 10, bsize: 1048576 }), schijfFout: (p) => { if (w.vol && p.startsWith(w.vol)) throw Object.assign(new Error("vol"), { code: "ENOSPC" }); } }, extra));
    w.stat = (n, o) => fs.writeFileSync(`${d}/ress-statistieken/${n}.json`, JSON.stringify(o));
    return w;
}
const S = M.exportSleutel("1357");
const backup = async (n) => Object.assign(M.versleutel({ n }, await S), { build: "Build 73 · Release", gemaakt: new Date(Date.parse("2026-12-20T09:00:00Z") + n * 86400000).toISOString() });
const doos = (r, plek) => (r.plekken.find(p => p.plek === plek) || {});
(async () => {
    let w = wereld(), O = w.maak(), r; O.zetFlow({ tijdzone: "Europe/Amsterdam" }); O.stop();
    const maken = (plek, n) => O.doe("maken", { plek, door: "Robin", maker: async () => ({ ok: true, bestand: await backup(n) }) });
    r = await O.doe("lijst"); ok("lege Cerbo: alleen de Cerbo, geen backups, intern geheugen telt niet mee", r.ok && r.plekken.length === 1 && r.max === 5 && r.plekken[0].backups.length === 0, r);
    for (let n = 1; n <= 5; n++) r = await maken("cerbo", n);
    ok("5 backups, nieuwste eerst, met naam, build en maker", doos(r, "cerbo").backups.length === 5 && doos(r, "cerbo").backups[0].naam === "RESS-Backup_build73_2026-12-25_1000.json" && doos(r, "cerbo").backups[0].door === "Robin" && !("id" in doos(r, "cerbo").backups[0]), r);
    r = await maken("cerbo", 6); ok("6e backup: vol, niets gewist", r.code === "vol" && r.vrij === 0 && doos(await O.doe("lijst"), "cerbo").backups.length === 5, r);
    ok("bestand alleen leesbaar voor Node-RED, geen tijdelijke bestanden, maker niet in het bestand", (fs.statSync(w.d + "/ress-backups/RESS-Backup_build73_2026-12-25_1000.json").mode & 0o777) === 0o600 && !fs.readdirSync(w.d + "/ress-backups").some(x => /tmp/.test(x)) && !/Robin/.test(fs.readFileSync(w.d + "/ress-backups/RESS-Backup_build73_2026-12-25_1000.json", "utf8")));
    const usb = w.koppel("sda1", "stick"); fs.mkdirSync(usb + "/foto"); fs.writeFileSync(usb + "/log.csv", "victron"); r = await O.doe("lijst");
    ok("stick: aanwezig en beschrijfbaar", doos(r, "sda1").soort === "usb" && doos(r, "sda1").schrijfbaar && doos(r, "sda1").naam === "USB-stick" && doos(r, "sda1").vrijMb === 900, r.plekken);
    const namen = doos(r, "cerbo").backups.map(x => x.naam);
    r = await O.doe("kopieren", { van: "cerbo", naar: "sda1", namen: namen.slice(0, 2) }); ok("naar de stick kopiëren, origineel blijft staan", r.gekopieerd.length === 2 && doos(r, "sda1").backups.length === 2 && doos(r, "cerbo").backups.length === 5, r);
    r = await O.doe("kopieren", { van: "cerbo", naar: "sda1", namen: namen.slice(1, 3) }); ok("dezelfde backup niet twee keer", r.gekopieerd.length === 1 && r.overgeslagen.length === 1 && doos(r, "sda1").backups.length === 3, r);
    r = await O.doe("wissen", { plek: "cerbo", namen: ["../t.json"] }); ok("wissen: alleen namen uit de lijst", r.code === "ongeldig");
    r = await O.doe("wissen", { plek: "cerbo", namen: namen.slice(3) }); ok("wissen op de Cerbo", r.gewist === 2 && doos(r, "cerbo").backups.length === 3, r);
    for (let n = 11; n < 14; n++) { const b = await backup(n); fs.writeFileSync(`${usb}/ress-backups/ress-instellingen_build72 (${n}).json`, JSON.stringify(b)); }
    r = await O.doe("lijst"); const vreemd = doos(r, "sda1").backups.filter(x => !x.door).map(x => x.naam); ok("backups van een andere bron staan in de lijst, zonder maker", vreemd.length === 3, r.plekken[1]);
    r = await O.doe("kopieren", { van: "sda1", naar: "cerbo", namen: vreemd }); ok("naar de Cerbo: past niet, dan niets gekopieerd", r.code === "vol" && r.vrij === 2 && doos(await O.doe("lijst"), "cerbo").backups.length === 3, r);
    r = await O.doe("kopieren", { van: "sda1", naar: "cerbo", namen: vreemd.slice(0, 1) }); ok("naar de Cerbo met een eigen bestandsnaam", r.ok && doos(r, "cerbo").backups.some(x => /^RESS-Backup_build73_2027-/.test(x.naam)), r);
    r = await O.doe("ophalen", { plek: "cerbo", naam: doos(r, "cerbo").backups[0].naam }); ok("ophalen geeft het bestand", r.ok && r.bestand.ress === "instellingen");
    const los = Object.assign(await backup(20), { app: { v: 1, data: "abc" }, pad: "../../x" }); r = await O.doe("toevoegen", { bestand: los }); ok("bestand toevoegen, met het deel van de app, onbekende velden vervallen", r.ok && !r.overgeslagen, r);
    const terug = await O.doe("ophalen", { plek: "cerbo", naam: r.naam }); ok("deel van de app ongewijzigd terug", terug.bestand.app.data === "abc" && !("pad" in terug.bestand), terug);
    ok("nog een keer toevoegen: overgeslagen", (await O.doe("toevoegen", { bestand: los })).overgeslagen === true);
    ok("toevoegen als het vol is", (await O.doe("toevoegen", { bestand: await backup(21) })).code === "vol");
    for (const [n, b] of [["leeg", {}], ["te nieuw", { ...los, v: 2 }], ["geen base64", { ...los, data: "<x>" }], ["geen datum", { ...los, gemaakt: "x" }], ["te groot", { ...los, tag: los.tag, data: "A".repeat(1600000) }]]) { r = await O.doe("toevoegen", { bestand: b }); ok("ongeldig bestand geweigerd: " + n, r.code === "ongeldig" && r.fout, r); }
    w.vol = usb; r = await maken("sda1", 30); ok("stick vol: reden, geen half bestand", r.code === "media" && /geen ruimte/.test(r.fout) && !fs.readdirSync(usb + "/ress-backups").some(x => /tmp/.test(x)), r); w.vol = null;
    w.koppel("sda1", "stick", "ro"); r = await maken("sda1", 31); ok("alleen-lezen: reden", r.code === "media" && /niet schrijven/.test(r.fout), r);
    w.weg("sda1"); ok("stick weg", (await maken("sda1", 32)).code === "media" && (await O.doe("kopieren", { van: "cerbo", naar: "sda1", namen: [namen[0]] })).code === "media" && !fs.existsSync(w.d + "/kaart/x"));
    ok("onbekende plek", (await maken("../x", 1)).code === "ongeldig" && (await O.doe("constructor")).code === "onbekend"); ok("andere bestanden op de stick niet aangeraakt", fs.readFileSync(usb + "/log.csv", "utf8") === "victron" && fs.existsSync(usb + "/foto"));

    // ---- SD-kaart ----
    w = wereld(); O = w.maak(); O.zetFlow({ tijdzone: "Europe/Amsterdam" }); O.stop(); const kijk = async (min) => { w.nu += (min || 5) * 60000; await O.controle(); return O.kaart(); };
    w.stat("2026-12", { 100: [1], 200: [2] }); w.stat("dagen_2026", { "2026-12-27": { cel: [3, 3.3] } });
    ok("geen kaart: niets", await kijk() === null && !w.meldingen.length);
    const sd = w.koppel("mmcblk0p1", "sd"), K = sd + "/ress-backups/statistieken/"; let k = await kijk();
    ok("nieuwe kaart: in gebruik, nummer, meteen een kopie", k && /^[0-9a-f]{12}$/.test(k.nummer) && k.aanwezig && k.schrijfbaar && k.probleem === null && k.kopieTs === w.nu && k.stand === "gebruik" && fs.readdirSync(K).join() === "2026-12.json,dagen_2026.json", k);
    w.stat("2026-12", { 100: [1], 200: [2], 300: [3] }); k = await kijk(); ok("overdag geen nieuwe kopie", !/300/.test(fs.readFileSync(K + "2026-12.json", "utf8")));
    w.nu = Date.parse("2026-12-29T00:30:00Z"); await kijk(); ok("voor 02:00 nog niet", !/300/.test(fs.readFileSync(K + "2026-12.json", "utf8"))); w.nu = Date.parse("2026-12-29T01:10:00Z"); k = await kijk(); ok("'s nachts wel", /300/.test(fs.readFileSync(K + "2026-12.json", "utf8")) && k.kopieTs === w.nu, k);
    w.stat("2026-12", { 300: [9] }); w.nu += 86400000; await kijk(); ok("wat op de Cerbo ontbreekt blijft op de kaart staan, de Cerbo gaat voor", fs.readFileSync(K + "2026-12.json", "utf8") === '{"100":[1],"200":[2],"300":[9]}', fs.readFileSync(K + "2026-12.json", "utf8"));
    fs.writeFileSync(w.d + "/ress-statistieken/2026-12.json", "{kapot"); w.nu += 86400000; await kijk(); ok("kapot bestand op de Cerbo komt niet over de kopie heen", JSON.parse(fs.readFileSync(K + "2026-12.json", "utf8"))[100][0] === 1);
    // terughalen
    const geh = {}; O.zetFlow({ tijdzone: "Europe/Amsterdam", neemGeschiedenis: (n, j) => { geh[n] = j; return n[0] === "2" ? { kwartieren: 3 } : { dagen: 1 }; }, klaarGeschiedenis: (u) => { geh.klaar = u; } }); O.stop();
    r = await O.doe("geschiedenisTerug"); ok("geschiedenis terughalen", r.ok && r.kwartieren === 3 && r.dagen === 1 && geh.klaar && geh["dagen_2026"], r);
    // laadgrafieken (build 75, module 1.3.0): regel voor regel, niets dubbel, niets weg
    { const L = "/laden_2026-12.jsonl", H = w.d + "/ress-statistieken" + L, a = '{"d":"2026-12-28","t":1}', b = '{"d":"2026-12-29","t":2}', c = '{"d":"2026-12-29","t":3}';
        const regels = (f) => fs.readFileSync(f, "utf8").split("\n").filter(Boolean).sort().join();
        fs.writeFileSync(H, "\n" + a + "\n\n" + b + "\n"); w.nu += 86400000; await kijk(); ok("laadgrafiek naar de kaart", regels(K + L) === [a, b].join(), regels(K + L));
        fs.writeFileSync(H, "\n" + b + "\n\n" + c + "\n"); w.nu += 86400000; await kijk(); ok("laadgrafiek: wat op de Cerbo ontbreekt blijft op de kaart", regels(K + L) === [a, b, c].join(), regels(K + L));
        fs.unlinkSync(H); r = await O.doe("geschiedenisTerug"); ok("laadgrafiek terughalen", r.ok && regels(H) === [a, b, c].join(), r);
        r = await O.doe("geschiedenisTerug"); ok("nog een keer terughalen: niets dubbel", r.ok && regels(H) === [a, b, c].join(), r); fs.unlinkSync(H); }
    // problemen
    w.gebruikt = 74; k = await kijk(); ok("74%: geen melding", !k.probleem); w.gebruikt = 75; k = await kijk(); ok("75%: eerste keer nog niet", !k.probleem && k.pct === 75, k); k = await kijk(); ok("75%: tweede keer wel", k.probleem === "vol75" && !k.gezien && /75% vol/.test(k.tekst) && k.sinds === w.nu, k);
    const n0 = w.meldingen.length; await kijk(); ok("één melding per wijziging", w.meldingen.length === n0 && /75% vol/.test(w.meldingen[n0 - 1]), w.meldingen);
    r = await O.doe("kaartGezien"); ok("Begrepen", r.sdKaart.gezien === true); w.gebruikt = 90; k = await kijk(); ok("90%: opnieuw", k.probleem === "vol75" && !k.gezien, k); await O.doe("kaartGezien");
    w.vol = sd; k = await kijk(); ok("vol: meteen, opnieuw melden", k.probleem === "vol" && !k.gezien, k); w.vol = null; w.gebruikt = 20; k = await kijk(7 * 60); ok("weer ruimte: voorbij, met melding", !k.probleem && /voorbij/.test(w.meldingen[w.meldingen.length - 1]), [k, w.meldingen]);
    w.weg("mmcblk0p1"); k = await kijk(); ok("kaart weg: eerste keer nog niet", !k.probleem && !k.aanwezig, k); k = await kijk(); ok("kaart weg: probleem", k.probleem === "weg" && k.totaalMb === null && /laatste kopie/.test(k.tekst), k);
    O.stop(); O = w.maak(); O.zetFlow({ tijdzone: "Europe/Amsterdam" }); O.stop(); let n1 = w.meldingen.length; k = await kijk(1); ok("herstart zonder kaart: in de eerste 5 minuten geen probleem", k && !k.probleem, k); await kijk(); k = await kijk(); ok("daarna wel, zonder tweede melding", k.probleem === "weg" && w.meldingen.length === n1, [k, w.meldingen.slice(n1)]);
    w.koppel("mmcblk0p1", "sd"); k = await kijk(); ok("kaart terug: voorbij", !k.probleem && k.aanwezig);
    w.koppel("mmcblk0p1", "sd2"); const nr1 = k.nummer; k = await kijk(); ok("andere kaart: gewoon overnemen", k.nummer !== nr1 && !k.probleem && k.kopieTs === w.nu, k);
    w.koppel("mmcblk0p1", "sd2", "ro"); await kijk(); k = await kijk(); ok("alleen-lezen: schrijven", k.probleem === "schrijven" && !k.schrijfbaar, k);
    r = await O.doe("kaartVergeten"); ok("kaart niet meer gebruiken", r.ok && r.sdKaart === null); await kijk(); k = await kijk(); ok("daarna: niet te gebruiken, geen probleem", k.stand === "ongeschikt" && k.reden === "schrijven" && k.probleem === null, k); w.koppel("mmcblk0p1", "sd2"); k = await kijk(); ok("werkt er weer een kaart, dan doet RESS weer mee", k && k.aanwezig && !k.probleem, k);
    // Kaart waarop RESS nooit mocht schrijven (FAT: alleen root). Geen probleem en dus geen pop-up, wel de reden en één melding
    const echteMkdir = fs.promises.mkdir, dicht = new Set(); fs.promises.mkdir = async (p, o) => { if ([...dicht].some(x => String(p).startsWith(x))) throw Object.assign(new Error("EACCES"), { code: "EACCES" }); return echteMkdir(p, o); };
    { const v = wereld(), P = v.maak(); P.zetFlow({ tijdzone: "Europe/Amsterdam" }); P.stop(); const fat = v.koppel("mmcblk0p1", "fat"); dicht.add(fat); const zie = async () => { v.nu += 400000; await P.controle(); return P.kaart(); };
        let x = await zie(); ok("FAT: meteen niet te gebruiken, zonder probleem", x.stand === "ongeschikt" && x.reden === "rechten" && x.probleem === null && x.aanwezig && !x.schrijfbaar && x.totaalMb > 0 && /ext4/.test(x.tekst) && /hoofdstuk 8/.test(x.tekst), x);
        await zie(); await zie(); ok("één melding", v.meldingen.length === 1 && /mag niet op deze SD-kaart schrijven/.test(v.meldingen[0]), v.meldingen);
        const l = await P.doe("lijst"); ok("backup op de Cerbo werkt gewoon", doos(l, "cerbo").schrijfbaar && !doos(l, "mmcblk0p1").schrijfbaar && (await P.doe("maken", { plek: "cerbo", maker: async () => ({ ok: true, bestand: await backup(1) }) })).ok, l);
        P.stop(); const P2 = v.maak(); P2.zetFlow({ tijdzone: "Europe/Amsterdam" }); P2.stop(); await P2.controle(); ok("herstart: geen tweede melding", v.meldingen.length === 1 && P2.kaart().stand === "ongeschikt", v.meldingen);
        dicht.clear(); v.nu += 400000; await P2.controle(); ok("na formatteren met eigen map: in gebruik", P2.kaart().stand === "gebruik" && P2.kaart().schrijfbaar && P2.kaart().reden === null, P2.kaart());
        dicht.add(v.koppel("mmcblk0p1", "fat2")); await P2.controle(); ok("andere kaart die niet kan: geen probleem", P2.kaart().stand === "ongeschikt" && P2.kaart().probleem === null, P2.kaart()); P2.stop(); fs.promises.mkdir = echteMkdir; }
    // afmelden
    let gevraagd = 0; O.zetFlow({ tijdzone: "Europe/Amsterdam", uitwerpen: () => { gevraagd++; return true; } }); O.stop();
    r = await O.doe("kaartAfmelden", { door: "Robin" }); ok("afmelden: bezig, nog niet uithalen", r.sdKaart.stand === "afmelden" && !r.sdKaart.magEruit && gevraagd === 1, r); await wacht(30); ok("wacht op de Cerbo", O.kaart().stand === "afmelden");
    ok("schrijven kan niet meer", (await O.doe("maken", { plek: "mmcblk0p1", maker: async () => ({ ok: true, bestand: await backup(1) }) })).code === "media" && !doos(await O.doe("lijst"), "mmcblk0p1").schrijfbaar);
    w.weg("mmcblk0p1"); await wacht(40); k = O.kaart(); ok("losgelaten: mag eruit", k.stand === "afgemeld" && k.magEruit && /mag de kaart eruit/.test(k.tekst), k); k = await kijk(); k = await kijk(); ok("afgemeld en weg: geen probleem", k.stand === "afgemeld" && k.probleem === null && k.magEruit, k);
    r = await O.doe("kaartGebruiken"); ok("weer gebruiken zonder kaart: uitleg", r.code === "media" && /opnieuw/.test(r.fout));
    O.stop(); O = w.maak(); O.zetFlow({ uitwerpen: () => true }); O.stop(); w.koppel("mmcblk0p1", "sd2"); const voor = fs.readdirSync(w.d + "/kaart/sd2/ress-backups").join(); k = await kijk(); ok("na herstart weer aangekoppeld: niet gebruiken, niet uithalen", k.stand === "afgemeld" && !k.magEruit && /gebruikt de kaart weer/.test(k.tekst) && fs.readdirSync(w.d + "/kaart/sd2/ress-backups").join() === voor, k);
    r = await O.doe("kaartAfmelden"); w.nu += 61000; await wacht(40); k = O.kaart(); ok("Cerbo laat niet los binnen 60 s", k.stand === "afgemeld" && !k.magEruit && /niet gelukt/.test(k.tekst) && /Eject/.test(k.tekst), k);
    r = await O.doe("kaartGebruiken"); ok("weer gebruiken", r.ok && r.sdKaart.stand === "gebruik" && r.sdKaart.schrijfbaar, r); w.weg("mmcblk0p1"); ok("afmelden zonder kaart", (await O.doe("kaartAfmelden")).code === "media");
    O.stop();

    // ---- veilig schrijven (tabblad 2.0 en 3.0) ----
    const nodeFn = (n, vars) => { const code = fs.readFileSync(path.join(__dirname, n), "utf8").replace("__VAST__", vars.vast || "null"), C = {}; return new Function("msg", "node", "context", "global", "flow", code).bind(null); };
    const op = (o) => ({ get: (x) => o[x], set: (x, v) => { o[x] = v; } }), stil = { status() {}, warn() {}, send() {} };
    const sch = nodeFn("schrijven.js", {}), C = {}, doe = (m) => sch(m, stil, op(C), op({}), op({}));
    let a = doe({ filename: "/x/2026-12.json", payload: "een" }); ok("schrijven: eerst een tijdelijk bestand", a[0].filename === "/x/2026-12.json.tmp" && a[0].payload === "een" && !a[1], a);
    ok("intussen komt een nieuwere versie: die wacht", doe({ filename: "/x/2026-12.json", payload: "twee" }) === null && doe({ filename: "/x/2026-12.json", payload: { n: 3 } }) === null); const ander = doe({ filename: "/x/dagen_2026.json", payload: "d" }); ok("een ander bestand wacht niet", !!ander[0]);
    a = doe(a[0]); ok("daarna hernoemen", !a[0] && a[1].payload === "'/x/2026-12.json.tmp' '/x/2026-12.json'", a); a = doe(Object.assign({}, a[1], { payload: { code: 0 } })); ok("dan alleen de laatste versie", a[0].payload === '{"n":3}', a);
    a = doe(doe(a[0])[1]); ok("klaar", a === null || a[0] === null, a); ok("onleesbaar bestand opzij", doe({ filename: "/x/a.json", opzij: "/x/a.json.kapot" })[1].payload === "'/x/a.json' '/x/a.json.kapot'");
    const vast = nodeFn("schrijven.js", { vast: '"/x/inst.json"' })({ payload: { a: 1 }, filename: "/elders" }, stil, op({}), op({}), op({})); ok("vaste bestandsnaam voor de instellingen", vast[0].filename === "/x/inst.json.tmp" && vast[0].payload === '{"a":1}');
    // ---- geschiedenis terughalen in de flow ----
    let F2 = null; const uitF = [], M12 = new Date().toISOString().slice(0, 7), t0 = Date.parse(M12 + "-10T10:00:00Z"), G = { cerbo_portal: "abc", stat_geladen: true, stat_data: { [M12]: { [t0]: [1, 0, 0, 0, 0, 0, 0, 0, 50] } }, stat_dagen: {}, ressToegang: { opslag: { zetFlow: (f) => { F2 = f; }, kaart: () => null } } };
    nodeFn("opslag.js", {})({ topic: "tik" }, { status() {}, send: (m) => uitF.push(m) }, op({}), op(G), op({}));
    F2.uitwerpen(); ok("uitwerpen: dezelfde waarde als Eject, ook als RESS uit staat", uitF[0][0].topic === "W/abc/logger/0/Storage/MountState" && uitF[0][0].payload === '{"value":2}' && uitF[0][0].loslaten === true, uitF);
    r = F2.neemGeschiedenis(M12, { [t0]: [9, 9, 9, 9, 9, 9, 9, 9, 9], [t0 + 900000]: [2, 0, 0, 0, 0, 0, 0, 0, 51, 0.2], [t0 + 5]: [1, 1, 1, 1, 1, 1, 1, 1, 1], __proto__x: 1, [t0 + 1800000]: ["x", 0, 0, 0, 0, 0, 0, 0, 0] }); ok("alleen ontbrekende, geldige kwartieren", r.kwartieren === 1 && G.stat_data[M12][t0][0] === 1, r);
    ok("ouder dan de termijn niet", !F2.neemGeschiedenis("2020-01", { [t0]: [1, 0, 0, 0, 0, 0, 0, 0, 5] }).kwartieren); r = F2.neemGeschiedenis("dagen_" + M12.slice(0, 4), { [M12 + "-10"]: { cel: [3, 3.3] } }); ok("dagen", r.dagen === 1, r);
    F2.klaarGeschiedenis({ kwartieren: 1, dagen: 1 }); ok("bestanden schrijven en melding", uitF[1][1].length === 2 && /1 kwartieren/.test(G.ess_meldingen[0].tekst), uitF[1]); G.accu_leersessie_sturing = { ts: Date.now() }; ok("niet tijdens een leersessie", F2.neemGeschiedenis(M12, {}).code === "leersessie");

    // ---- via de app: altijd een Beheerder ----
    const T = nieuwe(), CR = { naam: "Robin", pincode: "1357" }; T.zetFlows({ exporteer: () => ({ a: 1 }), controleer: () => ({ fouten: [], regels: [] }), neemOver: () => ({ ok: true, aantal: 1 }) });
    r = await T.appOpslag("backups", {}); ok("eerste installatie: lijst zonder Beheerder", r.ok, r); ok("eerste installatie: maken niet", (await T.appOpslag("backupMaken", { plek: "cerbo" })).code === "beheerder");
    T.opdracht({ actie: "nieuw", naam: "Robin", rol: "beheerder", pincode: "1357" }, "proef"); ok("met Beheerder: lijst vraagt de pincode", (await T.appOpslag("backups", {})).code === "beheerder"); r = await T.appOpslag("backups", { naam: "Robin", pincode: "0000" }); ok("foute pincode: code, tekst en geen over", r.code === "pincode" && r.fout && !("over" in r), r);
    r = await T.appOpslag("backupMaken", { ...CR, plek: "cerbo", app: { x: "y" } }); const naam = r.naam; ok("backup maken vanuit de app", r.ok && doos(r, "cerbo").backups[0].door === "Robin", r);
    ok("deel van de app te groot", (await T.appOpslag("backupMaken", { ...CR, plek: "cerbo", app: "x".repeat(70000) })).code === "velden");
    r = await T.appImport({ ...CR, backup: { plek: "cerbo", naam } }); ok("terugzetten uit de lijst, met het deel van de app", r.ok && r.token && r.app.x === "y", r); r = await T.appImport({ ...CR, token: r.token }); ok("daarna overnemen", r.ok, r);
    ok("onbekende backup", (await T.appImport({ ...CR, backup: { plek: "cerbo", naam: "x" } })).code === "ongeldig");
    r = await T.appExport(CR); ok("exporteer werkt zoals eerst, nu met de naam backup", r.ok && /^RESS-Backup_(\S+_)?build/.test(r.naam) && (await T.appImport({ ...CR, bestand: r.bestand })).app === null, r);
    console.log(fouten ? fouten + " fout" : "alles goed"); process.exit(fouten ? 1 : 0);
})();
