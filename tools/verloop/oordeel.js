// Oordeel per kwartier (build 80, uit tools/verloop/oordeel.js): gepland naast gemeten. Gedeeld door de controle en het Verloop van een dag.
// Record van 3.0 (stat_data): 0-12 als altijd, daarachter vanaf build 80 de planning zoals die aan het begin van het kwartier gold:
//   13 gepland (0 wacht, 1 laden, 2 ontladen), 14 kWh accu, 15 kWh zon, 16 kWh huis, 17 SoC na het kwartier, 18 gedaan (0-2, 3 Dynamic ESS, 4 RESS uit), 19 reden (REDEN).
// Oudere records hebben geen planning: die krijgen geen oordeel.
const VERLOOP = (() => {
    const REDEN = { 1: "Laaddoel bereikt", 2: "Ondergrens van de accu bereikt", 3: "Energie bewaard voor het huis of duurdere kwartieren", 4: "Handmatige stand", 5: "Leersessie", 6: "Dynamic ESS stond aan", 7: "RESS stond uit",
        8: "Vol laden of naladen", 9: "Geen goede SoC van de accu", 10: "De accu liet minder toe", 11: "De aansluiting zat vol", 12: "RESS was even gestopt", 13: "Planning onderweg gewijzigd" };
    const MELDEN = [9];   // bekende reden, maar toch niet goed: telt mee voor de waarschuwing
    const getal = (x) => (x === null || x === undefined || x === "" || !Number.isFinite(Number(x))) ? null : Number(x), r2 = (x) => x === null ? null : Math.round(x * 100) / 100;
    const kwh = (r, ...i) => i.reduce((a, x) => a + (getal(r[x]) || 0), 0) / 1000;
    const lees = (ts, r) => {
        const m = getal(r[13]), p = m === null ? null : { m, accu: getal(r[14]), zon: getal(r[15]), huis: getal(r[16]), soc: getal(r[17]) };
        const x = { ts, plan: p, accu: r2(kwh(r, 1, 3) - kwh(r, 5, 6)), zon: r2(kwh(r, 2, 3, 4)), huis: r2(Math.max(0, kwh(r, 0, 2, 5) - kwh(r, 7))), soc: getal(r[8]), gedaan: getal(r[18]), reden: getal(r[19]) || 0, oordeel: null, tekort: 0 };
        if (!p) return x;
        const excuus = x.reden && !MELDEN.includes(x.reden);
        if (p.m === 1 || p.m === 2) {
            const w = Math.abs(p.accu || 0), a = Math.max(0, p.m === 1 ? x.accu : -x.accu), d = w - a;
            x.tekort = Math.max(0, d);
            // Minder nodig geweest: de accu staat al waar de planning hem wilde hebben (bijvoorbeeld omdat een eerder kwartier sneller ging)
            const erAl = d > 0 && x.soc !== null && p.soc !== null && (p.m === 1 ? x.soc >= p.soc - 1.5 : x.soc <= p.soc + 1.5);
            x.oordeel = erAl || Math.abs(d) < 0.3 || Math.abs(d) <= 0.2 * w ? "goed" : excuus ? "reden" : d > 0 && a < w / 2 ? "rood" : "oranje";
        } else x.oordeel = x.gedaan === null || x.gedaan === 0 ? "goed" : excuus || x.gedaan > 2 ? "reden" : "oranje";
        return x;
    };
    // Dagen: een dag valt altijd in een maandbestand
    const dagen = (TZ, data) => {
        const off = (x) => Date.parse(new Date(x).toLocaleString("sv-SE", { timeZone: TZ }).replace(" ", "T") + "Z") - Math.floor(x / 1000) * 1000;
        const nacht = (dag) => { const g = Date.parse(dag + "T00:00:00Z"); return g - off(g - off(g)); }, dagVan = (ts) => new Date(ts).toLocaleDateString("sv-SE", { timeZone: TZ }), erbij = (dag, n) => new Date(Date.parse(dag + "T12:00:00Z") + n * 86400000).toISOString().slice(0, 10);
        const kwartieren = (dag, tot) => { const m = data[dag.slice(0, 7)] || {}, e = Math.min(tot, nacht(erbij(dag, 1))), uit = []; for (let t = nacht(dag); t < e; t += 900000) if (Array.isArray(m[t])) uit.push(lees(t, m[t])); return uit; };
        return { nacht, dagVan, erbij, kwartieren };
    };
    // Totaal van een dag, alleen over kwartieren met een planning. Bij laden en ontladen tellen alleen de kwartieren die daarvoor gepland waren.
    const totaal = (kw) => {
        const uit = { n: 0 }; for (const k of ["laden", "ontladen", "zon", "huis"]) uit[k] = [0, 0];
        for (const x of kw) { const p = x.plan; if (!p) continue; uit.n++;
            if (p.m === 1) { uit.laden[0] += Math.max(0, p.accu || 0); uit.laden[1] += Math.max(0, x.accu); } if (p.m === 2) { uit.ontladen[0] += Math.max(0, -(p.accu || 0)); uit.ontladen[1] += Math.max(0, -x.accu); }
            uit.zon[0] += p.zon || 0; uit.zon[1] += x.zon; uit.huis[0] += p.huis || 0; uit.huis[1] += x.huis; }
        for (const k of ["laden", "ontladen", "zon", "huis"]) uit[k] = uit[k].map(r2);
        return uit;
    };
    const kant = ([p, w]) => Math.abs(w - p) >= 2 && Math.abs(w - p) > 0.2 * Math.max(p, w * 0.5) ? Math.sign(w - p) : 0;
    // De 7 dagen voor deze dag (en de dag zelf als hij voorbij is): verschil in procenten, en uit de pas bij 5 dagen dezelfde kant op
    const week = (D, tot, dag) => {
        const T = []; for (let i = 0; T.length < 7 && i < 10; i++) { const d = D.erbij(dag, -i), t = totaal(D.kwartieren(d, tot)); if (t.n >= 88) T.push(t); }
        const uit = { dagen: T.length };
        for (const k of ["laden", "ontladen", "zon", "huis"]) { const p = T.reduce((a, t) => a + t[k][0], 0), w = T.reduce((a, t) => a + t[k][1], 0), hoog = T.filter(t => kant(t[k]) > 0).length, laag = T.filter(t => kant(t[k]) < 0).length;
            uit[k] = { pct: T.length >= 3 && p >= 1 ? Math.round((w / p - 1) * 100) : null, kant: hoog >= 5 ? 1 : laag >= 5 ? -1 : 0, aantal: Math.max(hoog, laag) }; }
        return uit;
    };
    // Gemeten rendement van de zonnepanelen: gemeten zon gedeeld door de verwachting bij 100%. Los van het instelbare systeemrendement, zodat ook een langzame
    // achteruitgang zichtbaar blijft als RESS de verwachting zelf bijstelt. Zelfde regels als tools/beginnen/rendement.js: mediaan van 14 bruikbare dagen, minstens 5.
    const panelen = (D, data, info, vanaf, terug, wp) => {
        const goed = []; let d = vanaf;
        for (let i = 0; i < terug && goed.length < 14; i++, d = D.erbij(d, -1)) {
            const a = info[d]; if (!a || a.zonX || !(Number(a.zonR) > 0) || !(Number(a.zonV) > 0) || !(Number(a.zonWp) > 0) || (wp && Number(a.zonWp) !== wp)) continue;
            const vol = Number(a.zonV) * 100 / Number(a.zonR); if (vol < Number(a.zonWp) / 1000 * 0.8) continue;
            const m = data[d.slice(0, 7)] || {}, s = D.nacht(d); let n = 0, wh = 0; for (let t = s; t < s + 100 * 900000 && n < 96; t += 900000) { const r = m[t]; if (Array.isArray(r)) { n++; wh += (Number(r[2]) || 0) + (Number(r[3]) || 0) + (Number(r[4]) || 0); } }
            if (n >= 90) goed.push(wh / 1000 / vol * 100);
        }
        const s = goed.sort((a, b) => a - b), h = Math.floor(s.length / 2); return s.length < 5 ? null : Math.round(s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2);
    };
    return { REDEN, MELDEN, lees, dagen, totaal, kant, week, panelen, getal, r2 };
})();
