#!/usr/bin/env python3
"""Formules met een ingangsdatum en het herstellen van bedragen (build 75). Zet TARIEF_VAN in 1.0, 2.0, 3.0 en 4.0 en maakt de widgets onder Instellingen > 2.
  python3 tools/tarieven/bouw.py   (na tools/statistieken/bouw.py, voor tools/opslag/bouw.py)
Opnieuw draaien mag: eigen nodes (id b75a...) worden vervangen. Proeven: node tools/tarieven/test.js"""
import glob, json, os, re

HIER = os.path.dirname(os.path.abspath(__file__))
MAP = os.path.join(HIER, "..", "..", "flows", "aangepast")
lees = lambda n: open(os.path.join(HIER, n), encoding="utf-8").read()
i = lambda n: "b75a00000000%04d" % n
Z3, Z4, GROEP = "b3a0000000000000", "0c02eaeb9bddd077", "db2_group_tarieven"
MET_TARIEF = ("c2cd0005d9ce7a66", "a1a3f6bf632c0bc7", "a8058ecc3e72b91f", "b73b000000000003")
VERTAAL = [
    ("Niets ingevuld: de formules hierboven blijven gelden.", ["Niets ingevuld: de gewone formules blijven gelden.", "Nothing entered: the regular formulas remain in effect.", "Nichts eingetragen: Die normalen Formeln gelten weiter.", "Rien de saisi : les formules habituelles restent valables.", "Nada introducido: las fórmulas normales siguen vigentes."]),
    ("Tot en met de dag ervoor gelden de formules hierboven. Vanaf {d} gelden deze.", ["Tot en met de dag ervoor gelden de gewone formules. Vanaf {d} gelden deze.", "Until the day before, the regular formulas apply. From {d} these apply.", "Bis zum Tag davor gelten die normalen Formeln. Ab {d} gelten diese.", "Jusqu'à la veille, les formules habituelles s'appliquent. À partir du {d}, ce sont celles-ci.", "Hasta el día anterior se aplican las fórmulas normales. A partir del {d} se aplican estas."]),
    ("Formules vanaf een datum", ["Gepland vanaf {d}.", "Scheduled from {d}.", "Geplant ab {d}.", "Prévu à partir du {d}.", "Programado a partir del {d}."]),
    ("Formules vanaf een datum", ["Nieuwe formules gelden sinds {d}.", "New formulas have applied since {d}.", "Neue Formeln gelten seit {d}.", "De nouvelles formules s'appliquent depuis le {d}.", "Las nuevas fórmulas se aplican desde el {d}."]),
]
NIEUW = [
    ["Maximum zonnebonus per jaar", "Maximum solar bonus per year", "Maximaler Solarbonus pro Jahr", "Bonus solaire maximal par an", "Bono solar máximo al año"],
    ["* Maximum zonnebonus per jaar", "* Maximum solar bonus per year", "* Maximaler Solarbonus pro Jahr", "* Bonus solaire maximal par an", "* Bono solar máximo al año"],
    ["maximum zonnebonus bereikt", "maximum solar bonus reached", "maximaler Solarbonus erreicht", "bonus solaire maximal atteint", "bono solar máximo alcanzado"],
    ["De teller begint binnen een paar minuten.", "The counter starts within a few minutes.", "Der Zähler beginnt in wenigen Minuten.", "Le compteur démarre dans quelques minutes.", "El contador empieza en unos minutos."],
    ["Dit jaar gebruikt: {a} van {b} kWh.", "Used this year: {a} of {b} kWh.", "Dieses Jahr genutzt: {a} von {b} kWh.", "Utilisé cette année : {a} sur {b} kWh.", "Usado este año: {a} de {b} kWh."],
    ["Maximum bereikt op {d}: tot 1 januari geldt de gewone formule.", "Maximum reached on {d}: the regular formula applies until 1 January.", "Maximum erreicht am {d}: Bis zum 1. Januar gilt die normale Formel.", "Maximum atteint le {d} : la formule habituelle s'applique jusqu'au 1er janvier.", "Máximo alcanzado el {d}: hasta el 1 de enero se aplica la fórmula normal."],
    ["Van {n} dagen zijn geen metingen; die tellen niet mee.", "There are no measurements for {n} days; they are not counted.", "Für {n} Tage fehlen Messungen; sie zählen nicht mit.", "Il n'y a pas de mesures pour {n} jours ; ils ne sont pas comptés.", "No hay mediciones de {n} días; no se cuentan."],
    ["Let op: vanaf 1 januari 2027 krijg je als particulier over teruglevering meestal geen btw en energiebelasting meer. In je formules voor verkoop zit dat nog wel. Kijk na wat je leverancier vergoedt.",
     "Note: from 1 January 2027, households usually no longer receive VAT and energy tax on feed-in. Your selling formulas still include it. Check what your supplier pays.",
     "Achtung: Ab dem 1. Januar 2027 erhalten Privatkunden für die Einspeisung meist keine Mehrwertsteuer und Energiesteuer mehr. Ihre Verkaufsformeln enthalten das noch. Prüfen Sie, was Ihr Anbieter vergütet.",
     "Attention : à partir du 1er janvier 2027, les particuliers ne reçoivent généralement plus la TVA ni la taxe sur l'énergie pour l'injection. Vos formules de vente les contiennent encore. Vérifiez ce que verse votre fournisseur.",
     "Atención: desde el 1 de enero de 2027, los particulares normalmente ya no reciben IVA ni impuesto energético por la inyección. Tus fórmulas de venta aún lo incluyen. Comprueba lo que paga tu proveedor."],
    ["Voorbeeld voor 2027, particulier bij Zonneplan:", "Example for 2027, household with Zonneplan:", "Beispiel für 2027, Privatkunde bei Zonneplan:", "Exemple pour 2027, particulier chez Zonneplan :", "Ejemplo para 2027, particular con Zonneplan:"],
    ["Andere leveranciers kunnen anders rekenen. Kijk in je contract.", "Other suppliers may calculate differently. Check your contract.", "Andere Anbieter rechnen eventuell anders. Sehen Sie in Ihren Vertrag.", "D'autres fournisseurs peuvent calculer autrement. Consultez votre contrat.", "Otros proveedores pueden calcular de otra forma. Consulta tu contrato."],
]
SCHERM = """// Formules vanaf een datum: scherm bij Instellingen > 2. Uitgangen: 1 naar het scherm  2 instellingen bewaren  3 formules (1.0)  4 prijzen en blokken opnieuw (2.0)
const r = TARIEVEN(msg.payload || {}, false);
node.status({ fill: r.uit.vanaf ? "green" : "grey", shape: "dot", text: r.uit.vanaf ? `vanaf ${r.uit.vanaf}` : "niets ingevuld" });
return [{ payload: Object.assign({}, r.uit, r.melding ? { melding: r.melding } : {}) }, r.ok ? { actie: "opslaan", payload: true } : null, r.ok ? { payload: true } : null, r.ok ? { payload: "tarieven_save" } : null];
"""


