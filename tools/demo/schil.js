// De balk onder het dashboard: klok, snelheid, tijdlijn en het paneel Nabootsing. Start de motor (web worker) en het venster.
const $ = (id) => document.getElementById(id);
const T = {
    nl: { laden: "De voorgeschiedenis en de avond ervoor worden nagebootst. Dit duurt een paar seconden.", speel: "Afspelen", stop: "Pauze", snelheid: "Snelheid", dag: "Tijdstip van de dag", per: ["1×", "60×", "300×", "900×"], tip: ["echte tijd", "een dag in 24 min", "een dag in 5 min", "een dag in 2 min"],
        knop: "Nabootsing", kop: "Nabootsing", uitleg: "De echte flows van build {n} ({v}, {d}) draaien hier in je browser op een verzonnen zomerdag. Er wordt niets aangestuurd.", weer: "Weer", zon: "Zonnig", wissel: "Wisselend", wolk: "Bewolkt", auto: "Auto aan de laadpaal", ja: "Aangesloten", nee: "Weg", extra: "Extra verbruik in huis", aan: "3 kW aan", uit: "Uit",
        opnieuw: "Dag opnieuw beginnen", bekijk: "Bekijk als", spoel: "Spoelen naar", z: "Zon", h: "Huis", a: "Accu", n: "Net", l: "Auto", kies: "Wie ben je?", kiest: "In de demo is geen pincode nodig.", beheerder: "Beheerder", gebruiker: "Gebruiker", gast: "Gast", rb: "Alles, ook Instellingen en Toegang", rg: "Kijken en bedienen, geen Instellingen", ra: "Alleen kijken", fout: "De demo kan niet starten in deze browser. Gebruik een recente versie van Chrome, Edge, Firefox of Safari.", nietdemo: "Dit werkt niet in de demo, wel op een echte installatie." },
    en: { laden: "Simulating the history and the evening before. This takes a few seconds.", speel: "Play", stop: "Pause", snelheid: "Speed", dag: "Time of day", per: ["1×", "60×", "300×", "900×"], tip: ["real time", "a day in 24 min", "a day in 5 min", "a day in 2 min"],
        knop: "Simulation", kop: "Simulation", uitleg: "The real flows of build {n} ({v}, {d}) run here in your browser on an invented summer day. Nothing is being controlled.", weer: "Weather", zon: "Sunny", wissel: "Changeable", wolk: "Cloudy", auto: "Car at the charger", ja: "Connected", nee: "Away", extra: "Extra household load", aan: "3 kW on", uit: "Off",
        opnieuw: "Restart the day", bekijk: "View as", spoel: "Moving to", z: "Solar", h: "House", a: "Battery", n: "Grid", l: "Car", kies: "Who are you?", kiest: "No PIN needed in the demo.", beheerder: "Administrator", gebruiker: "User", gast: "Guest", rb: "Everything, including Settings and Access", rg: "View and operate, no Settings", ra: "View only", fout: "The demo cannot start in this browser. Use a recent version of Chrome, Edge, Firefox or Safari.", nietdemo: "This does not work in the demo, only on a real installation." },
    de: { laden: "Die Vorgeschichte und der Vorabend werden simuliert. Das dauert einige Sekunden.", speel: "Abspielen", stop: "Pause", snelheid: "Geschwindigkeit", dag: "Uhrzeit", per: ["1×", "60×", "300×", "900×"], tip: ["Echtzeit", "ein Tag in 24 Min.", "ein Tag in 5 Min.", "ein Tag in 2 Min."],
        knop: "Simulation", kop: "Simulation", uitleg: "Die echten Flows von Build {n} ({v}, {d}) laufen hier in deinem Browser an einem erfundenen Sommertag. Es wird nichts gesteuert.", weer: "Wetter", zon: "Sonnig", wissel: "Wechselhaft", wolk: "Bewölkt", auto: "Auto an der Wallbox", ja: "Angeschlossen", nee: "Weg", extra: "Zusätzlicher Verbrauch im Haus", aan: "3 kW an", uit: "Aus",
        opnieuw: "Tag neu beginnen", bekijk: "Ansehen als", spoel: "Springe zu", z: "Solar", h: "Haus", a: "Batterie", n: "Netz", l: "Auto", kies: "Wer bist du?", kiest: "In der Demo ist keine PIN nötig.", beheerder: "Administrator", gebruiker: "Benutzer", gast: "Gast", rb: "Alles, auch Einstellungen und Zugang", rg: "Ansehen und bedienen, keine Einstellungen", ra: "Nur ansehen", fout: "Die Demo kann in diesem Browser nicht starten. Verwende eine aktuelle Version von Chrome, Edge, Firefox oder Safari.", nietdemo: "Das geht nicht in der Demo, nur auf einer echten Anlage." },
    fr: { laden: "Simulation de l'historique et de la veille au soir. Cela prend quelques secondes.", speel: "Lecture", stop: "Pause", snelheid: "Vitesse", dag: "Heure de la journée", per: ["1×", "60×", "300×", "900×"], tip: ["temps réel", "un jour en 24 min", "un jour en 5 min", "un jour en 2 min"],
        knop: "Simulation", kop: "Simulation", uitleg: "Les vrais flows du build {n} ({v}, {d}) tournent ici dans votre navigateur, sur une journée d'été inventée. Rien n'est piloté.", weer: "Météo", zon: "Ensoleillé", wissel: "Variable", wolk: "Nuageux", auto: "Voiture à la borne", ja: "Branchée", nee: "Absente", extra: "Consommation supplémentaire", aan: "3 kW activés", uit: "Arrêt",
        opnieuw: "Recommencer la journée", bekijk: "Voir en tant que", spoel: "Aller à", z: "Solaire", h: "Maison", a: "Batterie", n: "Réseau", l: "Voiture", kies: "Qui êtes-vous ?", kiest: "Aucun code PIN dans la démo.", beheerder: "Administrateur", gebruiker: "Utilisateur", gast: "Invité", rb: "Tout, y compris Paramètres et Accès", rg: "Consulter et commander, sans Paramètres", ra: "Consultation seule", fout: "La démo ne peut pas démarrer dans ce navigateur. Utilisez une version récente de Chrome, Edge, Firefox ou Safari.", nietdemo: "Cela ne fonctionne pas dans la démo, seulement sur une vraie installation." },
    es: { laden: "Simulando el historial y la noche anterior. Tarda unos segundos.", speel: "Reproducir", stop: "Pausa", snelheid: "Velocidad", dag: "Hora del día", per: ["1×", "60×", "300×", "900×"], tip: ["tiempo real", "un día en 24 min", "un día en 5 min", "un día en 2 min"],
        knop: "Simulación", kop: "Simulación", uitleg: "Los flujos reales de la build {n} ({v}, {d}) se ejecutan aquí en tu navegador en un día de verano inventado. No se controla nada.", weer: "Tiempo", zon: "Soleado", wissel: "Variable", wolk: "Nublado", auto: "Coche en el cargador", ja: "Conectado", nee: "Fuera", extra: "Consumo extra en casa", aan: "3 kW encendido", uit: "Apagado",
        opnieuw: "Empezar el día de nuevo", bekijk: "Ver como", spoel: "Ir a", z: "Solar", h: "Casa", a: "Batería", n: "Red", l: "Coche", kies: "¿Quién eres?", kiest: "En la demo no hace falta PIN.", beheerder: "Administrador", gebruiker: "Usuario", gast: "Invitado", rb: "Todo, también Ajustes y Acceso", rg: "Ver y manejar, sin Ajustes", ra: "Solo ver", fout: "La demo no puede iniciarse en este navegador. Usa una versión reciente de Chrome, Edge, Firefox o Safari.", nietdemo: "Esto no funciona en la demo, solo en una instalación real." },
};
const smal = matchMedia("(max-width: 760px)"); smal.addEventListener("change", () => teksten());
const SNEL = [1, 60, 300, 900];
let taal = T[(navigator.language || "nl").slice(0, 2)] ? navigator.language.slice(0, 2) : "en", k = null, ontvangen = 0, motor, rol = "beheerder", ingelogd = true, spoelt = null, klaar = false;
const t = (s) => T[taal][s];
const p2 = (x) => String(x).padStart(2, "0");
const hm = (min) => p2(Math.floor(min / 60)) + ":" + p2(Math.floor(min % 60));

