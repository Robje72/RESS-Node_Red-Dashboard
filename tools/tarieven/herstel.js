// Bedragen in Statistieken opnieuw berekenen (build 75, uit tools/tarieven/herstel.js). ALLEEN als de gebruiker erop drukt; RESS doet dit nooit vanzelf.
// Waren de formules een tijd niet goed, dan staan er verkeerde prijzen bij die kwartieren. Stap 1 (bekijk): RESS haalt de kwartierprijzen van die dagen opnieuw op
// (1 dag per 2 s), rekent met de formules die op die dag gelden en toont wat er zou wijzigen. Stap 2 (herstel): eerst een kopie van de maandbestanden, dan pas wijzigen.
// De kWh blijven altijd gelijk. Uitgangen: 1 scherm  2 prijs opvragen  3 maandbestanden schrijven  4 volgende dag
const DIR = "/data/home/nodered/.node-red/ress-statistieken", STANDAARD = "https://public.api.energyzero.nl/public/v1/prices?date={datum}&interval=INTERVAL_QUARTER&energyType=ENERGY_TYPE_ELECTRICITY";
const TZ = global.get("ess_tijdzone") || "Europe/Amsterdam", nu = Date.now(), taal = global.get("ui_taal") || "nl", woord = (global.get("ui_vertalingen") || {})[taal] || {};
// Zinnen blijven als [tekst, waarden] staan tot ze getoond worden: het dashboard in de gekozen taal, de app altijd in het Nederlands (global ress_herstel)
const komma = (x, n, tl) => Number(x).toFixed(n).replace(".", tl === "en" ? "." : ","), plus = (x, n, tl) => (x < 0 ? "−" : "+") + " € " + komma(Math.abs(x), n, tl);
const zeg = (z, nl) => !z ? z : Object.entries(z[1] || {}).reduce((a, [k, x]) => a.split("{" + k + "}").join(Array.isArray(x) ? plus(x[0], x[1], nl ? "nl" : taal) : x), (nl ? null : woord[z[0]]) || z[0]);
const getal = (x) => (x === null || x === undefined || x === "" || !Number.isFinite(Number(x))) ? null : Number(x);
const dagVan = (ts) => new Date(ts).toLocaleDateString("sv-SE", { timeZone: TZ });
const datum = (d) => d.split("-").reverse().join("-");
const data = global.get("stat_data") || {}, dagen = global.get("stat_dagen") || {}, vandaag = dagVan(nu);
let job = context.get("job") || null;
//@TARIEF@
const scherm = (o) => {
    const alle = Object.keys(dagen).filter(d => (dagen[d] || {}).pn === 1).sort(), week = dagVan(nu - 7 * 86400000);
    const maak = (nl) => { const u = job && job.uitkomst; return Object.assign({ type: "herstel", stand: job ? job.stand : "rust", van: job ? job.van : (alle[0] || week), tot: job ? job.tot : vandaag, vandaag, bezig: job && job.stand === "zoekt" ? { klaar: job.totaal - job.rij.length, totaal: job.totaal } : null, uitkomst: u ? { niets: u.niets, regels: u.regels.map(z => zeg(z, nl)) } : null }, o && o.fout ? { fout: zeg(o.fout, nl) } : {}, o && o.gelukt ? { gelukt: zeg(o.gelukt, nl) } : {}); };
    const { type, ...app } = maak(true); global.set("ress_herstel", Object.assign({ ts: nu }, app));   // voor de app (6.0)
    return { payload: maak(false) };
};
const fout = (t, v) => { job = null; context.set("job", null); node.status({ fill: "red", shape: "ring", text: t.slice(0, 60) }); return [scherm({ fout: [t, v] }), null, null, null]; };
const vraag = () => {
    const [j, m, d] = job.rij[0].split("-");
    node.status({ fill: "blue", shape: "dot", text: `prijzen van ${d}-${m}-${j} (nog ${job.rij.length})` });
    return { topic: "prijs", dag: job.rij[0], nr: job.nr, method: "GET", payload: "", headers: { "Accept": "application/json" }, url: STANDAARD.replace("{datum}", `${d}-${m}-${j}`) };
};
const p = msg.payload && typeof msg.payload === "object" ? msg.payload : {};

