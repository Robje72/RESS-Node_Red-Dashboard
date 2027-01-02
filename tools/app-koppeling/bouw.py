#!/usr/bin/env python3
"""Bouwt flows/aangepast/6.0 App-koppeling (MQTT).json.

De formulierfuncties komen letterlijk uit 4.0 (zelfde controles), de link-nodes wijzen naar de
bestaande link-in nodes in 1.0 en 2.0. Draai opnieuw na een wijziging in 1.0, 2.0 of 4.0.
"""
import json, os, sys
HIER = os.path.dirname(os.path.abspath(__file__))
FLOWS = os.path.join(HIER, "..", "..", "flows", "aangepast")
laad = lambda n: json.load(open(os.path.join(FLOWS, n), encoding="utf-8"))
f1 = laad("1.0 DESS-RESS Zonnetijden en Verkoopprijs.json")
f2 = laad("2.0 Prijzen Blokken en Victron Uitsturing.json")
f4 = laad("4.0 Dashboard 2.0.json")
alle = {n["id"]: n for n in f1 + f2 + f4}
js = lambda n: open(os.path.join(HIER, n), encoding="utf-8").read()
SLEUTELS = js("sleutels.js")
TEMPO, DICHT = js("tempo-app.js"), js("dicht.js")

def met_build(code):
    """Het buildnummer van nu uit tabblad 5.0; tools/alle-flows.py verhoogt het bij een nieuwe build (regel met // ESS_BUILD)."""
    import re
    tekst = open(os.path.join(FLOWS, "5.0 Dashboard Taal en Vertaling.json"), encoding="utf-8").read()
    m = re.search(r'build: \\"([^"\\]*Build \d+[^"\\]*)\\", // ESS_BUILD', tekst)
    assert m, "buildnummer niet gevonden in 5.0"
    return code.replace('const ESS_BUILD = "Build 0"; // ESS_BUILD', f'const ESS_BUILD = "{m.group(1)}"; // ESS_BUILD')


def per_naam(flow, naam):
    r = [n for n in flow if n.get("name") == naam]
    if len(r) != 1: sys.exit(f"Node '{naam}' niet (eenduidig) gevonden")
    return r[0]

# Doelen van de link-nodes (link in) in 1.0 en 2.0
DOELEN = {
    "ess": "Van Flow 4.0 (Dynamic ESS Schakelaar)",
    "override": "Van Flow 4.0 (Handmatige Override)",
    "zon": "Van Flow 4.0 (Formules, Zonnebonus & Locatie)",
    "herbereken": "Van Flow 4.0 (Herberekenen)",
    "direct": "Van Flow 1.0 / 3.0 / 4.0 (ESS Uit / Handmatig)",
    "bewaren": "Van Flow 4.0 (Instellingen Bewaren)",
}
doel = {k: per_naam(f1 + f2, v)["id"] for k, v in DOELEN.items()}
for k, v in doel.items():
    assert alle[v]["type"] == "link in", k

TAB = "a0e60c0a99f10001"
G = lambda s: "a0e6" + s.rjust(12, "0")[-12:]
nodes = [{"id": TAB, "type": "tab", "label": "6.0 App-koppeling (MQTT)", "disabled": False,
          "info": "Koppeling met de Victron-app via MQTT op de Cerbo.\n\nPubliceert robosoft/ress/status, schema, analyse, meldingen en instellingen (retained) en verwerkt robosoft/ress/cmd.\nSlim laden, History, verwachting, Accugezondheid en de open pagina: docs/app-koppeling.md in deze repository.\nAfspraak: docs/ress-mqtt.md in github.com/Robje72/RESS-App. Opgebouwd met tools/app-koppeling/bouw.py.",
          "env": []}]
