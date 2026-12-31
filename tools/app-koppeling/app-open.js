// Welke pagina heeft de app open? (build 69) De app meldt { v: 1, toestel, pagina, ts } bij openen, wisselen en elke 60 s, en pagina null op de achtergrond.
// Gerekend wordt met de eigen ontvangsttijd; een toestel telt 150 s mee, hooguit 20 toestellen. Uitgang: bij een andere pagina meteen sturen wat gewijzigd is.
const PAGINAS = ["dashboard", "energie", "analyse", "ress", "laadpaal", "jkbms", "accugezondheid", "statistieken", "instellingen", "apparaten"];
const nu = Date.now();
let p = msg.payload;
if (typeof p === "string") { try { p = JSON.parse(p); } catch (e) { p = null; } }
if (msg.retain || !p || typeof p !== "object" || !p.toestel || String(p.toestel).length > 64) return null;
const o = global.get("ress_app_open") || {}, t = Object.fromEntries(Object.entries(o.toestellen || {}).filter(x => nu - x[1].ts < 150000).sort((a, b) => b[1].ts - a[1].ts).slice(0, 19));
const id = String(p.toestel), pagina = PAGINAS.includes(p.pagina) ? p.pagina : null, vorig = t[id] && t[id].pagina;   // onbekende pagina: geen open pagina
t[id] = { pagina, ts: nu };
global.set("ress_app_open", { gemeld: true, toestellen: t });
const open = [...new Set(Object.values(t).map(x => x.pagina).filter(Boolean))];
node.status({ fill: open.length ? "green" : "grey", shape: "dot", text: `${Object.keys(t).length} ${Object.keys(t).length === 1 ? "toestel" : "toestellen"} · ${open.join(", ") || "geen pagina open"}` });
return pagina && pagina !== vorig ? { topic: "open", pagina } : null;
