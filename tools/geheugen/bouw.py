#!/usr/bin/env python3
"""Geheugen over een herstart en de bewaker (build 74): groep 2.9 op tabblad 2.0. Leest ress_geheugen.json meteen na de instellingen, bewaart het bij
elke wijziging en bewaakt prijzen en zonverwachting.   python3 tools/geheugen/bouw.py   (na tools/opslag/bouw.py)
Opnieuw draaien mag: eigen nodes (id b74b...) worden vervangen. Proeven: node tools/geheugen/test.js"""
import glob, json, os

HIER = os.path.dirname(os.path.abspath(__file__))
PAD = glob.glob(os.path.join(HIER, "..", "..", "flows", "aangepast", "2.0*.json"))[0]
PAD1 = glob.glob(os.path.join(HIER, "..", "..", "flows", "aangepast", "1.0*.json"))[0]
ZONIN, PRIJSIN = "58584815a66ee1af", "3588e67d37c4d2fe"
Z, HERSTEL, KOPIE = "3d70f5f7549428f6", "84e2e7c031cfa4dd", "b73c000000000003"
lees = lambda n: open(os.path.join(HIER, n), encoding="utf-8").read()
i = lambda n: "b74b00000000%04d" % n
BESTAND = "/data/home/nodered/.node-red/ress_geheugen.json"


def main():
    tekst = open(PAD, encoding="utf-8").read()
    nodes = [n for n in json.loads(tekst) if not n["id"].startswith("b74b")]
    N = {n["id"]: n for n in nodes}
    h = N[HERSTEL]
    # Na de instellingen (ook als die er niet zijn: dan staat er ook geen geheugen klaar) het geheugen lezen
    # Uitgang 3 en 4 (build 75): wie voor het lezen al aan de beurt was (zontijden, prijzen), krijgt daarna een seintje
    assert "return klaar();" in h["func"]
    h["outputs"] = 4; h["wires"] = [[KOPIE], [i(2)], [i(20)], [i(21)]]
    y = 4650
    b = {"z": Z, "g": i(1)}
    fn = lambda nr, naam, bron, x, yy, w, uit=1: dict({"id": i(nr), "type": "function", "name": naam, "func": lees(bron), "outputs": uit, "timeout": 0, "noerr": 0, "initialize": "", "finalize": "", "libs": [], "x": x, "y": yy, "wires": w}, **b)
    schrijven = open(os.path.join(HIER, "..", "opslag", "schrijven.js"), encoding="utf-8").read().replace("__VAST__", json.dumps(BESTAND))
    lid = [
        dict({"id": i(2), "type": "file in", "name": "Lees ress_geheugen.json", "filename": BESTAND, "filenameType": "str", "format": "utf8", "chunk": False, "sendError": False, "encoding": "none", "allProps": False, "x": 170, "y": y, "wires": [[i(4)]]}, **b),
        dict({"id": i(3), "type": "catch", "name": "Geen of onleesbaar bestand", "scope": [i(2)], "uncaught": False, "x": 170, "y": y + 40, "wires": [[i(4)]]}, **b),
        fn(4, "Geheugen terugzetten", "terugzetten.js", 460, y, [[i(5)]]),
        dict({"id": i(5), "type": "exec", "command": "mv -f", "addpay": "payload", "append": "", "useSpawn": "false", "timer": "20", "winHide": False, "oldrc": False, "name": "Onleesbaar bestand opzij", "x": 730, "y": y, "wires": [[], [], []]}, **b),
        dict({"id": i(6), "type": "inject", "name": "Elke 15 s", "props": [{"p": "topic", "vt": "str"}], "repeat": "15", "crontab": "", "once": True, "onceDelay": "12", "topic": "bewaar", "x": 140, "y": y + 90, "wires": [[i(7)]]}, **b),
        fn(7, "Geheugen bewaren", "bewaren.js", 460, y + 90, [[i(8)]]),
        dict({"id": i(8), "type": "function", "name": "Veilig schrijven", "func": schrijven, "outputs": 2, "timeout": 0, "noerr": 0, "initialize": "", "finalize": "", "libs": [], "x": 700, "y": y + 90, "wires": [[i(9)], [i(10)]]}, **b),
        dict({"id": i(9), "type": "file", "name": "Schrijf ress_geheugen.json", "filename": "filename", "filenameType": "msg", "appendNewline": False, "createDir": False, "overwriteFile": "true", "encoding": "none", "x": 950, "y": y + 70, "wires": [[i(8)]]}, **b),
        dict({"id": i(10), "type": "exec", "command": "mv -f", "addpay": "payload", "append": "", "useSpawn": "false", "timer": "20", "winHide": False, "oldrc": False, "name": "Hernoemen", "x": 910, "y": y + 110, "wires": [[], [], [i(8)]]}, **b),
        dict({"id": i(11), "type": "inject", "name": "Elke minuut", "props": [{"p": "topic", "vt": "str"}], "repeat": "60", "crontab": "", "once": True, "onceDelay": "15", "topic": "kijk", "x": 150, "y": y + 160, "wires": [[i(12)]]}, **b),
        fn(12, "Bewaker: prijzen en zonverwachting", "bewaker.js", 500, y + 160, [[]]),
    ]
    seintje = [dict({"id": i(nr), "type": "link out", "name": naam, "mode": "link", "links": [naar], "x": h["x"] + 250, "y": h["y"] + dy, "wires": []}, z=Z) for nr, naam, naar, dy in
               ((20, "Naar Flow 1.0 (Zon & Formules)", ZONIN, 40), (21, "Prijzen ophalen na de start", PRIJSIN, 80))]
    een = open(PAD1, encoding="utf-8").read(); E = json.loads(een)
    for lijst, naar, bron in ((E, ZONIN, i(20)), (nodes, PRIJSIN, i(21))):
        n = next(n for n in lijst if n["id"] == naar); n["links"] = [x for x in n["links"] if x != bron] + [bron]
    open(PAD1, "w", encoding="utf-8").write(json.dumps(E, indent=4, ensure_ascii=False) + ("\n" if een.endswith("\n") else ""))
    groep = {"id": i(1), "type": "group", "z": Z, "name": "2.9 Geheugen over een herstart en bewaker", "style": {"label": True, "stroke": "#2e7d32", "fill": "#c8e6c9", "fill-opacity": "0.3", "color": "#1b5e20"}, "nodes": [n["id"] for n in lid], "x": 34, "y": y - 41, "w": 1062, "h": 242}
    open(PAD, "w", encoding="utf-8").write(json.dumps(nodes + seintje + [groep] + lid, indent=4, ensure_ascii=False) + ("\n" if tekst.endswith("\n") else ""))
    print("Geheugen: %d nodes in 2.0" % len(lid))


if __name__ == "__main__":
    main()