def ruil(n, klaar, regels, veld="func"):
    if klaar in n[veld]: return
    for a, c in regels:
        assert n[veld].count(a) == 1, (n["id"], n[veld].count(a), a)
        n[veld] = n[veld].replace(a, c)


def zonnebonus(N, D1):
    """Maximum zonnebonus per kalenderjaar, geen extra procenten bij een negatieve prijs en de standaardformules van 2027 (build 78)."""
    oudV, oudZ = '"p*1.21+0.02"', '"(p*1.21+0.02)*1.10"'
    ruil(N["a1a3f6bf632c0bc7"], "BONUS_VOL(startTs", [(oudV, '"p"'), (oudZ, '"(p+0.02)*1.10"'),
        ("const evalFormule = (formule, pVal) => {", "const evalFormule = (formule, pVal, zon) => {"), ("Number(rekenFormule(formule, pVal))", "Number(zon ? ZONWAARDE(formule, rekenFormule, pVal) : rekenFormule(formule, pVal))"),
        ("const isZonUur = zonnebonusActief && (sMin", "const isZonUur = zonnebonusActief && !BONUS_VOL(startTs, String(yyyy)) && (sMin"), ("isZonUur ? formulaVerkoopZon : formulaVerkoop, basisPrijs)", "isZonUur ? formulaVerkoopZon : formulaVerkoop, basisPrijs, isZonUur)")])
    ruil(N["c2cd0005d9ce7a66"], "BONUS_VOL(now", [(oudV, '"p"'), (oudZ, '"(p+0.02)*1.10"'),
        ("const zonbonusNuActief = zonnebonusActief && isDaglichtNu;", "const bonusVol = BONUS_VOL(now.getTime(), now.toLocaleDateString(\"sv-SE\", { timeZone }).slice(0, 4));   // maximum van dit jaar bereikt (build 78)\nconst zonbonusNuActief = zonnebonusActief && !bonusVol && isDaglichtNu;"),
        ("const schedule = zonnebonusActief\n", "const schedule = zonnebonusActief && !bonusVol\n"), ("    zonbonusNuActief,\n", "    zonbonusNuActief,\n    bonusVol,\n")])
    for n in D1:
        for e in n.get("env") or []: e["value"] = {"FORMULE_VERKOOP": "p", "FORMULE_VERKOOP_ZONNEBONUS": "(p+0.02)*1.10"}.get(e["name"], e["value"])
    ruil(N["a8058ecc3e72b91f"], "BONUS_VOL(Date.now()", [("    zon.schedule = actief\n", "    zon.schedule = actief && !BONUS_VOL(Date.now(), new Date().toLocaleDateString(\"sv-SE\", { timeZone: global.get(\"ess_tijdzone\") || \"Europe/Amsterdam\" }).slice(0, 4))\n")])
    ruil(N["7009fd21d6c42049"], "zonnebonusMaxKwh", [(oudV, '"p"'), (oudZ, '"(p+0.02)*1.10"'), ("    formulaInkoop: t", "    zonnebonusMaxKwh: t.zonnebonusMaxKwh ?? \"\",   // leeg = geen maximum\n    formulaInkoop: t")])
    ruil(N["544a017b17ecf157"], "zonnebonusMaxKwh", [
        ("verkoop: `p*${btwFactor}${plus(nieuwVo)}`", "verkoop: \"p\""), ("zon: `(p*${btwFactor}${plus(nieuwVo)})*${nieuwZb}`", "zon: `(p${plus(nieuwVo)})*${nieuwZb}`"),
        ("    // vanaf 2027 stopt het salderen: geen energiebelasting meer terug over de teruglevering (build 73)", "    // vanaf 2027 voor een particulier: de kale prijs, zonder btw en energiebelasting; de terugleveropslag hoort bij de zonnebonus (build 78)"),
        ("if (fouten.length) {", "// Maximum zonnebonus per kalenderjaar (build 78): leeg of 0 = geen maximum; ontbreekt het veld (oudere app), dan blijft het zoals het is\nconst zbMax = d.zonnebonusMaxKwh === undefined ? oudT.zonnebonusMaxKwh ?? null : d.zonnebonusMaxKwh === null || String(d.zonnebonusMaxKwh).trim() === \"\" || Number(d.zonnebonusMaxKwh) === 0 ? null : Number(d.zonnebonusMaxKwh);\nif (zbMax !== null && !(zbMax >= 100 && zbMax <= 1000000)) fouten.push(\"maximum zonnebonus: 100 t/m 1000000 kWh, of leeg\");\nif (fouten.length) {"),
        ("    zonnebonusFactor: nieuwZb,\n", "    zonnebonusFactor: nieuwZb,\n    zonnebonusMaxKwh: zbMax,\n")])
    f = N["9c9d6a914c38fbdf"]["options"]
    if not any(o["key"] == "zonnebonusMaxKwh" for o in f):
        p = next(k for k, o in enumerate(f) if o["key"] == "zonnebonusFactor"); f.insert(p + 1, dict(f[p], label="Maximum zonnebonus per jaar", key="zonnebonusMaxKwh", required=False))
    ruil(N["a7c1e5f90b3d2213"], "zonnebonusMaxKwh", [("zonnebonusFactor: '×',", "zonnebonusFactor: '×', zonnebonusMaxKwh: 'kWh',")], "format")
    ruil(N["a78ba0a01bf4f926"], "zon.bonusVol", [("tr(zon.zonnebonusActief ? 'Zonnebonus AAN' : 'Zonnebonus UIT')", "tr(!zon.zonnebonusActief ? 'Zonnebonus UIT' : zon.bonusVol ? 'maximum zonnebonus bereikt' : 'Zonnebonus AAN')")])


