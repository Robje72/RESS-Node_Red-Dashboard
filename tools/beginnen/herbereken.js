// Herberekenen met uitkomst (build 70). Na een klik op "Prijzen en blokken nu herberekenen" gaat de opdracht door naar 2.0 en houdt deze
// functie bij wat ervan komt: prijzen opgehaald, daarna de doorlopende planning. De klok en andere herberekeningen geven geen melding.
// Uitgangen: 1 naar 2.0 (herberekenen)  2 pop-up op het scherm dat klikte, of het antwoord aan de app
const APP = __APP__;
const TZ = global.get("ess_tijdzone") || "Europe/Amsterdam", start = Date.now();
const taal = APP ? "nl" : (global.get("ui_taal") || "nl"), woord = (global.get("ui_vertalingen") || {})[taal] || {};
const tr = (t, v) => Object.entries(v || {}).reduce((a, [k, x]) => a.split("{" + k + "}").join(x), woord[t] || t);
const hm = (ts) => new Date(ts).toLocaleTimeString("nl-NL", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });
const dmj = (ts) => { const [j, m, d] = new Date(ts).toLocaleDateString("sv-SE", { timeZone: TZ }).split("-"); return `${d}-${m}-${j}`; };
const socket = (msg._client && msg._client.socketId) || null;
const stuur = (stand, regels, extra) => {
    const p = Object.assign({ type: "herbereken", ts: Date.now(), start, socket, stand, regels }, extra || {});
    node.status({ fill: stand === "gelukt" ? "green" : stand === "mislukt" ? "red" : "blue", shape: "dot", text: `${hm(Date.now())} ${stand}` });
    if (!APP) { node.send([null, { payload: p }]); return; }
    if (stand === "bezig" || stand === "traag") return;   // de app krijgt alleen de uitkomst
    node.send([null, { opdracht: msg.opdracht, payload: { ok: stand === "gelukt", code: stand === "gelukt" ? null : (extra || {}).code || "mislukt", melding: regels.join(" "), herbereken: (extra || {}).gegevens || null } }]);
};
const BEZIG = tr("Prijzen ophalen en opnieuw berekenen…");
const loopt = context.get("loopt") || 0;
if (start - loopt < 60000) {   // tweede klik terwijl hij bezig is: niet nog een keer ophalen
    if (!APP) stuur("bezig", [BEZIG]); else node.send([null, { opdracht: msg.opdracht, payload: { ok: false, code: "bezig", melding: "Er wordt al herberekend." } }]);
    return null;
}
context.set("loopt", start);
const klaar = () => { clearInterval(klok); context.set("loopt", 0); };
const uitkomst = () => {
    const st = global.get("prijs_ophalen_status") || {}, serie = global.get("prijs_ophalen_serie") || {}, pl = global.get("planning_doorlopend") || {}, nu = Date.now();
    const inst = global.get("victron_blok_instellingen") && global.get("cyclus_instellingen");
    const vd = dmj(nu), gevraagd = ["vandaag", "morgen"].filter(d => Number(serie[d]) >= start);
    const open = gevraagd.filter(d => !(st[d] && Number(st[d].ts) >= start));
    if (!gevraagd.length || open.length) return null;
    const laatst = Math.max(...gevraagd.map(d => Number(st[d].ts)));
    const v = st.vandaag || {}, m = st.morgen || {}, uit = { regels: [], gegevens: {} };
    const dag = (naam, d) => {
        const n = (global.get("stroomprijzen_tabel_" + d.datum) || []).length;
        uit.gegevens[naam] = { ok: !!d.ok, kwartieren: n, verwacht: d.verwacht || 96, uurprijzen: !!d.uur, fout: d.fout || null };
        if (n) return tr(naam === "vandaag" ? "Prijzen vandaag: {n} van {t} kwartieren." : "Prijzen morgen: {n} van {t} kwartieren.", { n, t: d.verwacht || 96 }) + (d.uur ? " " + tr("Dit zijn uurprijzen.") : "");
        if (naam === "vandaag") return tr("Er zijn geen prijzen voor vandaag.");
        // "nog niet vrijgegeven" alleen als de bron dat zelf zegt; anders de echte fout (build 74)
        const u = Number(hm(nu).slice(0, 2)); if (u < 13) return tr("Prijzen morgen komen vanaf 13:00.");
        const waarom = /tariefformule/.test(d.fout || "") ? tr("De tariefformule klopt niet (Instellingen > 2).") : d.fout ? tr("Prijzen morgen ophalen is niet gelukt: {f}.", { f: d.fout }) : tr("Prijzen morgen zijn nog niet vrijgegeven.");
        return waarom + " " + (u < 21 ? tr("RESS probeert het elk heel uur tot 21:00 opnieuw.") : tr("Automatisch ophalen is gestopt om 21:00. Je kunt het straks zelf nog eens proberen."));
    };
    if (v.datum === vd && v.fout && !v.ok) return { fout: v.fout === "tariefformule ongeldig" ? tr("De tariefformule klopt niet (Instellingen > 2).") : tr("De prijsbron antwoordt niet: {f}.", { f: v.fout }) };
    if (!inst) return { fout: tr("RESS wacht op je instellingen (Instellingen > 1 en 2)."), code: "installatie" };
    if (!(Number(pl.berekend) >= laatst)) return nu - laatst < 6000 ? null : { fout: tr("De planning kon niet worden gemaakt.") };
    uit.regels.push(dag("vandaag", v), dag("morgen", m));
    const blok = (soort) => {
        const kw = (pl.kwartieren || []).filter(k => k.ts + 900000 > nu), a = kw.findIndex(k => k.m === soort); if (a < 0) return null;
        let b = a; while (kw[b + 1] && kw[b + 1].m === soort && kw[b + 1].ts === kw[b].ts + 900000) b++;
        return { van: kw[a].ts, tot: kw[b].ts + 900000, dag: kw[a].datum === vd ? "" : tr("morgen") + " " };
    };
    const l = blok("l"), o = blok("o");
    uit.gegevens.laden = l && { van: l.van, tot: l.tot }; uit.gegevens.ontladen = o && { van: o.van, tot: o.tot };
    uit.regels.push(l ? tr("Eerstvolgend laden: {d}{a} – {b}.", { d: l.dag, a: hm(l.van), b: hm(l.tot) }) : tr("Er staat geen laadblok gepland."));
    uit.regels.push(o ? tr("Eerstvolgend ontladen: {d}{a} – {b}.", { d: o.dag, a: hm(o.van), b: hm(o.tot) }) : tr("Er staat geen ontlaadblok gepland."));
    return uit;
};
let traag = false;
const klok = setInterval(() => {
    const r = uitkomst(), duur = Date.now() - start;
    if (r) {
        klaar();
        if (r.fout) stuur("mislukt", [r.fout, tr("De oude planning blijft gelden.")], { kop: tr("Herberekenen is niet gelukt"), code: r.code });
        else stuur("gelukt", r.regels, { kop: tr("Herberekend om {t}", { t: hm(Date.now()) }), gegevens: r.gegevens });
    } else if (duur > 90000) {
        klaar();
        stuur("mislukt", [tr("Er kwam geen antwoord van de prijsbron. Controleer de internetverbinding van de Cerbo."), tr("De oude planning blijft gelden.")], { kop: tr("Herberekenen is niet gelukt") });
    } else if (duur > 30000 && !traag) { traag = true; stuur("traag", [BEZIG, tr("Dit duurt langer dan normaal. RESS gaat op de achtergrond door.")]); }
}, 500);
context.set("klok", klok);
stuur("bezig", [BEZIG]);
return [msg, null];
