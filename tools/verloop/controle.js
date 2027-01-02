// Controle van de planning (build 80, uit tools/verloop/controle.js). Elke 5 s: wat was er gepland voor dit kwartier, en wat doet de sturing. Kort na het kwartier:
// is de energie ook echt in of uit de accu gegaan? Zo niet, zonder bekende reden, dan een waarschuwing na 2 kwartieren achter elkaar (01-01-2027),
// 3 binnen 3 uur, of meer dan een kwart (en 1 kWh) te weinig in 3 uur. Kijkt alleen: aan de sturing en de instellingen verandert niets.
// Uitgang: naar het widget op alle pagina's. Globals: verloop_rij (voor het record van 3.0), ress_waarschuwingen (voor 6.0 en het geheugen).
const nu = Date.now(), TZ = global.get("ess_tijdzone") || "Europe/Amsterdam", Q = 900000, q = Math.floor(nu / Q) * Q, { getal, r2 } = VERLOOP;
const taal = global.get("ui_taal") || "nl", woord = (global.get("ui_vertalingen") || {})[taal] || {};
const tr = (t, v) => Object.entries(v || {}).reduce((a, [k, x]) => a.split("{" + k + "}").join(x), woord[t] || t), nl = (t, v) => Object.entries(v || {}).reduce((a, [k, x]) => a.split("{" + k + "}").join(x), t);
const hm = (ts) => new Date(ts).toLocaleTimeString("nl-NL", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });
const W = global.get("ress_waarschuwingen") || { v: 1, controleTs: null, items: [], pas: {}, laatst: 0 };
const RESS = global.get("ress_hoofdschakelaar"), uit = !!(RESS && RESS.aan === false), dess = global.get("ess_ingeschakeld") === true;
const TEKST = { laadt_niet: ["Accu laadt niet volgens planning", "De accu had moeten laden, maar laadde niet."], laadt_te_weinig: ["Accu laadt minder dan gepland", "De accu laadt veel minder dan gepland."],
    ontlaadt_niet: ["Accu ontlaadt niet volgens planning", "De accu had moeten ontladen, maar deed dat niet."], ontlaadt_te_weinig: ["Accu ontlaadt minder dan gepland", "De accu ontlaadt veel minder dan gepland."] };
const meld = (niveau, tekst) => { const l = global.get("ess_meldingen") || []; l.unshift({ ts: nu, bron: "Controle van de planning", niveau, tekst }); global.set("ess_meldingen", l.slice(0, 50)); };

// ---- het widget: alles wat open staat, in de gekozen taal ----
const beeld = () => {
    const open = uit ? null : W.items.find(x => x.soort === "planning" && !x.eind), d = open && open.gegevens, pct = (x) => x === null || x === undefined ? "-" : Math.round(x) + "%", kwh = (x) => String(r2(x || 0)).replace(".", taal === "en" ? "." : ",") + " kWh";
    return { topic: "waarschuwing", payload: { type: "waarschuwing", item: !open ? null : { id: open.id, sleutel: open.id + "|" + d.gemist, dag: new Date(open.begin).toLocaleDateString("sv-SE", { timeZone: TZ }), kop: tr(TEKST[d.afwijking][0]), tekst: tr(TEKST[d.afwijking][1]),
        regels: [[tr("Niet goed gegaan"), tr("{a} tot {b} ({n} kwartieren)", { a: hm(open.begin), b: hm(d.tot), n: d.gemist })], [tr("Energie"), tr("{w} van {p} gepland", { w: kwh(d.kwh), p: kwh(d.kwhGepland) })], [tr("Accu (SoC)"), tr("{w}, gepland {p}", { w: pct(d.soc), p: pct(d.socGepland) })],
            [tr("Reden"), d.reden ? tr(VERLOOP.REDEN[d.reden]) : tr("Geen bekende reden")]],
        wat: tr("RESS blijft de planning volgen. Kijk of de accu en de Cerbo in orde zijn."), gezien: tr("Gezien"), bekijk: tr("Verloop bekijken") } } };
};
if (msg.topic === "stand") return beeld();   // een scherm dat net opent vraagt de stand

if (!(global.get("ress_geheugen") || {}).gelezen) return null;   // na een herstart eerst de lopende waarschuwing terug (tools/geheugen)

