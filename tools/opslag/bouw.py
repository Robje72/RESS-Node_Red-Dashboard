#!/usr/bin/env python3
"""Veilig schrijven en de SD-kaart (build 73): schrijven via een tijdelijk bestand in 2.0 (instellingen) en 3.0 (statistieken), en de koppeling
tussen de toegangsmodule (backups, SD-kaart) en de flows.   python3 tools/opslag/bouw.py   (na tools/statistieken/bouw.py)
Opnieuw draaien mag: eigen nodes (id b73c...) worden vervangen. Proeven: node tools/opslag/test.js"""
import glob, json, os

HIER = os.path.dirname(os.path.abspath(__file__))
MAP = os.path.join(HIER, "..", "..", "flows", "aangepast")
lees = lambda n: open(os.path.join(HIER, n), encoding="utf-8").read()
i = lambda n: "b73c00000000%04d" % n
Z2, Z3 = "3d70f5f7549428f6", "b3a0000000000000"
SCHRIJF2, SCHRIJF3, BEWAAK, HERSTEL, INST = "09e4708fb62391c7", "b3a0000000000017", "b3a0000000000016", "84e2e7c031cfa4dd", "/data/home/nodered/.node-red/ess_dashboard_instellingen.json"


def fn(nr, z, naam, func, x, y, wires):
    return {"id": i(nr), "type": "function", "z": z, "name": naam, "func": func, "outputs": len(wires), "timeout": 0, "noerr": 0, "initialize": "", "finalize": "", "libs": [], "x": x, "y": y, "wires": wires}


def veilig(nodes, z, schrijf, nr, vast):
    """Vóór de schrijfnode: alle bronnen gaan via Veilig schrijven; na het schrijven hernoemt exec het tijdelijke bestand."""
    s = next(n for n in nodes if n["id"] == schrijf)
    for n in nodes:
        if n["id"] != schrijf and "wires" in n: n["wires"] = [[i(nr) if w == schrijf else w for w in o] for o in n["wires"]]
    s.update({"filename": "filename", "filenameType": "msg", "wires": [[i(nr)]]})
    x, y = s["x"], s["y"]
    return [fn(nr, z, "Veilig schrijven", lees("schrijven.js").replace("__VAST__", json.dumps(vast)), x, y - 45, [[schrijf], [i(nr + 1)]]),
            {"id": i(nr + 1), "type": "exec", "z": z, "command": "mv -f", "addpay": "payload", "append": "", "useSpawn": "false", "timer": "20", "winHide": False, "oldrc": False, "name": "Hernoemen", "x": x + 230, "y": y - 45, "wires": [[], [], [i(nr)]]}]


def bewaak(n):
    """Opslag bewaken (build 78): op de Cerbo gaat een bestand pas weg als het op de SD-kaart staat (opKaart in de toegangsmodule), en nooit zolang de instellingen niet gelezen zijn."""
    if "opKaart" in n["func"]: return
    for a, b in [
        ('if (!global.get("stat_geladen")) return null;\n', """if (!global.get("stat_geladen") || (global.get("ress_installatie") || {}).nodig !== false) return null;   // eerst weten wat er is ingesteld
// Zit er een SD-kaart in, dan gaat iets op de Cerbo pas weg als het op de kaart staat. Lukt dat lang niet, dan bij twee keer de maximale opslag toch, met een melding.
const O = (global.get("ressToegang") || {}).opslag, mag = (naam) => !O || typeof O.opKaart !== "function" || O.opKaart(naam) === true;
let wacht = 0;
"""),
        ('maanden.filter(m => m < grens).forEach(m => verwijder(m, "termijn"));', 'maanden.filter(m => m < grens).forEach(m => { if (mag(m + ".json")) verwijder(m, "termijn"); else wacht++; });'),
        ('const oud = Object.keys(dagen).filter(d => d.slice(0, 7) < grens);', 'const oud = Object.keys(dagen).filter(d => d.slice(0, 7) < grens && mag("dagen_" + d.slice(0, 4) + ".json"));'),
        ('    const oudste = Object.keys(bytes).sort().find(m => m !== huidig);\n    if (!oudste) break;\n', """    const oudste = Object.keys(bytes).sort().find(m => m !== huidig);
    if (!oudste) break;
    if (!mag(oudste + ".json")) { if (totaal <= 2 * max) { wacht++; break; } meld("waarschuwing", `Statistieken: ${oudste} is op de Cerbo gewist zonder kopie op de SD-kaart, de opslag was twee keer zo groot als ingesteld`); }
"""),
        ('${weg.length ? `, ${weg.length} verwijderd` : ""}', '${weg.length ? `, ${weg.length} verwijderd` : ""}${wacht ? ", wacht op de SD-kaart" : ""}'),
    ]:
        assert n["func"].count(a) == 1, a
        n["func"] = n["func"].replace(a, b)


def main():
    for z, begin in ((Z2, "2.0"), (Z3, "3.0")):
        pad = glob.glob(os.path.join(MAP, begin + "*.json"))[0]
        tekst = open(pad, encoding="utf-8").read()
        nodes = json.loads(tekst)
        # Eigen nodes weg; wat erop aangesloten was gaat weer rechtstreeks naar de schrijfnode
        terug = {i(1): SCHRIJF2, i(11): SCHRIJF3}
        nodes = [n for n in nodes if not n["id"].startswith("b73c")]
        for n in nodes:
            if "wires" in n: n["wires"] = [[terug.get(w, w) for w in o if w in terug or not w.startswith("b73c")] for o in n["wires"]]
        s = next(n for n in nodes if n["id"] == (SCHRIJF2 if z == Z2 else SCHRIJF3)); s["wires"] = [[]]
        if z == Z2:
            nodes += veilig(nodes, z, SCHRIJF2, 1, INST)
            h = next(n for n in nodes if n["id"] == HERSTEL); h["wires"] = [[i(3)]] + h["wires"][1:]
            nodes.append({"id": i(3), "type": "exec", "z": z, "command": "cp -f", "addpay": "payload", "append": "", "useSpawn": "false", "timer": "20", "winHide": False, "oldrc": False, "name": "Onleesbaar bestand bewaren", "x": h["x"] + 290, "y": h["y"], "wires": [[], [], []]})
        else:
            nodes += veilig(nodes, z, SCHRIJF3, 11, None)
            bewaak(next(n for n in nodes if n["id"] == BEWAAK))
            nodes += [
                {"id": i(20), "type": "inject", "z": z, "name": "Elke minuut", "props": [{"p": "topic", "vt": "str"}], "repeat": "60", "crontab": "", "once": True, "onceDelay": "6", "topic": "tik", "x": 140, "y": 700, "wires": [[i(21)]]},
                fn(21, z, "SD-kaart en geschiedenis", lees("opslag.js"), 440, 700, [[i(22)], [i(11)], [BEWAAK]]),
                {"id": i(22), "type": "mqtt out", "z": z, "name": "Naar Cerbo (SD-kaart uitwerpen)", "topic": "", "qos": "0", "retain": "false", "respTopic": "", "contentType": "", "userProps": "", "correl": "", "expiry": "", "broker": "a0e60000000b0001", "x": 780, "y": 700, "wires": []},
            ]
        open(pad, "w", encoding="utf-8").write(json.dumps(nodes, indent=4, ensure_ascii=False) + ("\n" if tekst.endswith("\n") else ""))
    print("Opslag: veilig schrijven in 2.0 en 3.0, SD-kaart in 3.0")


if __name__ == "__main__":
    main()
