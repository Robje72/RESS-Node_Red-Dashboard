// De demo zonder Cerbo: een kleine Node-RED in een web worker, die de echte flows uitvoert op een nagebootste klok en installatie.
// Alleen de nodetypen die in de flows voorkomen zijn nagemaakt; de dashboardnodes komen onveranderd uit @flowfuse/node-red-dashboard.
import { klok } from "./klok.js";
import EventEmitter from "events";
import * as G from "./gegevens.js";
import * as I from "./installatie.js";
import laadBase from "@dash/nodes/config/ui_base.js";
import laadPage from "@dash/nodes/config/ui_page.js";
import laadGroup from "@dash/nodes/config/ui_group.js";
import laadTheme from "@dash/nodes/config/ui_theme.js";
import laadTemplate from "@dash/nodes/widgets/ui_template.js";
import laadForm from "@dash/nodes/widgets/ui_form.js";
import laadSwitch from "@dash/nodes/widgets/ui_switch.js";
import laadButton from "@dash/nodes/widgets/ui_button.js";
import laadText from "@dash/nodes/widgets/ui_text.js";
import laadEvent from "@dash/nodes/widgets/ui_event.js";
import laadNotification from "@dash/nodes/widgets/ui_notification.js";
import laadControl from "@dash/nodes/widgets/ui_control.js";
import datastore from "@dash/nodes/store/data.js";
import leegServer from "./leeg.cjs";

export const TYPEN_ZONDER_WERKING = ["tab", "group", "comment", "debug", "global-config", "mqtt-broker", "victron-client", "junction"];
const DIR = "/data/home/nodered/.node-red/", STATDIR = DIR + "ress-statistieken/";
const STAP = 15000;                                    // grootste stap van de klok: de flows overbruggen geen grotere gaten
// Kopie van een bericht; voor de kleine, platte objecten van de flows veel sneller dan structuredClone
const kloon = (o) => {
    if (o === null || typeof o !== "object") return o;
    if (Array.isArray(o)) return o.map(kloon);
    const p = Object.getPrototypeOf(o);
    if (p !== Object.prototype && p !== null) { if (o instanceof Error) return { message: o.message }; try { return structuredClone(o); } catch (e) { return JSON.parse(JSON.stringify(o)); } }
    const r = {}; for (const k in o) r[k] = kloon(o[k]); return r;
};
const stuur = (m) => self.postMessage(m);

// ---- opslag ----
const winkel = () => { const m = Object.create(null); return { m, api: { get: (k) => m[k], set: (k, v) => { if (v === undefined) delete m[k]; else m[k] = v; }, keys: () => Object.keys(m) } }; };
const glob = winkel(), flowW = {}, nodeW = {};
const flowVan = (z) => flowW[z] || (flowW[z] = winkel()), ctxVan = (id) => nodeW[id] || (nodeW[id] = winkel());
let bestanden = {}, inst = null;

// ---- tijd ----
let timers = [], volgnr = 1;
const vSetTimeout = (fn, ms, ...a) => { const id = volgnr++; timers.push({ id, om: klok.nu + Math.max(0, Number(ms) || 0), fn: () => fn(...a) }); return id; };
const vSetInterval = (fn, ms, ...a) => { const id = volgnr++, el = Math.max(1000, Number(ms) || 1000); timers.push({ id, om: klok.nu + el, elke: el, fn: () => fn(...a) }); return id; };
const vClear = (id) => { timers = timers.filter(t => t.id !== id); };
const cronVolgende = (tab, na) => {                    // alleen "m u * * *" en "0 * * * *", zoals in de flows
    const [m, u] = tab.trim().split(/\s+/).map(x => x === "*" ? null : Number(x));
    for (let t = Math.floor(na / G.MIN) * G.MIN + G.MIN; ; t += G.MIN) { const s = G.lokaal(t); if ((m === null || Number(s.slice(14, 16)) === m) && (u === null || Number(s.slice(11, 13)) === u)) return t; }
};

