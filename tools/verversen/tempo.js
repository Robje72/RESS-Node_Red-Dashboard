// Verversen (build 68): deze gegevens worden elke 15 s verzameld, of vaker als dat in Instellingen > 8. Verversen zo is ingesteld.
const RESS = global.get("ress_hoofdschakelaar"); if (RESS && RESS.aan === false) return null;
const RIJ = "__RIJ__", BASIS = 15, nu = Date.now();
const sec = Math.min(BASIS, Number(((global.get("verversen") || {}).scherm || {})[RIJ]) || BASIS);
if (nu - (context.get("ts") || 0) < sec * 1000 - 1500) return null;
context.set("ts", nu);
msg._msgid = "tik";
return msg;
