#!/usr/bin/env python3
"""Groep Laadtimer op tabblad 7.0 (build 73): start en stopt de laadpaal volgens de planning van het dashboard en de app.
Vervangt de losse flow "Victron custom laadplanner".   python3 tools/laadtimer/bouw.py
Opnieuw draaien mag: eigen nodes (id b73a0000000000..) worden vervangen. Proeven: node tools/laadtimer/test.js"""
import json, os

HIER = os.path.dirname(os.path.abspath(__file__))
PAD = os.path.join(HIER, "..", "..", "flows", "aangepast", "7.0 Dashboard Laadpaal.json")
Z, BROKER, MQTT_UIT = "b7a0000000000000", "a0e60000000b0001", "b7a0000000000007"
i = lambda n: "b73a00000000%04d" % n


def main():
    tekst = open(PAD, encoding="utf-8").read()
    nodes = json.loads(tekst)
    eigen = {n["id"] for n in nodes if n["id"].startswith("b73a")}
    nodes = [n for n in nodes if n["id"] not in eigen]
    for n in nodes:
        if "wires" in n:
            n["wires"] = [[w for w in o if w not in eigen] for o in n["wires"]]
    N = {n["id"]: n for n in nodes}
    basis = {"z": Z, "g": i(1)}
    mqtt = lambda nr, naam, topic, qos, y: dict({"id": i(nr), "type": "mqtt in", "name": naam, "topic": topic, "qos": qos, "datatype": "auto-detect", "broker": BROKER,
                                                 "nl": False, "rap": True, "rh": 0, "inputs": 0, "x": 210, "y": y, "wires": [[i(10)]]}, **basis)
    lid = [
        mqtt(2, "Planning van dashboard en app", "robosoft/evtimer/set", "1", 640),
        mqtt(3, "Laatste stand (na een herstart)", "robosoft/evtimer/state", "1", 680),
        mqtt(4, "Verbinding (Serial)", "N/+/system/0/Serial", "0", 720),
        dict({"id": i(5), "type": "inject", "name": "Elke 30 s", "props": [{"p": "topic", "vt": "str"}], "repeat": "30", "crontab": "", "once": True, "onceDelay": "5",
              "topic": "tick", "x": 150, "y": 760, "wires": [[i(10)]]}, **basis),
        dict({"id": i(10), "type": "function", "name": "Laadtimer", "func": open(os.path.join(HIER, "laadtimer.js"), encoding="utf-8").read(), "outputs": 1, "timeout": 0, "noerr": 0,
              "initialize": "", "finalize": "", "libs": [], "x": 560, "y": 700, "wires": [[MQTT_UIT]]}, **basis),
    ]
    groep = {"id": i(1), "type": "group", "z": Z, "name": "Laadtimer: start en stopt de laadpaal volgens de planning", "style": {"label": True, "stroke": "#fb8c00", "fill": "#ffe0b2", "fill-opacity": "0.3", "color": "#e65100"},
             "nodes": [n["id"] for n in lid], "x": 34, "y": 579, "w": 1092, "h": 222}
    N[Z]["info"] = N[Z]["info"].replace('de aparte flow "Victron custom laadplanner" voert hem uit.', 'de groep Laadtimer op dit tabblad voert hem uit (tot build 72 de losse flow "Victron custom laadplanner").')
    nodes += [groep] + lid
    open(PAD, "w", encoding="utf-8").write(json.dumps(nodes, indent=4, ensure_ascii=False) + ("\n" if tekst.endswith("\n") else ""))
    print(f"Laadtimer: {len(lid)} nodes in 7.0")


if __name__ == "__main__":
    main()
