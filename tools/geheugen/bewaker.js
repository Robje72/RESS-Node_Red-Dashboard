// Bewaker (build 74, uit tools/geheugen/bewaker.js). Kijkt elke minuut of RESS heeft wat het nodig heeft: prijzen van vandaag, na 15:00 die van morgen, en de
// zonverwachting. Ontbreekt er iets, dan een melding met de echte reden, de volgende poging en wat RESS intussen doet, en een melding als het is opgelost.
// Uitkomst in global prijs_bewaker { ts, vandaag, morgen, zon } voor het RESS-scherm (4.0) en de app (6.0): per deel { ok, code, tekst, reden, volgende, doet }.
// De teksten zijn sleutels van de vertaaltabel met waarden: { t, v }. De melding zelf is Nederlands.
const RESS = global.get("ress_hoofdschakelaar"), nu = Date.now(), start = context.get("start") || nu;
context.set("start", start);
if (!RESS || RESS.aan === false || (global.get("ress_installatie") || {}).nodig) { global.set("prijs_bewaker", null); context.set("gemeld", {}); node.status({ fill: "grey", shape: "ring", text: RESS && RESS.aan === false ? "RESS staat uit" : "wacht" }); return null; }
const TZ = global.get("ess_tijdzone") || "Europe/Amsterdam";
const dag = (ts) => { const [j, m, d] = new Date(ts).toLocaleDateString("sv-SE", { timeZone: TZ }).split("-"); return `${d}-${m}-${j}`; };
const min = (() => { const p = new Date(nu).toLocaleTimeString("nl-NL", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).split(":"); return Number(p[0]) * 60 + Number(p[1]); })();
const vandaag = dag(nu), morgen = dag(Date.parse(new Date(nu).toLocaleDateString("sv-SE", { timeZone: TZ }) + "T12:00:00Z") + 86400000);
const vul = (o) => o ? Object.entries(o.v || {}).reduce((a, [k, x]) => a.split("{" + k + "}").join(x), o.t) : "";
const heeft = (d) => (global.get("stroomprijzen_tabel_" + d) || []).length > 0 || !!(global.get("prijs_geheugen") || {})[d];
const ps = global.get("prijs_ophalen_status") || {}, bron = ((global.get("api_instellingen") || {}).prijzen || {}).naam || "EnergyZero";
const reden = (s, d) => !s || s.datum !== d || !s.ts ? { code: "wacht", t: "Er is nog niet gevraagd om deze prijzen.", v: {} }
    : /tariefformule/.test(s.fout || "") ? { code: "formule", t: "De tariefformule klopt niet (Instellingen > 2).", v: {} }
    : s.fout ? { code: /^HTTP/.test(s.fout) || /geen prijzen/.test(s.fout) ? "bron" : "verbinding", t: /^HTTP/.test(s.fout) || /geen prijzen/.test(s.fout) ? "{b} geeft een fout: {f}." : "Geen verbinding met {b}.", v: { b: bron, f: s.fout } }
    : { code: "nietvrij", t: "{b} heeft ze nog niet vrijgegeven.", v: { b: bron } };
