// Opdrachten en vragen van de app voor Slim laden (7.0), History (3.0) en Accugezondheid (9.0), build 68. Afspraak: docs/app-koppeling.md.
// Elke opdracht heeft een id en ts (epoch-ms). Niet uitgevoerd worden: bewaarde (retained) berichten, een id dat al verwerkt is
// (dan komt hetzelfde antwoord nog eens) en opdrachten van meer dan 30 s geleden of in de toekomst.
// Uitgangen: 1 naar 7.0, 2 naar 3.0, 3 naar 9.0, 4 antwoord naar de app, 5 naar 5.0 (installatie, gezet door tools/beginnen/bouw.py), 6 externe apparaten (apparaten.js).
// Staat RESS uit of loopt er een leersessie, dan geweigerd met code "uit" of "leersessie" (dicht.js). Tijdens een leersessie mag wel: History, een grafiek en de sessie stoppen.
const MAX_MS = 30000;
const SOORT = {
    "robosoft/ress/laden/cmd": { uit: 0, antwoord: "robosoft/ress/laden/antwoord" },
    "robosoft/ress/statistieken/history/vraag": { uit: 1, antwoord: "robosoft/ress/statistieken/history" },
    "robosoft/ress/statistieken/laden/vraag": { uit: 1, antwoord: "robosoft/ress/statistieken/laden", topic: "app-laden" },   // laadgrafiek van een dag (build 75)
    "robosoft/ress/verloop/vraag": { uit: 1, antwoord: "robosoft/ress/verloop", topic: "app-verloop" },   // verloop van een dag (build 80)
    "robosoft/ress/accugezondheid/cmd": { uit: 2, antwoord: "robosoft/ress/accugezondheid/antwoord" },
    "robosoft/ress/installatie/cmd": { uit: 4, antwoord: "robosoft/ress/installatie/antwoord" },   // eerste installatie, Snel instellen, backups en importeren (build 70 en 73)
    "robosoft/ress/apparaten/cmd": { uit: 5, antwoord: "robosoft/ress/apparaten/antwoord" },   // externe apparaten (build 78)
};
const nu = Date.now(), s = SOORT[msg.topic];
if (!s || msg.retain) return null;
let c = msg.payload;
if (typeof c === "string") { try { c = JSON.parse(c); } catch (e) { c = null; } }
const idOk = c && typeof c === "object" && !Array.isArray(c) && (typeof c.id === "number" || (typeof c.id === "string" && c.id.length > 0 && c.id.length <= 64));
if (!idOk) { node.status({ fill: "red", shape: "ring", text: "bericht zonder id genegeerd" }); return null; }
const sleutel = msg.topic + "|" + c.id;
const gezien = (flow.get("app_ids") || []).filter(x => nu - x.ts < 3600000).slice(-50);
const eerder = gezien.find(x => x.sleutel === sleutel);
const uit = [null, null, null, null, null, null];
if (eerder) {
    if (eerder.antwoord) { uit[3] = { topic: s.antwoord, payload: eerder.antwoord, retain: false }; return uit; }
    if (!eerder.groot) return null;   // antwoord volgt nog
} else { gezien.push({ sleutel, ts: nu }); flow.set("app_ids", gezien); }
const app = { id: c.id, topic: s.antwoord, sleutel };
const ts = Number(c.ts), oud = !Number.isFinite(ts) || Math.abs(nu - ts) > MAX_MS;
node.status({ fill: oud ? "yellow" : "blue", shape: "dot", text: `${new Date(nu).toLocaleTimeString("nl-NL")} ${c.actie || c.dag || ""}${oud ? " (te oud)" : ""}` });
if (oud) {
    const p = { v: 1, id: c.id, ok: false, code: "tijd", fout: "De opdracht is te oud, of de klok van de telefoon of de Cerbo loopt niet gelijk.", ts: nu };
    const e = gezien.find(x => x.sleutel === sleutel); if (e) { e.antwoord = JSON.stringify(p); flow.set("app_ids", gezien); }
    uit[3] = { topic: s.antwoord, payload: JSON.stringify(p), retain: false };
    return uit;
}
const mag = DICHT && DICHT.code === "leersessie" && (s.uit === 1 || (s.uit === 2 && ["stop", "grafiek"].includes(c.actie)));
// Kijken, backups en de SD-kaart raken de sturing niet (build 73). Geschiedenis terughalen kost veel rekentijd: niet tijdens een leersessie.
const installatie = s.uit === 4 && DICHT && (DICHT.code === "installatie" || ["stand", "lijst", "reken", "herken", "exporteer", "importeer", "backups", "backupMaken", "backupOphalen", "backupToevoegen", "backupKopieren", "backupWissen", "kaartVergeten", "kaartGezien", "logDagen", "logDag", "kaartAfmelden", "kaartGebruiken"].includes(c.actie)
    || (c.actie === "geschiedenisTerug" && DICHT.code === "uit"));
if (DICHT && !mag && !installatie) {
    const p = { v: 1, id: c.id, ok: false, code: DICHT.code, fout: DICHT.fout, ts: nu }, e = gezien.find(x => x.sleutel === sleutel);
    if (e) { e.antwoord = JSON.stringify(p); flow.set("app_ids", gezien); }
    node.status({ fill: "yellow", shape: "ring", text: `${new Date(nu).toLocaleTimeString("nl-NL")} geweigerd: ${DICHT.code}` });
    return [null, null, null, { topic: s.antwoord, payload: JSON.stringify(p), retain: false }];
}
const payload = Object.assign({}, c); delete payload.id; delete payload.ts;
if (s.uit === 0 && payload.auto !== undefined) { payload.id = payload.auto; delete payload.auto; }   // autoprofiel: heet in de opdracht "auto", want "id" is het nummer van de opdracht
if (s.uit !== 1 && /^\w{2,30}$/.test(String(c.actie || "")) && !/^(stand|lijst|reken|herken|grafiek|backups|logDag|logDagen)$/.test(c.actie)) { const L = global.get("ress_log") || []; L.push({ t: nu, s: "bediening", waar: "app", wat: "Opdracht van de app: " + c.actie }); global.set("ress_log", L.slice(-200)); }   // logboek (build 74)
uit[s.uit] = { app, payload, topic: s.topic || "app" };
return uit;
