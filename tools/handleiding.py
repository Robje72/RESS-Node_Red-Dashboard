#!/usr/bin/env python3
"""Handleiding in het dashboard: zet de teksten uit handleiding/ in tabblad 5.0.

  python3 tools/handleiding.py             nodes in 5.0 bijwerken (daarna, op opdracht van Robert, tools/alle-flows.py)
  python3 tools/handleiding.py --vertaald  zelfde, en vastleggen dat alle vertalingen bij de huidige Nederlandse tekst horen
  python3 tools/handleiding.py --controle  alleen controleren (doet tools/alle-flows.py ook)

handleiding/opbouw.json   zonder taal: pagina's met de plek op het scherm, veldgrenzen, stappenplannen, meldingen, toetsen, namen van losse velden
handleiding/<taal>.txt    sleutel | titel | tekst; alinea's gescheiden door ' // ', vet met **. Nederlands is de bron.
handleiding/paneel.vue    het paneel (ui-template b50a000000000002)
handleiding/vertaald.json per tekst een kenmerk van het Nederlands waar de vertalingen bij horen
"""
import glob, hashlib, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAP = os.path.join(ROOT, "handleiding")
FLOW = os.path.join(ROOT, "flows", "aangepast", "5.0 Dashboard Taal en Vertaling.json")
TALEN = ["nl", "en", "de", "fr", "es"]
TAB, PANEEL, FUNCTIE, TAALPAKKET = "e25b38af90edb235", "b50a000000000002", "b50a000000000003", "633108476cf52e8b"
VERBORGEN = {"laadDoelZonderOntladenPct"}  # veld dat in 4.0 verborgen is


def lees(taal):
    uit = {}
    with open(os.path.join(MAP, taal + ".txt"), encoding="utf-8") as f:
        for nr, regel in enumerate(f, 1):
            if not regel.strip():
                continue
            d = [x.strip() for x in regel.rstrip("\n").split(" | ")]
            if len(d) < 2 or d[0] in uit:
                sys.exit(f"handleiding/{taal}.txt regel {nr}: geen 'sleutel | tekst' of dubbele sleutel")
            if d[0].startswith("v."):
                uit[d[0]] = {"x": " | ".join(d[1:])}
            else:
                uit[d[0]] = {"t": d[1], **({"x": " | ".join(d[2:])} if len(d) > 2 else {})}
    return uit


