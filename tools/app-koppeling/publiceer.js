// Zet de RESS-gegevens voor de app op robosoft/ress/* (retained). Afspraak: docs/ress-mqtt.md in github.com/Robje72/RESS-App.
// Elke 5 s bekeken (tik), elk bericht op zijn eigen tempo (tempo-app.js): status altijd, de andere bij een wijziging en minstens elke 5 minuten.
// Na een opdracht (topic "nu") alles meteen; opent de app een pagina (topic "open"), dan meteen wat voor die pagina gewijzigd is.
const TZ = global.get("ess_tijdzone") || "Europe/Amsterdam";
const nu = Date.now();
const RESS = global.get("ress_hoofdschakelaar") || { aan: true, uitSinds: null }, uitgezet = RESS.aan === false;
const leer = (() => { const l = global.get("accu_leersessie_sturing"); return l && nu - Number(l.ts) < 60000 ? l : null; })();
const LOS = global.get("ress_losgelaten") || {}, DC = global.get("dess_cerbo");
const direct = msg.topic === "nu", BERICHTEN = ["schema", "analyse", "meldingen", "instellingen"];
const bekeken = context.get("bekeken") || {}, bijOpen = msg.topic === "open" ? APPTEMPO.van(msg.pagina) : [];
// RESS aan of uit, losgelaten, Dynamic ESS en de leersessie: meteen melden
const stand = [uitgezet, !!LOS.klaar, uitgezet && DC ? DC.mode : null, leer ? leer.modus : null, (global.get("ress_beginnen") || {}).nodig ? global.get("ress_beginnen").stap : null].join("|"), anders = stand !== context.get("stand");
context.set("stand", stand);
const isTijd = (k) => direct || bijOpen.includes(k) || nu - (bekeken[k] || 0) >= APPTEMPO.sec(k) * 1000 - 2500;
const doeStatus = anders || isTijd("status"), doe = uitgezet ? [] : BERICHTEN.filter(isTijd);
if (!doeStatus && !doe.length) return null;
if (doeStatus) bekeken.status = nu;
doe.forEach(k => { bekeken[k] = nu; });
context.set("bekeken", bekeken);
const inst = global.get("victron_blok_instellingen") || {};
const toMin = (s) => { const p = String(s || "00:00").split(":"); return (Number(p[0]) % 24) * 60 + Number(p[1] || 0); };
const eindMin = (s) => (toMin(s) === 0 ? 1440 : toMin(s));
const fmt = (ts) => new Date(ts).toLocaleTimeString("nl-NL", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });
const getal = (x) => (x !== "" && x !== null && x !== undefined && Number.isFinite(Number(x))) ? Number(x) : null;

const dagInfo = (offset) => {
    const [y, m, d] = new Date().toLocaleString("sv-SE", { timeZone: TZ }).split(" ")[0].split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + offset));
    const dd = String(dt.getUTCDate()).padStart(2, "0"), mm = String(dt.getUTCMonth() + 1).padStart(2, "0"), yy = dt.getUTCFullYear();
    return { datumStr: `${dd}-${mm}-${yy}`, iso: `${yy}-${mm}-${dd}` };
};
const [hh, mi] = new Date().toLocaleString("sv-SE", { timeZone: TZ }).split(" ")[1].split(":").map(Number);
const nuMin = (hh % 24) * 60 + mi;

let ov = global.get("handmatige_override");
if (ov && ov.actief && nu >= Number(ov.eindTimestamp)) ov = null;
const ovActief = Boolean(ov && ov.actief);

const isDag = (sMin) => {
    const a = toMin(inst.ladenDagStart || "06:00"), b = toMin(inst.ladenNachtStart || "21:00");
    return a < b ? (sMin >= a && sMin < b) : (sMin >= a || sMin < b);
};
// Gehaald laadvermogen uit de planning (build 81); null = te weinig gemeten of het ingestelde vermogen wordt gehaald
const gehaald = (global.get("planning_doorlopend") || {}).laadvermogen || {};
const laadW = (sMin) => getal(gehaald[isDag(sMin) ? "dag" : "nacht"]) ?? Math.abs(getal(isDag(sMin) ? inst.ladenDagAcSetpointW : inst.ladenNachtAcSetpointW) ?? 6000);
const ontlaadW = (sMin) => Math.abs(getal(isDag(sMin) ? inst.ontlaadDagAcSetpointW : inst.ontlaadNachtAcSetpointW) ?? 6000);