// ---- toegang: voorbeeldaccounts, alleen in het geheugen ----
const acc = [{ id: "a1", naam: "Beheerder", rol: "beheerder", actief: true, uur: 20 }, { id: "a2", naam: "Huisgenoot", rol: "gebruiker", actief: true, uur: 18 }, { id: "a3", naam: "Bezoek", rol: "gast", actief: true, uur: 0 }];
const vraag = [{ id: "a4", naam: "Buurvrouw", toelichting: "Wil graag meekijken" }], st = { hoofd: true, pincode: true, auth: false, gast: true, aanvragen: true, vergrendelMin: 15 };
// Pincode vergeten (build 76): de huisgenoot weet de herstelgegevens niet meer. Al opgepakt, dus alleen te zien bij Accounts, zonder pop-up en balk
let totp = [], volg = 5, vergeten = [{ id: "a2", naam: "Huisgenoot", rol: "gebruiker", opgepaktDoor: "Beheerder" }];
const status = () => ({ geinstalleerd: true, versie: "99.0.0", ...st, accounts: acc.length, beheerders: acc.filter(a => a.rol === "beheerder").length, gebruikers: acc.filter(a => a.rol === "gebruiker").length, gasten: acc.filter(a => a.rol === "gast").length, inactieveGasten: acc.filter(a => a.rol === "gast" && !a.actief).length, openAanvragen: vraag.length, openVergeten: vergeten.length, authenticators: totp.filter(x => x.actief).length, qrCodes: totp.length, vergrendelKeuzes: [5, 10, 15, 30, 60, 0], vergrendeld: 0, max: { accounts: 10, totp: 5 } });
const wie = () => acc.find(a => a.rol === rol) || { naam: t(rol) };
const ik = () => ({ geinstalleerd: true, toegang: st.hoofd, ingelogd, naam: wie().naam, rol, vergrendeld: false, slot: st.pincode, vergrendelMin: 0, alleenKijken: rol === "gast", geenInstellingen: rol !== "beheerder", kijkWidgets: kijk });
let kijk = [];
function toegang(pad, b) {
    if (pad === "/ik") return ik();
    if (pad === "/vergrendelen" || pad === "/uitloggen") return { ok: true, naar: "login" };
    if (pad === "/backups") return rol === "beheerder" ? backups(b || {}) : { ok: false, status403: true };
    if (pad !== "/beheer") return { ok: false, fout: t("nietdemo") };
    if (rol !== "beheerder") return { ok: false, status403: true };
    let r = { ok: true }; const o = (b && b.opdracht) || {}, nee = (fout) => { r = { ok: false, fout }; };
    const beheer = (weg) => acc.some(a => a !== weg && a.rol === "beheerder" && a.actief);
    if (b) switch (b.actie) {
        case "zet": if (b.naam === "auth" && b.waarde && !totp.some(x => x.actief)) nee("Koppel eerst een Authenticator (Authenticator bijwerken)"); else st[b.naam] = !!b.waarde; break;
        case "vergrendelMin": st.vergrendelMin = b.waarde; break;
        case "vins": case "vinKeuze": return { ok: true, vins: { demo: { vin: "DEMO0000000000000", wacht: null } } };
        case "lezerSleutel": return b.vervang ? { ok: true, sleutel: "demo".repeat(16) } : { ok: false, fout: t("nietdemo") };
        case "totpNieuw": totp.push({ id: "t" + volg++, benaming: "", gemaakt: nu(), actief: false, qr: null, sleutel: "DEMO DEMO DEMO DEMO" }); break;
        case "totpKoppel": if (/^\d{6}$/.test(b.code || "")) { const x = totp.find(x => x.id === b.id); x.actief = true; x.sleutel = null; } else nee("Code klopt niet, probeer de nieuwste code"); break;
        case "totpBenaming": totp.find(x => x.id === b.id).benaming = b.benaming; break;
        case "totpVerwijder": totp = totp.filter(x => x.id !== b.id); if (!totp.some(x => x.actief)) st.auth = false; break;
        case "account": {
            const a = acc.find(x => x.id === o.id), q = vraag.findIndex(x => x.id === o.id);
            if (o.actie === "nieuw") { if (!String(o.naam || "").trim()) nee("Vul een naam in (maximaal 20 tekens)"); else if (acc.some(x => x.naam.toLowerCase() === o.naam.trim().toLowerCase())) nee("Deze naam bestaat al"); else acc.push({ id: "a" + volg++, naam: o.naam.trim(), rol: o.rol, actief: o.actief }); }
            else if (o.actie === "goedkeuren" && q >= 0) acc.push({ id: o.id, naam: vraag.splice(q, 1)[0].naam, rol: o.rol, actief: true });
            else if (o.actie === "afwijzen" && q >= 0) vraag.splice(q, 1);
            else if (!a) nee("Account niet gevonden");
            else if (o.actie === "vergetenAfwijzen") vergeten = vergeten.filter(x => x.id !== a.id);
            else if (o.actie === "tijdelijk") { vergeten = vergeten.filter(x => x.id !== a.id); a.tijdelijkTot = nu() + 86400000; r.tijdelijk = { pincode: String(100000 + Math.floor(Math.random() * 900000)), naam: a.naam, tot: a.tijdelijkTot }; }
            else if ((o.actie === "verwijder" || o.actief === false || (o.rol && o.rol !== "beheerder")) && a.rol === "beheerder" && !beheer(a)) nee("Er moet minstens één actieve beheerder blijven");
            else if (o.actie === "verwijder") acc.splice(acc.indexOf(a), 1);
            else Object.assign(a, Object.fromEntries(["naam", "rol", "actief"].filter(x => o[x] !== undefined).map(x => [x, o[x]])));
        }
    }
    const dag = k ? k.begin : 0;
    return Object.assign(r, { status: status(), accounts: acc.map(a => ({ ...a, laatst: a.uur ? dag - (24 - a.uur) * 3600000 : null, geblokkeerdMin: 0 })), aanvragen: vraag.map(a => ({ ...a, aangevraagd: dag - 5 * 3600000 })), vergeten: vergeten.map(a => ({ ...a, sinds: dag - 2 * 3600000, tot: dag + 22 * 3600000 })), totp, ik: ik() });
}

