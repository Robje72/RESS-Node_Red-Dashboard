// Zonnebonus: maximum per kalenderjaar (build 78, uit tools/tarieven/bonus.js). Telt de teruglevering tussen zonsopkomst en zonsondergang, ook die uit de accu,
// uit de eigen metingen (en wat uit VRM is aangevuld). Leeg of 0 bij Maximum zonnebonus = geen maximum. Is het bereikt, dan geldt vanaf het volgende kwartier de gewone
// verkoopformule, tot 1 januari. Er wordt niets geschat: dagen zonder metingen staan er los bij.
// global zonnebonus_teller: { max, ts, jaren: { "2027": { kwh, vol (ts of null), zonder (dagen), maanden: { "2027-01": { n, kwh, zonder } } } } }. Gaat mee in ress_geheugen.json.
// Uitgang 1: prijzen en planning opnieuw (2.0)  2: zontijden en formules (1.0)
const nu = Date.now(), Q = 900000, TZ = global.get("ess_tijdzone") || "Europe/Amsterdam", T = global.get("tarief_instellingen") || {}, max = Number(T.zonnebonusMaxKwh) > 0 ? Number(T.zonnebonusMaxKwh) : null;
if (!global.get("stat_geladen") || !global.get("ress_installatie") || !(global.get("ress_geheugen") || {}).gelezen) return null;
const Z = global.get("zonnebonus_teller") || { max: null, jaren: {} }, kw = Math.floor(nu / Q);
if (max === null) { if (Z.max !== null) global.set("zonnebonus_teller", Object.assign({}, Z, { max: null, ts: nu })); node.status({ fill: "grey", shape: "dot", text: "geen maximum" }); context.set("kw", null); return null; }
if (context.get("kw") === kw && Z.max === max) return null;   // een keer per kwartier is genoeg
const data = global.get("stat_data") || {}, dagVan = (ts) => new Date(ts).toLocaleDateString("sv-SE", { timeZone: TZ }), vandaag = dagVan(nu), jaar = vandaag.slice(0, 4), J = Z.jaren[jaar] || { maanden: {} };
const getal = (x) => (x === null || x === undefined || x === "" || !Number.isFinite(Number(x))) ? null : Number(x);
// Zonsopkomst en -ondergang van een dag, op hele kwartieren (zoals 1.0)
const zon = (d) => {
    const rad = Math.PI / 180, lat = getal(T.lat) ?? 52.1, lng = getal(T.lng) ?? 5.4, lw = -lng * rad, phi = lat * rad, D = Date.parse(d + "T12:00:00Z") / 86400000 - 0.5 + 2440588 - 2451545;
    const M = (357.5291 + 0.98560028 * D) * rad, L = M + (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) * rad + 102.9372 * rad + Math.PI, dec = Math.asin(Math.sin(L) * Math.sin(23.4397 * rad));
    const n = Math.round(D - 0.0009 - lw / (2 * Math.PI)), tr = (w) => 2451545 + 0.0009 + (w + lw) / (2 * Math.PI) + n + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
    const w = Math.acos((Math.sin(-0.833 * rad) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec))), ts = (j) => (j + 0.5 - 2440588) * 86400000;
    return [Math.ceil(ts(2 * tr(0) - tr(w)) / Q) * Q, Math.floor(ts(tr(w)) / Q) * Q];
};
// Een maand: per dag alleen de zonkwartieren. vanaf = al geteld in de maanden ervoor; geeft ook het kwartier waarin het maximum bereikt werd
const tel = (m, vanaf) => {
    const rec = data[m] || {}, uit = { n: Object.keys(rec).length, kwh: 0, zonder: 0 }; let vol = null;
    for (let i = 1; i <= new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5)), 0)).getUTCDate(); i++) {
        const d = m + "-" + String(i).padStart(2, "0"); if (d > vandaag) break;
        const [op, onder] = zon(d); let er = 0, hoort = 0;
        for (let t = op; t < onder && t + Q <= nu; t += Q) {
            hoort++; const r = rec[t]; if (!Array.isArray(r)) continue;
            er++; uit.kwh += (Math.max(0, Number(r[4]) || 0) + Math.max(0, Number(r[6]) || 0)) / 1000; if (vol === null && vanaf + uit.kwh >= max) vol = t + Q;
        }
        if (d < vandaag && er < hoort / 2) uit.zonder++;
    }
    return [uit, vol];
};
const maanden = {}; let kwh = 0, vol = null, zonder = 0;
for (let i = 1; i <= Number(vandaag.slice(5, 7)); i++) {
    const m = jaar + "-" + String(i).padStart(2, "0"), oud = J.maanden[m], n = Object.keys(data[m] || {}).length, nuM = m === vandaag.slice(0, 7);
    let M = oud, v = null;
    if (nuM || !oud || n > oud.n || (vol === null && kwh + oud.kwh >= max && n)) { [M, v] = tel(m, kwh); if (oud && n < oud.n && M.kwh < oud.kwh) M = oud; }   // staat een maand niet meer op de Cerbo, dan blijft de eerdere telling
    maanden[m] = M; kwh += M.kwh; zonder += M.zonder; if (vol === null && kwh >= max) vol = v || (J.vol && Z.max === max ? J.vol : Math.ceil(nu / Q) * Q);
}
const was = Z.max === max || Z.max === null ? J.vol || null : J.vol || null, jaren = {}; for (const j of [String(Number(jaar) - 1), jaar]) if (Z.jaren[j]) jaren[j] = Z.jaren[j];
jaren[jaar] = { kwh: Math.round(kwh * 10) / 10, vol, zonder, maanden };
global.set("zonnebonus_teller", { max, ts: nu, jaren }); context.set("kw", kw);
node.status({ fill: vol ? "yellow" : "green", shape: "dot", text: `${Math.round(kwh)} van ${max} kWh${vol ? ", bereikt" : ""}` });
if (vol === was) return null;
if (vol && !was && T.zonnebonusActief !== false) { const l = global.get("ess_meldingen") || []; l.unshift({ ts: nu, bron: "Zonnebonus", niveau: "info", tekst: `Het maximum van de zonnebonus is bereikt (${max} kWh). Tot 1 januari rekent RESS met de gewone verkoopformule` }); global.set("ess_meldingen", l.slice(0, 50)); }
return [{ payload: "tarieven_save" }, { payload: true }];