// ---- het lopende kwartier ----
let L = context.get("L"); const P = global.get("planning_doorlopend") || {}, st = global.get("ess_huidige_status") || {}, vi = global.get("victron_blok_instellingen") || {}, soc = getal(global.get("battery_soc"));
const rijen = global.get("verloop_rij") || {};
if (!L || L.q !== q) { L = { q, n: 0, dek: 0, ts: null, plan: null, doet: {}, waarom: {} }; }
const k = (P.kwartieren || []).find(x => x && x.ts === q), M = { w: 0, l: 1, o: 2 }, rond = (x) => getal(x) === null ? null : Math.round(Number(x) * 1000) / 1000;
// De planning zoals hij bij het begin gold; de eerste 90 s mag een nieuwe berekening nog tellen. Daarna ligt hij vast.
// kwh in de planning is aan de netkant; de meting is aan de accukant. Omrekenen met hetzelfde rendement als de planner (2.0: LR en OR).
// Een planning die in dit kwartier zelf is gemaakt, rekent alleen met de rest ervan: omrekenen naar het hele kwartier.
if (k && M[k.m] !== undefined && (!L.plan || nu - q < 90000)) { const f = Number(P.berekend) > q ? Math.max(0.05, Math.min(1, (q + Q - P.berekend) / Q)) : 1, heel = (x) => getal(x) === null ? null : rond(x / f),
    R = Math.min(1, Math.max(0.5, (getal(vi.rendementPct) ?? 100) / 100)), LR = Math.min(0.95, Math.sqrt(R)), dc = (x) => x === null ? null : rond(x > 0 ? x * LR : x / (R / LR)); L.plan = [M[k.m], dc(heel(k.kwh)), heel(k.z), heel(k.c), getal(k.socNa) === null ? null : Math.round(k.socNa * 10) / 10]; }
L.n++; L.dek += Math.min(120000, nu - (L.ts || Math.max(q, nu - 5000))); L.ts = nu;
{
    const modus = String(st.modus || ""), doet = uit ? 4 : dess ? 3 : modus.startsWith("laden") ? 1 : modus === "ontladen" ? 2 : 0, tekst = String(st.omschrijving || ""), pm = L.plan ? L.plan[0] : 0, socPlan = L.plan ? L.plan[4] : null;
    L.doet[doet] = (L.doet[doet] || 0) + 1;
    const jk = global.get("jk_bms") || {}, ccl = nu - Number(jk.ts) < 120000 ? getal(jk.ccl) : null, v = getal(jk.spanning), live = global.get("accu_omvormer_live") || {}, net = ["netL1", "netL2", "netL3"].map(f => live[f]).filter(o => o && nu - Number(o.ts) < 120000).reduce((a, o) => a + Number(o.v || 0), 0);
    const maxSoc = getal(vi.laadDoelSocPct) ?? 100, minSoc = getal(vi.ontladenMinSocPct) ?? 0;
    // Dat de sturing "doel bereikt" zegt is niet genoeg: op 1 januari stond dat er ook terwijl de accu nog bijna leeg was. De gemeten SoC moet kloppen.
    const r = uit ? 7 : dess ? 6 : st.leersessie === true ? 5 : st.handmatigActief === true ? 4 : st.naladen === true ? 8
        : pm && st.socProbleem ? 9
        : pm === 1 && doet !== 1 && soc !== null && soc >= Math.min(socPlan ?? 100, maxSoc) - 1.5 ? 1
        : pm === 2 && doet !== 2 && soc !== null && /bereikt|rest bewaard/.test(tekst) && (soc <= (socPlan ?? 0) + 2 || soc <= minSoc + 1) ? 2
        : pm === 2 && (doet === 2 ? /verlaagd van/ : /uitgesteld/).test(tekst) ? 3
        : pm === 1 && doet === 1 && ((soc !== null && soc >= 97) || (ccl !== null && v && Math.abs(L.plan[1] || 0) * 4000 > 0 && ccl * v < Math.abs(L.plan[1]) * 4000 * 0.8)) ? 10
        : pm === 1 && doet === 1 && getal(st.aansluitW) && net >= st.aansluitW * 0.85 ? 11
        : k && L.plan && M[k.m] !== pm ? 13 : 0;
    if (r) L.waarom[r] = (L.waarom[r] || 0) + 1;
    const top = (o) => { const e = Object.entries(o).sort((a, b) => b[1] - a[1])[0]; return e ? [Number(e[0]), e[1]] : [null, 0]; }, [w, wn] = top(L.waarom);
    // Voor het record van dit kwartier; 3.0 zet het erbij als het kwartier klaar is. Minder dan 60% van het kwartier gezien: RESS was gestopt.
    if (L.plan) rijen[q] = [...L.plan, top(L.doet)[0], L.dek < 0.6 * (nu - q) ? 12 : wn >= L.n * 0.3 ? w : 0];
    for (const t of Object.keys(rijen)) if (Number(t) < q - 2 * Q) delete rijen[t];
    global.set("verloop_rij", rijen);
}
context.set("L", L);