// ---- backups, SD-kaart (build 73) en logboek (build 74): voorbeeldlijst en voorbeeldkaart, alleen in het geheugen ----
let logboek = [];   // regels van de echte flow (3.0) over de nagebootste dag
const logDag = (ts) => new Date(ts + 7200000).toISOString().slice(0, 10), logDagen = () => [...new Set(logboek.map(r => logDag(r.t)))].sort();
const DAGS = 86400000, bu = (dagen, build, door) => { const ts = 1781647200000 - dagen * DAGS, d = new Date(ts + 7200000).toISOString(); return { naam: `ress-backup_build${build}_${d.slice(0, 10)}_${d.slice(11, 13)}${d.slice(14, 16)}.json`, gemaakt: new Date(ts).toISOString(), build: "Build " + build, door }; };
const plek = { cerbo: [bu(1.58, 73, "Beheerder"), bu(8.1, 72, "Beheerder"), bu(23.4, 71, "Beheerder")], mmcblk0p1: [bu(8.1, 72, "Beheerder")] };
let kaart = { nummer: "0de0de0de0de", aanwezig: true, schrijfbaar: true, totaalMb: 29800, vrijMb: 24100, pct: 19, eigenMb: 3.6, oudste: "2025-06", bijnaVol: { soort: "termijn" }, kopieMb: 3.1, logboek: { aan: true, van: "2026-06-16", tot: "2026-06-17", mb: 0.4 }, kopieTs: 1781647200000 - DAGS + 7500000, probleem: null, sinds: null, gezien: false, stand: "gebruik", magEruit: false, tekst: null };
const zetKaart = (o) => { kaart = Object.assign({}, kaart, o); stuur({ soort: "sdkaart", kaart }); };
function backups(b) {
    const er = kaart && kaart.aanwezig && kaart.stand === "gebruik", geef = (o) => Object.assign({ ok: true, max: 5, plekken: [{ plek: "cerbo", soort: "cerbo", naam: "Cerbo", totaalMb: 1040, vrijMb: 817, schrijfbaar: true, reden: null, backups: plek.cerbo.slice() }]
        .concat(kaart && kaart.aanwezig ? [{ plek: "mmcblk0p1", soort: "sd", naam: "SD-kaart", totaalMb: kaart.totaalMb, vrijMb: kaart.vrijMb, schrijfbaar: er, reden: er ? null : "De SD-kaart is afgemeld.", backups: er ? plek.mmcblk0p1.slice() : [] }] : []) }, o);
    const nieuwste = (l) => l.sort((x, y) => y.gemaakt.localeCompare(x.gemaakt));
    switch (b.actie) {
        case "lijst": return geef();
        case "maken": { if (b.plek === "cerbo" && plek.cerbo.length >= 5) return { ok: false, code: "vol", fout: "Er staan al 5 backups op de Cerbo." }; const x = bu(0, __build.nr, wie().naam), d = new Date(nu()); x.gemaakt = d.toISOString(); const l = new Date(+d + 7200000).toISOString(); x.naam = `RESS-Backup_${__build.versie.replace(/\s+/g, "-")}_build${__build.nr}_${l.slice(0, 10)}_${l.slice(11, 13)}${l.slice(14, 16)}.json`; plek[b.plek].push(x); nieuwste(plek[b.plek]); return geef({ naam: x.naam }); }
        case "wissen": plek[b.plek] = plek[b.plek].filter(x => !b.namen.includes(x.naam)); return geef({ gewist: b.namen.length });
        case "kopieren": { const al = new Set(plek[b.naar].map(x => x.gemaakt)), l = plek[b.van].filter(x => b.namen.includes(x.naam)), n = l.filter(x => !al.has(x.gemaakt)); if (b.naar === "cerbo" && plek.cerbo.length + n.length > 5) return { ok: false, code: "vol", fout: `Er is nog plaats voor ${5 - plek.cerbo.length} op de Cerbo.` }; plek[b.naar].push(...n); nieuwste(plek[b.naar]); return geef({ gekopieerd: n.map(x => x.naam), overgeslagen: l.filter(x => !n.includes(x)).map(x => x.naam) }); }
        case "kaart": return { ok: true, sdKaart: kaart };
        case "kaartAfmelden": zetKaart({ stand: "afmelden", schrijfbaar: false, tekst: "RESS is de kaart aan het afmelden. Haal hem er nog niet uit." }); setTimeout(() => zetKaart({ stand: "afgemeld", aanwezig: false, magEruit: true, totaalMb: null, vrijMb: null, pct: null, tekst: "Je mag de kaart eruit halen." }), 2500); return { ok: true, sdKaart: kaart };
        case "kaartGebruiken": zetKaart({ stand: "gebruik", aanwezig: true, schrijfbaar: true, magEruit: false, totaalMb: 29800, vrijMb: 24100, pct: 19, tekst: null }); return { ok: true, sdKaart: kaart };
        case "kaartGezien": zetKaart({ gezien: true }); return { ok: true, sdKaart: kaart };
        case "kaartVergeten": kaart = null; stuur({ soort: "sdkaart", kaart }); return { ok: true, sdKaart: null };
        case "logDagen": return { ok: true, dagen: logDagen().map(dag => ({ dag, kb: 370 })) };
        case "logDag": return { ok: true, dag: b.dag, tekst: logboek.filter(r => logDag(r.t) === b.dag).map(r => JSON.stringify(r)).join("\n") + "\n" };
        case "geschiedenisTerug": return { ok: true, kwartieren: 0, dagen: 0 };
    }
    return { ok: false, fout: t("nietdemo") };
}