if (msg.topic !== "prijs" && msg.topic !== "volgende") {
    if (p.actie === "bekijk") {
        const van = String(p.van || ""), tot = String(p.tot || "");
        if (!/^\d{4}-\d{2}-\d{2}$/.test(van) || !/^\d{4}-\d{2}-\d{2}$/.test(tot) || van > tot || tot > vandaag) return fout("Kies een periode die niet later eindigt dan vandaag.");
        if (!global.get("stat_geladen")) return fout("De statistieken zijn nog niet geladen. Probeer het zo opnieuw.");
        if (((global.get("prijsbron_instellingen") || {}).urlSjabloon || "energyzero.nl").indexOf("energyzero.nl") < 0) return fout("Dit kan alleen met de standaard prijsbron EnergyZero.");
        const rij = [...new Set(Object.values(data).flatMap(m => Object.keys(m || {})).map(t => dagVan(Number(t))))].filter(d => d >= van && d <= tot).sort();
        if (!rij.length) return fout("In deze periode zijn er geen metingen.");
        if (rij.length > 400) return fout("Kies een kortere periode, hoogstens 400 dagen.");
        job = { nr: nu, stand: "zoekt", van, tot, rij, totaal: rij.length, nieuw: {}, som: { n: 0, dagen: 0, dI: 0, dV: 0, nI: 0, nV: 0, betaald: 0, ontvangen: 0, zonder: 0 } };
        context.set("job", job);
        return [scherm(), vraag(), null, null];
    }
    if (p.actie === "stop") { job = null; context.set("job", null); node.status({}); return [scherm(), null, null, null]; }
    if (p.actie === "herstel") {
        if (!job || job.stand !== "klaar" || !job.som.n) return fout("Bekijk eerst wat er wijzigt.");
        const uit = [], stempel = new Date(nu).toLocaleString("sv-SE", { timeZone: TZ }).slice(0, 16).replace(" ", "_").replace(":", ""), bytes = global.get("stat_bytes") || {};
        for (const [m, rijen] of Object.entries(job.nieuw)) {   // eerst de kopie van wat er stond
            if (!data[m]) continue;
            uit.push({ filename: `${DIR}/${m}.json.voor-herstel_${stempel}`, payload: JSON.stringify(data[m]) });
            for (const [t, [ink, verk]] of Object.entries(rijen)) { const r = data[m][t]; if (!Array.isArray(r)) continue; const n = r.slice(); if (ink !== null) n[9] = ink; if (verk !== null) n[10] = verk; data[m][t] = n; }
        }
        // Prijs van de energie in de accu vanaf het eerste gewijzigde kwartier opnieuw
        const eerste = Math.min(...Object.values(job.nieuw).flatMap(r => Object.keys(r).map(Number))), cap = getal((global.get("victron_blok_instellingen") || {}).accuCapaciteitKwh) ?? 32, geraakt = new Set(Object.keys(job.nieuw));
        const tijden = Object.entries(data).flatMap(([m, r]) => Object.keys(r || {}).map(t => [Number(t), m])).sort((a, b) => a[0] - b[0]);
        let ap = null, inh = 0;
        for (const [t, m] of tijden) {
            const r = data[m][t]; if (!Array.isArray(r)) continue;
            const soc = getal(r[8]);
            if (t < eerste) { if (getal(r[11]) !== null) ap = getal(r[11]); if (soc !== null) inh = cap * soc / 100; continue; }
            const Gb = (Number(r[1]) || 0) / 1000, Pb = (Number(r[3]) || 0) / 1000, ink = getal(r[9]); if (soc !== null) inh = Math.max(0, cap * soc / 100 - Gb - Pb);
            if (Gb + Pb > 0.01 && (ink !== null || Gb < 0.01)) ap = Math.round((inh * (ap ?? ink ?? 0) + Gb * (ink ?? 0)) / Math.max(0.01, inh + Gb + Pb) * 100000) / 100000;
            else if (ap === null) ap = ink;
            if (getal(r[11]) !== null && ap !== null && Math.abs(r[11] - ap) > 0.000005) { const n = r.slice(); n[11] = ap; data[m][t] = n; geraakt.add(m); }
        }
        const live = global.get("accu_prijs"); if (live && ap !== null) global.set("accu_prijs", Object.assign({}, live, { prijs: ap }));
        // Maanden waarin alleen de prijs in de accu wijzigt horen er ook bij
        for (const m of geraakt) { const t = JSON.stringify(data[m]); bytes[m] = Buffer.byteLength(t); uit.push({ filename: `${DIR}/${m}.json`, payload: t, maand: m }); }
        global.set("stat_data", data); global.set("stat_bytes", bytes); flow.set("st_hkal", null);
        const l = global.get("ess_meldingen") || []; l.unshift({ ts: nu, bron: "Statistieken", niveau: "info", tekst: `Prijzen van ${job.som.n} kwartieren opnieuw berekend; van het oude is een kopie bewaard` }); global.set("ess_meldingen", l.slice(0, 50));
        const n = job.som.n; job = null; context.set("job", null);
        node.status({ fill: "green", shape: "dot", text: `${n} kwartieren opnieuw berekend` });
        return [scherm({ gelukt: ["{n} kwartieren zijn opnieuw berekend. Van het oude is een kopie bewaard.", { n }] }), null, uit, null];
    }
    return [scherm(), null, null, null];
}
if (!job || job.stand !== "zoekt") return null;
if (msg.topic === "volgende") return msg.nr === job.nr ? [null, vraag(), null, null] : null;
if (msg.nr !== job.nr || msg.dag !== job.rij[0]) return null;

