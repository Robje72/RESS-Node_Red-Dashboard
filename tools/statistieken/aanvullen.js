// Oudere prijzen aanvullen (build 73, uit tools/statistieken/aanvullen.js). Metingen van voor build 64 en uit VRM hebben geen prijzen, dus geen bedragen.
// EnergyZero geeft de kwartierprijzen van eerdere dagen nog. RESS haalt ze per dag op (1 per 5 s), rekent met de formules die op die dag gelden en merkt de dag:
// stat_dagen[dag].pn = 1 (achteraf aangevuld) of 0 (niet te krijgen). Prijzen die er al stonden blijven staan.
// Alleen met de standaardbron. Uitgang 1: prijs opvragen  2: maand- en dagbestanden schrijven  3: volgende dag (na 5 s)
const DIR = "/data/home/nodered/.node-red/ress-statistieken", STANDAARD = "https://public.api.energyzero.nl/public/v1/prices?date={datum}&interval={interval}&energyType={energietype}";
const TZ = global.get("ess_tijdzone") || "Europe/Amsterdam", nu = Date.now();
const RESS = global.get("ress_hoofdschakelaar"), data = global.get("stat_data") || {}, dagen = global.get("stat_dagen") || {};
const getal = (x) => (x === null || x === undefined || x === "" || !Number.isFinite(Number(x))) ? null : Number(x);
const dagVan = (ts) => new Date(ts).toLocaleDateString("sv-SE", { timeZone: TZ });
let job = context.get("job");
const klaar = (tekst, bewaren) => {
    context.set("job", null);
    node.status({ fill: "green", shape: "dot", text: tekst });
    if (!bewaren || !job || !job.gedaan) return null;
    const uit = [], bytes = global.get("stat_bytes") || {}, db = global.get("stat_dagbytes") || {};
    Object.keys(job.maanden).forEach(m => { const t = JSON.stringify(data[m]); bytes[m] = Buffer.byteLength(t); uit.push({ filename: `${DIR}/${m}.json`, payload: t, maand: m }); });
    Object.keys(job.jaren).forEach(j => { const t = JSON.stringify(Object.fromEntries(Object.entries(dagen).filter(([d]) => d.startsWith(j)))); db["dagen_" + j] = Buffer.byteLength(t); uit.push({ filename: `${DIR}/dagen_${j}.json`, payload: t, maand: "dagen_" + j }); });
    global.set("stat_bytes", bytes); global.set("stat_dagbytes", db);
    flow.set("st_hkal", null);   // bedragen in de kalender van History opnieuw
    if (job.aantal) { const l = global.get("ess_meldingen") || []; l.unshift({ ts: nu, bron: "Statistieken", niveau: "info", tekst: `Prijzen van ${job.aantal} eerdere dagen aangevuld voor de bedragen in Statistieken` }); global.set("ess_meldingen", l.slice(0, 50)); }
    return [null, uit, null];
};
const vraag = () => {
    const d = job.rij[0]; if (!d) return klaar(`${job.aantal} dagen aangevuld`, true);
    const [j, m, dd] = d.split("-");
    node.status({ fill: "blue", shape: "dot", text: `prijzen van ${dd}-${m}-${j} (nog ${job.rij.length})` });
    return [{ topic: "prijs", dag: d, method: "GET", payload: "", headers: { "Accept": "application/json" }, url: STANDAARD.replace("{datum}", `${dd}-${m}-${j}`).replace("{interval}", "INTERVAL_QUARTER").replace("{energietype}", "ENERGY_TYPE_ELECTRICITY") }, null, null];
};

if (msg.topic === "kijk") {
    if (!global.get("stat_geladen") || (RESS && RESS.aan === false) || (job && nu - job.ts < 600000)) return null;
    if (((global.get("prijsbron_instellingen") || {}).urlSjabloon || STANDAARD) !== STANDAARD) return klaar("eigen prijsbron: niets aan te vullen");
    const vandaag = dagVan(nu), mist = new Set();
    for (const m of Object.keys(data)) for (const [t, r] of Object.entries(data[m])) if (getal(r[9]) === null || getal(r[10]) === null) mist.add(Number(t));
    const rij = [...new Set([...mist].map(dagVan))].filter(d => d < vandaag && d >= "2025-10-01" && (dagen[d] || {}).pn === undefined).sort();
    if (!rij.length) return klaar("alles heeft prijzen");
    job = { rij, ts: nu, aantal: 0, gedaan: 0, maanden: {}, jaren: {} }; context.set("job", job);
    return vraag();
}
if (!job) return null;
if (msg.topic === "volgende") { job.ts = nu; return vraag(); }
if (msg.topic !== "prijs" || msg.dag !== job.rij[0]) return null;

