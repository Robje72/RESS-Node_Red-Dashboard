// Proeven van de hoofdschakelaar en het blokkeren tijdens een leersessie, op de nagebootste installatie van de demo.
//   cd tools/demo && npm install           (eenmalig)
//   node tools/hoofdschakelaar/test.js     alle proeven; met een tekst erachter alleen de proeven met die tekst in de naam
const fs = require("fs"), os = require("os"), path = require("path"), { fork, execFileSync } = require("child_process");
const MAP = path.join(__dirname, "..", "..", "flows", "aangepast"), MOTOR = path.join(os.tmpdir(), "ress-motor.js");
const flows = fs.readdirSync(MAP).filter(f => f.endsWith(".json")).flatMap(f => JSON.parse(fs.readFileSync(path.join(MAP, f), "utf8")));
const N = new Map(flows.map(n => [n.id, n]));
const DIR = "/data/home/nodered/.node-red/", BESTAND = DIR + "ress_hoofdschakelaar.json", AAN = "b69a000000000010", UIT = "b69a000000000011";
const GX = { sp: "/Settings/CGwacs/AcPowerSetPoint", soc: "/Settings/CGwacs/BatteryLife/MinimumSocLimit", laad: "/Settings/CGwacs/MaxChargePower", omv: "/Settings/CGwacs/MaxDischargePower", dvcc: "/Settings/SystemSetup/MaxChargeCurrent", dess: "/Settings/DynamicEss/Mode" };
let fout = 0;
const toets = (naam, ok, extra) => { console.log((ok ? "ok   " : "FOUT ") + naam + (ok || extra === undefined ? "" : "  " + (typeof extra === "string" ? extra : JSON.stringify(extra)).slice(0, 700))); if (!ok) fout++; };

// ---- 1. opbouw: geen uitgang zonder poort ----
function opbouw() {
    const poort = (n) => n && n.type === "function" && /laatste controle vlak voor een uitgang/.test(n.func);
    const uit = flows.filter(n => /^(victron-output|http request$|mqtt out$|exec$|tcp|udp|e-mail)/.test(n.type) && !n.d);
    const naar = new Map(); flows.forEach(n => (n.wires || []).flat().forEach(d => naar.set(d, (naar.get(d) || []).concat(n))));
    const los = uit.filter(n => !(naar.get(n.id) || []).every(poort));
    const mag = los.filter(n => n.id.startsWith("b69a") || n.id === "a0e60000000000o1" || n.type === "exec");
    toets(`alle ${uit.length} uitgangen achter een poort, ${mag.length} met een reden zonder`, los.length === mag.length, los.filter(n => !mag.includes(n)).map(n => n.name));
    const exec = flows.filter(n => n.type === "exec"); toets("exec alleen voor de map met statistieken (ook de laadgrafiek), veilig schrijven (hernoemen en apart bewaren) en het plaatsen van de toegangsmodule", exec.every(n => n.id === "b70a000000000022" || n.id === "b75b000000000006" && n.command === "grep -h" || n.id === "b75b000000000004" && /^find \/data\/home\/nodered\/\.node-red\/ress-statistieken -name 'laden_\*\.jsonl'/.test(n.command) || /^(ls|du|cat|mkdir)|ls /.test(n.command || "") || (/^(b73c|b74b)/.test(n.id) && /^(mv|cp) -f$/.test(n.command))), exec.map(n => n.command));
    toets("geen draad naar een node die niet bestaat", flows.every(n => (n.wires || []).flat().every(d => N.has(d)) && (n.links || []).every(d => N.has(d))));
    toets("elke groep klopt met haar nodes", flows.filter(n => n.type === "group").every(g => g.nodes.every(x => N.has(x) && N.get(x).g === g.id)));
}

