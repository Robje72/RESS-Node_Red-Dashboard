// Verzonnen gegevens van de demo: prijzen, zon, verbruik en de geschiedenis. Alles hangt alleen van de datum af,
// zodat de demo elke keer hetzelfde is.
export const TZ = "Europe/Amsterdam";
export const MIN = 60000, KW = 900000, UUR = 3600000, DAG = 86400000;
export const DEMODAG = "2026-06-17";                       // woensdag, zonnig
export const PLAATS = { adres: "Voorbeeldstraat 1, 3500 AA Utrecht", lat: 52.0907, lng: 5.1214 };
export const PANELEN = { O: { wp: 2000, hoek: 35 }, Z: { wp: 2400, hoek: 35 }, W: { wp: 2000, hoek: 35 } };
export const SLEUTELTS = 1780920000000, DONGLE = "d0".repeat(16);   // lezersleutel en dongle van de demo: verzonnen
export const AUTO = { naam: "Gezinsauto", cap: 60, verlies: 10 };
export const ACCU = { nominaalAh: 314, echtAh: 310, cellen: 16, kwh: 16 };

const fmt = new Intl.DateTimeFormat("sv-SE", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
export const lokaal = (ts) => fmt.format(ts);              // "jjjj-mm-dd uu:mm:ss"
export const dagVan = (ts) => lokaal(ts).slice(0, 10);
export const uurVan = (ts) => { const t = lokaal(ts); return Number(t.slice(11, 13)) + Number(t.slice(14, 16)) / 60 + Number(t.slice(17, 19)) / 3600; };
export const middernacht = (dag) => {
    const u = Date.parse(dag + "T00:00:00Z");
    for (const off of [2, 1]) if (lokaal(u - off * UUR) === dag + " 00:00:00") return u - off * UUR;
    return u - UUR;
};
// Vast "toeval": zelfde invoer geeft altijd hetzelfde getal tussen 0 en 1
export const toeval = (...a) => {
    let h = 2166136261;
    for (const c of a.join("|")) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
    return (h >>> 0) / 4294967296;
};
const lijn = (punten, x) => {
    let j = 0;
    while (j < punten.length - 2 && punten[j + 1][0] <= x) j++;
    const [a, b] = [punten[j], punten[j + 1]];
    return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0])));
};

// ---- Prijzen (kale marktprijs, €/kWh) ----
const ZOMER = [[0, .092], [1.5, .071], [3, .048], [4.5, .055], [6, .098], [7.5, .152], [9, .118], [10.5, .052], [12, .018], [13.5, .006], [15, .021], [16.5, .078], [18, .148], [19.5, .218], [20.75, .246], [22, .171], [24, .098]];
const WINTER = [[0, .081], [1.5, .064], [3, .052], [4.5, .058], [6, .093], [8, .161], [9.5, .139], [12, .104], [14, .101], [16, .142], [17.5, .223], [19, .231], [20.5, .168], [22, .117], [24, .082]];
export const zomerdeel = (dag) => { const d = (Date.parse(dag + "T12:00:00Z") - Date.parse(dag.slice(0, 4) + "-01-01T00:00:00Z")) / DAG; return (1 - Math.cos((d + 10) / 365.25 * 2 * Math.PI)) / 2; };
export const prijsOp = (dag, u) => {
    const z = zomerdeel(dag), eigen = dag === DEMODAG ? 1 : .8 + .45 * toeval("prijs", dag);
    const kwart = ((Math.floor(u * 4) % 4) - 1.5) * (u > 15 && u < 21 ? .0045 : -.0035);
    return (lijn(ZOMER, u) * z + lijn(WINTER, u) * (1 - z)) * eigen + kwart + (toeval("k", dag, Math.floor(u * 4)) - .5) * .004;
};
export const prijsAntwoord = (dag, uur) => {
    const s = middernacht(dag), e = middernacht(dagVan(s + 26 * UUR)), stap = uur ? UUR : KW, base = [];
    for (let t = s; t < e; t += stap) base.push({ start: new Date(t).toISOString(), end: new Date(t + stap).toISOString(), price: { value: prijsOp(dag, (t - s) / UUR).toFixed(5) } });
    return { base };
};

