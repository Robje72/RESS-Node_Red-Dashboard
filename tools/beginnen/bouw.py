#!/usr/bin/env python3
"""Eerste installatie, Snel instellen, toegangsmodule plaatsen, exporteren/importeren, herberekenen met uitkomst en het systeemrendement (build 70).
Volgorde: na app-koppeling en vóór hoofdschakelaar:  python3 tools/beginnen/bouw.py
Opnieuw draaien mag: eigen nodes (id b70...) worden vervangen. De module staat gecomprimeerd in de flow: na een wijziging in cerbo/ dus ook draaien."""
import base64, glob, gzip, json, os, re

HIER = os.path.dirname(os.path.abspath(__file__))
WORTEL = os.path.join(HIER, "..", "..")
MAP = os.path.join(WORTEL, "flows", "aangepast")
lees = lambda *f: open(os.path.join(HIER, *f), encoding="utf-8").read()
i = lambda n: "b70a00000000%04d" % n
Z5, Z4, Z1, Z6 = "e25b38af90edb235", "0c02eaeb9bddd077", "d98386336564bf34", "a0e60c0a99f10001"
NR = "/data/home/nodered/.node-red/"
BROKER = "a0e60000000b0001"
KNOPPEN = ("ddd3d78730b6cf9c", "a7c1e5f90b3d2201")   # Prijzen en blokken nu herberekenen (Instellingen en Energiebeheer)
NAAR20 = "6aba5ffe56a7a677"