// ---- 2. verloop op de nagebootste installatie ----
async function start(opties) {
    const antw = new Map(), wacht = []; let nr = 0;
    global.self = { postMessage: (m) => { if (m.soort === "antwoord") { antw.get(m.id)(m.v); return; } if (m.soort === "fout") { console.log("FOUT motor " + m.tekst); process.exit(1); } wacht.filter(w => w.soort === m.soort).forEach(w => { wacht.splice(wacht.indexOf(w), 1); w.klaar(m); }); } };
    (0, eval)(fs.readFileSync(MOTOR, "utf8"));
    const op = (soort) => new Promise(klaar => wacht.push({ soort, klaar })), zend = (m) => self.onmessage({ data: m });
    const h = {
        vraag: (wat) => new Promise(r => { const id = ++nr; antw.set(id, r); zend({ soort: "vraag", id, wat }); }),
        proef: (o) => zend(Object.assign({ soort: "proef" }, o)),
        druk: (id, msg) => zend({ soort: "proef", in: id, msg }),
        app: (topic, c) => zend({ soort: "proef", mqtt: topic, payload: JSON.stringify(Object.assign({ id: "t" + (++nr), ts: h.nu, sentAt: h.nu }, c)) }),
        naar: async (ts) => { const p = op("gereed"); zend({ soort: "naar", ts }); await p; h.nu = (await op("klok")).nu; },
        verder: (min) => h.naar(h.nu + min * 60000), uur: (u) => h.naar(h.dag + u * 3600000),
        uit: () => h.vraag("proef"), gx: async () => (await h.vraag("inst")).gx,
    };
    const p = op("klaar"); zend({ soort: "start", flows: JSON.stringify(flows.filter(n => !["group", "comment", "debug", "mqtt-broker", "global-config", "victron-client"].includes(n.type))), bestanden: opties.bestanden, proef: { aan: true, app: true, leeg: opties.leeg === true } });
    await p; const k = await op("klok"); h.dag = k.begin; h.nu = k.nu;
    return h;
}
const buiten = (l) => l.filter(x => x.soort !== "mqtt out" || /^W\/|evtimer\/set/.test(x.doel));      // berichten naar de app en het opvragen (R/) tellen niet als sturen
const appVan = (l, t) => l.filter(x => x.doel === "robosoft/ress/" + t).map(x => typeof x.w === "string" ? JSON.parse(x.w) : x.w);
// Uitzetten: binnen 2 minuten alles los, daarna niets meer naar buiten en handmatige wijzigingen op de Cerbo blijven staan
async function uitzetten(h, wat, o = {}) {
    await h.uit(); const voor = await h.gx(), dess = await h.vraag("ess_ingeschakeld"), t0 = h.nu; h.druk(UIT, { topic: "uit" }); await h.verder(2);
    const L = await h.vraag("ress_losgelaten"), gx = await h.gx(), vi = await h.vraag("victron_blok_instellingen"), l = buiten(await h.uit());
    toets(`${wat}: losgelaten`, L && L.klaar, L);
    if (o.dess) toets(`${wat}: met Dynamic ESS aan is niets geschreven`, L.dess && !l.some(x => x.soort === "victron-output-custom"), l);
    else toets(`${wat}: rustwaarden op de Cerbo`, gx[GX.sp] === -50 && gx[GX.soc] === (Number(vi.dessMinSocPct) || 10) && [["laad", "gxPlafondLaadW"], ["omv", "gxPlafondOmvormerW"], ["dvcc", "gxPlafondDvccA"]].every(([a, b]) => vi[b] === undefined || vi[b] === "" || vi[b] === null || gx[GX[a]] === Number(vi[b])), { gx, voor });
    toets(`${wat}: alleen het loslaten ging naar buiten`, l.every(x => x.id.startsWith("b69a") || (o.auto && /evtimer|evcharger/.test(x.doel)) || x.ts - t0 < 1500), l);
    await h.verder(1); await h.uit();
    if (!o.dess) h.proef({ gx: { [GX.sp]: 333, [GX.soc]: 27 } });
    const st = await h.vraag("stat_vandaag");
    await h.verder(o.min || 75);
    const l2 = await h.uit(), g2 = await h.gx(), st2 = await h.vraag("stat_vandaag"), H = await h.vraag("ress_hoofdschakelaar");
    const a2 = appVan(l2, "status").pop(); toets(`${wat}: status voor de app zonder oude planning`, a2 && a2.setpoint === null && a2.minSoc === null && a2.apparaten.length > 0 && !/Wacht|Gepland|klaar rond|\d\d:\d\d/.test(JSON.stringify(a2.apparaten)), a2 && [a2.setpoint, a2.minSoc, a2.apparaten]);
    toets(`${wat}: daarna niets meer naar buiten`, !buiten(l2).length && H.aan === false, buiten(l2));
    if (!o.dess) toets(`${wat}: eigen wijziging op de Cerbo blijft staan`, g2[GX.sp] === 333 && g2[GX.soc] === 27, g2);
    toets(`${wat}: statistieken meten door`, st2.ts > st.ts + 60 * 60000 && st2.verbruik > st.verbruik, [st, st2]);
    const s = appVan(l2, "status").pop(); toets(`${wat}: status voor de app`, s && s.aan === false && s.losgelaten === true && s.modusTekst === "RESS staat uit" && s.dessCerbo === !!o.dess && s.statTs > h.nu - 120000, s);
    const nog = [...new Set(l2.filter(x => /robosoft\/ress/.test(x.doel)).map(x => x.doel.slice(14)))]; toets(`${wat}: geen planning naar de app`, !nog.some(x => ["schema", "analyse", "instellingen", "meldingen", "laden", "verversen"].includes(x)), nog);
    toets(`${wat}: keuze voor Dynamic ESS bewaard`, (await h.vraag("ess_ingeschakeld")) === (o.keuze ?? dess), [dess, await h.vraag("ess_ingeschakeld")]);
}
async function aanzetten(h, wat, o = {}) {
    await h.uit(); h.druk(AAN, { topic: "aan" }); await h.verder(3); const l = buiten(await h.uit()), gx = await h.gx(), H = await h.vraag("ress_hoofdschakelaar");
    toets(`${wat}: weer aan, stuurt weer`, H.aan && l.some(x => x.soort === "victron-output-custom") && (o.dess || gx[GX.sp] !== 333) , [H, gx]);
    toets(`${wat}: prijzen opnieuw opgehaald`, l.some(x => x.soort === "http request" && /energyzero|zonneplan|prices|prijs/i.test(x.doel)), l.map(x => x.doel));
}
const fase = async (h, test, max = 24) => { while (h.nu < h.dag + max * 3600000) { const s = await h.vraag("ess_huidige_status"); if (s && test(s)) return true; await h.verder(15); } return false; };
const knop = (re) => { const n = flows.find(x => x.type.startsWith("ui-") && re.test(x.name || "")); return n.wires[0][0]; };   // de controle achter het widget
const PROEVEN = {
    // Build 70: per gepland laadkwartier gaat de energie uit de planning naar de app, niet 0 omdat het huisverbruik tijdens het wachten vergeten wordt
    "laadblokken voor de app": async () => { const h = await start({}); let n = 0, nul = 0, anders = [], ont = 0, gek = [], rest = 0;
        for (const u of [0.5, 5, 9, 13.5, 17, 20, 22.5]) { await h.uur(u); await h.uit(); await h.verder(6);
            const sch = appVan(await h.uit(), "schema").pop(), pd = await h.vraag("planning_doorlopend"); if (!sch) { anders.push(["geen schema", u]); continue; }
            const plan = new Map(pd.kwartieren.map(k => [k.ts, k]));
            for (const q of sch.dagen.flatMap(d => d.kwartieren)) { const g = plan.get(q.t); if (!g || q.t <= h.nu || g.voorbij) continue;
                if (q.modus === "laden" && g.m === "l") { n++; if (g.kwh > 0.1 && !q.kwh) nul++; if (Math.abs(q.kwh - g.kwh) > 0.02) anders.push([u, new Date(q.t).toISOString().slice(11, 16), q.kwh, g.kwh]); }
                else if (q.modus === "ontladen") { ont++; if (!(q.kwh >= 0 && q.kwh < 20)) gek.push(q); } else if (q.modus !== "laden" && q.kwh) rest++; } }
        toets(`laadblokken: ${n} geplande laadkwartieren bekeken`, n >= 20, n); toets("laadblokken: geen gepland laadkwartier op 0 kWh", nul === 0, `${nul} van ${n}`); toets("laadblokken: kWh gelijk aan de planning", !anders.length, anders.slice(0, 12));
        toets(`laadblokken: ontladen (${ont} kwartieren) en wachten blijven kloppen`, !gek.length && !rest, [gek.slice(0, 3), rest]); },
    // INSTALL.md, hoofdstuk 2 en 3: een lege Cerbo volgt de instructies
    "eerste installatie, lege Cerbo": async () => { const h = await start({ leeg: true }); await h.verder(2); const BEG = "b70a00000000", I = await h.vraag("ress_installatie"), B = await h.vraag("ress_beginnen"), SET = DIR + "ess_dashboard_instellingen.json";
        toets("eerste installatie: gemerkt, stap 1 is de module", I && I.nodig && B && B.stap === "module" && B.module.oud, [I, B]); await h.uur(2.6);
        let s = await h.vraag("ess_huidige_status"), gx = await h.gx(); toets("eerste installatie: accu in de wachtstand", s.modus === "wacht" && gx[GX.sp] === -50, [s, gx]);
        toets("eerste installatie: nog geen instellingenbestand", !(await h.vraag("bestanden"))[SET]); await h.uit();
        h.druk(knop(/Handmatig Laden/), { payload: "laden", actie: "start", modus: "laden" }); h.app("robosoft/ress/cmd", { cmd: "handmatig", stand: "laden" }); h.app("robosoft/ress/laden/cmd", { actie: "start" }); await h.verder(1);
        let u = await h.uit(); toets("eerste installatie: knoppen en app geweigerd", !((await h.vraag("handmatige_override")) || {}).actief && appVan(u, "antwoord").some(x => x.code === "installatie") && appVan(u, "laden/antwoord").some(x => x.code === "installatie"), appVan(u, "antwoord"));
        const st = appVan(u, "status").pop(); toets("eerste installatie: in de status voor de app", st && st.installatie.nodig && st.installatie.stap === "module", st && st.installatie);
        const inv = { type: "MultiPlus-II 48/5000/70-50", fasen: 3, hoofdA: 25, aantal: 3, inA: 25, uitA: 40, kwh: 30, accuA: 200 };
        h.app("robosoft/ress/installatie/cmd", { actie: "bewaar", invoer: inv }); await h.verder(1); toets("eerste installatie: geen omvormers opslaan zonder Beheerder", (await h.vraag("ress_installatie")).nodig && appVan(await h.uit(), "installatie/antwoord").some(x => x.code === "installatie"));
        h.proef({ toegang: { versie: "9.9.9", actieveBeheerders: 1 } }); await h.verder(1); toets("eerste installatie: verder met de omvormers", (await h.vraag("ress_beginnen")).stap === "omvormers", await h.vraag("ress_beginnen"));
        h.app("robosoft/ress/installatie/cmd", { actie: "bewaar", invoer: inv }); await h.verder(1); u = await h.uit(); toets("eerste installatie: met een Beheerder niet meer zonder pincode (build 73)", (await h.vraag("ress_installatie")).nodig && appVan(u, "installatie/antwoord").some(x => x.code === "beheerder" && !x.ok), appVan(u, "installatie/antwoord"));
        h.app("robosoft/ress/installatie/cmd", { actie: "bewaar", invoer: inv, beheerder: { naam: "Robin", pincode: "1357" } }); await h.verder(2); u = await h.uit(); const vi = await h.vraag("victron_blok_instellingen");
        toets("eerste installatie: opgeslagen", appVan(u, "installatie/antwoord").some(x => x.ok) && !(await h.vraag("ress_installatie")).nodig && vi.ladenDagAcSetpointW === 10400 && vi.ontlaadDagAcSetpointW === -10400 && vi.aansluitlimietNetKw === 13.8 && vi.accuCapaciteitKwh === 30, [appVan(u, "installatie/antwoord"), vi]);
        toets("eerste installatie: instellingenbestand gemaakt", !!(await h.vraag("bestanden"))[SET]); await h.verder(20); s = await h.vraag("ess_huidige_status"); toets("eerste installatie: daarna volgt RESS de planning", s.schemaGeladen, s);
        const f = await h.vraag("fouten"); toets("eerste installatie: geen fouten in de flows", !(f && f.length), f); },
    "aan bij de eerste start": async () => { const h = await start({}); const H = await h.vraag("ress_hoofdschakelaar"); toets("zonder bestand: aan", H && H.aan, H); { await h.uur(6); const l = buiten(await h.uit()); toets("en er wordt gestuurd bij het laden", l.some(x => x.soort === "victron-output-custom"), l.map(x => [new Date(x.ts).toISOString().slice(11, 19), x.naam, x.w])); }
        const l = (await h.verder(30), await h.uit()), s = appVan(l, "schema").pop(); toets("schema voor de app met lijn en ts", s && s.ts > 0 && s.dagen[0].kwartieren.some(k => k.prognose !== null) && Array.isArray(s.voorlopig), s && s.voorlopig);
        for (const t of ["status", "schema", "analyse", "meldingen", "instellingen", "laden", "statistieken/verwachting", "accugezondheid"]) { const ts = l.filter(x => x.doel === "robosoft/ress/" + t).map(x => x.ts); toets(`${t}: minstens elke 5 minuten (${ts.length} in 30 min)`, ts.length > 4 && ts.every((x, i) => !i || x - ts[i - 1] <= 305000), ts); } },
    "uit tijdens laden": async () => { const h = await start({}); toets("laden gevonden", await fase(h, s => String(s.modus).startsWith("laden"))); await uitzetten(h, "laden", { auto: true }); await aanzetten(h, "laden"); },
    "uit tijdens ontladen": async () => { const h = await start({}); toets("ontladen gevonden", await fase(h, s => s.modus === "ontladen", 21)); await uitzetten(h, "ontladen", { auto: true }); await aanzetten(h, "ontladen"); },
    "uit in rust": async () => { const h = await start({}); await h.uur(9); toets("rust gevonden", await fase(h, s => !/laden/.test(s.modus))); await uitzetten(h, "rust"); await aanzetten(h, "rust"); },
    "uit tijdens slim laden": async () => { const h = await start({}); let w = 0; while (!(w = (await h.vraag("inst")).ev.W) && h.nu < h.dag + 7 * 3600000) await h.verder(15); toets("auto laadt", w > 0, w); await uitzetten(h, "slim laden", { auto: true });
        toets("slim laden: geen lopende sessie meer", !((await h.vraag("ev_plan")) || {}).actief, await h.vraag("ev_plan")); const lt = (await h.vraag("flow b7a0000000000000 lp_tm")) || {}, tm = lt.timer || {}; toets("slim laden: timer niet meer gepland", !tm.enabled || tm.actualStop, tm); await aanzetten(h, "slim laden"); },
    "uit tijdens handmatig": async () => { const h = await start({}); await h.uur(10); h.druk(knop(/Handmatig Laden/), { payload: "laden", actie: "start", modus: "laden" }); await h.verder(3); const o = await h.vraag("handmatige_override"); toets("handmatig laden loopt", o && o.actief, o);
        await uitzetten(h, "handmatig", { min: 65 }); toets("handmatig: vervallen", !((await h.vraag("handmatige_override")) || {}).actief); await aanzetten(h, "handmatig"); },
    "uit met Dynamic ESS": async () => { const h = await start({}); await h.uur(9); h.druk(knop(/Dynamic ESS Schakelaar/), { payload: true }); await h.verder(3); toets("Dynamic ESS staat aan op de Cerbo", (await h.gx())[GX.dess] > 0, await h.gx()); await uitzetten(h, "DESS", { dess: true, min: 65 }); await aanzetten(h, "DESS", { dess: true }); toets("DESS: nog steeds aan", (await h.gx())[GX.dess] > 0); },
    "uit tijdens leersessie": async () => { const h = await start({}); await h.uur(9.5); const id = N.get("b9a0000000000009").wires[0][0]; h.druk(id, { payload: { actie: "nu" } }); await h.verder(5); let l = await h.vraag("accu_leersessie_sturing"); toets("leersessie loopt", !!l, [l, (await h.vraag("ess_meldingen") || []).slice(0, 3)]);
        // Blokkeren: het dashboard en de app
        await h.uit(); const vi = JSON.stringify(await h.vraag("victron_blok_instellingen")); h.druk(knop(/Handmatig Laden/), { payload: "laden", actie: "start", modus: "laden" }); h.druk(knop(/Dynamic ESS Schakelaar/), { payload: true });
        h.app("robosoft/ress/cmd", { cmd: "handmatig", stand: "laden" }); h.app("robosoft/ress/cmd", { cmd: "dess", aan: true }); h.app("robosoft/ress/cmd", { cmd: "instellingen", waarden: { wachtMinSocPct: 33 } }); h.app("robosoft/ress/laden/cmd", { actie: "start" }); h.app("robosoft/ress/statistieken/history/vraag", { dag: "2026-12-20" }); await h.verder(1);
        const u = await h.uit(), a = appVan(u, "antwoord"), b = appVan(u, "laden/antwoord"); toets("leersessie: knoppen en app geweigerd", !((await h.vraag("handmatige_override")) || {}).actief && (await h.vraag("ess_ingeschakeld")) !== true && JSON.stringify(await h.vraag("victron_blok_instellingen")) === vi && !!(await h.vraag("accu_leersessie_sturing")));
        toets("leersessie: antwoord met code", a.length >= 3 && a.every(x => x.code === "leersessie" && x.ok === false) && b.length && b.every(x => x.code === "leersessie"), [a, b]); toets("leersessie: History blijft werken", appVan(u, "statistieken/history").some(x => x.id));
        for (const actie of ["backupMaken", "geschiedenisTerug"]) h.app("robosoft/ress/installatie/cmd", { actie, beheerder: { naam: "Robin", pincode: "1357" } }); await h.verder(1); const bk = appVan(await h.uit(), "installatie/antwoord");
        toets("leersessie: backup maken kan, geschiedenis terughalen niet (build 73)", bk.length === 2 && bk.some(x => x.ok) && bk.some(x => x.code === "leersessie"), bk);
        const s = appVan(u, "status").pop(); toets("leersessie: in de status", s && s.leersessie.loopt && s.leersessie.tekst, s && s.leersessie);
        await uitzetten(h, "leersessie"); l = await h.vraag("accu_leersessie_sturing"); toets("leersessie: gestopt", !(await h.vraag("accu_leersessie")) && !l, l); await aanzetten(h, "leersessie"); },
    "leersessie stoppen met de app": async () => { const h = await start({}); await h.uur(9.5); h.druk(N.get("b9a0000000000009").wires[0][0], { payload: { actie: "nu" } }); await h.verder(3); toets("loopt", !!(await h.vraag("accu_leersessie_sturing"))); h.druk(N.get("b9a0000000000009").wires[0][0], { payload: { actie: "stop" } }); await h.verder(2); toets("gestopt", !(await h.vraag("accu_leersessie_sturing"))); },
    "Cerbo neemt waarden niet over": async () => { const h = await start({}); await fase(h, s => String(s.modus).startsWith("laden")); h.proef({ zet: { doof: true } }); h.druk(UIT, { topic: "uit" }); await h.verder(4); let L = await h.vraag("ress_losgelaten"), m = await h.vraag("ess_meldingen");
        toets("niet gelukt: gemeld en blijft proberen", !L.klaar && L.traag && m.some(x => /nog niet teruggezet/.test(x.tekst)) && (await h.uit()).filter(x => x.id === "b69a000000000031").length > 5, L); h.proef({ zet: { doof: false } }); await h.verder(1); L = await h.vraag("ress_losgelaten"); toets("daarna alsnog los", L.klaar, L); },
    "start met uit": async () => { const h = await start({ bestanden: { [BESTAND]: JSON.stringify({ aan: false, uitSinds: 1, dess: true, losgelaten: 1 }) } }); await h.verder(60); const l = await h.uit(); toets("herstart met uit: nooit iets naar buiten", !buiten(l).length, buiten(l)); toets("herstart met uit: keuze Dynamic ESS terug", (await h.vraag("ess_ingeschakeld")) === true);
        h.app("robosoft/ress/cmd", { cmd: "handmatig", stand: "laden" }); h.app("robosoft/ress/laden/cmd", { actie: "start" }); await h.verder(1); const u = await h.uit(), a = [...appVan(u, "antwoord"), ...appVan(u, "laden/antwoord")]; toets("uit: opdracht van de app geweigerd met code", a.length === 2 && a.every(x => x.code === "uit") && !buiten(u).length, a);
        for (const actie of ["backups", "backupMaken", "geschiedenisTerug", "bewaar"]) h.app("robosoft/ress/installatie/cmd", { actie, beheerder: { naam: "Robin", pincode: "1357" } }); await h.verder(1); const b = appVan(await h.uit(), "installatie/antwoord");
        toets("uit: backups en geschiedenis terughalen kunnen, instellingen niet (build 73)", b.length === 4 && b.filter(x => x.ok).length === 3 && b.filter(x => x.code === "uit").length === 1, b); },
    "start met uit, nog niet losgelaten": async () => { const h = await start({ bestanden: { [BESTAND]: JSON.stringify({ aan: false, uitSinds: 1, dess: false, losgelaten: null }) } }); const l = buiten(await h.uit()); toets("alsnog losgelaten, verder niets", (await h.vraag("ress_losgelaten")).klaar && l.length && l.every(x => x.id.startsWith("b69a")), l);
        toets("bewaard als losgelaten", JSON.parse((await h.vraag("bestanden"))[BESTAND]).losgelaten > 1); },
    "beschadigd bestand": async () => { const h = await start({ bestanden: { [BESTAND]: "{aan" } }); const H = await h.vraag("ress_hoofdschakelaar"); toets("beschadigd: uit, met melding", H.aan === false && (await h.vraag("ess_meldingen")).some(x => /beschadigd/.test(x.tekst)), H); },
};
if (process.argv[2] === "deel") PROEVEN[process.argv[3]]().then(async () => process.exit(fout ? 1 : 0), e => { console.log("FOUT", process.argv[3], e); process.exit(1); });
else {
    execFileSync("node", [path.join(__dirname, "..", "demo", "bouw.mjs"), "--motor"], { env: Object.assign({}, process.env, { RESS_MOTOR: MOTOR }), stdio: "inherit" });
    const kies = Object.keys(PROEVEN).filter(p => !process.argv[2] || new RegExp(process.argv[2]).test(p)); if (!process.argv[2]) opbouw();
    let i = 0, bezig = 0, mis = fout;
    const volgende = () => {
        while (bezig < os.cpus().length && i < kies.length) { bezig++; fork(__filename, ["deel", kies[i++]]).on("exit", c => { bezig--; if (c) mis++; volgende(); }); }
        if (!bezig && i >= kies.length) { console.log(mis ? `${mis} fout` : "alles goed"); process.exitCode = mis ? 1 : 0; }
    };
    volgende();
}