// ---- antwoord voor een dag ----
const code = Number(msg.statusCode), lijst = msg.payload && Array.isArray(msg.payload.base) ? msg.payload.base : null, d = msg.dag;
if (code !== 200 && code !== 404) return klaar(`prijsbron antwoordt niet (${msg.statusCode || "geen verbinding"}), morgen opnieuw`, true);
const T = TARIEF_VAN(global.get("tarief_instellingen") || {}, d), m = d.slice(0, 7);   // de formules van die dag (build 75)
// Zelfde rekenregels als "Formatteer Prijstabel" (2.1): alleen getallen, p, + - * / en haakjes
const reken = (tekst, p) => {
    const t = String(tekst).replace(/\s+/g, "").replace(/,/g, "."); let i = 0;
    const factor = () => { if (t[i] === "-") { i++; return -factor(); } if (t[i] === "+") { i++; return factor(); } if (t[i] === "(") { i++; const v = som(); if (t[i] !== ")") throw new Error(")"); i++; return v; } if (/p/i.test(t[i] || "")) { i++; return p; }
        const x = /^(\d+(\.\d*)?|\.\d+)/.exec(t.slice(i)); if (!x) throw new Error("teken"); i += x[0].length; return Number(x[0]); };
    const product = () => { let v = factor(); while (t[i] === "*" || t[i] === "/") { const o = t[i++], r = factor(); v = o === "*" ? v * r : v / r; } return v; };
    const som = () => { let v = product(); while (t[i] === "+" || t[i] === "-") { const o = t[i++], r = product(); v = o === "+" ? v + r : v - r; } return v; };
    const v = som(); if (i < t.length || !Number.isFinite(v)) throw new Error("formule"); return Number(v.toFixed(5));
};
// Zonsopkomst en -ondergang van die dag (zoals 1.0), voor de zonnebonus
const zon = (() => {
    const rad = Math.PI / 180, lat = getal(T.lat) ?? 52.1, lng = getal(T.lng) ?? 5.4, lw = -lng * rad, phi = lat * rad, D = Date.parse(d + "T12:00:00Z") / 86400000 - 0.5 + 2440588 - 2451545;
    const M = (357.5291 + 0.98560028 * D) * rad, L = M + (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) * rad + 102.9372 * rad + Math.PI, dec = Math.asin(Math.sin(L) * Math.sin(23.4397 * rad));
    const n = Math.round(D - 0.0009 - lw / (2 * Math.PI)), tr = (w) => 2451545 + 0.0009 + (w + lw) / (2 * Math.PI) + n + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
    const w = Math.acos((Math.sin(-0.833 * rad) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec))), ts = (j) => (j + 0.5 - 2440588) * 86400000, Q = 900000;
    return [Math.ceil(ts(2 * tr(0) - tr(w)) / Q) * Q, Math.floor(ts(tr(w)) / Q) * Q];
})();
const P = new Map();
(code === 200 && lijst || []).forEach(x => {
    const ts = Date.parse(x.start), p = getal((x.price || {}).value); if (!Number.isFinite(ts) || p === null || dagVan(ts) !== d) return;
    const stap = Date.parse(x.end) - ts === 3600000 ? 4 : 1; for (let q = 0; q < stap; q++) P.set(ts + q * 900000, p);
});
const rec = data[m] || {}, tijden = Object.keys(rec).map(Number).filter(t => dagVan(t) === d).sort((a, b) => a - b);
let gevuld = 0;
try {
    const bonus = T.zonnebonusActief !== false, fI = T.formulaInkoop || "__INKOOP__", fV = T.formulaVerkoop || "__VERKOOP__", fZ = T.formulaVerkoopZonnebonus || "__ZON__";
    // Prijs van de energie in de accu: verder vanaf de laatst bekende waarde ervoor
    if (job.ap === undefined || job.vorige !== dagVan(tijden[0] - 43200000)) { job.ap = null; job.inh = 0; const o = Object.keys(rec).map(Number).filter(t => t < tijden[0] && getal(rec[t][11]) !== null).sort((a, b) => b - a)[0]; if (o) job.ap = getal(rec[o][11]); }
    const cap = getal((global.get("victron_blok_instellingen") || {}).accuCapaciteitKwh) ?? 32;
    for (const t of tijden) {
        const r = rec[t].slice(), p = P.get(t); while (r.length < 12) r.push(null);
        if (p !== undefined) { if (getal(r[9]) === null) { r[9] = reken(fI, p); gevuld++; } if (getal(r[10]) === null) r[10] = bonus && t >= zon[0] && t < zon[1] && !BONUS_VOL(t, d.slice(0, 4)) ? ZONWAARDE(fZ, reken, p) : reken(fV, p); }
        const Gb = (Number(r[1]) || 0) / 1000, Pb = (Number(r[3]) || 0) / 1000, uit = ((Number(r[5]) || 0) + (Number(r[6]) || 0)) / 1000, soc = getal(r[8]);
        if (soc !== null) job.inh = Math.max(0, cap * soc / 100 - Gb - Pb);
        if (getal(r[11]) !== null) job.ap = getal(r[11]);
        else { const ink = getal(r[9]); if (Gb + Pb > 0.01 && ink !== null) job.ap = Math.round((job.inh * (job.ap ?? ink) + Gb * ink) / (job.inh + Gb + Pb) * 100000) / 100000; else if (job.ap === null) job.ap = ink; r[11] = job.ap; }
        job.inh = Math.min(cap, Math.max(0, job.inh + Gb + Pb - uit));
        rec[t] = r;
    }
} catch (e) { return klaar("tariefformule klopt niet: niets aangevuld", true); }
job.vorige = d;
dagen[d] = Object.assign({}, dagen[d], { pn: gevuld ? 1 : 0 });
global.set("stat_data", data); global.set("stat_dagen", dagen);
job.gedaan++; if (gevuld) { job.aantal++; job.maanden[m] = true; } job.jaren[d.slice(0, 4)] = true;
job.rij.shift(); job.ts = nu; context.set("job", job);
return [null, null, { topic: "volgende" }];