def main():
    P = {b: glob.glob(os.path.join(MAP, b + "*.json"))[0] for b in ("0. ", "1.0", "2.0", "3.0", "4.0", "5.0")}
    ruw = {b: open(p, encoding="utf-8").read() for b, p in P.items()}
    D = {b: json.loads(t) for b, t in ruw.items()}
    for b in D:
        for n in D[b]:
            if n["id"].startswith("b75a"): continue
            if "wires" in n: n["wires"] = [[w for w in o if not w.startswith("b75a")] for o in n["wires"]]
            if n["type"] == "link in": n["links"] = [x for x in n["links"] if not x.startswith("b75a")]
        D[b] = [n for n in D[b] if not n["id"].startswith("b75a")]
    N = {n["id"]: n for l in D.values() for n in l}
    T = lees("tarief.js").rstrip("\n") + "\n"
    for x in MET_TARIEF:
        f = re.sub(r"// ---- tarief: begin.*?// ---- tarief: einde ----\n", "", N[x]["func"], flags=re.S)
        N[x]["func"] = T + f
        assert f.count("TARIEF_VAN(") == 1, x
    aan = open(os.path.join(HIER, "..", "statistieken", "aanvullen.js"), encoding="utf-8").read()
    reken = aan[aan.index("// Zelfde rekenregels als"):aan.index("const P = new Map();")]
    herstel = lees("herstel.js").replace("//@TARIEF@\n", T).replace("//@REKEN@\n", reken); assert "//@" not in herstel
    fn = lambda nr, z, naam, func, x, y, w: {"id": i(nr), "type": "function", "z": z, "name": naam, "func": func, "outputs": len(w), "timeout": 0, "noerr": 0, "initialize": "", "finalize": "", "libs": [], "x": x, "y": y, "wires": w}
    lout = lambda nr, naam, naar, x, y: {"id": i(nr), "type": "link out", "z": Z4, "name": naam, "mode": "link", "links": [naar], "x": x, "y": y, "wires": []}
    tmpl = lambda nr, z, naam, bestand, orde, x, y, w: {"id": i(nr), "type": "ui-template", "z": z, "group": GROEP, "page": "", "ui": "", "name": naam, "order": orde, "width": 0, "height": 0, "head": "", "format": lees(bestand),
        "storeOutMessages": True, "passthru": False, "resendOnRefresh": True, "templateScope": "local", "className": "", "x": x, "y": y, "wires": w}
    zonnebonus(N, D["1.0"])
    y = N["9c9d6a914c38fbdf"]["y"]
    D["4.0"] += [
        fn(10, Z4, "Formules vanaf een datum", lees("instellen.js") + SCHERM, 1300, y, [[i(11)], [i(12)], [i(13)], [i(14)]]),
        tmpl(11, Z4, "Instellingen: formules vanaf een datum", "tarieven.vue", 3, 1650, y - 40, [[i(10)]]),
        lout(12, "Naar Flow 2.0 (Instellingen Bewaren)", "dee3be063da03380", 1535, y), lout(13, "Naar Flow 1.0 (Zon & Formules)", "58584815a66ee1af", 1535, y + 40), lout(14, "Naar Flow 2.0 (Herbereken Prijzen)", "6dc2061f8f6f96b3", 1535, y + 80),
    ]
    for nr, naar in ((12, "dee3be063da03380"), (13, "58584815a66ee1af"), (14, "6dc2061f8f6f96b3"), (27, "6dc2061f8f6f96b3"), (28, "58584815a66ee1af")): N[naar]["links"].append(i(nr))
    for v in ("a7c1e5f90b3d2322", "a7c1e5f90b3d2323"): N[v]["wires"][0].append(i(10))   # bij het opstarten en elke 10 s, door de poort van 8. Verversen
    D["3.0"] += [
        {"id": i(20), "type": "inject", "z": Z3, "name": "Na de start", "props": [{"p": "topic", "vt": "str"}], "repeat": "", "crontab": "", "once": True, "onceDelay": "40", "topic": "stand", "x": 150, "y": 800, "wires": [[i(21)]]},
        {"id": i(25), "type": "link in", "z": Z3, "name": "Van Flow 6.0 (Bedragen herstellen)", "links": ["a0e6000000000l10"], "x": 145, "y": 840, "wires": [[i(21)]]},
        fn(21, Z3, "Bedragen herstellen", herstel, 420, 820, [[i(22)], [i(23)], ["b3a0000000000017"], [i(24)]]),
        tmpl(22, Z3, "Instellingen: bedragen in Statistieken herstellen", "herstel.vue", 4, 810, 780, [[i(21)]]),
        {"id": i(23), "type": "http request", "z": Z3, "name": "EnergyZero: prijzen van een dag", "method": "use", "ret": "obj", "paytoqs": "ignore", "url": "", "tls": "", "persist": False, "proxy": "", "insecureHTTPParser": False, "authType": "", "senderr": False, "headers": [], "x": 780, "y": 820, "wires": [[i(21)]]},
        {"id": i(29), "type": "inject", "z": Z3, "name": "Elke minuut", "props": [{"p": "topic", "vt": "str"}], "repeat": "60", "crontab": "", "once": True, "onceDelay": "45", "topic": "tel", "x": 150, "y": 900, "wires": [[i(26)]]},   # kijken; tellen een keer per kwartier
        fn(26, Z3, "Zonnebonus: teller", lees("bonus.js"), 420, 900, [[i(27)], [i(28)]]),
        dict(lout(27, "Naar Flow 2.0 (Herbereken Prijzen)", "6dc2061f8f6f96b3", 615, 880), z=Z3), dict(lout(28, "Naar Flow 1.0 (Zon & Formules)", "58584815a66ee1af", 615, 920), z=Z3),
        {"id": i(24), "type": "delay", "z": Z3, "name": "2 s", "pauseType": "delay", "timeout": "2", "timeoutUnits": "seconds", "rate": "1", "nbRateUnits": "1", "rateUnits": "second", "randomFirst": "1", "randomLast": "5", "randomUnits": "seconds", "drop": False, "allowrate": False, "outputs": 1, "x": 690, "y": 860, "wires": [[i(21)]]},
    ]
    k = N["0ac00000000000k1"]
    for w in (i(11), i(22)):   # alleen voor een Beheerder
        if w not in k["func"]:
            assert k["func"].count('"a7c1e5f90b3d2320",') == 1
            k["func"] = k["func"].replace('"a7c1e5f90b3d2320",', '"a7c1e5f90b3d2320", "%s",' % w)
    # Vertaaltabel (build 78): twee gewijzigde en twee nieuwe zinnen
    v = N["633108476cf52e8b"]
    for oud, rij in VERTAAL:
        nieuw = "    " + json.dumps(rij, ensure_ascii=False)
        if nieuw in v["func"]: continue
        regel = next(l for l in v["func"].split("\n") if l.startswith("    " + json.dumps([oud], ensure_ascii=False)[:-1] + ","))
        v["func"] = v["func"].replace(regel, nieuw + "," + ("\n" + regel if rij[0] != oud and oud == "Formules vanaf een datum" else ""), 1)
    anker = "    " + json.dumps(["Formules vanaf een datum"], ensure_ascii=False)[:-1] + ","; regel = next(l for l in v["func"].split("\n") if l.startswith(anker))
    for rij in NIEUW:
        if "    " + json.dumps(rij[0], ensure_ascii=False) not in v["func"].replace("    [", "    "): v["func"] = v["func"].replace(regel, "    " + json.dumps(rij, ensure_ascii=False) + ",\n" + regel, 1)
    for b, p in P.items():
        open(p, "w", encoding="utf-8").write(json.dumps(D[b], indent=4, ensure_ascii=False) + ("\n" if ruw[b].endswith("\n") else ""))
    print("Tarieven: formules vanaf een datum (1.0, 2.0, 3.0, 4.0) en bedragen herstellen (3.0)")


if __name__ == "__main__":
    main()