// Kwartieren van een dag met de stand per kwartier, zoals de tijdlijn van het dashboard (Flow 4.0).
const bouwDag = (offset) => {
    const { datumStr, iso } = dagInfo(offset);
    const tabel = global.get("stroomprijzen_tabel_" + datumStr) || [];
    // Verwachte bruto zonopbrengst per uur (1.5): eind van het uur -> gemiddeld W
    const zonW = new Map();
    ((global.get("zon_voorspelling") || {}).uren || []).forEach(u => { const w = getal(u.w); if (w !== null) zonW.set(Number(u.eind), w); });
    const zonEinden = [...zonW.keys()], zonVan = Math.min(...zonEinden), zonTot = Math.max(...zonEinden);
    // kWh in een kwartier; null buiten de voorspelling. Een uur dat de bron binnen de voorspelling weglaat (nacht) is 0.
    const zonKwh = (ts) => {
        const eind = Math.floor(ts / 3600000) * 3600000 + 3600000;
        if (zonW.has(eind)) return Number((zonW.get(eind) / 4000).toFixed(3));
        return zonEinden.length && eind > zonVan && eind < zonTot ? 0 : null;
    };
    let blokken = global.get("stroomprijzen_blokken_" + datumStr);
    if (!Array.isArray(blokken)) {
        const mc = global.get("stroomprijzen_blokken_morgen");
        blokken = (Array.isArray(mc) && mc[0] && mc[0].datum === datumStr) ? mc : [];
    }
    const wachtSoc = getal(inst.wachtMinSocPct) ?? 10;
    let ovStart = null, ovEind = null;
    if (offset === 0 && ovActief) {
        ovStart = Math.floor(nuMin / 15) * 15;
        ovEind = Math.min(1440, nuMin + Math.max(1, Math.ceil((Number(ov.eindTimestamp) - nu) / 60000)));
    }
    const kwartieren = tabel.filter(r => r && r.start && Number.isFinite(Number(r.start_ts))).map(r => {
        const sMin = toMin(r.start);
        let modus = "wacht", soc = wachtSoc;
        if (ovStart !== null && sMin >= ovStart && sMin < ovEind) {
            modus = String(ov.modus || "wacht");
            soc = null;
        } else {
            for (const c of blokken) {
                const lb = c.laad_blok;
                if (lb) {
                    const lkw = Array.isArray(lb.kwartieren) && lb.kwartieren.length ? lb.kwartieren.find(k => toMin(k.start) === sMin) : null;
                    if (lkw || (!(Array.isArray(lb.kwartieren) && lb.kwartieren.length) && sMin >= toMin(lb.start) && sMin < eindMin(lb.eind))) {
                        modus = "laden"; soc = getal((lkw || lb).doel_soc_pct) ?? 100; break;
                    }
                }
                const kw = c.ontlaad_blok && Array.isArray(c.ontlaad_blok.kwartieren) ? c.ontlaad_blok.kwartieren.find(k => toMin(k.start) === sMin) : null;
                if (kw) { modus = "ontladen"; soc = getal(kw.doel_soc_pct); break; }
                const wb = Array.isArray(c.wacht_blokken) ? c.wacht_blokken.find(w => sMin >= toMin(w.start) && sMin < eindMin(w.eind)) : null;
                if (wb) { modus = "wacht"; soc = getal(wb.doel_soc_pct) ?? wachtSoc; break; }
            }
        }
        // Maximaal per kwartier (omvormervermogen x 15 min); de verwachte energie (kwh) wordt verderop berekend.
        const kwhMax = modus === "laden" ? laadW(sMin) / 4000 : modus === "ontladen" ? ontlaadW(sMin) / 4000 : 0;
        return {
            t: Number(r.start_ts), start: r.start, eind: r.eind, modus,
            inkoop: getal(r.prijs_inkoop_zonneplan ?? r.prijs_allin_incl_btw),
            verkoop: getal(r.prijs_verkoop_zonneplan ?? r.prijs_allin_incl_btw),
            soc, kwhMax, kwh: 0, zon: zonKwh(Number(r.start_ts)),
        };
    });
    const cycli = blokken.map((c, i) => {
        const lb = c.laad_blok, ob = c.ontlaad_blok || {};
        const wb = Array.isArray(c.wacht_blokken) && c.wacht_blokken.length ? c.wacht_blokken[0] : null;
        return {
            nr: c.cyclus || i + 1,
            marge: getal(c.gemiddelde_marge),
            laden: lb ? { van: lb.start, tot: lb.eind, doel: getal(lb.doel_soc_pct) } : null,
            wacht: wb ? { van: wb.start, tot: wb.eind, min: getal(wb.doel_soc_pct) } : null,
            ontladen: ob.start ? { van: ob.start, tot: ob.eind, kwartieren: getal(ob.aantal_kwartieren) } : null,
            dal: lb ? getal(lb.gemiddelde_prijs) : null,
            piek: getal(ob.gemiddelde_prijs),
        };
    });
    let melding = null;
    if (!kwartieren.length) {
        const ps = (global.get("prijs_ophalen_status") || {})[offset === 0 ? "vandaag" : "morgen"];
        melding = ps && ps.ok === false && ps.fout
            ? `Nog geen blokken. Prijzen ophalen mislukt (${ps.fout || "fout"})` + (ps.bezig ? `, poging ${ps.poging}/${ps.max || 9}, volgende ${ps.volgende || "-"}.` : ".")
            : (offset === 0 ? "Nog geen prijzen voor vandaag." : ((global.get("prijs_bewaker") || {}).morgen || {}).tekst || "Nog geen blokken. De prijzen voor morgen komen vanaf 13:00.");
    } else if (!cycli.length) {
        const accu = (global.get("prijs_bewaker") || {}).accu;
        melding = accu && !accu.ok ? accu.tekst : "Geen laad- of ontlaadcyclus: het prijsverschil is te klein.";
    }
    // Tijdstip waarop de planning gegenereerd is: bij een nieuwe blokindeling, of na "Prijzen & blokken herberekenen" in de app
    const gen = context.get("gegenereerd") || {};
    const sleutel = JSON.stringify(blokken);
    const herb = Number(flow.get("app_herbereken_ts")) || 0;
    let g = gen[datumStr];
    if (blokken.length && (!g || g.sleutel !== sleutel || herb > g.ts)) g = { sleutel, ts: herb > (g ? g.ts : 0) ? herb : nu };
    if (g) { gen[datumStr] = g; context.set("gegenereerd", gen); }
    return { datum: iso, melding, kwartieren, cycli, blokken, gegenereerd: blokken.length && g ? g.ts : null };
};

