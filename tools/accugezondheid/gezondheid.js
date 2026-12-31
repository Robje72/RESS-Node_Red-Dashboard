// 9.0 Accugezondheid: doorlopend meten (stuurt niets) en de leersessie (één volledige cyclus: eerst vol, dan leeg en weer vol).
// Ontladen op het testvermogen (standaard Ontladen dag max), laden op het maximum van dat moment (Laden dag max of Laden nacht max).
// Bron: tools/accugezondheid/gezondheid.js; na een wijziging python3 tools/accugezondheid/bouw.py draaien.
// Ingang: topic "tick" (elke 5 s), "laad" (bestanden gelezen, payload = lijst teksten), "log" (meetbestand van één leersessie gelezen)
// of payload.actie van de pagina. Een opdracht van de app (msg.app, gecontroleerd in 6.0) krijgt altijd een antwoord met reden (build 68).
// Uitgangen: 1 pagina, 2 bestand schrijven, 3 direct uitsturen (2.0), 4 instellingen bewaren (2.0), 5 meetbestand lezen, 6 meetbestand wissen, 7 naar de app (6.0).
// Globals:
//   accu_gezondheid          instellingen, referentie, sessies en maandwaarden (bestand ess_accu_gezondheid_a/b.json, om en om geschreven)
//   accu_leersessie          de geplande of lopende sessie
//   accu_leersessie_sturing  opdracht voor 2.0 (Bepaal Victron Setpoint). Ouder dan 60 s telt niet: valt deze flow stil, dan
//                            gaat 2.0 vanzelf verder met de gewone planning.
//   accu_leersessie_plan     de kwartieren van de sessie voor de doorlopende planning (2.0)
//   accu_leersessie_log      metingen per minuut van de lopende sessie (bestand ess_accu_leersessie_<id>.json, de laatste 10 blijven bewaard)
//   omvormer_meting          spanning, stroom en vermogen zoals de omvormers ze zelf meten (Omvormers bewaren, b9a0000000000014)
const DIR = "/data/home/nodered/.node-red/";
const nu = Date.now();
const MIN = 60000, UUR = 3600000, KW = 900000;
const uit = [null, null, null, null, null, null, null];
const getal = (x, fb = null) => (x !== null && x !== undefined && x !== "" && Number.isFinite(Number(x))) ? Number(x) : fb;
const TZ = (global.get("tarief_instellingen") || {}).timeZone || global.get("ess_tijdzone") || "Europe/Amsterdam";
let taal = global.get("ui_taal") || "nl", LOC = "nl-NL", map = {};
const zetTaal = (t) => { taal = t; map = (global.get("ui_vertalingen") || {})[t] || {}; LOC = { nl: "nl-NL", en: "en-GB", de: "de-DE", fr: "fr-FR", es: "es-ES" }[t] || "nl-NL"; };
zetTaal(taal);
const inNl = (f) => { const t = taal; zetTaal("nl"); try { return f(); } finally { zetTaal(t); } };   // de app krijgt altijd Nederlands
const tr = (s, v) => { let t = taal === "nl" ? s : (map[s] || s); Object.entries(v || {}).forEach(([k, w]) => { t = t.split("{" + k + "}").join(w); }); return t; };
// Opmakers voor getallen en tijden één keer maken en bewaren: elke 5 s nieuwe maken kostte het meeste rekenwerk
let opmaak = context.get("opmaak");
if (!opmaak || !(opmaak.jmd instanceof Intl.DateTimeFormat) || opmaak.tz !== TZ) {
    opmaak = { tz: TZ, getal: {}, hm: new Intl.DateTimeFormat("nl-NL", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }), jmd: new Intl.DateTimeFormat("sv-SE", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }) };
    context.set("opmaak", opmaak);
}
const nl = (x, d) => (opmaak.getal[d] || (opmaak.getal[d] = new Intl.NumberFormat("nl-NL", { minimumFractionDigits: d, maximumFractionDigits: d }))).format(Number(x));
const jmd = (ts) => Number.isFinite(+ts) ? opmaak.jmd.format(new Date(ts)) : "-";
const hm = (ts) => Number.isFinite(+ts) ? opmaak.hm.format(new Date(ts)) : "-";
const dagHm = (ts) => new Date(ts).toLocaleDateString(LOC, { timeZone: TZ, weekday: "short", day: "2-digit", month: "2-digit" }) + " " + hm(ts);
const datum = (ts) => { const [j, m, d] = jmd(ts).split("-"); return `${d}-${m}-${j}`; };
const maandVan = (ts) => jmd(ts).slice(0, 7);
const maandNaam = (m) => new Date(m + "-15T12:00:00Z").toLocaleDateString(LOC, { month: "long", year: "numeric" });
const meld = (niveau, tekst) => {
    const lijst = global.get("ess_meldingen") || [];
    if (lijst[0] && lijst[0].tekst === tekst && nu - lijst[0].ts < 600000) return;
    lijst.unshift({ ts: nu, bron: "Accugezondheid", niveau, tekst });
    global.set("ess_meldingen", lijst.slice(0, 50));
};

// ---- Bestand ----
const STD = { w: null, leegV: 3.0, herinnerMnd: 12 };   // w null: het vermogen van de eerste meting, anders Ontladen dag max
const leeg = () => ({ versie: 2, instellingen: Object.assign({}, STD), referentie: null, sessies: [], maanden: {} });
const logBestand = (id) => `${DIR}ess_accu_leersessie_${id}.json`;
if (msg.topic === "laad") {
    // Twee bestanden, om en om geschreven: valt de stroom weg tijdens het schrijven, dan is het andere nog goed. De nieuwste leesbare telt.
    let best = null, kapot = 0;
    (msg.payload || []).forEach((t, i) => {
        if (!t) return;
        try { const o = JSON.parse(t); if (o && o.gezondheid && (!best || o.ts > best.o.ts)) best = { o, i }; } catch (e) { kapot++; }
    });
    if (best) {
        global.set("accu_gezondheid", Object.assign(leeg(), best.o.gezondheid, { instellingen: Object.assign({}, STD, best.o.gezondheid.instellingen) }));
        // Tot en met build 66 stond het testvermogen standaard op 5 kW. Nooit gemeten: dan geldt voortaan de nieuwe standaard.
        const g = global.get("accu_gezondheid");
        if (!(best.o.gezondheid.versie >= 2)) {
            if (!g.referentie && g.instellingen.w === 5000) g.instellingen.w = null;
            const eerste = (g.sessies || []).find(x => x.isReferentie);
            if (g.referentie && !g.referentie.w && eerste) g.referentie.w = eerste.w;
            g.versie = 2;
        }
        if (best.o.sessie) {
            global.set("accu_leersessie", best.o.sessie);
            if (best.o.sessie.status === "loopt") uit[4] = { topic: "log", doel: "verder", id: best.o.sessie.id, filename: logBestand(best.o.sessie.id) };
        }
        context.set("volgende", 1 - best.i);
    } else if (kapot) {
        meld("fout", "Bestand met de accugezondheid is onleesbaar; er wordt niets overschreven");
        context.set("geblokkeerd", true);
    }
    if (kapot && best) meld("waarschuwing", "Eén bestand met de accugezondheid was onleesbaar; het andere is gebruikt");
    context.set("geladen", true);
    node.status({ fill: best ? "green" : "grey", shape: "dot", text: best ? `gelezen (${(best.o.gezondheid.sessies || []).length} sessies)` : "nog geen bestand" });
    return uit;
}
if (!context.get("geladen")) return null;
if (msg.topic === "log" && msg.doel === "verder") {
    // Na een herstart: de metingen van de lopende sessie weer oppakken, met wat er intussen bij kwam
    let o = null; try { o = JSON.parse(msg.payload); } catch (e) { /* nog geen bestand: opnieuw beginnen */ }
    const lopend = global.get("accu_leersessie_log");
    if (o && o.id === msg.id && Array.isArray(o.p)) {
        const na = lopend && lopend.id === o.id ? lopend.p.filter(x => !o.p.length || x[0] > o.p[o.p.length - 1][0]) : [];
        global.set("accu_leersessie_log", Object.assign(o, { p: o.p.concat(na) }));
    }
    return null;
}
const G = global.get("accu_gezondheid") || leeg();
let S = global.get("accu_leersessie") || null;
const bewaar = () => {
    global.set("accu_gezondheid", G); global.set("accu_leersessie", S);
    if (context.get("geblokkeerd")) return;
    const i = context.get("volgende") || 0;
    context.set("volgende", 1 - i); context.set("bewaard", nu);
    uit[1] = { filename: `${DIR}ess_accu_gezondheid_${i ? "b" : "a"}.json`, payload: JSON.stringify({ versie: 1, ts: nu, gezondheid: G, sessie: S }) };
};

// ---- Meetwaarden ----
let vi = global.get("victron_blok_instellingen") || {};
const jk = global.get("jk_bms") || {};
const jkVers = nu - getal(jk.gezien, 0) < 5 * MIN && nu - getal(jk.ts, 0) < MIN;
const V = getal(jk.spanning), I = getal(jk.stroom);
const celMin = jk.cel ? getal(jk.cel[0]) : null;
const live = global.get("accu_omvormer_live") || {};
const lv = (k) => live[k] && live[k].v !== null && nu - live[k].ts < 2 * MIN ? Number(live[k].v) : null;
const tMin = jk.temp ? getal(jk.temp[0]) : lv("temperatuur");
const socTs = getal(global.get("battery_soc_ts"), 0);
const soc = nu - socTs < 2 * MIN ? getal(global.get("battery_soc")) : null;
const cvl = getal(jk.cvlBulk);
const alarmen = Array.isArray(jk.alarmen) ? jk.alarmen : [];
// Bij bijna leeg horen deze alarmen erbij: dan is de accu leeg, geen storing
const LEEG_ALARM = ["LowSoc", "LowVoltage", "LowCellVoltage"];
const alarmEcht = alarmen.filter(a => a.s >= 2 && !LEEG_ALARM.includes(a.k));
const alarmLeeg = alarmen.some(a => a.s >= 2 && a.k !== "LowSoc" && LEEG_ALARM.includes(a.k));
// Wisselstroomkant van de omvormers (+ = in de accu): net + AC-zon - huisverbruik
const fasen = ["netL1", "netL2", "netL3"].map(lv).filter(v => v !== null);
const huis = global.get("huisverbruik_ac"), pv = global.get("pv_vermogen") || {};
const pvVers = nu - getal(pv.ts, 0) < 2 * MIN;
const pvDc = pvVers ? getal(pv.dc, 0) : 0;
const acW = fasen.length && huis && nu - huis.ts < 2 * MIN ? fasen.reduce((a, b) => a + b, 0) + (pvVers ? getal(pv.ac, 0) : 0) - huis.w : null;
const dcW = lv("omvormerW");
// Zoals de omvormers het zelf meten (vebus): spanning en stroom aan de accukant, vermogen aan de netkant (+ = in de accu)
const om = global.get("omvormer_meting") || {};
const omVers = nu - getal(om.ts, 0) < 2 * MIN && getal(om.v) !== null && getal(om.a) !== null;
const omAc = omVers && getal(om.ac) !== null && nu - getal(om.acTs, 0) < 2 * MIN ? Number(om.ac) : null;
const accuW = V !== null && I !== null && jkVers ? V * I : null;
let capNom = getal(vi.accuCapaciteitKwh, 32) || 32;
const laatsteGoed = [...G.sessies].reverse().find(s => s.goed) || null;
const capKwh = laatsteGoed ? laatsteGoed.kwhUit : (getal(jk.nominaalAh) ? jk.nominaalAh * 51.2 / 1000 : capNom);

