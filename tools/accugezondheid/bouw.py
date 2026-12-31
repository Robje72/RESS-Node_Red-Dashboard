#!/usr/bin/env python3
"""Maakt "flows/aangepast/9.0 Accugezondheid.json" uit gezondheid.js en pagina.vue.

Draai dit na een wijziging in deze map:  python3 tools/accugezondheid/bouw.py
Test van de meetlogica met een nagebootste accu:  node tools/accugezondheid/test.js
"""
import json, os

HIER = os.path.dirname(os.path.abspath(__file__))
DOEL = os.path.join(HIER, "..", "..", "flows", "aangepast", "9.0 Accugezondheid.json")
DIR = "/data/home/nodered/.node-red/"
Z = "b9a0000000000000"


def lees(naam):
    with open(os.path.join(HIER, naam), encoding="utf-8") as f:
        return f.read().rstrip("\n") + "\n"


def i(n):
    return f"b9a00000000000{n:02x}"


def functie(nr, naam, code, x, y, wires, uit=1):
    return {"id": i(nr), "type": "function", "z": Z, "name": naam, "func": code, "outputs": uit, "timeout": "", "noerr": 0,
            "initialize": "", "finalize": "", "libs": [], "x": x, "y": y, "wires": wires}


def tik(n):
    """Bericht van de klok, herkenbaar voor de poort van Verversen (tools/verversen/poort.js)"""
    n["props"].append({"p": "_msgid", "v": "tik", "vt": "str"})
    return n


def inject(nr, naam, topic, x, y, naar, repeat="", na="0.3"):
    return {"id": i(nr), "type": "inject", "z": Z, "name": naam, "props": [{"p": "payload"}, {"p": "topic", "vt": "str"}], "repeat": repeat,
            "crontab": "", "once": True, "onceDelay": na, "topic": topic, "payload": "", "payloadType": "date", "x": x, "y": y, "wires": [[naar]]}


def lezen(nr, letter, x, y, naar):
    return {"id": i(nr), "type": "file in", "z": Z, "name": f"Lees bestand {letter}", "filename": f"{DIR}ess_accu_gezondheid_{letter}.json",
            "filenameType": "str", "format": "utf8", "chunk": False, "sendError": True, "encoding": "utf8", "allProps": False, "x": x, "y": y, "wires": [[naar]]}


def linkuit(nr, naam, doel, x, y):
    return {"id": i(nr), "type": "link out", "z": Z, "name": naam, "mode": "link", "links": doel, "x": x, "y": y, "wires": []}


def meting(nr, pad, y):
    return {"id": i(nr), "type": "mqtt in", "z": Z, "name": f"Omvormers: {pad}", "topic": f"N/+/vebus/+/{pad}", "qos": "0", "datatype": "auto-detect",
            "broker": "a0e60000000b0001", "nl": False, "rap": True, "rh": 0, "inputs": 0, "x": 190, "y": y, "wires": [[i(20)]]}