BROKER = G("b0001")
nodes.append({"id": BROKER, "type": "mqtt-broker", "name": "Cerbo (localhost) app-koppeling", "broker": "localhost", "port": "1883",
              "clientid": "victron-ress-app", "autoConnect": True, "usetls": False, "protocolVersion": "4", "keepalive": "60",
              "cleansession": True, "autoUnsubscribe": True, "birthTopic": "", "birthQos": "0", "birthPayload": "", "birthMsg": {},
              "closeTopic": "", "closeQos": "0", "closePayload": "", "closeMsg": {}, "willTopic": "", "willQos": "0", "willPayload": "",
              "willMsg": {}, "userProps": "", "sessionExpiry": ""})

def fn(id_, naam, code, outputs, x, y, wires):
    return {"id": id_, "type": "function", "z": TAB, "name": naam, "func": code, "outputs": outputs, "timeout": 0, "noerr": 0,
            "initialize": "", "finalize": "", "libs": [], "x": x, "y": y, "wires": wires}

def link_out(id_, naam, doel_id, x, y):
    return {"id": id_, "type": "link out", "z": TAB, "name": naam, "mode": "link", "links": [doel_id], "x": x, "y": y, "wires": []}

L = {k: G("l" + str(i)) for i, k in enumerate(DOELEN)}
NAMEN = {"ess": "Naar Flow 1.0 (ESS Schakelaar)", "override": "Naar Flow 1.0 (Handmatige Override)", "zon": "Naar Flow 1.0 (Zon & Formules)",
         "herbereken": "Naar Flow 2.0 (Herberekenen)", "direct": "Naar Flow 2.0 (Direct Uitsturen)", "bewaren": "Naar Flow 2.0 (Instellingen Bewaren)"}
for i, k in enumerate(DOELEN):
    nodes.append(link_out(L[k], NAMEN[k], doel[k], 1460, 300 + i * 50))

PUB, OUT, TICK, DLY = G("p1"), G("o1"), G("t1"), G("d1")
CMDIN, CMD, ANTW, TZREQ, TZFN = G("c0"), G("c1"), G("a1"), G("h1"), G("z1")
F1, F2, F3, F4, ZB = G("f1"), G("f2"), G("f3"), G("f4"), G("zb")
GX = [G("g1"), G("g2"), G("g3")]

nodes += [
    {"id": TICK, "type": "inject", "z": TAB, "name": "Elke 5 s", "props": [{"p": "topic", "vt": "str"}], "repeat": "5", "crontab": "",
     "once": True, "onceDelay": "10", "topic": "tick", "x": 150, "y": 80, "wires": [[PUB]]},
    fn(PUB, "Bouw gegevens voor de app", TEMPO + SLEUTELS + "\n" + js("../balans/instellen.js") + js("../tarieven/instellen.js") + met_build(js("publiceer.js")), 1, 420, 80, [[OUT]]),
    {"id": OUT, "type": "mqtt out", "z": TAB, "name": "Naar app (robosoft/ress/*)", "topic": "", "qos": "1", "retain": "", "respTopic": "",
     "contentType": "", "userProps": "", "correl": "", "expiry": "", "broker": BROKER, "x": 720, "y": 80, "wires": []},
    {"id": CMDIN, "type": "mqtt in", "z": TAB, "name": "Opdracht van de app", "topic": "robosoft/ress/cmd", "qos": "1", "datatype": "auto-detect",
     "broker": BROKER, "nl": True, "rap": True, "rh": 0, "inputs": 0, "x": 150, "y": 300, "wires": [[CMD]]},
    fn(CMD, "Verwerk opdracht van de app", DICHT + SLEUTELS + "\n" + js("../balans/instellen.js") + js("../tarieven/instellen.js") + js("opdracht.js"), 15, 440, 300,
       [[L["ess"]], [L["override"]], [L["herbereken"]], [ZB], [F1], [F2], [F3], [F4], [TZREQ], [ANTW], [DLY], [L["bewaren"]], [G("l9")], [G("l10")], [L["zon"]]]),
    link_out(G("l10"), "Naar Flow 3.0 (Bedragen herstellen)", "b75a000000000025", 1460, 680),   # build 75
    link_out(G("l9"), "Naar Flow 2.0 (Opnieuw plannen)", "b61a000000000003", 1460, 640),
    {"id": DLY, "type": "delay", "z": TAB, "name": "2 s", "pauseType": "delay", "timeout": "2", "timeoutUnits": "seconds", "rate": "1",
     "nbRateUnits": "1", "rateUnits": "second", "randomFirst": "1", "randomLast": "5", "randomUnits": "seconds", "drop": False,
     "allowrate": False, "outputs": 1, "x": 430, "y": 160, "wires": [[PUB]]},
    {"id": TZREQ, "type": "http request", "z": TAB, "name": "Open-Meteo: tijdzone", "method": "use", "ret": "obj", "paytoqs": "ignore", "url": "",
     "tls": "", "persist": False, "proxy": "", "insecureHTTPParser": False, "authType": "", "senderr": False, "headers": [], "x": 740, "y": 560, "wires": [[TZFN]]},
    fn(TZFN, "Tijdzone naar formulier 3", js("tijdzone.js"), 1, 960, 560, [[F3]]),
    fn(ANTW, "Antwoord naar de app", js("antwoord.js"), 1, 1180, 760, [[OUT]]),
]

