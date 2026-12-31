// De nagebootste installatie: Cerbo-paden, omvormers, accu met JK-BMS, zonnepanelen, net en laadpaal met auto.
import { klok } from "./klok.js";
import { ACCU, AUTO, DEMODAG, MIN, UUR, huisW, middernacht, toeval, uurVan, zonW } from "./gegevens.js";

const RI = .008;                         // inwendige weerstand van het pakket (ohm)
const OCV = [[0, 2.93], [1, 3.02], [3, 3.12], [6, 3.19], [10, 3.215], [20, 3.25], [30, 3.275], [45, 3.29], [60, 3.305], [70, 3.325], [90, 3.335], [97, 3.35], [99, 3.40], [100, 3.52]];
const CVL = 56, VOL_CEL = CVL / ACCU.cellen;
const ocv = (s) => { let j = 0; while (j < OCV.length - 2 && OCV[j + 1][0] <= s) j++; const [a, b] = [OCV[j], OCV[j + 1]]; return a[1] + (b[1] - a[1]) * (s - a[0]) / (b[0] - a[0]); };
const afwijking = Array.from({ length: ACCU.cellen }, (_, i) => i === 6 ? -.006 : i === 2 ? .005 : (toeval("cel", i) - .5) * .006);

export const nieuw = () => ({
    soc: 46, I: 0, V: 52.6, temp: 19.5, accuW: 0, omvW: 0, acW: 0, net: 0, zon: 0, huis: 0, ladenAh: 0, volSinds: null, laatstVol: klok.nu - 2 * UUR * 9,
    gx: { "/Settings/CGwacs/AcPowerSetPoint": -50, "/Settings/CGwacs/BatteryLife/MinimumSocLimit": 10, "/Settings/CGwacs/MaxChargePower": -1, "/Settings/CGwacs/MaxDischargePower": -1,
        "/Settings/CGwacs/MaxFeedInPower": -1, "/Settings/SystemSetup/MaxChargeCurrent": -1, "/Settings/DynamicEss/Mode": 0, "/Settings/CGwacs/BatteryLife/State": 10 },
    ev: { aan: true, soc: 35, laadt: false, A: 10, mode: 0, W: 0, kwh: 0, sec: 0, totaal: 4218.4 },
    weer: "zon", extraW: 0, gedaan: {},
});