nodes = [
    {"id": Z, "type": "tab", "label": "9.0 Accugezondheid", "disabled": False, "env": [],
     "info": "Gezondheid van de thuisaccu (menu 6, onder JK-BMS).\n\nDoorlopend: rendement en inwendige weerstand per maand (stuurt niets).\n"
             "Leersessie: één volledige cyclus (eerst vol, dan leeg en weer vol), gemeten in Ah. De sturing in 2.0 volgt global accu_leersessie_sturing "
             "(ouder dan 60 s telt niet) en de planning global accu_leersessie_plan.\n\nBewaard in ess_accu_gezondheid_a.json en _b.json, om en om geschreven. "
             "De metingen per minuut van de laatste 10 leersessies staan elk in een eigen bestand (ess_accu_leersessie_<id>.json).\n"
             "Bron: tools/accugezondheid (bouw.py)."},
    inject(1, "Bij opstarten: bestanden lezen", "start", 190, 100, i(2)),
    lezen(2, "a", 430, 100, i(3)),
    functie(3, "Bewaar tekst a", "msg.a = msg.error ? \"\" : msg.payload; delete msg.error; delete msg.filename; return msg;", 610, 100, [[i(4)]]),
    lezen(4, "b", 790, 100, i(5)),
    functie(5, "Beide bestanden", "return { topic: \"laad\", payload: [msg.a, msg.error ? \"\" : msg.payload] };", 970, 100, [[i(8)]]),
    {"id": i(6), "type": "catch", "z": Z, "name": "Bestand is er niet (eerste keer of al gewist)", "scope": [i(2), i(4), i(14), i(16)], "uncaught": False, "x": 590, "y": 40, "wires": [[]]},
    tik(inject(7, "Elke 5 s", "tick", 150, 200, i(8), "5", "3")),
    functie(8, "Accugezondheid", lees("gezondheid.js"), 430, 200, [[i(51)], [i(10)], [i(11), i(12)], [i(13)], [i(14)], [i(16)], [i(49)]], 7),
    {"id": i(9), "type": "ui-template", "z": Z, "group": "db2_group_accugezondheid", "page": "", "ui": "", "name": "Accugezondheid", "order": 1, "width": 0,
     "height": 0, "head": "", "format": lees("pagina.vue"), "storeOutMessages": True, "passthru": False, "resendOnRefresh": True, "templateScope": "local",
     "className": "", "x": 720, "y": 160, "wires": [[i(8)]]},
    {"id": i(10), "type": "file", "z": Z, "name": "Schrijf bestand (om en om a en b)", "filename": "filename", "filenameType": "msg", "appendNewline": False,
     "createDir": True, "overwriteFile": "true", "encoding": "utf8", "x": 780, "y": 220, "wires": [[]]},
    {"id": i(14), "type": "file in", "z": Z, "name": "Lees metingen van een leersessie", "filename": "filename", "filenameType": "msg", "format": "utf8", "chunk": False,
     "sendError": True, "encoding": "utf8", "allProps": False, "x": 780, "y": 380, "wires": [[i(8)]]},
    {"id": i(16), "type": "file", "z": Z, "name": "Wis metingen (ouder dan 10 leersessies)", "filename": "filename", "filenameType": "msg", "appendNewline": False,
     "createDir": False, "overwriteFile": "delete", "encoding": "utf8", "x": 800, "y": 420, "wires": [[]]},
    *[meting(21 + n, pad, 480 + 40 * n) for n, pad in enumerate(["Dc/0/Voltage", "Dc/0/Current", "Dc/0/Power", "Ac/ActiveIn/P", "Ac/Out/P"])],
    functie(20, "Omvormers bewaren", lees("omvormers.js"), 470, 560, [], 0),
    linkuit(11, "Naar Flow 2.0 (Direct Uitsturen)", ["7b70822e9c9ba4a0"], 645, 260),
    linkuit(12, "Naar Flow 2.0 (Doorlopende planning)", ["b61a000000000003"], 645, 300),
    {"id": i(48), "type": "link in", "z": Z, "name": "Van Flow 6.0 (Accugezondheid)", "links": ["a0e60000000000n3"], "x": 180, "y": 260, "wires": [[i(8)]]},
    {"id": i(50), "type": "link in", "z": Z, "name": "Van Flow 5.0 (8. Verversen)", "links": ["b68a000000000005"], "x": 565, "y": 160, "wires": [[i(51)]]},
    functie(51, "Poort: Accugezondheid", open(os.path.join(HIER, "..", "verversen", "poort.js"), encoding="utf-8").read().replace("__PAGINA__", "accugezondheid").replace("__RIJ__", "accugezondheid").replace("__STD__", "5").replace("__VELDEN__", "null"), 680, 120, [[i(9)]]),
    linkuit(49, "Naar Flow 6.0 (Naar de app)", ["a0e60000000000n0"], 645, 440),
    linkuit(13, "Naar Flow 2.0 (Instellingen Bewaren)", ["dee3be063da03380"], 645, 340),
    {"id": "db2_page_accugezondheid", "type": "ui-page", "name": "Accugezondheid", "ui": "db2_base_config", "path": "/accugezondheid", "icon": "heart-pulse",
     "layout": "grid", "theme": "db2_theme_default", "order": 6, "className": "", "visible": "true", "disabled": "false"},
    {"id": "db2_group_accugezondheid", "type": "ui-group", "name": "Accugezondheid", "page": "db2_page_accugezondheid", "width": "12", "height": "1", "order": 1,
     "showTitle": False, "className": "", "visible": "true", "disabled": False},
]
with open(DOEL, "w", encoding="utf-8") as f:
    json.dump(nodes, f, indent=4, ensure_ascii=False)
print(f"9.0 Accugezondheid: {len(nodes)} nodes")
