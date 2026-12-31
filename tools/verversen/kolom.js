// Instellingen > 8. Verversen (build 68): één tempo per pagina voor dashboard en app (build 69) en voor de zonvoorspelling, met het verwachte dataverbruik.
// De app neemt dit over waar dat kan (tools/app-koppeling/tempo-app.js, met dezelfde lijst als APPLIJST hieronder); instellen kan alleen hier.
// Uitgangen: 1 naar de kolom  2 instellingen bewaren  3 kolom 6 opnieuw vullen (zelfde instelling voor de zonvoorspelling)
const STD = { scherm: { energie: 5, analyse: 15, ress: 15, laadpaal: 5, jkbms: 5, accugezondheid: 5, statistieken: 5, instellingen: 10 }, alleenOpen: true, uurDashboard: 2, uurApp: 1 };
const KEUS = { scherm: [5, 10, 15, 30, 60, 300], zon: [1, 2, 3, 4, 6] }, MINIMAAL = { scherm: { instellingen: 10 } };
// Bytes per verversing zolang er nog niets gemeten is
const GEMETEN_STD = { energie: 4000, analyse: 3300, ress: 40000, laadpaal: 14000, jkbms: 1500, accugezondheid: 3700, statistieken: 250, instellingen: 600 };
const APP_STD = { status: 1200, schema: 14500, analyse: 600, meldingen: 2000, instellingen: 2500, kwartieren: 6200, kosten: 5200, dagen: 2300, verwachting: 5500, laden: 7900, accugezondheid: 3800 };
const p = msg.payload || {};
const zonNu = () => { const z = Number(((global.get("api_instellingen") || {}).zon || {}).elkeUur); return KEUS.zon.includes(z) ? z : 2; };
const lees = () => { const i = global.get("verversen") || {}; return { scherm: Object.assign({}, STD.scherm, i.scherm), alleenOpen: i.alleenOpen !== false, uurDashboard: i.uurDashboard ?? STD.uurDashboard, uurApp: i.uurApp ?? STD.uurApp, zonUur: zonNu() }; };
// Per rij een of meer onderdelen { b: bytes per bericht, deel: deel van de verversingen met iets nieuws }.
// Verbruik per uur = som van b x het kleinste van 3600 / tempo en deel x 3600 / (kleinste van tempo en standaardtempo)
const maat = global.get("verversen_maat") || {}, delen = (r) => { const l = Object.values(maat[r] || {}).filter(x => x && x.b > 0 && !(x.n < 3)); return l.length ? l.map(x => ({ b: x.b, deel: x.deel ?? 1 })) : [{ b: GEMETEN_STD[r], deel: 1 }]; };
// App: bytes per bericht, en hoe vaak er per uur iets nieuws is (alleen bekend voor laden, accugezondheid en verwachting)
const appBericht = (k) => { const m = maat["app_" + k] || {}; return { b: m.app || APP_STD[k], uur: ["laden", "accugezondheid", "verwachting"].includes(k) ? (m.uur ?? 12) : null }; };
const grootte = () => ({ scherm: Object.fromEntries(Object.keys(STD.scherm).map(k => [k, delen(k)])), app: Object.fromEntries(Object.keys(APP_STD).map(k => [k, appBericht(k)])) });
let bewaar = null, kolom6 = null, melding = null;

if (p.actie === "opslaan") {
    const v = p.velden || {}, n = lees(), fouten = [];
    const zet = (groep, k, w) => { if (!(k in STD[groep]) || !KEUS[groep].includes(w) || w < ((MINIMAAL[groep] || {})[k] || 0)) fouten.push(k); else n[groep][k] = w; };
    if (v.scherm !== undefined) { if (v.scherm && typeof v.scherm === "object") Object.entries(v.scherm).forEach(([k, w]) => zet("scherm", k, w)); else fouten.push("scherm"); }
    if (v.alleenOpen !== undefined) { if (typeof v.alleenOpen === "boolean") n.alleenOpen = v.alleenOpen; else fouten.push("alleenOpen"); }
    ["uurDashboard", "uurApp"].forEach(k => { if (v[k] !== undefined) { if (typeof v[k] === "number" && v[k] >= 0 && v[k] <= 24) n[k] = v[k]; else fouten.push(k); } });
    if (v.zonUur !== undefined) { if (KEUS.zon.includes(v.zonUur)) n.zonUur = v.zonUur; else fouten.push("zonUur"); }
    if (fouten.length) {
        melding = { fout: true, tekst: "Niet opgeslagen: vul 0 tot 24 uur in." };
    } else {
        const { zonUur, ...rest } = n;
        global.set("verversen", rest);
        if (zonUur !== zonNu()) {
            const api = Object.assign({}, global.get("api_instellingen") || {});
            api.zon = Object.assign({}, api.zon || {}, { elkeUur: zonUur });
            global.set("api_instellingen", api); kolom6 = { payload: {} };
        }
        bewaar = { actie: "opslaan", payload: true };
        melding = { tekst: "Opgeslagen." };
        node.status({ fill: "green", shape: "dot", text: "Opgeslagen" });
    }
}

const stand = { instellingen: lees(), standaard: Object.assign({}, STD, { zonUur: 2 }), keuzes: KEUS, minimaal: MINIMAAL, grootte: grootte() };
return [{ payload: Object.assign({ type: "verversen" }, stand, melding ? { melding } : {}) }, bewaar, kolom6];