// ---- klok ----
const nu = () => k ? Math.min(k.einde, k.nu + (k.speel ? Math.min(performance.now() - ontvangen, 400) * k.snelheid : 0)) : 1781647200000;
const stuur = (m) => motor && motor.postMessage(m);
window.__schil = { nu, stuur, toegang, herlaad: () => setTimeout(herlaad, 0), startscherm: () => kiesRol() };

function teksten() {
    document.documentElement.lang = taal;
    $("snel").innerHTML = SNEL.map((s, i) => `<option value="${s}">${T[taal].per[i]}${smal.matches ? "" : " · " + T[taal].tip[i]}</option>`).join(""); $("snel").value = k ? k.snelheid : 300; $("snel").setAttribute("aria-label", t("snelheid"));
    $("schuif").setAttribute("aria-label", t("dag")); $("knoppen").textContent = t("knop"); if (!klaar) $("dektekst").textContent = t("laden");
    if (!$("menu").hidden) menu();
}
let speelStand = null;
function toon() {
    if (!k) return;
    const min = Math.max(0, (k.nu - k.begin) / 60000);
    if (spoelt === null) { $("tijd").textContent = hm(min); $("schuif").value = Math.floor(min); $("schuif").setAttribute("aria-valuetext", hm(min)); }
    const stand = k.speel + taal; if (stand !== speelStand) { speelStand = stand; $("speel").setAttribute("aria-label", k.speel ? t("stop") : t("speel")); $("speel").title = k.speel ? t("stop") : t("speel"); $("speel").innerHTML = k.speel ? '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zm8 0h4v16h-4z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>'; }
    const kw = (w) => (Math.abs(w) / 1000).toFixed(1).replace(".", taal === "en" ? "." : ",") + " kW", pijl = (w) => Math.abs(w) < 50 ? "" : w > 0 ? " ↓" : " ↑";
    $("stroom").innerHTML = `<span>${t("z")} <b>${kw(k.zon)}</b></span><span>${t("h")} <b>${kw(k.huis)}</b></span><span>${t("a")} <b>${Math.round(k.soc)}% ${kw(k.accu)}${pijl(k.accu)}</b></span><span>${t("l")} <b>${kw(k.auto)}</b></span><span>${t("n")} <b>${kw(k.net)}${pijl(k.net)}</b></span>`;
}
function menu() {
    const kn = (naam, waarde, tekst, aan) => `<button data-n="${naam}" data-w="${waarde}" aria-pressed="${aan}">${tekst}</button>`;
    $("menu").innerHTML = `<h2>${t("kop")}</h2><p>${t("uitleg").replace("{n}", __build.nr).replace("{v}", __build.versie).replace("{d}", __build.datum)}</p>
<div class="groep"><span>${t("weer")}</span><div class="rij">${kn("weer", "zon", t("zon"), k.weer === "zon")}${kn("weer", "wissel", t("wissel"), k.weer === "wissel")}${kn("weer", "wolk", t("wolk"), k.weer === "wolk")}</div></div>
<div class="groep"><span>${t("auto")}</span><div class="rij">${kn("auto", 1, t("ja"), k.autoAan)}${kn("auto", 0, t("nee"), !k.autoAan)}</div></div>
<div class="groep"><span>${t("extra")}</span><div class="rij">${kn("extra", 1, t("aan"), k.extra)}${kn("extra", 0, t("uit"), !k.extra)}</div></div>
<div class="groep"><span>${t("bekijk")}</span><div class="rij">${["beheerder", "gebruiker", "gast"].map(r => kn("rol", r, t(r), rol === r)).join("")}</div></div>
<div class="rij"><button data-n="opnieuw">${t("opnieuw")}</button></div>`;
}
const menuWeg = () => { $("menu").hidden = true; $("knoppen").setAttribute("aria-expanded", "false"); };
function kiesRol() {
    stuur({ soort: "speel", aan: false }); menuWeg(); $("dek").hidden = false; $("meter").hidden = true; $("dektitel").textContent = t("kies"); $("dektekst").textContent = t("kiest"); $("wie").hidden = false;
    $("wie").innerHTML = [["beheerder", "rb"], ["gebruiker", "rg"], ["gast", "ra"]].map(([r, u]) => `<button data-r="${r}"><b>${t(r)}</b><small>${t(u)}</small></button>`).join("");
    $("wie").querySelector("button").focus();
}
const herlaad = () => { venster(); };
function naar(ts) { spoelt = Math.floor((ts - k.begin) / 60000); $("tijd").textContent = hm(spoelt); $("spoel").hidden = false; $("spoel").textContent = `${t("spoel")} ${hm(spoelt)}`; stuur({ soort: "naar", ts }); }

