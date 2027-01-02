#!/usr/bin/env python3
"""Verloop en controle van de planning (build 80): legt per kwartier vast wat gepland was, vergelijkt het met de meting, waarschuwt en toont het Verloop.
  python3 tools/verloop/bouw.py   (na tools/geheugen/bouw.py, vóór tools/balans/bouw.py: de handleiding wijst naar de knop; opnieuw draaien mag: eigen nodes b80a... worden vervangen)
3.0: controle.js (elke 5 s), lezen.js (een dag, op verzoek) en venster.vue (alle pagina's). 4.0: de knop op de pagina RESS. Het bericht voor de app staat in waarschuwingen.js
en komt via tools/app-koppeling/bouw.py op 6.0. Proeven: node tools/verloop/test.js"""
import glob, json, os

HIER = os.path.dirname(os.path.abspath(__file__))
FLOWS = os.path.join(HIER, "..", "..", "flows", "aangepast")
pad = lambda nr: glob.glob(os.path.join(FLOWS, nr + "*.json"))[0]
Z, VAN_APP, NAAR_APP, METEN, GRAFIEK, LIJNEN = "b3a0000000000000", "b3a0000000000020", "b3a0000000000021", "b3a0000000000012", "a4e45510cba11155", "fbeed9aa4fde4534"
lees = lambda n: open(os.path.join(HIER, n), encoding="utf-8").read()
i = lambda n: "b80a00000000%04d" % n


def vast(tekst, oud, nieuw):
    """Een aanpassing die er na een tweede keer draaien al staat."""
    if nieuw in tekst: return tekst
    assert tekst.count(oud) == 1, oud[:80]
    return tekst.replace(oud, nieuw)


def bewaar(p, oud, nodes):
    open(p, "w", encoding="utf-8").write(json.dumps(nodes, indent=4, ensure_ascii=False) + ("\n" if oud.endswith("\n") else ""))


def main():
    p = pad("3.0"); tekst = open(p, encoding="utf-8").read()
    nodes = [n for n in json.loads(tekst) if not n["id"].startswith("b80a")]
    for n in nodes:
        if "wires" in n: n["wires"] = [[w for w in o if not w.startswith("b80a")] for o in n["wires"]]
    N = {n["id"]: n for n in nodes}
    fn = lambda nr, naam, code, x, y, wires: {"id": i(nr), "type": "function", "z": Z, "name": naam, "func": code, "outputs": len(wires), "timeout": 0, "noerr": 0, "initialize": "", "finalize": "", "libs": [], "x": x, "y": y, "wires": wires}
    nodes += [
        {"id": i(1), "type": "inject", "z": Z, "name": "Elke 5 s", "props": [{"p": "topic", "vt": "str"}], "repeat": "5", "crontab": "", "once": True, "onceDelay": "12", "topic": "tik", "x": 140, "y": 1100, "wires": [[i(2)]]},
        fn(2, "Controle van de planning", lees("oordeel.js") + lees("controle.js"), 420, 1100, [[i(4)]]),
        fn(3, "Verloop van een dag", lees("oordeel.js") + lees("lezen.js"), 420, 1160, [[i(4)], [NAAR_APP]]),
        {"id": i(4), "type": "ui-template", "z": Z, "group": "", "page": "", "ui": "db2_base_config", "name": "Verloop en waarschuwing (alle pagina's)", "order": 12, "width": 0, "height": 0, "head": "", "format": lees("venster.vue"),
         "storeOutMessages": False, "passthru": False, "resendOnRefresh": False, "templateScope": "widget:ui", "className": "", "x": 780, "y": 1120, "wires": [[i(2), i(3)]]},
    ]
    N[VAN_APP]["wires"][0].append(i(3))
    # De planning achter het record van het kwartier (13-19); ontbreekt hij, dan blijft het record zoals het was
    m = N[METEN]; oud = "    rec.push(inkoop, verkoop, ap ? ap.prijs : null, tu ? getal(tu.t) : null);\n"
    m["func"] = vast(m["func"], oud, oud + "    { const vl = (global.get(\"verloop_rij\") || {})[st.q]; if (Array.isArray(vl)) rec.push(...vl); }   // gepland, voor Verloop (build 80, tools/verloop)\n")
    bewaar(p, tekst, nodes)

    p = pad("4.0"); tekst = open(p, encoding="utf-8").read(); nodes = json.loads(tekst); N = {n["id"]: n for n in nodes}
    g = N[GRAFIEK]; f = g["format"]
    regel = '    <div class="detail"><strong>{{ t.detail }}</strong> {{ geselecteerd || t.hint }}</div>\n'
    f = vast(f, regel, '    <div class="onder">' + lees("knop.vue").strip() + regel.strip() + "</div>\n")
    f = vast(f, "  data() { return { geselecteerd: '' }; },", "  data() { return { geselecteerd: '', letop: false }; },\n  mounted() { this.w80 = (e) => { this.letop = !!e.detail; }; window.addEventListener('ress-waarschuwing', this.w80); window.dispatchEvent(new CustomEvent('ress-verloop-stand')); },\n  unmounted() { window.removeEventListener('ress-waarschuwing', this.w80); },")
    f = vast(f, "  methods: {\n    // Laadt de zon", "  methods: {\n    verloop() { window.dispatchEvent(new CustomEvent('ress-verloop')); },   // tools/verloop\n    // Laadt de zon")
    s = ".ess-tl .detail { margin-top: 6px;"
    f = vast(f, s, ".ess-tl .onder { display: flex; align-items: stretch; gap: 8px; margin-top: 6px; }\n.ess-tl .verloop-knop { flex: none; min-height: 32px; padding: 0 16px; border-radius: 5px; border: 1px solid #7e57c2; background: #5e35b1; color: #fff; font: inherit; cursor: pointer; }\n"
             ".ess-tl .verloop-knop.rood { border-color: #ef5350; }\n.ess-tl .verloop-knop b { display: inline-block; width: 18px; height: 18px; line-height: 18px; margin-left: 8px; border-radius: 50%; background: #e53935; }\n.ess-tl .detail { flex: 1 1 auto;")
    g["format"] = f
    l = N[LIJNEN]; l["func"] = vast(l["func"], "        detail: tr(\"Detail kwartier:\"),", "        verloop: tr(\"Verloop\"), detail: tr(\"Detail kwartier:\"),")
    bewaar(p, tekst, nodes)
    print("Verloop: 4 nodes in 3.0 en de knop in 4.0")


if __name__ == "__main__":
    main()
