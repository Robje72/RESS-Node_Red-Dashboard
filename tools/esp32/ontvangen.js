// Externe apparaten ontvangen (build 78, uit tools/esp32/ontvangen.js). ALLEEN LEZEN EN TONEN: niets uit deze berichten stuurt iets aan, en RESS antwoordt niet.
// Een apparaat (ESP32 of een andere microcontroller) meldt zichzelf op robosoft/apparaat/<id>/info (retained: naam, firmware, velden), /waarden (niet retained) en /status (online/offline, retained, tevens laatste wil).
// Terugval: de gewone ESPAltherma kent dat niet en krijgt hier een vertaling (ESPAlthermaRESS meldt zichzelf aan en heeft dit niet nodig): robosoft/altherma/ATTR en LWT worden de ESP "altherma" met dezelfde soort velden.
// Global esp: { info: { <id>: {...} }, stand: { <id>: { online, ts, w } }, gezien: { <id>: ts } }, alleen in het geheugen. Waarden alleen van gekoppelde ESP's (espGekoppeld in victron_blok_instellingen).
const MAX_ESP = 20, MAX_VELDEN = 60, nu = Date.now(), eigen = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
const tekst = (x, n) => typeof x === "string" ? x.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, n) : "";
const E = global.get("esp") || {}; E.info = E.info || {}; E.stand = E.stand || {}; E.gezien = E.gezien || {};
const gekoppeld = ((global.get("victron_blok_instellingen") || {}).espGekoppeld || []).map(x => x.id);
const ALTHERMA = [   // veld, naam, eenheid, groep, namen in ESPAltherma (de eerste die gevuld is telt)
    ["stand", "Stand", { uit: "Uit", verwarmen: "Verwarmen", koelen: "Koelen", water: "Warm water", verwarmenWater: "Verwarmen en warm water", koelenWater: "Koelen en warm water" }, "Bedrijf", ["I/U operation mode"], 1], ["tapwater", "Driewegklep", { water: "Warm water", ruimte: "Verwarming" }, "Bedrijf", ["3way valve(On:DHW_Off:Space)"]],
    ["compressor", "Compressor", "rps", "Bedrijf", ["INV frequency (rps)"]], ["pomp", "Waterpomp", "aan", "Bedrijf", ["Water pump operation"]], ["ontdooien", "Ontdooien", "aan", "Bedrijf", ["Defrost Operation"]], ["stil", "Stille stand", "aan", "Bedrijf", ["Silent Mode"]], ["bijverwarming", "Elektrische bijverwarming", "aan", "Bedrijf", ["BUH Step1", "BUH Step2"]],
    ["aanvoer", "Aanvoer", "°C", "Temperaturen", ["Leaving water temp. after BUH (R2T)", "Leaving water temp. before BUH (R1T)"], 1], ["retour", "Retour", "°C", "Temperaturen", ["Inlet water temp.(R4T)"]], ["boiler", "Boiler", "°C", "Temperaturen", ["DHW tank temp. (R5T)"], 1],
    ["binnen", "Binnen", "°C", "Temperaturen", ["Indoor ambient temp. (R1T)"]], ["buiten", "Buiten", "°C", "Temperaturen", ["R1T-Outdoor air temp."]], ["aanvoerDoel", "Doel aanvoer", "°C", "Temperaturen", ["LW setpoint (main)"]], ["boilerDoel", "Doel boiler", "°C", "Temperaturen", ["DHW setpoint"]],
    ["doorstroming", "Doorstroming", "l/min", "Water", ["Flow sensor (l/min)"]], ["waterdruk", "Waterdruk", "bar", "Water", ["Water pressure"]],
    ["warmte", "Warmte nu", "kW", "Energie", ["Stats: Heat output (kW)"]], ["stroom", "Stroom nu (geschat)", "kW", "Energie", ["Stats: Electrical input estimated (kW)"]], ["cop", "Rendement nu (geschat)", "", "Energie", ["Stats: COP estimated"]],
    ["warmteVerwarmen", "Warmte verwarmen vandaag", "kWh", "Energie", ["Stats: Heat today heating (kWh)"]], ["warmteWater", "Warmte warm water vandaag", "kWh", "Energie", ["Stats: Heat today hot water (kWh)"]],
    ["stroomVerwarmen", "Stroom verwarmen vandaag (geschat)", "kWh", "Energie", ["Stats: Electricity today heating (kWh)"]], ["stroomWater", "Stroom warm water vandaag (geschat)", "kWh", "Energie", ["Stats: Electricity today hot water (kWh)"]], ["starts", "Starts vandaag", "", "Energie", ["Stats: Compressor starts today"]],
    ["foutBuiten", "Storing buitendeel", "", "Storing", ["O/U Error Code"]], ["foutBinnen", "Storing binnendeel", "", "Storing", ["I/U Error Code"]]
];
const AAN = (x) => x === true || x === 1 || /^\s*(ON|1)\s*$/i.test(x) ? true : x === false || x === 0 || /^\s*(OFF|0)\s*$/i.test(x) ? false : null;   // tekst of 1/0, dat is een instelling van ESPAltherma
const STAND = { Stop: "uit", Heating: "verwarmen", Cooling: "koelen", DHW: "water", "Heating + DHW": "verwarmenWater", "Cooling + DHW": "koelenWater" }, TEKSTVELD = ["foutBuiten", "foutBinnen"];   // stand: dezelfde codes als ESPAlthermaRESS
const velden = (l) => {
    const uit = [], ids = {};
    for (const f of Array.isArray(l) ? l.slice(0, MAX_VELDEN) : []) {
        if (!f || typeof f.id !== "string" || !/^[a-z][A-Za-z0-9]{0,23}$/.test(f.id) || eigen(ids, f.id) || !["getal", "tekst", "aan", "tijd", "keuze"].includes(f.type)) continue;
        const v = { id: f.id, naam: tekst(f.naam, 40) || f.id, type: f.type, eenheid: tekst(f.eenheid, 8), groep: tekst(f.groep, 24), dec: Number.isInteger(f.dec) && f.dec >= 0 && f.dec <= 3 ? f.dec : 1, hoofd: f.hoofd === true };
        if (f.type === "keuze") { v.opties = {}; for (const [k, t] of Object.entries(f.opties && typeof f.opties === "object" ? f.opties : {}).slice(0, 20)) v.opties[String(k).slice(0, 24)] = tekst(t, 40); }
        // goed: de waarden waarbij niets aan de hand is; elke andere bekende waarde toont RESS als waarschuwing (alleen tonen)
        if (["aan", "keuze", "tekst"].includes(f.type) && Array.isArray(f.goed) && f.goed.length) v.goed = f.goed.slice(0, 20).filter(x => typeof x === (f.type === "aan" ? "boolean" : "string")).map(x => typeof x === "string" ? tekst(x, 60) : x);
        if (v.goed && !v.goed.length) delete v.goed;
        ids[f.id] = 1; uit.push(v);
    }
    return uit;
};
const waarde = (f, x) => {
    if (x === null || x === undefined) return null;
    if (f.type === "getal") return typeof x === "number" && Number.isFinite(x) && Math.abs(x) < 1e9 ? x : null;
    if (f.type === "aan") return typeof x === "boolean" ? x : null;
    if (f.type === "tijd") return Number.isInteger(x) && x > 1.6e12 && x < 4.1e12 ? x : null;
    if (f.type === "keuze") return eigen(f.opties, String(x)) ? String(x) : null;
    return tekst(x, 60) || null;
};
const klaar = () => { global.set("esp", E); const n = gekoppeld.filter(id => eigen(E.stand, id) && E.stand[id].online).length; node.status({ fill: n ? "green" : "grey", shape: n ? "dot" : "ring", text: `${gekoppeld.length} gekoppeld, ${n} online` }); return null; };
const lees = () => { let p = msg.payload; if (typeof p === "string") { if (p.length > 20000) return null; try { p = JSON.parse(p); } catch (e) { return null; } } return p && typeof p === "object" && !Array.isArray(p) ? p : null; };
// Een nieuwe ESP komt alleen in de lijst als er plaats is; een gekoppelde ESP verdringt de oudste niet-gekoppelde
const plaats = (id) => {
    if (eigen(E.gezien, id)) return true;
    const los = Object.keys(E.gezien).filter(x => !gekoppeld.includes(x)).sort((a, b) => E.gezien[a] - E.gezien[b]);
    if (Object.keys(E.gezien).length >= MAX_ESP) { if (!gekoppeld.includes(id) || !los.length) return false; delete E.gezien[los[0]]; delete E.info[los[0]]; delete E.stand[los[0]]; }
    return true;
};
const stand = (id) => eigen(E.stand, id) ? E.stand[id] : (E.stand[id] = { online: null, ts: null, w: null });
const online = (id, aan) => { if (!plaats(id)) return null; E.gezien[id] = nu; const s = stand(id); if (s.online !== aan) { s.online = aan; s.sinds = nu; } return klaar(); };
const waarden = (id, w, ts) => { E.gezien[id] = nu; const s = stand(id); s.online = true; if (gekoppeld.includes(id)) { s.w = w; s.ts = ts; } return klaar(); };