const regels = (kop, r, volg, doet) => ({ ok: false, code: r.code, kop, reden: { t: r.t, v: r.v }, volgende: volg, doet, tekst: [kop, r, volg, doet].map(vul).filter(Boolean).join(" ") });
const uit = { ts: nu };
{
    const s = ps.vandaag, r = reden(s, vandaag);
    uit.vandaag = heeft(vandaag) ? { ok: true } : regels({ t: "Er zijn geen prijzen voor vandaag.", v: {} }, r,
        s && s.bezig && s.volgende ? { t: "Volgende poging om {t}.", v: { t: String(s.volgende).slice(-5) } } : r.code === "formule" ? null : { t: "RESS probeert het vanzelf opnieuw.", v: {} },
        { t: "Tot die tijd staat de accu in de wachtstand; handmatig laden kan wel.", v: {} });
}
{
    const s = ps.morgen, r = reden(s, morgen);
    if (heeft(morgen)) uit.morgen = { ok: true };
    else if (min < 780) uit.morgen = { ok: false, code: "vroeg", kop: null, reden: { t: "RESS haalt de prijzen van morgen op vanaf 13:00.", v: {} }, volgende: null, doet: null, tekst: "RESS haalt de prijzen van morgen op vanaf 13:00." };
    else {
        const uur = Math.floor(min / 60) + 1;
        const volg = min < 1260 ? { t: "Volgende poging om {t}.", v: { t: String(uur).padStart(2, "0") + ":00" } } : { t: "Automatisch ophalen is gestopt om 21:00. Je kunt de prijzen zelf opvragen met Herberekenen.", v: {} };
        uit.morgen = regels({ t: "De prijzen van morgen zijn er niet.", v: {} }, r, r.code === "formule" ? null : volg, { t: "RESS plant tot middernacht door; Slim laden rekent met de prijzen van vandaag.", v: {} });
    }
}
{
    const z = global.get("zon_voorspelling"), st = global.get("zon_status") || {}, aan = ((global.get("api_instellingen") || {}).zon || {}).aan === true;
    const vers = z && Array.isArray(z.uren) && z.uren.some(u => Number(u.eind) > nu);
    uit.zon = !aan || vers ? { ok: true } : regels({ t: "Er is geen zonverwachting.", v: {} }, st.fout ? { code: "bron", t: "{b} geeft een fout: {f}.", v: { b: st.naam || "Meteoserver", f: st.fout } } : { code: "wacht", t: "", v: {} },
        { t: "RESS probeert het elke 10 minuten opnieuw.", v: {} }, { t: "Tot die tijd rekent RESS zonder zon.", v: {} });
}
// Accucapaciteit (build 77): leeg telt als 32, zoals in de planning. Is hij 0 (tot en met build 76 mocht dat), dan verandert RESS die waarde niet zelf maar vraagt erom.
{
    const c = (global.get("victron_blok_instellingen") || {}).accuCapaciteitKwh, leeg = c === undefined || c === null || c === "" || !Number.isFinite(Number(c));
    uit.accu = leeg || Number(c) > 0 ? { ok: true } : regels({ t: "De accucapaciteit is niet ingevuld.", v: {} }, { code: "capaciteit", t: "", v: {} }, { t: "Vul bij Instellingen > 4 de grootte van je accu in kWh in.", v: {} },
        { t: "Tot die tijd maakt RESS geen planning en staat de accu in de wachtstand.", v: {} });
}
global.set("prijs_bewaker", uit);
// ---- een melding per voorval, en een als het is opgelost ----
const gemeld = context.get("gemeld") || {}, wacht = nu - start < 180000;   // vlak na de start eerst laten ophalen
const NAAM = { accu: "De accucapaciteit", vandaag: "De prijzen van vandaag", morgen: "De prijzen van morgen", zon: "De zonverwachting" };
const lijst = global.get("ess_meldingen") || [];
const meld = (niveau, tekst) => { lijst.unshift({ ts: nu, bron: "Bewaker", niveau, tekst }); global.set("ess_meldingen", lijst.slice(0, 50)); };
for (const k of ["accu", "vandaag", "morgen", "zon"]) {
    const x = uit[k], d = k === "morgen" ? morgen : k === "vandaag" ? vandaag : k, telt = !x.ok && x.code !== "vroeg" && !wacht && (k !== "morgen" || min >= 900) && (k !== "zon" || nu - (context.get("zonWeg") || nu) > 1200000);
    if (k === "zon") context.set("zonWeg", x.ok ? null : context.get("zonWeg") || nu);
    const fase = k === "morgen" && min >= 1261 ? "na21" : "a";
    if (telt && (!gemeld[k] || gemeld[k].d !== d || (fase === "na21" && gemeld[k].fase !== "na21"))) { gemeld[k] = { d, fase }; meld(k === "vandaag" || k === "accu" ? "fout" : "waarschuwing", x.tekst); }
    else if (x.ok && gemeld[k]) { if (gemeld[k].d === d) meld("info", `${NAAM[k]} ${k === "accu" ? "is ingevuld" : k === "zon" ? "is binnen" : "zijn binnen"}`); delete gemeld[k]; }
}
context.set("gemeld", gemeld);
const mis = ["accu", "vandaag", "morgen", "zon"].filter(k => !uit[k].ok && uit[k].code !== "vroeg");
node.status(mis.length ? { fill: mis.includes("vandaag") || mis.includes("accu") ? "red" : "yellow", shape: "ring", text: `mist: ${mis.join(", ")}` } : { fill: "green", shape: "dot", text: "alles is er" });
return null;
