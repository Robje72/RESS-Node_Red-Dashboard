#!/usr/bin/env python3
"""Zet Verversen (build 68) in de flows: poorten tussen verzamelen en scherm, het bijhouden van de open pagina's en kolom 8 van Instellingen.
Draai na een wijziging in deze map:  python3 tools/verversen/bouw.py   (en daarna tools/alle-flows.py)
Opnieuw draaien mag: eigen nodes (id b68a...) worden vervangen, bestaande bedrading blijft kloppen. De poort van 9.0 maakt tools/accugezondheid/bouw.py."""
import glob, json, os

HIER = os.path.dirname(os.path.abspath(__file__))
MAP = os.path.join(HIER, "..", "..", "flows", "aangepast")
lees = lambda f: open(os.path.join(HIER, f), encoding="utf-8").read()
i = lambda n: "b68a00000000%04d" % n
Z4, Z5, Z7, Z3, Z8 = "0c02eaeb9bddd077", "e25b38af90edb235", "b7a0000000000000", "b3a0000000000000", "b8a0000000000000"
LINKS = {Z4: i(40), Z7: i(70), Z3: i(30), Z8: i(80)}   # link in per tabblad
LINK9 = "b9a0000000000032"                              # link in van 9.0
LINKUIT = i(5)
KOLOM = i(61)

LP_STATUS = ["ev", "nu", "redenen", "tekst"]
LP_BEDIENING = ["antw", "amps", "cerbo", "duurStandaard", "ev", "info", "knoppen", "morgenBekend", "nu", "prijzen", "slim", "slimStand", "standDim", "standen", "timerLoopt", "tz", "voorstelKan", "wisKan"]
LP_TIMER = ["antw", "bron", "ev", "klaar", "kosten", "meldingen", "nu", "off", "tekst", "tijden", "voorstelRegel"]
LP_SLIM = ["antw", "ev", "nu", "rekenhulp", "slim", "slimStand"]
# (nummer, tabblad, pagina, rij, standaard, velden, van, naar)
POORTEN = [
    (41, Z4, "ess", "energie", 5, None, "a78ba0a01bf4f926", "1b3325d4c852e119"),
    (42, Z4, "ess", "energie", 5, None, "a78ba0a01bf4f926", "a7c1e5f90b3d2002"),
    (43, Z4, "ess", "energie", 5, None, "541f069d2bb9647d", "1fac9e17a0fb9c04"),
    (44, Z4, "ess", "analyse", 15, None, "9b4d2f6a8c1e3057", "6f2c8a4e1b9d3075"),
    (45, Z4, "tijdlijn", "ress", 15, None, "fbeed9aa4fde4534", "a4e45510cba11155"),
    (46, Z4, "instellingen", "instellingen", 10, None, "a7c1e5f90b3d2215", "a7c1e5f90b3d2213"),
    (47, Z4, "instellingen", "instellingen", 10, None, "a7c1e5f90b3d2321", "a7c1e5f90b3d2320"),
    (48, Z4, "instellingen", "instellingen", 10, None, i(60), KOLOM),
    (49, Z4, "instellingen", "instellingen", 10, None, "b74c000000000010", "b74c000000000011"),
    (50, Z4, "instellingen", "instellingen", 10, None, "b75a000000000010", "b75a000000000011"),
    (71, Z7, "laadpaal", "laadpaal", 5, LP_STATUS, "b7a0000000000005", "b7a0000000000001"),
    (72, Z7, "laadpaal", "laadpaal", 5, LP_BEDIENING, "b7a0000000000005", "b7a0000000000002"),
    (73, Z7, "laadpaal", "laadpaal", 5, LP_TIMER, "b7a0000000000005", "b7a0000000000003"),
    (74, Z7, "laadpaal", "laadpaal", 5, LP_SLIM, "b7a0000000000005", "b7a0000000000015"),
    (31, Z3, "statistieken", "statistieken", 5, None, "b3a0000000000006", "b3a0000000000001"),
    (81, Z8, "jkbms", "jkbms", 5, None, "b8a0000000000006", "b8a0000000000007"),
]
TIKKEN = ["b8b4eefe91f76a4a", "a7c1e5f90b3d2214", "a7c1e5f90b3d2323", "b7a000000000000c", "b7a0000000000013", "b8a0000000000005", "b3a0000000000005", "b61a000000000002"]
TEMPO = [(51, "analyse", "3a7e1c9d5f2b6048", "9b4d2f6a8c1e3057"), (52, "ress", "ecab2433b0588c64", "9c40d12cc238eb61")]
TIK = {"p": "_msgid", "v": "tik", "vt": "str"}


