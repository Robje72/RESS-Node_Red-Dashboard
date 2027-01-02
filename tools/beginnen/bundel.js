// Instellingen exporteren en importeren (build 70). De toegangsmodule versleutelt het bestand, controleert de pincode en roept deze functies aan.
// Zelfde inhoud als het instellingenbestand, zonder laadsessies. Importeren: eerst alles controleren; bij één fout wordt er niets overgenomen.
// Uitgangen: 1 bewaren  2 prijzen en blokken opnieuw (2.0)  3 locatie gewijzigd (1.0)
const T = global.get("ressToegang");
if (!T || typeof T.zetFlows !== "function") { node.status({ fill: "grey", shape: "ring", text: T ? "nieuwere toegangsmodule nodig" : "toegangsmodule niet geïnstalleerd" }); return null; }
const VI = "victron_blok_instellingen", CY = "cyclus_instellingen", TA = "tarief_instellingen", LO = "locatie_instellingen", VR = "vrm_instellingen", PR = "prijsbron_instellingen";
// [onderdeel, veld, naam op het scherm, soort, kleinste, grootste, eenheid]
const VELDEN = [
    [VI, "aansluitlimietNetKw", "Aansluitlimiet net in", "n", 1, 100, "kW"], [VI, "ladenDagAcSetpointW", "Laden dag max (omvormer)", "n", 0, 100000, "W"], [VI, "ladenNachtAcSetpointW", "Laden nacht max (omvormer)", "n", 0, 100000, "W"],
    [VI, "ontlaadDagAcSetpointW", "Ontladen dag max (omvormer)", "n", -100000, 0, "W"], [VI, "ontlaadNachtAcSetpointW", "Ontladen nacht max (omvormer)", "n", -100000, 0, "W"], [VI, "wachtAcSetpointW", "Wacht grid setpoint", "n", -5000, 5000, "W"],
    [VI, "dessMinSocPct", "DESS minimum SoC", "n", 5, 100, "%"], [VI, "ladenMinSocPct", "Laden minimum SoC", "n", 5, 100, "%"], [VI, "ontladenMinSocPct", "Ontladen minimum SoC", "n", 5, 100, "%"], [VI, "wachtMinSocPct", "Wacht minimum SoC", "n", 5, 100, "%"],
    [VI, "ladenDagStart", "Dagmodus", "t"], [VI, "ladenNachtStart", "Nachtmodus", "t"], [VI, "nachtverbruikKw", "Nachtverbruik", "n", 0, 50, "kW"], [VI, "nachtverbruikAuto", "Nachtverbruik automatisch bijstellen", "b"], [VI, "huisMargePct", "Marge huisverbruik", "n", 0, 50, "%"], [VI, "altijdHuisBewaren", "Altijd genoeg bewaren voor het huis", "b"],
    [VI, "laadDoelSocPct", "Maximale SoC bij laden", "n", 20, 100, "%"], [VI, "naladenMaxMin", "Maximale laadduur op 100% SoC", "n", 0, 240, "min"], [VI, "naladenVanafSocPct", "Doorladen vanaf SoC", "n", 80, 100, "%"], [VI, "naladenAuto", "Laadduur automatisch bijstellen", "b"], [VI, "evDoorladenMin", "Auto doorladen na 100%", "n", 0, 240, "min"], [VI, "balansAan", "Wekelijks vol laden", "b"], [VI, "balansDag", "Wekelijks vol laden: voorkeursdag (0 = zondag)", "n", 0, 6, ""], [VI, "balansMaxDagen", "Wekelijks vol laden: uiterlijk na", "n", 7, 14, "dagen"], [VI, "accuCapaciteitKwh", "Accucapaciteit", "n", 0, 1000, "kWh"], [VI, "rendementPct", "Rendement laden+ontladen", "n", 50, 100, "%"],
    [VI, "maxWachtSetpointW", "Maximale wachtsetpoint (±)", "n", 0, 5000, "W"], [VI, "veiligSetpointW", "Veilig setpoint bij fout", "n", -2000, 2000, "W"], [VI, "veiligMinSocPct", "Veilige minimale SoC bij fout", "n", 5, 100, "%"], [VI, "neutraalDessSetpointW", "Neutraal setpoint bij overschakelen naar DESS", "n", -2000, 2000, "W"],
    [VI, "handmatigOverrideDuurMin", "Handmatige stand: duur", "n", 1, 1440, "min"], [VI, "handmatigMinDuurMin", "Handmatige stand: minimale duur", "n", 1, 240, "min"], [VI, "handmatigMaxDuurMin", "Handmatige stand: maximale duur", "n", 15, 1440, "min"], [VI, "handmatigStapMin", "Handmatige stand: stap verlengen/verkorten", "n", 1, 120, "min"],
    [VI, "evMetingGeldigUur", "Accustand van de auto geldig", "n", 1, 48, "uur"], [VI, "espGekoppeld", "Gekoppelde apparaten", "e"],
    [VI, "gxPlafondLaadW", "GX plafond laden (-1 = geen limiet)", "n", -1, 30000, "W"], [VI, "gxPlafondOmvormerW", "GX plafond omvormer (-1 = geen limiet)", "n", -1, 30000, "W"], [VI, "gxPlafondDvccA", "GX: max laadstroom (DVCC)", "n", -1, 5000, "A"],
    [CY, "accuKostenPerKwh", "Accu slijtagekosten", "n", 0, 1, "€"], [CY, "minCyclusVerschil", "Minimaal cyclusverschil", "n", 0, 1, "€"], [CY, "wisselVoordeel", "Starttijd wisselen vanaf", "n", 0, 5, "€ in totaal"],
    [TA, "btwPct", "Btw", "n", 0, 50, "%"], [TA, "energiebelasting", "Energiebelasting", "n", 0, 1, "€"], [TA, "inkoopOpslag", "Inkoopopslag leverancier (incl. btw)", "n", -0.5, 0.5, "€"], [TA, "verkoopOpslag", "Terugleververgoeding/-opslag (incl. btw)", "n", -0.5, 0.5, "€"], [TA, "zonnebonusFactor", "Zonnebonus vermenigvuldigingsfactor", "n", 1, 2, ""],
    [TA, "zonnebonusMaxKwh", "Maximum zonnebonus per jaar", "n", 100, 1000000, "kWh"],
    [TA, "formulaInkoop", "Formule inkoop (p = kwartiertarief)", "f"], [TA, "formulaVerkoop", "Formule verkoop", "f"], [TA, "formulaVerkoopZonnebonus", "Formule verkoop (inclusief zonnebonus)", "f"], [TA, "volgendVanaf", "Formules vanaf een datum: geldt vanaf", "d"], [TA, "volgendInkoop", "Formules vanaf een datum: inkoop", "f"], [TA, "volgendVerkoop", "Formules vanaf een datum: verkoop", "f"], [TA, "volgendVerkoopZon", "Formules vanaf een datum: verkoop met zonnebonus", "f"],
    [TA, "vorigeTot", "Eerdere formules: golden tot", "d"], [TA, "vorigeInkoop", "Eerdere formules: inkoop", "f"], [TA, "vorigeVerkoop", "Eerdere formules: verkoop", "f"], [TA, "vorigeVerkoopZon", "Eerdere formules: verkoop met zonnebonus", "f"],
    [TA, "zonnebonusActief", "Zonnebonus (+10% tijdens zonuren)", "b"],
    [LO, "adres", "Adres", "s", 0, 300], [LO, "lat", "Breedtegraad", "n", -90, 90, "°"], [LO, "lng", "Lengtegraad", "n", -180, 180, "°"], [LO, "timeZone", "Tijdzone", "z"], [VR, "siteId", "VRM site-id", "i"], [VR, "token", "VRM-token", "k"], [PR, "urlSjabloon", "Prijsbron", "u"],
];
const GEHEEL = [["api_instellingen", "API's (kolom 6)"], ["stat_instellingen", "Gegevens (kolom 7)"], ["verversen", "Verversen (kolom 8)"], ["ev_instellingen", "Autoprofielen en slim laden"], ["omvormers_instellingen", "Omvormers en aansluiting"]];
const isObj = (o) => o && typeof o === "object" && !Array.isArray(o), kopie = (o) => JSON.parse(JSON.stringify(o));
const schoon = (k, o) => { const c = kopie(o || {}); if (k === "ev_instellingen") { for (const x of ["sessie", "sessies", "keuze", "doel", "klaar", "aanvang", "slimStand"]) delete c[x]; } if (k === "omvormers_instellingen") delete c.ts; return c; };
const ongeldig = new Set(["__proto__", "constructor", "prototype"]);
const veilig = (o, d = 0) => d < 8 && (o === null || ["string", "number", "boolean"].includes(typeof o) ? String(o).length < 5000 : Array.isArray(o) ? o.length < 500 && o.every(x => veilig(x, d + 1)) : isObj(o) && Object.keys(o).length < 200 && Object.keys(o).every(k => !ongeldig.has(k) && veilig(o[k], d + 1)));
const taal = () => (global.get("ui_vertalingen") || {})[global.get("ui_taal") || "nl"] || {};
let nl = false;   // teksten voor de app altijd in het Nederlands
const tr = (t) => (nl ? null : taal()[t]) || t, naam = (t) => tr(t).replace(/ \((-1|0|p) = .*\)$/, "");
const goed = ([, , , s, min, max], v) => {
    if (s === "n") return typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
    if (s === "b") return typeof v === "boolean";
    if (s === "e") return Array.isArray(v) && v.length <= 10 && new Set(v.map(x => x && x.id)).size === v.length && v.every(x => isObj(x) && /^[a-z0-9][a-z0-9-]{2,31}$/.test(x.id) && typeof x.naam === "string" && x.naam.trim() && x.naam.length <= 40);   // externe apparaten (build 78)
    if (typeof v !== "string") return s === "i" && Number.isFinite(v);
    if (s === "t") return /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
    if (s === "d") return /^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v);
    if (s === "f") return v.length < 200 && /^[0-9p+\-*/().,\s]+$/i.test(v);
    if (s === "z") { try { new Date().toLocaleString("en", { timeZone: v }); return !!v; } catch (e) { return false; } }
    if (s === "i") return /^\d{0,10}$/.test(v);
    if (s === "k") return !/\s/.test(v) && v.length < 500;
    if (s === "u") return /^https:\/\/\S+$/.test(v) && v.includes("{datum}") && v.length < 500;
    return v.length <= max;
};
const kort = (t) => t.length > 40 ? t.slice(0, 38) + "…" : t;
const toon = ([, , , s, , , e], v) => {
    if (v === undefined || v === null || v === "") return "-";
    if (s === "u") return kort(String(v).replace(/^https?:\/\//, "").replace(/\?.*$/, "?…"));   // in een adres kan een sleutel staan
    if (s === "k") return tr("eindigt op") + " " + String(v).slice(-4);
    if (s === "b") return tr(v ? "aan" : "uit");
    if (s === "e") return v.length ? kort(v.map(x => x.naam).join(", ")) : "-";
    if (s === "n") return (e === "€" ? "€ " : "") + String(v).replace(".", ",") + (e && e !== "€" ? (e === "%" || e === "°" ? "" : " ") + e : "");
    return kort(tr(String(v)));
};
// Alle verschillen los tonen (build 72): [pad, naam op het scherm, soort, eenheid] per onderdeel; een veld dat hier niet staat, krijgt zijn eigen naam
const PAGINA = { energie: "Energiebeheer", analyse: "Accu-analyse", ress: "RESS-grafiek", laadpaal: "Laadpaal", jkbms: "JK-BMS", accugezondheid: "Accugezondheid", statistieken: "Statistieken", instellingen: "Instellingen" };
const RICHTING = { N: "Noord (0°)", O: "Oost (90°)", Z: "Zuid (180°)", W: "West (270°)", P: "Plat dak" };
const DELEN = {
    api_instellingen: [["prijzen", "Stroomprijzen", { naam: ["Naam bron"], urlSjabloon: ["URL-sjabloon", "u"], datumformaat: ["Datumformaat"], energietype: ["Energietype"], intervalKwartier: ["Interval kwartier"], intervalUur: ["Interval uur (terugval)"],
        key: ["API-key", "k"], keyHeader: ["Key als header"], pad: ["Pad naar de lijst"], veldTijd: ["Veld tijd"], veldPrijs: ["Veld prijs"], eenheid: ["Eenheid prijs"], nietVrijCode: ["Nog niet vrij: statuscode"], nietVrijTekst: ["Nog niet vrij: tekst"] }],
    ["zon", "Zonvoorspelling", { aan: ["Zonvoorspelling ophalen", "b"], naam: ["Naam bron"], url: ["URL-sjabloon", "u"], key: ["API-key", "k"], elkeUur: ["Ophalen elke", "n", "uur"], pad: ["Pad naar de lijst"], veldTijd: ["Veld tijd (unix s)"], veldInstraling: ["Veld instraling (W/m²)"],
        rendementPct: ["Systeemrendement", "n", "%"], rendAuto: ["Automatisch bijstellen", "b"], richtingen: ["", "r"] }]],
    stat_instellingen: [[null, "Gegevens", { bron: ["Bron statistieken", "v", { cerbo: "Cerbo (eigen metingen)", vrm: "VRM" }], terugMaanden: ["Bewaren op de Cerbo", "v", { 0: "Onbeperkt", 1: "1 maand", 3: "3 maanden", 6: "6 maanden", 12: "1 jaar", 24: "2 jaar", 60: "5 jaar" }], maxMB: ["Maximale opslag", "n", "MB"], logJaren: ["Bewaren op de SD-kaart", "v", { 1: "1 jaar", 2: "2 jaar", 5: "5 jaar", 0: "Onbeperkt" }] }]],
    verversen: [["scherm", "Verversen", Object.fromEntries(Object.entries(PAGINA).map(([k, n]) => [k, [n, "n", "s"]]))], [null, "Verversen", { alleenOpen: ["Alleen de open pagina verversen", "b"], uurDashboard: ["Dashboard open", "n", "uur"], uurApp: ["App open", "n", "uur"] }]],
    omvormers_instellingen: [[null, "Snel instellen", { type: ["Type omvormer", "v", { eigen: "Mijn omvormer staat er niet bij" }], eigenW: ["Continu vermogen per stuk (W)"], eigenA: ["Laadstroom per stuk (A)"], fasen: ["Netaansluiting: fasen"], hoofdA: ["Netaansluiting (hoofdzekering)", "n", "A"], aantal: ["Aantal omvormers in totaal"],
        inA: ["Zekering vóór elke omvormer (AC-in)", "n", "A"], uitA: ["Zekering ná elke omvormer (AC-out)", "n", "A"], kwh: ["Accucapaciteit (kWh)"], accuA: ["Max laad- en ontlaadstroom accu (A)"], auto: ["Er laadt 's nachts een auto (ruimte vrijhouden)", "b"] }]],
};
const gelijkAan = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const deelVerschil = (g, oud, nw) => {   // wat er na het overnemen anders is; onderdelen die niet in het bestand staan, blijven zoals ze zijn
    const uit = [], af = new Set();
    const rij = (l, a, b) => uit.push({ l, nu: a, w: b });
    for (const [tak, kop, velden] of DELEN[g] || []) {
        if (tak) af.add(tak);
        if (tak && nw[tak] === undefined) continue;
        const o = (tak ? oud[tak] : oud) || {}, n = (tak ? nw[tak] : nw) || {};
        for (const k of new Set(Object.keys(velden).concat(tak ? Object.keys(n).concat(Object.keys(o)) : []))) {
            if (!tak) { af.add(k); if (n[k] === undefined) continue; }
            if (gelijkAan(o[k], n[k])) continue;
            const [label, soort, extra] = velden[k] || [k], l = tr(kop) + (label ? ": " + tr(label) : "");
            if (soort === "r") {   // panelen per richting
                const r = (x) => x && x.aan ? `${Number(x.wp) || 0} Wp, ${Number(x.hoek) || 0}°` : tr("uit");
                for (const z of Object.keys(RICHTING)) { const a = r((o[k] || {})[z]), b = r((n[k] || {})[z]); if (a !== b) rij(`${tr(kop)}: ${tr(RICHTING[z])}`, a, b); }
            } else if (soort === "v") { const w = (v) => v === undefined || v === null || v === "" ? "-" : kort(tr(extra[v] || String(v))); rij(l, w(o[k]), w(n[k])); }
            else { const w = (v) => typeof v === "object" && v !== null ? tr("ingesteld") : toon([0, 0, 0, soort || (typeof v === "boolean" ? "b" : /key|token/i.test(k) ? "k" : "s"), 0, 0, extra && tr(extra)], v); rij(l, w(o[k]), w(n[k])); }
        }
    }
    if (g === "ev_instellingen") {
        const oa = (Array.isArray(oud.autos) ? oud.autos : []).filter(isObj), na = (Array.isArray(nw.autos) ? nw.autos : []).filter(isObj), punt = (v) => String(v ?? "-").replace(".", ",");
        if (nw.autos !== undefined) {
            const t = (a, metN) => !a ? "-" : `${kort(String(a.naam || ""))}, ${punt(a.cap)} kWh, ${punt(a.verlies)}%` + (metN ? ", " + tr("{n} metingen").split("{n}").join(Number(a.n) || 0) : "");
            for (const a of na) { const o = oa.find(x => x.id === a.id); if (!gelijkAan(o, a)) { const m = !!o && t(o) === t(a); rij(tr("Autoprofiel"), t(o, m), t(a, m)); } }
            for (const o of oa) if (!na.some(a => a.id === o.id)) rij(tr("Autoprofiel"), t(o), tr("vervalt"));
        }
        af.add("autos").add("gekozen");
        const wie = (l, id) => kort(String((l.find(a => a.id === id) || {}).naam || "-"));
        if (nw.gekozen !== undefined && !gelijkAan(oud.gekozen, nw.gekozen) && wie(oa, oud.gekozen) !== wie(nw.autos === undefined ? oa : na, nw.gekozen)) rij(tr("Gekozen auto"), wie(oa, oud.gekozen), wie(nw.autos === undefined ? oa : na, nw.gekozen));
    }
    const label = tr((GEHEEL.find(x => x[0] === g) || [])[1]);
    for (const k of Object.keys(nw)) if (!af.has(k) && !gelijkAan(oud[k], nw[k])) { const w = (v) => v === undefined || v === null ? "-" : typeof v === "object" ? tr("ingesteld") : toon([0, 0, 0, typeof v === "boolean" ? "b" : /key|token/i.test(k) ? "k" : "s"], v); rij(`${label}: ${k}`, w(oud[k]), w(nw[k])); }
    return uit;
};
const exporteer = () => {
    const uit = { versie: 1 };
    for (const [g, k] of VELDEN) { const v = (global.get(g) || {})[k]; if (v !== undefined && v !== null) (uit[g] = uit[g] || {})[k] = v; }
    for (const [g] of GEHEEL) { const o = schoon(g, global.get(g)); if (Object.keys(o).length) uit[g] = o; }
    return uit;
};
const controleer = (b, o) => {
    nl = !!(o && o.app);
    try { return kijkNa(b); } finally { nl = false; }
};
const kijkNa = (b) => {
    const fouten = [], regels = []; let gelijk = 0;
    if (!isObj(b) || !veilig(b) || !isObj(b[VI])) return { fouten: [tr("Dit bestand is niet te lezen.")], regels };
    for (const f of VELDEN) {
        const nw = (b[f[0]] || {})[f[1]]; if (nw === undefined || nw === null) continue;
        if (!goed(f, nw)) { fouten.push(`${naam(f[2])}: ${f[3] === "k" ? tr("ongeldig") : String(nw).slice(0, 40)}`); continue; }
        const nu = (global.get(f[0]) || {})[f[1]];
        if (f[3] === "e" ? gelijkAan(nu || [], nw) : String(nu ?? "") === String(nw)) gelijk++; else regels.push({ l: naam(f[2]), nu: toon(f, nu), w: toon(f, nw) });
    }
    if (b[VI].ladenDagStart && b[VI].ladenDagStart === b[VI].ladenNachtStart) fouten.push(tr("Dagmodus en nachtmodus mogen niet gelijk zijn"));
    for (const [g, label] of GEHEEL) {
        if (b[g] === undefined) continue;
        if (!isObj(b[g])) { fouten.push(`${tr(label)}: ${tr("ongeldig")}`); continue; }
        if (JSON.stringify(schoon(g, global.get(g))) === JSON.stringify(schoon(g, b[g]))) gelijk++;
        else regels.push(...deelVerschil(g, schoon(g, global.get(g)), schoon(g, b[g])));
    }
    const api = b.api_instellingen || {};
    if (api.zon && !(Number(api.zon.rendementPct ?? 85) >= 50 && Number(api.zon.rendementPct ?? 85) <= 100)) fouten.push(`${tr("Systeemrendement")}: ${api.zon.rendementPct}`);
    for (const x of regels) if (x.nu === x.w) x.w += ` (${tr("gewijzigd")})`;   // een sleutel of adres dat er ingekort hetzelfde uitziet
    return { fouten, regels, gelijk };
};
const neemOver = (b, o) => {
    const r = controleer(b, o); if (r.fouten.length) return { ok: false, fout: r.fouten.join(" | ") };
    for (const g of [VI, CY, TA, LO, VR, PR]) {
        const n = {}; VELDEN.filter(f => f[0] === g).forEach(f => { const v = (b[g] || {})[f[1]]; if (v !== undefined && v !== null) n[f[1]] = v; });
        if (Object.keys(n).length) global.set(g, Object.assign({}, global.get(g) || {}, n));
    }
    for (const [g] of GEHEEL) if (isObj(b[g]) && Object.keys(b[g]).length) global.set(g, Object.assign({}, global.get(g) || {}, schoon(g, b[g])));
    const kosten = (global.get(CY) || {}).accuKostenPerKwh, tz = (global.get(LO) || {}).timeZone;
    if (kosten !== undefined) global.set("accu_kosten_kwh", kosten);
    if (tz) global.set("ess_tijdzone", tz);
    if (((b.api_instellingen || {}).zon || {}).aan) global.set("zon_ophalen_nu", true);
    if ((global.get("ress_installatie") || {}).nodig) global.set("ress_installatie", { nodig: false, klaar: Date.now() });   // een import rondt de eerste installatie af
    node.status({ fill: "green", shape: "dot", text: `Geïmporteerd: ${r.regels.length} gewijzigd` });
    node.send([{ actie: "opslaan", payload: true }, null, { payload: "locatie_vrm_gewijzigd" }]);
    setTimeout(() => node.send([null, { payload: "herbereken", topic: "herbereken" }, null]), 1500);
    return { ok: true, aantal: r.regels.length };
};
T.zetFlows({ exporteer, controleer, neemOver });
if (!context.get("ok")) { context.set("ok", true); node.status({ fill: "green", shape: "dot", text: "klaar om te exporteren en importeren" }); }
return null;