// ---- Doorlopend meten: rendement en inwendige weerstand per maand (stuurt niets) ----
if (msg.topic === "tick") {
    const m = maandVan(nu);
    const M = G.maanden[m] = G.maanden[m] || { in: 0, uit: 0, dcIn: 0, dcUit: 0, accuIn: 0, accuUit: 0, rust: 0, soc0: null, soc1: null, r: [], t: [], klas: {} };
    const vorige = context.get("vorigeTick") || 0, dt = nu - vorige;
    context.set("vorigeTick", nu);
    if (soc !== null) { if (M.soc0 === null) M.soc0 = soc; M.soc1 = soc; }
    // Rendement: alleen als alles vers is en er geen zon via de MPPT op de accu staat
    if (dt > 0 && dt <= 15000 && accuW !== null && acW !== null && dcW !== null && pvDc < 50) {
        const wh = (w) => w * dt / UUR;
        if (Math.abs(accuW) > 100 && Math.sign(acW) === Math.sign(accuW)) {
            const k = Math.abs(accuW) < 2000 ? "2" : Math.abs(accuW) < 4000 ? "4" : Math.abs(accuW) < 6000 ? "6" : Math.abs(accuW) < 10000 ? "10" : "hoger";
            const kl = M.klas[k] = M.klas[k] || [0, 0, 0, 0];   // ac in, accu in, ac uit, accu uit (Wh)
            if (accuW > 0) { M.in += wh(acW); M.dcIn += wh(Math.max(0, dcW)); M.accuIn += wh(accuW); kl[0] += wh(acW); kl[1] += wh(accuW); }
            else { M.uit -= wh(acW); M.dcUit -= wh(Math.min(0, dcW)); M.accuUit -= wh(accuW); kl[2] -= wh(acW); kl[3] -= wh(accuW); }
        } else if (Math.abs(accuW) <= 100) M.rust += wh(Math.max(0, acW));
    }
    // Inwendige weerstand: spanningssprong / stroomsprong bij minstens 40 A verschil, 30 tot 80% SoC. Twee metingen ervoor en erna
    // (de middelste valt in de sprong), die onderling hooguit 5 A verschillen.
    if (jkVers && V !== null && I !== null) {
        const b = (context.get("sprong") || []).filter(x => nu - x[0] < 40000);
        b.push([nu, V, I]);
        while (b.length > 5) b.shift();
        if (b.length === 5 && soc !== null && soc >= 30 && soc <= 80 && Math.abs(b[0][2] - b[1][2]) < 5 && Math.abs(b[3][2] - b[4][2]) < 5) {
            const di = (b[3][2] + b[4][2] - b[0][2] - b[1][2]) / 2, dv = (b[3][1] + b[4][1] - b[0][1] - b[1][1]) / 2;
            const r = Math.abs(di) >= 40 ? dv / di * 1000 : null;
            if (r !== null && r > 0.5 && r < 50) {
                M.r.push(Math.round(r * 100) / 100); if (tMin !== null) M.t.push(Math.round(tMin));
                M.r = M.r.slice(-200); M.t = M.t.slice(-200);
                b.length = 0;
            }
        }
        context.set("sprong", b);
    }
    // Afgeronde maanden: alleen de uitkomst bewaren
    Object.keys(G.maanden).filter(k => k !== m && G.maanden[k].r).forEach(k => { G.maanden[k] = Object.assign({ af: true }, maandUitkomst(G.maanden[k]), { klas: G.maanden[k].klas }); });
    global.set("accu_gezondheid", G);
}
function mediaan(a) { if (!a || !a.length) return null; const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; }
function maandUitkomst(M) {
    if (M.af) return M;
    // Inhoud die aan het eind van de maand meer (of minder) in de accu zit, telt niet als verlies
    const extra = M.soc0 !== null && M.soc1 !== null ? (M.soc1 - M.soc0) / 100 * capKwh * 1000 : 0;
    const rend = (i, u) => i - extra > 20000 ? Math.round(u / (i - extra) * 1000) / 10 : null;   // pas vanaf 20 kWh geladen
    const ok = (x) => x !== null && x > 50 && x <= 100 ? x : null;
    return { totaal: ok(rend(M.in, M.uit)), accu: ok(rend(M.accuIn, M.accuUit)), rustWh: Math.round(M.rust), mOhm: M.r.length >= 5 ? Math.round(mediaan(M.r) * 10) / 10 : null, temp: M.t.length ? mediaan(M.t) : null, sprongen: M.r.length };
}

// ---- Vermogens ----
const plafond = (x) => { const v = getal(x); return v !== null && v >= 0 ? v : Infinity; };   // -1 = geen limiet
const aansluitW = Math.min(100, Math.max(1, getal(vi.aansluitlimietNetKw, 13.75))) * 1000;
const grensO = Math.min(aansluitW, plafond(vi.gxPlafondOmvormerW), plafond(vi.gxMaxTerugleveringW) || Infinity);
const maxO = Math.max(1000, Math.min(Math.abs(getal(vi.ontlaadDagAcSetpointW, 5000)) || 5000, grensO));
// Testvermogen (W, netkant): eigen instelling, anders dat van de eerste meting, anders Ontladen dag max
const testW = () => Math.round(Math.min(getal(G.instellingen.w) ?? (G.referentie ? getal(G.referentie.w) : null) ?? maxO, grensO));
const minuutVan = (s, fb) => { const p = String(s || "").replace(".", ":").split(":"); return p[0] === "" ? fb : ((Number(p[0]) || 0) % 24) * 60 + (Number(p[1]) || 0); };
const dagS = minuutVan(vi.ladenDagStart, 360), nachtS = minuutVan(vi.ladenNachtStart, 1260) || 1440;
const minNu = (() => { const [u, m] = hm(nu).split(":").map(Number); return u * 60 + m; })();
const isDag = (ts) => { const m = (((minNu + Math.floor((ts - nu) / MIN)) % 1440) + 1440) % 1440; return dagS <= nachtS ? m >= dagS && m < nachtS : m >= dagS || m < nachtS; };
const laadSetW = (ts) => Math.abs(getal(isDag(ts) ? vi.ladenDagAcSetpointW : vi.ladenNachtAcSetpointW, 5000));
const ETA = 0.95;   // omvormer, per richting (alleen voor de schattingen)
const huisW = huis && nu - huis.ts < 2 * MIN ? huis.w : 500;
// Verwacht vermogen aan de accukant (kW)
const laadKw = (ts) => Math.max(0.5, Math.min(laadSetW(ts), plafond(vi.gxPlafondDvccA) * 52, plafond(vi.gxPlafondLaadW), Math.max(500, aansluitW - huisW) * ETA) / 1000);
const ontKw = () => (S && S.w ? S.w : testW()) / 1000 / ETA;

// ---- Prijzen ----
const prijzen = new Map();
const leesPrijzen = () => {
    if (prijzen.size) return;
    [-1, 0, 1].forEach(d => (global.get("stroomprijzen_tabel_" + datum(nu + d * 24 * UUR)) || []).forEach(r => {
        const ts = getal(r.start_ts), i = getal(r.prijs_inkoop_zonneplan ?? r.prijs_allin_incl_btw), u = getal(r.prijs_verkoop_zonneplan ?? r.prijs_allin_incl_btw);
        if (ts && i !== null && u !== null) prijzen.set(ts, [i, u]);
    }));
};
// [inkoop, verkoop, voorlopig]. Nog niet bekend: voorlopig de prijs van dezelfde tijd een dag (of twee) eerder.
const prijsOp = (ts) => {
    leesPrijzen();
    const q = Math.floor(ts / KW) * KW, p = prijzen.get(q); if (p) return [p[0], p[1], false];
    const v = prijzen.get(q - 24 * UUR) || prijzen.get(q - 48 * UUR); return v ? [v[0], v[1], true] : null;
};
const socOp = (ts) => { const k = ((global.get("planning_doorlopend") || {}).kwartieren || []).find(x => x.ts <= ts && ts < x.ts + KW); return k && getal(k.socVoor) !== null ? Number(k.socVoor) : (soc ?? 50); };
const minRes = Math.max(0, Math.min(50, getal(vi.wachtMinSocPct, 10)));   // hieronder: geen reserve bij stroomuitval

// ---- Schatting van één stap: een aantal kWh laden of ontladen vanaf een tijdstip, in stukjes van hooguit 5 minuten ----
// Het laatste stuk naar vol gaat langzamer: 0,4 uur met aflopend vermogen. Kosten: + is betalen, - is ontvangen.
const LAATSTE = 0.4;
const loop = (start, kwh, laden) => {
    const r = { van: start, eind: start, kwh, eur: 0, vl: false, pt: [] };
    let t = start, over = Math.max(0, kwh), staart = null;
    for (let n = 0; over > 0.005 && n < 1500; n++) {
        let kw = laden ? laadKw(t) : ontKw(), tot = (Math.floor(t / (5 * MIN)) + 1) * 5 * MIN;
        if (laden && !staart && over <= kw * LAATSTE * 0.5 + 1e-6) staart = { t, kwh: over };
        if (staart) {
            tot = Math.min(tot, staart.t + LAATSTE * UUR);
            const f = (x) => (x - staart.t) / (LAATSTE * UUR);
            kw = 2 * staart.kwh / LAATSTE * (1 - (f(t) + f(tot)) / 2);
        } else tot = Math.min(tot, t + Math.max(1000, (over - (laden ? kw * LAATSTE * 0.5 : 0)) / kw * UUR));
        const e = Math.min(over, kw * (tot - t) / UUR), p = prijsOp(t);
        if (!p) r.eur = null; else { if (p[2]) r.vl = true; if (r.eur !== null) r.eur += laden ? e / ETA * p[0] : -e * ETA * p[1]; }
        r.pt.push([t, tot, laden ? kw : -kw, e]); over -= e; t = tot;
        if (staart && t >= staart.t + LAATSTE * UUR - 1000) break;
    }
    r.eind = t; return r;
};
// Tijdstip waarop een stap een aantal kWh gedaan heeft
const bij = (l, kwh) => { let s = 0; for (const [a, b, , e] of l.pt) { if (s + e >= kwh) return a + (b - a) * (kwh - s) / (e || 1); s += e; } return l.eind; };
// Hele sessie vanaf een tijdstip: eerst vol, rust, ontladen, rust, weer laden. Zonder w1/w2 alleen de verplichte rust van 30 minuten.
const RUST = 30 * MIN;
const maakPlan = (start, s0, w1, w2) => {
    const A1 = loop(start, Math.max(0, 100 - s0) / 100 * capKwh, true), b = Math.max(A1.eind + RUST, w1 || 0);
    const O1 = loop(b, capKwh, false), d = Math.max(O1.eind + RUST, w2 || 0), L1 = loop(d, capKwh, true);
    const eur = [A1.eur, O1.eur, L1.eur];
    return { start, s0, naarstart: [start, A1.eind], rust1: [A1.eind, b], helft1: [b, O1.eind], rust2: [O1.eind, d], helft2: [d, L1.eind], eind: L1.eind, loops: { naarstart: A1, helft1: O1, helft2: L1 },
        kosten: eur.includes(null) ? null : eur[0] + eur[1] + eur[2], vl: A1.vl || O1.vl || L1.vl, geen: [bij(O1, (100 - minRes) / 100 * capKwh), bij(L1, minRes / 100 * capKwh)] };
};
// Ontladen hoort klaar te zijn vóór de nachtmodus, als daar een lager maximum geldt
const nachtO = Math.abs(getal(vi.ontlaadNachtAcSetpointW, 0));
const overdag = (van, tot) => nachtO >= testW() * 0.99 || (isDag(van) && isDag(tot - MIN) && tot - van < 24 * UUR && isDag((van + tot) / 2));
const autoIn = (van, tot) => { const ep = global.get("ev_plan") || {}; const t = global.get("ev_timer");
    return !!((ep.actief && (ep.kwartieren || []).some(k => k.ts + KW > van && k.ts < tot)) || (t && t.aan && t.tot > van && t.van < tot)); };   // ook de laadtimer van de app (build 69)
