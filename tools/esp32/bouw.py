#!/usr/bin/env python3
"""Instellingen > 9. Externe apparaten (build 78): apparaten koppelen en universeel tonen op 4.0, met de ontvanger (robosoft/apparaat/... en de vertaling van ESPAltherma).
  python3 tools/esp32/bouw.py   (na tools/balans/bouw.py, voor tools/verversen/bouw.py). Opnieuw draaien mag (eigen nodes b78b...). Proeven: node tools/esp32/test.js"""
import glob, json, os

HIER = os.path.dirname(os.path.abspath(__file__))
MAP = os.path.join(HIER, "..", "..", "flows", "aangepast")
lees = lambda n: open(os.path.join(HIER, n), encoding="utf-8").read()
i = lambda n: "b78b00000000%04d" % n
Z4, BROKER, BEWAREN = "0c02eaeb9bddd077", "a0e60000000b0001", "dee3be063da03380"
SCHERM = """// 9. Externe apparaten: scherm. Uitgangen: 1 naar het scherm  2 instellingen bewaren
const r = ESP32(msg.payload || {}, false);
return [{ payload: Object.assign({}, r.uit, r.melding ? { melding: r.melding } : {}) }, r.ok ? { actie: "opslaan", payload: true } : null];
"""


def main():
    P = {b: glob.glob(os.path.join(MAP, b + "*.json"))[0] for b in ("0. ", "2.0", "4.0")}
    ruw = {b: open(p, encoding="utf-8").read() for b, p in P.items()}
    D = {b: json.loads(t) for b, t in ruw.items()}
    eigen = lambda x: x.startswith("b78b")
    for b in D:
        for n in D[b]:
            if "wires" in n: n["wires"] = [[w for w in o if not eigen(w)] for o in n["wires"]]
            if n["type"] == "link in": n["links"] = [x for x in n["links"] if not eigen(x)]
        D[b] = [n for n in D[b] if not eigen(n["id"])]
    N = {n["id"]: n for l in D.values() for n in l}
    y = max(n.get("y", 0) for n in D["4.0"] if n.get("z") == Z4) + 100
    fn = lambda nr, naam, func, x, yy, w: {"id": i(nr), "type": "function", "z": Z4, "name": naam, "func": func, "outputs": len(w), "timeout": 0, "noerr": 0, "initialize": "", "finalize": "", "libs": [], "x": x, "y": yy, "wires": w}
    mq = lambda nr, naam, t, yy: {"id": i(nr), "type": "mqtt in", "z": Z4, "name": naam, "topic": t, "qos": "1", "datatype": "utf8", "broker": BROKER, "nl": False, "rap": True, "rh": 0, "inputs": 0, "x": 190, "y": yy, "wires": [[i(12)]]}
    D["4.0"] += [
        {"id": i(1), "type": "ui-group", "name": "9. Externe apparaten", "page": "db2_page_instellingen", "width": "3", "height": "1", "order": 9, "showTitle": True, "className": "", "visible": "true", "disabled": "false"},
        fn(2, "Instellingen > 9. Externe apparaten", lees("instellen.js") + SCHERM, 560, y, [[i(3)], [i(4)]]),
        {"id": i(3), "type": "ui-template", "z": Z4, "group": i(1), "page": "", "ui": "", "name": "Instellingen: 9. Externe apparaten", "order": 1, "width": 0, "height": 0, "head": "", "format": lees("esp32.vue"),
         "storeOutMessages": True, "passthru": False, "resendOnRefresh": True, "templateScope": "local", "className": "", "x": 860, "y": y - 20, "wires": [[i(2)]]},
        {"id": i(4), "type": "link out", "z": Z4, "name": "Naar Flow 2.0 (Instellingen Bewaren)", "mode": "link", "links": [BEWAREN], "x": 755, "y": y + 20, "wires": []},
        mq(10, "Apparaten: aanmelden en waarden", "robosoft/apparaat/+/+", y + 80), mq(11, "Warmtepomp (ESPAltherma): waarden", "robosoft/altherma/ATTR", y + 120), mq(13, "Warmtepomp (ESPAltherma): online", "robosoft/altherma/LWT", y + 160),
        fn(12, "Apparaten ontvangen (alleen lezen)", lees("ontvangen.js"), 560, y + 120, [[]]),
    ]
    N[BEWAREN]["links"].append(i(4))
    for v in ("a7c1e5f90b3d2322", "a7c1e5f90b3d2323"): N[v]["wires"][0].append(i(2))
    k = N["0ac00000000000k1"]
    if i(3) not in k["func"]:   # alleen voor een Beheerder
        assert k["func"].count('"a7c1e5f90b3d2320",') == 1
        k["func"] = k["func"].replace('"a7c1e5f90b3d2320",', '"a7c1e5f90b3d2320", "%s",' % i(3))
    for b, p in P.items():
        open(p, "w", encoding="utf-8").write(json.dumps(D[b], indent=4, ensure_ascii=False) + ("\n" if ruw[b].endswith("\n") else ""))
    print("Instellingen > 9. Externe apparaten: 4.0")


if __name__ == "__main__":
    main()