$("speel").onclick = () => { if (!k.speel && k.nu >= k.einde - 60000) naar(k.begin); stuur({ soort: "speel", aan: !k.speel }); };
$("snel").onchange = (e) => stuur({ soort: "snelheid", waarde: Number(e.target.value) });
$("schuif").oninput = (e) => { spoelt = Number(e.target.value); $("tijd").textContent = hm(spoelt); };
$("schuif").onchange = (e) => naar(k.begin + Number(e.target.value) * 60000);
$("knoppen").onclick = () => { if ($("menu").hidden) { $("menu").hidden = false; $("knoppen").setAttribute("aria-expanded", "true"); menu(); } else menuWeg(); };
$("menu").onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return; const w = b.dataset.w;
    if (b.dataset.n === "weer") stuur({ soort: "weer", waarde: w });
    if (b.dataset.n === "auto") stuur({ soort: "auto", aan: w === "1" });
    if (b.dataset.n === "extra") stuur({ soort: "extra", aan: w === "1" });
    if (b.dataset.n === "rol" && w !== rol) { rol = w; herlaad(); }
    if (b.dataset.n === "opnieuw") { menuWeg(); naar(k.begin); return; }
    setTimeout(() => { if (!$("menu").hidden) menu(); }, 400);
};
$("wie").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; rol = b.dataset.r; $("dek").hidden = true; herlaad(); };
document.addEventListener("keydown", (e) => { if (e.key === "Escape") menuWeg(); });