def kenmerk(tekst):
    return hashlib.sha1(json.dumps(tekst, ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:8]


def flows():
    nodes = {}
    for pad in glob.glob(os.path.join(ROOT, "flows", "aangepast", "*.json")):
        with open(pad, encoding="utf-8") as f:
            nodes.update((n["id"], n) for n in json.load(f))
    return nodes


def veldnamen(opbouw, nodes):
    """Naam (Nederlands) van elk veld: formulieren uit de flow, losse velden uit opbouw.json."""
    namen = {o["key"]: o["label"] for n in nodes.values() if n["type"] == "ui-form" for o in n["options"] if o["key"] not in VERBORGEN}
    namen.update(opbouw["namen"])
    return namen


def controle(teksten, opbouw, nodes):
    fout = []
    nl = teksten["nl"]
    for t in TALEN[1:]:
        mist, over = sorted(set(nl) - set(teksten[t])), sorted(set(teksten[t]) - set(nl))
        if mist or over:
            fout.append(f"{t}.txt: ontbreekt {mist}, te veel {over}")
        fout += [f"{t}.txt: {k} heeft andere onderdelen dan nl" for k in nl if k in teksten[t] and set(nl[k]) != set(teksten[t][k])]
    # alles wat het paneel opvraagt heeft tekst
    nodig = ["p." + p for p in opbouw["paginas"]] + [f"p.{p}.{d[0]}" for p, l in opbouw["paginas"].items() for d in l]
    nodig += [f"s.{s[0]}" for s in opbouw["stappen"]] + [f"s.{s[0]}.{i + 1}" for s in opbouw["stappen"] for i in range(len(s[1]))]
    nodig += [f"m.{i + 1}" for i in range(len(opbouw["meldingen"]))] + [f"t.{i + 1}" for i in range(len(opbouw["toetsen"]))]
    namen = veldnamen(opbouw, nodes)
    nodig += ["v." + k for k in namen]
    fout += [f"geen tekst voor {k}" for k in nodig if k not in nl]
    fout += [f"tekst {k} wordt nergens gebruikt" for k in nl if not k.startswith("ui.") and k not in nodig]
    fout += [f"veld {k} in opbouw.json bestaat niet" for k in opbouw["velden"] if k not in namen]
    # elke plek op het scherm bestaat
    scherm = "\n".join(n.get("format", "") for i, n in nodes.items() if n["type"] == "ui-template" and i != PANEEL)
    doelen = [d[1] for l in opbouw["paginas"].values() for d in l] + [x[1] for s in opbouw["stappen"] for x in s[1]]
    for doel in doelen:
        for i in re.findall(r"#nrdb-ui-(?:widget|group)-([\w]+)", doel):
            if i not in nodes:
                fout.append(f"doel {doel}: node {i} bestaat niet")
        for u in re.findall(r'data-uitleg="([\w-]+)"', doel):
            if f'data-uitleg="{u}"' not in scherm:
                fout.append(f"doel {doel}: data-uitleg {u} staat in geen template")
        for k in re.findall(r"form-row-(\w+)", doel):
            if k not in namen:
                fout.append(f"doel {doel}: veld {k} bestaat niet")
        for c in re.findall(r"\.([a-z][\w-]*)", re.sub(r"\[[^\]]*\]", "", doel)):
            if c not in ("nrdb-ui-form-actions", "nrdb-ui-group") and not re.search(r'class="[^"]*\b' + re.escape(c) + r'\b', scherm):
                fout.append(f"doel {doel}: class {c} staat in geen template")
    for k in opbouw["namen"]:
        if k.startswith("af:"):
            continue
        if f'data-veld="{k}"' not in scherm:
            fout.append(f"los veld {k}: data-veld staat in geen template")
    for k in re.findall(r'data-veld="([\w.]+)"', scherm):
        if k not in opbouw["namen"]:
            fout.append(f"data-veld {k} heeft geen naam in opbouw.json")
    for p, l in list(opbouw["paginas"].items()):
        if p not in opbouw["paden"] or not any(n["type"] == "ui-page" and n["path"] == opbouw["paden"][p] for n in nodes.values()):
            fout.append(f"pagina {p}: pad bestaat niet")
    for p, d in opbouw["meldingen"]:
        if d not in [x[0] for x in opbouw["paginas"][p]]:
            fout.append(f"melding wijst naar {p}/{d}, dat bestaat niet")
    try:
        with open(os.path.join(MAP, "vertaald.json"), encoding="utf-8") as f:
            oud = json.load(f)
    except FileNotFoundError:
        oud = {}
    verouderd = [k for k in nl if oud.get(k) != kenmerk(nl[k])]
    if verouderd:
        fout.append("Nederlands gewijzigd, vertalingen nalopen en daarna --vertaald: " + ", ".join(verouderd[:20]))
    return fout


FUNC = """// Teksten van de handleiding in vijf talen. GEMAAKT door tools/handleiding.py uit handleiding/*: hier niets wijzigen.
// Het paneel (b50a000000000002) vraagt ze bij het eerste openen. Daarna direct payload null: Dashboard 2 bewaart het laatste bericht
// en zou de teksten anders bij elke paginalading opnieuw meesturen.
const OPBOUW = %s;
const NAMEN = %s;
const TEKSTEN = {
%s
};
const p = msg.payload || {};
if (p.actie === "teksten") {
    const wens = String(global.get("ui_taal") || "nl").toLowerCase(), taal = TEKSTEN[wens] ? wens : "nl";
    const woorden = (global.get("ui_vertalingen") || {})[taal] || {}, namen = {};
    for (const k in NAMEN) namen[k] = String(woorden[NAMEN[k]] || NAMEN[k]).replace(/\\s*\\([^)]*\\)\\s*$/, "");
    node.status({ fill: "green", shape: "dot", text: "teksten verstuurd (" + taal.toUpperCase() + ")" });
    return [[{ payload: { taal, teksten: TEKSTEN[taal], namen, opbouw: OPBOUW } }, { payload: null }]];
}
if (p.taal) return [[{ payload: { wissel: p.taal } }, { payload: null }]];   // andere taal gekozen (633108476cf52e8b)
return null;
"""


def main():
    with open(os.path.join(MAP, "opbouw.json"), encoding="utf-8") as f:
        opbouw = json.load(f)
    teksten = {t: lees(t) for t in TALEN}
    if "--vertaald" in sys.argv:
        with open(os.path.join(MAP, "vertaald.json"), "w", encoding="utf-8") as f:
            json.dump({k: kenmerk(v) for k, v in teksten["nl"].items()}, f, indent=0)
    nodes = flows()
    fouten = controle(teksten, opbouw, nodes)

    kort = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
    func = FUNC % (kort({k: v for k, v in opbouw.items() if k != "namen"}), kort(veldnamen(opbouw, nodes)), ",\n".join(f"{t}: {kort(teksten[t])}" for t in TALEN))
    with open(os.path.join(MAP, "paneel.vue"), encoding="utf-8") as f:
        paneel = f.read()
    nieuw = [
        {"id": PANEEL, "type": "ui-template", "z": TAB, "group": "", "page": "", "ui": "db2_base_config", "name": "Handleiding: paneel en ? bij de velden", "order": 7,
         "width": 0, "height": 0, "head": "", "format": paneel, "storeOutMessages": False, "passthru": False, "resendOnRefresh": False, "templateScope": "widget:ui",
         "className": "", "x": 610, "y": 260, "wires": [[FUNCTIE]]},
        {"id": FUNCTIE, "type": "function", "z": TAB, "name": "Handleiding: teksten (tools/handleiding.py)", "func": func, "outputs": 1, "timeout": 0, "noerr": 0,
         "initialize": "", "finalize": "", "libs": [], "x": 1050, "y": 260, "wires": [[PANEEL]]},
    ]
    if "--controle" in sys.argv:
        fouten += [f"{n['name']} in 5.0 is verouderd: draai python3 tools/handleiding.py" for n in nieuw if nodes.get(n["id"]) != n]
    if fouten:
        sys.exit("Handleiding:\n- " + "\n- ".join(fouten))
    if "--controle" in sys.argv:
        print("Handleiding: in orde")
        return
    with open(FLOW, encoding="utf-8") as f:
        flow = json.load(f)
    flow = [n for n in flow if n["id"] not in (PANEEL, FUNCTIE)]
    for n in flow:
        if n["id"] == TAALPAKKET and FUNCTIE not in n["wires"][0]:
            n["wires"][0].append(FUNCTIE)
    with open(FLOW, "w", encoding="utf-8") as f:
        json.dump(flow + nieuw, f, indent=4, ensure_ascii=False)
    print(f"5.0 bijgewerkt: {len(teksten['nl'])} teksten in {len(TALEN)} talen, {len(func.encode()) // 1024} kB")


main()
