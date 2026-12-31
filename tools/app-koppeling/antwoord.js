// Uitkomst van een opdracht of formulier naar de app (robosoft/ress/antwoord, niet retained).
const laatste = msg.opdracht || flow.get("app_laatste_opdracht") || {};
let ok = true, melding = "";
const p = msg.payload;
if (msg.actie === "opslaan") melding = "Opgeslagen.";
else if (p && typeof p === "object") { ok = p.fout !== true && p.ok !== false; melding = p.melding || (ok ? "Opgeslagen." : "Niet opgeslagen."); }
else { melding = String(p || ""); ok = !/^Niet opgeslagen/i.test(melding); }
if (!melding) return null;
node.status({ fill: ok ? "green" : "red", shape: "dot", text: melding.slice(0, 60) });
return { topic: "robosoft/ress/antwoord", payload: JSON.stringify({ cmd: laatste.cmd || "", sentAt: laatste.sentAt || 0, ok, code: (p && p.code) || null, melding, herbereken: (p && p.herbereken) || undefined, tijd: Date.now() }), retain: false };
