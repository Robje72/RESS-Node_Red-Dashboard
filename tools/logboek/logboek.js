// Logboek op de SD-kaart (build 74, uit tools/logboek/logboek.js). Kijkt elke 5 s wat er veranderd is en geeft regels aan de toegangsmodule (1.2.9), die ze
// elk kwartier in één keer op de kaart zet. Leest alleen; de sturing merkt er niets van. Zonder kaart gebeurt er niets.
// Alleen vaste velden, nooit hele berichten of adressen van internetdiensten: daar kunnen sleutels en coördinaten in staan. Accountnamen haalt de module eruit.
// Regel: { t: tijd, s: soort, kop, tekst, ... }  soort: start, prijzen, planning, kwartier, minuut, opdracht, bediening, melding, fout
const O = (global.get("ressToegang") || {}).opslag, wachtrij = global.get("ress_log") || [];
if (!O || typeof O.log !== "function") { global.set("ress_log", []); node.status({ fill: "grey", shape: "ring", text: "vraagt toegangsmodule 1.2.9" }); return null; }
const nu = Date.now(), TZ = global.get("ess_tijdzone") || "Europe/Amsterdam", C = context.get("c") || {}, eerst = !C.klaar;
if (!eerst && nu - (C.ts || 0) < 3000) return null;
const getal = (x) => (x === null || x === undefined || x === "" || !Number.isFinite(Number(x))) ? null : Number(x), r1 = (x) => x === null ? null : Math.round(x * 10) / 10, r3 = (x) => x === null ? null : Math.round(x * 1000) / 1000;
const hm = (ts) => new Date(ts).toLocaleTimeString("nl-NL", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }), dm = (ts) => new Date(ts).toLocaleDateString("nl-NL", { timeZone: TZ, day: "2-digit", month: "2-digit" }), kom = (x) => String(x).replace(".", ",");
// Bekende geheimen en namen uit vrije tekst (meldingen): portal-id, VRM, sleutels van internetdiensten, adres en autoprofielen
const geheim = [global.get("cerbo_portal"), ...["vrm_instellingen", "locatie_instellingen"].flatMap(k => Object.values(global.get(k) || {})), ...Object.values((global.get("api_instellingen") || {}).sleutels || {}),
    ...["prijzen", "zon"].flatMap(k => { const a = (global.get("api_instellingen") || {})[k] || {}; return [a.key, a.apiKey, a.sleutel, a.token]; })]
    .filter(x => (typeof x === "string" || typeof x === "number") && String(x).trim().length > 3 && !/^(https?:|true$|false$)/.test(String(x))).map(String);