const vandaag = bouwDag(0), morgen = bouwDag(1);
const NAAM = { laden: "Laden", ontladen: "Ontladen", wacht: "Wachtstand" };

// Aaneengesloten stuk met dezelfde stand rond kwartier i
const stuk = (kw, i) => {
    let a = i, b = i;
    while (a > 0 && kw[a - 1].modus === kw[i].modus) a--;
    while (b < kw.length - 1 && kw[b + 1].modus === kw[i].modus) b++;
    return { a, b };
};
const kwVandaag = vandaag.kwartieren;
const iNu = kwVandaag.findIndex(k => nu >= k.t && nu < k.t + 900000);

// Analyse (zoals "Verzamel Accu-analyse" in Flow 4.0)
const regels = [];
const soc = global.get("battery_soc");
const socTs = Number(global.get("battery_soc_ts"));
if (soc === null || soc === undefined || !Number.isFinite(socTs)) regels.push({ label: "SoC-uitlezing", waarde: "Onbekend", niveau: "err" });
else if (global.get("battery_soc_bevroren") === true) regels.push({ label: "SoC-uitlezing", waarde: `Bevroren op ${soc}%`, niveau: "err" });
else if (nu - socTs > 60000) regels.push({ label: "SoC-uitlezing", waarde: `Verouderd (${Math.round((nu - socTs) / 60000)} min)`, niveau: "err" });
else regels.push({ label: "SoC-uitlezing", waarde: `OK · ${Number(soc).toFixed(1).replace(".", ",")}%`, niveau: "ok" });

const nom = getal(inst.accuCapaciteitKwh) ?? 32;
const cap = global.get("accu_capaciteit_effectief");
let capKwh = null;
if (nom <= 0) regels.push({ label: "Capaciteit", waarde: "Uit (accucapaciteit 0)", niveau: "" });
else if (cap && Number.isFinite(Number(cap.kwh)) && nu - Number(cap.ts) < 48 * 3600000) {
    capKwh = Number(cap.kwh);
    regels.push({ label: "Capaciteit", waarde: `${capKwh.toFixed(1).replace(".", ",")} kWh gemeten (${nom} ingesteld)`, niveau: capKwh < nom * 0.9 ? "warn" : "ok" });
} else regels.push({ label: "Capaciteit", waarde: `${nom} kWh ingesteld (nog geen meting)`, niveau: "" });

