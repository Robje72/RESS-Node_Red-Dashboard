// Mag een opdracht nu? (build 69) RESS uit (hoofdschakelaar) of een lopende leersessie: weigeren met code en reden.
const DICHT = (() => {
    const h = global.get("ress_hoofdschakelaar"), l = global.get("accu_leersessie_sturing"), TZ = global.get("ess_tijdzone") || "Europe/Amsterdam";
    if (h && h.aan === false) return { code: "uit", fout: "RESS staat uit. Zet hem aan in Node-RED, tabblad 0. Toegang." };
    if (l && Date.now() - Number(l.ts) < 60000) return { code: "leersessie", fout: `Er loopt een leersessie van de accu${l.klaar ? ", klaar rond " + new Date(l.klaar).toLocaleTimeString("nl-NL", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }) : ""}. Dit kan weer als die klaar is of gestopt wordt.` };
    if ((global.get("ress_installatie") || {}).nodig === true) return { code: "installatie", fout: "Deze Cerbo is nog niet ingesteld. Maak eerst de eerste installatie af." };   // build 70
    return null;
})();
