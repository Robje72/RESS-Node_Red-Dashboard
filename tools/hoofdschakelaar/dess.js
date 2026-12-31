// Echte stand van Dynamic ESS, gelezen van de Cerbo (0 = uit, 1 = aan). Alleen lezen; ook als RESS uit staat.
const p = msg.payload, raw = p !== null && typeof p === "object" ? (p.value ?? p["/Settings/DynamicEss/Mode"]) : p, TZ = global.get("ess_tijdzone") || "Europe/Amsterdam";
if (raw === null || raw === undefined || String(raw).trim() === "" || !Number.isFinite(Number(raw))) { global.set("dess_cerbo", null); node.status({ fill: "grey", shape: "ring", text: "Dynamic ESS: onbekend" }); return null; }
const mode = Number(raw);
global.set("dess_cerbo", { mode, ts: Date.now() });
node.status({ fill: mode === 0 ? "red" : "green", shape: "dot", text: `Dynamic ESS: ${mode === 0 ? "UIT" : mode === 1 ? "AAN" : `AAN (stand ${mode})`} · gelezen ${new Date().toLocaleTimeString("nl-NL", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false })}` });
return null;
