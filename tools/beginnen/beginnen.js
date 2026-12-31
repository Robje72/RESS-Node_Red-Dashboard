// Eerste installatie, Snel instellen, de toegangsmodule en importeren/exporteren voor de app (build 70). De pop-up is beginnen.vue.
// Nieuwe installatie = er is nog geen instellingenbestand (global ress_installatie.nodig, gezet bij het lezen in 2.0). RESS houdt de accu dan in de
// wachtstand en de andere pagina's blijven dicht tot de Beheerder en de omvormers zijn ingesteld. Een bestaande installatie merkt hier niets van.
// Uitgangen: 1 stand (alle schermen)  2 antwoord (het scherm dat vroeg)  3 MQTT aan- en afmelden (herkenning)  4 MQTT vraag aan de Cerbo
//            5 formulier 1  6 formulier 4  7 module klaarzetten  8 antwoord naar de app  9 straks opnieuw naar deze functie
const MODULE = "__MODULE__";
const p = msg.payload && typeof msg.payload === "object" && !Array.isArray(msg.payload) ? msg.payload : {}, nu = Date.now(), uit = new Array(9).fill(null);
const wie = { socket: (msg._client && msg._client.socketId) || null, k: p.k || null, app: msg.app || null };
const I = global.get("ress_installatie") || {}, T = global.get("ressToegang");
const ouder = (a, b) => { const x = String(a || "0").split(".").map(Number), y = String(b).split(".").map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) < (y[i] || 0); return false; };
const st = T && typeof T.status === "function" ? T.status() : null, oud = !st || ouder(st.versie, MODULE);
// Wat er minstens nodig is (build 75): een module die een versie achterloopt houdt backups, importeren en de SD-kaart niet tegen
const mist = (v) => !st || ouder(st.versie, v), NODIG = { backup: "1.2.8", logboek: "1.2.9" };
const stap = oud ? "module" : !st.actieveBeheerders ? "beheerder" : "omvormers";
const woorden = (app) => { const w = app ? {} : (global.get("ui_vertalingen") || {})[global.get("ui_taal") || "nl"] || {}; return (t, v) => Object.entries(v || {}).reduce((a, [k, x]) => a.split("{" + k + "}").join(x), w[t] || t); };
const tr = woorden(msg.app);
const straks = (m) => { const x = new Array(9).fill(null); x[8] = m; node.send(x); };
const stand = () => ({ type: "beginnen", nodig: I.nodig === true, stap: I.nodig === true ? stap : null, module: { versie: st ? st.versie : null, nieuw: MODULE, oud, backup: !mist(NODIG.backup), klaargezet: context.get("klaargezet") === MODULE },
    beheerder: !!(st && st.actieveBeheerders), sdKaart: T && T.opslag && typeof T.opslag.kaart === "function" ? T.opslag.kaart() : null, omvormers: global.get("omvormers_instellingen") || null,
    leersessie: Date.now() - Number((global.get("accu_leersessie_sturing") || {}).ts) < 60000 });
const stuur = (aan, soort, r) => {
    const x = new Array(9).fill(null);
    if (aan.app) x[7] = { app: aan.app, antwoord: r }; else x[1] = { payload: Object.assign({ type: soort, socket: aan.socket, k: aan.k }, r) };
    return x;
};
const zetStand = () => {   // ook voor de app (publiceer.js)
    const s = stand(); global.set("ress_beginnen", { nodig: s.nodig, stap: s.stap, module: s.module, omvormers: s.omvormers });
    return s;
};
const formulieren = () => { const f = { 1: {}, 4: {} }; SLEUTELS.forEach(([a, g, k, form, std]) => { if (f[form]) f[form][FORMVELD[k] || k] = g === "gx_limieten" ? "" : huidig(g, k, std); }); return f; };

