// Instellingen > 9. Externe apparaten (build 78, uit tools/esp32/instellen.js): externe apparaten koppelen en tonen. Gedeeld door 4.0 (scherm) en 6.0 (app).
// Opdrachten: { actie: "koppel" | "ontkoppel", id }, { actie: "naam", id, naam }, { actie: "opslaan", velden: { geldigUur (1..48) } }. De lezersleutel loopt nooit hierlangs: het scherm maakt hem rechtstreeks bij de toegangsmodule.
const ESP32 = (p, APP) => {
    const nu = Date.now(), TZ = global.get("ess_tijdzone") || "Europe/Amsterdam", taal = APP ? "nl" : (global.get("ui_taal") || "nl"), woord = (global.get("ui_vertalingen") || {})[taal] || {};
    const tr = (t, v) => Object.entries(v || {}).reduce((a, [k, x]) => a.split("{" + k + "}").join(x), woord[t] || t), eigen = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
    const E = global.get("esp") || {}, info = E.info || {}, stand = E.stand || {}, lijst = () => (global.get("victron_blok_instellingen") || {}).espGekoppeld || [];
    const zet = (x) => global.set("victron_blok_instellingen", Object.assign({}, global.get("victron_blok_instellingen") || {}, x));
    let melding = null; const goed = (t, v) => { melding = { fout: false, tekst: tr(t, v) }; }, fout = (t) => { melding = { fout: true, tekst: tr(t) }; };
    const id = typeof p.id === "string" ? p.id : "", L0 = lijst(), oud = L0.find(x => x.id === id);
    if (p.actie === "koppel") {
        if (!eigen(info, id)) fout("Dit apparaat is niet gevonden."); else if (info[id].teNieuw) fout("Dit apparaat vraagt een nieuwere versie van RESS."); else if (oud) goed("Dit apparaat is al gekoppeld."); else if (L0.length >= 10) fout("Er kunnen tien apparaten gekoppeld zijn.");
        else { zet({ espGekoppeld: L0.concat({ id, naam: info[id].naam, sinds: nu }) }); goed("{n} is gekoppeld.", { n: info[id].naam }); }
    } else if (p.actie === "ontkoppel") {
        if (!oud) fout("Dit apparaat is niet gevonden.");
        else { zet({ espGekoppeld: L0.filter(x => x !== oud) }); if (eigen(stand, id)) { stand[id].w = null; stand[id].ts = null; global.set("esp", E); } goed("{n} is ontkoppeld.", { n: oud.naam }); }
    } else if (p.actie === "naam") {
        const n = String(p.naam || "").trim(); if (!oud) fout("Dit apparaat is niet gevonden."); else if (!n || n.length > 40) fout("Vul een naam in van 1 tot en met 40 tekens.");
        else { zet({ espGekoppeld: L0.map(x => x === oud ? Object.assign({}, x, { naam: n }) : x) }); goed("Opgeslagen."); }
    } else if (p.actie === "opslaan") {
        const g = (p.velden || {}).geldigUur, u = Number(g);
        if (g === "" || g === null || !Number.isInteger(u) || u < 1 || u > 48) fout("De geldigheid van een meting is 1 tot en met 48 uur."); else { zet({ evMetingGeldigUur: u }); goed("Opgeslagen."); }
    }
    const vi = global.get("victron_blok_instellingen") || {}, T = global.get("ressToegang"), L = T && T.lezers, lz = L ? L.stand().oprit || null : null, O = global.get("ev_obd") || {}, land = taal === "en" ? "en-GB" : taal;
    const wanneer = (ts) => ts ? new Date(ts).toLocaleString(land, { timeZone: TZ, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).replace(",", "") : null;
    const toon = (f, x) => x === null || x === undefined ? null : f.type === "getal" ? Number(x).toLocaleString(land, { maximumFractionDigits: f.dec }) + (f.eenheid ? " " + f.eenheid : "") : f.type === "aan" ? tr(x ? "aan" : "uit") : f.type === "tijd" ? wanneer(x) : tr(f.type === "keuze" ? f.opties[x] : x);
    // Een OBD2-lezer heeft maar een laatste wil, op robosoft/ress/auto/lezer: is die offline, dan is het apparaat dat ook
    const apparaten = lijst().map(k => {
        const i = eigen(info, k.id) ? info[k.id] : null, s = eigen(stand, k.id) ? stand[k.id] : {}, oudMs = Math.max(120000, 3 * ((i && i.interval) || 60) * 1000), vers = !!s.ts && nu - s.ts <= oudMs;
        return { id: k.id, teNieuw: !!(i && i.teNieuw), naam: k.naam, merk: i ? tr(i.merk) : "", firmware: i ? i.firmware : "", functies: i ? i.functies : [], leeg: !!s.w && Object.keys(s.w).length > 0 && Object.values(s.w).every(x => x === null), viaWeg: !!(i && i.via && eigen(stand, i.via) && stand[i.via].online === false), online: i && i.via && eigen(stand, i.via) && stand[i.via].online === false ? false : i && i.functies.includes("auto-obd2") && O.lezer && O.lezer.online === false ? false : s.online === undefined ? null : s.online, vers, ts: s.ts || null, tijd: wanneer(s.ts),
            velden: i ? i.velden.map(f => ({ id: f.id, naam: tr(f.naam), groep: tr(f.groep), type: f.type, eenheid: f.eenheid, hoofd: f.hoofd, let: !!(f.goed && s.w && eigen(s.w, f.id) && s.w[f.id] !== null && !f.goed.includes(s.w[f.id])), waarde: s.w && eigen(s.w, f.id) ? s.w[f.id] : null, tekst: toon(f, s.w && eigen(s.w, f.id) ? s.w[f.id] : null) })) : [] };
    });
    const nieuw = Object.keys(info).filter(x => !lijst().some(k => k.id === x)).map(x => ({ id: x, naam: info[x].naam, merk: tr(info[x].merk), firmware: info[x].firmware, aantal: info[x].velden.length, teNieuw: !!info[x].teNieuw, online: eigen(stand, x) ? stand[x].online : null }));
    const autos = ((global.get("ev_instellingen") || {}).autos || []).filter(a => a.dongle && lz && a.dongleVan === lz.gemaakt);
    const auto = { kan: !!L, sleutel: !!lz, gemaakt: lz ? wanneer(lz.gemaakt) : null, online: lz && O.lezer ? !!O.lezer.online : null, geldigUur: Math.min(48, Math.max(1, Number(vi.evMetingGeldigUur) || 12)),
        autos: autos.map(a => { const m = ((O.metingen || {})[a.id] || {}).laatst; return { naam: a.naam, soc: m ? m.soc : null, ts: m ? m.ts : null, tijd: m ? wanneer(m.ts) : null }; }), nieuw: lz ? Object.keys(O.nieuw || {}).length : 0 };
    return { uit: { type: "esp32", apparaten, nieuw, auto }, ok: melding ? !melding.fout : null, tekst: melding ? melding.tekst : "", melding };
};