// ---- starten ----
const uitpakken = async (id) => { const el = $(id), b = Uint8Array.from(atob(el.textContent), c => c.charCodeAt(0)); el.remove(); return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).text(); };
let delen = {};
// Berichten één voor één afleveren, met ruimte voor Vue ertussen: anders ziet een scherm alleen het laatste van een reeks
const post = []; let bezorgt = false;
async function lever(b) {
    post.push(b); if (bezorgt) return; bezorgt = true;
    while (post.length) {
        const [n, a] = post.shift(), w = $("venster").contentWindow;
        try { if (w && w.__demo) w.__demo.binnen(n, w.JSON.parse(a)); } catch (e) { console.error(n, e); }
        for (let i = 0; i < 4; i++) await null;
    }
    bezorgt = false;
}
function venster() {
    const oud = $("venster"), v = oud.cloneNode(false); oud.replaceWith(v); const d = v.contentDocument;
    d.open(); d.write('<!DOCTYPE html><html lang="' + taal + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RESS</title><meta name="theme-color" media="(prefers-color-scheme: light)" content="#14171c"><meta name="theme-color" media="(prefers-color-scheme: dark)" content="#14171c"><link rel="icon" href="data:,"><link rel="alternate icon" href="data:,"><link rel="apple-touch-icon" href="data:,"></head><body><div id="app"></div></body></html>'); d.close();
    const zet = (soort, tekst) => { const el = d.createElement(soort); el.textContent = tekst; d.head.appendChild(el); };
    zet("style", delen.css); zet("script", delen.venster); zet("script", "(function(Date){" + delen.schermen + "\n})(window.__EchteDate);");
    v.contentWindow.addEventListener("pointerdown", menuWeg);
}
(async () => {
    teksten();
    try {
        const [m, flows, css, schermen, ven] = await Promise.all(["d-motor", "d-flows", "d-css", "d-schermen", "d-venster"].map(uitpakken));
        delen = { css, schermen, venster: ven };
        const kw = /kijkWidgets\(\[([^\]]*)\]/.exec(JSON.parse(flows).map(n => n.func || "").join("\n")); if (kw) kijk = kw[1].split(",").map(x => x.replace(/["'\s]/g, "")).filter(Boolean);
        motor = new Worker(URL.createObjectURL(new Blob([m], { type: "text/javascript" })));
        motor.onerror = (e) => { console.error("motor", e.message); if (!klaar) mislukt(); };
        motor.onmessage = ({ data: x }) => {
            switch (x.soort) {
                case "socket": lever([x.naam, x.a]); break;
                case "reeks": x.l.forEach(lever); break;
                case "log": logboek.push(x.r); break;
                case "klok": if (k && x.nu < k.nu - 60000) logboek = logboek.filter(r => r.t <= x.nu); k = x; ontvangen = performance.now(); if (x.taal !== taal && T[x.taal]) { taal = x.taal; teksten(); } toon(); break;
                case "bezig": if (!klaar) $("meter").firstChild.style.width = Math.round(x.deel * 100) + "%"; break;
                case "gereed": spoelt = null; $("spoel").hidden = true; toon(); break;
                case "klaar": {
                    klaar = true; const lo = Math.min(...x.prijzen, 0), hi = Math.max(...x.prijzen);
                    $("prijs").innerHTML = x.prijzen.map((p, i) => { const h = 3 + (p - lo) / (hi - lo) * 20; return `<rect x="${i + .08}" y="${24 - h}" width=".84" height="${h}" fill="${p < lo + (hi - lo) * .3 ? "#43a047" : p > lo + (hi - lo) * .68 ? "#e53935" : "#546170"}"/>`; }).join("");
                    ["speel", "schuif"].forEach(i => $(i).disabled = false); venster();
                    $("dek").hidden = true; stuur({ soort: "speel", aan: true }); break;
                }
                case "antwoord": (window.__antwoord || {})[x.id]?.(x.v); break;
                case "fout": console.error("motor", x.tekst); if (!klaar) mislukt(); break;
            }
        };
        zetKaart({}); stuur({ soort: "start", flows, taal });
    } catch (e) { console.error(e); mislukt(); }
})();
function mislukt() { $("dek").hidden = false; $("meter").hidden = true; $("dektekst").textContent = t("fout"); }
window.__proef = (o) => stuur(Object.assign({ soort: "proef" }, o));                // alleen voor de proeven
window.__vraag = (wat, node) => new Promise(r => { const id = Math.random(); (window.__antwoord = window.__antwoord || {})[id] = r; stuur({ soort: "vraag", id, wat, node }); });
