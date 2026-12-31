// Antwoord van Open-Meteo: tijdzone bij de nieuwe locatie aan formulier 3 meegeven.
const f3 = Object.assign({}, msg.formulier || {});
const tz = (Number(msg.statusCode) === 200 && msg.payload && typeof msg.payload.timezone === "string") ? msg.payload.timezone : null;
if (tz) {
    try { new Date().toLocaleString("en", { timeZone: tz }); f3.timeZone = tz; } catch (e) { /* ongeldig: huidige houden */ }
}
node.status({ fill: tz ? "green" : "yellow", shape: "dot", text: tz || "tijdzone onbekend, huidige blijft" });
return { payload: f3, opdracht: msg.opdracht };   // de opdracht reist mee naar het antwoord (build 71)