// Laadt de auto nu, via welke weg dan ook (slim, timer, knop op de laadpaal)?
const autoLaadt = () => { const e = global.get("ev_laadpaal"); return !!global.get("ev_sessie") || !!(e && nu - Number(e.ts) < 600000 && (Number(e.status) === 2 || Number(e.w) > 500)); };
// Goedkoopste begin van een stap binnen een venster; uitkomsten per kwartier onthouden, want dezelfde kwartieren komen vaak terug
const stukken = { l: new Map(), o: new Map() };
const stuk = (ts, laden) => { const m = laden ? stukken.l : stukken.o; if (!m.has(ts)) { const l = loop(ts, capKwh, laden); m.set(ts, { eind: l.eind, eur: l.eur }); } return m.get(ts); };
const opKw = (ts) => Math.ceil(ts / KW) * KW;
const WACHT_VOL = 12 * UUR, WACHT_LEEG = 4 * UUR;
const besteLaad = (leegTs, vanaf) => {
    let best = null;
    for (let x = opKw(Math.max(leegTs + RUST, vanaf || 0)); x <= leegTs + WACHT_LEEG; x += KW) { const e = stuk(x, true); if (e.eur !== null && (!best || e.eur < best.eur - 0.005)) best = { d: x, eur: e.eur, eind: e.eind }; }
    return best;
};
const besteOntlaad = (volTs, vanaf) => {
    let best = null;
    for (const streng of [true, false]) {
        for (let x = opKw(Math.max(volTs + RUST, vanaf || 0)); x <= volTs + WACHT_VOL; x += KW) {
            const e = stuk(x, false); if (e.eur === null || (streng && !overdag(x, e.eind))) continue;
            const l = besteLaad(e.eind); if (l && (!best || e.eur + l.eur < best.eur - 0.005)) best = { b: x, d: l.d, eur: e.eur + l.eur, eind: l.eind };
        }
        if (best) break;
    }
    return best;
};
// Beste moment voor een keuze. snel: alle stappen direct na elkaar, eerst de kortste tijd zonder reserve en daarbinnen het goedkoopst.
// voor: de goedkoopste uren, met hooguit 12 uur wachten op vol en 4 uur op leeg.
const besteMoment = (keuze) => {
    let best = null;
    for (const streng of [true, false]) {
        for (let t = opKw(nu + 5 * MIN); t < nu + 24 * UUR; t += KW) {
            const s0 = socOp(t);
            if (keuze === "voor") {
                const a = loop(t, Math.max(0, 100 - s0) / 100 * capKwh, true), o = a.eur === null ? null : besteOntlaad(a.eind);
                if (!o || autoIn(t, o.eind) || (streng && !overdag(o.b, stuk(o.b, false).eind))) continue;
                if (!best || a.eur + o.eur < best.eur - 0.005) best = { eur: a.eur + o.eur, t, s0, b: o.b, d: o.d };
            } else {
                const p = maakPlan(t, s0); if (p.kosten === null || autoIn(t, p.eind) || (streng && !overdag(...p.helft1))) continue;
                const g = Math.round((p.geen[1] - p.geen[0]) / MIN / 3);
                if (!best || g < best.g || (g === best.g && p.kosten < best.eur - 0.005)) best = { g, eur: p.kosten, t, s0 };
            }
        }
        if (best) break;
    }
    return best ? maakPlan(best.t, best.s0, best.b, best.d) : null;
};

// ---- Voorwaarden ----
const bezwaren = (start, eind) => {
    const f = [];
    if (global.get("ess_ingeschakeld") !== false) f.push("Dynamic ESS staat aan");
    if ((global.get("handmatige_override") || {}).actief) f.push("Er loopt een handmatige stand");
    if (soc === null) f.push("De SoC is onbekend");
    if (!jkVers || V === null || I === null || celMin === null) f.push("Geen verse gegevens van de JK-BMS");
    if (!(cvl > 0)) f.push("De laadspanning (CVL) van de JK-BMS is nog onbekend");
    if (alarmen.some(a => a.s >= 2)) f.push("De BMS geeft een alarm");
    if (tMin === null) f.push("De celtemperatuur is onbekend");
    else if (tMin < 10) f.push("De cellen zijn kouder dan 10 °C");
    if (getal(vi.gxPlafondDvccA) === null || getal(vi.gxPlafondOmvormerW) === null) f.push("De GX-limieten zijn nog niet gelezen");
    if ((!start || start < nu + KW) && autoLaadt()) f.push("De auto laadt");
    if (start && autoIn(start, eind)) f.push("Er is een laadsessie van de auto gepland in die uren");
    return f;
};

