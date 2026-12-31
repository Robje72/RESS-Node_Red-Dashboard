// Proeven van het bewaren op de Cerbo en de SD-kaart (build 78): "Op de SD-kaart alleen wissen als de periode of opslag bereikt is, nooit eerder!" (Robert, 31-12-2026)
//   node tools/opslag/test-bewaren.js
const fs = require("fs"), os = require("os"), path = require("path"), CERBO = path.join(__dirname, "..", "..", "cerbo", "ress-toegang.js");
let fouten = 0; const ok = (naam, goed, extra) => { if (!goed) fouten++; console.log((goed ? "ok   " : "FOUT ") + naam + (goed ? "" : "  " + JSON.stringify(extra))); };
process.env.RESS_TOEGANG_BESTAND = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "ress-")), "t.json");
const { maakOpslag } = require(CERBO).functionGlobalContext.ressToegang._test;
function wereld(opties) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), "ress-")), w = { d, nu: Date.parse("2027-08-02T10:00:00Z"), mel: [], gebruikt: () => 10, stuk: null };
    fs.mkdirSync(d + "/blok/mmcblk0/device", { recursive: true }); fs.writeFileSync(d + "/blok/mmcblk0/device/type", "SD\n"); fs.mkdirSync(d + "/ress-statistieken"); fs.mkdirSync(d + "/kaart/sd", { recursive: true });
    w.zet = (aan) => fs.writeFileSync(d + "/mounts", "/dev/mmcblk1p2 / ext4 rw 0 0\n" + (aan ? `/dev/mmcblk0p1 ${d}/kaart/sd vfat rw,relatime 0 0\n` : "")); w.zet(true);
    w.O = maakOpslag({ map: d + "/ress-backups", statMap: d + "/ress-statistieken", mounts: d + "/mounts", blok: d + "/blok", mediaPad: /\/kaart\//, tik: 5, nu: () => w.nu, meld: (n, t) => w.mel.push(t),
        statfs: async () => ({ blocks: 30000, bavail: 30000 - w.gebruikt() * 300, bsize: 1048576 }), schijfFout: (p) => { if (w.stuk && w.stuk.test(p)) throw Object.assign(new Error("x"), { code: "EIO" }); } });
    w.flow = (o) => { w.O.zetFlow(Object.assign({ tijdzone: "Europe/Amsterdam", logJaren: 5, terugMaanden: 12 }, o)); w.O.stop(); }; if (opties !== null) w.flow(opties);
    w.C = d + "/ress-statistieken/"; w.K = d + "/kaart/sd/ress-backups/"; w.S = w.K + "statistieken/";
    w.cerbo = (n, o) => fs.writeFileSync(w.C + n, typeof o === "string" ? o : JSON.stringify(o)); w.kaart = (n, o) => { fs.mkdirSync(path.dirname(w.K + n), { recursive: true }); fs.writeFileSync(w.K + n, typeof o === "string" || Buffer.isBuffer(o) ? o : JSON.stringify(o)); };
    w.er = (n) => fs.existsSync(w.K + n); w.j = (n) => JSON.parse(fs.readFileSync(w.S + n, "utf8")); w.nacht = async (n) => { for (let i = 0; i < (n || 1); i++) { w.nu += 86400000; await w.O.controle(); await w.O.controle(); } };
    w.kijk = async () => { w.nu += 300000; await w.O.controle(); return w.O.kaart(); };
    return w;
}
(async () => {
    // ---- de Cerbo kan de kaart nooit leger maken ----
    let w = wereld(), k;
    w.cerbo("2026-07.json", { 1: [1, 2, 55], 2: [3, 4, 56] }); w.cerbo("dagen_2026.json", { "2026-07-12": { cel: [3, 3.3] } }); w.cerbo("laden_2026-07.jsonl", '{"d":"2026-07-20","t":1}\n'); w.cerbo("2027-08.json", { 9: [1, 1, 50] });
    await w.kijk(); ok("kopie op de kaart, met alle soorten", ["2026-07.json", "dagen_2026.json", "laden_2026-07.jsonl", "2027-08.json"].every(x => w.er("statistieken/" + x)));
    ok("staat op de kaart: mag weg van de Cerbo", w.O.opKaart("2026-07.json") && w.O.opKaart("2027-08.json"));
    for (const n of fs.readdirSync(w.C)) fs.unlinkSync(w.C + n); await w.nacht(3);
    ok("alles van de Cerbo gewist: de kaart houdt alles", w.j("2026-07.json")[2][2] === 56 && w.er("statistieken/dagen_2026.json") && w.er("statistieken/laden_2026-07.jsonl") && w.er("statistieken/2027-08.json"));
    w.cerbo("2026-07.json", {}); w.cerbo("dagen_2026.json", {}); w.cerbo("laden_2026-07.jsonl", ""); await w.nacht();
    ok("lege bestanden op de Cerbo: de kaart houdt alles", Object.keys(w.j("2026-07.json")).length === 2 && w.j("dagen_2026.json")["2026-07-12"] && /2026-07-20/.test(fs.readFileSync(w.S + "laden_2026-07.jsonl", "utf8")));
    w.cerbo("2026-07.json", { 1: [1, 2, null], 2: [7, 8, 57], 3: [5, 5, 5] }); await w.nacht();
    ok("minder complete gegevens (uit VRM) vervangen de eigen metingen op de kaart niet, betere wel", JSON.stringify(w.j("2026-07.json")) === '{"1":[1,2,55],"2":[7,8,57],"3":[5,5,5]}', w.j("2026-07.json"));
    w.cerbo("2026-07.json", '{"1":[1'); await w.nacht(); ok("kapot bestand op de Cerbo: de kaart blijft goed", w.j("2026-07.json")[1][2] === 55);
    ok("kapot bestand op de Cerbo: niet als bewaard gemeld", w.O.opKaart("2026-07.json") === false);
    w.kaart("statistieken/2027-08.json", '{"9":[1'); w.cerbo("2027-08.json", { 9: [1, 1, 51] }); await w.nacht();
    ok("kapot bestand op de kaart: apart bewaard en opnieuw gekopieerd", w.er("statistieken/2027-08.json.kapot") && w.j("2027-08.json")[9][2] === 51);

    // ---- pas weg van de Cerbo als het op de kaart staat ----
    w = wereld(); w.cerbo("2026-07.json", { 1: [1] }); ok("nog niet gekeken: niet wissen", w.O.opKaart("2026-07.json") === false); w.stuk = /2026-07/; await w.kijk(); ok("schrijven mislukt: niet wissen", w.O.opKaart("2026-07.json") === false);
    w.stuk = null; await w.nacht(); ok("daarna gelukt: wel", w.O.opKaart("2026-07.json") === true); await new Promise(r => setTimeout(r, 20)); w.cerbo("2026-07.json", { 1: [1], 2: [2] }); ok("intussen gewijzigd: eerst opnieuw kopiëren", w.O.opKaart("2026-07.json") === false);
    await w.nacht(); w.zet(false); w.nu += 600000; await w.kijk(); ok("kaart weg: niet wissen", w.O.opKaart("2026-07.json") === false); w.O.stop();
    w = wereld(); w.zet(false); w.cerbo("2026-07.json", { 1: [1] }); w.cerbo("laden_2026-07.jsonl", "{}\n"); w.cerbo("laden_2026-08.jsonl", "{}\n"); await w.kijk(); await w.kijk(); ok("geen SD-kaart: de termijn van de Cerbo geldt", w.O.opKaart("2026-07.json") === true && !fs.existsSync(w.C + "laden_2026-07.jsonl") && fs.existsSync(w.C + "laden_2026-08.jsonl"));
    w = wereld(); w.cerbo("laden_2026-07.jsonl", '{"t":1}\n'); await w.kijk(); await w.nacht(); ok("laadgrafiek ouder dan een jaar: weg van de Cerbo, nog op de kaart", !fs.existsSync(w.C + "laden_2026-07.jsonl") && w.er("statistieken/laden_2026-07.jsonl"));
    const geh = []; w.flow({ neemGeschiedenis: (n) => { geh.push(n); return { kwartieren: 1 }; } }); w.kaart("statistieken/2026-07.json", { 1: [1] }); w.kaart("statistieken/2026-08.json", { 1: [1] }); await w.O.doe("geschiedenisTerug");
    ok("terughalen: alleen wat de Cerbo bewaart, dus niets dat meteen weer weggaat", geh.join() === "2026-08" && !fs.existsSync(w.C + "laden_2026-07.jsonl"), geh);

    // ---- periode ----
    const vul = (w) => { for (const m of ["2022-06", "2022-07", "2022-08"]) { w.kaart(`statistieken/${m}.json`, { 1: [1] }); w.kaart(`statistieken/laden_${m}.jsonl`, "{}\n"); w.kaart(`auto/${m}.jsonl`, "{}\n"); w.kaart(`logboek/2022/${m}-15.jsonl.gz`, "x"); }
        w.kaart("statistieken/dagen_2022.json", { "2022-06-01": 1, "2022-07-01": 1, "2022-08-01": 1 }); w.kaart("ress-backup_oud.json", "{}"); w.kaart("statistieken/eigen.txt", "blijft"); w.cerbo("2027-08.json", { 1: [1] }); };
    const heel = (w, m) => [`statistieken/${m}.json`, `statistieken/laden_${m}.jsonl`, `auto/${m}.jsonl`, `logboek/2022/${m}-15.jsonl.gz`].map(x => w.er(x));
    w = wereld(); vul(w); await w.kijk(); await w.kijk(); ok("5 jaar: de oudste maand gaat er in zijn geheel af, hooguit een per dag", heel(w, "2022-06").every(x => !x) && heel(w, "2022-07").every(x => x) && !("2022-06-01" in w.j("dagen_2022.json")), w.mel);
    await w.nacht(4); ok("5 jaar: juli 2022 ook, augustus 2022 blijft", heel(w, "2022-07").every(x => !x) && heel(w, "2022-08").every(x => x) && Object.keys(w.j("dagen_2022.json")).join() === "2022-08-01");
    ok("backups en andere bestanden blijven, met een melding", w.er("ress-backup_oud.json") && w.er("statistieken/eigen.txt") && w.mel.some(x => /juni 2022 is ouder dan 5 jaar/.test(x)), w.mel);
    w.cerbo("2022-07.json", { 1: [1] }); await w.nacht(); ok("wat op de kaart te oud is komt er niet opnieuw op", !w.er("statistieken/2022-07.json"));
    w = wereld({ logJaren: 0 }); vul(w); await w.kijk(); await w.nacht(5); ok("Onbeperkt: niets weg", heel(w, "2022-06").every(x => x));
    for (const [n, o] of [["nog niet gelezen", { logJaren: null, terugMaanden: null }], ["vreemde waarde", { logJaren: "5" }], ["geen waarde", { logJaren: undefined }]]) { w = wereld(o); vul(w); w.gebruikt = () => 99; await w.kijk(); await w.nacht(3); ok("instelling " + n + ": niets weg", heel(w, "2022-06").every(x => x), w.mel); }

    // ---- opslag ----
    const groot = Buffer.alloc(400 * 1048576), logs = (w, m) => w.er(`logboek/${m.slice(0, 4)}/${m}-15.jsonl.gz`);
    const vol = (w, extra) => { for (const m of ["2025-01", "2025-02", "2025-03", "2027-01", "2027-07"]) w.kaart(`logboek/${m.slice(0, 4)}/${m}-15.jsonl.gz`, m < "2026" ? groot : "x"); w.kaart("ress-backup_oud.json", "{}"); w.cerbo("2027-08.json", { 1: [1] });
        w.gebruikt = () => extra + ["2025-01", "2025-02", "2025-03"].filter(m => logs(w, m)).length * 400 / 300; };
    w = wereld({ logJaren: 0 }); vol(w, 87.8); await w.kijk(); await w.kijk(); ok("bijna vol (92%): alleen de oudste maanden, tot er weer 10% vrij is", !logs(w, "2025-01") && logs(w, "2025-03") && logs(w, "2027-01") && w.er("ress-backup_oud.json"), [w.mel, w.gebruikt()]);
    w = wereld({ logJaren: 0 }); vol(w, 95); await w.kijk(); await w.nacht(3); ok("vol door andere bestanden: RESS wist niets, dat helpt toch niet", ["2025-01", "2025-02", "2025-03", "2027-01"].every(m => logs(w, m)), w.mel);
    w = wereld({ logJaren: 0 }); vol(w, 80); await w.kijk(); await w.nacht(3); ok("84%: niets weg", logs(w, "2025-01"));

    // ---- prognose ----
    const P = async (w) => (await w.kijk()).bijnaVol; w = wereld(); w.cerbo("2027-08.json", { 1: [1] }); await w.kijk(); ok("prognose: te weinig metingen", (await P(w)).soort === "onbekend");
    const dagen = (w, kb, n) => { for (let i = 1; i <= (n || 30); i++) w.kaart(`logboek/2027/2027-07-${String(i).padStart(2, "0")}.jsonl.gz`, Buffer.alloc(kb * 1024)); w.cerbo("2027-07.json", { 1: [1] }); };
    w = wereld({ logJaren: 0 }); dagen(w, 100); await w.kijk(); k = await w.kijk(); ok("prognose: groeit maar 3 MB per maand, dan meer dan 20 jaar", k.bijnaVol.soort === "lang", k.bijnaVol);
    w = wereld(); dagen(w, 10240); await w.kijk(); k = await w.kijk(); ok("prognose: de termijn van 5 jaar is eerder", k.bijnaVol.soort === "termijn", k.bijnaVol);
    w = wereld({ logJaren: 0 }); dagen(w, 10240); await w.kijk(); k = await w.kijk(); const mnd = 0.8 * 30000 / (10 * 30.4); ok("prognose: een maand", k.bijnaVol.soort === "datum" && k.bijnaVol.maand === new Date(Date.UTC(2027, 7 + Math.floor(mnd), 1)).toISOString().slice(0, 7), [k.bijnaVol, mnd]);
    w = wereld(); dagen(w, 10240); w.gebruikt = () => 85; await w.kijk(); k = await w.kijk(); ok("prognose: eerder vol dan de termijn", k.bijnaVol.soort === "datum" && k.bijnaVol.maand === "2027-12", k.bijnaVol);

    // ---- tabblad 3.0: Opslag bewaken op de Cerbo ----
    const f = require("child_process").execSync("ls " + JSON.stringify(path.join(__dirname, "..", "..", "flows", "aangepast")).slice(0, -1) + '"/3.0*', { shell: "/bin/bash" }).toString().trim(), code = JSON.parse(fs.readFileSync(f, "utf8")).find(n => n.id === "b3a0000000000016").func;
    const bew = (G, opKaart) => { const nu = new Date(), mnd = (n) => new Date(Date.UTC(nu.getUTCFullYear(), nu.getUTCMonth() - n, 1)).toISOString().slice(0, 7);
        const g = Object.assign({ stat_geladen: true, ress_installatie: { nodig: false }, stat_instellingen: { terugMaanden: 12, maxMB: 25 }, stat_data: { [mnd(14)]: {}, [mnd(0)]: {} }, stat_bytes: { [mnd(14)]: 10, [mnd(0)]: 10 }, stat_dagen: { [mnd(14) + "-01"]: {}, [mnd(0) + "-01"]: {} }, stat_dagbytes: {}, ressToegang: { opslag: { opKaart } } }, G);
        const uit = new Function("msg", "node", "global", code)({}, { status() {} }, { get: (x) => g[x], set: (x, v) => { g[x] = v; } }); return { g, weg: uit && uit[0] ? uit[0].map(x => x.maand) : [], oud: mnd(14) }; };
    let r = bew({}, () => true); ok("Cerbo: ouder dan de termijn en op de kaart, dan weg", r.weg.includes(r.oud) && !(r.oud in r.g.stat_data) && !(r.oud + "-01" in r.g.stat_dagen)); r = bew({}, () => false); ok("Cerbo: nog niet op de kaart, dan blijft het", !r.weg.length && r.oud in r.g.stat_data && r.oud + "-01" in r.g.stat_dagen);
    r = bew({ ress_installatie: { nodig: true }, stat_instellingen: undefined }, () => true); ok("Cerbo: instellingen nog niet gelezen, dan niets weg", !r.weg.length); r = bew({ stat_instellingen: { terugMaanden: 0, maxMB: 25 } }, () => true); ok("Cerbo: Onbeperkt", !r.weg.length);
    r = bew({ stat_instellingen: { terugMaanden: 0, maxMB: 0.00001 } }, () => true); ok("Cerbo: maximale opslag", r.weg.length === 1); r = bew({ ressToegang: undefined }); ok("Cerbo: oudere toegangsmodule, dan zoals eerst", r.weg.includes(r.oud));
    console.log(fouten ? fouten + " fout" : "alles goed"); process.exit(fouten ? 1 : 0);
})();
