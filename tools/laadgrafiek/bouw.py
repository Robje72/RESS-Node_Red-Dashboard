#!/usr/bin/env python3
"""Laadgrafiek in Statistieken > History > Auto (build 75): neemt het vermogen van de laadpaal op en geeft een dag terug aan de pagina en de app.
  python3 tools/laadgrafiek/bouw.py      (na tools/statistieken/bouw.py; opnieuw draaien mag: eigen nodes b75b... worden vervangen)
Het tekenen zelf staat in de pagina (b3a0000000000001 in 3.0). Proeven: node tools/laadgrafiek/test.js"""
import glob, json, os

HIER = os.path.dirname(os.path.abspath(__file__))
PAD = glob.glob(os.path.join(HIER, "..", "..", "flows", "aangepast", "3.0*.json"))[0]
Z, PAGINA, VAN_APP, NAAR_APP = "b3a0000000000000", "b3a0000000000001", "b3a0000000000020", "b3a0000000000021"
DIR = "/data/home/nodered/.node-red/ress-statistieken"
lees = lambda n: open(os.path.join(HIER, n), encoding="utf-8").read()
i = lambda n: "b75b00000000%04d" % n


def main():
    tekst = open(PAD, encoding="utf-8").read()
    nodes = [n for n in json.loads(tekst) if not n["id"].startswith("b75b")]
    for n in nodes:
        if "wires" in n: n["wires"] = [[w for w in o if not w.startswith("b75b")] for o in n["wires"]]
    N = {n["id"]: n for n in nodes}
    fn = lambda nr, naam, code, x, y, wires: {"id": i(nr), "type": "function", "z": Z, "name": naam, "func": code, "outputs": len(wires), "timeout": 0, "noerr": 0, "initialize": "", "finalize": "", "libs": [], "x": x, "y": y, "wires": wires}
    ex = lambda nr, naam, cmd, pay, x, y, naar: {"id": i(nr), "type": "exec", "z": Z, "command": cmd, "addpay": pay, "append": "", "useSpawn": "false", "timer": "20", "winHide": False, "oldrc": False, "name": naam, "x": x, "y": y, "wires": [naar, [], []]}
    nodes += [
        {"id": i(1), "type": "inject", "z": Z, "name": "Elke 5 s", "props": [{"p": "topic", "vt": "str"}], "repeat": "5", "crontab": "", "once": True, "onceDelay": "20", "topic": "tik", "x": 140, "y": 920, "wires": [[i(2)]]},
        fn(2, "Laadgrafiek opnemen", lees("opnemen.js"), 420, 920, [[i(3)], []]),
        {"id": i(3), "type": "file", "z": Z, "name": "Laadgrafiek: elk kwartier een regel erbij", "filename": "filename", "filenameType": "msg", "appendNewline": False, "createDir": True, "overwriteFile": "false", "encoding": "utf8", "x": 780, "y": 900, "wires": [[]]},
        fn(5, "Laadgrafiek van een dag", lees("lezen.js"), 420, 1000, [[i(6)], [PAGINA], [NAAR_APP]]),
        ex(6, "Regels van die dag", "grep -h", "payload", 730, 1000, [i(5)]),
    ]
    for bron in (PAGINA, VAN_APP):
        if i(5) not in N[bron]["wires"][0]: N[bron]["wires"][0].append(i(5))
    open(PAD, "w", encoding="utf-8").write(json.dumps(nodes, indent=4, ensure_ascii=False) + ("\n" if tekst.endswith("\n") else ""))
    print("Laadgrafiek: opnemen en lezen in 3.0")


if __name__ == "__main__":
    main()