// ---- Leersessie: stappen ----
const RICHTING = (s) => ({ naarstart: 1, rust1: 0, helft1: -1, rust2: 0, helft2: 1 }[s.fase]);
const FASEN = ["naarstart", "rust1", "helft1", "rust2", "helft2"];
const VOLGENDE = { naarstart: "rust1", rust1: "helft1", helft1: "rust2", rust2: "helft2", helft2: null };
// ah en kwh: JK-BMS; dc: accukant omvormers; ac: netkant; pv: zon via de MPPT erbij; eur: + betaald, - ontvangen; vol: kWh op vol vermogen
const nieuweMeting = () => ({ ah: 0, kwh: 0, ac: 0, acMs: 0, dc: 0, dcMs: 0, pv: 0, eur: 0, eurMs: 0, ms: 0, tSom: 0, tN: 0, piek: 0, vol: 0, volKlaar: false });
const zetFase = (f) => {
    S.tijden[S.fase] = [S.faseStart, nu]; S.fase = f; S.faseStart = nu; S.laatst = null; S.sinds = {};
    if (RICHTING(S) !== 0) S.meet[f] = nieuweMeting(); else kiesWacht();
    uit[2] = { payload: "leersessie", topic: "leersessie" }; bewaar(); bewaarLog();
};
// Voordeligste: in de rust het goedkoopste vervolg kiezen; opnieuw als er nieuwe prijzen zijn
const kiesWacht = () => {
    if (S.keuze !== "voor") return;
    leesPrijzen(); S.nPrijs = prijzen.size;
    if (S.fase === "rust1") { const o = besteOntlaad(S.faseStart, nu); if (o) { S.wacht1 = o.b; S.wacht2 = o.d; } }
    if (S.fase === "rust2") { const l = besteLaad(S.faseStart, nu); if (l) S.wacht2 = l.d; }
};
// Metingen per minuut van de omvormers, voor de grafiek: [seconden na de start, V, A, kW]
const logNu = () => { const l = global.get("accu_leersessie_log"); return l && S && l.id === S.id ? l : null; };
const bewaarLog = () => { const l = logNu(); if (!l || context.get("geblokkeerd")) return; context.set("logBewaard", nu); logUit.push({ filename: logBestand(l.id), payload: JSON.stringify(l) }); };
const logUit = [];
const logMeting = () => {
    let l = logNu(); if (!l) { l = { id: S.id, a: S.id, bron: omVers ? "omvormers" : "bms", p: [] }; global.set("accu_leersessie_log", l); }
    const v = omVers ? Number(om.v) : V, a = omVers ? Number(om.a) : I, w = omVers && getal(om.w) !== null ? Number(om.w) : v !== null && a !== null ? v * a : null;
    if (v === null || a === null) return;
    const m = Math.floor(nu / MIN), x = context.get("logMin");
    if (x && x.id === S.id && x.m !== m) { l.p.push([Math.round((x.m * MIN + MIN / 2 - l.a) / 1000), Math.round(x.v / x.n * 100) / 100, Math.round(x.a / x.n * 10) / 10, Math.round(x.w / x.n / 10) / 100]); l.p = l.p.slice(-6000); }
    const y = x && x.id === S.id && x.m === m ? x : { id: S.id, m, v: 0, a: 0, w: 0, n: 0 };
    y.v += v; y.a += a; y.w += w; y.n++; context.set("logMin", y);
    if (nu - (context.get("logBewaard") || 0) > 5 * MIN) bewaarLog();
};
const stop = (reden, niveau) => {
    if (S && S.status === "loopt") { meld(niveau || "waarschuwing", `Leersessie gestopt: ${reden}. De gewone planning gaat verder; de meting telt niet`); uit[5] = { filename: logBestand(S.id) }; }
    else if (S) meld(niveau || "info", `Geplande leersessie vervallen: ${reden}`);
    S = null; global.set("accu_leersessie_sturing", null); global.set("accu_leersessie_plan", null); global.set("accu_leersessie_log", null);
    uit[2] = { payload: "leersessie", topic: "leersessie" }; bewaar();
};
const begin = (keuze) => {
    S = { id: nu, geplandId: S ? S.id : null, status: "loopt", soort: "vol", keuze: keuze || (S && S.keuze) || "nu", fase: "naarstart", faseStart: nu, tijden: {}, meet: { naarstart: nieuweMeting() }, sinds: {}, laatst: null, opm: [],
        w: testW(), leegV: getal(G.instellingen.leegV, 3), wacht1: S && S.wacht1 ? S.wacht1 : 0, wacht2: S && S.wacht2 ? S.wacht2 : 0, geen: [null, null] };
    global.set("accu_leersessie_log", null);
    meld("info", "Leersessie gestart: eerst naar vol");
    uit[2] = { payload: "leersessie", topic: "leersessie" }; bewaar();
};
// Houdt bij hoe lang een voorwaarde aaneengesloten geldt
const duurt = (k, waar) => { if (!waar) { delete S.sinds[k]; return 0; } S.sinds[k] = S.sinds[k] || nu; return nu - S.sinds[k]; };
const klaar = () => {
    const O = S.meet.helft1, L = S.meet.helft2;
    const ahUit = Math.abs(O.ah), ahIn = Math.abs(L.ah), verschil = Math.abs(ahIn - ahUit) / Math.max(ahIn, ahUit, 1) * 100;
    const r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100;
    const goed = verschil <= 3;
    const temp = O.tN ? r1(O.tSom / O.tN) : null;
    const zonErbij = [O, L].some(x => x.pv > 0.02 * Math.abs(x.kwh));   // zon via de MPPT: dan zegt de netkant niets over het rendement
    const acOk = !zonErbij && [O, L].every(x => x.acMs > 0.95 * x.ms), dcOk = !zonErbij && [O, L].every(x => x.dcMs > 0.95 * x.ms);
    S.tijden.helft2 = [S.faseStart, nu];
    const R = { ts: nu, id: S.id, soort: S.soort, keuze: S.keuze, goed, ah: r1(ahUit), ahIn: r1(ahIn), verschil: r1(verschil), kwhUit: r1(Math.abs(O.kwh)), kwhIn: r1(Math.abs(L.kwh)),
        acUit: acOk ? r1(Math.abs(O.ac)) : null, acIn: acOk ? r1(Math.abs(L.ac)) : null, dcUit: dcOk ? r1(Math.abs(O.dc)) : null, dcIn: dcOk ? r1(Math.abs(L.dc)) : null,
        rendAccu: r1(Math.abs(O.kwh / L.kwh) * 100), rendDc: dcOk ? r1(Math.abs(O.dc / L.dc) * 100) : null, rendTotaal: acOk ? r1(Math.abs(O.ac / L.ac) * 100) : null, volKwh: r1(O.vol),
        temp, leegV: S.leegBij ?? S.leegV, celLeeg: S.celLeeg || null, celVol: S.celVol || null, w: S.w, duurUur: r1((nu - S.id) / UUR), opm: S.opm.slice(), gezondheid: null,
        tijden: S.tijden, geen: S.geen, stap: Object.fromEntries(Object.entries(S.meet).map(([k, x]) => [k, [r1(Math.abs(x.kwh)), x.eurMs > 0.95 * x.ms ? r2(x.eur) : null]])) };
    if (dcOk && Math.abs(Math.abs(O.dc) - Math.abs(O.kwh)) > 0.05 * Math.abs(O.kwh)) R.opm.push("de omvormers en de JK-BMS verschillen meer dan 5%");
    if (goed) {
        if (!G.referentie) { G.referentie = { ts: nu, ah: R.ah, leegV: R.leegV, temp, w: R.w }; R.gezondheid = 100; R.isReferentie = true; }
        else if (Math.abs(G.referentie.leegV - R.leegV) > 0.1) R.opm.push("andere waarde voor leeg bij laagste cel dan bij de eerste meting, dus niet vergelijkbaar");
        else if (G.referentie.w && Math.abs(G.referentie.w - R.w) > 0.1 * G.referentie.w) R.opm.push("ander testvermogen dan de eerste meting, dus niet vergelijkbaar");
        else {
            R.gezondheid = Math.round(R.ah / G.referentie.ah * 1000) / 10;
            if (temp !== null && G.referentie.temp !== null && Math.abs(temp - G.referentie.temp) > 5) R.opm.push("meer dan 5 °C verschil met de eerste meting");
        }
        meld("info", `Leersessie klaar: ${nl(R.ah, 0)} Ah` + (R.gezondheid !== null ? `, gezondheid ${nl(R.gezondheid, 0)}%` : ""));
        if (R.gezondheid !== null && R.gezondheid <= 70) meld("fout", `Accugezondheid ${nl(R.gezondheid, 0)}%: de accu is aan vervanging toe`);
        else if (R.gezondheid !== null && R.gezondheid <= 80) meld("waarschuwing", `Accugezondheid ${nl(R.gezondheid, 0)}%: denk aan vervanging van de accu`);
    } else meld("waarschuwing", `Leersessie afgekeurd: geladen en ontladen Ah verschillen ${nl(verschil, 1)}% (hooguit 3%)`);
    G.sessies.push(R);
    // Metingen voor de grafiek: de laatste 10 leersessies bewaren
    const l = logNu();
    if (l) { Object.assign(l, { st: FASEN.map(f => S.tijden[f]), geen: S.geen }); bewaarLog(); R.log = true; }
    const oud = G.sessies.filter(x => x.log).slice(0, -10)[0];
    if (oud) { delete oud.log; uit[5] = { filename: logBestand(oud.id) }; }
    S = null; global.set("accu_leersessie_sturing", null); global.set("accu_leersessie_plan", null); global.set("accu_leersessie_log", null);
    uit[2] = { payload: "leersessie", topic: "leersessie" }; bewaar();
};
const stapSessie = () => {
    if ((global.get("ress_hoofdschakelaar") || {}).aan === false) return stop("RESS is uitgezet");   // hoofdschakelaar (build 69)
    if (S.status === "gepland") {
        if (nu < S.startTs) {
            // Prijzen van morgen zijn er nu: het moment opnieuw kiezen
            leesPrijzen();
            if (S.voorlopig && prijzen.size > (S.nPrijs || 0)) {
                const p = besteMoment(S.keuze); S.nPrijs = prijzen.size;
                if (p) { const anders = p.start !== S.startTs; Object.assign(S, { startTs: p.start, wacht1: p.helft1[0], wacht2: p.helft2[0], voorlopig: p.vl }); if (anders) meld("info", `Leersessie opnieuw gepland met de nieuwe prijzen: ${dagHm(p.start)}`); bewaar(); }
            }
            return;
        }
        const b = bezwaren(nu, nu + KW);
        if (!b.length) return begin();
        if (nu - S.startTs > 30 * MIN) stop(b[0], "waarschuwing");
        return;
    }
    if (global.get("ess_ingeschakeld") === true) return stop("Dynamic ESS is aangezet");
    if ((global.get("handmatige_override") || {}).actief) return stop("handmatige stand gestart");
    if (alarmEcht.length) return stop(`alarm van de BMS (${alarmEcht[0].k})`, "fout");
    if (duurt("koud", tMin !== null && tMin < 5) > 2 * MIN) return stop("cellen kouder dan 5 °C");
    if (duurt("eiland", lv("systeemstatus") === 9) > MIN) return stop("het net is weggevallen", "fout");
    const richting = RICHTING(S), meet = S.meet[S.fase];
    // Gegevens weg: in rust maakt dat niets uit (dan verandert er weinig), tijdens laden en ontladen wel
    if (richting !== 0 && duurt("weg", !jkVers || V === null || I === null || celMin === null) > 30000) return stop("geen gegevens van de JK-BMS", "fout");
    // Herstart of stilstand van Node-RED: tot 5 minuten verder rekenen met het gemiddelde, langer is de meting ongeldig
    if (S.laatst && nu - S.laatst.ts > (richting === 0 ? 30 : 5) * MIN) return stop("de metingen lagen langer dan 5 minuten stil");
    if (V === null || I === null) return;
    if (S.laatst && meet) {
        const dt = nu - S.laatst.ts, h = dt / UUR;
        meet.ah += (I + S.laatst.i) / 2 * h; meet.kwh += (V * I + S.laatst.v * S.laatst.i) / 2 * h / 1000; meet.ms += dt;
        const netW = omAc !== null ? omAc : acW;
        if (netW !== null) { meet.ac += netW * h / 1000; meet.acMs += dt; const p = prijsOp(nu); if (p) { meet.eur += netW * h / 1000 * p[netW > 0 ? 0 : 1]; meet.eurMs += dt; } }
        const dc = omVers && getal(om.w) !== null ? Number(om.w) : dcW;
        if (dc !== null) { meet.dc += dc * h / 1000; meet.dcMs += dt; }
        meet.pv += pvDc * h / 1000;
        // Op vol vermogen geleverd: tot het vermogen langer dan 2 minuten onder 90% zakt
        if (richting < 0 && !meet.volKlaar) {
            const w = Math.abs(V * I); meet.glad = meet.glad === undefined ? w : meet.glad + (w - meet.glad) * Math.min(1, dt / MIN); meet.piek = Math.max(meet.piek, meet.glad);
            if (duurt("onderVol", nu - S.faseStart > 5 * MIN && w < 0.9 * meet.piek) > 2 * MIN) meet.volKlaar = true; else meet.vol += w * h / 1000;
        }
        if (tMin !== null) { meet.tSom += tMin; meet.tN++; }
    }
    S.laatst = { ts: nu, v: V, i: I };
    // Geen reserve: vanaf het ontladen onder de Wacht minimum SoC tot de accu daar bij het laden weer boven is
    if (soc !== null) {
        if (S.fase === "helft1" && soc < minRes && !S.geen[0]) S.geen[0] = nu;
        if (S.fase === "helft2" && soc >= minRes && !S.geen[1]) { S.geen[1] = nu; if (!S.geen[0]) S.geen[0] = nu; }
    }
    const inFase = nu - S.faseStart;
    if (richting === 0) {
        if (S.keuze === "voor") { leesPrijzen(); if (prijzen.size > (S.nPrijs || 0)) { kiesWacht(); } }
        const wacht = Math.min((S.fase === "rust1" ? S.wacht1 : S.wacht2) || 0, S.faseStart + (S.fase === "rust1" ? WACHT_VOL : WACHT_LEEG));
        if (inFase >= RUST && nu >= wacht) zetFase(VOLGENDE[S.fase]);
        return;
    }
    const stroomLaag = inFase > 5 * MIN && Math.abs(I) < 5;
    let punt = false;
    if (richting > 0) {
        if (duurt("cvl", V >= cvl - 0.05) >= 2 * MIN) punt = true;
        else if (duurt("volStil", stroomLaag && soc !== null && soc >= 99) > 10 * MIN) { punt = true; S.opm.push("vol zonder de laadspanning te halen"); }
        else if (duurt("stil", stroomLaag) > 3 * UUR) return stop("er wordt niet geladen");
        if (punt) S.celVol = jk.celMaxId || null;
    } else {
        if (duurt("leeg", celMin <= S.leegV) >= 25000) { punt = true; S.leegBij = S.leegV; }
        // De BMS knijpt terug tot bijna niets: ook leeg, ongeacht de SoC (bij een versleten accu staat die dan nog hoog)
        else if (duurt("leegStil", (stroomLaag || alarmLeeg) && celMin < 3.25) > (alarmLeeg ? 25000 : 10 * MIN)) {
            punt = true; S.leegBij = Math.round(celMin * 100) / 100; S.opm.push(`eerder gestopt, bij ${nl(celMin, 2)} V`);
        }
        else if (duurt("stil", stroomLaag) > 30 * MIN) return stop("er wordt niet ontladen");
        if (punt) S.celLeeg = jk.celMinId || null;
    }
    if (!punt && inFase > 30 * UUR) return stop("een stap duurt langer dan 30 uur");
    if (punt) { if (VOLGENDE[S.fase]) zetFase(VOLGENDE[S.fase]); else klaar(); }
};

