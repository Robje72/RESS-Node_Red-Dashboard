#!/usr/bin/env python3
"""Voegt alle tabbladen uit flows/aangepast/ samen tot één importbestand:
flows/RESS-Node_Red-Dashboard_VERSIE_buildN_JJJJ-MM-DD_UUMM.json (versienaam, buildnummer, datum en tijdstip van bouwen, Nederlandse tijd).
Tot en met build 77 heette dat bestand alle-flows_buildN_JJJJ-MM-DD_UUMM.json (Robert, 31-12-2026).

Draai dit na elke wijziging aan een flow:  python3 tools/alle-flows.py
- Is de inhoud gelijk aan het nieuwste bestaande bestand, dan blijft dat bestand staan (geen nieuwe naam).
- Anders komt er een nieuw bestand met de huidige datum en tijd, en worden oudere alle-flows-bestanden
  in flows/ verwijderd (de geschiedenis staat in git).
Bij elk nieuw bestand gaat het buildnummer één omhoog. Het staat in het zijmenu van het dashboard
(onder de taalkeuze, tabblad 5.0) als "Versienaam · Build N · Release dd-mm-jjjj" (de versienaam staat in tools/versie.txt) met "RoboSoftNL 2026 ©", net als in de app.
De README staat in vijf talen: README.md (Engels, hoofdversie), README.nl.md, README.de.md, README.fr.md en README.es.md.
Bij een nieuwe build zet het script in elk van die bestanden het buildnummer tussen <!--build--> en <!--/build--> goed;
de inhoud bijwerken blijft handwerk (eerst Nederlands, dan de vertalingen).
Hetzelfde geldt voor de installatie-instructies INSTALL.md (Engels, hoofdversie) en INSTALL.nl/de/fr/es.md; tools/installatie.py controleert die.
Vanaf build 78 schikt het script de groepen en losse nodes per tabblad dicht bij elkaar (tools/indeling.py) en weigert het een build met iets buiten het werkblad.
Met --controle geeft het een foutcode als het nieuwste bestand niet meer klopt of een README niet het buildnummer heeft.
Het pad van het actuele bestand staat op de laatste regel van de uitvoer.
"""
import glob, json, os, re, subprocess, sys
from datetime import datetime
from zoneinfo import ZoneInfo

import indeling

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BRON = os.path.join(ROOT, "flows", "aangepast")
MAP = os.path.join(ROOT, "flows")

BUILD_NODE = "adf10dd5393ec239"  # Taal-Dropdown in Zijmenu (5.0)
# Versienaam, in elke taal gelijk (Robert, 31-12-2026). Een nieuwe versie zet Robert; het buildnummer telt gewoon door
VERSIE = open(os.path.join(ROOT, "tools", "versie.txt"), encoding="utf-8").read().strip()
BESTAND = "RESS-Node_Red-Dashboard"
VERSIE_NAAM = re.sub(r"\s+", "-", VERSIE)   # in bestandsnamen
NAAM_RE = re.compile(r"^(?:RESS-Node_Red-Dashboard|alle-flows)_(?:.*_)?build(\d+)_")   # ook de oude naam
flowbestanden = lambda: glob.glob(os.path.join(MAP, BESTAND + "_*.json")) + glob.glob(os.path.join(MAP, "alle-flows*.json"))
BUILD_RE = re.compile(r'build: "(?:[^"]* · )?Build (\d+)[^"]*", // ESS_BUILD')
FUNC_BUILD_RE = re.compile(r'const ESS_BUILD = "[^"]*"; // ESS_BUILD')


def samenvoegen():
    alle, ids = [], {}
    for pad in sorted(glob.glob(os.path.join(BRON, "*.json"))):
        with open(pad, encoding="utf-8") as f:
            for n in json.load(f):
                if n["id"] in ids:
                    sys.exit(f"Dubbel node-id {n['id']} in {os.path.basename(pad)} en {ids[n['id']]}")
                ids[n["id"]] = os.path.basename(pad)
                alle.append(n)

    # Indeling in de editor: groepen dicht onder elkaar en alles op het werkblad (tools/indeling.py, build 78)
    oud, alle = alle, indeling.schik(alle)
    fout = indeling.controle(alle, oud)
    if fout:
        sys.exit("Indeling van de flows klopt niet:\n" + "\n".join(fout[:20]))

    tabs = sorted((n for n in alle if n["type"] == "tab"), key=lambda t: t.get("label", ""))
    inhoud = json.dumps(tabs + [n for n in alle if n["type"] != "tab"], indent=4, ensure_ascii=False)

    return alle, tabs, inhoud


def verhoog_build():
    """Zet het buildnummer in de bron van tabblad 5.0 één hoger, met datum en tijd van bouwen.
    Vanaf build 64 ook de regel `const ESS_BUILD = "Build N · Release D"; // ESS_BUILD` in functies (tabblad 0, voor het inlogscherm)."""
    nr = datum = None
    for pad in glob.glob(os.path.join(BRON, "*.json")):
        with open(pad, encoding="utf-8") as f:
            nodes = json.load(f)
        for n in nodes:
            if n.get("id") == BUILD_NODE:
                m = BUILD_RE.search(n["format"])
                if not m:
                    return None
                nr = int(m.group(1)) + 1
                datum = datetime.now(ZoneInfo("Europe/Amsterdam")).strftime("%d-%m-%Y")
                n["format"] = BUILD_RE.sub(f'build: "{VERSIE} · Build {nr} · Release {datum}", // ESS_BUILD', n["format"])
                with open(pad, "w", encoding="utf-8") as f:
                    json.dump(nodes, f, indent=4, ensure_ascii=False)
    if nr is None:
        return None
    for pad in glob.glob(os.path.join(BRON, "*.json")):
        with open(pad, encoding="utf-8") as f:
            nodes = json.load(f)
        gewijzigd = False
        for n in nodes:
            if n.get("type") == "function" and FUNC_BUILD_RE.search(n.get("func", "")):
                n["func"] = FUNC_BUILD_RE.sub(f'const ESS_BUILD = "{VERSIE} · Build {nr} · Release {datum}"; // ESS_BUILD', n["func"])
                gewijzigd = True
        if gewijzigd:
            with open(pad, "w", encoding="utf-8") as f:
                json.dump(nodes, f, indent=4, ensure_ascii=False)
    return nr