# Statistieken voor de app: eigen metingen van 3.0, zodat de app thuis en via VPN geen VRM-statistieken nodig heeft
STATTICK, STATFN, KOSTFN = G("st1"), G("st2"), G("st3")
nodes += [
    {"id": STATTICK, "type": "inject", "z": TAB, "name": "Elke 5 s (tempo van de open pagina)", "props": [{"p": "topic", "vt": "str"}], "repeat": "5", "crontab": "",
     "once": True, "onceDelay": "15", "topic": "tick", "x": 150, "y": 220, "wires": [[STATFN, KOSTFN]]},
    fn(STATFN, "Statistieken voor de app", TEMPO + js("statistieken.js"), 1, 440, 220, [[OUT]]),
    fn(KOSTFN, "Bedragen voor de app", TEMPO + js("../statistieken/kosten.js") + js("kosten.js"), 1, 440, 180, [[OUT]]),
]

# Slim laden (7.0), History (3.0) en Accugezondheid (9.0) voor de app (build 68). De link-nodes in die tabbladen hebben vaste id's.
NAARAPP, NAARFN, CTRL = G("n0"), G("n4"), G("c2")
VRAGEN = [("Slim laden: opdracht van de app", "robosoft/ress/laden/cmd", "b7a0000000000018", "Naar Flow 7.0 (Slim laden)", "n1"),
          ("History: vraag van de app", "robosoft/ress/statistieken/history/vraag", "b3a0000000000020", "Naar Flow 3.0 (History)", "n2"),
          ("Accugezondheid: opdracht van de app", "robosoft/ress/accugezondheid/cmd", "b9a0000000000030", "Naar Flow 9.0 (Accugezondheid)", "n3")]
APPOPEN, APPOPENFN, LEEG = G("op1"), G("op2"), G("op3")
nodes += [
    {"id": NAARAPP, "type": "link in", "z": TAB, "name": "Van Flow 3.0, 7.0 en 9.0 (Naar de app)", "links": ["b3a0000000000021", "b7a0000000000019", "b9a0000000000031"],
     "x": 160, "y": 1440, "wires": [[NAARFN]]},
    fn(NAARFN, "Antwoord of gegevens naar de app", TEMPO + js("naar-app.js"), 1, 480, 1440, [[OUT]]),
    fn(CTRL, "Controleer opdracht van de app", DICHT + js("controle.js"), 6, 480, 1280, [[G(v[4])] for v in VRAGEN] + [[OUT], [], [G("ap1")]]),
]
for i, (naam, topic, doel_id, link_naam, kort) in enumerate(VRAGEN):
    nodes.append({"id": G("cm" + str(i)), "type": "mqtt in", "z": TAB, "name": naam, "topic": topic, "qos": "1", "datatype": "auto-detect",
                  "broker": BROKER, "nl": True, "rap": True, "rh": 0, "inputs": 0, "x": 190, "y": 1220 + i * 60, "wires": [[CTRL]]})
    nodes.append(link_out(G(kort), link_naam, doel_id, 800, 1220 + i * 60))

