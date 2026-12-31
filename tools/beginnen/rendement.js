// Systeemrendement bijstellen (build 70), elke nacht rond 00:20. Schakelaar "Automatisch bijstellen" in Instellingen > 6 (standaard uit).
// Per afgeronde dag: gemeten zon gedeeld door de verwachting van die ochtend bij 100% rendement. Daarvan de mediaan van de laatste 14 bruikbare
// dagen (minstens 5). Niet bruikbaar: ontbrekende kwartieren, weinig zon, of begrensde zon (accu vol bij een negatieve prijs, of een leersessie).
// Hooguit 2 procentpunt per dag, tussen 50 en 100%. De uitkomst staat ook in Instellingen als de schakelaar uit staat.
const TZ = global.get("ess_tijdzone") || "Europe/Amsterdam", nu = Date.now(), DAG = 86400000;
const dagVan = (ts) => new Date(ts).toLocaleDateString("sv-SE", { timeZone: TZ });
const vandaag = dagVan(nu), api = global.get("api_instellingen") || {}, z = api.zon || {};
if (!global.get("stat_geladen")) return null;
const uur = Number(new Date(nu).toLocaleTimeString("nl-NL", { timeZone: TZ, hour: "2-digit", hour12: false }).slice(0, 2)), min = new Date(nu).getMinutes();
const staat = global.get("zon_rendement") || {};
if (staat.dag === vandaag || (staat.dag && uur === 0 && min < 20)) return null;   // één keer per dag; na een herstart meteen de laatste stand uitrekenen
const dagen = global.get("stat_dagen") || {}, data = global.get("stat_data") || {}, perDag = {};
const vanaf = nu - 45 * DAG;
Object.values(data).forEach(m => Object.entries(m || {}).forEach(([t, r]) => {
    t = Number(t); if (t < vanaf || !Array.isArray(r)) return;
    const d = dagVan(t), x = perDag[d] = perDag[d] || { n: 0, wh: 0 };
    x.n++; x.wh += (Number(r[2]) || 0) + (Number(r[3]) || 0) + (Number(r[4]) || 0);
}));
const goed = [];
for (let i = 1; i <= 45 && goed.length < 14; i++) {
    const d = dagVan(nu - i * DAG), a = dagen[d], x = perDag[d];
    if (d === vandaag || !a || !x || a.zonX || !(Number(a.zonR) > 0) || !(Number(a.zonV) > 0)) continue;
    if (Number(a.zonWp || 0) !== Object.values(z.richtingen || {}).reduce((s, r) => s + (r && r.aan ? Number(r.wp) || 0 : 0), 0)) continue;   // andere panelen dan nu
    const vol = Number(a.zonV) * 100 / Number(a.zonR), kwh = x.wh / 1000;
    if (x.n < 90 || vol < Number(a.zonWp) / 1000 * 0.8) continue;   // kwartieren ontbreken, of te weinig zon voor een goede vergelijking
    goed.push(kwh / vol * 100);
}
const s = goed.slice().sort((p, q) => p - q), h = Math.floor(s.length / 2);
const berekend = s.length < 5 ? null : Math.min(100, Math.max(50, Math.round(s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2)));
const eerst = !staat.dag;   // na een herstart alleen laten zien, pas 's nachts bijstellen
global.set("zon_rendement", { dag: vandaag, ts: nu, berekend, dagen: s.length });
const ingesteld = Number(z.rendementPct ?? 85), H = global.get("ress_hoofdschakelaar");
node.status({ fill: berekend === null ? "yellow" : "green", shape: "dot", text: berekend === null ? `${s.length} van 5 bruikbare dagen` : `berekend ${berekend}% uit ${s.length} dagen, ingesteld ${ingesteld}%` });
if (eerst || z.rendAuto !== true || berekend === null || berekend === ingesteld || (H && H.aan === false)) return null;
const nieuw = ingesteld + Math.max(-2, Math.min(2, berekend - ingesteld));
global.set("api_instellingen", Object.assign({}, api, { zon: Object.assign({}, z, { rendementPct: nieuw }) }));
node.status({ fill: "green", shape: "dot", text: `bijgesteld van ${ingesteld}% naar ${nieuw}% (berekend ${berekend}% uit ${s.length} dagen)` });
return { actie: "opslaan", payload: true };