// ---- Herkenning van de omvormers: 6 seconden meelezen, alleen de nodige waarden, en dan meteen afmelden. Nooit blijvend abonneren: dat kost de Cerbo te veel rekentijd. ----
const onderwerpen = ["N/+/system/0/Serial"].concat(["ProductName", "Devices/NumberOfMultis", "Ac/NumberOfPhases", "Ac/In/1/CurrentLimit", "Dc/0/MaxChargeCurrent"].map(x => "N/+/vebus/+/" + x));
if (msg.topic === "herkend") {
    const h = context.get("herken"); context.set("herken", null);
    if (!h) return null;
    const t2 = woorden(h.wie.app), l = Object.values(h.w).filter(x => x.ProductName), r = { ok: true, gevonden: false, fout: null };
    if (!h.portal) r.fout = t2("De Cerbo antwoordt niet via MQTT. Zet op de GX bij Instellingen > Integraties \"MQTT-toegang\" aan, of vul alles zelf in.");
    else if (!l.length) r.fout = t2("Geen omvormer gevonden. Vul alles zelf in.");
    else if (l.length > 1) r.fout = t2("Er zijn meer systemen met omvormers gevonden. Vul alles zelf in.");
    else {
        const x = l[0], i = RESSINST.zoek(x.ProductName), n = Number(x["Devices/NumberOfMultis"]) || 0, f = Number(x["Ac/NumberOfPhases"]) === 3 ? 3 : 1;
        r.naam = String(x.ProductName).slice(0, 60); r.stroomIn = Number(x["Ac/In/1/CurrentLimit"]) || null; r.maxLaadA = Number(x["Dc/0/MaxChargeCurrent"]) || null; r.fasen = f;
        if (n > 0 && n % f === 0 && RESSINST.aantallen(f).includes(n)) r.aantal = n;
        if (i < 0) r.fout = t2("{n} staat niet in de lijst. Kies \"Mijn omvormer staat er niet bij\".", { n: r.naam });
        else { r.gevonden = true; r.omvormer = RESSINST.T[i][0]; }
    }
    node.status({ fill: r.gevonden ? "green" : "yellow", shape: "dot", text: r.gevonden ? `gevonden: ${r.aantal || "?"} × ${r.omvormer}` : String(r.fout).slice(0, 60) });
    const x = stuur(h.wie, "herkend", r); x[2] = { action: "unsubscribe", topic: onderwerpen };
    return x;
}
const mq = /^N\/([^/]+)\/(system|vebus)\/([^/]+)\/(.+)$/.exec(String(msg.topic || ""));
if (mq) {
    const h = context.get("herken"); if (!h) return null;
    if (mq[2] === "vebus") {
        let v = msg.payload;
        if (typeof v === "string") { try { v = JSON.parse(v); } catch (e) { return null; } }
        (h.w[mq[3]] = h.w[mq[3]] || {})[mq[4]] = v && typeof v === "object" ? v.value : null;
    }
    if (h.portal) return null;
    h.portal = mq[1];
    uit[3] = { topic: "R/" + mq[1] + "/keepalive", payload: "" };   // eerst weten welke Cerbo het is, dan alles een keer laten sturen
    return uit;
}
if (p.actie === "herken") {
    if (context.get("herken")) return stuur(wie, "herkend", { ok: false, code: "bezig", fout: tr("Er wordt al gezocht.") });
    context.set("herken", { w: {}, portal: null, wie });
    uit[2] = { action: "subscribe", topic: onderwerpen.map(t => ({ topic: t, qos: 0 })) };
    context.set("klok", setTimeout(() => straks({ topic: "herkend" }), 6000));
    node.status({ fill: "blue", shape: "dot", text: "omvormers zoeken" });
    return uit;
}

// ---- Opdracht van de app die iets wijzigt: de Beheerder controleren (build 73). Niet als er nog geen Beheerder of werkende toegangsmodule is, want dan
//      kan de eerste installatie niet. controleerBeheerder zit ook in oudere modules: "module" komt juist als die er nog staat. ----
if (msg.app && ["module", "bewaar"].includes(p.actie) && st && st.actieveBeheerders && typeof T.controleerBeheerder === "function") {
    const b = p.beheerder || {}, a = !b.naam && b.id && typeof T.lijst === "function" ? T.lijst().find(x => x.id === b.id) : null, naam = b.naam || (a && a.naam);
    const r = naam && b.pincode ? T.controleerBeheerder(naam, String(b.pincode)) : { ok: false, fout: "Vul de naam en pincode van een Beheerder in." };
    if (!r.ok) return stuur(wie, "", { ok: false, code: /geblokkeerd/i.test(r.fout) ? "geblokkeerd" : /pincode onjuist/i.test(r.fout) ? "pincode" : "beheerder", fout: r.fout });
}