// Accu-lijn voor de app: gemeten SoC per kwartier (verleden) en een prognose vanaf de actuele SoC.
// Laden stijgt tot het doel, ontladen daalt tot het doel, wachten blijft gelijk. Morgen gaat verder vanaf middernacht.
{
    const capPrognose = capKwh ?? (nom > 0 ? nom : 32);
    const socNu = getal(soc);
    const vers = socNu !== null && Number.isFinite(socTs) && nu - socTs <= 120000 && global.get("battery_soc_bevroren") !== true;
    const hist = context.get("soc_hist") || {};
    const dVan = dagInfo(0).datumStr;
    Object.keys(hist).forEach(k => { if (k !== dVan) delete hist[k]; });
    if (vers && iNu >= 0) { hist[dVan] = hist[dVan] || {}; hist[dVan][iNu] = Number(socNu.toFixed(1)); context.set("soc_hist", hist); }
    const gem = hist[dVan] || {};
    const minSoc = getal(inst.wachtMinSocPct) ?? 10;
    let p = vers ? socNu : null;
    const stap = (q) => {
        const d = q.kwhMax / capPrognose * 100;
        if (q.modus === "laden") p = Math.max(p, Math.min(q.soc ?? 100, p + d));
        else if (q.modus === "ontladen") p = Math.min(p, Math.max(q.soc ?? minSoc, p - d));
        return Number(p.toFixed(1));
    };
    // De doorlopende planning (2.0) rekent het huisverbruik en de zon mee, ook tijdens het wachten: die lijn gaat voor (build 69)
    const pd = global.get("planning_doorlopend"), lijn = new Map(pd && nu - Number(pd.berekend) < 1200000 && Array.isArray(pd.kwartieren) ? pd.kwartieren.filter(k => !k.voorbij && getal(k.socNa) !== null).map(k => [k.ts, k.socNa]) : []);
    const volg = (q) => { const oud = stap(q); if (!lijn.has(q.t)) return oud; p = lijn.get(q.t); return p; };
    kwVandaag.forEach((q, i) => {
        q.gemeten = iNu >= 0 && i < iNu ? (gem[i] ?? null) : (i === iNu && vers ? Number(socNu.toFixed(1)) : null);
        q.prognose = p !== null && iNu >= 0 && i > iNu ? volg(q) : null;
    });
    morgen.kwartieren.forEach(q => { q.gemeten = null; q.prognose = p !== null ? volg(q) : null; });

    // Verwachte energie per kwartier (kWh aan de netkant), in plaats van het maximale omvormervermogen x 15 min.
    // - Verleden: wat 3.0 in dat kwartier echt gemeten heeft (accu laden of ontladen, gelijk aan Statistieken; build 79). Ontbreekt die meting, dan uit de
    //   gemeten SoC: het geheugen bewaart de stand aan het eind van elk kwartier, dus het verschil met het kwartier ervoor. Anders volgens de planning.
    //   (Tot en met build 78 het verschil met het kwartier erna: een los laadkwartier kwam zo op 0,0 kWh.)
    // - Ontladen: uit het live ontlaadplan als dat er is, anders tot de geplande SoC van het kwartier (reservekwartieren 0).
    // - Laden: de energie uit de doorlopende planning (build 70), want die telt het huisverbruik tijdens het wachten mee. Zonder planning: met vol
    //   vermogen tot de doel-SoC van het laadblok, daarna 0.
    // Rendement laden+ontladen uit Instellingen > 4: de helft van het verlies bij laden, de helft bij ontladen.
    const rend = Math.min(1, Math.max(0.5, (getal(inst.rendementPct) ?? 100) / 100));
    const eenRicht = Math.sqrt(rend);
    const live = global.get("ontlaad_plan_live");
    const liveKwh = {};
    if (live && live.datum === dagInfo(0).datumStr && Array.isArray(live.kwartieren)) live.kwartieren.forEach(k => { liveKwh[k.start] = getal(k.kwh); });
    const gepland = new Map(lijn.size ? pd.kwartieren.filter(k => !k.voorbij && getal(k.socVoor) !== null).map(k => [k.ts, k]) : []);
    const minOntl = getal(inst.ontladenMinSocPct) ?? minSoc;
    let pv = getal(gem[0]) ?? minOntl;
    const verwacht = (q, i, vandaag) => {
        let voor = pv;
        const meting = (j) => (j === iNu && vers ? socNu : getal(gem[j]));
        const rec = vandaag && iNu >= 0 && i < iNu ? ((global.get("stat_data") || {})[dVan.split("-").reverse().slice(0, 2).join("-")] || {})[q.t] : null;
        if (Array.isArray(rec)) {
            pv = meting(i) ?? pv;
            const som = (...ix) => ix.reduce((t, x) => t + (getal(rec[x]) ?? 0), 0) / 1000;
            return q.modus === "laden" ? som(1, 3) : q.modus === "ontladen" ? som(5, 6) : 0;
        }
        if (vandaag && iNu >= 0 && i < iNu && meting(i) !== null && meting(i - 1) !== null) {
            const a = meting(i - 1), b = meting(i);
            pv = b;
            if (q.modus === "laden" && b > a) return (b - a) / 100 * capPrognose / eenRicht;
            if (q.modus === "ontladen" && b < a) return (a - b) / 100 * capPrognose * eenRicht;
            return 0;
        }
        if (vandaag && i === iNu && vers) pv = socNu;
        const g = vandaag && i <= iNu ? null : gepland.get(q.t);
        if (g) pv = voor = g.socVoor;
        if (g && q.modus === "laden" && g.m === "l" && getal(g.kwh) !== null) { pv = getal(g.socNa) ?? pv; return g.kwh; }
        if (q.modus === "laden") {
            const start = pv, doel = q.soc ?? 100;
            pv = Math.max(start, Math.min(doel, start + q.kwhMax * eenRicht / capPrognose * 100));
            return (pv - start) / 100 * capPrognose / eenRicht;
        }
        if (q.modus === "ontladen") {
            const start = vandaag && i === iNu && vers ? socNu : voor;
            if (vandaag && liveKwh[q.start] !== undefined && liveKwh[q.start] !== null) {
                pv = Math.max(minOntl, start - liveKwh[q.start] / eenRicht / capPrognose * 100);
                return liveKwh[q.start];
            }
            const doel = q.soc ?? minOntl;
            pv = Math.min(start, Math.max(doel, start - q.kwhMax / eenRicht / capPrognose * 100));
            return (start - pv) / 100 * capPrognose * eenRicht;
        }
        return 0;
    };
    kwVandaag.forEach((q, i) => { q.kwh = Number(Math.max(0, verwacht(q, i, true)).toFixed(3)); });
    morgen.kwartieren.forEach((q, i) => { q.kwh = Number(Math.max(0, verwacht(q, i, false)).toFixed(3)); });
}

