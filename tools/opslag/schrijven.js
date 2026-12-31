// Veilig schrijven (build 73, uit tools/opslag/schrijven.js): eerst een tijdelijk bestand, dan hernoemen. Valt de stroom weg tijdens het schrijven, dan
// blijft het vorige bestand heel. Per bestand één schrijfactie tegelijk; komt er intussen een nieuwere versie, dan gaat alleen de laatste er nog achteraan.
// Ook: een onleesbaar bestand opzij zetten (msg.opzij = nieuwe naam). Uitgang 1: tijdelijk bestand schrijven  2: hernoemen (exec)
const VAST = __VAST__;   // vaste bestandsnaam, of null als het bericht hem geeft
const W = context.get("w") || {}, nu = Date.now();
const aanhaal = (s) => "'" + String(s).replace(/'/g, "'\\''") + "'";
const begin = (doel) => {
    const w = W[doel]; w.nr = (w.nr || 0) + 1; w.sinds = nu; const tekst = w.wacht; w.wacht = null; w.bezig = true;
    return [{ filename: doel + ".tmp", payload: tekst, veilig: { doel, nr: w.nr } }, null];
};
const v = msg.veilig;
if (v) {
    const w = W[v.doel]; if (!w || w.nr !== v.nr) return null;
    if (v.stap !== 2) return [null, { payload: `${aanhaal(v.doel + ".tmp")} ${aanhaal(v.doel)}`, veilig: { doel: v.doel, nr: v.nr, stap: 2 } }];
    const code = msg.payload && typeof msg.payload === "object" ? Number(msg.payload.code) : 0;
    w.bezig = false;
    if (code) { node.warn(`Hernoemen van ${v.doel} is niet gelukt (${code})`); node.status({ fill: "red", shape: "ring", text: "niet geschreven: " + v.doel.split("/").pop() }); }
    else node.status({ fill: "green", shape: "dot", text: `${new Date(nu).toLocaleTimeString("nl-NL")} ${v.doel.split("/").pop()}` });
    const uit = w.wacht !== null && w.wacht !== undefined ? begin(v.doel) : null;
    context.set("w", W);
    return uit;
}
if (msg.opzij) return [null, { payload: `${aanhaal(msg.filename)} ${aanhaal(msg.opzij)}` }];
const doel = VAST || msg.filename;
if (!doel || msg.payload === undefined) return null;
const w = W[doel] = W[doel] || {};
w.wacht = typeof msg.payload === "string" ? msg.payload : JSON.stringify(msg.payload);
// Schrijven dat na 30 s geen antwoord gaf (schijf vol, fout) houdt de volgende niet tegen
const uit = w.bezig && nu - w.sinds < 30000 ? null : begin(doel);
context.set("w", W);
return uit;
