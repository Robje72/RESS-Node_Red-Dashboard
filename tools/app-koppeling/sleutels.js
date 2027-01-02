// Sleutels van de app (robosoft/ress/instellingen) -> global en veldnaam in de flow, met formulier en standaardwaarde.
// form: 1 = Vermogens & SoC, 2 = Cycli & Tarieven, 3 = Locatie & VRM, 4 = Accu & Veiligheid.
const SLEUTELS = [
    ["dessMinSoc", "victron_blok_instellingen", "dessMinSocPct", 1, 10],
    ["ladenMinSoc", "victron_blok_instellingen", "ladenMinSocPct", 1, 10],
    ["ontladenMinSoc", "victron_blok_instellingen", "ontladenMinSocPct", 1, 35],
    ["wachtMinSoc", "victron_blok_instellingen", "wachtMinSocPct", 1, 10],
    ["dagStart", "victron_blok_instellingen", "ladenDagStart", 1, "06:00"],
    ["nachtStart", "victron_blok_instellingen", "ladenNachtStart", 1, "21:00"],
    ["ladenDag", "victron_blok_instellingen", "ladenDagAcSetpointW", 1, 13500],
    ["ontladenDag", "victron_blok_instellingen", "ontlaadDagAcSetpointW", 1, -13500],
    ["ladenNacht", "victron_blok_instellingen", "ladenNachtAcSetpointW", 1, 6000],
    ["ontladenNacht", "victron_blok_instellingen", "ontlaadNachtAcSetpointW", 1, -6000],
    ["wachtSetpoint", "victron_blok_instellingen", "wachtAcSetpointW", 1, -50],
    ["aansluitlimietNet", "victron_blok_instellingen", "aansluitlimietNetKw", 1, 13.75],
    ["nachtverbruikKw", "victron_blok_instellingen", "nachtverbruikKw", 1, ""],      // zelf aan te passen, elke ochtend opnieuw gemeten
    ["nachtverbruikAuto", "victron_blok_instellingen", "nachtverbruikAuto", 1, true],
    ["huisMarge", "victron_blok_instellingen", "huisMargePct", 1, 10],               // build 63: marge op het huisverbruik na het ontladen
    ["altijdHuisBewaren", "victron_blok_instellingen", "altijdHuisBewaren", 1, false],
    ["slijtage", "cyclus_instellingen", "accuKostenPerKwh", 2, 0.03],
    ["minCyclus", "cyclus_instellingen", "minCyclusVerschil", 2, 0.05],
    ["wisselVoordeel", "cyclus_instellingen", "wisselVoordeel", 2, 0.02],           // build 81: € in totaal; pas bij zoveel voordeel een andere starttijd, 0 = altijd
    ["btw", "tarief_instellingen", "btwPct", 2, 21],
    ["energiebelasting", "tarief_instellingen", "energiebelasting", 2, 0.1065],
    ["inkoopOpslag", "tarief_instellingen", "inkoopOpslag", 2, 0.02],
    ["terugOpslag", "tarief_instellingen", "verkoopOpslag", 2, 0.02],
    ["zonFactor", "tarief_instellingen", "zonnebonusFactor", 2, 1.1],
    ["zonMaxKwh", "tarief_instellingen", "zonnebonusMaxKwh", 2, ""],              // build 78: maximum zonnebonus in kWh per kalenderjaar, leeg = geen maximum
    ["formuleInkoop", "tarief_instellingen", "formulaInkoop", 2, "p*1.21+0.02+0.1065"],
    ["formuleVerkoop", "tarief_instellingen", "formulaVerkoop", 2, "p"],
    ["formuleVerkoopZon", "tarief_instellingen", "formulaVerkoopZonnebonus", 2, "(p+0.02)*1.10"],
    ["adres", "locatie_instellingen", "adres", 3, ""],
    ["lat", "locatie_instellingen", "lat", 3, ""],
    ["lon", "locatie_instellingen", "lng", 3, ""],
    ["vrmSite", "vrm_instellingen", "siteId", 3, ""],
    ["vrmToken", "vrm_instellingen", "token", 3, ""],
    ["maxSoc", "victron_blok_instellingen", "laadDoelSocPct", 4, 100],
    ["naladenMax", "victron_blok_instellingen", "naladenMaxMin", 4, 60],
    ["naladenVanaf", "victron_blok_instellingen", "naladenVanafSocPct", 4, 100],
    ["naladenAuto", "victron_blok_instellingen", "naladenAuto", 4, true],
    ["autoDoorladenMax", "victron_blok_instellingen", "evDoorladenMin", 4, 60],
    ["capaciteit", "victron_blok_instellingen", "accuCapaciteitKwh", 4, 32],
    ["rendement", "victron_blok_instellingen", "rendementPct", 4, 100],
    ["maxWachtSetpoint", "victron_blok_instellingen", "maxWachtSetpointW", 4, 2000],
    ["veiligSetpoint", "victron_blok_instellingen", "veiligSetpointW", 4, -50],
    ["veiligMinSoc", "victron_blok_instellingen", "veiligMinSocPct", 4, 10],
    ["neutraalSetpoint", "victron_blok_instellingen", "neutraalDessSetpointW", 4, -50],
    ["standaardDuur", "victron_blok_instellingen", "handmatigOverrideDuurMin", 4, 60],
    ["minDuur", "victron_blok_instellingen", "handmatigMinDuurMin", 4, 15],
    ["maxDuur", "victron_blok_instellingen", "handmatigMaxDuurMin", 4, 240],
    ["stap", "victron_blok_instellingen", "handmatigStapMin", 4, 15],
    ["prijsUrl", "prijsbron_instellingen", "urlSjabloon", 4, "https://api.energyzero.nl/v1/energyprices?fromDate={datum}"],
    ["gxMaxLaad", "victron_blok_instellingen", "gxPlafondLaadW", 4, ""],      // plafond buiten laad-/ontlaadblokken
    ["gxMaxOmvormer", "victron_blok_instellingen", "gxPlafondOmvormerW", 4, ""],
    ["gxMaxTerug", "gx_limieten", "maxFeedInPower", 4, ""],
];
// Veldnamen in formulier 3 en 4 die anders heten dan in de global
const FORMVELD = { urlSjabloon: "prijsbronUrl", gxPlafondLaadW: "gxMaxLaadvermogenW", gxPlafondOmvormerW: "gxMaxOmvormerW", maxFeedInPower: "gxMaxTerugleveringW" };
const huidig = (g, k, def) => {
    const v = (global.get(g) || {})[k];
    return (v === undefined || v === null || v === "") ? def : v;
};