// ---- Zon ----
const rad = Math.PI / 180, AZ = { N: 0, O: 90, Z: 180, W: 270 };
export const zonPos = (ts) => {
    const d = ts / DAG - 10957.5, g = (357.529 + .98560028 * d) * rad, L = (280.459 + .98564736 * d + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * rad;
    const e = 23.439 * rad, ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L));
    const ha = (((18.697374558 + 24.06570982441908 * d) % 24 + 24) % 24 * 15 + PLAATS.lng) * rad - ra, fi = PLAATS.lat * rad;
    return { elev: Math.asin(Math.sin(fi) * Math.sin(dec) + Math.cos(fi) * Math.cos(dec) * Math.cos(ha)),
        az: Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(fi) - Math.tan(dec) * Math.cos(fi)) + Math.PI };
};
export const instraling = (ts, bewolkt = 10) => { const s = Math.sin(zonPos(ts).elev); return s <= .01 ? 0 : 1080 * Math.pow(s, 1.18) * (1 - .0072 * bewolkt); };
export const zonW = (ts, bewolkt = 10) => {
    const ghi = instraling(ts, bewolkt); if (!ghi) return 0;
    const { elev, az } = zonPos(ts), dhi = ghi * Math.min(1, .25 + .75 * bewolkt / 100), dni = elev > 2 * rad ? Math.min((ghi - dhi) / Math.sin(elev), 1000) : 0;
    let w = 0;
    for (const [r, p] of Object.entries(PANELEN)) {
        const h = p.hoek * rad, cosT = Math.sin(elev) * Math.cos(h) + Math.cos(elev) * Math.sin(h) * Math.cos(az - AZ[r] * rad);
        w += (dni * Math.max(0, cosT) + dhi * (1 + Math.cos(h)) / 2 + ghi * .1 * (1 - Math.cos(h))) / 1000 * p.wp * .85;
    }
    return w;
};
export const zonAntwoord = (nu) => {
    const van = Math.floor(nu / UUR) * UUR - 6 * UUR, forecast = [];
    for (let i = 1; i <= 54; i++) { const eind = van + i * UUR; forecast.push({ time: eind / 1000, gr_w: Math.round(instraling(eind - UUR / 2)), tc: 10 }); }
    return { plaatsnaam: [{ plaats: "Utrecht" }], forecast };
};

// ---- Huisverbruik (W, zonder auto) ----
const HUIS = [[0, 210], [5.5, 190], [6.75, 420], [7.5, 780], [8.75, 430], [11, 340], [12.25, 620], [13.25, 360], [16.5, 430], [17.75, 1250], [18.75, 1450], [19.5, 760], [21.5, 640], [23, 360], [24, 215]];
export const huisW = (ts) => {
    const u = uurVan(ts), dag = dagVan(ts), m = Math.floor(ts / MIN);
    let w = lijn(HUIS, u) * (.9 + .2 * toeval("huis", Math.floor(ts / (3 * MIN))));
    if (Math.floor(ts / (20 * MIN)) % 2 === 0) w += 85;                                   // koelkast
    if (u > 6.5 && u < 22.5 && toeval("ketel", dag, Math.floor(m / 4)) > .965) w += 1900;     // waterkoker
    return Math.round(w);
};

