// Wekelijks vol laden: is de accu echt vol? (build 74, uit tools/balans/meten.js). Telt elke 15 s hoe lang de accu op de laadspanning (CVL) van de JK-BMS
// staat, hooguit 0,05 V eronder. Pas dan trekken de balancers de cellen gelijk; 100% SoC alleen zegt dat niet. Vol = 30 minuten bij een celverschil van hooguit
// 10 mV, anders 60 minuten. Zonder JK-BMS telt 60 minuten op 100% SoC. Dit loopt altijd door, ook met RESS uit, Dynamic ESS of een handmatige stand.
// Global balans { sinds, laatsteVol, vol: { v, mV, min }, gekozen, volTs, kosten, uiterste, door: { van, dag, reden, kosten }, poging }; de keuze van de dag maakt 2.0.
const nu = Date.now(), jk = global.get("jk_bms") || {}, TZ = global.get("ess_tijdzone") || "Europe/Amsterdam";
const getal = (x) => x === null || x === undefined || x === "" || !Number.isFinite(Number(x)) ? null : Number(x);
const soc = getal(global.get("battery_soc")), socVers = nu - Number(global.get("battery_soc_ts") || 0) < 120000;
const cvl = getal(jk.cvlBulk), volt = getal(jk.spanning), bms = nu - Number(jk.ts || 0) < 120000 && cvl > 0 && volt > 0;
const m = context.get("m") || { min: 0, laatst: nu, klaar: false };
const dt = Math.min(0.5, Math.max(0, (nu - m.laatst) / 60000)); m.laatst = nu;
const op = bms ? volt >= cvl - 0.05 : socVers && soc !== null && soc >= 99.5;
if (op) { m.min += dt; m.sinds = nu; }
else if ((socVers && soc !== null && soc < 97) || (m.sinds && nu - m.sinds > 3600000)) { m.min = 0; m.klaar = false; m.sinds = null; }   // een nieuwe keer
const mV = bms && Array.isArray(jk.cel) && jk.cel.length === 2 ? Math.round((jk.cel[1] - jk.cel[0]) * 1000) : null;
if (op && !m.klaar && (m.min >= 60 || (m.min >= 30 && mV !== null && mV <= 10))) {
    m.klaar = true;
    const st = Object.assign({}, global.get("balans") || {}), moest = st.gekozen === new Date(nu).toLocaleDateString("sv-SE", { timeZone: TZ });
    Object.assign(st, { laatsteVol: nu, vol: { v: bms ? Math.round(volt * 100) / 100 : null, mV, min: Math.round(m.min) }, gekozen: null, volTs: null, kosten: null, door: null });
    global.set("balans", st);
    if (moest || (global.get("victron_blok_instellingen") || {}).balansAan === true) {
        const l = global.get("ess_meldingen") || [];
        l.unshift({ ts: nu, bron: "Wekelijks vol laden", niveau: "info", tekst: `Accu echt vol: ${Math.round(m.min)} min op ${bms ? volt.toFixed(2).replace(".", ",") + " V" : "100%"}${mV !== null ? `, celverschil ${mV} mV` : ""}` });
        global.set("ess_meldingen", l.slice(0, 50));
    }
}
context.set("m", m);
node.status({ fill: m.klaar ? "green" : op ? "blue" : "grey", shape: op ? "dot" : "ring", text: op ? `op laadspanning: ${Math.round(m.min)} min${mV !== null ? `, celverschil ${mV} mV` : ""}` : `nog niet vol${bms ? ` (${volt.toFixed(2)} van ${cvl.toFixed(2)} V)` : ""}` });
return null;