nodes.append({"id": G("cm4"), "type": "mqtt in", "z": TAB, "name": "Laadgrafiek: vraag van de app", "topic": "robosoft/ress/statistieken/laden/vraag", "qos": "1", "datatype": "auto-detect",
              "broker": BROKER, "nl": True, "rap": True, "rh": 0, "inputs": 0, "x": 190, "y": 1340, "wires": [[CTRL]]})   # build 75
# Verloop van een dag en de waarschuwingen over de planning (build 80, tools/verloop)
nodes += [
    {"id": G("cm5"), "type": "mqtt in", "z": TAB, "name": "Verloop: vraag van de app", "topic": "robosoft/ress/verloop/vraag", "qos": "1", "datatype": "auto-detect",
     "broker": BROKER, "nl": True, "rap": True, "rh": 0, "inputs": 0, "x": 190, "y": 1760, "wires": [[CTRL]]},
    {"id": G("ws1"), "type": "inject", "z": TAB, "name": "Elke 5 s (waarschuwingen)", "props": [{"p": "topic", "vt": "str"}], "repeat": "5", "crontab": "",
     "once": True, "onceDelay": "14", "topic": "tick", "x": 190, "y": 1820, "wires": [[G("ws2")]]},
    fn(G("ws2"), "Waarschuwingen voor de app", js("../verloop/waarschuwingen.js"), 1, 480, 1820, [[OUT]]),
]
# Eerste installatie, Snel instellen, exporteren en importeren vanuit de app (build 70); het werk doet tabblad 5.0 (tools/beginnen)
nodes.append({"id": G("cm3"), "type": "mqtt in", "z": TAB, "name": "Installatie: opdracht van de app", "topic": "robosoft/ress/installatie/cmd", "qos": "1", "datatype": "auto-detect",
              "broker": BROKER, "nl": True, "rap": True, "rh": 0, "inputs": 0, "x": 190, "y": 1160, "wires": [[CTRL]]})

# Externe apparaten (build 78): eigen bericht onder robosoft/ress/, en koppelen, ontkoppelen, naam en geldigheid voor een Beheerder
nodes += [
    {"id": G("ap2"), "type": "mqtt in", "z": TAB, "name": "Externe apparaten: opdracht van de app", "topic": "robosoft/ress/apparaten/cmd", "qos": "1", "datatype": "auto-detect",
     "broker": BROKER, "nl": True, "rap": True, "rh": 0, "inputs": 0, "x": 210, "y": 1640, "wires": [[CTRL]]},
    {"id": G("ap3"), "type": "inject", "z": TAB, "name": "Elke 10 s (externe apparaten)", "props": [{"p": "topic", "vt": "str"}], "repeat": "10", "crontab": "",
     "once": True, "onceDelay": "18", "topic": "tick", "x": 200, "y": 1700, "wires": [[G("ap1")]]},
    fn(G("ap1"), "Externe apparaten voor de app", js("../esp32/instellen.js") + js("apparaten.js"), 2, 480, 1700, [[NAARFN], [L["bewaren"]]]),
]

