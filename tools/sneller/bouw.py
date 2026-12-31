"""Zware functies sneller op de Cerbo (build 71).

Node-RED voert een functie uit in een eigen omgeving. Elke keer dat de code daar Math, Number of een ander ingebouwd object opzoekt, kost dat
veel tijd. Dit script zet de inhoud van de zware functies in een binnenfunctie die deze objecten een keer als argument krijgt. De uitkomst is
gelijk; de doorlopende planning rekent ongeveer acht keer zo snel. Draai dit na de andere bouwscripts en voor tools/hoofdschakelaar/bouw.py.
Komt er een zware functie bij, zet het id dan in ZWAAR.
"""
import glob, json, os

HIER = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "flows", "aangepast")
NAMEN = "Math, Number, Object, Array, Map, Set, JSON, String, Boolean, Date, Float64Array, Infinity"
BEGIN = "return ((" + NAMEN + ") => {   // sneller op de Cerbo: tools/sneller/bouw.py\n"
EIND = "\n})(" + NAMEN + ");"
ZWAAR = {
    "b61a000000000001": "Doorlopende planning",
}

if __name__ == "__main__":
    over = dict(ZWAAR)
    for pad in sorted(glob.glob(os.path.join(HIER, "*.json"))):
        flow = json.load(open(pad, encoding="utf-8")); anders = False
        for n in flow:
            if over.pop(n["id"], None) and not n["func"].startswith(BEGIN):
                n["func"] = BEGIN + n["func"] + EIND; anders = True
        if anders:
            open(pad, "w", encoding="utf-8").write(json.dumps(flow, ensure_ascii=False, indent=4) + "\n")
    if over: raise SystemExit("Niet gevonden: " + ", ".join(over))
    print(f"Sneller: {len(ZWAAR)} functies")
