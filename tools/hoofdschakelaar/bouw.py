#!/usr/bin/env python3
"""Hoofdschakelaar RESS en het blokkeren van de bediening (build 69): groep 0.0 op tabblad 0, het scherm op alle pagina's (5.0), een poort vlak voor
elke uitgang en een controle achter elk widget dat iets wijzigt.
Draai ALTIJD ALS LAATSTE, na accugezondheid, verversen en app-koppeling:  python3 tools/hoofdschakelaar/bouw.py   (en daarna tools/alle-flows.py)
Opnieuw draaien mag: eigen nodes (id b69...) worden vervangen. Controle: node tools/hoofdschakelaar/test.js"""
import glob, hashlib, json, os, sys

HIER = os.path.dirname(os.path.abspath(__file__))
MAP = os.path.join(HIER, "..", "..", "flows", "aangepast")
lees = lambda f: open(os.path.join(HIER, f), encoding="utf-8").read()
i = lambda n: "b69a00000000%04d" % n
Z0, Z5 = "0ac0000000000001", "e25b38af90edb235"
BESTAND = "/data/home/nodered/.node-red/ress_hoofdschakelaar.json"
G0 = i(1)
OMLAAG = 440   # zo veel schuift de bestaande inhoud van tabblad 0 naar beneden (één keer)

# Uitgangen zonder poort, met de reden. Komt er een uitgang bij, dan krijgt die vanzelf een poort.
VRIJ = {"a0e60000000000o1": "berichten naar de app: bij RESS uit stuurt 6.0 zelf alleen nog status, statistieken, accounts, antwoorden en dat er niet gecontroleerd wordt (waarschuwingen)"}
UITGANGEN = ("victron-output-custom", "http request", "mqtt out")
# Widgets die iets wijzigen, met de acties die altijd mogen (kijken, leersessie stoppen)
BEDIENING = {
    **{w: [] for w in ("d4b4868d2eb4e990", "17f40206de368cb6", "5ed9b59c6c41ff23", "23477ca63cf27019", "290ab3821216b507", "ddd3d78730b6cf9c", "0c7777e03a378881",
                       "fc6370136bb6ab57", "289984f20ccb2a26", "4e879b16b665a085", "9c9d6a914c38fbdf", "2a6c8e0f4b1d3957", "4e8b2d6a1f9c7053", "a7c1e5f90b3d2201",
                       "a7c1e5f90b3d2304", "a7c1e5f90b3d2320", "b68a000000000061", "b74c000000000011", "b78b000000000003", "b75a000000000011", "b7a0000000000003", "b7a0000000000015")},
    "b7a0000000000002": ["paginaOpen", "paginaWeg"],
    "b9a0000000000009": ["stop", "grafiek"],
    "b75a000000000022": ["stop"],
    "b70a000000000013": ["stand", "herken", "module"],
}
# Zolang de eerste installatie niet klaar is (build 70) werkt alleen dit widget
INSTALLATIE = ("b70a000000000013",)
# Widgets die niets aan RESS wijzigen
KIJKEN = {"b3a0000000000001": "Statistieken: alleen kijken", "081d29e402eb30bc": "meldt het openen van Instellingen", "c699a41c7d7d1d5b": "meldt dat de formulieren er zijn",
          "b9a0000000000021": "vraag of de leersessie mag stoppen", "adf10dd5393ec239": "taal", "b50a000000000002": "handleiding", "b68a000000000001": "open pagina",
          "b68a000000000002": "scherm verbonden", "b80a000000000004": "Verloop en waarschuwing: alleen kijken"}


def fn(nr, z, naam, func, x, y, wires, uit=1, **k):
    return dict({"id": i(nr), "type": "function", "z": z, "name": naam, "func": func, "outputs": uit, "timeout": 0, "noerr": 0, "initialize": "", "finalize": "", "libs": [], "x": x, "y": y, "wires": wires}, **k)


def inject(nr, z, naam, topic, x, y, naar, repeat="", once=False, na="0.1", **k):
    return dict({"id": i(nr), "type": "inject", "z": z, "name": naam, "props": [{"p": "topic", "vt": "str"}], "repeat": repeat, "crontab": "", "once": once, "onceDelay": na, "topic": topic, "x": x, "y": y, "wires": [naar]}, **k)


def kort(voor, id):
    return voor + hashlib.md5(id.encode()).hexdigest()[:12]


def breedte(n):
    return max(100, 50 + round(len(n.get("name") or "") * 7.2))


