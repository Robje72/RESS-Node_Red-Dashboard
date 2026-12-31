// Voor alle pagina's (build 69): het scherm "RESS staat uit" en het blokkeren van de knoppen zolang een leersessie loopt. Teksten in de taal van het dashboard.
// Elke 5 s, versturen bij een wijziging. Een nieuw scherm krijgt vanzelf het laatste bericht.
const H = global.get("ress_hoofdschakelaar"), nu = Date.now(), TZ = global.get("ess_tijdzone") || "Europe/Amsterdam";
const taal = global.get("ui_taal") || "nl", woord = (global.get("ui_vertalingen") || {})[taal] || {};
const tr = (t, v) => Object.entries(v || {}).reduce((a, [k, x]) => a.split("{" + k + "}").join(x), woord[t] || t);
const hm = (ts) => new Date(ts).toLocaleTimeString("nl-NL", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });
const p = { type: "ress", uit: null, leer: null };
if (H && H.aan === false) {
    const D = global.get("dess_cerbo"), L = global.get("ress_losgelaten") || {}, T = global.get("ress_uit_timer") || {}, S = global.get("stat_vandaag") || {}, vi = global.get("victron_blok_instellingen") || {};
    const dess = !!(D && D.mode !== 0), min = Number(vi.dessMinSocPct) >= 5 ? Math.min(100, Math.round(Number(vi.dessMinSocPct))) : 10;
    const fout = (L.waarden || []).filter(x => !x.ok), onb = fout.filter(x => x.onbekend).map(x => tr(x.naam)).join(", ");
    const d = new Date(H.uitSinds).toLocaleDateString("nl-NL", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" });
    const kwh = (l, x) => ({ l: tr(l), w: x === null || x === undefined ? "-" : x.toFixed(1).replace(".", ",") + " kWh" });
    p.uit = {
        kop: tr("RESS staat uit"), sinds: tr("Uitgezet op {d} om {t}.", { d, t: hm(H.uitSinds) }),
        wat: dess ? tr("Victron regelt de accu zelf met Dynamic ESS (VRM).") : tr("Victron regelt de accu zelf: eigen verbruik, tot {n}% SoC.", { n: min }),
        dess: { l: "Dynamic ESS", w: tr(!D ? "onbekend" : dess ? "aan" : "uit") + (D && D.mode > 1 ? ` (${tr("stand {n}", { n: D.mode })})` : "") },
        los: L.klaar ? (onb ? { k: "let", t: tr("Niet teruggezet, waarde onbekend: {n}", { n: onb }) } : { k: "ok", t: L.dess ? tr("Dynamic ESS stond aan: RESS heeft niets gewijzigd") : tr("Alle instellingen van RESS zijn losgelaten") })
            : L.traag ? { k: "fout", t: tr("Nog niet teruggezet: {n}. RESS blijft het proberen.", { n: fout.filter(x => !x.onbekend).map(x => tr(x.naam)).join(", ") }) } : { k: "let", t: tr("Bezig met loslaten...") },
        timer: T.stopt > nu ? tr("De auto stopt nog om {t} (laadtimer).", { t: hm(T.stopt) }) : tr("De laadtimer van de app start niet zolang RESS uit staat."),
        stat: { kop: tr("Statistieken meet door"), sub: S.ts ? tr("Laatste meting {t} · vandaag", { t: hm(S.ts) }) : tr("Nog geen meting"),
            rij: [kwh("Zon", S.zon), kwh("Verbruik", S.verbruik), kwh("Van het net", S.vanNet), kwh("Naar het net", S.naarNet), kwh("Accu geladen", S.geladen), kwh("Accu ontladen", S.ontladen)].concat(S.auto === null || S.auto === undefined ? [] : [kwh("Laadpaal", S.auto)]) },
        hoe: tr("Aanzetten kan alleen in Node-RED: tabblad 0. Toegang, bovenste groep, RESS AAN."),
    };
}
const l = global.get("accu_leersessie_sturing");
if (!p.uit && l && nu - Number(l.ts) < 60000) p.leer = {
    kop: tr("Leersessie loopt"),
    tekst: tr("De accu wordt nu getest: {w}, klaar rond {t}. Deze knop werkt weer als de leersessie klaar is, of als je hem stopt.", { w: tr(l.modus === "laden" ? "laden" : l.modus === "ontladen" ? "ontladen" : "rust"), t: l.klaar ? hm(l.klaar) : "-" }),
    beheer: tr("Een beheerder kan de leersessie stoppen."), naar: tr("Naar de leersessie"), sluit: tr("Sluiten") };
const tekst = JSON.stringify(p);
if (tekst === context.get("vorige") && msg.topic !== "verbonden") return null;
context.set("vorige", tekst);
node.status({ fill: p.uit ? "red" : p.leer ? "yellow" : "green", shape: "dot", text: p.uit ? "RESS staat uit" : p.leer ? "leersessie: knoppen dicht" : "gewoon" });
return { payload: p };