def poort(pagina, rij, std, velden):
    return (lees("poort.js").replace("__PAGINA__", pagina).replace("__RIJ__", rij).replace("__STD__", str(std))
            .replace("__VELDEN__", json.dumps(velden)))


def fn(nr, z, naam, func, x, y, wires, uit=1):
    return {"id": i(nr), "type": "function", "z": z, "name": naam, "func": func, "outputs": uit, "timeout": 0, "noerr": 0, "initialize": "", "finalize": "", "libs": [], "x": x, "y": y, "wires": wires}


def tmpl(nr, z, naam, bestand, x, y, wires, **k):
    d = {"id": i(nr), "type": "ui-template", "z": z, "group": "", "page": "", "ui": "", "name": naam, "order": 1, "width": 0, "height": 0, "head": "", "format": bestand,
         "storeOutMessages": False, "passthru": False, "resendOnRefresh": True, "templateScope": "local", "className": "", "x": x, "y": y, "wires": wires}
    d.update(k)
    return d


def inject(nr, z, naam, topic, repeat, delay, x, y, wires):
    return {"id": i(nr), "type": "inject", "z": z, "name": naam, "props": [{"p": "topic", "vt": "str"}], "repeat": repeat, "crontab": "", "once": True, "onceDelay": delay, "topic": topic, "x": x, "y": y, "wires": wires}


