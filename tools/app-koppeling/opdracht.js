// Opdrachten van de app (robosoft/ress/cmd). Gaat via dezelfde wegen als de knoppen en formulieren van het dashboard.
// Uitgangen: 1 DESS-schakelaar (1.0), 2 handmatige stand (1.0), 3 herberekenen (2.0), 4 zonnebonus,
// 5 formulier 1, 6 formulier 2, 7 formulier 3, 8 formulier 4, 9 tijdzone opzoeken, 10 antwoord, 11 gegevens opnieuw publiceren, 12 instellingen bewaren, 13 opnieuw plannen, 14 bedragen herstellen (3.0), 15 formules opnieuw toepassen (1.0)
let c = msg.payload;
if (typeof c === "string") { try { c = JSON.parse(c); } catch (e) { c = null; } }
if (!c || typeof c.cmd !== "string") { node.warn("Ongeldige opdracht van de app"); return null; }
flow.set("app_laatste_opdracht", { cmd: c.cmd, sentAt: Number(c.sentAt) || 0 });
const uit = new Array(15).fill(null);
const opdracht = { cmd: c.cmd, sentAt: Number(c.sentAt) || 0 };   // reist mee tot en met het antwoord (build 71): er kan een andere opdracht tussen komen
const antwoord = (ok, melding) => { uit[9] = { opdracht, payload: { ok, melding } }; };
const opnieuw = { topic: "nu" };
if (DICHT && c.cmd !== "ververs") {   // RESS uit of leersessie (build 69)
    node.status({ fill: "yellow", shape: "ring", text: `${new Date().toLocaleTimeString("nl-NL")} ${c.cmd} geweigerd: ${DICHT.code}` });
    uit[9] = { opdracht, payload: { ok: false, code: DICHT.code, melding: DICHT.fout } };
    return uit;
}
node.status({ fill: "blue", shape: "dot", text: `${new Date().toLocaleTimeString("nl-NL")} ${c.cmd}` });
if (c.cmd !== "ververs" && /^\w{2,30}$/.test(c.cmd)) { const L = global.get("ress_log") || []; L.push({ t: Date.now(), s: "bediening", waar: "app", wat: "Opdracht van de app: " + c.cmd }); global.set("ress_log", L.slice(-200)); }   // logboek (build 74)

