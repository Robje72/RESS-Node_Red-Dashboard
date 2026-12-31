#!/usr/bin/env python3
"""Logboek op de SD-kaart (build 74): twee nodes op tabblad 3.0 die elke 5 s veranderingen aan de toegangsmodule (1.2.9) geven.
  python3 tools/logboek/bouw.py   (na tools/opslag/bouw.py). Wat er in het logboek komt: logboek.js; schrijven, inpakken en lezen: cerbo/ress-toegang.js.
Opnieuw draaien mag: eigen nodes (id b74d...) worden vervangen. Proeven: node tools/logboek/test.js"""
import glob, json, os, sys

HIER = os.path.dirname(os.path.abspath(__file__))
PAD = glob.glob(os.path.join(HIER, "..", "..", "flows", "aangepast", "3.0*.json"))[0]
Z = "b3a0000000000000"
i = lambda n: "b74d00000000%04d" % n


def main():
    tekst = open(PAD, encoding="utf-8").read()
    nodes = [n for n in json.loads(tekst) if not n["id"].startswith("b74d")]
    # Bij een Deploy of herstart van Node-RED: wat nog in het geheugen wacht meteen wegschrijven
    slot = 'const O = (global.get("ressToegang") || {}).opslag;\nif (O && typeof O.logNu === "function") O.logNu();'
    # Namen van de instellingen zoals ze op het scherm staan, uit de formulieren van 4.0
    sys.path.insert(0, os.path.dirname(HIER)); import handleiding
    alle, opbouw = handleiding.flows(), json.load(open(os.path.join(handleiding.MAP, "opbouw.json"), encoding="utf-8"))
    namen = {k: v.strip(" *") for k, v in handleiding.veldnamen(opbouw, alle).items() if "." not in k and ":" not in k}
    namen.update({"balansAan": "Wekelijks vol laden", "balansDag": "Voorkeursdag", "balansMaxDagen": "Uiterlijk na (dagen sinds de laatste keer vol)", "logJaren": "Bewaren op de SD-kaart", "terugMaanden": "Bewaren op de Cerbo", "maxMB": "Maximale opslag", "bron": "Bron statistieken"})
    func = open(os.path.join(HIER, "logboek.js"), encoding="utf-8").read(); assert func.count("/*__NAMEN__*/{}") == 1
    func = func.replace("/*__NAMEN__*/{}", json.dumps(namen, ensure_ascii=False))
    nodes += [
        {"id": i(1), "type": "inject", "z": Z, "name": "Elke 5 s", "props": [{"p": "topic", "vt": "str"}], "repeat": "5", "crontab": "", "once": True, "onceDelay": "20", "topic": "log", "x": 140, "y": 760, "wires": [[i(2)]]},
        {"id": i(2), "type": "function", "z": Z, "name": "Logboek op de SD-kaart", "func": func, "outputs": 1, "timeout": 0, "noerr": 0, "initialize": "", "finalize": slot, "libs": [], "x": 440, "y": 760, "wires": [[]]},
    ]
    open(PAD, "w", encoding="utf-8").write(json.dumps(nodes, indent=4, ensure_ascii=False) + ("\n" if tekst.endswith("\n") else ""))
    # Venster Logboek in Instellingen > 7. Gegevens (4.0)
    pad4 = glob.glob(os.path.join(HIER, "..", "..", "flows", "aangepast", "4.0*.json"))[0]
    tekst = open(pad4, encoding="utf-8").read(); nodes = json.loads(tekst)
    n = next(x for x in nodes if x["id"] == "a7c1e5f90b3d2320"); a, b = "<!-- logboek: begin -->", "<!-- logboek: einde -->"
    f = n["format"]; assert f.count(a) == f.count(b) == 1
    n["format"] = f[:f.index(a)] + a + "\n" + open(os.path.join(HIER, "venster.vue"), encoding="utf-8").read() + "    " + f[f.index(b):]
    open(pad4, "w", encoding="utf-8").write(json.dumps(nodes, indent=4, ensure_ascii=False) + ("\n" if tekst.endswith("\n") else ""))
    print("Logboek: 2 nodes in 3.0")


if __name__ == "__main__":
    main()