// Tijden van de stappen: echte tijden voor wat geweest is, een schatting voor de rest
const verloop = () => {
    if (!S) return null;
    if (S.status === "gepland") return maakPlan(S.startTs, socOp(S.startTs), S.wacht1, S.wacht2);
    const s = soc ?? 50, nuI = FASEN.indexOf(S.fase), v = { start: S.id, loops: {}, geen: S.geen.slice() };
    let t = nu;
    FASEN.forEach((f, i) => {
        if (i < nuI) { v[f] = S.tijden[f]; return; }
        const van = i === nuI ? S.faseStart : t;
        if (f === "rust1" || f === "rust2") t = Math.max(t, van + RUST, (f === "rust1" ? S.wacht1 : S.wacht2) || 0);
        else {
            const kwh = i !== nuI ? capKwh : (f === "helft1" ? s : 100 - s) / 100 * capKwh, l = v.loops[f] = loop(t, kwh, f !== "helft1");
            if (f === "helft1" && !v.geen[0]) v.geen[0] = bij(l, Math.max(0, kwh - minRes / 100 * capKwh));
            if (f === "helft2" && !v.geen[1]) v.geen[1] = bij(l, Math.max(0, minRes / 100 * capKwh - (capKwh - kwh)));
            t = l.eind;
        }
        v[f] = [van, t];
    });
    v.eind = t;
    return v;
};
const stuur = () => {
    if (!S || S.status !== "loopt") return global.set("accu_leersessie_sturing", null);
    const r = RICHTING(S), norm = Math.max(5, getal(vi.wachtMinSocPct, 10)), s = soc ?? 100;
    // MinSoC op de Cerbo: de gewone, tot het laatste stuk. Dan zakt hij in stappen van 3% mee, zodat de Cerbo zelf stopt als Node-RED wegvalt.
    const naLeeg = S.fase === "rust2";
    const minSoc = r < 0 && s <= norm + 3 ? Math.max(0, Math.min(norm, 3 * Math.floor((s - 3) / 3))) : naLeeg ? 0 : norm;
    const v = verloop(), nr = { naarstart: 1, rust1: 2, helft1: 2, rust2: 3, helft2: 3 }[S.fase];
    const wat = r > 0 ? "LADEN" : r < 0 ? "ONTLADEN" : "RUST";
    global.set("accu_leersessie_sturing", { ts: nu, modus: r > 0 ? "laden" : r < 0 ? "ontladen" : "rust", w: r > 0 ? laadSetW(nu) : S.w, minSocPct: minSoc, klaar: v.eind,
        tekst: `LEERSESSIE: ${wat} (stap ${nr}/3, klaar rond ${hm(v.eind)})` });
};
const planKwartieren = () => {
    const v = verloop();
    if (!v) return global.set("accu_leersessie_plan", null);
    // Per kwartier de stap die er het langst in zit, met het gemiddelde vermogen van die stap
    const k = new Map(), erbij = (a, b, m, kw) => { for (let q = Math.floor(a / KW) * KW; q < b; q += KW) { const ms = Math.min(b, q + KW) - Math.max(a, q); if (ms <= 0) continue; const x = k.get(q) || {}; x[m] = x[m] || { ms: 0, e: 0 }; x[m].ms += ms; x[m].e += Math.abs(kw) * ms / KW; k.set(q, x); } };
    FASEN.forEach(f => { const l = v.loops[f]; if (l) l.pt.forEach(([a, b, kw]) => erbij(a, b, kw > 0 ? "l" : "o", kw)); else if (v[f]) erbij(v[f][0], v[f][1], "r", 0); });
    const lijst = [...k.entries()].filter(([ts]) => ts + KW > nu).sort((a, b) => a[0] - b[0]).map(([ts, x]) => { const [m, d] = Object.entries(x).sort((a, b) => b[1].ms - a[1].ms)[0]; return { ts, m, deel: 1, w: Math.round(d.e * 1000) }; });
    global.set("accu_leersessie_plan", { berekend: nu, w: S.w || testW(), van: v.start, tot: v.eind, kwartieren: lijst });
};

// ---- Bediening, van de pagina of van de app ----
let A = msg.payload && typeof msg.payload === "object" && msg.topic !== "log" ? msg.payload : {};
const app = msg.app || null;
let melding = null, antwoord = null;
const zeg = (tekst) => { if (app) antwoord = { ok: true, code: null, fout: null, tekst: inNl(tekst) }; else melding = { tekst: tekst() }; };
const weiger = (code, tekst) => { if (app) antwoord = { ok: false, code, fout: inNl(tekst) }; else melding = { fout: true, tekst: tekst() }; };
// De app stuurt bij plannen, starten en instellen naam en pincode van een beheerder mee. Alleen als de toegangsmodule er is en er een beheerder is.
const T = global.get("ressToegang");
const pincodeNodig = (() => { try { return !!(T && T.status().actieveBeheerders > 0); } catch (e) { return false; } })();
const magDit = () => {
    if (!pincodeNodig) return true;
    const b = A.beheerder && typeof A.beheerder === "object" ? A.beheerder : {};
    // leeg: niet aan de module vragen, dat zou als foute poging tellen
    if (!b.naam || !b.pincode) { weiger("beheerder", () => "Naam en pincode van een beheerder zijn nodig."); return false; }
    const k = T.controleerBeheerder(b.naam, b.pincode);
    if (!k.ok) weiger(/geblokkeerd/.test(k.fout) ? "geblokkeerd" : "beheerder", () => k.fout);
    return !!k.ok;
};
const REND_OK = !!(laatsteGoed && laatsteGoed.rendTotaal >= 50 && laatsteGoed.rendTotaal <= 100), CAP_OK = !!(laatsteGoed && laatsteGoed.kwhUit > 0);
const GEWIJZIGD = "Het plan is intussen gewijzigd. Bekijk het nieuwe plan en kies opnieuw.";
const geenPlan = () => autoIn(nu, nu + 36 * UUR) ? ["auto", "Er is een laadsessie van de auto gepland in die uren. Probeer het morgen."] : ["prijzen", "Er zijn nog niet genoeg prijzen bekend voor een hele sessie."];
if (app && msg.topic === "app") {
    const loopt = !!(S && S.status === "loopt");
    if (!["plan", "nu", "stop", "rendement", "capaciteit", "instellingen", "grafiek"].includes(A.actie)) weiger("onbekend", () => "Onbekende opdracht.");
    else if (A.actie === "stop") {
        if (!S) weiger("geenSessie", () => "Er is geen leersessie gepland of bezig.");
        else if (A.sessie !== undefined && A.sessie !== null && A.sessie !== S.id && A.sessie !== S.geplandId) weiger("gewijzigd", () => "Er loopt intussen een andere leersessie.");
    } else if (A.actie !== "grafiek" && magDit()) {
        if (A.actie === "plan" && !["snel", "voor"].includes(A.keuze)) weiger("ongeldig", () => "Kies Snelste of Voordeligste.");
        else if ((A.actie === "plan" || A.actie === "nu") && !(Number.isFinite(A.start) && Number.isFinite(A.eind))) weiger("ongeldig", () => "Het begin en het einde van het getoonde plan ontbreken.");
        else if ((A.actie === "rendement" || A.actie === "capaciteit") && loopt) weiger("bezig", () => "Dat kan niet tijdens een leersessie.");
        else if (A.actie === "rendement" && REND_OK && A.waarde !== Math.round(laatsteGoed.rendTotaal)) weiger("gewijzigd", () => "De gemeten waarde is intussen gewijzigd.");
        else if (A.actie === "capaciteit" && CAP_OK && A.waarde !== laatsteGoed.kwhUit) weiger("gewijzigd", () => "De gemeten waarde is intussen gewijzigd.");
    }
    if (antwoord) A = {};   // geweigerd: niets uitvoeren
}
if (A.actie === "plan" || A.actie === "nu") {
    if (S) weiger("bezig", () => tr("Er is al een leersessie gepland of bezig."));
    else {
        const keuze = A.actie === "nu" ? "nu" : A.keuze === "voor" ? "voor" : "snel";
        const p = keuze === "nu" ? null : besteMoment(keuze);
        if (keuze !== "nu" && !p) { const [code, t] = geenPlan(); weiger(code, () => tr(t)); }
        else {
            const x = p || maakPlan(nu, soc ?? 50);
            const b = bezwaren(x.start, x.eind);
            if (b.length && (keuze === "nu" || b.some(t => /auto/.test(t)))) weiger(b.some(t => /auto/.test(t)) ? "auto" : "bezwaar", () => b.map(t => tr(t)).join(". ") + ".");
            // de app bevestigt een plan dat zij toonde: verschilt het nieuwe meer dan een half uur, dan eerst opnieuw laten zien
            else if (app && (Math.abs(A.start - x.start) > 30 * MIN || Math.abs(A.eind - x.eind) > 30 * MIN)) weiger("gewijzigd", () => GEWIJZIGD);
            else if (p) { S = { id: nu, status: "gepland", keuze, startTs: p.start, wacht1: keuze === "voor" ? p.helft1[0] : 0, wacht2: keuze === "voor" ? p.helft2[0] : 0, voorlopig: p.vl, nPrijs: prijzen.size }; meld("info", `Leersessie gepland: ${dagHm(p.start)}`); bewaar(); zeg(() => tr("Leersessie gepland.")); }
            else { begin("nu"); if (app) zeg(() => "Leersessie gestart."); }
            if (app && antwoord && antwoord.ok) antwoord.let = p ? b.map(t => t + ".") : [];
        }
    }
} else if (A.actie === "stop" && S) { stop("door jou gestopt", "info"); zeg(() => tr("Leersessie gestopt.")); }
else if (A.actie === "rendement" || A.actie === "capaciteit") {
    const n = Object.assign({}, vi);
    let ok = false;
    if (A.actie === "rendement" && REND_OK) {
        // rendementGemetenPct: zolang dit gelijk is aan het ingestelde rendement, haalt de planner het omvormerverlies uit het gemeten huisverbruik
        n.rendementPct = Math.round(laatsteGoed.rendTotaal); n.rendementGemetenPct = n.rendementPct;
        n.omvormerRendement = Math.round(Math.sqrt(Math.min(1, laatsteGoed.rendTotaal / laatsteGoed.rendAccu)) * 1000) / 1000; ok = true;   // per richting
    }
    if (A.actie === "capaciteit" && CAP_OK) { n.accuCapaciteitKwh = laatsteGoed.kwhUit; ok = true; }
    if (ok) { global.set("victron_blok_instellingen", n); vi = n; capNom = getal(n.accuCapaciteitKwh, 32) || 32; uit[3] = { actie: "opslaan", payload: true }; zeg(() => tr("Overgenomen in Instellingen.")); }
    else if (app) weiger("geenMeting", () => "Er is nog geen goedgekeurde meting.");
} else if (A.actie === "instellingen") {
    const w = getal(A.w), l = getal(String(A.leegV ?? "").replace(",", ".")), h = getal(A.herinnerMnd);
    if (S) weiger("bezig", () => tr("Dat kan niet tijdens een leersessie."));
    else if (!(w >= 1000 && w <= maxO + 50)) weiger("ongeldig", () => tr("Testvermogen: 1 tot en met {m} kW.", { m: nl(maxO / 1000, maxO % 1000 ? 1 : 0) }));
    else if (!(l >= 2.8 && l <= 3.2)) weiger("ongeldig", () => tr("Leeg bij laagste cel: 2,80 tot en met 3,20 V."));
    else if (![0, 6, 12].includes(h)) weiger("ongeldig", () => tr("Kies een herinnering."));
    else { G.instellingen = { w: Math.round(w) === testW() ? G.instellingen.w : Math.round(w), leegV: Math.round(l * 100) / 100, herinnerMnd: h }; bewaar(); zeg(() => tr("Opgeslagen.")); }
}

