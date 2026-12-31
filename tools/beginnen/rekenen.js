// Snel instellen (build 70): omvormers en aansluiting naar de waarden van Instellingen > 1 en 4. Zelfde regels in de pop-up, de flow en de app.
// Per type: [naam, continu vermogen W bij 25 °C, laadstroom A, max AC-in A, aanbevolen DC-zekering A], uit de Victron-documentatie. Hooguit 10 kW per stuk.
const RESSINST = (() => {
    const T = [["MultiPlus-II 48/3000/35-32", 2400, 35, 32, 125], ["MultiPlus-II 48/5000/70-50", 4000, 70, 50, 200], ["MultiPlus-II 48/8000/110-100", 6400, 110, 100, 300], ["MultiPlus-II 48/10000/140-100", 8000, 140, 100, 400],
        ["MultiPlus-II 48/4k5/55-32", 4000, 55, 32, 180], ["MultiPlus-II 48/6k5/100-50", 6000, 100, 50, 250], ["MultiPlus-II 48/10k/150-100", 10000, 150, 100, 400],
        ["EasySolar-II 48/3000/35-32 GX", 2400, 35, 32, 125], ["EasySolar-II 48/5000/70-50 GX", 4000, 70, 50, 200], ["EasySolar-II 48/4k5/55-32 GX", 4000, 55, 32, 180], ["EasySolar-II 48/6k5/100-50 GX", 6000, 100, 50, 250],
        ["Quattro-II 48/5000/70-50", 4000, 70, 50, 200], ["Quattro 48/5000/70-100/100", 4000, 70, 100, 200], ["Quattro 48/8000/110-100/100", 6400, 110, 100, 300], ["Quattro 48/10000/140-100/100", 8000, 140, 100, 400]];
    const NET = [[1, 25], [1, 35], [1, 40], [3, 25], [3, 35], [3, 40], [3, 50], [3, 63], [3, 80]], ZEK = [16, 20, 25, 32, 35, 40, 50, 63, 80, 100];
    const M = 0.8, V = 52, ETA = 0.94, r100 = (w) => Math.floor(w / 100) * 100;
    const g = (x) => x === null || x === undefined || x === "" || !Number.isFinite(Number(x)) ? null : Number(x);
    // Naam zoals de Cerbo hem meldt, ook met een andere uitgang (bijvoorbeeld 2x120 V valt af) of extra tekst erachter
    const zoek = (naam) => { const n = String(naam || "").toLowerCase().replace(/\s+/g, " ").trim(); return T.findIndex(t => t[0].toLowerCase() === n || n.startsWith(t[0].toLowerCase() + " ") || (n + " gx") === t[0].toLowerCase()); };
    const aantallen = (f) => f === 3 ? [1, 2, 3, 6, 9, 12] : [1, 2, 3, 4, 5, 6];
    // i: { type: naam of "eigen", eigenW, eigenA, fasen, hoofdA, aantal, inA, uitA, kwh, accuA, auto, maxLaadA (gemeten, optioneel) }
    const reken = (i) => {
        i = i || {};
        const eigen = i.type === "eigen", k = eigen ? null : T[zoek(i.type)], mist = [];
        const P = eigen ? g(i.eigenW) : k ? k[1] : null, L = eigen ? g(i.eigenA) : k ? k[2] : null, MI = eigen ? 100 : k ? k[3] : null, DC = k ? k[4] : 0;
        const f = g(i.fasen), a = g(i.hoofdA), n = g(i.aantal), vi = g(i.inA), ui = g(i.uitA), kwh = g(i.kwh), ba = g(i.accuA);
        if (!eigen && !k) mist.push("type");
        if (eigen && !(P >= 500 && P <= 10000)) mist.push("eigenW");
        if (eigen && !(L >= 5 && L <= 300)) mist.push("eigenA");
        if (f !== 1 && f !== 3) mist.push("fasen");
        if (!(a >= 10 && a <= 125)) mist.push("hoofdA");
        if (!(Number.isInteger(n) && n >= 1 && n <= 12)) mist.push("aantal");
        if (!(vi >= 6 && vi <= 125)) mist.push("inA");
        if (!(ui >= 6 && ui <= 125)) mist.push("uitA");
        if (!(kwh > 0 && kwh <= 1000)) mist.push("kwh");
        if (!(ba > 0 && ba <= 5000)) mist.push("accuA");
        if (mist.length) return { ok: false, mist };
        const lim = f * a * 230 * M, fo = Math.min(f, n), ac = Math.min(vi, MI) * 230 * M * n, fase = fo * a * 230 * M;   // minder omvormers dan fasen: alleen die fasen tellen
        const laagst = (l) => l.reduce((x, y) => y[0] < x[0] ? y : x);
        const lA = g(i.maxLaadA) > 0 ? Math.min(n * L, g(i.maxLaadA)) : n * L;
        const laad = laagst([[lA * V, "omvormers"], [ac * ETA, "zekering"], [fase * ETA, "net"], [ba * V, "accu"]]);
        const ont = laagst([[n * P, "omvormers"], [ac, "zekering"], [fase, "net"], [ba * V, "accu"]]);
        const nacht = i.auto === true ? Math.max(0, Math.min(laad[0], (lim - (f * 6 * 230 + 800)) * ETA)) : laad[0];   // 6 A per fase voor de auto en 800 W voor het huis
        const LW = r100(laad[0]), NW = r100(nacht), OW = r100(ont[0]), minA = Math.min(vi, MI, a), let_ = [];
        if (vi > MI) let_.push(["Dit type mag vóór de omvormer hooguit {a} A hebben. Er is met {a} A gerekend.", { a: MI }]);
        if (vi > a) let_.push(["De zekering vóór de omvormer ({z} A) is groter dan de hoofdzekering ({a} A). De ingestelde ingangsstroom moet lager zijn.", { z: vi, a }]);
        if (ui > vi + Math.floor(P / 230)) let_.push(["De zekering ná de omvormer ({z} A) is groter dan wat er samen doorheen kan ({a} A net + {b} A omvormer).", { z: ui, a: vi, b: Math.floor(P / 230) }]);
        if (f === 3 && n % 3) let_.push(["Op een 3-fase aansluiting hangen normaal 3, 6 of 9 omvormers. Nu telt alleen de fase met een omvormer mee.", {}]);
        if (DC && ba > DC * n) let_.push(["De accustroom is hoger dan de aanbevolen DC-zekeringen samen ({a} A).", { a: DC * n }]);
        const info = [["Controleer in VEConfigure of de ingangsstroom (AC input current limit) niet hoger is dan {a} A.", { a: minA }]];
        if (DC) info.push(["Aanbevolen DC-zekering per omvormer: {a} A.", { a: DC }]);
        return { ok: true, let: let_, info, door: { laden: laad[1], ontladen: ont[1], nacht: NW < LW ? "auto" : "dag" },
            waarden: { aansluitlimietNetKw: Math.round(lim / 10) / 100, ladenDagAcSetpointW: LW, ladenNachtAcSetpointW: NW, ontlaadDagAcSetpointW: -OW, ontlaadNachtAcSetpointW: -OW, accuCapaciteitKwh: kwh } };
    };
    return { T, NET, ZEK, zoek, aantallen, reken };
})();
