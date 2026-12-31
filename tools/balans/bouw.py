#!/usr/bin/env python3
"""Wekelijks vol laden (build 74): meten of de accu echt vol was (2.0) en de instelling met uitleg bij Instellingen > 4 (4.0). De keuze van de dag maakt de
planner in 2.0 (b61a000000000001), het vasthouden op de laadspanning de sturing (00e7b331fea51c50). De app krijgt dezelfde instelling via tools/app-koppeling.
  python3 tools/balans/bouw.py   (voor tools/verversen/bouw.py). Opnieuw draaien mag (eigen nodes b74c...). Proeven: node tools/balans/test.js"""
import glob, json, os

HIER = os.path.dirname(os.path.abspath(__file__))
MAP = os.path.join(HIER, "..", "..", "flows", "aangepast")
lees = lambda n: open(os.path.join(HIER, n), encoding="utf-8").read()
i = lambda n: "b74c00000000%04d" % n
Z0, Z2, Z4 = "0ac0", "3d70f5f7549428f6", "0c02eaeb9bddd077"
SCHERM = """// Wekelijks vol laden: scherm bij Instellingen > 4. Uitgangen: 1 naar het scherm  2 instellingen bewaren  3 opnieuw plannen
const r = BALANS(msg.payload || {}, false);
node.status({ fill: r.uit.aan ? (r.uit.doorgeschoven ? "yellow" : "green") : "grey", shape: "dot", text: r.uit.regels.at(-1).slice(0, 80) });
return [{ payload: Object.assign({}, r.uit, r.melding ? { melding: r.melding } : {}) }, r.ok ? { actie: "opslaan", payload: true } : null, r.ok ? { topic: "balans" } : null];
"""


def main():
    P = {b: glob.glob(os.path.join(MAP, b + "*.json"))[0] for b in ("0. ", "2.0", "4.0")}
    ruw = {b: open(p, encoding="utf-8").read() for b, p in P.items()}
    D = {b: json.loads(t) for b, t in ruw.items()}
    for b in D:
        for n in D[b]:
            if n["id"].startswith("b74c"): continue
            if "wires" in n: n["wires"] = [[w for w in o if not w.startswith("b74c")] for o in n["wires"]]
            if n["type"] == "link in": n["links"] = [x for x in n["links"] if not x.startswith("b74c")]
        D[b] = [n for n in D[b] if not n["id"].startswith("b74c")]
    N = {n["id"]: n for l in D.values() for n in l}
    fn = lambda nr, z, naam, func, x, y, w, uit=1: {"id": i(nr), "type": "function", "z": z, "name": naam, "func": func, "outputs": uit, "timeout": 0, "noerr": 0, "initialize": "", "finalize": "", "libs": [], "x": x, "y": y, "wires": w}
    lout = lambda nr, naam, naar, x, y: {"id": i(nr), "type": "link out", "z": Z4, "name": naam, "mode": "link", "links": [naar], "x": x, "y": y, "wires": []}
    D["2.0"] += [
        {"id": i(1), "type": "inject", "z": Z2, "name": "Elke 15 s", "props": [{"p": "topic", "vt": "str"}], "repeat": "15", "crontab": "", "once": True, "onceDelay": "20", "topic": "meet", "x": 140, "y": 4920, "wires": [[i(2)]]},
        fn(2, Z2, "Wekelijks vol laden: is de accu echt vol?", lees("meten.js"), 460, 4920, [[]]),
    ]
    y = N["2a6c8e0f4b1d3957"]["y"] + 60
    D["4.0"] += [
        fn(10, Z4, "Wekelijks vol laden: instelling en uitleg", lees("instellen.js") + SCHERM, 1300, y, [[i(11)], [i(12)], [i(13)]], 3),
        {"id": i(11), "type": "ui-template", "z": Z4, "group": "db2_group_accu", "page": "", "ui": "", "name": "Instellingen: wekelijks vol laden", "order": 2, "width": 0, "height": 0, "head": "", "format": lees("balans.vue"),
         "storeOutMessages": True, "passthru": False, "resendOnRefresh": True, "templateScope": "local", "className": "", "x": 1650, "y": y - 20, "wires": [[i(10)]]},
        lout(12, "Naar Flow 2.0 (Instellingen Bewaren)", "dee3be063da03380", 1535, y + 20), lout(13, "Naar Flow 2.0 (Opnieuw plannen)", "b61a000000000003", 1535, y + 60),
    ]
    N["dee3be063da03380"]["links"].append(i(12)); N["b61a000000000003"]["links"].append(i(13))
    for v in ("a7c1e5f90b3d2322", "a7c1e5f90b3d2323"): N[v]["wires"][0].append(i(10))   # bij het opstarten en elke 10 s, door de poort van 8. Verversen
    k = N["0ac00000000000k1"]
    if i(11) not in k["func"]:   # alleen voor een Beheerder
        assert k["func"].count('"a7c1e5f90b3d2320",') == 1
        k["func"] = k["func"].replace('"a7c1e5f90b3d2320",', '"a7c1e5f90b3d2320", "%s",' % i(11))
    for b, p in P.items():
        open(p, "w", encoding="utf-8").write(json.dumps(D[b], indent=4, ensure_ascii=False) + ("\n" if ruw[b].endswith("\n") else ""))
    print("Wekelijks vol laden: 2.0 en 4.0")


if __name__ == "__main__":
    main()
