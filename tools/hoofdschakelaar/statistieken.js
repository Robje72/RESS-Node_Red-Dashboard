// Cijfers van vandaag uit de eigen metingen van 3.0 (stat_data en stat_lopend), ook als RESS uit staat. Resultaat in global stat_vandaag
// { ts: laatste meting, zon, verbruik, vanNet, naarNet, geladen, ontladen, auto } in kWh (auto null zonder laadpaal).
const TZ = (global.get("tarief_instellingen") || {}).timeZone || global.get("ess_tijdzone") || "Europe/Amsterdam", nu = Date.now();
const dag = (ts) => new Date(ts).toLocaleDateString("sv-SE", { timeZone: TZ }), vandaag = dag(nu);
let c = context.get("som");
const L = global.get("stat_lopend"), q = L && Array.isArray(L.rec) ? Number(L.q) : null, kw = Math.floor(nu / 900000);
if (!c || c.dag !== vandaag || c.kw !== kw || c.q !== q || nu - c.ts > 60000) {   // afgeronde kwartieren: alleen opnieuw optellen als er iets bij kan zijn
    const m = (global.get("stat_data") || {})[vandaag.slice(0, 7)] || {}, som = [0, 0, 0, 0, 0, 0, 0]; let auto = null;
    for (let t = kw * 900000; t > nu - 25 * 3600000 && dag(t) === vandaag; t -= 900000) {
        const r = m[t]; if (!Array.isArray(r) || t === q) continue;   // het lopende kwartier niet dubbel tellen
        for (let i = 0; i < 7; i++) som[i] += Number(r[i]) || 0;
        if (r[7] !== null && r[7] !== undefined) auto = (auto || 0) + Number(r[7]);
    }
    c = { dag: vandaag, kw, q, ts: nu, som, auto }; context.set("som", c);
}
const s = c.som.slice(); let auto = c.auto;
if (q !== null && dag(q) === vandaag) { for (let i = 0; i < 7; i++) s[i] += Number(L.rec[i]) || 0; if (L.rec[7] !== null && L.rec[7] !== undefined) auto = (auto || 0) + Number(L.rec[7]); }
const k = (...i) => Math.round(i.reduce((a, x) => a + s[x], 0) / 100) / 10, ts = Number(L && L.ts) || null;
const v = { ts, zon: k(2, 3, 4), verbruik: k(0, 2, 5), vanNet: k(0, 1), naarNet: k(4, 6), geladen: k(1, 3), ontladen: k(5, 6), auto: auto === null ? null : Math.round(auto / 100) / 10 };
global.set("stat_vandaag", v);
const n = (x) => x.toFixed(1).replace(".", ","), oud = !ts || nu - ts > 60000;
node.status({ fill: oud ? "yellow" : "green", shape: "dot", text: `${oud ? "geen verse meting" : "meet door"} · laatste meting ${ts ? new Date(ts).toLocaleTimeString("nl-NL", { timeZone: TZ, hour12: false }) : "-"} · vandaag zon ${n(v.zon)}, verbruik ${n(v.verbruik)}, teruglevering ${n(v.naarNet)} kWh` });
return null;