def main():
    paden = sorted(glob.glob(os.path.join(MAP, "*.json")))
    data = {p: json.load(open(p, encoding="utf-8")) for p in paden}
    N = {n["id"]: n for l in data.values() for n in l}
    eigen = lambda x: str(x).startswith("b68a")
    # Eigen nodes eruit; bedrading die naar een poort of tempo wees weer naar de eerste bestemming
    door = {i(nr): naar for nr, *_, naar in POORTEN + TEMPO}
    for p in paden:
        for n in data[p]:
            if not eigen(n["id"]) and "wires" in n:
                n["wires"] = [[door.get(w, w) for w in o if w in door or not eigen(w)] for o in n["wires"]]
        data[p] = [n for n in data[p] if not eigen(n["id"])]
    per = {}
    for p in paden:
        for n in data[p]:
            if n["type"] == "tab":
                per[n["id"]] = data[p]
    nieuw = []

    # 5.0: open pagina's bijhouden
    y5 = max(n.get("y", 0) + n.get("h", 0) for n in per[Z5] if not str(n["id"]).startswith("b69")) + 80
    nieuw += [
        {"id": i(1), "type": "ui-event", "z": Z5, "ui": "db2_base_config", "name": "Open pagina gemeld", "x": 160, "y": y5, "wires": [[i(4)]]},
        {"id": i(2), "type": "ui-control", "z": Z5, "name": "Scherm verbonden of weg", "ui": "db2_base_config", "events": "connect", "x": 170, "y": y5 + 40, "wires": [[i(4)]]},
        dict(inject(3, Z5, "Elke 5 s", "klop", "5", "5", 130, y5 + 80, [[i(4)]])),
        dict(inject(6, Z5, "Start", "start", "", "1", 120, y5 + 120, [[i(4)]])),
        fn(4, Z5, "Open pagina's bijhouden", lees("open.js"), 420, y5 + 40, [[LINKUIT], [i(7)]], 2),
        {"id": LINKUIT, "type": "link out", "z": Z5, "name": "Naar de poorten (8. Verversen)", "mode": "link", "links": list(LINKS.values()) + [LINK9], "x": 625, "y": y5 + 20, "wires": []},
        tmpl(7, Z5, "Meld de open pagina", lees("meld.vue").replace("__EVENT__", i(1)), 700, y5 + 60, [[]], ui="db2_base_config", templateScope="widget:ui", resendOnRefresh=False, order=8),
    ]
    # 4.0: tempo en kolom 8
    for nr, rij, van, naar in TEMPO:
        inj = N[van]
        inj["repeat"] = "5"; inj["name"] = inj["name"].replace("15 sec", "5 sec (tempo)")
        inj["wires"] = [[i(nr)]]
        nieuw.append(fn(nr, Z4, "Tempo " + ("Accu-analyse" if rij == "analyse" else "RESS-grafiek"), lees("tempo.js").replace("__RIJ__", rij), inj["x"] + 60, inj["y"] + 40, [[naar]]))
    y4 = max(n.get("y", 0) + n.get("h", 0) for n in per[Z4] if not str(n["id"]).startswith("b69")) + 80
    nieuw += [
        {"id": i(64), "type": "ui-group", "name": "8. Verversen", "page": "db2_page_instellingen", "width": "3", "height": "1", "order": 8, "showTitle": True, "className": "", "visible": "true", "disabled": "false"},
        fn(60, Z4, "Verwerk Verversen", lees("kolom.js"), 460, y4, [[KOLOM], ["a7c1e5f90b3d2324"], ["a7c1e5f90b3d2305"]], 3),
        tmpl(61, Z4, "Instellingen: 8. Verversen", lees("kolom.vue"), 800, y4 - 20, [[i(60)]], group=i(64), storeOutMessages=True),
    ]
    for vul in ("a7c1e5f90b3d2322", "a7c1e5f90b3d2323"):
        N[vul]["wires"][0] = [w for w in N[vul]["wires"][0]] + [i(60)]
    for n in nieuw:
        N[n["id"]] = n

    # poorten
    per_tab = {}
    for nr, z, pagina, rij, std, velden, van, naar in POORTEN:
        ok = 0
        for o in N[van]["wires"]:
            for k, w in enumerate(o):
                if w == naar:
                    o[k] = i(nr); ok += 1
        assert ok == 1, (van, naar, ok)
        d = N[naar]
        nieuw.append(fn(nr, z, "Poort: " + d["name"], poort(pagina, rij, std, velden), d["x"] - 40, d["y"] - 20, [[naar]]))
        per_tab.setdefault(z, []).append(i(nr))
    for z, id in LINKS.items():
        nieuw.append({"id": id, "type": "link in", "z": z, "name": "Van Flow 5.0 (8. Verversen)", "links": [LINKUIT], "x": 55, "y": (y4 + 90) if z == Z4 else 30, "wires": [per_tab[z]]})
    # vooraf laden (build 70): alle templates op een pagina, met de pagina erbij
    alles = {n["id"]: n for p in paden for n in data[p] if not eigen(n["id"])}
    alles.update({n["id"]: n for n in nieuw})
    paginas = {n["id"]: n["path"].strip("/") for n in alles.values() if n["type"] == "ui-page"}
    groep = {n["id"]: paginas.get(n["page"]) for n in alles.values() if n["type"] == "ui-group"}
    widgets = sorted([groep[n["group"]], n["id"]] for n in alles.values() if n["type"] == "ui-template" and groep.get(n.get("group")))
    meld = next(n for n in nieuw if n["id"] == i(7))
    assert meld["format"].count("__WIDGETS__") == 2 and len(widgets) > 10
    meld["format"] = meld["format"].replace("__WIDGETS__", json.dumps(widgets))
    # tikken: berichten van de klok herkenbaar maken (een functie geeft _msgid door)
    for t in TIKKEN:
        pr = N[t]["props"]
        N[t]["props"] = [x for x in pr if x["p"] != "_msgid"] + [TIK]
    for n in nieuw:
        per[n.get("z") or Z4].append(n)
    # rol Gebruiker: kolom 8 alleen voor beheerders
    k1 = N["0ac00000000000k1"]
    if KOLOM not in k1["func"]:
        assert k1["func"].count('"a7c1e5f90b3d2320",') == 1
        k1["func"] = k1["func"].replace('"a7c1e5f90b3d2320",', '"a7c1e5f90b3d2320", "%s",' % KOLOM)
    # bewaren en herstellen in 2.0
    b, h = N["37556318669f1f61"], N["84e2e7c031cfa4dd"]
    if "verversen:" not in b["func"]:
        a = '    stat_instellingen: global.get("stat_instellingen") || {},\n'; assert b["func"].count(a) == 1
        b["func"] = b["func"].replace(a, a + '    verversen: global.get("verversen") || {},   // Instellingen > 8 (build 68)\n')
    if '"verversen"' not in h["func"]:
        assert h["func"].count('"stat_instellingen"]') == 1
        h["func"] = h["func"].replace('"stat_instellingen"]', '"stat_instellingen", "verversen"]')
    for p in paden:
        ruw = json.dumps(data[p], indent=4, ensure_ascii=False)
        oud = open(p, encoding="utf-8").read()
        open(p, "w", encoding="utf-8").write(ruw + ("\n" if oud.endswith("\n") else ""))
    print(len(nieuw), "nodes voor Verversen")


if __name__ == "__main__":
    main()