# De app meldt welke pagina open is (build 69): bepaalt het tempo van de berichten en stuurt bij het openen meteen wat gewijzigd is
nodes += [
    {"id": APPOPEN, "type": "mqtt in", "z": TAB, "name": "Open pagina van de app", "topic": "robosoft/ress/app/open", "qos": "0", "datatype": "auto-detect",
     "broker": BROKER, "nl": False, "rap": True, "rh": 2, "inputs": 0, "x": 160, "y": 1520, "wires": [[APPOPENFN]]},
    fn(APPOPENFN, "Open pagina van de app bijhouden", js("app-open.js"), 1, 480, 1520, [[PUB, STATFN, KOSTFN, NAARFN]]),
    {"id": G("op4"), "type": "inject", "z": TAB, "name": "Elke 5 s (wachtende berichten)", "props": [{"p": "topic", "vt": "str"}], "repeat": "5", "crontab": "",
     "once": True, "onceDelay": "12", "topic": "tick", "x": 190, "y": 1400, "wires": [[NAARFN]]},
    # robosoft/ress/verversen (build 68) is vervallen: het bewaarde bericht één keer leeg sturen, dan verdwijnt het van de Cerbo
    {"id": LEEG, "type": "inject", "z": TAB, "name": "Vervallen onderwerp wissen", "props": [{"p": "payload"}, {"p": "topic", "vt": "str"}, {"p": "retain", "v": "true", "vt": "bool"}],
     "repeat": "", "crontab": "", "once": True, "onceDelay": "20", "topic": "robosoft/ress/verversen", "payload": "", "payloadType": "str", "x": 190, "y": 1580, "wires": [[OUT]]},
]

# Accountbeheer vanuit de app (build 53, toegangsmodule op de Cerbo)
ACCIN, ACCGAST, ACCFN, ACCLIJST, ACCSTART = G("ac1"), G("ac2"), G("ac3"), G("ac4"), G("ac5")
# node.send() in Bij start gaat rechtstreeks naar de uitgang, niet door de functie zelf: daarom hier de hele lijst maken en versturen.
LIJST_INIT = """// Lijst opnieuw versturen bij elke wijziging (dashboard, app, Node-RED)
const lijst = () => {
""" + js("accounts-lijst.js").rstrip() + """
};
const TT = global.get("ressToegang");
if (TT) { const f = () => { const m = lijst(); if (m) node.send(m); }; context.set("f", f); TT.on("wijziging", f); }"""
LIJST_FIN = """const T = global.get("ressToegang"); const f = context.get("f");
if (T && f) T.off("wijziging", f);"""
nodes += [
    {"id": ACCIN, "type": "mqtt in", "z": TAB, "name": "Accounts: opdracht van de app", "topic": "robosoft/ress/accounts/opdracht", "qos": "1",
     "datatype": "auto-detect", "broker": BROKER, "nl": True, "rap": True, "rh": 0, "inputs": 0, "x": 180, "y": 900, "wires": [[ACCFN]]},
    {"id": ACCGAST, "type": "mqtt in", "z": TAB, "name": "Gastaccounts aan/uit van de app", "topic": "robosoft/ress/toegang/gast", "qos": "1",
     "datatype": "auto-detect", "broker": BROKER, "nl": True, "rap": True, "rh": 0, "inputs": 0, "x": 180, "y": 960, "wires": [[ACCFN]]},
    fn(ACCFN, "Verwerk accountopdracht van de app", DICHT + js("accounts.js"), 2, 480, 930, [[OUT], []]),
    {"id": ACCSTART, "type": "inject", "z": TAB, "name": "Start", "props": [{"p": "payload"}], "repeat": "", "crontab": "",
     "once": True, "onceDelay": "8", "topic": "", "payload": "", "payloadType": "date", "x": 170, "y": 1020, "wires": [[ACCLIJST]]},
]
# Inloggen en eigen pincode vanuit de app (build 56)
APPIN, APPPIN, APPFN = G("ac6"), G("ac7"), G("ac8")
nodes += [
    {"id": APPIN, "type": "mqtt in", "z": TAB, "name": "Inloggen vanuit de app", "topic": "robosoft/ress/accounts/inloggen", "qos": "1",
     "datatype": "auto-detect", "broker": BROKER, "nl": True, "rap": True, "rh": 0, "inputs": 0, "x": 170, "y": 1080, "wires": [[APPFN]]},
    {"id": APPPIN, "type": "mqtt in", "z": TAB, "name": "Eigen pincode van de app", "topic": "robosoft/ress/accounts/pincode", "qos": "1",
     "datatype": "auto-detect", "broker": BROKER, "nl": True, "rap": True, "rh": 0, "inputs": 0, "x": 170, "y": 1140, "wires": [[APPFN]]},
    fn(APPFN, "Inloggen en pincode (app)", js("app-inloggen.js"), 1, 480, 1110, [[OUT]]),
    # Pincode vergeten (build 76)
    {"id": G("ac9"), "type": "mqtt in", "z": TAB, "name": "Pincode vergeten van de app", "topic": "robosoft/ress/accounts/herstel", "qos": "1",
     "datatype": "auto-detect", "broker": BROKER, "nl": True, "rap": True, "rh": 0, "inputs": 0, "x": 170, "y": 1200, "wires": [[G("aca")]]},
    fn(G("aca"), "Pincode vergeten (app)", js("herstel.js"), 1, 480, 1200, [[OUT]]),
]
lijst_fn = fn(ACCLIJST, "Accountlijst voor de app", js("accounts-lijst.js"), 1, 480, 1020, [[OUT]])
lijst_fn["initialize"], lijst_fn["finalize"] = LIJST_INIT, LIJST_FIN
nodes.append(lijst_fn)