def main():
    paden = sorted(glob.glob(os.path.join(MAP, "*.json")))
    data = {p: json.load(open(p, encoding="utf-8")) for p in paden}
    eigen = lambda x: str(x).startswith("b69")
    # Eigen nodes eruit; draden naar een poort weer naar het echte doel
    door = {}
    for l in data.values():
        for n in l:
            if eigen(n["id"]) and n.get("info", "").startswith("voor "):
                door[n["id"]] = n["wires"][0]
    for p in paden:
        for n in data[p]:
            if not eigen(n["id"]) and "wires" in n:
                n["wires"] = [[d for w in o for d in (door.get(w, []) if eigen(w) else [w])] for o in n["wires"]]
            if n["type"] in ("link in", "link out"):
                n["links"] = [x for x in n["links"] if not eigen(x)]
            if n["type"] == "group":
                n["nodes"] = [x for x in n["nodes"] if not eigen(x)]
        data[p] = [n for n in data[p] if not eigen(n["id"])]
    N = {n["id"]: n for l in data.values() for n in l}
    per = {n["id"]: data[p] for p in paden for n in data[p] if n["type"] == "tab"}

    # ---- tabblad 0: bestaande inhoud omlaag, 0.1 heet voortaan naar wat hij doet ----
    g1 = N["0ac00000000000g1"]
    if g1["y"] < OMLAAG:
        for n in per[Z0]:
            if "y" in n: n["y"] += OMLAAG
    g1["name"] = "0.1 Toegang aan of uit (inloggen)"
    kopie = lambda bron, nr, naam, y: dict({k: v for k, v in N[bron].items() if k != "g"}, id=i(nr), z=Z0, g=G0, name=naam, x=1290, y=y, wires=[])
    g = {"g": G0}
    nul = [
        inject(10, Z0, "RESS AAN", "aan", 160, 140, [i(20)], **g),
        inject(11, Z0, "RESS UIT", "uit", 160, 200, [i(20)], **g),
        inject(12, Z0, "Bij start: stand lezen", "bestand", 180, 260, [i(13)], once=True, na="0", **g),
        dict({"id": i(13), "type": "file in", "z": Z0, "name": "ress_hoofdschakelaar.json", "filename": BESTAND, "filenameType": "str", "format": "utf8", "chunk": False, "sendError": True, "encoding": "utf8", "allProps": False, "x": 440, "y": 260, "wires": [[i(20)]]}, **g),
        dict({"id": i(14), "type": "catch", "z": Z0, "name": "Bestand is er nog niet (eerste keer)", "scope": [i(13)], "uncaught": False, "x": 250, "y": 300, "wires": [[]]}, **g),
        fn(20, Z0, "Hoofdschakelaar RESS", lees("schakelaar.js"), 540, 170, [[i(21)], [i(22)], [i(23)], [i(24)]], 4, **g),
        dict({"id": i(21), "type": "file", "z": Z0, "name": "Bewaar ress_hoofdschakelaar.json", "filename": BESTAND, "filenameType": "str", "appendNewline": False, "createDir": True, "overwriteFile": "true", "encoding": "utf8", "x": 870, "y": 120, "wires": [[]]}, **g),
        fn(22, Z0, "Veilig loslaten en controleren", lees("loslaten.js"), 870, 200, [[i(31)], [i(32)], [i(33)], [i(34)], [i(35)], [i(21)]], 6, **g),
        dict({"id": i(23), "type": "link out", "z": Z0, "name": "Naar Flow 1.0 (RESS / Dynamic ESS zoals het was)", "mode": "link", "links": ["acb168d659c34e78"], "x": 755, "y": 260, "wires": []}, **g),
        dict({"id": i(24), "type": "link out", "z": Z0, "name": "Naar Flow 2.0 (Prijzen ophalen)", "mode": "link", "links": ["3588e67d37c4d2fe"], "x": 755, "y": 300, "wires": []}, **g),
        inject(15, Z0, "Elke 15 s", "loslaten", 860, 260, [i(22)], repeat="15", once=True, na="4", **g),
        kopie("203cbcc5d879482a", 16, "Dynamic ESS Mode (Cerbo)", 0) | {"x": 200, "y": 360, "wires": [[i(25)]]},
        fn(25, Z0, "Stand van Dynamic ESS", lees("dess.js"), 550, 360, [], 0, **g),
        inject(17, Z0, "Elke 5 s", "tick", 150, 420, [i(26)], repeat="5", once=True, na="6", **g),
        fn(26, Z0, "Statistieken", lees("statistieken.js"), 510, 420, [], 0, **g),
        kopie("4c62bef0d737bc66", 31, "Loslaten: grid setpoint (W)", 120),
        kopie("b5cf051146050fa2", 32, "Loslaten: Min SoC (%)", 170),
        kopie("a38c0e7b51d2f002", 33, "Loslaten: max laadvermogen (W)", 220),
        kopie("a38c0e7b51d2f004", 34, "Loslaten: max omvormervermogen (W)", 270),
        kopie("a38c0e7b51d2f006", 35, "Loslaten: DVCC max laadstroom (A)", 320),
    ]
    groep = {"id": G0, "type": "group", "z": Z0, "name": "0.0 HOOFDSCHAKELAAR RESS: hele dashboard en alle functies", "style": {"label": True, "stroke": "#d32f2f", "fill": "#ffcdd2", "fill-opacity": "0.3", "color": "#b71c1c"},
             "nodes": [n["id"] for n in nul], "x": 34, "y": 79, "w": 1452, "h": 382}
    per[Z0] += [groep] + nul
    for uit, naar in ((i(23), "acb168d659c34e78"), (i(24), "3588e67d37c4d2fe")):
        N[naar]["links"].append(uit)

    # ---- 5.0: scherm op alle pagina's ----
    y5 = max(n.get("y", 0) + n.get("h", 0) for n in per[Z5]) + 80
    per[Z5] += [
        inject(40, Z5, "Elke 5 s", "tick", 130, y5, [i(41)], repeat="5", once=True, na="3"),
        fn(41, Z5, "RESS uit of leersessie: wat zien de pagina's", lees("stand.js"), 410, y5, [[i(42)]]),
        {"id": i(42), "type": "ui-template", "z": Z5, "group": "", "page": "", "ui": "db2_base_config", "name": "RESS staat uit / knoppen dicht bij een leersessie", "order": 9, "width": 0, "height": 0, "head": "", "format": lees("scherm.vue"),
         "storeOutMessages": True, "passthru": False, "resendOnRefresh": True, "templateScope": "widget:ui", "className": "", "x": 780, "y": y5, "wires": [[]]},
    ]

    # ---- poorten voor de uitgangen en achter de widgets ----
    nieuw = {}
    def erbij(bij, id, naam, func, wires, x, info):
        assert id not in nieuw, id
        n = {"id": id, "type": "function", "z": bij["z"], "name": naam, "func": func, "outputs": 1, "timeout": 0, "noerr": 0, "initialize": "", "finalize": "", "libs": [], "x": round(x), "y": bij["y"], "wires": [wires], "l": False, "info": "voor " + info}
        nieuw[id] = n
        per[bij["z"]].append(n)
        if bij.get("g"): n["g"] = bij["g"]; N[bij["g"]]["nodes"].append(id)
    aantal = [0, 0]
    alle = [n for l in data.values() for n in l if not eigen(n["id"])]
    for n in alle:
        if n["type"] in UITGANGEN and n["id"] not in VRIJ:
            id = kort("b69b", n["id"])
            for v in alle:
                if "wires" in v: v["wires"] = [[id if w == n["id"] else w for w in o] for o in v["wires"]]
            erbij(n, id, "Hoofdschakelaar", lees("poort.js").replace("__NAAM__", json.dumps(n.get("name") or "", ensure_ascii=False) if n["type"] != "http request" else "null"), [n["id"]], n["x"] - breedte(n) / 2 - 30, "uitgang")
            aantal[0] += 1
    for w, kijk in BEDIENING.items():
        n = N[w]
        id = kort("b69c", w)
        erbij(n, id, "Mag dit nu?", lees("bediening.js").replace("__KIJK__", json.dumps(kijk)).replace("__INST__", "true" if w in INSTALLATIE else "false").replace("__NAAM__", json.dumps(n.get("name") or "", ensure_ascii=False)), n["wires"][0], n["x"] + breedte(n) / 2 + 30, "widget")
        n["wires"] = [[id]]
        aantal[1] += 1
    for n in alle:
        if n["type"].startswith("ui-") and any(n.get("wires", [])) and n["id"] not in BEDIENING and n["id"] not in KIJKEN and n["id"] != i(42):
            sys.exit(f"Nieuw widget {n['id']} ({n.get('name')}): zet het in BEDIENING of KIJKEN")
    for p in paden:
        oud = open(p, encoding="utf-8").read()
        open(p, "w", encoding="utf-8").write(json.dumps(data[p], indent=4, ensure_ascii=False) + ("\n" if oud.endswith("\n") else ""))
    print(f"Hoofdschakelaar: groep 0.0, {aantal[0]} uitgangen en {aantal[1]} widgets met een controle")


if __name__ == "__main__":
    main()