const vraagGraf = !app && A.actie === "grafiek" && G.sessies.some(x => x.id === A.id && x.log) ? A.id : null;
if (vraagGraf) uit[4] = { topic: "log", doel: "pagina", id: vraagGraf, filename: logBestand(vraagGraf) };

if (S && msg.topic !== "log") stapSessie();
if (S && S.status === "loopt" && msg.topic === "tick") logMeting();
stuur();
// Planning en keuze: bij een wijziging meteen, anders elke 5 minuten
const planSleutel = S ? [S.status, S.fase || "", S.startTs || S.id, S.wacht1, S.wacht2].join("|") : "";
if (context.get("planSleutel") !== planSleutel || nu - (context.get("planTs") || 0) > 5 * MIN) { context.set("planSleutel", planSleutel); context.set("planTs", nu); planKwartieren(); }
// Herinnering: één keer per maand
if (msg.topic === "tick" && laatsteGoed && G.instellingen.herinnerMnd > 0 && !S && nu - laatsteGoed.ts > G.instellingen.herinnerMnd * 30.44 * 24 * UUR && G.herinnerd !== maandVan(nu)) {
    G.herinnerd = maandVan(nu); meld("info", `Tijd voor een nieuwe leersessie: de laatste was op ${datum(laatsteGoed.ts)}`); bewaar();
}
// Bewaren: tijdens een sessie elke minuut (voor een herstart), anders elk uur
if (nu - (context.get("bewaard") || 0) > (S && S.status === "loopt" ? MIN : UUR)) bewaar();
else { global.set("accu_leersessie", S); }
if (logUit.length) uit[1] = [].concat(uit[1] || [], logUit[logUit.length - 1]);

// Op de klok, zonder lopende sessie en met de pagina dicht: hooguit eens per minuut rekenen aan plannen en grafieken (build 70)
const openPag = global.get("ress_open");
if (msg.topic === "tick" && !(S && S.status === "loopt") && !melding && openPag && !openPag.alles && !openPag.paginas.includes("accugezondheid") && nu - (context.get("paginaTs") || 0) < 60000) return uit;

// ---- Pagina ----
const celTekst = (c) => c ? (c.pakket ? tr("pakket {p}, cel {c}", { p: c.pakket, c: c.cel }) : tr("cel {c}", { c: c.cel })) : "-";
const uurTekst = (ms) => { const m = Math.max(0, Math.round(ms / MIN)); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; };
const bedrag = (x) => x === null || x === undefined ? "-" : (x <= -0.005 ? "− " : "") + "€ " + nl(Math.abs(x), 2);
const min = (x, d) => nl(Math.abs(x) < 0.5 / 10 ** d ? 0 : x, d).replace("-", "−");
const L = laatsteGoed;
const uitMaanden = Object.keys(G.maanden).sort().map(k => Object.assign({ m: k }, maandUitkomst(G.maanden[k])));
const laatste = (k) => [...uitMaanden].reverse().find(x => x[k] !== null && x[k] !== undefined);
const rT = laatste("totaal"), rR = laatste("mOhm");
// Rendement van de omvormers per maand (build 77): netkant tegenover de JK-BMS, laden en ontladen apart, uit de vermogensklassen van het doorlopend meten.
// Onder 5 kWh: nog geen uitkomst. Boven 100% of onder 50% kan niet: dan klopt een meting niet, en staat er geen getal.
const omvMaand = (m) => {
    const K = (G.maanden[m] || {}).klas || {}, rijen = []; let fout = false;
    const deel = (a, b) => { if (!(Math.min(a, b) >= 5000)) return null; const x = a / b * 100; if (x > 50 && x <= 100) return Math.round(x * 10) / 10; fout = true; return null; };
    const rij = (n, x) => { const l = deel(x[1], x[0]), o = deel(x[2], x[3]); return { n, laden: l, ontladen: o, samen: l !== null && o !== null ? Math.round(l * o / 10) / 10 : null }; };
    const alles = Object.values(K).reduce((a, x) => a.map((y, i) => y + (Number(x[i]) || 0)), [0, 0, 0, 0]);
    rijen.push(rij(tr("Alles samen"), alles));
    [["2", "tot 2 kW"], ["4", "2 tot 4 kW"], ["6", "4 tot 6 kW"], ["10", "6 tot 10 kW"], ["hoger", "boven 10 kW"]].forEach(([k, n]) => { if (!K[k]) return; const r = rij(tr(n), K[k]); if (r.laden !== null || r.ontladen !== null) rijen.push(r); });
    return { m, n: maandNaam(m), rijen, let: fout ? tr("Een uitkomst boven 100% of onder 50% kan niet. Controleer de stroommeting van de JK-BMS.") : "" };
};
const omvMaanden = () => Object.keys(G.maanden).sort().reverse().filter(m => Object.keys((G.maanden[m] || {}).klas || {}).length).map(omvMaand)
    .filter((x, i) => i === 0 || x.let || x.rijen.some(r => r.laden !== null || r.ontladen !== null)).slice(0, 12);
const tegel = (l, w, s, k) => ({ l: tr(l), w, s, k: k || "" });

// Verwachte spanning, stroom en vermogen van een plan (algemene LFP-curve): [seconden na de start, V, A, kW]
const OCV = [[0, 2.95], [3, 3.1], [8, 3.19], [20, 3.24], [40, 3.28], [60, 3.3], [80, 3.33], [95, 3.35], [98, 3.4], [100, 3.45]];
const ocv = (s) => { for (let i = 1; i < OCV.length; i++) if (s <= OCV[i][0]) { const [a, b] = [OCV[i - 1], OCV[i]]; return b[1] + (s - b[0]) / (b[0] - a[0]) * (b[1] - a[1]); } return 3.45; };
const nCel = V && celMin ? Math.max(4, Math.round(V / celMin)) : 16;
const verwacht = (v, s0, a) => {
    const uitP = []; let s = s0;
    const punt = (t, kw) => { const u = nCel * (ocv(s) + kw * 0.0023); uitP.push([Math.round((t - a) / 1000), Math.round(u * 100) / 100, Math.round(kw * 10000 / u) / 10, Math.round(kw * 100) / 100]); };
    FASEN.forEach(f => {
        const l = v.loops[f];
        if (l) l.pt.forEach(([x, y, kw]) => {
            for (let t = x; t < y - 1;) {
                const stapMs = Math.min(y - t, (s < 10 || s > 95 ? 1 : 3) * MIN);
                punt(t, kw); s = Math.max(0, Math.min(100, s + kw * stapMs / UUR / capKwh * 100)); t += stapMs;
            }
        });
        else if (v[f] && v[f][1] > nu) { punt(Math.max(v[f][0], Math.min(nu, v[f][1])), 0); punt(v[f][1], 0); }
    });
    if (v.eind) punt(v.eind, 0);
    return uitP;
};
const uitdunnen = (p, n) => { if (p.length <= n) return p; const k = p.length / n; return Array.from({ length: n }, (_, i) => p[Math.min(p.length - 1, Math.floor(i * k))]).concat([p[p.length - 1]]); };
const KLEUR = { naarstart: "l", rust1: "w", helft1: "o", rust2: "w", helft2: "l" };
const grafiek = (v, a, extra) => Object.assign({ a, st: FASEN.map(f => v[f] ? [v[f][0], v[f][1], KLEUR[f]] : null).filter(Boolean), geen: v.geen && v.geen[0] && v.geen[1] ? v.geen : null }, extra);
// De vijf stappen met tijd, energie en kosten. stap: per fase [kWh, kosten], + is betalen
const stappenLijst = (v, stap, fase) => {
    const nuI = fase === "klaar" ? 5 : FASEN.indexOf(fase);
    return FASEN.map((f, i) => {
        const x = v[f]; if (!x) return null;
        const g0 = i !== 0 || x[1] - x[0] >= MIN;
        const lang = x[1] - x[0] > RUST + 10 * MIN, naam = { naarstart: "Eerst vol", rust1: lang ? "Wachten, vol" : "Rust, vol", helft1: "Ontladen", rust2: lang ? "Wachten, leeg" : "Rust, leeg", helft2: "Weer laden" }[f];
        const [kwh, eur] = stap[f] || [], g = v.geen, a = g && g[0] ? Math.max(g[0], x[0]) : 0, b = g && g[1] ? Math.min(g[1], x[1]) : 0;
        return { n: tr(naam), k: KLEUR[f], s: i < nuI ? "ok" : i === nuI ? "nu" : "", t: !g0 ? tr("al vol") : `${hm(x[0])} – ${i === nuI ? "± " : ""}${hm(x[1])}`,
            i: kwh ? nl(kwh, 1) + " kWh" + (eur === null || eur === undefined ? "" : " · " + tr(eur > 0 ? "kost € {k}" : "levert € {k}", { k: nl(Math.abs(eur), 2) })) : KLEUR[f] === "w" ? tr("huis op het net") : "",
            g: b > a ? tr("Geen reserve {a} – {b}", { a: hm(a), b: hm(b) }) : "" };
    }).filter(Boolean);
};
const som = (o) => { const w = Object.values(o).map(x => x[1]); return w.some(x => x === null || x === undefined) ? null : w.reduce((a, b) => a + b, 0); };
const planStap = (v) => Object.fromEntries(Object.entries(v.loops).map(([f, l]) => [f, [l.kwh, l.eur]]));

