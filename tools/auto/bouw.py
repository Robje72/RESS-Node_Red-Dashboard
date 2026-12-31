#!/usr/bin/env python3
"""Gegevens van de auto (build 78): berichten van de ESP32 met OBD2-dongle ontvangen op tabblad 7.0.   python3 tools/auto/bouw.py   (na tools/laadtimer/bouw.py)
Opnieuw draaien mag: eigen nodes (id b78a...) worden vervangen. Proeven: node tools/auto/test.js"""
import json, os

HIER = os.path.dirname(os.path.abspath(__file__))
PAD = os.path.join(HIER, "..", "..", "flows", "aangepast", "7.0 Dashboard Laadpaal.json")
Z, BROKER, UIT, OPDRACHT, PLAN, PAGINA = "b7a0000000000000", "a0e60000000b0001", "b7a0000000000007", "b7a0000000000006", "b7a0000000000011", "b7a0000000000005"
i = lambda n: "b78a00000000%04d" % n


def main():
    tekst = open(PAD, encoding="utf-8").read()
    nodes = [n for n in json.loads(tekst) if not n["id"].startswith("b78a")]
    b = {"z": Z, "g": i(1)}
    lid = [dict({"id": i(2 + k), "type": "mqtt in", "name": naam, "topic": "robosoft/ress/auto/" + t, "qos": "1", "datatype": "utf8", "broker": BROKER, "nl": False, "rap": True, "rh": 0, "inputs": 0, "x": 180, "y": 880 + 40 * k, "wires": [[i(10)]]}, **b)
           for k, (t, naam) in enumerate((("meting", "Meting van de auto"), ("aankomst", "Auto komt aan"), ("identiteit", "VIN (versleuteld)"), ("details", "Alle gegevens"), ("lezer", "Lezer online")))]
    lid += [dict({"id": i(7), "type": "inject", "name": "Elke 5 s", "props": [{"p": "topic", "vt": "str"}], "repeat": "5", "crontab": "", "once": True, "onceDelay": "20", "topic": "tik", "x": 150, "y": 1080, "wires": [[i(10)]]}, **b),
            dict({"id": i(10), "type": "function", "name": "Gegevens van de auto", "func": open(os.path.join(HIER, "ontvangen.js"), encoding="utf-8").read(), "outputs": 4, "timeout": 0, "noerr": 0, "initialize": "", "finalize": "", "libs": [],
                  "x": 560, "y": 960, "wires": [[UIT], [OPDRACHT], [PLAN], [PAGINA]]}, **b)]
    groep = {"id": i(1), "type": "group", "z": Z, "name": "Gegevens van de auto: ESP32 met OBD2-dongle", "style": {"label": True, "stroke": "#00897b", "fill": "#b2dfdb", "fill-opacity": "0.3", "color": "#004d40"}, "nodes": [n["id"] for n in lid], "x": 34, "y": 839, "w": 1092, "h": 282}
    open(PAD, "w", encoding="utf-8").write(json.dumps(nodes + [groep] + lid, indent=4, ensure_ascii=False) + ("\n" if tekst.endswith("\n") else ""))
    print("Gegevens van de auto: %d nodes in 7.0" % len(lid))


if __name__ == "__main__":
    main()
