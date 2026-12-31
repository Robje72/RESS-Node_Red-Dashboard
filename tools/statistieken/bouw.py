#!/usr/bin/env python3
"""Bedragen in Statistieken (build 73): zet de rekenregels (kosten.js) in tabblad 3.0 en maakt de nodes die oudere prijzen aanvullen.
  python3 tools/statistieken/bouw.py      (6.0 krijgt dezelfde rekenregels via tools/app-koppeling/bouw.py)
Opnieuw draaien mag: eigen nodes (id b73b...) worden vervangen. Proeven: node tools/statistieken/test.js"""
import glob, json, os, re

HIER = os.path.dirname(os.path.abspath(__file__))
PAD = glob.glob(os.path.join(HIER, "..", "..", "flows", "aangepast", "3.0*.json"))[0]
Z, REKEN, SCHRIJF, RESS = "b3a0000000000000", "b3a0000000000002", "b3a0000000000017", "9c40d12cc238eb61"
lees = lambda n: open(os.path.join(HIER, n), encoding="utf-8").read()
i = lambda n: "b73b00000000%04d" % n
# Standaardformules (vanaf 2027 zonder saldering: geen energiebelasting over de teruglevering); gelijk aan 1.0, 2.0, 4.0 en sleutels.js
STANDAARD = {"__INKOOP__": "p*1.21+0.02+0.1065", "__VERKOOP__": "p", "__ZON__": "(p+0.02)*1.10"}


def main():
    tekst = open(PAD, encoding="utf-8").read()
    nodes = json.loads(tekst)
    eigen = {n["id"] for n in nodes if n["id"].startswith("b73b")}
    nodes = [n for n in nodes if n["id"] not in eigen]
    N = {n["id"]: n for n in nodes}
    f, blok = N[REKEN], lees("kosten.js").rstrip("\n") + "\n"
    if "//@KOSTEN@\n" in f["func"]:
        f["func"] = f["func"].replace("//@KOSTEN@\n", blok)
    else:
        oud = re.search(r"// ---- bedragen: begin.*?// ---- bedragen: einde ----\n", f["func"], re.S)
        f["func"] = f["func"][:oud.start()] + blok + f["func"][oud.end():]
    lp = lees("laadpaal.js").rstrip("\n") + "\n"   # build 74: de geplande auto per kwartier
    if "//@LAADPAAL@\n" in f["func"]:
        f["func"] = f["func"].replace("//@LAADPAAL@\n", lp)
    else:
        oud = re.search(r"// ---- laadpaal: begin.*?// ---- laadpaal: einde ----\n", f["func"], re.S)
        f["func"] = f["func"][:oud.start()] + lp + f["func"][oud.end():]
    pad4 = glob.glob(os.path.join(HIER, "..", "..", "flows", "aangepast", "4.0*.json"))[0]   # build 75: dezelfde planning van de auto in de blokbalk van de RESS-pagina
    t4 = open(pad4, encoding="utf-8").read(); n4 = json.loads(t4); r = next(n for n in n4 if n["id"] == RESS)
    r["func"] = r["func"].replace("//@LAADPAAL@\n", lp) if "//@LAADPAAL@\n" in r["func"] else re.sub(r"// ---- laadpaal: begin.*?// ---- laadpaal: einde ----\n", lambda m: lp, r["func"], flags=re.S)
    open(pad4, "w", encoding="utf-8").write(json.dumps(n4, indent=4, ensure_ascii=False) + ("\n" if t4.endswith("\n") else ""))
    code = lees("aanvullen.js")
    for k, v in STANDAARD.items():
        assert code.count(k) == 1, k
        code = code.replace(k, v)
    nodes += [
        {"id": i(1), "type": "inject", "z": Z, "name": "Na de start (4 min)", "props": [{"p": "topic", "vt": "str"}], "repeat": "", "crontab": "", "once": True, "onceDelay": "240", "topic": "kijk", "x": 170, "y": 600, "wires": [[i(3)]]},
        {"id": i(2), "type": "inject", "z": Z, "name": "Elke nacht 03:40", "props": [{"p": "topic", "vt": "str"}], "repeat": "", "crontab": "40 03 * * *", "once": False, "onceDelay": 0.1, "topic": "kijk", "x": 160, "y": 640, "wires": [[i(3)]]},
        {"id": i(3), "type": "function", "z": Z, "name": "Oudere prijzen aanvullen", "func": code, "outputs": 3, "timeout": 0, "noerr": 0, "initialize": "", "finalize": "", "libs": [], "x": 450, "y": 620, "wires": [[i(4)], [SCHRIJF], [i(5)]]},
        {"id": i(4), "type": "http request", "z": Z, "name": "EnergyZero: prijzen van een eerdere dag", "method": "use", "ret": "obj", "paytoqs": "ignore", "url": "", "tls": "", "persist": False, "proxy": "", "insecureHTTPParser": False, "authType": "", "senderr": False, "headers": [], "x": 800, "y": 600, "wires": [[i(3)]]},
        {"id": i(5), "type": "delay", "z": Z, "name": "5 s", "pauseType": "delay", "timeout": "5", "timeoutUnits": "seconds", "rate": "1", "nbRateUnits": "1", "rateUnits": "second", "randomFirst": "1", "randomLast": "5", "randomUnits": "seconds", "drop": False, "allowrate": False, "outputs": 1, "x": 710, "y": 640, "wires": [[i(3)]]},
    ]
    open(PAD, "w", encoding="utf-8").write(json.dumps(nodes, indent=4, ensure_ascii=False) + ("\n" if tekst.endswith("\n") else ""))
    print("Statistieken: bedragen en oudere prijzen")


if __name__ == "__main__":
    main()