const sessieBlok = (E, m, laatste) => {
    const t = Object.assign({ geen: E.geen }, E.tijden);
    const pct = (x) => x === null || x === undefined ? "-" : nl(x, 1) + "%", kwh = (x) => x === null || x === undefined ? "-" : nl(x, 1) + " kWh";
    return { id: E.id, kop: tr(laatste ? "Laatste leersessie, {d}" : "Leersessie van {d}", { d: datum(E.ts) }), stappen: stappenLijst(t, E.stap || {}, "klaar"),
        totaal: { l: tr("Kosten"), w: bedrag(som(E.stap || {})), s: tr("klaar {t}", { t: hm(E.ts) }) }, graf: grafiek(t, E.id, { p: m ? m.p : [], v: [], bron: m ? m.bron : null }),
        rend: { kop: tr("Rendement"), rijen: [["Omvormers, netkant", E.acIn, E.acUit, E.rendTotaal], ["Omvormers, accukant", E.dcIn, E.dcUit, E.rendDc], ["JK-BMS, ter controle", E.kwhIn, E.kwhUit, E.rendAccu]].map(([n, a, b, c]) => [tr(n), kwh(a), kwh(b), pct(c)]),
            voet: [E.goed ? tr("Eerste cel leeg: {a}. Eerste cel vol: {b}.", { a: celTekst(E.celLeeg), b: celTekst(E.celVol) }) : tr("Afgekeurd: geladen en ontladen verschillen {v}%.", { v: nl(E.verschil, 1) })].concat(E.opm.map(x => tr(x))).join(" ") } };
};
// De pagina in de taal van het dashboard, of (voorApp) in het Nederlands met altijd de laatste leersessie
const maakPagina = (voorApp) => {
const pagina = { type: "gezondheid", tz: TZ, instellingen: { w: testW(), leegV: G.instellingen.leegV, herinnerMnd: G.instellingen.herinnerMnd, maxW: maxO }, loopt: !!(S && S.status === "loopt"), gepland: !!(S && S.status === "gepland"),
    woord: { v: tr("Vermogen (kW)"), a: tr("Stroom (A)"), u: tr("Spanning (V)"), geen: tr("Geen reserve"), verwacht: tr("verwacht") } };
const tGez = tegel("Gezondheid", L && L.gezondheid !== null ? nl(L.gezondheid, 0) + "%" : "-", pagina.loopt ? tr(L ? "vorige meting, nieuwe volgt" : "volgt na deze sessie") : L ? tr("gemeten {d}", { d: datum(L.ts) }) : tr("nog geen leersessie"));
if (pagina.loopt) {
    const M2 = S.meet[S.fase], r = RICHTING(S), v = verloop(), rest = v[S.fase][1] - nu, g = v.geen, lang = v[S.fase][1] - v[S.fase][0] > RUST + 10 * MIN;
    const w = omVers && getal(om.w) !== null ? Number(om.w) : accuW, a = omVers ? Number(om.a) : I, u = omVers ? Number(om.v) : V;
    pagina.tegels = [tGez,
        r === 0 ? tegel("Wachten", uurTekst(rest), tr("tot {t}", { t: hm(v[S.fase][1]) })) : tegel(r < 0 ? "Ontladen tot nu toe" : "Geladen tot nu toe", nl(Math.abs(M2.ah), 0) + " Ah", nl(Math.abs(M2.kwh), 1) + " kWh"),
        tegel("Laagste cel", celMin !== null ? nl(celMin, 3) + " V" : "-", tr("leeg bij {v} V", { v: nl(S.leegV, 2) }) + (tMin !== null ? ` · ${nl(tMin, 0)} °C` : "")),
        tegel(omVers ? "Omvormers nu" : "Accu nu", w === null ? "-" : min(w / 1000, 1) + " kW", a === null || u === null ? "-" : `${min(a, 0)} A · ${nl(u, 1)} V`),
        g[0] && g[1] ? nu < g[0] ? tegel("Geen reserve", `${hm(g[0])} – ${hm(g[1])}`, tr("begint over {a} uur, duurt {b} uur", { a: uurTekst(g[0] - nu), b: uurTekst(g[1] - g[0]) }), "rood")
            : nu < g[1] ? tegel("Nu geen reserve", tr("nog {t} uur", { t: uurTekst(g[1] - nu) }), tr("tot ongeveer {t}", { t: hm(g[1]) }), "rood") : tegel("Geen reserve", `${hm(g[0])} – ${hm(g[1])}`, tr("voorbij")) : tegel("Geen reserve", "-", "")];
    pagina.kop = tr(r > 0 ? "Leersessie loopt: laden" : r < 0 ? "Leersessie loopt: ontladen" : lang ? "Leersessie loopt: wachten" : "Leersessie loopt: rust");
    pagina.sub = tr(r > 0 ? "nog ongeveer {t} uur tot vol" : r < 0 ? "nog ongeveer {t} uur tot leeg" : "nog ongeveer {t} uur rust", { t: uurTekst(rest) });
    // Per stap: wat er al gemeten is plus de schatting voor de rest
    const stap = {};
    ["naarstart", "helft1", "helft2"].forEach(f => {
        const m = S.meet[f], l = v.loops[f], e = m && m.eurMs > 0.9 * m.ms ? m.eur : m && m.ms ? null : 0, le = l ? l.eur : 0;
        stap[f] = [(m ? Math.abs(m.kwh) : 0) + (l ? l.kwh : 0), e === null || le === null ? null : e + le];
    });
    pagina.stappen = stappenLijst(v, stap, S.fase);
    pagina.totaal = { l: tr("Verwachte kosten"), w: bedrag(som(stap)), s: tr("klaar rond {t}", { t: hm(v.eind) }) };
    const log = logNu();
    pagina.graf = grafiek(v, S.id, { nu, p: uitdunnen(log ? log.p : [], 400), v: verwacht(v, soc ?? 50, S.id), bron: log && log.bron });
    const o = S.meet.helft1, l2 = S.meet.helft2, k = (m, x, ok) => m && m.ms ? (ok === undefined || m[ok] > 0.9 * m.ms ? nl(Math.abs(m[x]), 1) + " kWh" : "-") : tr("volgt");
    pagina.rend = { kop: tr("Tot nu toe"), rijen: [["Omvormers, netkant", "ac", "acMs"], ["Omvormers, accukant", "dc", "dcMs"], ["JK-BMS, ter controle", "kwh"]].map(([n, x, ok]) => [tr(n), k(l2, x, ok), k(o, x, ok)]), voet: tr("Het rendement volgt na het laden.") };
} else {
    const rO = rT ? (x => x.samen !== null ? x : null)(omvMaand(rT.m).rijen[0]) : null;   // zelfde maand als het totaal
    pagina.tegels = [tGez,
        tegel("Capaciteit", L ? nl(L.ah, 0) + " Ah" : jk.nominaalAh ? nl(jk.nominaalAh, 0) + " Ah" : "-", L ? (L.isReferentie ? tr("eerste meting") : tr("was {a} Ah bij de eerste meting", { a: nl(G.referentie ? G.referentie.ah : L.ah, 0) })) : tr("opgegeven door de BMS")),
        tegel("Op vol vermogen", L && L.volKwh ? nl(L.volKwh, 1) + " kWh" : "-", L && L.volKwh ? tr("{p}% van de hele accu", { p: nl(L.volKwh / L.kwhUit * 100, 0) }) : tr("volgt na een leersessie")),
        tegel("Rendement totaal", rT ? nl(rT.totaal, 0) + "%" : "-", rT ? (rO ? tr("laden {a}%, ontladen {b}%", { a: nl(rO.laden, 0), b: nl(rO.ontladen, 0) }) : maandNaam(rT.m) + ", " + tr("met omvormers")) : tr("vanaf 20 kWh geladen")),
        tegel("Inwendige weerstand", rR ? nl(rR.mOhm, 1) + " mΩ" : "-", rR ? maandNaam(rR.m) + (rR.temp !== null ? ", " + tr("bij {t} °C", { t: nl(rR.temp, 0) }) : "") : tr("nog te weinig metingen"))];
    if (pagina.gepland) {
        const v = verloop();
        pagina.kop = tr("Leersessie gepland");
        pagina.sub = tr("Gepland: start {a}, klaar rond {b}.", { a: dagHm(v.start), b: dagHm(v.eind) }) + (S.voorlopig ? " " + tr("Voorlopig: de prijzen van morgen zijn nog niet bekend.") : "");
        const stap = planStap(v);
        pagina.stappen = stappenLijst(v, stap, "");
        pagina.totaal = { l: tr("Verwachte kosten"), w: bedrag(som(stap)), s: tr("klaar rond {t}", { t: hm(v.eind) }) };
        pagina.graf = grafiek(v, v.start, { nu: v.start, p: [], v: verwacht(v, v.s0, v.start) });
    }
    // Keuzes met tijden en kosten; opnieuw per kwartier, bij een andere SoC, een ander vermogen of nieuwe prijzen
    const basis = [Math.floor(nu / KW), Math.round(soc ?? -1), testW(), Math.round(capKwh * 10), (global.get("stroomprijzen_tabel_" + datum(nu + 24 * UUR)) || []).length].join("|"), sleutel = basis + "|" + taal;
    let plannen = context.get("plannen");   // het rekenwerk één keer, de teksten per taal
    if (!plannen || plannen.basis !== basis) { plannen = { basis, snel: soc === null ? null : besteMoment("snel"), voor: soc === null ? null : besteMoment("voor"), nu: soc === null ? null : maakPlan(nu, soc) }; context.set("plannen", plannen); }
    const bewaard = (context.get("keuzes") || []).filter(k => k.sleutel.startsWith(basis));
    let keuze = bewaard.find(k => k.sleutel === sleutel);
    if (!keuze) {
        const rij = (id, naam, x) => x ? { id, n: tr(naam), start: x.start, eind: x.eind, t: ["naarstart", "helft1", "helft2"].map(f => x[f][1] - x[f][0] < MIN ? tr("al vol") : `${hm(x[f][0])} – ${hm(x[f][1])}`),
            dag: dagHm(x.start), duur: tr("{t} uur", { t: nl((x.eind - x.start) / UUR, 0) }), geen: x.geen.map(hm).join(" – "), geenUur: tr("{t} uur", { t: uurTekst(x.geen[1] - x.geen[0]) }),
            kosten: bedrag(x.kosten), vl: x.vl, graf: grafiek(x, x.start, { nu: x.start, p: [], v: verwacht(x, x.s0, x.start) }) } : { id, n: tr(naam), leeg: tr("Nog niet genoeg prijzen bekend voor een hele sessie.") };
        keuze = { sleutel, rijen: soc === null ? [] : [rij("snel", "Snelste", plannen.snel), rij("voor", "Voordeligste", plannen.voor), rij("nu", "Nu starten", plannen.nu)],
            uitleg: soc === null ? "" : tr("SoC nu {s}%: eerst vol, dan leeg en weer vol. Ontladen op {w} kW.", { s: nl(soc, 0), w: nl(testW() / 1000, testW() % 1000 ? 1 : 0) }) };
        context.set("keuzes", bewaard.concat(keuze));
    }
    pagina.keuzes = keuze.rijen; pagina.uitleg = keuze.uitleg;
    pagina.reserve = tr("Geen reserve: de accu staat dan onder je Min SoC ({m}%). Valt het net uit, dan is er bijna geen stroom.", { m: nl(minRes, 0) });
    pagina.bezwaren = bezwaren().map(t => tr(t));
}
// Een eerdere leersessie bekijken: de gekozen, anders de laatste met metingen
const metLog = G.sessies.filter(x => x.log), kiesId = voorApp ? null : vraagGraf || context.get("gekozen");
const E = metLog.find(x => x.id === kiesId) || metLog[metLog.length - 1] || null;
if (vraagGraf && !voorApp) context.set("gekozen", vraagGraf);
if (!voorApp && msg.topic === "log" && msg.doel === "pagina") { let o = null; try { o = JSON.parse(msg.payload); } catch (e) { /* bestand weg: alleen de getallen */ } context.set("meting", { id: msg.id, bron: o && o.bron, p: o && Array.isArray(o.p) ? uitdunnen(o.p, 400) : [] }); }
if (E) {
    const m = context.get("meting");
    // kort na het afsluiten staan de metingen nog in het geheugen; daarna uit het bestand
    if (!voorApp && (!m || m.id !== E.id) && context.get("gevraagd") !== E.id && !uit[4]) { context.set("gevraagd", E.id); uit[4] = { topic: "log", doel: "pagina", id: E.id, filename: logBestand(E.id) }; }
    if (!voorApp && m && m.id === E.id) context.set("gevraagd", null);
    pagina.sessie = sessieBlok(E, m && m.id === E.id ? m : null, E === metLog[metLog.length - 1]);
}
if (L) {
    const laagJk = G.referentie && L.gezondheid !== null && L.gezondheid < 95 && getal(jk.nominaalAh) !== null && jk.nominaalAh > L.ah * 1.02;
    pagina.uitkomst = {
        rend: L.rendTotaal === null ? null : { nu: nl(getal(vi.rendementPct, 100), 0) + "%", nieuw: nl(Math.round(L.rendTotaal), 0) + "%", gelijk: Math.round(getal(vi.rendementPct, 100)) === Math.round(L.rendTotaal) },
        cap: { nu: nl(capNom, 1) + " kWh", nieuw: nl(L.kwhUit, 1) + " kWh", gelijk: Math.abs(capNom - L.kwhUit) < 0.05 },
        jk: laagJk ? tr("Zet Battery capacity in de JK-app op {a} Ah. Dan klopt het SoC-percentage weer. De eerste meting van {r} Ah blijft hier staan.", { a: nl(L.ah, 0), r: nl(G.referentie.ah, 0) }) : "" };
}
pagina.herinner = L && G.instellingen.herinnerMnd ? tr("Volgende herinnering: {m}", { m: maandNaam(maandVan(L.ts + G.instellingen.herinnerMnd * 30.44 * 24 * UUR)) }) : "";
pagina.sessies = [...G.sessies].reverse().slice(0, 30).map(s => ({ id: s.log ? s.id : 0, d: datum(s.ts), a: nl(s.ah, 0) + " Ah",
    g: !s.goed ? tr("afgekeurd") : s.gezondheid === null ? "-" : nl(s.gezondheid, 0) + "%", r: nl(s.rendTotaal ?? s.rendAccu, 0) + "%",
    o: [tr("Rendement accu") + " " + nl(s.rendAccu, 1) + "%", s.temp === null ? "" : nl(s.temp, 0) + " °C", tr("eerst leeg: {c}", { c: celTekst(s.celLeeg) })].concat(s.opm.map(x => tr(x))).filter(Boolean).join(" · "), let: s.opm.length > 0 }));
const omv = omvMaanden();
pagina.omvormers = omv.length ? { maanden: omv, voet: tr("Netkant van de omvormers tegenover de JK-BMS, zonder het verlies in de accu zelf. Samen is nauwkeuriger dan laden en ontladen apart.") } : null;
const mj = (m) => m.slice(5) + "-" + m.slice(0, 4);
pagina.trend = [
    { n: tr("Gezondheid"), e: "%", d: 0, st: 1, max: 100, p: G.sessies.filter(s => s.gezondheid !== null).map(s => [datum(s.ts).slice(3), s.gezondheid]) },
    { n: tr("Rendement"), e: "%", d: 0, st: 1, max: 100, p: uitMaanden.filter(x => x.totaal !== null && x.totaal !== undefined).map(x => [mj(x.m), x.totaal]) },
    { n: tr("Weerstand"), e: " mΩ", d: 1, st: 0.5, max: null, p: uitMaanden.filter(x => x.mOhm !== null && x.mOhm !== undefined).map(x => [mj(x.m), x.mOhm]) }];
return pagina;
};
const pagina = maakPagina(false);
// Een melding blijft 15 s in de gegevens staan: volgt er meteen een nieuwe stand, dan gaat hij niet verloren
if (melding) context.set("melding", Object.assign({ ts: nu }, melding));
const laatsteMelding = context.get("melding");
if (laatsteMelding && nu - laatsteMelding.ts < 15000) pagina.melding = laatsteMelding;
const tekst = JSON.stringify(pagina);
if (tekst !== context.get("vorigePagina") || nu - (context.get("paginaTs") || 0) >= 30000) { context.set("vorigePagina", tekst); context.set("paginaTs", nu); uit[0] = { payload: pagina }; }
node.status({ fill: pagina.loopt ? "blue" : "green", shape: pagina.gepland ? "ring" : "dot", text: pagina.loopt ? `leersessie: ${S.fase}` : pagina.gepland ? `gepland ${dagHm(S.startTs)}` : L ? `${pagina.tegels[0].w}, ${L.ah} Ah` : "nog geen leersessie" });