const lr = global.get("laadblok_resultaat");
if (lr && lr.datum) {
    const afw = Number(lr.afwijkingPct);
    regels.push({ label: "Laatste laadblok", waarde: `${lr.werkelijkPct}% i.p.v. ${lr.verwachtPct}% (${afw >= 0 ? "+" : ""}${afw}%)`, niveau: afw <= -3 ? "warn" : "ok" });
}
const ps = global.get("prijs_ophalen_status") || {};
const nogNiet = (s) => s && !s.ok && !s.bezig && !s.fout && s.poging === undefined;
const volg = (s) => s.volgende ? String(s.volgende).slice(-5) : "";
const psTekst = (s) => !s ? "-" : s.wachtTot ? `Wordt opgehaald vanaf ${s.wachtTot}`
    : (s.ok && s.uur) ? `OK ${s.tijd} (uurprijzen${volg(s) ? `, volgende poging ${volg(s)}` : ""})` : s.ok ? `OK ${s.tijd} (${s.kwartieren}/${s.verwacht})`
    : nogNiet(s) ? `Nog niet gepubliceerd (laatste poging ${s.tijd}${volg(s) ? `, volgende ${volg(s)}` : ""})`
    : (!s.bezig && s.poging === undefined) ? `${s.fout} · volgende ${volg(s) || "-"}`
    : s.bezig ? `${s.fout} · poging ${s.poging}/${s.max || 9} · ${s.volgende || s.tijd}` : `GESTOPT na ${s.poging} pogingen (${s.fout})`;
regels.push({ label: "Prijzen vandaag", waarde: psTekst(ps.vandaag), niveau: !ps.vandaag ? "" : (ps.vandaag.ok && ps.vandaag.uur) ? "warn" : ps.vandaag.ok ? "ok" : "err" });
regels.push({ label: "Prijzen morgen", waarde: ps.morgen ? psTekst(ps.morgen) : (morgen.kwartieren.length ? "OK" : "Nog niet binnen"), niveau: !ps.morgen ? (morgen.kwartieren.length ? "ok" : "") : ps.morgen.ok ? (ps.morgen.uur ? "warn" : "ok") : (nogNiet(ps.morgen) || ps.morgen.wachtTot) ? "" : "err" });

const plan = global.get("ontlaad_plan_live");
let ontlaadplan = null;
if (plan && plan.datum === dagInfo(0).datumStr && Array.isArray(plan.kwartieren) && plan.kwartieren.length && nuMin < eindMin(plan.kwartieren[plan.kwartieren.length - 1].eind)) {
    const k = (x) => String(x).replace(".", ",");
    ontlaadplan = {
        tekst: `Berekend ${plan.berekend} bij ${plan.socPct}% SoC: ${k(plan.beschikbaarKwh)} kWh beschikbaar, ${k(plan.nodigKwh)} kWh gepland` +
            (plan.tekortKwh > 0 ? `, tekort ${k(plan.tekortKwh)} kWh. De duurste kwartieren gaan voor.` : plan.overschotKwh > 0 ? `, over ${k(plan.overschotKwh)} kWh.` : "."),
        rijen: plan.kwartieren.map(q => ({ t: q.start, prijs: getal(q.prijs), w: getal(q.w), kwh: getal(q.kwh) })),
    };
}
const waarsch = regels.filter(r => r.niveau === "warn" || r.niveau === "err");