// ---- mini-RED ----
const nodes = new Map(), configs = new Map(), types = {};
const fouten = []; let teller = 0;
const kies = (o, pad) => String(pad).split(".").reduce((a, k) => a === undefined || a === null ? undefined : a[k], o);
const waarde = (v, t, node, msg, cb) => {
    let r;
    if (t === "num") r = Number(v); else if (t === "bool") r = v === true || /^true$/i.test(v); else if (t === "json") r = JSON.parse(v); else if (t === "date") r = klok.nu;
    else if (t === "msg") r = kies(msg, v); else if (t === "flow") r = flowVan(node.z).m[v]; else if (t === "global") r = glob.m[v]; else r = v === undefined ? "" : v;
    if (cb) { cb(null, r); return; } return r;
};
const RED = {
    util: { cloneMessage: kloon, evaluateNodeProperty: waarde, normalisePropertyExpression: (s) => String(s).split("."), generateId: () => (volgnr++).toString(16), getMessageProperty: kies },
    events: new EventEmitter(), plugins: { getByType: () => [] }, settings: { httpNodeRoot: "/", httpAdminRoot: "/" }, server: {}, log: { warn() {}, info() {}, error() {} }, auth: { needsPermission: () => () => {} },
    httpNode: { use() {}, get() {}, post() {} }, httpAdmin: { use() {}, get() {}, post() {}, patch() {}, put() {}, delete() {} }, _: (s) => s,
    nodes: {
        registerType: (t, c) => { types[t] = c; }, getNode: (id) => nodes.get(id) || null, eachNode: (f) => configs.forEach(f),
        createNode: (node, c) => {
            const e = new EventEmitter(); e.setMaxListeners(0);
            Object.assign(node, { id: c.id, type: c.type, z: c.z, name: c.name, _wires: c.wires || [], on: e.on.bind(e), once: e.once.bind(e), off: e.off.bind(e), removeListener: e.removeListener.bind(e), emit: e.emit.bind(e),
                status() {}, log() {}, warn(t) { meldFout(node, t, true); }, error(t) { meldFout(node, t); }, trace() {}, debug() {}, send: (m) => verzend(node, m) });
            nodes.set(c.id, node);
        },
    },
};
const meldFout = (node, t, zacht) => { teller++; const s = `${node.name || node.id}: ${t && t.stack || t}`; if (fouten.length < 200) fouten.push(s); if (!zacht) console.warn("[demo]", s); };
const wachtrij = []; let bezig = false;
function verzend(node, m) {
    if (m === null || m === undefined) return;
    const uit = Array.isArray(m) ? m : [m];
    uit.forEach((x, i) => {
        const doelen = node._wires[i] || []; if (x === null || x === undefined) return;
        (Array.isArray(x) ? x : [x]).forEach(msg => { if (msg && typeof msg === "object") doelen.forEach((d, k) => wachtrij.push([d, k || doelen.length > 1 ? kloon(msg) : msg])); });
    });
    if (!bezig) draai();
}
function draai() {
    bezig = true;
    try { while (wachtrij.length) { const [id, msg] = wachtrij.shift(); ontvang(id, msg); } } finally { bezig = false; }
}
function ontvang(id, msg) {
    const n = nodes.get(id); if (!n) return;
    if (!msg._msgid) msg._msgid = (volgnr++).toString(16);
    if (n._in) { try { n._in(msg); } catch (e) { fout(n, e, msg); } }
    else n.emit("input", msg, (m) => verzend(n, m), (e) => { if (e) fout(n, e, msg); });
}
function fout(n, e, msg) {
    const vangers = [...configs.values()].filter(c => c.type === "catch" && c.z === n.z && (!c.scope || c.scope.includes(n.id)));
    if (!vangers.length) { meldFout(n, e); return; }
    vangers.forEach(c => verzend(nodes.get(c.id), Object.assign(kloon(msg) || {}, { error: { message: String(e && e.message || e), source: { id: n.id, name: n.name, type: n.type } } })));
}

// ---- nagebootste internetdiensten ----
function internet(msg, cfg) {
    const url = String(msg.url || cfg.url || ""), tekst = cfg.ret === "txt";
    let d = null, code = 200;
    const dat = /(\d{4}-\d{2}-\d{2})|(\d{2})-(\d{2})-(\d{4})/.exec(decodeURIComponent(url));
    if (/vrmapi/.test(url) && (msg.method === "PATCH" || cfg.method === "PATCH")) d = { success: true };
    else if (/nominatim/.test(url)) d = [{ lat: String(G.PLAATS.lat), lon: String(G.PLAATS.lng), display_name: G.PLAATS.adres + ", Nederland (demo)" }];
    else if (/open-meteo/.test(url)) d = { timezone: G.TZ };
    else if (/meteoserver|solar|forecast/.test(url)) d = G.zonAntwoord(klok.nu);
    else if (dat) {
        const dag = dat[1] || `${dat[4]}-${dat[3]}-${dat[2]}`, morgen = dag > G.dagVan(klok.nu);
        if (morgen && G.uurVan(klok.nu) < 13) { code = 404; d = { message: "date range do not span a full day" }; } else d = G.prijsAntwoord(dag, /HOUR/.test(url));
    } else { code = 503; d = { message: "De demo heeft geen internetverbinding" }; }
    return { payload: tekst ? JSON.stringify(d) : d, statusCode: code, headers: {}, responseUrl: url };
}