// ---- Voor de app (build 68): robosoft/ress/accugezondheid, altijd in het Nederlands. Grafieken alleen op verzoek, die zijn groot ----
const naarApp = [];
const plannen = context.get("plannen") || {}, zinnen = (l) => l.length ? l.join(". ") + "." : null;
const AL = "Er is al een leersessie gepland of bezig.", GEEN = "Er is nog geen goedgekeurde meting.", NIET = "Dat kan niet tijdens een leersessie.", ZELFDE = "Deze waarde is al ingesteld.";
const kan = {
    plan: S ? AL : soc === null ? "De SoC is onbekend." : plannen.snel || plannen.voor ? null : geenPlan()[1],
    nu: S ? AL : plannen.nu ? zinnen(bezwaren(plannen.nu.start, plannen.nu.eind)) : "De SoC is onbekend.",
    stop: S ? null : "Er is geen leersessie gepland of bezig.",
    rendement: pagina.loopt ? NIET : !REND_OK ? GEEN : Math.round(getal(vi.rendementPct, 100)) === Math.round(laatsteGoed.rendTotaal) ? ZELFDE : null,
    capaciteit: pagina.loopt ? NIET : !CAP_OK ? GEEN : Math.abs(capNom - laatsteGoed.kwhUit) < 0.05 ? ZELFDE : null,
    instellingen: S ? NIET : null };
const uitgedund = (p) => Array.isArray(p) ? uitdunnen(p, 400) : [];
if (app && msg.topic === "app" && A.actie === "grafiek") {
    const wat = A.wat;
    const e = G.sessies.find(x => x.id === wat);
    if (e) {
        if (e.log) uit[4] = { topic: "log", doel: "app", id: e.id, filename: logBestand(e.id), app };   // antwoord volgt na het lezen
        else antwoord = Object.assign({ ok: true, let: ["Van deze leersessie zijn geen metingen bewaard."] }, inNl(() => { const b = sessieBlok(e, null, false), g = b.graf; delete b.graf; return { graf: g, sessie: b }; }));
    } else if (["snel", "voor", "nu", "loopt", "gepland"].includes(wat)) {
        const P = inNl(() => maakPagina(true));
        const g = wat === "loopt" ? (P.loopt ? P.graf : null) : wat === "gepland" ? (P.gepland ? P.graf : null) : ((P.keuzes || []).find(k => k.id === wat) || {}).graf;
        if (g) antwoord = { ok: true, graf: g }; else weiger(wat === "loopt" || wat === "gepland" ? "geenSessie" : "prijzen", () => wat === "loopt" || wat === "gepland" ? "Er is geen leersessie gepland of bezig." : S ? AL : "Voor deze keuze is nu geen plan.");
    } else weiger("ongeldig", () => "Deze leersessie is niet bekend.");
}
if (msg.topic === "log" && msg.doel === "app" && app) {
    const e = G.sessies.find(x => x.id === msg.id);
    let o = null; try { o = JSON.parse(msg.payload); } catch (x) { /* bestand weg: alleen de getallen */ }
    if (!e) weiger("ongeldig", () => "Deze leersessie is niet bekend.");
    else {
        const m = o && Array.isArray(o.p) ? { p: uitgedund(o.p), bron: o.bron || null } : null, metLog = G.sessies.filter(x => x.log);
        antwoord = Object.assign({ ok: true, let: m ? [] : ["De metingen van deze leersessie zijn niet meer te lezen."] },
            inNl(() => { const b = sessieBlok(e, m, e === metLog[metLog.length - 1]), g = b.graf; delete b.graf; return { graf: g, sessie: b }; }));
    }
}
if (antwoord) naarApp.push({ app, antwoord });
// Bij een andere stand en na een opdracht meteen; tijdens een sessie verder elke minuut, anders elke 5 minuten
const appStand = JSON.stringify([S && S.status, S && S.fase, S && S.id, S && S.startTs, G.sessies.length, G.instellingen, kan, pincodeNodig]);
const appVorig = context.get("app") || {};
if (appStand !== appVorig.stand || (app && msg.topic === "app" && A.actie && A.actie !== "grafiek") || nu - (appVorig.ts || 0) >= (pagina.loopt ? MIN : 5 * MIN)) {
    context.set("app", { stand: appStand, ts: nu });
    const P = inNl(() => maakPagina(true));
    delete P.type; delete P.graf; if (P.sessie) delete P.sessie.graf; else P.sessie = null;
    if (P.keuzes) P.keuzes = P.keuzes.map(k => { const o = Object.assign({}, k); delete o.graf; return o; });
    if (P.uitkomst && P.uitkomst.rend) { if (REND_OK) P.uitkomst.rend.waarde = Math.round(laatsteGoed.rendTotaal); else P.uitkomst.rend = null; }
    if (P.uitkomst && P.uitkomst.cap) P.uitkomst.cap.waarde = laatsteGoed.kwhUit;
    naarApp.push({ topic: "robosoft/ress/accugezondheid", retain: true, payload: JSON.stringify(Object.assign({ v: 1, ts: nu, id: S ? S.id : null, fase: S ? (S.status === "loopt" ? S.fase : "gepland") : null, pincode: pincodeNodig, kan }, P)) });
}
if (naarApp.length) uit[6] = naarApp;
return uit;
