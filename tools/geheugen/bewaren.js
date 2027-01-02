// Geheugen bewaren (build 74, uit tools/geheugen/bewaren.js). Schrijft wat RESS na een herstart nodig heeft naar ress_geheugen.json, alleen als er iets
// veranderd is: prijzen (kaal), zonverwachting, handmatige stand, planning, bereikt laaddoel, gemeten capaciteit en de laatste 50 meldingen.
// Elke 15 s kijken kost niets: eerst een korte sleutel, pas bij een verschil het hele bestand (via Veilig schrijven). Niet in de backup.
if ((global.get("ress_installatie") || {}).nodig) return null;
if (!(global.get("ress_geheugen") || {}).gelezen) {   // nooit schrijven voordat er gelezen is; na de eerste installatie valt er niets te lezen
    const sinds = context.get("sinds") || Date.now(); context.set("sinds", sinds);
    if (Date.now() - sinds < 60000) return null;
    global.set("ress_geheugen", { gelezen: true, ts: Date.now(), terug: [], nieuw: true });
}
const nu = Date.now(), TZ = global.get("ess_tijdzone") || "Europe/Amsterdam", pl = global.get("planning_doorlopend") || {}, zon = global.get("zon_voorspelling") || null;
const dmj = (ts) => { const [j, m, d] = new Date(ts).toLocaleDateString("sv-SE", { timeZone: TZ }).split("-"); return `${d}-${m}-${j}`; };
const dagen = [dmj(nu), dmj(Date.parse(new Date(nu).toLocaleDateString("sv-SE", { timeZone: TZ }) + "T12:00:00Z") + 86400000)];
const tabel = (d) => { const t = global.get("stroomprijzen_tabel_" + d); return Array.isArray(t) && t.length ? t : null; };
const nog = global.get("prijs_geheugen") || {};   // net gelezen, nog niet verwerkt
const ov = global.get("handmatige_override"), cap = global.get("accu_capaciteit_effectief"), mel = global.get("ess_meldingen") || [], ps = global.get("prijs_ophalen_status") || {};
const bron = ((global.get("api_instellingen") || {}).prijzen || {}).naam || "EnergyZero", sjabloon = (global.get("prijsbron_instellingen") || {}).urlSjabloon || "";
const bal = global.get("balans") || null;   // wekelijks vol laden: laatste keer vol, gekozen dag, doorgeschoven
const obd = global.get("ev_obd") || null;   // auto (build 78): de laatste metingen; tijdens het volgen gaan ze elk kwartier mee, niet bij elke meting
const obdKort = obd && [obd.aan, obd.vorig, Object.keys(obd.nieuw || {}), Object.entries(obd.metingen || {}).map(([k, m]) => [k, m.aankomst, m.start && m.start.ts, m.details && m.details.ts])];
const zb = global.get("zonnebonus_teller") || null;   // maximum zonnebonus (build 78): al geteld dit jaar
const kort = JSON.stringify([dagen.map(d => { const t = tabel(d); return t ? [t.length, t[0].basis_prijs, t.at(-1).basis_prijs, !!t[0].uurprijs] : nog[d] ? 1 : 0; }), bron, sjabloon, zon && zon.opgehaald, ov && [ov.modus, ov.eindTimestamp],
    (pl.kwartieren || []).map(k => k.m).join(""), Math.floor(nu / 900000), global.get("blok_doel_bereikt"), cap && cap.ts, mel[0] && mel[0].ts, mel.length, global.get("prijs_dag_status"), global.get("ress_waarschuwingen"), bal, obdKort, zb && [zb.max, Object.values(zb.jaren).map(j => [j.kwh, j.vol])]]);
if (kort === global.get("ress_geheugen_kern")) return null;
global.set("ress_geheugen_kern", kort);
const prijzen = {};
dagen.forEach((d, i) => {
    const t = tabel(d), s = ps[i ? "morgen" : "vandaag"] || {};
    if (t) prijzen[d] = { ts: s.datum === d && s.ts || nu, uur: t.some(r => r.uurprijs), prijzen: t.map(r => [r.start_ts, r.basis_prijs]) };
    else if (nog[d]) prijzen[d] = nog[d];
});
const inhoud = { v: 1, ts: nu, bron, sjabloon, prijzen, dagStatus: global.get("prijs_dag_status") || {}, zon, override: ov && ov.actief ? ov : null,
    planning: pl.kwartieren ? { berekend: pl.berekend, kwartieren: pl.kwartieren } : null, blokDoel: global.get("blok_doel_bereikt") || null, balans: bal, controle: global.get("ress_waarschuwingen") || null, bonus: zb, obd, capaciteit: cap || null, meldingen: mel.slice(0, 50) };
const tekst = JSON.stringify(inhoud);
node.status({ fill: "green", shape: "dot", text: `${new Date(nu).toLocaleTimeString("nl-NL", { timeZone: TZ })} bewaard (${Math.round(tekst.length / 1024)} kB)` });
return { filename: "/data/home/nodered/.node-red/ress_geheugen.json", payload: tekst };