// ---- Toegangsmodule klaarzetten: het script met de bestanden staat in de volgende node. Het maakt eerst back-ups. ----
if (p.actie === "module") {
    context.set("modulevraag", wie); uit[6] = { payload: "module" };
    node.status({ fill: "blue", shape: "dot", text: "toegangsmodule klaarzetten" });
    return uit;
}
if (msg.topic === "module-klaar") {
    const t = String(msg.payload || ""), ok = /RESS-KLAAR/.test(t), reden = (/RESS-FOUT: (\w+)/.exec(t) || [])[1] || "", v = context.get("modulevraag") || {}, t2 = woorden(v.app);
    if (ok) context.set("klaargezet", MODULE);
    else node.warn("Toegangsmodule niet geplaatst: " + t.slice(0, 500));
    node.status({ fill: ok ? "green" : "red", shape: "dot", text: ok ? `module ${MODULE} klaargezet: Node-RED uit en weer aan` : "module niet geplaatst: " + (reden || "onbekend") });
    const x = stuur(v, "module", { ok, code: ok ? null : "mislukt", fout: ok ? null : t2(reden === "schrijven" ? "De Cerbo weigert het schrijven. Doe het via SSH." : reden === "instellingen" ? "Je settings-user.js is niet veilig aan te vullen en is niet gewijzigd. Voeg de regel hieronder zelf toe." : "Plaatsen is niet gelukt. Doe het via SSH.") });
    x[0] = { payload: Object.assign(zetStand(), ok ? { module: { versie: st ? st.versie : null, nieuw: MODULE, oud, backup: !mist(NODIG.backup), klaargezet: true } } : {}) };
    return x;
}

// ---- Snel instellen: rekenen (app) en bewaren. Ook de laatste stap van de eerste installatie. ----
if (p.actie === "reken") {
    const r = RESSINST.reken(p.invoer), zin = ([t, v]) => tr(t, v);
    if (r.ok) { r.let = r.let.map(zin); r.info = r.info.map(zin); }
    return stuur(wie, "reken", Object.assign({ code: r.ok ? null : "velden", fout: r.ok ? null : "Nog niet alles is ingevuld: " + r.mist.join(", ") }, r));
}
if (p.actie === "lijst") return stuur(wie, "lijst", { ok: true, types: RESSINST.T.map(([naam, w, a, inA, dc]) => ({ naam, w, laadA: a, maxInA: inA, dcA: dc })), net: RESSINST.NET, zekeringen: RESSINST.ZEK });
if (p.actie === "bewaar") {
    const r = RESSINST.reken(p.invoer);
    if (!r.ok) return stuur(wie, "bewaard", { ok: false, code: "velden", fout: tr("Vul eerst alles in.") });
    if (I.nodig && stap !== "omvormers") return stuur(wie, "bewaard", { ok: false, code: "installatie", fout: tr("Maak eerst een Beheerder aan.") });
    const f = formulieren(), W = r.waarden, i = p.invoer;
    uit[4] = { payload: Object.assign(f[1], { aansluitlimietNetKw: W.aansluitlimietNetKw, ladenDagAcSetpointW: W.ladenDagAcSetpointW, ladenNachtAcSetpointW: W.ladenNachtAcSetpointW, ontlaadDagAcSetpointW: W.ontlaadDagAcSetpointW, ontlaadNachtAcSetpointW: W.ontlaadNachtAcSetpointW }) };
    uit[5] = { payload: Object.assign(f[4], { accuCapaciteitKwh: W.accuCapaciteitKwh, prijsbronUrl: "" }) };
    const vorig = global.get("omvormers_instellingen");
    global.set("omvormers_instellingen", { type: i.type, eigenW: Number(i.eigenW) || null, eigenA: Number(i.eigenA) || null, fasen: Number(i.fasen), hoofdA: Number(i.hoofdA), aantal: Number(i.aantal), inA: Number(i.inA), uitA: Number(i.uitA), kwh: Number(i.kwh), accuA: Number(i.accuA), auto: i.auto === true, ts: nu });
    if (I.nodig) global.set("ress_installatie", { nodig: false, klaar: nu });
    setTimeout(() => {
        const n = global.get("victron_blok_instellingen") || {}, goed = n.ladenDagAcSetpointW === W.ladenDagAcSetpointW && n.ontlaadDagAcSetpointW === W.ontlaadDagAcSetpointW && Number(n.accuCapaciteitKwh) === W.accuCapaciteitKwh;
        if (!goed) { global.set("omvormers_instellingen", vorig); if (I.nodig) global.set("ress_installatie", I); }
        node.status({ fill: goed ? "green" : "red", shape: "dot", text: goed ? "Snel instellen: opgeslagen" : "Snel instellen: niet opgeslagen" });
        node.send(stuur(wie, "bewaard", { ok: goed, code: goed ? null : "geweigerd", fout: goed ? null : tr("Niet opgeslagen. Controleer de waarden bij Instellingen > 1 en 4.") }));
        straks({ topic: "stand" });
    }, 800);
    return uit;
}