const autos = ((global.get("ev_instellingen") || {}).autos || []).map(a => String(a.naam || "").trim()).filter(x => x.length > 2);
const schoon = (t) => geheim.reduce((a, g) => a.includes(g) ? a.split(g).join("***") : a, String(t ?? "").replace(/https?:\/\/\S+/g, "(adres)").split(new RegExp(autos.map(x => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") || "$^")).join("auto")).slice(0, 400);
let meteen = eerst; const regels = [], zet = (s, o, t) => regels.push(Object.assign({ t: t || nu, s }, o));
const st = global.get("ess_huidige_status") || {}, RESS = global.get("ress_hoofdschakelaar"), uit = !!(RESS && RESS.aan === false), L = global.get("accu_omvormer_live") || {}, lv = (k) => L[k] && nu - L[k].ts < 120000 ? getal(L[k].v) : null;
const vers = (o) => o && nu - Number(o.ts) < 120000 ? getal(o.w) : null, ev = global.get("ev_laadpaal"), pd = global.get("planning_doorlopend") || {}, NAAM = { l: "laden", o: "ontladen", w: "wacht" }, TOON = { laden: "Laden", ontladen: "Ontladen", wacht: "Wachtstand" };

// ---- start ----
if (eerst) {
    if (!global.get("ress_hoofdschakelaar") && nu - (C.wacht || nu) < 30000) { C.wacht = C.wacht || nu; context.set("c", C); return null; }   // eerst de opgeslagen stand laten inlezen
    const g = global.get("ress_geheugen") || {}, vorig = getal(g.bewaardTs), min = vorig ? Math.round((nu - vorig) / 60000) : null;
    zet("start", { kop: "RESS gestart", tekst: [(global.get("ess_build") || "").split(" · Release")[0], "toegangsmodule " + ((global.get("ressToegang") || {}).versie || "-"), min !== null ? `${min} minuten stil geweest` : null, (g.terug || []).length ? "Ingelezen: " + g.terug.join(", ") : null].filter(Boolean).join(". ") + ".", min, terug: g.terug || [] });
}
// ---- prijzen: elke ophaalpoging met uitkomst, en de prijzen zelf ----
const ps = global.get("prijs_ophalen_status") || {}, bron = ((global.get("api_instellingen") || {}).prijzen || {}).naam || "EnergyZero"; C.ps = C.ps || {};
for (const d of ["vandaag", "morgen"]) {
    const s = ps[d]; if (!s || !s.ts || C.ps[d] === s.ts) continue; C.ps[d] = s.ts;
    zet("prijzen", { kop: s.ok ? `Prijzen van ${d} binnen` : `Prijzen van ${d} niet binnen`, tekst: s.ok ? `${s.kwartieren || 0} van ${s.verwacht || 96} kwartieren van ${bron}.` + (s.uur ? " Dit zijn uurprijzen." : "") : (s.fout ? `${bron}: ${schoon(s.fout)}.` : `${bron} heeft ze nog niet vrijgegeven.`) + (s.volgende ? ` Volgende poging ${String(s.volgende).slice(-5)}.` : ""),
        ok: !!s.ok, datum: s.datum || null, fout: s.fout ? schoon(s.fout) : null, poging: getal(s.poging) }, Number(s.ts));
    if (!s.ok && s.fout) meteen = true;
    const T = global.get("stroomprijzen_tabel_" + s.datum); if (!s.ok || !Array.isArray(T) || !T.length) continue;
    const som = [s.datum, T.length, T.reduce((a, r) => a + Number(r.basis_prijs || 0), 0).toFixed(5), T.reduce((a, r) => a + Number(r.prijs_inkoop_zonneplan || 0), 0).toFixed(4)].join("|"); if (C.ps[d + "T"] === som) continue; C.ps[d + "T"] = som;
    Object.assign(regels.at(-1), { van: Number(T[0].start_ts), kaal: T.map(r => getal(r.basis_prijs) === null ? null : Math.round(r.basis_prijs * 1e5) / 1e5), inkoop: T.map(r => r3(getal(r.prijs_inkoop_zonneplan))), verkoop: T.map(r => r3(getal(r.prijs_verkoop_zonneplan))) });
}
// ---- planning: bij elke wijziging, met de aanleiding ----
if (pd.berekend && pd.berekend !== C.pd) {
    C.pd = pd.berekend; const K = (pd.kwartieren || []).filter(k => k.ts + 900000 > nu), kern = K.map(k => k.m), oud = C.kern || null;
    const vergelijk = K.filter(k => k.m !== "w").map(k => k.ts + k.m).join();
    if (vergelijk !== C.kern) {
        const blokken = (m) => { const r = []; K.forEach(k => { if (k.m !== m) return; const l = r.at(-1); if (l && l.tot === k.ts) { l.tot = k.ts + 900000; l.soc = k.socNa; } else r.push({ van: k.ts, tot: k.ts + 900000, soc: k.socNa }); }); return r; };
        const l = blokken("l"), o = blokken("o"), zin = (b) => b.slice(0, 4).map(x => `${dm(x.van) === dm(nu) ? "" : dm(x.van) + " "}${hm(x.van)}–${hm(x.tot)}`).join(", ") + (b.length > 4 ? " …" : ""), bal = pd.balans && pd.balans.dag;
        const prijsTs = [C.ps.vandaagT, C.ps.morgenT].join(), aan = eerst ? "start" : prijsTs !== C.pPrijs ? "nieuwe prijzen" : pd.evSleutel !== C.pEv ? "slim laden" : (bal || null) !== (C.pBal || null) ? "wekelijks vol laden" : K.some(k => k.leer) ? "leersessie" : "nieuwe berekening";
        const eind = K.length ? hm(K.at(-1).ts + 900000) : "-", morgen = (global.get("prijs_bewaker") || {}).morgen;
        zet("planning", { kop: l.length || o.length ? "Nieuwe planning" : "Nieuwe planning: geen laadblok", tekst: `Aanleiding: ${aan}. ` + (l.length ? `Laden ${zin(l)}, tot ${Math.round(Math.max(...l.map(x => x.soc)))}%. ` : `Niet laden: ${morgen && !morgen.ok ? `de prijzen lopen maar tot ${eind}` : "geen kwartier is voordelig genoeg"}. `) + (o.length ? `Ontladen ${zin(o)}.` : "Niet ontladen: het prijsverschil is te klein."),
            aanleiding: aan, van: K.length ? K[0].ts : null, m: kern.join(""), kwh: K.map(k => r1(getal(k.kwh))), soc: K.map(k => r1(getal(k.socNa))), huis: K.map(k => r3(getal(k.c))), zon: K.map(k => r3(getal(k.z))), prijsTot: K.length ? K.at(-1).ts + 900000 : null });
        C.kern = vergelijk; C.pPrijs = prijsTs; C.pEv = pd.evSleutel; C.pBal = bal || null;
    }
}
// ---- kwartier: gepland naast gedaan ----
const q = Math.floor(nu / 900000) * 900000, lop = global.get("stat_lopend");
if (C.q && q !== C.q.ts && nu - q > 8000) {
    const w = C.q, rec = ((global.get("stat_data") || {})[new Date(w.ts).toLocaleDateString("sv-SE", { timeZone: TZ }).slice(0, 7)] || {})[w.ts] || w.rec || [], kwh = (...i) => rec.length ? r3(i.reduce((a, x) => a + (Number(rec[x]) || 0), 0) / 1000) : null;
    const hoofd = Object.entries(w.standen).sort((a, b) => b[1] - a[1])[0], gedaan = uit ? "uit" : hoofd ? hoofd[0] : null, P = w.plan, afw = P && gedaan && gedaan !== NAAM[P.m] && gedaan !== "uit";
    zet("kwartier", { kop: afw ? `Gepland ${TOON[NAAM[P.m]]}, gedaan ${TOON[gedaan] || gedaan}` : `Kwartier ${hm(w.ts)}–${hm(w.ts + 900000)}`, tekst: schoon(w.reden || ""), q: w.ts, plan: P ? P.m : null, gedaan, afw: !!afw, soc: [r1(getal(rec[8]) ?? getal(global.get("battery_soc"))), P ? P.soc : null], net: [kwh(0, 1) === null ? null : r3(kwh(0, 1) - kwh(4, 6)), P ? P.net : null],
        zon: [kwh(2, 3, 4), P ? P.z : null], huis: [kwh(0, 2, 5) === null ? null : r3(kwh(0, 2, 5) - (kwh(7) || 0)), P ? P.c : null], accu: [kwh(1, 3) === null ? null : r3(kwh(1, 3) - kwh(5, 6)), P ? P.kwh : null], auto: getal(rec[7]) === null ? null : kwh(7), prijs: P ? [r3(getal(P.ink)), r3(getal(P.ver))] : null }, w.ts + 899000);   // hoort bij de dag waarin het kwartier viel
    C.q = null;
}
if (!C.q) { const k = (pd.kwartieren || []).find(x => x.ts === q); C.q = { ts: q, standen: {}, reden: "", plan: k ? { m: k.m, soc: k.socNa, kwh: getal(k.kwh), c: getal(k.c), z: getal(k.z), net: k.kwh !== null && k.c !== null ? r3(Number(k.c) - Number(k.z || 0) + Number(k.kwh)) : null, ink: k.inkoop, ver: k.verkoop } : null }; }
{ const m = String(st.modus || "").replace(/_.*/, "").replace(/^neutraal$/i, "wacht"); if (m && nu - q < 900000) { C.q.standen[m] = (C.q.standen[m] || 0) + 1; C.q.reden = st.omschrijving || ""; } if (lop && lop.q === q) C.q.rec = lop.rec; }
// ---- laden gepland, maar de accu laadt niet (build 81): na 2 minuten in het kwartier een minuut lang geen laadvermogen. Een regel per kwartier, en een als het weer goed gaat ----
{
    const P = C.q && C.q.plan, soc = getal(global.get("battery_soc")), w = getal(global.get("battery_power_w"));
    const moet = P && P.m === "l" && !uit && global.get("ess_ingeschakeld") !== true && w !== null && nu - q > 120000 && !(soc !== null && P.soc !== null && soc >= P.soc - 1.5);
    if (moet && w < 300) C.nl = C.nl || nu; else C.nl = null;
    if (C.nl && nu - C.nl >= 60000 && C.q.gemist !== true) {
        C.q.gemist = true; C.gemist = true;
        zet("melding", { kop: "Laden gepland, maar de accu laadt niet", tekst: `Kwartier ${hm(q)}–${hm(q + 900000)}. Accu ${soc === null ? "-" : Math.round(soc) + "%"}, gepland ${P.soc === null ? "-" : Math.round(P.soc) + "%"}. ` + schoon(st.omschrijving || ""), niveau: "waarschuwing", code: "laadt_niet", q, soc: [r1(soc), P.soc] });
    } else if (C.gemist && moet && w >= 300) { C.gemist = false; zet("melding", { kop: "De accu laadt weer volgens de planning", tekst: `Kwartier ${hm(q)}–${hm(q + 900000)}.`, niveau: "info", code: "laadt_weer", q }); }
}
// ---- minuut: de metingen ----
const mi = Math.floor(nu / 60000);
if (mi !== C.min) {
    C.min = mi; const net = ["netL1", "netL2", "netL3"].map(lv).filter(x => x !== null), J = global.get("jk_bms"), j = J && nu - Number(J.ts) < 120000 ? J : null, g = global.get("gx_limieten") || {}, W = (x) => x === null ? null : Math.round(x);
    zet("minuut", { m: uit ? "uit" : String(st.modus || "") || null, sp: uit ? null : getal(st.gridSetpointW), ms: uit ? null : getal(st.minSocPct), net: net.length ? W(net.reduce((a, b) => a + b, 0)) : null, huis: W(vers(global.get("huisverbruik_ac"))), zon: W(vers(global.get("pv_vermogen"))), accu: W(getal(global.get("battery_power_w"))), soc: r1(getal(global.get("battery_soc"))),
        v: lv("spanning"), a: lv("stroom"), cvl: j ? getal(j.cvl) : null, ccl: j ? getal(j.ccl) : null, dcl: j ? getal(j.dcl) : null, cel: j && Array.isArray(j.cel) ? j.cel.map(x => r3(getal(x))) : null, lim: [g.maxChargePower, g.maxDischargePower, g.dvccMaxChargeCurrent, g.maxFeedInPower].map(getal), ev: ev && nu - Number(ev.ts) < 600000 ? [W(getal(ev.w)), getal(ev.status), getal(ev.a)] : null });
}
// ---- opdrachten (van de poorten vlak voor de uitgangen) en bediening ----
global.set("ress_log", wachtrij.filter(x => x.s === "opdracht" && nu - x.t < 4000));   // eerst zien wat de Cerbo teruggeeft
const gx = global.get("gx_teruglezen") || {}, lim = global.get("gx_limieten") || {}, terugVan = (n) => /setpoint/i.test(n) ? getal(gx.setpoint) : /min(imum)? soc/i.test(n) ? getal(gx.minSoc) : /laadvermogen/i.test(n) ? getal(lim.maxChargePower) : /omvormervermogen/i.test(n) ? getal(lim.maxDischargePower) : /laadstroom/i.test(n) ? getal(lim.dvccMaxChargeCurrent) : /teruglevering/i.test(n) ? getal(lim.maxFeedInPower) : null;
for (const x of wachtrij) {
    if (x.s === "opdracht") { if (nu - x.t < 4000) continue; const t = terugVan(x.naam), eh = (/\((W|A|%)\)/.exec(x.naam) || [])[1] || "", w = (v) => v === null || v === undefined ? "-" : `${v}${eh === "%" ? "%" : eh ? " " + eh : ""}`;
        zet("opdracht", { kop: `${x.naam.replace(/ \((W|A|%)\)$/, "")}: ${w(x.naar)}`, tekst: `Was ${w(x.van)}.` + (t !== null ? ` De Cerbo meldt ${w(t)}.` : "") + (x.reden ? ` ${schoon(x.reden)}` : ""), van: x.van ?? null, naar: x.naar ?? null, terug: t }, x.t); }
    else if (x.s === "bediening") zet("bediening", { kop: schoon(x.wat), tekst: [x.waar === "app" ? "App" : "Dashboard", typeof x.rol === "string" && x.rol ? x.rol[0].toUpperCase() + x.rol.slice(1) : null, x.actie].filter(Boolean).join(", ") + ".", waar: x.waar, rol: x.rol || null, actie: x.actie || null }, x.t);
}
// ---- gewijzigde instellingen: alleen velden met een getal, aan/uit of een tijd ----
const INST = { victron_blok_instellingen: "Accu en veiligheid", cyclus_instellingen: "Cyclus", stat_instellingen: "Gegevens" }, waarde = (v) => typeof v === "number" || typeof v === "boolean" || (typeof v === "string" && /^(-?\d+([.,]\d+)?|\d{1,2}:\d{2}|cerbo|vrm)$/.test(v));
const VELDNAAM = /*__NAMEN__*/{}, toon = (v) => v === undefined || v === null ? "-" : v === true ? "aan" : v === false ? "uit" : typeof v === "number" ? kom(v) : String(v);
const inst = {}; for (const g in INST) for (const [k, v] of Object.entries(global.get(g) || {})) if (waarde(v)) inst[g + "." + k] = v;
if (C.inst) for (const k of new Set([...Object.keys(C.inst), ...Object.keys(inst)])) if (String(C.inst[k]) !== String(inst[k]) && !/gemeten|bijgewerkt|ts$/i.test(k)) { const [g, veld] = k.split("."); zet("bediening", { kop: `Instelling gewijzigd: ${VELDNAAM[veld] || veld}`, tekst: `${INST[g]}. Van ${toon(C.inst[k])} naar ${toon(inst[k])}.`, veld, van: C.inst[k] ?? null, naar: inst[k] ?? null }); }
if (Object.keys(inst).length) C.inst = inst;
// ---- hoofdschakelaar, laadpaal ----
if (RESS && C.aan !== undefined && C.aan !== !uit) zet("bediening", { kop: uit ? "RESS uitgezet" : "RESS aangezet", tekst: "" }); if (RESS) C.aan = !uit;
{ const s = ev ? getal(ev.status) : null, T = { 0: "auto niet aangesloten", 1: "auto aangesloten", 2: "laadt", 3: "auto vol" }; if (s !== null && s !== C.ev) { if (C.ev !== undefined) zet("opdracht", { kop: "Laadpaal: " + (T[s] || "stand " + s), tekst: getal(ev.a) !== null ? `Ingesteld op ${ev.a} A.` : "", van: C.ev, naar: s }); C.ev = s; } }
// ---- meldingen en fouten ----
{ const M = global.get("ess_meldingen") || [], vanaf = C.mel ?? nu - 60000; M.filter(x => x && x.ts > vanaf && x.ts <= nu).reverse().forEach(x => { zet(x.niveau === "fout" ? "fout" : "melding", { kop: schoon(x.tekst), tekst: schoon(x.bron) + ".", niveau: x.niveau || "info" }, x.ts); if (x.niveau === "fout") meteen = true; }); C.mel = M.length ? Math.max(vanaf, ...M.map(x => x && x.ts <= nu ? x.ts : 0)) : vanaf; }

regels.sort((a, b) => a.t - b.t).forEach((r, i) => O.log(r, meteen && i === regels.length - 1));
C.klaar = true; C.ts = nu; context.set("c", C);
const k = typeof O.kaart === "function" ? O.kaart() : null, lb = k && k.logboek;
node.status(lb && lb.aan ? { fill: "green", shape: "dot", text: `op de SD-kaart${lb.mb !== null ? ", " + kom(lb.mb) + " MB" : ""}` } : { fill: "grey", shape: "dot", text: "geen SD-kaart in gebruik: geen logboek" });
return null;