// Meldingen (nieuwste eerst, maximaal 25)
const NIVEAU = { fout: "err", waarschuwing: "warn" };
const meldingen = { items: (global.get("ess_meldingen") || []).slice(0, 25).map(m => ({ tekst: m.tekst, tijd: Number(m.ts) || 0, niveau: NIVEAU[m.niveau] || "info" })) };

// Status
const s = global.get("ess_huidige_status") || {};
const dess = uitgezet ? !!(DC && DC.mode !== 0) : global.get("ess_ingeschakeld") === true;
let modus = String(s.modus || "").startsWith("laden") ? "laden" : (s.modus === "ontladen" ? "ontladen" : "wacht");
let modusTekst = "";
if (ovActief) { modus = "handmatig"; modusTekst = `Handmatig ${(NAAM[ov.modus] || ov.modus).toLowerCase()} tot ${ov.eindTijd}`; }
else if (dess) modusTekst = "DESS (VRM regelt)";
else if (iNu >= 0) { const { a, b } = stuk(kwVandaag, iNu); modusTekst = `${NAAM[kwVandaag[iNu].modus]} ${kwVandaag[a].start}–${kwVandaag[b].eind}`; }
else modusTekst = NAAM[modus] || modus;
// Naladen tot de CVL (2.0): de kwartiertekst zegt dan nog "Wachten", toon het naladen
const nl = !ovActief && !dess && s.naladen === true ? String(s.omschrijving || "").match(/NALADEN tot ([\d.,]+) V \((\d+)\/(\d+) min/) : null;
if (nl) { modus = "laden"; modusTekst = `Naladen tot ${Number(nl[1].replace(",", ".")).toFixed(2).replace(".", ",")} V (${nl[2]}/${nl[3]} min)`; }

if (uitgezet) { modus = "wacht"; modusTekst = "RESS staat uit"; }

let volgende = null;
if (!dess && !uitgezet) {
    const alle = kwVandaag.concat(morgen.kwartieren);
    const start = iNu >= 0 ? stuk(kwVandaag, iNu).b + 1 : alle.findIndex(k => k.t > nu);
    if (start >= 0 && start < alle.length) {
        const { a, b } = stuk(alle, start);
        const q = alle[a], blok = alle.slice(a, b + 1);
        const morgenTxt = q.t >= (morgen.kwartieren[0] || { t: Infinity }).t ? "morgen " : "";
        let tekst = `tot ${alle[b].eind}`;
        if (q.modus === "ontladen") {
            const n = blok.length;
            const c = vandaag.blokken.concat(morgen.blokken).find(c => c.ontlaad_blok && c.ontlaad_blok.start === q.start);
            tekst = `${n} kwartier${n === 1 ? "" : "en"}, tot ${alle[b].eind}` + (c && getal(c.gemiddelde_marge) !== null ? ` · marge €${Number(c.gemiddelde_marge).toFixed(3).replace(".", ",")}` : "");
        } else if (q.modus === "laden" && q.soc !== null) tekst += ` · doel ${q.soc}%`;
        else if (q.soc !== null) tekst += ` · min ${q.soc}%`;
        volgende = { titel: `${NAAM[q.modus] || q.modus} vanaf ${morgenTxt}${q.start}`, tekst };
    }
}
const zon = global.get("sell_price_schedule") || {};
const ESS_BUILD = "Build 0"; // ESS_BUILD
const status = {
    heartbeat: nu,
    build: Number((/Build (\d+)/.exec(ESS_BUILD) || [])[1]) || null,   // welke RESS-build er draait (build 77); ook als RESS uit staat of nog niet ingesteld is
    laadvermogen: (() => { const l = (global.get("planning_doorlopend") || {}).laadvermogen || {}; return { dag: getal(l.dag), nacht: getal(l.nacht) }; })(),   // build 81: gehaald laadvermogen in W aan de accukant, of null
    // Versienaam (build 78), naast het buildnummer: nummer, of het een voorversie is, en de tekst zoals het dashboard hem toont (in elke taal gelijk)
    versie: (t => { const m = /^(Pre-release )?(\d+\.\d+\.\d+)$/.exec(t); return m ? { nummer: m[2], pre: !!m[1], tekst: t } : null; })(ESS_BUILD.split(" · ")[0]),
    // Hoofdschakelaar (build 69): aan, sinds wanneer uit (epoch-ms), of alles losgelaten is, de laatste meting voor de statistieken en de echte stand van Dynamic ESS
    aan: !uitgezet, uitSinds: uitgezet ? RESS.uitSinds : null, losgelaten: uitgezet ? !!LOS.klaar : null,
    statTs: getal((global.get("stat_lopend") || {}).ts), dessCerbo: DC ? DC.mode !== 0 : null,
    // Loopt er een leersessie, dan weigert RESS alle andere opdrachten met code "leersessie"
    leersessie: leer ? { loopt: true, stap: leer.modus, klaar: getal(leer.klaar), tekst: leer.tekst } : { loopt: false, stap: null, klaar: null, tekst: null },
    // build 64: een regel per apparaat (thuisaccu, laadpaal, zon) zoals bij Actieve modus; uit 4.0 a78ba0a01bf4f926
    apparaten: global.get("ess_apparaten") || [],
    // Eerste installatie (build 70): stap is "module", "beheerder" of "omvormers"; module.oud = bijwerken kan vanuit het dashboard of met installatie/cmd
    // SD-kaart (build 73): stand, probleem en ruimte, of null zonder kaart; zie docs/app-koppeling.md
    sdKaart: (() => { const T = global.get("ressToegang"); return T && T.opslag && typeof T.opslag.kaart === "function" ? T.opslag.kaart() : null; })(),
    // Bewaker (build 74): zijn de prijzen en de zonverwachting er, en zo niet: waarom, wanneer de volgende poging is en wat RESS intussen doet. Null als RESS uit staat
    prijzen: (() => { const b = global.get("prijs_bewaker"), vul = (o) => o && o.t ? Object.entries(o.v || {}).reduce((a, [k, x]) => a.split("{" + k + "}").join(x), o.t) : null; if (!b || uitgezet) return null;
        return Object.fromEntries(["vandaag", "morgen", "zon", "accu"].map(k => { const x = b[k] || { ok: true }; return [k, x.ok ? { ok: true } : { ok: false, code: x.code, kop: vul(x.kop), reden: vul(x.reden), volgende: vul(x.volgende), doet: vul(x.doet) }]; })); })(),
    installatie: (() => { const b = global.get("ress_beginnen"); return b ? { nodig: b.nodig, stap: b.stap, module: b.module } : { nodig: false, stap: null, module: null }; })(),
    dess,
    modus,
    modusTekst,
    soc: getal(soc),
    kwhGemeten: capKwh,
    setpoint: uitgezet ? null : getal(s.gridSetpointW ?? global.get("current_grid_setpoint")),
    minSoc: uitgezet ? null : getal(s.minSocPct ?? global.get("current_min_soc")),
    zonuren: zon.sunrise && zon.sunset ? `${zon.sunrise}–${zon.sunset}` : "",
    zonnebonus: (global.get("tarief_instellingen") || {}).zonnebonusActief === true,
    zonnebonusMax: (() => { const b = TARIEVEN({}, true).uit.bonus; return b ? { max: b.maxKwh, gebruikt: b.kwh, bereikt: b.vol, zonderDagen: b.zonderDagen, tekst: b.tekst } : null; })(),   // build 78: null = geen maximum ingevuld
    volgende,
    handmatig: ovActief ? { stand: ov.modus, tot: Number(ov.eindTimestamp) } : null,
    standaardDuur: Math.min(getal(inst.handmatigMaxDuurMin) ?? 240, Math.max(getal(inst.handmatigMinDuurMin) ?? 15, getal(inst.handmatigOverrideDuurMin) ?? 60)),   // duur van een handmatige stand (Instellingen > 4)
    waarschuwingen: waarsch.length,
    waarschuwingTekst: waarsch.map(r => `${r.label.toLowerCase()} ${r.waarde}`).join(", "),
};

// Instellingen (VRM-token alleen de laatste 4 tekens)
const instellingen = { tijdzone: TZ };
SLEUTELS.forEach(([app, g, k, form, def]) => {
    let v = huidig(g, k, def);
    if (app === "vrmToken") v = v ? String(v).slice(-4) : "";
    instellingen[app] = v;
});
// Vaste waarde (geen instelling meer): verkoopschema altijd naar VRM
instellingen.verkoopschemaNaarVrm = true;
// Alleen-lezen rekenwaarden voor de app (zoals Instellingen op het dashboard)
const nachtKw = getal(inst.nachtverbruikKw), cvl = getal((global.get("jk_bms") || {}).cvlBulk);
instellingen.nachtverbruikKw = nachtKw;
instellingen.cvlBulk = cvl !== null && cvl > 0 ? cvl : null;

// Systeemrendement van de zonnepanelen (build 70): ingesteld, automatisch bijstellen en wat er uit de metingen komt
{ const z = (global.get("api_instellingen") || {}).zon || {}, b = global.get("zon_rendement") || {}; instellingen.zonRendement = { pct: getal(z.rendementPct) ?? 85, auto: z.rendAuto === true, berekend: getal(b.berekend), dagen: getal(b.dagen) ?? 0 }; }
{ const { type, ...b } = BALANS({}, true).uit; instellingen.volLaden = b; }   // wekelijks vol laden (build 74)
{ const { type, ...f } = TARIEVEN({}, true).uit; instellingen.formulesVanaf = f; }   // formules vanaf een datum (build 75)
instellingen.herstel = global.get("ress_herstel") || null;   // bedragen herstellen (build 75)
instellingen.nachtverbruikGemetenKw = getal(inst.nachtverbruikGemetenKw); instellingen.naladenAdviesMin = getal(inst.naladenAdviesMin);   // gemeten en geadviseerd (build 75)
instellingen.omvormers = global.get("omvormers_instellingen") || null;   // laatste keuzes van Snel instellen

// Zon naar de accu per kwartier in kWh (build 68), dezelfde berekening als de RESS-grafiek (4.0 9c40d12cc238eb61); null bij ontladen
const zonAccu = global.get("zon_accu") || {}, autoLaden = global.get("auto_laden") || {};   // autoLaden (build 75): { kwh, gepland } per kwartier
const schema = { dagen: [vandaag, morgen].map(d => ({ datum: d.datum, gegenereerd: d.gegenereerd, melding: d.melding, kwartieren: d.kwartieren.map(({ t, modus, inkoop, verkoop, soc, kwh, gemeten, prognose, zon }) => ({ autoLaden: autoLaden[t] ?? null, t, modus, inkoop, verkoop, soc, kwh, gemeten: gemeten ?? null, prognose: prognose ?? null, zon: zon ?? null, zonAccu: zonAccu[t] ?? null })), cycli: d.cycli })) };
const analyse = { regels, ontlaadplan };
// Na de laatste bekende prijs: voorlopige planning op gemiddelde prijzen (build 69), als blokken met de verwachte SoC aan het einde
schema.voorlopig = [];
((global.get("planning_doorlopend") || {}).verwacht || []).filter(k => k.ts + 900000 > nu).forEach(k => {
    const m = k.m === "l" ? "laden" : k.m === "o" ? "ontladen" : "wacht", l = schema.voorlopig[schema.voorlopig.length - 1];
    if (l && l.modus === m && l.tot === k.ts) { l.tot = k.ts + 900000; l.soc = k.socNa; } else schema.voorlopig.push({ van: k.ts, tot: k.ts + 900000, modus: m, soc: k.socNa });
});

const uit = doeStatus ? [{ topic: "robosoft/ress/status", payload: JSON.stringify(status), retain: true }] : [];
const vorige = context.get("vorige") || {};
[["schema", schema], ["analyse", analyse], ["meldingen", meldingen], ["instellingen", instellingen]].forEach(([naam, obj]) => {
    if (!doe.includes(naam)) return;
    const tekst = JSON.stringify(obj), v = vorige[naam] || {};   // ts telt niet mee bij het vergelijken
    // Nooit langer dan 5 minuten tussen twee berichten, ook niet als het tempo net niet uitkomt
    if (!direct && tekst === v.tekst && nu - v.ts < 300000 - APPTEMPO.sec(naam) * 1000) return;
    vorige[naam] = { tekst, ts: nu };
    uit.push({ topic: "robosoft/ress/" + naam, payload: JSON.stringify(Object.assign({ ts: nu }, obj)), retain: true });
});
context.set("vorige", vorige);
// Gemeten grootte per bericht, voor het verwachte dataverbruik in kolom 8
if (uit.length) {
    const maat = global.get("verversen_maat") || {};
    uit.forEach(m => { const k = "app_" + m.topic.split("/").pop(), o = maat[k] = maat[k] || {}, b = m.payload.length + m.topic.length + 6; o.app = Math.round(o.app === undefined ? b : o.app * 0.95 + b * 0.05); });
    global.set("verversen_maat", maat);
}
node.status({ fill: uitgezet ? "red" : dess ? "green" : "blue", shape: "dot", text: `${fmt(nu)} | ${uitgezet ? "UIT" : dess ? "DESS" : "RESS"} | ${modusTekst} | ${uit.length} bericht(en)` });
return uit.length ? [uit] : null;