// ---- App: backups en SD-kaart (build 73), de toegangsmodule controleert de Beheerder ----
if (msg.app && ["backups", "backupMaken", "backupOphalen", "backupToevoegen", "backupKopieren", "backupWissen", "kaartVergeten", "kaartGezien", "kaartAfmelden", "kaartGebruiken", "geschiedenisTerug", "logDagen", "logDag"].includes(p.actie)) {
    const v = NODIG[/^log/.test(p.actie) ? "logboek" : "backup"];
    if (mist(v) || typeof T.appOpslag !== "function") return stuur(wie, "", { ok: false, code: "module", fout: `De toegangsmodule op de Cerbo is te oud (versie ${v} of nieuwer nodig).` });
    const b = p.beheerder || {};
    T.appOpslag(p.actie, { naam: b.naam, id: b.id, pincode: b.pincode, plek: p.plek, naamBackup: p.naam, namen: p.namen, van: p.van, naar: p.naar, bestand: p.bestand, app: p.app, dag: p.dag, deel: p.deel ?? 1, alles: p.alles })
        .then(r => { node.send(stuur(wie, "", r)); straks({ topic: "tik" }); }, () => node.send(stuur(wie, "", { ok: false, code: "mislukt", fout: "Dit is niet gelukt. Probeer het opnieuw." })));
    return null;
}

// ---- App: exporteren en importeren. Het bestand is versleuteld; de pincode van de Beheerder hoort bij de opdracht. ----
if (msg.app && ["exporteer", "importeer", "overnemen"].includes(p.actie)) {
    if (mist(NODIG.backup)) return stuur(wie, "", { ok: false, code: "module", fout: `De toegangsmodule op de Cerbo is te oud (versie ${NODIG.backup} of nieuwer nodig).` });
    const b = p.beheerder || {}, o = { naam: b.naam, id: b.id, pincode: b.pincode, bestand: p.bestand, backup: p.actie === "importeer" && p.backup && typeof p.backup === "object" ? p.backup : null, bestandPincode: p.bestandPincode, token: p.actie === "overnemen" ? String(p.token || "-") : null, metAccount: p.metAccount === true };
    (p.actie === "exporteer" ? T.appExport(o) : T.appImport(o)).then(r => node.send(stuur(wie, "", r)), () => node.send(stuur(wie, "", { ok: false, code: "mislukt", fout: "Dit is niet gelukt. Probeer het opnieuw." })));
    return null;
}

if (p.actie === "stand" || msg.topic === "stand" || msg.topic === "tik") {
    const x = zetStand(), t = JSON.stringify(x);
    if (msg.app) return stuur(wie, "", Object.assign({ ok: true }, x));
    if (msg.topic === "tik" && t === context.get("vorig")) return null;
    context.set("vorig", t);
    node.status({ fill: x.nodig ? "yellow" : "green", shape: "dot", text: x.nodig ? "eerste installatie: " + stap : `ingesteld · toegangsmodule ${x.module.versie || "ontbreekt"}` });
    uit[0] = { payload: x };
    return uit;
}
if (msg.app) return stuur(wie, "", { ok: false, code: "onbekend", fout: "Onbekende opdracht: " + p.actie });
return null;