# Handleiding (5.0): teksten, vertalingen en aangewezen plekken moeten kloppen voordat er gebouwd wordt
if subprocess.run([sys.executable, os.path.join(ROOT, "tools", "handleiding.py"), "--controle"], stdout=subprocess.DEVNULL).returncode:
    sys.exit(1)

# Installatie-instructies: vijf talen, gelijk opgebouwd en met kloppende links
if subprocess.run([sys.executable, os.path.join(ROOT, "tools", "installatie.py")], stdout=subprocess.DEVNULL).returncode:
    sys.exit(1)

alle, tabs, inhoud = samenvoegen()

bestaand = flowbestanden()
VERSIE_RE = re.compile(r"<!--versie-->[^<]*<!--/versie-->")
README_RE = re.compile(r"<!--build-->\d+<!--/build-->")
DEMO_RE = re.compile(r"demo/ress-dashboard-demo(?:_[^\s`)]*?build\d+_[\d_-]+)?\.html")   # de link naar de demo krijgt de naam van deze build (build 77)
demo_naam = lambda pad: "demo/" + os.path.basename(pad).replace(BESTAND, "ress-dashboard-demo", 1).replace(".json", ".html")


def readme_paden():
    """README.md, INSTALL.md en hun vertalingen (<naam>.<taal>.md) in de hoofdmap."""
    return sorted(p for p in glob.glob(os.path.join(ROOT, "*.md")) if re.fullmatch(r"(README|INSTALL)(\.[a-z]{2})?\.md", os.path.basename(p)))


def readme_bijwerken(build, doel):
    """Buildnummer in alle README's en installatie-instructies bijwerken (tussen <!--build--> en <!--/build-->)."""
    for pad in readme_paden():
        with open(pad, encoding="utf-8") as f:
            tekst = f.read()
        nieuw = README_RE.sub(f"<!--build-->{build}<!--/build-->", tekst)
        nieuw = VERSIE_RE.sub(f"<!--versie-->{VERSIE}<!--/versie-->", nieuw)
        nieuw = DEMO_RE.sub(demo_naam(doel), nieuw)
        if nieuw != tekst:
            with open(pad, "w", encoding="utf-8") as f:
                f.write(nieuw)
            print("Buildnummer: " + os.path.basename(pad))


def _volgorde(pad):
    # Nieuwste = hoogste buildnummer; bestanden zonder buildnummer (ouder formaat) tellen als 0.
    m = NAAM_RE.search(os.path.basename(pad))
    return (int(m.group(1)) if m else 0, os.path.basename(pad))


nieuwste = sorted(flowbestanden(), key=_volgorde)[-1:]
gelijk = False
if nieuwste:
    with open(nieuwste[0], encoding="utf-8") as f:
        gelijk = f.read() == inhoud

if "--controle" in sys.argv:
    if not gelijk:
        sys.exit("Het bestand met alle flows is verouderd: draai python3 tools/alle-flows.py")
    m = NAAM_RE.search(os.path.basename(nieuwste[0]))
    if m:
        fout = [os.path.basename(p) for p in readme_paden() if f"<!--build-->{m.group(1)}<!--/build-->" not in open(p, encoding="utf-8").read()]
        if fout or not readme_paden():
            sys.exit("README zonder buildnummer " + m.group(1) + ": " + (", ".join(fout) or "geen README gevonden"))
    fout = [os.path.basename(p) for p in readme_paden() if set(DEMO_RE.findall(open(p, encoding="utf-8").read())) != {demo_naam(nieuwste[0])}]
    if fout:
        sys.exit("Link naar de demo klopt niet in " + ", ".join(fout))
    print("Actueel: " + os.path.relpath(nieuwste[0], ROOT))
    sys.exit(0)

if gelijk:
    doel = nieuwste[0]
    print("Ongewijzigd, bestand blijft staan.")
    m = NAAM_RE.search(os.path.basename(doel))
    if m:
        readme_bijwerken(int(m.group(1)), doel)
else:
    build = verhoog_build()
    alle, tabs, inhoud = samenvoegen()
    stempel = datetime.now(ZoneInfo("Europe/Amsterdam")).strftime("%Y-%m-%d_%H%M")
    doel = os.path.join(MAP, f"{BESTAND}_{VERSIE_NAAM}_build{build}_{stempel}.json" if build else f"{BESTAND}_{stempel}.json")
    with open(doel, "w", encoding="utf-8") as f:
        f.write(inhoud)
    for oud in bestaand:
        if os.path.abspath(oud) != os.path.abspath(doel):
            os.remove(oud)
    print(f"{len(alle)} nodes, tabbladen: " + ", ".join(t.get("label", "") for t in tabs))
    if build:
        print(f"Build {build}")
        readme_bijwerken(build, doel)
print(os.path.relpath(doel, ROOT))