def main():
    paden = sorted(glob.glob(os.path.join(MAP, "*.json")))
    data = {p: json.load(open(p, encoding="utf-8")) for p in paden}
    eigen = lambda x: str(x).startswith("b70")
    for p in paden:
        for n in data[p]:
            if not eigen(n["id"]) and "wires" in n: n["wires"] = [[w for w in o if not eigen(w)] for o in n["wires"]]
            if n["type"] in ("link in", "link out"): n["links"] = [x for x in n["links"] if not eigen(x)]
        data[p] = [n for n in data[p] if not eigen(n["id"])]
    N = {n["id"]: n for l in data.values() for n in l}
    per = {n["id"]: data[p] for p in paden for n in data[p] if n["type"] == "tab"}
    broker = next(n["id"] for n in N.values() if n["type"] == "mqtt-broker" and "app-koppeling" in n["name"])
    module = re.search(r"const VERSIE = '([\d.]+)'", open(os.path.join(WORTEL, "cerbo", "ress-toegang.js"), encoding="utf-8").read()).group(1)

    def zet(z, *nodes):
        for n in nodes:
            n["z"] = z; per[z].append(n); N[n["id"]] = n

    def fn(nr, naam, func, x, y, wires, uit=1):
        return {"id": i(nr), "type": "function", "z": "", "name": naam, "func": func, "outputs": uit, "timeout": 0, "noerr": 0, "initialize": "", "finalize": "", "libs": [], "x": x, "y": y, "wires": wires}

    def tik(nr, naam, topic, sec, na, x, y, naar):
        return {"id": i(nr), "type": "inject", "z": "", "name": naam, "props": [{"p": "topic", "vt": "str"}], "repeat": str(sec), "crontab": "", "once": True, "onceDelay": str(na), "topic": topic, "x": x, "y": y, "wires": [naar]}

    def lout(nr, naam, naar, x, y):
        for d in naar: N[d]["links"] = sorted(set(N[d]["links"]) | {i(nr)})
        return {"id": i(nr), "type": "link out", "z": "", "name": naam, "mode": "link", "links": list(naar), "x": x, "y": y, "wires": []}

    def lin(nr, naam, x, y, naar):
        return {"id": i(nr), "type": "link in", "z": "", "name": naam, "links": [], "x": x, "y": y, "wires": [naar]}

    def scherm(nr, naam, vue, x, y, wires, bewaar, orde):
        return {"id": i(nr), "type": "ui-template", "z": "", "group": "", "page": "", "ui": "db2_base_config", "name": naam, "order": orde, "width": 0, "height": 0, "head": "", "format": vue,
                "storeOutMessages": True, "passthru": False, "resendOnRefresh": bewaar, "templateScope": "widget:ui", "className": "", "x": x, "y": y, "wires": [wires]}

    onder = lambda z: max(n.get("y", 0) + n.get("h", 0) for n in per[z] if "y" in n)
    sleutels = open(os.path.join(HIER, "..", "app-koppeling", "sleutels.js"), encoding="utf-8").read()
    rekenen = lees("rekenen.js")
    bestanden = {n: base64.b64encode(gzip.compress(open(os.path.join(WORTEL, "cerbo", n), "rb").read(), 9, mtime=0)).decode() for n in ("ress-toegang.js", "ress-toegang-qrcode.js")}
    script = lees("installeer.js").replace("__MODULE__", module).replace("__BESTANDEN__", json.dumps(bestanden))

    # ---- 5.0: pop-ups, eerste installatie, module, exporteren en importeren ----
    y = onder(Z5) + 90
    begin, module_fn = i(10), i(20)
    zet(Z5,
        tik(11, "Elke 5 s", "tik", 5, 2, 130, y, [begin]),
        lin(12, "Van Flow 6.0 (installatie, app)", 95, y + 50, [begin]),
        fn(10, "Eerste installatie en Snel instellen", sleutels + "\n" + rekenen + "\n" + lees("beginnen.js").replace("__MODULE__", module), 420, y,
           [[i(13)], [i(14)], [i(15)], [i(16)], [i(17)], [i(18)], [module_fn], [i(19)], [i(26)]], 9),
        scherm(13, "Eerste installatie, Snel instellen, exporteren en importeren", lees("beginnen.vue").replace("__REKENEN__", rekenen), 830, y - 60, [begin], True, 10),
        scherm(14, "Pop-up herberekenen en antwoorden", lees("herbereken.vue"), 800, y - 20, [], False, 11),
        {"id": i(15), "type": "mqtt in", "z": "", "name": "Omvormers herkennen (alleen tijdens het zoeken)", "topic": "", "qos": "0", "datatype": "auto-detect", "broker": broker, "nl": False, "rap": True, "rh": 0, "inputs": 1, "x": 850, "y": y + 20, "wires": [[begin]]},
        {"id": i(16), "type": "mqtt out", "z": "", "name": "Vraag aan de Cerbo", "topic": "", "qos": "0", "retain": "false", "respTopic": "", "contentType": "", "userProps": "", "correl": "", "expiry": "", "broker": broker, "x": 760, "y": y + 60, "wires": []},
        lout(17, "Naar Flow 4.0 (formulier 1)", [], 675, y + 100), lout(18, "Naar Flow 4.0 (formulier 4)", [], 675, y + 140),
        lout(19, "Naar Flow 6.0 (antwoord aan de app)", ["a0e60000000000n0"], 675, y + 180),
        fn(20, "Toegangsmodule: script met de bestanden", "// Toegangsmodule " + module + " met een installatiescript (tools/beginnen/installeer.js). Alleen na een klik op \"Installeren via het dashboard\".\nreturn { filename: \"" + NR + "ress-installeer.js\", payload: " + json.dumps(script) + " };", 400, y + 240, [[i(21)]]),
        {"id": i(21), "type": "file", "z": "", "name": "Schrijf installatiescript", "filename": "filename", "filenameType": "msg", "appendNewline": False, "createDir": False, "overwriteFile": "true", "encoding": "utf8", "x": 700, "y": y + 240, "wires": [[i(22)]]},
        {"id": i(22), "type": "exec", "z": "", "command": "node " + NR + "ress-installeer.js", "addpay": "", "append": "", "useSpawn": "false", "timer": "60", "winHide": False, "oldrc": False, "name": "Module plaatsen (met back-up)", "x": 950, "y": y + 240, "wires": [[i(23)], [], []]},
        fn(23, "Uitkomst", "msg.topic = \"module-klaar\"; delete msg._client; return msg;", 1180, y + 240, [[begin]]),
        {"id": i(24), "type": "catch", "z": "", "name": "Schrijven geweigerd", "scope": [i(21)], "uncaught": False, "x": 690, "y": y + 290, "wires": [[i(25)]]},
        fn(25, "Geweigerd", "return { topic: \"module-klaar\", payload: \"RESS-FOUT: schrijven \" + ((msg.error || {}).message || \"\") };", 930, y + 290, [[begin]]),
        fn(26, "Straks opnieuw", "return msg;", 440, y + 50, [[begin]]),
        tik(30, "Elke minuut", "tik", 60, 3, 140, y + 350, [i(31)]),
        fn(31, "Exporteren en importeren", lees("bundel.js"), 400, y + 350, [[i(32)], [i(33)], [i(34)]], 3),
        lout(32, "Naar Flow 2.0 (Instellingen Bewaren)", ["dee3be063da03380"], 675, y + 330),
        lout(33, "Naar Flow 2.0 (Herberekenen)", ["6dc2061f8f6f96b3"], 675, y + 370),
        lout(34, "Naar Flow 1.0 (Zon & Formules)", ["58584815a66ee1af"], 675, y + 410),
        lin(35, "Van Flow 4.0 (uitkomst herberekenen)", 675, y - 20, [i(14)]))

    # ---- 4.0: formulieren en de knop herberekenen ----
    f1, f4 = N["32ee73451a5b31ee"], N["3c8a6e2d9f1b5047"]
    y4 = onder(Z4) + 90
    zet(Z4,
        lin(40, "Van Flow 5.0 (Snel instellen: formulier 1)", 125, y4, [f1["id"]]), lin(41, "Van Flow 5.0 (Snel instellen: formulier 4)", 125, y4 + 40, [f4["id"]]),
        fn(42, "Herberekenen met uitkomst", lees("herbereken.js").replace("__APP__", "false"), 420, y4 + 100, [[NAAR20], [i(43)]], 2),
        lout(43, "Naar Flow 5.0 (uitkomst herberekenen)", [i(35)], 675, y4 + 100),
        dict(scherm(44, "Instellingen: knop Snel instellen", lees("knop.vue"), 420, y4 + 20, [], False, 1), ui="", group="db2_group_vermogens", templateScope="local"))
    # Versie in de knop "Module bijwerken naar ..." (Instellingen > 5)
    t5 = N["a7c1e5f90b3d2301"]
    t5["format"] = re.sub(r"(Module bijwerken naar |b = ')\d+\.\d+\.\d+", lambda m: m.group(1) + module, t5["format"])
    for a, b in ((17, 40), (18, 41)):
        N[i(a)]["links"] = [i(b)]; N[i(b)]["links"] = [i(a)]
    for k in KNOPPEN: N[k]["wires"] = [[i(42)]]

    # ---- 6.0: herberekenen met uitkomst voor de app, en de installatie-opdrachten ----
    L3 = "a0e60000000000l3"
    app = N["a0e60000000000c1"]
    app["wires"][2] = [i(50)]
    zet(Z6, fn(50, "Herberekenen met uitkomst (app)", lees("herbereken.js").replace("__APP__", "true"), 1000, 240, [[L3], ["a0e60000000000a1"]], 2))
    ctrl = N["a0e60000000000c2"]
    zet(Z6, lout(51, "Naar Flow 5.0 (installatie, app)", [i(12)], 800, 1160))
    ctrl["wires"][4] = [i(51)]

    # ---- 1.0: systeemrendement bijstellen ----
    y1 = onder(Z1) + 90
    zet(Z1, tik(60, "Elke 10 minuten", "tik", 600, 90, 150, y1, [i(61)]), fn(61, "Systeemrendement bijstellen", lees("rendement.js"), 420, y1, [[i(62)]]),
        lout(62, "Naar Flow 2.0 (Instellingen Bewaren)", ["dee3be063da03380"], 675, y1))

    for p in paden:
        oud = open(p, encoding="utf-8").read()
        open(p, "w", encoding="utf-8").write(json.dumps(data[p], indent=4, ensure_ascii=False) + ("\n" if oud.endswith("\n") else ""))
    print(f"Beginnen: {sum(eigen(n['id']) for l in data.values() for n in l)} nodes, toegangsmodule {module} in de flow ({len(script) // 1024} kB)")


if __name__ == "__main__":
    main()