// ---- Geschiedenis voor Statistieken en History ----
export function geschiedenis(tot) {
    const laden = {};
    const maanden = {}, dagen = {}, cap = 16, soort = (dag) => toeval("weer", dag);
    let soc = 40, prijsAccu = .16;
    for (let dag = "2025-01-01"; ; dag = dagVan(middernacht(dag) + 30 * UUR)) {
        const s = middernacht(dag); if (s >= tot) break;
        const e = middernacht(dagVan(s + 30 * UUR)), n = Math.round((e - s) / KW), bew = 5 + 90 * Math.pow(soort(dag), 1.15), wkd = new Date(s + 12 * UUR).getUTCDay();
        const p = []; for (let i = 0; i < n; i++) p.push(prijsOp(dag, i / 4));
        const opVolgorde = p.map((x, i) => i).sort((a, b) => p[a] - p[b]);
        const laad = new Set(opVolgorde.slice(0, 12)), ontlaad = new Set(opVolgorde.slice(-9));
        const autoDag = [1, 3, 5].includes(wkd) || toeval("auto", dag) > .8, autoKwh = autoDag ? 12 + 20 * toeval("akwh", dag) : 0;
        const autoQ = new Set(opVolgorde.filter(i => i < 28).slice(0, Math.ceil(autoKwh / 2.7)));
        const m = maanden[dag.slice(0, 7)] = maanden[dag.slice(0, 7)] || {};
        const zonderPrijs = dag === "2026-06-03" || dag === "2026-06-04";   // twee dagen zonder prijzen: bij Maand staat dan over hoeveel dagen de bedragen gaan
        const gepland = s > tot - 21 * DAG, mist = new Set(dag === dagVan(middernacht(DEMODAG) - 12 * UUR) ? [...laad].sort((a, b) => a - b).slice(4, 6) : []), voorspeld = .9 + .16 * toeval("v", dag);
        const koud = 1 + .55 * (1 - zomerdeel(dag)); let zonDag = 0, socMin = 100, socMax = 0;
        for (let i = 0; i < n; i++) {
            const ts = s + i * KW; if (ts >= tot) break;
            const huis = (lijn(HUIS, i / 4) * koud * (.8 + .4 * toeval("h", dag, i)) + 60) / 4, auto = autoQ.has(i) ? 2700 : 0, L = huis + auto;
            const P = zonW(ts + KW / 2, bew) / 4 * (.85 + .3 * toeval("z", dag, i));
            zonDag += P;
            const Pc = Math.min(P, L); let r = L - Pc, z = P - Pc, Gc = 0, Gb = 0, Pb = 0, Bc = 0, Bg = 0;
            const ruimte = (100 - soc) / 100 * cap * 1000 / .95, inhoud = Math.max(0, soc - (ontlaad.has(i) ? 25 : 12)) / 100 * cap * 1000 * .95;
            Pb = Math.min(z, ruimte, 1500); z -= Pb;
            const mis = mist.has(i); if (mis) { z += Pb; Pb = 0; }   // twee laadkwartieren die niet lukten, voor Verloop (build 80)
            if (laad.has(i) && !mis) { Gb = Math.min(1500 - Pb, ruimte - Pb); Gb = Math.max(0, Gb); Gc = r; }
            else { Bc = Math.min(r - Math.min(r, auto), inhoud); Gc = r - Bc; if (ontlaad.has(i)) Bg = Math.min(1500 - Bc, inhoud - Bc); Bg = Math.max(0, Bg); }
            const erbij = (Gb + Pb) * .95 / 1000, af = (Bc + Bg) / .95 / 1000, inkoop = zonderPrijs ? null : +(p[i] * 1.21 + .13085).toFixed(5), verkoop = inkoop;
            if (erbij > .01) { const oud = soc / 100 * cap; prijsAccu = (oud * prijsAccu + Gb / 1000 * (inkoop || .2)) / Math.max(.01, oud + erbij); }
            soc = Math.min(100, Math.max(8, soc + (erbij - af) / cap * 100)); socMin = Math.min(socMin, soc); socMax = Math.max(socMax, soc);
            m[ts] = [Gc, Gb, Pc, Pb, z, Bc, Bg, auto].map(x => Math.round(x * 10) / 10).concat([Math.round(soc * 10) / 10, inkoop, verkoop, Math.round(prijsAccu * 1e5) / 1e5]);
            if (gepland) {   // wat er gepland was (build 80, tools/verloop/oordeel.js)
                const stand = laad.has(i) ? 1 : ontlaad.has(i) ? 2 : 0, accu = mis ? 1500 : Gb + Pb - Bc - Bg, rond = (x) => Math.round(x) / 1000;
                m[ts].push(Math.round(14 + 9 * zomerdeel(dag)), stand, rond(accu * (stand ? .97 + .06 * toeval("pa", dag, i) : 1)), rond(P * voorspeld), rond(huis * (.92 + .14 * toeval("ph", dag, i))), Math.round(mis ? soc + 9 : soc), mis ? 0 : stand, 0);
            }
        }
        const t = 14 + 9 * zomerdeel(dag);
        const d = dagen[dag] = { cel: [+(3.19 + socMin / 1000).toFixed(3), +(3.33 + (socMax > 97 ? .12 : 0)).toFixed(3)], temp: [+(t).toFixed(1), +(t + 4 + 2 * toeval("t", dag)).toFixed(1)], zonV: Math.round(zonDag / 1000 * (.88 + .24 * toeval("v", dag)) * 10) / 10 };
        if (zonderPrijs) d.pn = 0;
        if (autoDag && tot - s < 45 * 86400000) {   // laadgrafiek per 10 seconden (build 75), alleen de laatste weken: ouder staat er per kwartier
            const b = "laden_" + dag.slice(0, 7) + ".jsonl", rij = [...autoQ].sort((a, b) => a - b).filter(i => s + (i + 1) * KW <= tot);
            rij.forEach((i, k) => {
                const krap = k === 2, w = Array.from({ length: 90 }, (_, j) => Math.round((k === 0 && j < 3 ? j * 3600 : krap && j > 20 && j < 45 ? 6900 : 10880) + 60 * toeval("w", dag, i * 100 + j) - 30));
                laden[b] = (laden[b] || "") + JSON.stringify({ d: dag, s: s + rij[0] * KW, t: s + i * KW, w: w.map(x => Math.max(0, x)), a: krap ? [[0, 16], [20, 10], [45, 16]] : [[0, 16]], f: [[0, "l"]], ...(k === rij.length - 1 ? { e: 1 } : {}) }) + "\n";
            });
        }
        if (autoDag) d.auto = [{ start: s + 1 * UUR, stop: s + 5.5 * UUR, autoId: "demo", auto: AUTO.naam, cap: AUTO.cap, van: 35, tot: Math.round(35 + autoKwh * .9 / AUTO.cap * 100), kwh: Math.round(autoKwh * 10) / 10, gevraagd: true }];
    }
    const bestanden = Object.assign({}, laden);
    for (const [k, v] of Object.entries(maanden)) bestanden[k + ".json"] = JSON.stringify(v);
    for (const j of ["2025", "2026"]) bestanden["dagen_" + j + ".json"] = JSON.stringify(Object.fromEntries(Object.entries(dagen).filter(([d]) => d.startsWith(j))));
    return bestanden;
}
// Vier leersessies met metingen per minuut en de maandwaarden. Alles bedacht.
export function accugezondheid(nu) {
    const uit = {}, W = 6000, cap = ACCU.kwh, OCV = [[0, 2.95], [3, 3.1], [8, 3.19], [20, 3.24], [40, 3.28], [60, 3.3], [80, 3.33], [95, 3.35], [98, 3.4], [100, 3.45]];
    const ocv = (s) => { for (let i = 1; i < OCV.length; i++) if (s <= OCV[i][0]) { const [a, b] = [OCV[i - 1], OCV[i]]; return b[1] + (s - b[0]) / (b[0] - a[0]) * (b[1] - a[1]); } return 3.45; };
    const r1 = (x) => Math.round(x * 10) / 10;
    const s = (dagen, ah, g, extra) => {
        const a = middernacht(dagVan(nu - dagen * DAG)) + 9.25 * UUR, p = [], tijden = {}, geen = [0, 0], kwhUit = ah * .0512, kwhIn = kwhUit / .972; let t = a, soc = 82;
        const stap = (f, kw) => {
            const van = t; let n = 0;
            while (kw ? (kw > 0 ? soc < 100 : soc > 0) : n < 30) {
                const k = kw * (kw > 0 && soc > 97 ? Math.max(.12, (100 - soc) / 3) : kw < 0 && soc < 2 ? Math.max(.4, soc / 2) : 1) * (1 + .015 * (toeval("g" + dagen, t) - .5));
                const v = 16 * ocv(soc) + k * .16; p.push([Math.round((t - a) / 1000 + 30), Math.round(v * 100) / 100, r1(k * 1000 / v), Math.round(k * 100) / 100]);
                const vorig = soc; soc = Math.max(0, Math.min(100, soc + k / 60 / (kw > 0 ? kwhIn : kwhUit) * 100)); t += MIN; n++;
                if (f === "helft1" && vorig >= 10 && soc < 10) geen[0] = t; if (f === "helft2" && vorig < 10 && soc >= 10) geen[1] = t;
            }
            tijden[f] = [van, t];
        };
        stap("naarstart", W * .95 / 1000); stap("rust1", 0); stap("helft1", -W / .95 / 1000); stap("rust2", 0); stap("helft2", W * .95 / 1000);
        uit[`ess_accu_leersessie_${a}.json`] = JSON.stringify({ id: a, a, bron: "omvormers", p });
        return Object.assign({ ts: t, id: a, soort: "vol", keuze: "snel", goed: true, ah, ahIn: ah + 2, verschil: .7, kwhUit: r1(kwhUit), kwhIn: r1(kwhIn), acUit: r1(kwhUit * .952), acIn: r1(kwhIn / .952), dcUit: r1(kwhUit * 1.002), dcIn: r1(kwhIn * 1.007), rendAccu: 97.2, rendDc: 96.7, rendTotaal: 88.1,
            volKwh: r1(kwhUit * .965), temp: 19, leegV: 3, celLeeg: { pakket: null, cel: 7 }, celVol: { pakket: null, cel: 3 }, w: W, duurUur: r1((t - a) / UUR), opm: [], gezondheid: g, tijden, geen,
            stap: { naarstart: [r1(kwhIn * .18), .91], helft1: [r1(kwhUit), -4.05], helft2: [r1(kwhIn), 3.98] }, log: true }, extra);
    };
    const oud = s(230, 299, null, { goed: false, verschil: 4.2 });
    const sessies = [s(520, 312, 100, { isReferentie: true }), s(335, 308.5, 98.9), oud, s(152, 304.6, 97.6)];
    const maanden = {};
    for (let i = 6; i >= 1; i--) { const m = dagVan(nu - i * 30.4 * DAG).slice(0, 7); maanden[m] = { af: true, totaal: +(87 + 1.6 * toeval("r", m)).toFixed(1), accu: +(94 + toeval("a", m)).toFixed(1), rustWh: 9000, mOhm: +(7.6 + .5 * (6 - i) / 6 + .3 * toeval("o", m)).toFixed(1), temp: 17 + (6 - i), sprongen: 40, klas: Object.fromEntries([["2", 40, .9, .89], ["4", 60, .945, .94], ["6", 120, .95, .94], ["10", 90, .94, .925]].map(([k, kwh, l, o], n) => { const d = .006 * toeval("omv" + n, m) - .003;
        return [k, [kwh * 1000, Math.round(kwh * 1000 * (l + d)), Math.round(kwh * 1000 * (l + d) * .97 * (o - d)), Math.round(kwh * 1000 * (l + d) * .97)]]; })) }; }
    uit["ess_accu_gezondheid_a.json"] = JSON.stringify({ versie: 1, ts: nu, gezondheid: { versie: 2, instellingen: { w: null, leegV: 3, herinnerMnd: 12 }, referentie: { ts: sessies[0].ts, ah: 312, leegV: 3, temp: 19, w: W }, sessies, maanden }, sessie: null });
    return uit;
}
export const instellingen = () => JSON.stringify({
    versie: 1, opgeslagenOp: "2026-06-16T18:00:00.000Z",
    victron_blok_instellingen: { espGekoppeld: [{ id: "altherma-demo01", naam: "Warmtepomp", sinds: SLEUTELTS }, { id: "ventilatie-demo01", naam: "Ventilatie", sinds: SLEUTELTS }], ladenMinSocPct: 10, ladenDagStart: "06:00", ladenDagAcSetpointW: 6000, ontlaadDagAcSetpointW: -6000, ladenNachtStart: "21:00", ladenNachtAcSetpointW: 5000, ontlaadNachtAcSetpointW: -5000,
        ontladenMinSocPct: 20, wachtMinSocPct: 10, wachtAcSetpointW: -50, handmatigOverrideDuurMin: 60, gxPlafondDvccA: -1, gxPlafondOmvormerW: -1, rendementPct: 88, rendementGemetenPct: 88, omvormerRendement: .966, accuCapaciteitKwh: ACCU.kwh, aansluitlimietNetKw: 17.25, balansAan: true, balansDag: 6, balansMaxDagen: 14 },
    cyclus_instellingen: { accuKostenPerKwh: .03, minCyclusVerschil: .05, wisselVoordeel: .02 },
    // De demo speelt op een dag in juni 2026: de tarieven van 2026, met teruggave van energiebelasting. De standaard van RESS zelf is 2027 (build 73).
    tarief_instellingen: { formulaInkoop: "p*1.21+0.02+0.11085", formulaVerkoop: "p*1.21+0.02+0.11085", formulaVerkoopZonnebonus: "(p*1.21+0.02)*1.10+0.11085", zonnebonusActief: true, zonnebonusMaxKwh: 7500 },
    locatie_instellingen: Object.assign({ timeZone: TZ }, PLAATS), vrm_instellingen: { siteId: "123456", token: "demo" }, prijsbron_instellingen: {},
    api_instellingen: { zon: { aan: true, key: "demo", richtingen: Object.assign({ N: { aan: false, wp: 0, hoek: 35 }, P: { aan: false, wp: 0, hoek: 0 } }, Object.fromEntries(Object.entries(PANELEN).map(([k, p]) => [k, { aan: true, wp: p.wp, hoek: p.hoek }]))) } },
    stat_instellingen: {}, ev_instellingen: { autos: [{ id: "demo", naam: AUTO.naam, cap: AUTO.cap, verlies: AUTO.verlies, n: 4, dongle: DONGLE, dongleVan: SLEUTELTS }], gekozen: "demo", keuze: "10", doel: 80, klaar: "07:30", aanvang: 35, sessies: [] },
});

// Wat RESS over een herstart bewaart (build 74): de accu was afgelopen zaterdag echt vol
export const geheugen = (nu) => { const vol = middernacht("2026-06-13") + 14.2 * 3600000; return JSON.stringify({ v: 1, ts: nu, balans: { laatsteVol: vol, vol: { v: 57, mV: 6, min: 30 } } }); };