const d = String(msg.topic || "").split("/");
if (d[0] !== "robosoft") return null;
if (d[1] === "altherma" && d.length === 3) {
    const id = "altherma"; if (!["LWT", "ATTR"].includes(d[2]) || !plaats(id)) return null;
    if (!eigen(E.info, id)) E.info[id] = { naam: "Warmtepomp", merk: "Daikin Altherma, met ESPAltherma", firmware: "", functies: ["warmtepomp"], interval: 30,
        velden: velden(ALTHERMA.map(([v, naam, e, groep, , hoofd]) => ({ id: v, naam, groep, hoofd: !!hoofd, type: e === "aan" ? "aan" : typeof e === "object" ? "keuze" : TEKSTVELD.includes(v) ? "tekst" : "getal", eenheid: typeof e === "string" && e !== "aan" ? e : "", opties: typeof e === "object" ? e : undefined, goed: /^fout/.test(v) ? ["geen"] : undefined }))) };
    if (d[2] === "LWT" && String(msg.payload ?? "").trim() === "") { if (!gekoppeld.includes(id)) { delete E.info[id]; delete E.stand[id]; delete E.gezien[id]; } return klaar(); }   // opgeruimd, bijvoorbeeld na de overstap op ESPAlthermaRESS
    if (d[2] === "LWT") return online(id, /^online$/i.test(String(msg.payload).trim()));
    if (msg.retain) return null;   // een bewaard bericht zegt niet wanneer er gemeten is
    const p = lees(); if (!p) return null;
    const w = {}; for (const [v, , e, , namen] of ALTHERMA) {
        const n = namen.find(x => eigen(p, x) && p[x] !== null && p[x] !== ""), f = E.info[id].velden.find(x => x.id === v); let x = n === undefined ? null : p[n];
        // Een veld dat ontbreekt is onbekend: nooit de vorige waarde vasthouden
        if (v === "bijverwarming") { const s = namen.map(k => eigen(p, k) ? AAN(p[k]) : null); x = s.includes(true) ? true : s[0]; }   // een van de stappen aan
        else if (e === "aan") x = AAN(x); else if (v === "stand") { const k = String(x).trim(); x = eigen(STAND, k) ? STAND[k] : null; } else if (v === "tapwater") { const a = AAN(x); x = a === null ? null : a ? "water" : "ruimte"; }
        else if (TEKSTVELD.includes(v) && x !== null) { x = String(x).trim(); if (x === "0") x = "geen"; }   // storing: " 0" is geen, 94 komt als getal
        w[v] = waarde(f, x);
    }
    if (!Object.keys(w).some(k => w[k] !== null && !ALTHERMA.find(a => a[0] === k)[4][0].startsWith("Stats:"))) for (const k in w) w[k] = null;   // de warmtepomp antwoordt niet: berekende waarden zeggen dan ook niets
    return waarden(id, w, nu);
}
if (d[1] !== "apparaat" || d.length !== 4) return null;
const id = d[2], wat = d[3];
if (!/^[a-z0-9][a-z0-9-]{2,31}$/.test(id) || id === "altherma" || !["info", "waarden", "status"].includes(wat)) return null;
if (wat === "status") { const s = String(msg.payload).trim().toLowerCase(); return ["online", "1", "offline", "0"].includes(s) ? online(id, s === "online" || s === "1") : null; }
if (wat === "info" && (msg.payload === "" || msg.payload === null)) { if (!gekoppeld.includes(id)) { delete E.info[id]; delete E.stand[id]; delete E.gezien[id]; } return klaar(); }   // leeg bewaard bericht: ESP is opgeruimd
const p = lees(); if (!p) return null;
if (wat === "info" && Number.isInteger(p.v) && p.v > 1 && plaats(id)) {   // nieuwere afspraak dan deze RESS kent: melden, niets tonen
    E.info[id] = { naam: tekst(p.naam, 40) || id, merk: "", firmware: tekst(p.firmware, 20), interval: 60, functies: [], velden: [], teNieuw: true }; E.gezien[id] = nu; stand(id); return klaar();
}
if (p.v !== 1) return null;
if (wat === "info") {
    const v = velden(p.velden); if (!plaats(id)) return null;
    E.info[id] = { naam: tekst(p.naam, 40) || id, merk: tekst(p.merk, 60), firmware: tekst(p.firmware, 20), via: typeof p.via === "string" && p.via !== id && /^[a-z0-9][a-z0-9-]{2,31}$/.test(p.via) ? p.via : null, interval: Number.isInteger(p.interval) && p.interval >= 5 && p.interval <= 86400 ? p.interval : 60,
        functies: (Array.isArray(p.functies) ? p.functies : []).slice(0, 10).map(x => tekst(x, 24)).filter(Boolean), velden: v };
    E.gezien[id] = nu; stand(id); return klaar();
}
if (msg.retain || !eigen(E.info, id) || !p.w || typeof p.w !== "object") return null;
const w = {}; for (const f of E.info[id].velden) w[f.id] = eigen(p.w, f.id) ? waarde(f, p.w[f.id]) : null;
// Heeft de ESP een klok, dan telt zijn meettijd; een tijd in de toekomst of van langer dan een dag geleden telt niet
return waarden(id, w, Number.isInteger(p.ts) && p.ts <= nu + 60000 && p.ts > nu - 86400000 ? Math.min(p.ts, nu) : nu);
