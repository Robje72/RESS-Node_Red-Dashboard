// Tempo per bericht naar de app (build 69): dezelfde ververstijden als het dashboard (Instellingen > 8), voor de pagina die in de app open staat.
// De app meldt die op robosoft/ress/app/open (global ress_app_open). Zonder open pagina: status elke 60 s, de rest elke 5 minuten.
// Zolang nog nooit een app iets gemeld heeft (oudere versies): het tempo van build 68.
const APPTEMPO = (() => {
    const v = global.get("verversen") || {}, S = Object.assign({ energie: 5, analyse: 15, ress: 15, laadpaal: 5, accugezondheid: 5 }, v.scherm);
    const LIJST = {
        status: { dashboard: S.energie, energie: S.energie, analyse: 30, ress: 30, laadpaal: 30, jkbms: 30, accugezondheid: 30, statistieken: 30, instellingen: 30 },
        schema: { ress: S.ress, dashboard: 60, energie: 60, laadpaal: 60 },
        analyse: { analyse: S.analyse }, meldingen: { analyse: S.analyse }, instellingen: { instellingen: 60 },
        kwartieren: { dashboard: 60, ress: 60, statistieken: 60 }, kosten: { statistieken: 60 }, verwachting: { statistieken: 60 }, dagen: {},
        laden: { laadpaal: Math.max(15, S.laadpaal) }, accugezondheid: { accugezondheid: S.accugezondheid },
        apparaten: { apparaten: 15, instellingen: 30 },   // build 78
    };
    const o = global.get("ress_app_open") || {}, nu = Date.now();
    const open = [...new Set(Object.values(o.toestellen || {}).filter(x => x.pagina && nu - x.ts < 150000).map(x => x.pagina))];
    // "Alleen de open pagina verversen" uit: met de app open alles op het tempo van de eigen pagina
    const sec = (b) => {
        const l = LIJST[b] || {}, basis = b === "status" ? 60 : 300;
        if (!o.gemeld) return { status: 30, schema: 30, analyse: 30, meldingen: 30, instellingen: 30, kwartieren: 60, kosten: 300, dagen: 900, verwachting: 0, laden: 0, accugezondheid: 0, apparaten: 300 }[b];
        return Math.min(basis, ...(v.alleenOpen === false && open.length ? Object.values(l) : open.map(p => l[p] || basis)));
    };
    return { LIJST, open, sec, van: (p) => Object.keys(LIJST).filter(b => LIJST[b][p]) };
})();
