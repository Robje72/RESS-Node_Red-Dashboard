// ---- bedragen: begin (build 73, uit tools/statistieken/kosten.js, geplaatst met tools/statistieken/bouw.py) ----
// Zelfde rekenregels als History op de pagina (hReken): per kwartier, daarna per dag, daarna optellen; pas aan het eind afronden.
//   net: afname x inkoop, teruglevering x verkoop · huis en auto delen net, zon en accu naar verhouding; zon gratis, accu tegen de prijs van wat erin zit
//   accu ontladen en zon: bespaarde inkoop of ontvangen verkoop, zonder aftrek van laadkosten en slijtage
// Kwartier: [Gc, Gb, Pc, Pb, Pg, Bc, Bg, auto, SoC, inkoop, verkoop, prijs in accu] (Wh, %, €/kWh)
const KOSTEN = (() => {
    const DELEN = ["netIn", "netUit", "verbruik", "accuIn", "accuUit", "laadpaal", "zon"];
    const SOORT = { netIn: "betaald", netUit: "ontvangen", verbruik: "kosten", accuIn: "kosten", accuUit: "waarde", laadpaal: "kosten", zon: "waarde" };
    const getal = (x) => (x === null || x === undefined || x === "" || !Number.isFinite(Number(x))) ? null : Number(x);
    const leeg = () => ({ n: 0, p: 0, auto: false, naarAccu: 0, k: Object.fromEntries(DELEN.map(d => [d, [0, 0, 0]])) });   // k: kWh, euro, kWh waarover gerekend is
    const dag = (kwartieren) => {
        const s = leeg(); let ap = null;
        for (const r of kwartieren) {
            const [Gc, Gb, Pc, Pb, Pg, Bc, Bg] = [0, 1, 2, 3, 4, 5, 6].map(i => (Number(r[i]) || 0) / 1000), ev = (Number(r[7]) || 0) / 1000;
            const ink = getal(r[9]), ver = getal(r[10]), met = ink !== null && ver !== null;
            if (getal(r[11]) !== null) ap = getal(r[11]);
            const L = Gc + Pc + Bc, f = L > 0 ? Math.min(1, ev / L) : 0, kost = met ? Gc * ink + Bc * (ap ?? ink) : 0;
            const tel = (d, kwh, eur, deel) => { const x = s.k[d]; x[0] += kwh; if (met) { x[1] += eur; x[2] += deel ?? kwh; } };
            s.n++; if (met) s.p++; if (getal(r[7]) !== null) s.auto = true;
            tel("netIn", Gc + Gb, (Gc + Gb) * ink); tel("netUit", Pg + Bg, (Pg + Bg) * ver);
            tel("verbruik", Math.max(0, L - ev), kost * (1 - f), L * (1 - f)); tel("laadpaal", ev, kost * f, L * f);
            tel("accuIn", Gb + Pb, Gb * ink); tel("accuUit", Bc + Bg, Bg * ver + Bc * ink);
            tel("zon", Pc + Pb + Pg, Pc * ink + Pg * ver, Pc + Pg);
            s.naarAccu += Pb;
        }
        return s;
    };
    const dm = (d) => d.slice(8, 10) + "-" + d.slice(5, 7);
    const enz = (l) => l.length > 3 ? "" : l.map(dm).join(", ");
    const rond = (x, d) => { const r = Math.round((x + Number.EPSILON) * 10 ** d) / 10 ** d; return r === 0 ? 0 : r; };
    const euro = (x) => Math.abs(x).toLocaleString("nl-NL", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    // dagen: [{ dag: "JJJJ-MM-DD", s: uitkomst van dag() of null, na: prijzen achteraf opgehaald }]
    const periode = (naam, dagen, van, tot) => {
        const verwacht = naam === "morgen", een = dagen.length === 1, met = dagen.filter(x => x.s && x.s.n);
        // Een dag waarvan meer dan een uur geen prijs heeft telt bij Week en Maand niet mee in de bedragen: nooit stil een te laag bedrag
        const goed = met.filter(x => een ? x.s.p > 0 : x.s.n - x.s.p <= 4), zonder = met.filter(x => !goed.includes(x)).map(x => x.dag);
        const t = leeg();
        met.forEach(x => { t.auto = t.auto || x.s.auto; DELEN.forEach(d => { t.k[d][0] += x.s.k[d][0]; }); t.naarAccu += x.s.naarAccu; });
        goed.forEach(x => { t.n += x.s.n; t.p += x.s.p; DELEN.forEach(d => { t.k[d][1] += x.s.k[d][1]; t.k[d][2] += x.s.k[d][2]; }); });
        const heeft = goed.length > 0, delen = {};
        DELEN.forEach(d => {
            if (d === "laadpaal" && !t.auto) { delen[d] = null; return; }
            const [kwh, eur, deel] = t.k[d];
            delen[d] = { kwh: rond(kwh, 1), eur: heeft ? rond(eur, 2) : null, gem: heeft && deel >= 0.05 ? rond(eur / deel, 3) : null,
                soort: verwacht && SOORT[d] === "betaald" ? "te betalen" : verwacht && SOORT[d] === "ontvangen" ? "te ontvangen" : SOORT[d], echt: d === "netIn" || d === "netUit" };
        });
        delen.zon.naarAccuKwh = rond(t.naarAccu, 1);
        const saldo = heeft ? rond(t.k.netUit[1], 2) - rond(t.k.netIn[1], 2) : null, b = dagen.length;
        const saldoTekst = saldo === null ? "" : `${naam === "vandaag" ? "tot nu toe " : verwacht ? "" : "saldo "}€ ${euro(saldo)} ${verwacht ? "te " : ""}${saldo > 0 ? (verwacht ? "ontvangen" : "ontvangen") : (verwacht ? "betalen" : "betaald")}`;
        const mis = een && met.length ? met[0].s.n - met[0].s.p : 0;
        const let_ = !met.length ? "" : !heeft ? (een ? "Voor deze dag zijn geen prijzen bewaard, dus alleen kWh." : "Voor deze dagen zijn geen prijzen bewaard, dus alleen kWh.")
            : zonder.length ? (enz(zonder) ? `Bedragen over ${goed.length} van de ${met.length} dagen: voor ${enz(zonder)} zijn geen prijzen bewaard. De kWh gaan over alle ${met.length} dagen.`
                : `Bedragen over ${goed.length} van de ${met.length} dagen: voor de andere dagen zijn geen prijzen bewaard. De kWh gaan over alle ${met.length} dagen.`)
            : mis > 0 ? `Voor ${mis} van de ${met[0].s.n} kwartieren is geen prijs bekend: die tellen niet mee in de bedragen.` : "";
        const achteraf = goed.filter(x => x.na).map(x => x.dag);
        return { ok: true, tekst: "", verwacht, van, tot, dagen: b, dagenMetPrijs: goed.length, zonderPrijs: zonder, dagenMetKwh: met.length, zonderKwh: dagen.filter(x => !(x.s && x.s.n)).map(x => x.dag),
            achteraf, let: let_, saldo: saldo === null ? null : rond(saldo, 2), saldoTekst, delen };
    };
    // Alles voor gisteren, vandaag, week en maand uit de eigen metingen. g(naam) leest een global; C is het geheugen voor afgesloten dagen.
    const lezer = (g, tz, nu, C) => {
        const offset = (ts) => Date.parse(new Date(ts).toLocaleString("sv-SE", { timeZone: tz }).replace(" ", "T") + "Z") - ts;
        const nacht = (ts) => { const m = Date.parse(new Date(ts).toLocaleDateString("en-CA", { timeZone: tz }) + "T00:00:00Z"); return m - offset(m - offset(m)); };
        const sleutel = (ts) => new Date(ts).toLocaleDateString("sv-SE", { timeZone: tz });
        const data = g("stat_data") || {}, dagInfo = g("stat_dagen") || {}, lopend = g("stat_lopend"), vandaag = nacht(nu), aantal = {};
        const tabel = (d) => new Map((g(`stroomprijzen_tabel_${d.slice(8, 10)}-${d.slice(5, 7)}-${d.slice(0, 4)}`) || []).map(r => [Number(r.start_ts), r]));
        const lees = (n) => {
            const van = n ? nacht(vandaag - n * 86400000 + 43200000) : vandaag, d = sleutel(van + 43200000), m = d.slice(0, 7), info = dagInfo[d] || {};
            aantal[m] = aantal[m] ?? Object.keys(data[m] || {}).length;
            const kan = n > 1, merk = [van, aantal[m], info.pn || 0].join("|");   // vandaag en gisteren altijd opnieuw
            if (kan && C[d] && C[d].merk === merk) return C[d].x;
            const tot = nacht(van + 30 * 3600000), P = n <= 1 ? tabel(d) : new Map(), rij = [];
            for (let ts = van; ts < tot; ts += 900000) {
                let r = (data[m] || {})[ts];
                if (!r && lopend && lopend.q === ts) r = lopend.rec.slice(0, 9).concat([null, null, (g("accu_prijs") || {}).prijs ?? null]);
                if (!r) continue;
                const p = P.get(ts);
                if (p && (getal(r[9]) === null || getal(r[10]) === null)) { r = r.slice(0, 12); while (r.length < 12) r.push(null); r[9] = getal(r[9]) ?? getal(p.prijs_inkoop_zonneplan ?? p.prijs_allin_incl_btw); r[10] = getal(r[10]) ?? getal(p.prijs_verkoop_zonneplan ?? p.prijs_allin_incl_btw); }
                rij.push(r);
            }
            const x = { dag: d, s: rij.length ? dag(rij) : null, na: info.pn === 1 };
            if (kan) C[d] = { merk, x };
            return x;
        };
        const lijst = (van, tot) => { const l = []; for (let n = van; n >= tot; n--) l.push(lees(n)); return l; };
        const dagen = { gisteren: [1, 1], vandaag: [0, 0], week: [6, 0], maand: [29, 0] };
        return (naam) => { const [a, b] = dagen[naam]; for (const k of Object.keys(C)) if (Date.parse(k) < nu - 32 * 86400000) delete C[k];
            return periode(naam, lijst(a, b), a ? nacht(vandaag - a * 86400000 + 43200000) : vandaag, b ? vandaag : nacht(vandaag + 30 * 3600000)); };
    };
    // Morgen: verwachte Wh per kwartier vanaf nu [ts, zon, verbruik, accu (+ laden), auto] x de bekende prijs; de prijs in de accu loopt mee
    const morgen = (q, prijzen, dagNaam, van, tot, apStart, kwhStart) => {
        let ap = getal(apStart), inh = Math.max(0, getal(kwhStart) ?? 0);
        const rij = [], heeftAuto = q.some(x => x[0] >= van && x[0] < tot && x[4] > 0);
        q.forEach(([ts, zon, huis, b, ev]) => {
            const auto = ev || 0, verbr = huis + auto;   // de geplande auto (build 74): zon die over is eerst, dan het net
            const P = prijzen.get(ts), ink = P ? getal(P.prijs_inkoop_zonneplan ?? P.prijs_allin_incl_btw) : null, ver = P ? getal(P.prijs_verkoop_zonneplan ?? P.prijs_allin_incl_btw) : null;
            const Pc = Math.min(zon, verbr), Pb = Math.min(zon - Pc, Math.max(0, b)), Bc = Math.min(Math.max(0, -b), verbr - Pc), Gb = Math.max(0, b) - Pb;
            const erbij = (Gb + Pb) / 1000;
            if (erbij > 0) { ap = (inh * (ap ?? ink ?? 0) + Gb / 1000 * (ink ?? 0)) / (inh + erbij); inh += erbij; } else inh = Math.max(0, inh + b / 1000);
            if (ts >= van && ts < tot) rij.push([verbr - Pc - Bc, Gb, Pc, Pb, zon - Pc - Pb, Bc, Math.max(0, -b) - Bc, heeftAuto ? auto : null, null, ink, ver, ap]);
        });
        return periode("morgen", [{ dag: dagNaam, s: rij.length ? dag(rij) : null, na: false }], van, tot);
    };
    return { dag, periode, lezer, morgen, DELEN };
})();
// ---- bedragen: einde ----