# Formulieren en zonnebonus: letterlijke kopie uit 4.0, uitgangen naar de link-nodes en het antwoord
def kopie(naam, nieuw_id, x, y, wires):
    n = per_naam(f4, naam)
    if n.get("outputs") != len(wires): sys.exit(f"'{naam}' heeft {n.get('outputs')} uitgangen, verwacht {len(wires)}: controleer 4.0")
    return fn(nieuw_id, naam + " (app)", "// Kopie uit 4.0; de opdracht van de app gaat mee naar het antwoord (build 71)\nconst __uit = ((msg) => {\n" + n["func"] + "\n})(msg);\nif (Array.isArray(__uit) && msg.opdracht) for (const m of __uit) if (m && typeof m === \"object\" && !Array.isArray(m)) m.opdracht = msg.opdracht;\nreturn __uit;", n["outputs"], x, y, wires)

nodes += [
    kopie("Wijzig Zonnebonus Status", ZB, 960, 360, [[], [L["herbereken"], L["bewaren"], L["zon"]]]),
    kopie("Sla Vermogens & SoC Op", F1, 960, 420, [[L["direct"]], [L["herbereken"]], [L["bewaren"], ANTW], [ANTW]]),
    kopie("Sla Cycli & Tariefformules Op", F2, 960, 480, [[L["zon"]], [L["herbereken"]], [L["bewaren"], ANTW], [ANTW]]),
    kopie("Verwerk Locatie & VRM", F3, 1180, 560, [[ANTW], [], [L["zon"]], [L["bewaren"]]]),
    kopie("Sla Accu & Veiligheid Op", F4, 960, 640, [[L["bewaren"]], [GX[0]], [GX[1]], [GX[2]], [ANTW], [L["herbereken"]]]),
]
# GX-limieten: kopie van de Victron-uitgangen uit 4.0
for i, (w, nid) in enumerate(zip(("5a7c9e1b3d2f4086", "2e4a6c8f0b1d3957", "8b0d2f4a6c1e3579"), GX)):   # vaste id's: in de draden zit een poort (tools/hoofdschakelaar)
    n = dict(alle[w]); n.update({"id": nid, "z": TAB, "x": 1200, "y": 660 + i * 40, "wires": []}); n.pop("g", None)
    nodes.append(n)

pad = os.path.join(FLOWS, "6.0 App-koppeling (MQTT).json")
json.dump(nodes, open(pad, "w", encoding="utf-8"), ensure_ascii=False, indent=4)
print(f"{len(nodes)} nodes -> {pad}")
