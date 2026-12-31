#!/usr/bin/env python3
"""Controleert de installatie-instructies: INSTALL.md (Engels, hoofdversie) en INSTALL.nl/de/fr/es.md.

Werk bij elke toevoeging of aanpassing in het dashboard ook deze bestanden bij: eerst INSTALL.nl.md, daarna dezelfde wijziging in
de andere vier, met de schermwoorden uit de vertaaltabel van 5.0. tools/alle-flows.py zet het buildnummer goed en draait deze controle.

  python3 tools/installatie.py     fouten en code 1 als een taal ontbreekt, anders is opgebouwd of een link niet klopt
"""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TALEN = ["", ".nl", ".de", ".fr", ".es"]
fouten = []


def lees(naam):
    with open(os.path.join(ROOT, naam), encoding="utf-8") as f:
        return f.read()


def zonder_code(tekst):
    return re.sub(r"^ *```.*?^ *```", "", tekst, flags=re.S | re.M)


def ankers(tekst):
    """De ankers die GitHub van de koppen maakt."""
    uit = set()
    for kop in re.findall(r"^#+ (.+)$", zonder_code(tekst), re.M):
        kop = re.sub(r"<!--.*?-->|[*`]", "", kop).strip().lower()
        uit.add(re.sub(r"[^\w\- ]", "", kop).replace(" ", "-"))
    return uit


def opbouw(tekst):
    """Per hoofdstuk: aantal stappen, opsommingen, tabelregels en stukjes code. Moet in elke taal gelijk zijn."""
    delen = re.split(r"^## ", tekst, flags=re.M)
    return [{"stappen": len(re.findall(r"^\d+\. ", d, re.M)), "punten": len(re.findall(r"^- ", d, re.M)),
             "tabelregels": len(re.findall(r"^\|", d, re.M)), "code": d.count("```"), "links": len(re.findall(r"\]\(", d))} for d in delen]


basis = None
for taal in TALEN:
    naam = f"INSTALL{taal}.md"
    if not os.path.exists(os.path.join(ROOT, naam)):
        fouten.append(f"{naam} ontbreekt")
        continue
    tekst = lees(naam)
    if not re.search(r"<!--build-->\d+<!--/build-->", tekst):
        fouten.append(f"{naam}: geen buildnummer tussen <!--build--> en <!--/build-->")
    o = opbouw(tekst)
    if basis is None:
        basis = o
    elif len(o) != len(basis):
        fouten.append(f"{naam}: {len(o) - 1} hoofdstukken, INSTALL.md heeft er {len(basis) - 1}")
    else:
        for i, (a, b) in enumerate(zip(o, basis)):
            for k in a:
                if a[k] != b[k]:
                    fouten.append(f"{naam}, hoofdstuk {i}: {a[k]} {k}, INSTALL.md heeft er {b[k]}")
    for doel in re.findall(r"\]\(([^)]+)\)", tekst):
        if doel.startswith("http"):
            continue
        bestand, _, anker = doel.partition("#")
        pad = os.path.join(ROOT, bestand or naam)
        if not os.path.exists(pad):
            fouten.append(f"{naam}: link naar {doel}, dat bestand is er niet")
        elif anker and anker not in ankers(lees(bestand or naam)):
            fouten.append(f"{naam}: link naar {doel}, die kop is er niet")

if fouten:
    sys.exit("Installatie-instructies kloppen niet:\n- " + "\n- ".join(fouten))
print("Installatie-instructies: 5 talen, opbouw en links kloppen")