switch (c.cmd) {
    case "dess":
        uit[0] = { payload: c.aan === true };
        break;
    case "zonnebonus":
        uit[3] = { payload: c.aan === true };
        break;
    case "handmatig": {
        const modus = String(c.stand || "").toLowerCase();
        if (!["laden", "ontladen", "wacht"].includes(modus)) { antwoord(false, "Onbekende stand"); break; }
        uit[1] = { actie: "start", modus, bron: "app" };
        break;
    }
    case "tijd":
        uit[1] = { actie: Number(c.min) < 0 ? "min_15" : "plus_15", bron: "app" };
        break;
    case "stop":
        uit[1] = { actie: "stop", bron: "app" };
        break;
    case "herbereken":
        flow.set("app_herbereken_ts", Date.now());
        uit[2] = { payload: "herbereken", topic: "herbereken", opdracht };
        break;
    case "instellingen": {
        const w = c.waarden || {};
        const forms = {};
        SLEUTELS.forEach(([app, g, k, form, def]) => {
            const f = forms[form] = forms[form] || {};
            const veld = FORMVELD[k] || k;
            if (Object.prototype.hasOwnProperty.call(w, app)) f.gewijzigd = true;
            let v = Object.prototype.hasOwnProperty.call(w, app) ? w[app] : huidig(g, k, def);
            if (v === null || v === undefined) v = "";
            if (app === "vrmToken" && !Object.prototype.hasOwnProperty.call(w, app)) v = "";   // leeg = token houden
            if (g === "gx_limieten" && !Object.prototype.hasOwnProperty.call(w, app)) v = "";  // leeg = niet wijzigen
            f[veld] = v;
        });
        const stuur = [];
        if (forms[4].gewijzigd) stuur.push([7, forms[4]]);
        if (forms[1].gewijzigd) stuur.push([4, forms[1]]);
        if (forms[2].gewijzigd) stuur.push([5, forms[2]]);
        if (forms[3].gewijzigd) {
            const f3 = Object.assign({ actie: "opslaan" }, forms[3]);
            const loc = global.get("locatie_instellingen") || {};
            f3.timeZone = loc.timeZone || global.get("ess_tijdzone") || "Europe/Amsterdam";
            const nieuweLocatie = Number(f3.lat) !== Number(loc.lat) || Number(f3.lng) !== Number(loc.lng);
            if (nieuweLocatie && Number.isFinite(Number(f3.lat)) && Number.isFinite(Number(f3.lng)) && f3.lat !== "" && f3.lng !== "") {
                // Eerst de tijdzone bij de nieuwe locatie opzoeken (Open-Meteo), net als het dashboard
                uit[8] = {
                    url: `https://api.open-meteo.com/v1/forecast?latitude=${Number(f3.lat)}&longitude=${Number(f3.lng)}&timezone=auto&current=temperature_2m`,
                    method: "GET", headers: { Accept: "application/json" }, formulier: f3, opdracht,
                };
            } else stuur.push([6, f3]);
        }
        if (!stuur.length && !uit[8]) { antwoord(true, "Niets gewijzigd."); break; }
        // Formulier 4 eerst (grenzen), daarna de rest, elk met een korte pauze
        stuur.forEach(([uitgang, payload], i) => {
            setTimeout(() => {
                const m = new Array(15).fill(null);
                m[uitgang] = { payload, opdracht };
                node.send(m);
            }, i * 400);
        });
        setTimeout(() => { const m = new Array(15).fill(null); m[10] = opnieuw; node.send(m); }, stuur.length * 400 + 1500);
        return uit[8] ? uit : null;
    }
    case "rendement": {   // systeemrendement van de zonnepanelen (build 70): {"auto": true|false, "pct": 50 t/m 100}, elk apart mag
        const api = global.get("api_instellingen") || {}, z = Object.assign({}, api.zon || {});
        if (c.pct !== undefined && !(Number(c.pct) >= 50 && Number(c.pct) <= 100)) { antwoord(false, "Systeemrendement: 50 tot 100%."); break; }
        if (c.pct === undefined && typeof c.auto !== "boolean") { antwoord(false, "Stuur auto of pct mee."); break; }
        if (c.pct !== undefined) z.rendementPct = Math.round(Number(c.pct));
        if (typeof c.auto === "boolean") z.rendAuto = c.auto;
        global.set("api_instellingen", Object.assign({}, api, { zon: z }));
        uit[11] = { actie: "opslaan", payload: true };
        antwoord(true, "Opgeslagen.");
        break;
    }
    case "volladen": {   // wekelijks vol laden (build 74): {"aan": true|false, "dag": 0 (zondag) t/m 6, "maxDagen": 7 t/m 14}; wat ontbreekt blijft gelijk
        const vi = global.get("victron_blok_instellingen") || {};
        const r = BALANS({ actie: "opslaan", velden: { aan: c.aan ?? vi.balansAan === true, dag: c.dag === undefined ? vi.balansDag : c.dag, maxDagen: c.maxDagen ?? vi.balansMaxDagen ?? 14 } }, true);
        antwoord(r.ok, r.tekst);
        if (r.ok) { uit[11] = { actie: "opslaan", payload: true }; uit[12] = { topic: "balans" }; }
        break;
    }
    case "formules": {   // formules vanaf een datum (build 75): {"actie": "opslaan", "vanaf": "JJJJ-MM-DD", "inkoop", "verkoop", "verkoopZon"}, {"actie": "wis"} of {"actie": "overnemen"}
        if (!["opslaan", "wis", "overnemen"].includes(c.actie)) { antwoord(false, "Stuur als actie opslaan, wis of overnemen."); break; }
        const r = TARIEVEN({ actie: c.actie, velden: { vanaf: c.vanaf, inkoop: c.inkoop, verkoop: c.verkoop, verkoopZon: c.verkoopZon } }, true);
        antwoord(r.ok, r.tekst);
        if (r.ok) { uit[11] = { actie: "opslaan", payload: true }; uit[2] = { payload: "herbereken", topic: "herbereken" }; uit[14] = { payload: true }; }
        break;
    }
    case "herstel": {   // bedragen in Statistieken opnieuw berekenen (build 75): {"actie": "bekijk", "van", "tot"}, daarna {"actie": "herstel"}; {"actie": "stop"} breekt af. Stand en uitkomst in instellingen.herstel
        if (!["bekijk", "herstel", "stop"].includes(c.actie)) { antwoord(false, "Stuur als actie bekijk, herstel of stop."); break; }
        const s = global.get("ress_herstel") || {};
        if (c.actie === "herstel" && (s.stand !== "klaar" || !s.uitkomst || s.uitkomst.niets)) { antwoord(false, "Bekijk eerst wat er wijzigt."); break; }
        uit[13] = { topic: "app", payload: { actie: c.actie, van: c.van, tot: c.tot } };
        antwoord(true, c.actie === "bekijk" ? "RESS haalt de prijzen op. De uitkomst volgt." : c.actie === "herstel" ? "Bezig met herstellen." : "Gestopt.");
        break;
    }
    case "ververs":
        // Alleen alles opnieuw publiceren (ververs-knop in de app); dat gebeurt hieronder via uitgang 11.
        break;
    default:
        antwoord(false, `Onbekende opdracht: ${c.cmd}`);
}
uit[10] = opnieuw;
return uit;