// ---- antwoord voor een dag ----
const code = Number(msg.statusCode), lijst = msg.payload && Array.isArray(msg.payload.base) ? msg.payload.base : null, d = msg.dag, m = d.slice(0, 7);
if (code !== 200 && code !== 404) return fout("De prijsbron antwoordt niet ({c}). Er is niets gewijzigd. Probeer het later opnieuw.", { c: msg.statusCode || "-" });
const T = TARIEF_VAN(global.get("tarief_instellingen") || {}, d);
//@REKEN@
const P = new Map();
(code === 200 && lijst || []).forEach(x => {
    const ts = Date.parse(x.start), w = getal((x.price || {}).value); if (!Number.isFinite(ts) || w === null || dagVan(ts) !== d) return;
    const stap = Date.parse(x.end) - ts === 3600000 ? 4 : 1; for (let q = 0; q < stap; q++) P.set(ts + q * 900000, w);
});
if (!T.formulaInkoop || !T.formulaVerkoop) return fout("Vul eerst de formules in bij kolom 2.");
const S = job.som, rec = data[m] || {}, ver = (a, b) => a === null || Math.abs(a - b) > 0.00006; let raak = false;
try {
    for (const t of Object.keys(rec).map(Number).filter(t => dagVan(t) === d)) {
        const r = rec[t], w = P.get(t); if (!Array.isArray(r)) continue; if (w === undefined) { S.zonder++; continue; }
        const ink = reken(T.formulaInkoop, w), vk = reken(T.formulaVerkoop, w), vz = ZONWAARDE(T.formulaVerkoopZonnebonus || T.formulaVerkoop, reken, w), over = BONUS_VOL(t, d.slice(0, 4)), bonus = T.zonnebonusActief !== false && !over && t >= zon[0] && t < zon[1];
        const oI = getal(r[9]), oV = getal(r[10]), nI = ver(oI, ink) ? ink : null;
        const nV = ver(oV, vk) && (over || ver(oV, vz)) ? (bonus ? vz : vk) : null;   // staat er al een goede prijs (met of zonder zonnebonus), dan blijft die staan
        if (nI === null && nV === null) continue;
        (job.nieuw[m] = job.nieuw[m] || {})[t] = [nI, nV]; S.n++; raak = true;
        const af = ((Number(r[0]) || 0) + (Number(r[1]) || 0)) / 1000, terug = ((Number(r[4]) || 0) + (Number(r[6]) || 0)) / 1000;
        if (nI !== null && oI !== null) { S.dI += nI - oI; S.nI++; S.betaald += af * (nI - oI); }
        if (nV !== null && oV !== null) { S.dV += nV - oV; S.nV++; S.ontvangen += terug * (nV - oV); }
    }
} catch (e) { return fout("De formule in kolom 2 klopt niet. Er is niets gewijzigd."); }
if (raak) S.dagen++;
job.rij.shift();
if (job.rij.length) { context.set("job", job); return [scherm(), null, null, { topic: "volgende", nr: job.nr }]; }
job.stand = "klaar";
job.uitkomst = !S.n ? { niets: true, regels: [["Alle prijzen in deze periode kloppen met je formules. Er is niets te herstellen."]] } : { niets: false, regels: [
    ["{n} kwartieren op {d} dagen krijgen een andere prijs.", { n: S.n, d: S.dagen }],
    S.nI ? ["Inkoopprijs: gemiddeld {v} per kWh.", { v: [S.dI / S.nI, 5] }] : null, S.nV ? ["Verkoopprijs: gemiddeld {v} per kWh.", { v: [S.dV / S.nV, 5] }] : null,
    ["Betaald aan het net: {a}. Ontvangen van het net: {b}.", { a: [S.betaald, 2], b: [S.ontvangen, 2] }], ["De kWh blijven gelijk. Van het oude komt er eerst een kopie."]].filter(Boolean) };
if (S.zonder) job.uitkomst.regels.push(["Van {n} kwartieren zijn er geen prijzen; die blijven zoals ze zijn.", { n: S.zonder }]);
context.set("job", job);
node.status({ fill: "green", shape: "dot", text: `bekeken: ${S.n} kwartieren anders` });
return [scherm(), null, null, null];
