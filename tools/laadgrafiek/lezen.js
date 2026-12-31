// Laadgrafiek (build 75, uit tools/laadgrafiek/lezen.js): de laadsessies van een dag voor History > Auto en voor de app. Alleen als erom gevraagd wordt.
// In: { topic: "laden", dag } van de pagina, { app, topic: "app-laden", payload: { dag } } uit 6.0, of het antwoord van grep (msg.lees).
// Uitgang 1: de regels van die dag uit het bestand halen. 2: naar de pagina. 3: naar de app.
const DIR = "/data/home/nodered/.node-red/ress-statistieken", STAP = 10000, VERVOLG = 1800000;
if (!msg.lees) {
    if (msg.topic !== "laden" && msg.topic !== "app-laden") return null;
    const app = msg.topic === "app-laden" ? msg.app : null, dag = String((app ? (msg.payload || {}).dag : msg.dag) || "");
    if (!/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(dag)) return app ? [null, null, { app, antwoord: { ok: false, code: "ongeldig", fout: "Deze datum bestaat niet." } }] : null;
    // Staat de maand niet meer op de Cerbo, dan van de SD-kaart (build 78)
    const O = (global.get("ressToegang") || {}).opslag, K = O && typeof O.kaartMap === "function" ? O.kaartMap() : null, zoek = `'"d":"${dag}"'`, f = `laden_${dag.slice(0, 7)}.jsonl`;
    return [{ payload: `${zoek} '${DIR}/${f}' 2>/dev/null` + (K && /^[\w\/. -]+$/.test(K) ? ` || grep -h ${zoek} '${K}/statistieken/${f}' 2>/dev/null` : ""), lees: { dag, app } }, null, null];
}
const { dag, app } = msg.lees, regels = [];
for (const l of String(msg.payload || "").split("\n")) { if (!l) continue; try { const r = JSON.parse(l); if (r && r.d === dag && Array.isArray(r.w)) regels.push(r); } catch (e) { /* half geschreven bij een stroomstoring */ } }
const S = flow.get("laadgrafiek"); if (S && S.d === dag) regels.push({ s: S.s, t: S.deel ? S.deel.t : S.s, w: S.deel ? S.deel.w : [], a: S.deel ? S.deel.a : [], f: S.deel ? S.deel.f : [], nu: true });
regels.sort((a, b) => a.t - b.t);
const sessies = [];
for (const r of regels) {
    let x = sessies[sessies.length - 1];
    // Na een herstart van RESS gaat dezelfde laadsessie door met een nieuwe start
    if (!x || (r.s !== x.s && (x.klaar || r.t - x.stop > VERVOLG))) sessies.push(x = { s: r.s, start: null, stop: r.t, stukken: [], a: [], f: [], klaar: false, loopt: false });
    if (r.w.length) { x.start = x.start ?? r.t; const v = x.stukken[x.stukken.length - 1], gat = v ? (r.t - v.t) / STAP - v.w.length : 99, g = v ? v.w[v.w.length - 1] : null;
        if (gat >= 0 && gat <= 6 && (gat === 0 || (g !== null && r.w[0] !== null))) { for (let i = 0; i < gat; i++) v.w.push(Math.round((g + r.w[0]) / 2)); v.w.push(...r.w); }   // hooguit een minuut ertussen: een doorlopende lijn
        else x.stukken.push({ t: r.t, w: r.w.slice() });
        x.stop = r.t + r.w.length * STAP; }
    const erbij = (k) => (r[k] || []).forEach(([i, v]) => { const l = x[k], n = l[l.length - 1]; if (!n || n[1] !== v) l.push([r.t + i * STAP, v]); });
    erbij("a"); erbij("f");
    x.s = r.s; if (r.e) x.klaar = true; if (r.nu) x.loopt = true;
}
const lijst = sessies.filter(x => x.start !== null).map(x => {
    let ws = 0, piek = 0; x.stukken.forEach(s => s.w.forEach(w => { if (w > 0) { ws += w * STAP / 1000; if (w > piek) piek = w; } }));
    return { start: x.start, stop: x.stop, loopt: x.loopt, kwh: Math.round(ws / 36000) / 100, piekW: piek, stukken: x.stukken, stroom: x.a, fase: x.f };
}).filter(x => x.kwh >= 0.05 || x.loopt);
node.status({ fill: "green", shape: "dot", text: `${dag}: ${lijst.length} laadsessie(s)` });
const uit = { dag, stap: STAP / 1000, sessies: lijst };
return app ? [null, null, { app, antwoord: Object.assign({ ok: true }, uit) }] : [null, { topic: "laadgrafiek", payload: uit }, null];
