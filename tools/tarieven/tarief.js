// ---- tarief: begin (build 75, uit tools/tarieven/tarief.js, geplaatst met tools/tarieven/bouw.py) ----
// Welke formules gelden op een dag ("JJJJ-MM-DD"). De gebruiker vult zelf een tweede setje in met een ingangsdatum (volgend...); vorige... is wat ervoor gold.
// RESS wijzigt de ingevulde formules nooit: leeg of onvolledig = de gewone formules blijven gelden.
const TARIEF_VAN = (T, dag) => {
    const set = (i, v, z) => Object.assign({}, T, { formulaInkoop: i, formulaVerkoop: v, formulaVerkoopZonnebonus: z });
    if (T.volgendVanaf && T.volgendInkoop && T.volgendVerkoop && T.volgendVerkoopZon && dag >= T.volgendVanaf) return set(T.volgendInkoop, T.volgendVerkoop, T.volgendVerkoopZon);
    if (T.vorigeTot && T.vorigeInkoop && T.vorigeVerkoop && T.vorigeVerkoopZon && dag < T.vorigeTot) return set(T.vorigeInkoop, T.vorigeVerkoop, T.vorigeVerkoopZon);
    return T;
};
// Zonnebonus (build 78). De extra procenten gelden alleen over een positief bedrag: heeft de formule de vorm (...)*1.10 en is het deel tussen haakjes negatief, dan telt alleen dat deel.
const ZONWAARDE = (formule, reken, p) => {
    const v = reken(formule, p); if (!(v < 0)) return v;
    const m = /^\((.*)\)\*(\d*[.,]?\d+)$/.exec(String(formule).replace(/\s+/g, "")); if (!m || !(Number(m[2].replace(",", ".")) > 1)) return v;
    let d = 0; for (const c of m[1]) { if (c === "(") d++; if (c === ")" && --d < 0) return v; }
    return d === 0 ? reken(m[1], p) : v;
};
// Is het maximum aan zonnebonus van dat kalenderjaar op dit kwartier al bereikt? global zonnebonus_teller komt uit tools/tarieven/bonus.js; geen maximum ingevuld = nooit.
const BONUS_VOL = (ts, jaar) => { const z = global.get("zonnebonus_teller"), j = z && Number((global.get("tarief_instellingen") || {}).zonnebonusMaxKwh) > 0 && (z.jaren || {})[jaar]; return !!(j && j.vol && ts >= j.vol); };
// ---- tarief: einde ----