// Timers die alleen het scherm verversen: bij versneld afspelen en spoelen hooguit één keer per seconde echte tijd, dat scheelt
// veel rekenwerk. Automatisch herkend (niets in de keten bewaart of stuurt iets), plus een paar die alleen een kopie voor het scherm bewaren.
const SCHERM = new Set(["b8b4eefe91f76a4a", "ecab2433b0588c64", "0a22fb8adc183039", "a7c1e5f90b3d2323"]);
const alleenScherm = (c) => {
    if (SCHERM.has(c.id)) return true;
    const gezien = new Set(), rij = [c.id];
    while (rij.length) {
        const n = configs.get(rij.pop()); if (!n || gezien.has(n.id)) continue; gezien.add(n.id);
        if (/^(victron-output|mqtt out|file|http request|exec|delay)/.test(n.type) || !/^(Poort: |Tempo )/.test(n.name || "") && /(global|flow|context)\.set\(/.test(n.func || "")) return false;
        (n.wires || []).flat().concat(n.type === "link out" ? n.links || [] : []).forEach(x => rij.push(x));
    }
    return true;
};

// Overgeslagen schermtimers tellen voor kolom 8 (8. Verversen) als gewoon verstuurd: op de Cerbo slaat niets over, dus is het deel 1.
const poortenVan = (c) => {
    const gezien = new Set(), rij = [c.id], uit = [];
    while (rij.length) { const n = configs.get(rij.pop()); if (!n || gezien.has(n.id)) continue; gezien.add(n.id); if (/^Poort: /.test(n.name || "")) uit.push(n.id); else (n.wires || []).flat().forEach(x => rij.push(x)); }
    return uit;
};
const telAlsVerstuurd = (ids) => { if (ids.length) Object.values(glob.m.verversen_maat || {}).forEach(r => ids.forEach(id => { if (r && r[id]) r[id].deel = 1; })); };

// Proeven (tools/hoofdschakelaar/test.js): alles wat naar buiten gaat, en zonder dat de Cerbo de waarde overneemt (proef.doof)
const proef = { aan: false, app: false, doof: false, uit: [] };
// Nagebootste toegangsmodule: alleen de stand, de rest doet niets (het inloggen van de demo zit in schil.js)
let sdKaart = null;   // voorbeeldkaart, komt uit schil.js
// Lezer bij de oprit (build 78): verzonnen, zonder echte handtekeningen
const LEZERS = { stand: () => ({ oprit: { gemaakt: G.SLEUTELTS } }), klopt: () => true, bericht: (n, s, x) => Object.assign({ v: 1, id: "0000000000000000", ts: klok.nu, mac: "" }, s === "dongles" ? { dongles: x } : { auto: x }), vinOntvang: () => null, vinStaat: () => "bekend", vinKoppel: () => null, vinWeg() {}, meting: () => true };
const toegang = (st) => new Proxy({}, { get: (_, k) => k === "lezers" ? LEZERS : k === "opslag" ? { kaart: () => sdKaart, zetFlow: () => true, log: (r) => { if (sdKaart && sdKaart.aanwezig && sdKaart.stand === "gebruik") stuur({ soort: "log", r }); return true; } } : k === "status" ? () => Object.assign({ sessies: 1 }, st) : typeof k === "symbol" || k === "then" || k === "toJSON" ? undefined : k === "lijst" || k === "aanvragen" ? () => [] : /^app(Opslag|Export|Import)$/.test(k) ? async () => ({ ok: true }) : () => ({ ok: true }) });
const noteer = (c, doel, w) => { if (proef.aan) proef.uit.push({ ts: klok.nu, id: c.id, naam: c.name, soort: c.type, doel: String(doel || ""), w }); return false; };
// ---- nodetypen ----
const MAKEN = {
    function(n, c) {
        const env = { get: () => undefined }, api = { id: c.id, name: c.name, z: c.z, outputCount: c.outputs, send: (m) => verzend(n, Array.isArray(m) ? m.map(kloon) : kloon(m)), status() {}, warn: (t) => meldFout(n, t, true), error: (t, m) => m ? fout(n, t, m) : meldFout(n, t), log() {}, debug() {}, trace() {}, done() {}, on() {} };
        const f = new Function("msg", "node", "context", "flow", "global", "env", "RED", "Buffer", "setTimeout", "setInterval", "clearTimeout", "clearInterval", c.func + "\n//# sourceURL=flow/" + c.id + ".js");
        const buf = { byteLength: (s) => String(s).length, from: (s) => String(s) };
        const ctx = ctxVan(c.id).api, fl = flowVan(c.z).api; ctx.flow = fl; ctx.global = glob.api;
        n._in = (msg) => { const id = msg._msgid; const r = f(msg, api, ctx, fl, glob.api, env, RED, buf, vSetTimeout, vSetInterval, vClear, vClear); if (r) { (Array.isArray(r) ? r.flat() : [r]).forEach(x => { if (x && typeof x === "object" && !x._msgid) x._msgid = id; }); verzend(n, r); } };
    },
    inject(n, c) {
        n._in = () => { const m = {}; (c.props || [{ p: "payload" }, { p: "topic", vt: "str" }]).forEach(p => { m[p.p] = p.p === "payload" && p.v === undefined ? waarde(c.payload, c.payloadType, n) : p.p === "topic" && p.v === undefined ? c.topic : waarde(p.v, p.vt, n); }); verzend(n, m); };
        n._klok = () => {
            const el = Number(c.repeat) * 1000;
            if (c.once) timers.push({ id: volgnr++, om: klok.nu + (Number(c.onceDelay) || .1) * 1000, fn: () => n._in({}) });
            if (el) timers.push({ id: volgnr++, om: klok.nu + (c.once ? (Number(c.onceDelay) || .1) * 1000 : 0) + el, elke: el, fn: () => n._in({}), vast: true, scherm: alleenScherm(c), poorten: poortenVan(c), echt: 0 });
            if (c.crontab) timers.push({ id: volgnr++, om: cronVolgende(c.crontab, klok.nu), cron: c.crontab, fn: () => n._in({}), vast: true });
        };
    },
    "link out"(n, c) { n._in = (msg) => (c.links || []).forEach(l => { const d = nodes.get(l); if (d) verzend(d, kloon(msg)); }); },
    "link in"() {}, catch() {},
    delay(n, c) { const mult = { milliseconds: 1, seconds: 1000, minutes: 60000, hours: 3600000 }[c.timeoutUnits] || 1000; n._in = (msg) => vSetTimeout(() => verzend(n, msg), c.pauseType === "delayv" && Number.isFinite(Number(msg.delay)) ? Number(msg.delay) : Number(c.timeout) * mult); },
    file(n, c) {
        n._in = (msg) => { const p = c.filenameType === "msg" ? kies(msg, c.filename) : c.filename; if (c.overwriteFile === "delete") delete bestanden[p]; else if (c.overwriteFile === "false") bestanden[p] = (bestanden[p] || "") + msg.payload + (c.appendNewline ? "\n" : ""); else bestanden[p] = typeof msg.payload === "string" ? msg.payload : JSON.stringify(msg.payload); verzend(n, msg); };
    },
    "file in"(n, c) {
        n._in = (msg) => { const p = c.filenameType === "msg" ? kies(msg, c.filename) : c.filename; msg.filename = p; if (bestanden[p] === undefined) { const e = new Error("ENOENT: no such file " + p); if (c.sendError) { delete msg.payload; msg.error = { message: e.message }; verzend(n, kloon(msg)); } throw e; } msg.payload = bestanden[p]; verzend(n, msg); };
    },
    exec(n, c) { n._in = (msg) => {
        const zoek = c.command === "grep -h" && /^'([^']*)' '([^']*)'/.exec(String(msg.payload || ""));   // laadgrafiek van een dag (build 75)
        if (zoek) { msg.payload = (bestanden[zoek[2]] || "").split("\n").filter(l => l.includes(zoek[1])).join("\n"); verzend(n, [msg, null, null]); return; }
        if (/^find .*-mtime/.test(c.command)) { verzend(n, [msg, null, null]); return; }
        const mv = /^(mv|cp) -f$/.test(c.command) && /^'?([^']+?)'? '?([^']+?)'?$/.exec(String(msg.payload || ""));   // veilig schrijven (build 73)
        if (mv) { const er = bestanden[mv[1]] !== undefined; if (er) { bestanden[mv[2]] = bestanden[mv[1]]; if (c.command.startsWith("mv")) delete bestanden[mv[1]]; } msg.payload = { code: er ? 0 : 1 }; verzend(n, [null, null, msg]); return; }
        if (/ress-installeer/.test(c.command)) { msg.payload = "RESS-KLAAR demo"; verzend(n, [msg, null, null]); return; } const l = Object.keys(bestanden).filter(p => p.startsWith(STATDIR)); const kb = Math.round(l.reduce((t, p) => t + bestanden[p].length, 0) / 1024); msg.payload = l.map(p => p.slice(STATDIR.length)).join("\n") + "\n===\n/dev/demo 1048576 " + (212000 + kb) + " " + (836576 - kb) + " 21% /data\n"; verzend(n, [msg, null, null]); }; },
    "http request"(n, c) { n._in = (msg) => noteer(c, msg.url || c.url) || vSetTimeout(() => verzend(n, Object.assign(msg, internet(msg, c))), 400); },
    "victron-input-custom"(n, c) { n._pad = c.path; },
    "victron-output-custom"(n, c) { n._in = (msg) => { noteer(c, c.path, msg.payload); const v = Number(msg.payload); if (Number.isFinite(v) && !proef.doof) inst.gx[c.path] = v; }; },
    "mqtt in"(n, c) {
        if (Number(c.inputs) === 1) {   // zelf aan- en afmelden met een bericht (omvormers herkennen, build 70)
            const l = []; n._re = { test: (t) => l.some(r => r.test(t)) };
            n._in = (msg) => {
                const t = [].concat(msg.topic || []).map(x => x.topic || x);
                if (msg.action === "unsubscribe") { l.length = 0; return; }
                t.forEach(x => l.push(new RegExp("^" + x.replace(/[.$]/g, "\\$&").replace(/\+/g, "[^/]+") + "$")));
                if (proef.mqtt !== false) I.herkenning().forEach(([k, w]) => mqtt(k, JSON.stringify({ value: w })));
            };
            return;
        }
        n._re = new RegExp("^" + c.topic.replace(/[.$]/g, "\\$&").replace(/\+/g, "[^/]+").replace(/\/#$/, "(/.*)?") + "$");
    },
    "mqtt out"(n, c) { n._in = (msg) => { const topic = msg.topic || c.topic; noteer(c, topic, msg.payload); if (/^robosoft\/evtimer\//.test(topic)) mqtt(topic, msg.payload); else I.mqttIn(inst, topic, msg.payload); }; },   // de timer komt terug bij de flow, zoals via de broker
};
let mqttNodes = [], victronNodes = [];
const mqtt = (topic, payload) => mqttNodes.forEach(n => { if (n._re.test(topic)) verzend(n, { topic, payload: kloon(payload) }); });
let vorigMqtt = {}, volleRonde = 0;
// Externe apparaten (build 78), verzonnen: ze melden zichzelf aan zoals docs/apparaat-firmware.md vraagt. De klok loopt versneld, dus elke ronde opnieuw.
const LOS = [["altherma-demo01", "Warmtepomp", "Demo-warmtepomp", ["warmtepomp"], [["stand", "Stand", "keuze", "", "Bedrijf", 1, { uit: "Uit", verwarmen: "Verwarmen", koelen: "Koelen", water: "Warm water" }], ["aanvoer", "Aanvoer", "getal", "°C", "Temperaturen", 1], ["retour", "Retour", "getal", "°C", "Temperaturen"], ["boiler", "Boiler", "getal", "°C", "Temperaturen", 1], ["buiten", "Buiten", "getal", "°C", "Temperaturen"], ["waterdruk", "Waterdruk", "getal", "bar", "Water"], ["warmte", "Warmte nu", "getal", "kW", "Energie"], ["stroom", "Stroom nu (geschat)", "getal", "kW", "Energie"], ["starts", "Starts vandaag", "getal", "", "Energie"]]],
    ["ventilatie-demo01", "Ventilatie", "Demo-ventilatie", ["ventilatie"], [["toevoer", "Toevoer", "getal", "m³/h", "Lucht", 1], ["afvoer", "Afvoer", "getal", "m³/h", "Lucht", 1], ["filter", "Filter", "keuze", "", "Onderhoud", 1, { goed: "Goed", vervangen: "Vervangen" }]]],
    ["sensor-demo01", "Tuinsensor", "Demo-sensor", ["sensor"], [["temperatuur", "Temperatuur", "getal", "°C", "Weer", 1], ["vocht", "Luchtvochtigheid", "getal", "%", "Weer", 1]]]];
function apparaten() {
    const u = G.uurVan(klok.nu), warmWater = u >= 12 && u < 14, r = (n, a) => (G.toeval(n, Math.floor(klok.nu / 600000)) - .5) * a, buiten = 15 + 8 * Math.sin((u - 9) / 24 * 2 * Math.PI) + r("bu", .4);
    const w = { "altherma-demo01": { stand: warmWater ? "water" : "uit", aanvoer: (warmWater ? 52 : 26) + r("aa", 1), retour: (warmWater ? 46.5 : 25.6) + r("re", 1), boiler: u < 12 ? 47 - u * .3 : warmWater ? 43.5 + (u - 12) * 4 : 51.5 - (u - 14) * .3, buiten, waterdruk: 1.6, warmte: warmWater ? 5.4 : 0, stroom: warmWater ? 1.7 : 0, starts: u < 12 ? 0 : 1 },
        "ventilatie-demo01": { toevoer: Math.round(145 + r("to", 8)), afvoer: Math.round(150 + r("af", 8)), filter: "goed" }, "sensor-demo01": { temperatuur: buiten, vocht: Math.round(62 + r("vo", 6)) } };
    for (const [id, naam, merk, functies, velden] of LOS) {
        mqtt(`robosoft/apparaat/${id}/info`, JSON.stringify({ v: 1, naam, merk, firmware: "1.0.0", interval: 3600, functies, velden: velden.map(([i, n, type, eenheid, groep, hoofd, opties]) => ({ id: i, naam: n, type, eenheid, groep, hoofd: !!hoofd, opties, goed: i === "filter" ? ["goed"] : undefined })) }));
        mqtt(`robosoft/apparaat/${id}/status`, "online"); mqtt(`robosoft/apparaat/${id}/waarden`, JSON.stringify({ v: 1, ts: klok.nu, w: w[id] }));
    }
    // De lezer bij de oprit: bij het vertrek in de ochtend en bij thuiskomst
    mqtt("robosoft/ress/auto/lezer", JSON.stringify({ v: 1, online: true }));
    const meld = (naam, soort, x) => { if (inst.gedaan[naam]) return; inst.gedaan[naam] = true; mqtt("robosoft/ress/auto/" + soort, JSON.stringify(Object.assign({ v: 1, id: Array.from(naam + "0000000000000000").slice(0, 16).map(c => (c.charCodeAt(0) % 16).toString(16)).join(""), ts: klok.nu, lezer: "oprit", auto: G.DONGLE, mac: "" }, x))); };
    const details = (soc, km) => ({ soc, km, spanning: 389.2, stroom: -.6, temp: 21, tempMin: 20, tempMax: 22, v12: 13.1, soh: 97, celMin: 4052, celMinNr: 17, celMax: 4059, celMaxNr: 62, cycli: 118, kwhGeladen: 6940, kwhOntladen: 6215, foutcodes: [] });
    if (!inst.gedaan.terug) { meld("a1", "meting", { reden: "handmatig", soc: Math.round(inst.ev.soc), km: 31240 }); meld("b2", "details", details(Math.round(inst.ev.soc), 31240)); }
    else { meld("c3", "aankomst", {}); meld("d4", "meting", { reden: "aankomst", soc: Math.round(inst.ev.soc), km: 31302 }); meld("e5", "details", details(Math.round(inst.ev.soc), 31302)); }
}
function uitInstallatie() {
    victronNodes.forEach(n => { const v = I.victron(inst, n._pad); if (v !== null) verzend(n, { payload: v, topic: n.name }); });
    const vol = klok.nu - volleRonde >= 60000; if (vol && !proef.leeg) apparaten(); if (vol) { volleRonde = klok.nu; mqtt("N/demo/system/0/Serial", { value: "demo" }); }
    for (const [voor, w] of [["N/demo/evcharger/40/", I.laadpaal(inst)], ["N/demo/battery/512/", I.bms(inst)], ["N/demo/vebus/276/", I.omvormers(inst)]])
        for (const k in w) if (vol || vorigMqtt[voor + k] !== w[k]) { vorigMqtt[voor + k] = w[k]; mqtt(voor + k, { value: w[k] }); }
}
function loopTimers() {
    for (let i = 0; i < 500; i++) {
        let t = null; for (const x of timers) if (x.om <= klok.nu && (!t || x.om < t.om)) t = x;
        if (!t) return;
        if (t.elke) t.om += Math.ceil((klok.nu - t.om + 1) / t.elke) * t.elke; else if (t.cron) t.om = cronVolgende(t.cron, klok.nu); else timers.splice(timers.indexOf(t), 1);
        if (t.scherm) { const e = performance.now(); if (spoelen || e - t.echt < 1000) { telAlsVerstuurd(t.poorten); continue; } t.echt = e; }
        try { t.fn(); } catch (e) { meldFout({ name: "timer" }, e); }
    }
}
let laatsteUit = 0, spoelen = false;
const ververs = () => { timers.filter(t => t.scherm).forEach(t => { try { t.fn(); } catch (e) { meldFout({ name: "timer" }, e); } }); };
function stap(dt) {
    klok.nu += dt;
    I.verloop(inst, dt);
    if (klok.nu - laatsteUit >= 4900) { laatsteUit = klok.nu; uitInstallatie(); }
    loopTimers();
}

// ---- verbinding met de schermen: de laatste waarde per onderdeel telt, hooguit vijf keer per seconde ----
const buffer = new Map(); let socket = null;
function maakSocket() {
    const e = new EventEmitter(); e.setMaxListeners(0);
    socket = { id: "demo", handshake: { address: "demo", query: { clientId: "demo" } }, on: e.on.bind(e), off: e.off.bind(e), removeAllListeners: e.removeAllListeners.bind(e), _in: e.emit.bind(e),
        emit: (naam, ...a) => { const s = JSON.stringify(a); if (!naam.startsWith("msg-input:")) { leeg(); stuur({ soort: "socket", naam, a: s }); return; } const k = naam + "|" + (a[0] && a[0].topic) + "|" + (!a[0] || a[0].payload === undefined ? "u" : a[0].payload === null ? "leeg" : typeof a[0].payload === "object" && !Array.isArray(a[0].payload) ? Object.keys(a[0].payload).slice(0, 6).join() : "w"); buffer.delete(k); buffer.set(k, [naam, s]); } };
    leegServer.Server.laatste.emit("connection", socket);
}
const leeg = () => { if (!buffer.size) return; const l = [...buffer.values()]; buffer.clear(); stuur({ soort: "reeks", l }); };

// ---- foto's van de toestand, om terug te kunnen in de dag ----
let fotos = [];
const ZWAAR = ["ui_vertalingen"], BLIJFT = ["victron_blok_instellingen", "cyclus_instellingen", "tarief_instellingen", "locatie_instellingen", "vrm_instellingen", "prijsbron_instellingen", "api_instellingen", "stat_instellingen", "accu_kosten_kwh", "ess_tijdzone", "ui_taal", "verversen"];
const kopie = (m) => { const o = {}; for (const k in m) { if (ZWAAR.includes(k)) o[k] = m[k]; else if (k === "stat_data") { const mnd = G.dagVan(klok.nu).slice(0, 7); o[k] = Object.assign({}, m[k]); if (o[k][mnd]) o[k][mnd] = Object.assign({}, o[k][mnd]); } else if (typeof m[k] !== "function") o[k] = kloon(m[k]); } return o; };
const alle = (w) => Object.fromEntries(Object.entries(w).map(([k, v]) => [k, kopie(v.m)]));
const foto = () => ({ ts: klok.nu, glob: kopie(glob.m), flow: alle(flowW), node: alle(nodeW), bestanden: Object.assign({}, bestanden), inst: kloon(inst), laatsteUit });
const vervang = (w, o) => { for (const k in w.m) delete w.m[k]; Object.assign(w.m, o || {}); };
function herstel(f) {
    const openNode = [...configs.values()].find(c => c.type === "function" && c.name === "Open pagina's bijhouden"), clients = openNode && kloon((nodeW[openNode.id] || { m: {} }).m.clients);   // welke pagina open staat hoort bij nu, niet bij de foto
    const houd = {}; if (glob.m.ui_taal) BLIJFT.forEach(k => { if (glob.m[k] !== undefined) houd[k] = glob.m[k]; });
    if (glob.m.ressToegang) houd.ressToegang = glob.m.ressToegang;   // functies overleven een kopie niet
    klok.nu = f.ts; const v = { glob: f.glob, flow: f.flow, node: f.node };
    const vers = { glob: kopie(v.glob), flow: Object.fromEntries(Object.entries(v.flow).map(([k, x]) => [k, kopie(x)])), node: Object.fromEntries(Object.entries(v.node).map(([k, x]) => [k, kopie(x)])) };
    vervang(glob, Object.assign(vers.glob, houd)); for (const k in flowW) vervang(flowW[k], vers.flow[k]); for (const k in nodeW) vervang(nodeW[k], vers.node[k]);
    if (clients && nodeW[openNode.id]) nodeW[openNode.id].m.clients = clients;
    if (glob.m.ress_open) { const p = [...new Set(Object.values(clients || {}).filter(Boolean))]; glob.m.ress_open = { alles: !p.length, paginas: p, vers: Object.fromEntries(p.map(x => [x, klok.nu + 10000])), schermen: 1 }; }
    bestanden = Object.assign({}, f.bestanden); inst = kloon(f.inst); laatsteUit = f.laatsteUit; vorigMqtt = {}; volleRonde = 0; buffer.clear();
    timers = timers.filter(t => t.vast); timers.forEach(t => { t.om = t.cron ? cronVolgende(t.cron, klok.nu) : klok.nu + (t.om % t.elke) % t.elke; });
    fotos = fotos.filter(x => x.ts <= f.ts);
}

// ---- bediening van de klok ----
let speel = false, snelheid = 300, rest = 0, vorig = 0, stappenBezig = false, taalVorig = null, begin = 0, einde = 0;
const pauze = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
const fotoTijd = () => { const laatst = fotos.length ? fotos[fotos.length - 1].ts : 0; if (klok.nu - laatst >= G.UUR) fotos.push(foto()); };
function toestand() {
    stuur({ soort: "klok", nu: klok.nu, speel, snelheid, begin, einde, taal: glob.m.ui_taal || "nl", soc: inst.soc, accu: inst.accuW, net: inst.net, zon: Math.round(inst.zon), huis: inst.huis, auto: inst.ev.W, autoAan: inst.ev.aan, autoSoc: inst.ev.soc, weer: inst.weer, extra: inst.extraW > 0, fouten: teller });
}
async function naar(ts, melden) {
    const van = klok.nu; let n = 0; spoelen = true;
    while (klok.nu < ts) {
        const d = Math.min(STAP, ts - klok.nu); stap(d); fotoTijd(); await pauze();
        if (melden && ++n % 40 === 0) stuur({ soort: "bezig", deel: (klok.nu - van) / (ts - van) });
    }
    spoelen = false; ververs(); await pauze();
}
async function wacht() { while (stappenBezig) await new Promise(r => setTimeout(r, 5)); stappenBezig = true; }
async function lus() {
    if (speel && !stappenBezig) {
        stappenBezig = true;
        const t = performance.now(); rest = Math.min(rest + (t - vorig) * snelheid, 40 * STAP); vorig = t;
        const min = snelheid >= 60 ? STAP : snelheid > 1 ? 5000 : 1000;
        while (rest >= min && klok.nu < einde && performance.now() - t < 150) { stap(min); rest -= min; fotoTijd(); await pauze(); }
        if (klok.nu >= einde) { speel = false; stuur({ soort: "einde" }); }
        stappenBezig = false;
    } else vorig = performance.now();
    leeg(); toestand();
    setTimeout(lus, speel ? 60 : 200);
}
const nabij = async () => { if (speel) return; await wacht(); for (let i = 0; i < 2; i++) { stap(1000); await pauze(); } stap(5000); ververs(); await pauze(); stappenBezig = false; leeg(); };
let nabijTimer = null;

async function start(flowsTekst, taal, extra) {
    const flows = JSON.parse(flowsTekst);
    const dag = G.middernacht(G.DEMODAG); begin = dag; einde = dag + G.DAG - 1000;
    klok.nu = dag - 40 * G.MIN; inst = I.nieuw(); inst.soc = 41;
    bestanden = Object.fromEntries(Object.entries(G.geschiedenis(klok.nu)).map(([k, v]) => [STATDIR + k, v]));
    bestanden[DIR + "ess_dashboard_instellingen.json"] = G.instellingen(); bestanden[DIR + "ress_geheugen.json"] = G.geheugen(klok.nu); Object.entries(G.accugezondheid(klok.nu)).forEach(([k, v]) => { bestanden[DIR + k] = v; });
    if (proef.leeg) bestanden = {};                                                                     // proef: eerste installatie, nog geen enkel bestand
    Object.assign(bestanden, extra);
    glob.m.ui_taal = taal; glob.m.ess_ingeschakeld = false; glob.m.ressToegang = proef.leeg ? undefined : toegang({ versie: "9.9.9", hoofd: true, pincode: true, actieveBeheerders: 1 });
    [laadBase, laadPage, laadGroup, laadTheme, laadTemplate, laadForm, laadSwitch, laadButton, laadText, laadEvent, laadNotification, laadControl].forEach(f => f(RED));
    flows.forEach(c => configs.set(c.id, c));
    const volgorde = { "ui-base": 0, "ui-theme": 1, "ui-page": 2, "ui-group": 3 };
    const maak = flows.filter(c => !TYPEN_ZONDER_WERKING.includes(c.type) && !c.d).sort((a, b) => (volgorde[a.type] ?? 9) - (volgorde[b.type] ?? 9));
    for (const c of maak) {
        if (c.type.startsWith("ui-")) { if (!types[c.type]) throw new Error("De demo kent dit onderdeel nog niet: " + c.type); const n = Object.create(types[c.type].prototype); types[c.type].call(n, kloon(c)); continue; }
        if (!MAKEN[c.type]) throw new Error("De demo kent deze node nog niet: " + c.type);
        const n = {}; RED.nodes.createNode(n, c); MAKEN[c.type](n, c);
    }
    mqttNodes = [...nodes.values()].filter(n => n._re); victronNodes = [...nodes.values()].filter(n => n._pad);
    const appTab = flows.find(c => c.type === "tab" && /^6\.0/.test(c.label));                                  // gegevens voor de app: de demo heeft geen app
    nodes.forEach(n => n._klok && (proef.app || !(appTab && n.z === appTab.id)) && n._klok());
    maakSocket();
    for (let i = 0; i < 90; i++) { stap(1000); await pauze(); }
    // De avond ervoor: Slim laden ingesteld voor morgenvroeg, zoals een gebruiker dat doet
    const ev = [...configs.values()].find(c => c.type === "function" && c.name === "Laadpaal: opdracht");
    if (ev) for (const payload of [{ actie: "stand", waarde: 3 }, { actie: "slimKies", id: "demo" }, { actie: "slimAanvang", waarde: 35 }, { actie: "slimDoel", waarde: 80 }, { actie: "slimKlaar", waarde: "07:30" }]) { ontvang(ev.id, { payload }); draai(); stap(1000); await pauze(); }
    for (let i = 0; i < 40; i++) { stap(1000); await pauze(); }
    if (ev) { ontvang(ev.id, { payload: { actie: "start" } }); draai(); }
    await naar(dag, true);
    fotos = [foto()];
    stuur({ soort: "klaar", prijzen: G.prijsAntwoord(G.DEMODAG).base.map(x => Number(x.price.value)) });
    leeg(); toestand(); vorig = performance.now(); lus();
}

self.onmessage = async ({ data: m }) => {
    try {
        switch (m.soort) {
            case "proef":                                                                                      // alleen voor de proeven
                Object.assign(proef, m.zet || {}); Object.entries(m.gx || {}).forEach(([k, v]) => { inst.gx[k] = v; }); Object.assign(bestanden, m.bestanden || {});
                Object.entries(m.glob || {}).forEach(([k, v]) => { if (v === null) delete glob.m[k]; else glob.m[k] = v; });
                if (m.toegang) glob.m.ressToegang = toegang(m.toegang);
                if (m.in) { ontvang(m.in, m.msg || {}); draai(); }
                if (m.mqtt) { mqtt(m.mqtt, m.payload); draai(); }
                break;
            case "start": Object.assign(proef, m.proef || {}); await start(m.flows, m.taal || "nl", m.bestanden || {}); break;
            case "sdkaart": sdKaart = m.kaart; ververs(); break;
            case "verbind": socket && socket._in("disconnect", "opnieuw"); maakSocket(); break;
            case "socket": {
                socket._in(m.naam, ...m.a);
                if (m.naam !== "widget-load") { clearTimeout(nabijTimer); nabijTimer = setTimeout(nabij, 60); } else setTimeout(leeg, 20);
                break;
            }
            case "speel": speel = m.aan; rest = 0; vorig = performance.now(); break;
            case "snelheid": snelheid = m.waarde; rest = 0; break;
            case "naar": {
                const was = speel; speel = false; await wacht();
                const doel = Math.min(einde, Math.max(begin, m.ts));
                if (doel < klok.nu) herstel([...fotos].reverse().find(f => f.ts <= doel) || fotos[0]);
                stap(1000); await naar(doel, true); for (let i = 0; i < 4 && klok.nu < einde; i++) { stap(Math.min(5000, einde - klok.nu)); await pauze(); }
                stappenBezig = false; speel = was && klok.nu < einde; rest = 0; vorig = performance.now(); leeg(); toestand(); stuur({ soort: "gereed" }); break;
            }
            case "auto": I.auto(inst, m.aan); if (m.aan) inst.ev.soc = Math.min(inst.ev.soc, 60); nabij(); break;
            case "weer": inst.weer = m.waarde; nabij(); break;
            case "extra": inst.extraW = m.aan ? 3000 : 0; nabij(); break;
            case "vraag": stuur({ soort: "antwoord", id: m.id, v: kloon(m.wat === "fouten" ? fouten : m.wat === "inst" ? inst : m.wat === "proef" ? proef.uit.splice(0) : m.wat === "bestanden" ? bestanden : m.wat === "data" ? datastore.get(m.node) : /^flow /.test(m.wat) ? flowVan(m.wat.split(" ")[1]).m[m.wat.split(" ")[2]] : glob.m[m.wat]) }); break;
        }
    } catch (e) { stappenBezig = false; stuur({ soort: "fout", tekst: String(e && e.stack || e) }); }
};
