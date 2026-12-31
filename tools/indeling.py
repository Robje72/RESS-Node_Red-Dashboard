"""Indeling van de tabbladen in de Node-RED-editor (build 78): groepen en losse nodes naast en onder elkaar, met overal dezelfde tussenruimte en ruim binnen het werkblad.

De scripts in tools/*/bouw.py zetten nodes op vaste plekken, soms ver onderaan. tools/alle-flows.py roept daarom `schik` aan op het samengevoegde bestand;
de losse bestanden in flows/aangepast/ houden hun eigen posities, zodat die scripts kunnen blijven herhalen. Alleen x en y (en de maat van een groep) veranderen,
nooit een verbinding, id of iets van de werking. `controle` weigert een build met iets buiten het werkblad, overlappende groepen of losse nodes in een groep.
"""
import copy, json

WERKBLAD = 8000          # het werkblad van de editor is 8000 bij 8000
GRENS = 7000             # ruim erbinnen blijven
LINKS, BOVEN, RUIMTE, OPZIJ = 60, 40, 40, 80   # OPZIJ is ruimer: de editor meet namen soms wat breder dan de schatting
BREED = 2100             # blokken staan naast elkaar zolang de rij hierbinnen blijft
GROEP_KOP, RAND = 45, 25


def maat(n):
    """Geschatte breedte en hoogte van een node (de editor meet de tekst zelf)."""
    if n["type"] in ("link in", "link out", "junction") and not n.get("l"):
        return 30, 30
    regels = (n.get("name") or n["type"]).split("\\n")
    return max(100, max(len(r) for r in regels) * 7.5 + 55), max(30, 24 * len(regels) + 6 if len(regels) > 1 else 30, len(n.get("wires", [])) * 15)


def vak(n):
    if n["type"] == "group":
        return n["x"], n["y"], n["x"] + n["w"], n["y"] + n["h"]
    b, h = maat(n)
    return n["x"] - b / 2, n["y"] - h / 2, n["x"] + b / 2, n["y"] + h / 2


def samen(vakken):
    v = list(vakken)
    return min(a[0] for a in v), min(a[1] for a in v), max(a[2] for a in v), max(a[3] for a in v)


def raakt(a, b, marge=0):
    return a[0] < b[2] + marge and b[0] < a[2] + marge and a[1] < b[3] + marge and b[1] < a[3] + marge


def omlaag(v):
    return int(-(-v // 20) * 20)


def tabblad(alle, z):
    leden = [n for n in alle if n.get("z") == z and "x" in n and "y" in n]
    groepen = {n["id"]: n for n in leden if n["type"] == "group"}
    return leden, groepen


def inhoud_van(g, leden):
    direct = [n for n in leden if n.get("g") == g["id"]]
    return direct + [m for d in direct if d["type"] == "group" for m in inhoud_van(d, leden)]


def uit_elkaar(nodes):
    """Losse nodes die over elkaar liggen, schuiven omlaag tot ze vrij liggen; te grote gaten in de hoogte gaan dicht."""
    nodes.sort(key=lambda n: (n["y"], n["x"]))
    schuif = 0
    oud = [n["y"] for n in nodes]
    for i, n in enumerate(nodes):
        if i and oud[i] - oud[i - 1] > 80:
            schuif += oud[i] - oud[i - 1] - 80
        n["y"] = oud[i] - schuif
    for i, n in enumerate(nodes):
        while any(raakt(vak(n), vak(m), 4) for m in nodes[:i]):
            n["y"] += 20


def blokken(leden, groepen):
    """Elk hoofdblok: een groep met alles erin, of een rij losse nodes die in de hoogte bij elkaar horen."""
    uit = []
    for g in groepen.values():
        if g.get("g") in groepen:
            continue
        binnen = inhoud_van(g, leden)
        if binnen:
            a = samen(vak(n) for n in binnen)
            x0, y0, x1, y1 = a[0] - RAND, a[1] - GROEP_KOP, max(a[2] + RAND, a[0] - RAND + len(g.get("name", "")) * 8 + 20), a[3] + RAND   # past om de inhoud en de titel
            g.update(x=x0, y=y0, w=x1 - x0, h=y1 - y0)
        uit.append(([g] + binnen, True))
    los = sorted((n for n in leden if n["type"] != "group" and n.get("g") not in groepen), key=lambda n: n["y"])
    rij = []
    for n in los:
        if rij and n["y"] - rij[-1]["y"] > 100:
            uit.append((rij, False)); rij = []
        rij.append(n)
    if rij:
        uit.append((rij, False))
    return uit


def schik(alle):
    """Geeft een kopie van alle nodes met de nieuwe plekken."""
    alle = copy.deepcopy(alle)
    for z in [n["id"] for n in alle if n["type"] == "tab"]:
        leden, groepen = tabblad(alle, z)
        lijst = []
        for b, groep in blokken(leden, groepen):
            begin = min(vak(n)[1] for n in b)
            if not groep:
                uit_elkaar(b)
            lijst.append((begin, min(vak(n)[0] for n in b), b))
        x, y, onder = LINKS, BOVEN, BOVEN
        for _, _, b in sorted(lijst, key=lambda t: t[:2]):
            v = samen(vak(n) for n in b)
            if x > LINKS and x + v[2] - v[0] > BREED:
                x, y = LINKS, omlaag(onder + RUIMTE)
            dx, dy = round(x - v[0]), round(y - v[1])
            for n in b:
                n["x"], n["y"] = round(n["x"] + dx), round(n["y"] + dy)
                if n["type"] == "group":
                    n["w"], n["h"] = round(n["w"]), round(n["h"])
            x, onder = omlaag(v[2] + dx + OPZIJ), max(onder, v[3] + dy)
    return alle


def controle(alle, oud=None):
    """Lijst met fouten; leeg is goed. Met `oud` erbij ook: niets anders gewijzigd dan de plek."""
    fout = []
    for t in (n for n in alle if n["type"] == "tab"):
        leden, groepen = tabblad(alle, t["id"])
        naam = lambda n: f"{t.get('label', '')}: {n.get('name') or n['type']} ({n['id']})"
        for n in leden:
            v = vak(n)
            if v[0] < 0 or v[1] < 0 or v[2] > GRENS or v[3] > GRENS:
                fout.append("buiten het werkblad: " + naam(n))
        hoofd = [g for g in groepen.values() if g.get("g") not in groepen]
        for i, a in enumerate(hoofd):
            fout += ["overlappende groepen: " + naam(a) + " en " + naam(b) for b in hoofd[i + 1:] if raakt(vak(a), vak(b))]
            for n in leden:
                if n["type"] != "group" and n.get("g") not in groepen and raakt(vak(a), vak(n)):
                    fout.append("losse node over een groep: " + naam(n))
            for n in inhoud_van(a, leden):
                v, w = vak(a), vak(n)
                if w[0] < v[0] - 1 or w[1] < v[1] - 1 or w[2] > v[2] + 1 or w[3] > v[3] + 1:
                    fout.append("steekt uit de groep: " + naam(n))
    if oud is not None:
        kaal = lambda l: [{k: w for k, w in n.items() if not ("z" in n and (k in "xy" or n["type"] == "group" and k in "wh"))} for n in l]
        if json.dumps(kaal(alle)) != json.dumps(kaal(oud)):
            fout.append("er is meer gewijzigd dan de plek")
    return fout