// ---- na het kwartier ----
const vorig = q - Q; let gewijzigd = false;
if (global.get("stat_geladen") && W.laatst < vorig && nu - q > 8000) {
    const data = global.get("stat_data") || {}, D = VERLOOP.dagen(TZ, data), vandaag = D.dagVan(vorig), rec = (data[vandaag.slice(0, 7)] || {})[vorig];
    if (rec || nu - q > 60000) {
        W.laatst = vorig; W.controleTs = nu; gewijzigd = true;
        const lijst = []; for (let i = 11; i >= 0; i--) { const t = vorig - i * Q, r = (data[D.dagVan(t).slice(0, 7)] || {})[t]; lijst.push(r ? VERLOOP.lees(t, r) : { ts: t, oordeel: null, plan: null }); }
        const x = lijst[11], open = W.items.find(i => i.soort === "planning" && !i.eind), actie = (y) => y.plan && y.plan.m > 0;
        if (x.oordeel === "rood" || x.oordeel === "oranje") {
            const zelfde = lijst.filter(y => actie(y) && y.plan.m === x.plan.m && y.oordeel !== "reden"), rood = zelfde.filter(y => y.oordeel === "rood");
            const gepland = zelfde.reduce((a, y) => a + Math.abs(y.plan.accu || 0), 0), tekort = zelfde.reduce((a, y) => a + y.tekort, 0);
            // Achter elkaar = van de geplande kwartieren; een wachtkwartier ertussen telt niet mee (de planning schuift gemist laden steeds op)
            const nodig = (x.oordeel === "rood" && ((zelfde.at(-2) || {}).oordeel === "rood" || rood.length >= 3)) || (actie(x) && zelfde.filter(y => y.oordeel !== "goed").length >= 2 && tekort >= 1 && tekort > 0.25 * gepland);
            if (actie(x) && (nodig || open)) {
                const fout = zelfde.filter(y => (y.oordeel === "rood" || y.oordeel === "oranje") && (!open || y.ts >= open.begin)), werk = zelfde.filter(y => y.ts >= fout[0].ts), som = (f) => werk.reduce((a, y) => a + f(y), 0), kw = r2(som(y => Math.max(0, x.plan.m === 1 ? y.accu : -y.accu))), kp = r2(som(y => Math.abs(y.plan.accu || 0)));
                const afw = x.plan.m === 1 ? (kw < kp / 2 ? "laadt_niet" : "laadt_te_weinig") : kw < kp / 2 ? "ontlaadt_niet" : "ontlaadt_te_weinig", reden = x.reden || null;
                const g = { afwijking: afw, soc: x.soc, socGepland: x.plan.soc, kwh: kw, kwhGepland: kp, gemist: open ? Math.max(open.gegevens.gemist + 1, fout.length) : fout.length, tot: x.ts + Q, reden };
                const o = open || { id: "planning-" + fout[0].ts, soort: "planning", niveau: "warn", begin: fout[0].ts, eind: null, voor: "alle", pagina: "ress" };
                o.titel = TEKST[afw][0]; o.gegevens = g;
                o.tekst = `${TEKST[afw][1]} ${hm(o.begin)} tot ${hm(g.tot)}: ${nl("{w} van {p} kWh.", { w: String(kw).replace(".", ","), p: String(kp).replace(".", ",") })} ${reden ? VERLOOP.REDEN[reden] : "Geen bekende reden"}.`;
                if (!open) { W.items.unshift(o); meld("waarschuwing", `${o.titel}: ${o.tekst}`); }
            }
        } else if (open) {
            // Opgelost: een gepland kwartier ging goed (of had een bekende reden), of er staat een uur niets meer gepland
            const rust = lijst.slice(-4).every(y => !actie(y));
            if (actie(x) || rust) { open.eind = nu; meld("info", actie(x) && x.oordeel === "goed" ? "De accu volgt de planning weer" : "Waarschuwing over de planning is voorbij"); }
        }
        W.items = W.items.filter(i => !i.eind || nu - i.eind < 48 * 3600000).slice(0, 20);
        // ---- een keer per dag: loopt de planning structureel uit de pas? ----
        const gisteren = D.erbij(D.dagVan(nu), -1);
        if (W.dag !== gisteren) {
            W.dag = gisteren; const w = VERLOOP.week(D, nu, gisteren), T = { laden: "Laden", ontladen: "Ontladen", zon: "Zon", huis: "Verbruik" };
            for (const s in T) { if (w[s].kant && W.pas[s] !== w[s].kant) meld("info", `${T[s]}: ${w[s].aantal} van de laatste 7 dagen duidelijk ${w[s].kant > 0 ? "hoger" : "lager"} dan gepland. Zie Verloop op de pagina RESS.`); if (w.dagen >= 5) W.pas[s] = w[s].kant; }
        }
    }
}
global.set("ress_waarschuwingen", W);
const nuOpen = W.items.filter(x => !x.eind).length;
node.status({ fill: nuOpen ? "red" : "green", shape: "dot", text: nuOpen ? W.items[0].titel : W.controleTs ? `${hm(W.controleTs)} gecontroleerd` : "wacht op het eerste kwartier" });
// Alleen sturen als het beeld verandert (ook bij een andere taal of RESS aan en uit)
const b = beeld(), merk = JSON.stringify(b.payload) + taal; if (merk === context.get("merk") && !gewijzigd) return null;
context.set("merk", merk); b.payload.controle = W.controleTs; return b;