export function verloop(s, dt) {
    const nu = klok.nu, uren = dt / UUR;
    // Auto: vertrekt en komt terug volgens de demodag
    const dag = middernacht(DEMODAG);
    if (nu >= dag + 8 * UUR && !s.gedaan.weg) { s.gedaan.weg = true; auto(s, false); }
    if (nu >= dag + 17.75 * UUR && !s.gedaan.terug) { s.gedaan.terug = true; if (!s.ev.aan) { auto(s, true); s.ev.soc = 41; } }
    // Zon en huis
    const wolk = s.weer === "zon" ? .97 + .03 * toeval("w", Math.floor(nu / (4 * MIN))) : s.weer === "wissel" ? .28 + .72 * toeval("w", Math.floor(nu / (6 * MIN))) : .16 + .1 * toeval("w", Math.floor(nu / (10 * MIN)));
    s.zon += (zonW(nu) * wolk - s.zon) * Math.min(1, dt / 45000); if (s.zon < 3) s.zon = 0;
    s.huis = huisW(nu) + s.extraW;
    // Laadpaal
    const ev = s.ev;
    if (!ev.aan || ev.soc >= 100) { if (ev.laadt && ev.soc >= 100) ev.vol = true; ev.laadt = ev.laadt && ev.aan && !ev.vol; }
    ev.W = ev.aan && ev.laadt && !ev.vol ? Math.round(ev.A * 690 * (ev.soc > 92 ? Math.max(.25, (100 - ev.soc) / 8) : 1)) : 0;
    ev.soc = Math.min(100, ev.soc + ev.W * uren / 1000 * (1 - AUTO.verlies / 100) / AUTO.cap * 100);
    if (ev.W) { ev.kwh += ev.W * uren / 1000; ev.totaal += ev.W * uren / 1000; ev.sec += dt / 1000; }
    // Omvormers: het net naar het grid setpoint regelen, binnen de grenzen van de GX en de BMS
    const gx = s.gx, last = s.huis + ev.W - s.zon, dess = gx["/Settings/DynamicEss/Mode"] > 0;
    let ac = (dess ? 0 : gx["/Settings/CGwacs/AcPowerSetPoint"]) - last;
    const maxL = gx["/Settings/CGwacs/MaxChargePower"], maxO = gx["/Settings/CGwacs/MaxDischargePower"], dvcc = gx["/Settings/SystemSetup/MaxChargeCurrent"], minSoc = gx["/Settings/CGwacs/BatteryLife/MinimumSocLimit"];
    const eigenV = ocv(s.soc) * ACCU.cellen;
    if (ac > 0) {
        ac = Math.min(ac, 9000, maxL >= 0 ? maxL : 1e9);
        let I = ac * .95 / Math.max(48, s.V);
        I = Math.min(I, 200, dvcc >= 0 ? dvcc : 1e9, Math.max(0, (CVL - eigenV) / RI));
        if (s.soc >= 100) I = 0;
        s.I = I; ac = I * s.V / .95;
    } else {
        ac = Math.max(ac, -9000, maxO >= 0 ? -maxO : -1e9);
        if (s.soc <= minSoc || s.soc <= 0) ac = 0;
        s.I = ac / .95 / Math.max(44, s.V);
    }
    if (Math.abs(ac) < 25) { ac = 18; s.I = -.35; }
    s.V = eigenV + s.I * RI;
    s.soc = Math.min(100, Math.max(0, s.soc + s.I * uren / ACCU.echtAh * 100));
    if (s.I > 0 && s.V > CVL - .15 && s.I < 12) { s.soc = 100; s.laatstVol = nu; }
    s.temp += ((19.5 + Math.min(6, Math.abs(s.I) / 30)) - s.temp) * Math.min(1, dt / (2 * UUR));
    s.accuW = Math.round(s.V * s.I); s.acW = Math.round(ac); s.omvW = s.accuW;
    s.net = Math.round(last + ac);
}
export function auto(s, aan) {
    s.ev.aan = aan; s.ev.laadt = false; s.ev.vol = false; s.ev.W = 0;
    if (aan) { s.ev.kwh = 0; s.ev.sec = 0; }
}
const ruis = (naam, a) => (toeval(naam, Math.floor(klok.nu / 5000)) - .5) * a;
export function victron(s, pad) {
    if (pad in s.gx) return s.gx[pad];
    const fase = (w, i, naam) => Math.round(w * [.36, .31, .33][i] + ruis(naam + i, Math.min(30, Math.abs(w) * .1)));
    const m = /\/L([123])\/Power$/.exec(pad), i = m ? Number(m[1]) - 1 : 0;
    if (pad.startsWith("/Ac/Grid/")) return fase(s.net, i, "n");
    if (pad.startsWith("/Ac/Consumption/")) return fase(s.huis + s.ev.W, i, "c");
    if (pad.startsWith("/Ac/PvOnGrid/")) return Math.round(s.zon * [.36, .31, .33][i]);
    if (pad.startsWith("/Ac/PvOnOutput/") || pad === "/Dc/Pv/Power") return 0;
    switch (pad) {
        case "/Dc/Battery/Soc": return Math.round(s.soc * 10) / 10;
        case "/Dc/Battery/Power": return s.accuW;
        case "/Dc/Battery/Voltage": return Math.round(s.V * 100) / 100;
        case "/Dc/Battery/Current": return Math.round(s.I * 10) / 10;
        case "/Dc/Battery/Temperature": return Math.round(s.temp);
        case "/Dc/Vebus/Power": return s.omvW;
        case "/SystemState/State": return 252;
    }
    return null;
}
export function laadpaal(s) {
    const e = s.ev;
    return { Status: !e.aan ? 0 : e.vol ? 3 : e.W ? 2 : 1, Mode: e.mode, SetCurrent: e.A, MaxCurrent: 16, "Ac/Power": e.W, "Ac/L1/Power": Math.round(e.W / 3), "Ac/L2/Power": Math.round(e.W / 3), "Ac/L3/Power": Math.round(e.W / 3), "Ac/Energy/Forward": Math.round(e.kwh * 100) / 100,
        Current: Math.round(e.W / 690 * 10) / 10, StartStop: e.laadt ? 1 : 0, Connected: 1, ProductName: "EV Charging Station", CustomName: "Laadpaal", "Session/Energy": Math.round(e.kwh * 100) / 100, "Session/Time": Math.round(e.sec), ChargingTime: Math.round(e.sec), AutoStart: 1, Position: 0 };
}
// Wat de omvormers zelf meten: accukant (+ = laden) en de wisselstroomkant (ingang min uitgang = vermogen in de accu)
export function omvormers(s) {
    const a = Math.round((s.I + ruis("oa", Math.min(2, Math.abs(s.I) * .02))) * 10) / 10, v = Math.round((s.V - .03 + ruis("ov", .02)) * 100) / 100;
    return { "Dc/0/Voltage": v, "Dc/0/Current": a, "Dc/0/Power": Math.round(a * v), "Ac/ActiveIn/P": s.acW, "Ac/Out/P": 0 };
}
export function bms(s) {
    const cel = ocv(s.soc) + s.I * RI / ACCU.cellen, uitloop = s.soc < 6 ? (6 - s.soc) * 1.2 : s.soc > 98.5 ? (s.soc - 98.5) * 2.2 : 1;
    const c = afwijking.map((a, i) => Math.round((cel + a * uitloop + ruis("cv" + i, .0012)) * 1000) / 1000), ah = ACCU.nominaalAh * s.soc / 100;
    const w = { ProductName: "JK-BMS", CustomName: "JK-BMS thuisaccu", FirmwareVersion: "15.38", HardwareVersion: "15A", Serial: "DEMO-0001", Connected: 1, "Mgmt/Connection": "Demo",
        Soc: Math.round(s.soc * 10) / 10, Soh: 97, "Dc/0/Voltage": Math.round(s.V * 100) / 100, "Dc/0/Current": Math.round(s.I * 10) / 10, "Dc/0/Power": s.accuW, "Dc/0/Temperature": Math.round(s.temp * 10) / 10,
        InstalledCapacity: ACCU.nominaalAh, Capacity: Math.round(ah * 10) / 10, ConsumedAmphours: Math.round((ACCU.nominaalAh - ah) * 10) / 10,
        "Info/MaxChargeVoltage": CVL, "Info/MaxChargeCurrent": s.soc >= 100 ? 0 : 200, "Info/MaxDischargeCurrent": 200, "Info/BatteryLowVoltage": 46.4, "Info/ChargeMode": s.soc >= 100 ? "Float" : "Bulk",
        "System/NrOfCellsPerBattery": ACCU.cellen, "System/MaxCellTemperature": Math.round((s.temp + 1) * 10) / 10, "System/MinCellTemperature": Math.round((s.temp - .8) * 10) / 10,
        "System/Temperature1": Math.round((s.temp + 1) * 10) / 10, "System/Temperature2": Math.round((s.temp - .8) * 10) / 10, "System/MOSTemperature": Math.round((s.temp + 3 + Math.abs(s.I) / 25) * 10) / 10,
        "System/NrOfModulesOnline": 1, "System/NrOfModulesOffline": 0, "System/NrOfModulesBlockingCharge": 0, "System/NrOfModulesBlockingDischarge": 0,
        "Io/AllowToCharge": 1, "Io/AllowToDischarge": 1, "Io/AllowToBalance": 1, Balancing: s.soc > 98 && s.I > 0 ? 1 : 0, Heating: 0,
        "History/ChargeCycles": 214, "History/TotalAhDrawn": -64820, "History/ChargedEnergy": 3590, "History/DischargedEnergy": 3380, "History/TimeSinceLastFullCharge": Math.round((klok.nu - s.laatstVol) / 1000),
        "Voltages/Diff": Math.round((Math.max(...c) - Math.min(...c)) * 1000) / 1000 };
    if (s.I < -1) w.TimeToGo = Math.round(ah / -s.I * 3600);
    c.forEach((v, i) => { w["Voltages/Cell" + (i + 1)] = v; w["Balances/Cell" + (i + 1)] = w.Balancing && v === Math.max(...c) ? 1 : 0; });
    const laag = Math.min(...c) < 2.9 ? 2 : 0;
    ["LowVoltage", "HighVoltage", "LowCellVoltage", "HighCellVoltage", "HighChargeCurrent", "HighDischargeCurrent", "CellImbalance", "LowTemperature", "HighTemperature", "InternalFailure"].forEach(k => w["Alarms/" + k] = k === "LowCellVoltage" ? laag : 0);
    return w;
}
// Wat de Cerbo over de omvormers meldt (Snel instellen > omvormers zoeken, build 70)
export const herkenning = () => [["N/demo/system/0/Serial", "demo"]].concat(Object.entries({ ProductName: "MultiPlus-II 48/3000/35-32", "Devices/NumberOfMultis": 3, "Ac/NumberOfPhases": 3, "Ac/In/1/CurrentLimit": 16, "Dc/0/MaxChargeCurrent": 105 }).map(([k, w]) => ["N/demo/vebus/276/" + k, w]));
// Schrijfopdracht via MQTT (laadpaal). De timer zit sinds build 73 in de flow zelf (7.0, Laadtimer).
export function mqttIn(s, topic, payload) {
    let p; try { p = typeof payload === "string" ? JSON.parse(payload) : payload; } catch (e) { return; }
    const m = /^W\/demo\/evcharger\/40\/(.+)$/.exec(topic); if (!m || !p) return;
    if (m[1] === "SetCurrent") s.ev.A = Number(p.value);
    if (m[1] === "Mode") s.ev.mode = Number(p.value);
    if (m[1] === "StartStop") { s.ev.laadt = !!Number(p.value) && s.ev.aan; }
}
