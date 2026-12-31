// Formules met een ingangsdatum (build 75, uit tools/tarieven/instellen.js). Gedeeld door 4.0 (scherm) en 6.0 (app).
// Acties: opslaan { vanaf "JJJJ-MM-DD", inkoop, verkoop, verkoopZon }, wis, overnemen (na de ingangsdatum: het worden de gewone formules van kolom 2).
// Alleen op verzoek van de gebruiker; RESS vult hier zelf nooit iets in. Geeft { uit, ok, tekst, melding }: ok is null zonder opdracht.
const TARIEVEN = (p, APP) => {
    const TZ = global.get("ess_tijdzone") || "Europe/Amsterdam", taal = APP ? "nl" : (global.get("ui_taal") || "nl"), woord = (global.get("ui_vertalingen") || {})[taal] || {};
    const tr = (t, v) => Object.entries(v || {}).reduce((a, [k, x]) => a.split("{" + k + "}").join(x), woord[t] || t);
    const vandaag = new Date().toLocaleDateString("sv-SE", { timeZone: TZ });
    const datum = (x) => new Date(x + "T12:00:00Z").toLocaleDateString(taal, { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
    // Zelfde rekenregels als bij de prijstabel: alleen getallen, p, + - * / en haakjes
    const reken = (tekst, prijs) => {
        const t = String(tekst).replace(/\s+/g, "").replace(/,/g, "."); let i = 0;
        const factor = () => { if (t[i] === "-") { i++; return -factor(); } if (t[i] === "+") { i++; return factor(); } if (t[i] === "(") { i++; const v = som(); if (t[i] !== ")") throw new Error(")"); i++; return v; } if (/p/i.test(t[i] || "")) { i++; return prijs; }
            const x = /^(\d+(\.\d*)?|\.\d+)/.exec(t.slice(i)); if (!x) throw new Error("teken"); i += x[0].length; return Number(x[0]); };
        const product = () => { let v = factor(); while (t[i] === "*" || t[i] === "/") { const o = t[i++], r = factor(); v = o === "*" ? v * r : v / r; } return v; };
        const som = () => { let v = product(); while (t[i] === "+" || t[i] === "-") { const o = t[i++], r = product(); v = o === "+" ? v + r : v - r; } return v; };
        const v = som(); if (i < t.length || !Number.isFinite(v)) throw new Error("formule"); return v;
    };
    const uitkomst = (f) => { try { return Math.round(reken(f, 0.1) * 1e5) / 1e5; } catch (e) { return null; } };
    let T = global.get("tarief_instellingen") || {}, melding = null, ok = null;
    const fout = (t, v) => { melding = { fout: true, tekst: tr(t, v) }; ok = false; };
    if (p.actie === "opslaan") {
        const v = p.velden || {}, f = ["inkoop", "verkoop", "verkoopZon"].map(k => String(v[k] ?? "").trim()), d = String(v.vanaf || "").trim(), NAAM = ["Formule inkoop", "Formule verkoop", "Formule verkoop (inclusief zonnebonus)"];
        const slecht = f.findIndex(x => !x || x.length > 199 || uitkomst(x) === null), echt = /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d + "T12:00:00Z")) && new Date(d + "T12:00:00Z").toISOString().slice(0, 10) === d;
        if (!echt) fout("Kies eerst de datum waarop de formules ingaan.");
        else if (d < vandaag && d !== T.volgendVanaf) fout("De ingangsdatum ligt in het verleden.");
        else if (slecht >= 0) fout("{f}: vul een geldige formule in.", { f: tr(NAAM[slecht]) });
        else { T = Object.assign({}, T, { volgendVanaf: d, volgendInkoop: f[0], volgendVerkoop: f[1], volgendVerkoopZon: f[2] }); ok = true; melding = { fout: false, tekst: tr("Opgeslagen.") }; }
    } else if (p.actie === "wis") {
        T = Object.assign({}, T); for (const k of ["volgendVanaf", "volgendInkoop", "volgendVerkoop", "volgendVerkoopZon"]) delete T[k];
        ok = true; melding = { fout: false, tekst: tr("Gewist.") };
    } else if (p.actie === "overnemen") {
        if (!T.volgendVanaf || T.volgendVanaf > vandaag) fout("Dit kan pas als de formules zijn ingegaan.");
        else {
            T = Object.assign({}, T, { vorigeTot: T.volgendVanaf, vorigeInkoop: T.formulaInkoop, vorigeVerkoop: T.formulaVerkoop, vorigeVerkoopZon: T.formulaVerkoopZonnebonus, formulaInkoop: T.volgendInkoop, formulaVerkoop: T.volgendVerkoop, formulaVerkoopZonnebonus: T.volgendVerkoopZon });
            for (const k of ["volgendVanaf", "volgendInkoop", "volgendVerkoop", "volgendVerkoopZon"]) delete T[k];
            ok = true; melding = { fout: false, tekst: tr("Opgeslagen.") };
        }
    }
    if (ok) global.set("tarief_instellingen", T);
    const vanaf = T.volgendVanaf || null, actief = !!vanaf && vandaag >= vanaf, regels = []; let letOp = null;
    if (!vanaf) regels.push(tr("Niets ingevuld: de gewone formules blijven gelden."));
    else if (actief) regels.push(tr("Deze formules gelden sinds {d}. Met de knop Overnemen zet je ze bij de gewone formules.", { d: datum(vanaf) }));
    else regels.push(tr("Tot en met de dag ervoor gelden de gewone formules. Vanaf {d} gelden deze.", { d: datum(vanaf) }));
    const eb = Number(T.energiebelasting);
    const over = vandaag > "2027-01-01" ? vandaag : "2027-01-01", nieuw27 = vanaf && over >= vanaf, V27 = [nieuw27 ? T.volgendVerkoop : T.formulaVerkoop, nieuw27 ? T.volgendVerkoopZon : T.formulaVerkoopZonnebonus].map(f => String(f || "").replace(/\s+/g, "").replace(/,/g, "."));   // wat er in 2027 geldt
    const btw = String(Number((1 + (Number(T.btwPct) || 21) / 100).toFixed(4)));
    if (vandaag >= "2026-12-01" && vandaag < "2027-07-01" && V27.some(f => (eb > 0 && f.includes(String(eb))) || f.includes("*" + btw))) letOp = tr("Let op: vanaf 1 januari 2027 krijg je als particulier over teruglevering meestal geen btw en energiebelasting meer. In je formules voor verkoop zit dat nog wel. Kijk na wat je leverancier vergoedt.");
    if (letOp) regels.push(letOp);
    // Voor de kolom, naast de klikbare tekst: alleen als er iets gepland of ingegaan is
    const kort = !vanaf ? null : actief ? tr("Nieuwe formules gelden sinds {d}.", { d: datum(vanaf) }) : tr("Gepland vanaf {d}.", { d: datum(vanaf) });
    // Maximum van de zonnebonus (build 78): hoeveel er dit kalenderjaar al gebruikt is
    const zb = global.get("zonnebonus_teller"), maxKwh = Number(T.zonnebonusMaxKwh) > 0 ? Number(T.zonnebonusMaxKwh) : null, zj = maxKwh && zb && zb.max === maxKwh ? zb.jaren[vandaag.slice(0, 4)] || null : null, heel = (x) => Math.round(x).toLocaleString(taal);
    const bonus = !maxKwh ? null : { maxKwh, kwh: zj ? zj.kwh : null, vol: zj ? zj.vol : null, zonderDagen: zj ? zj.zonder : null,
        tekst: !zj ? tr("De teller begint binnen een paar minuten.") : tr("Dit jaar gebruikt: {a} van {b} kWh.", { a: heel(zj.kwh), b: heel(maxKwh) }) + (zj.vol ? " " + tr("Maximum bereikt op {d}: tot 1 januari geldt de gewone formule.", { d: datum(new Date(zj.vol).toLocaleDateString("sv-SE", { timeZone: TZ })) }) : "") + (zj.zonder ? " " + tr("Van {n} dagen zijn geen metingen; die tellen niet mee.", { n: zj.zonder }) : "") };
    return { ok, melding, tekst: melding ? melding.tekst : "", uit: { type: "tarieven", vanaf, inkoop: T.volgendInkoop || null, verkoop: T.volgendVerkoop || null, verkoopZon: T.volgendVerkoopZon || null, actief, regels, kort, let: letOp, bonus,
        bij10ct: vanaf ? [uitkomst(T.volgendInkoop), uitkomst(T.volgendVerkoop), uitkomst(T.volgendVerkoopZon)] : null } };
};
