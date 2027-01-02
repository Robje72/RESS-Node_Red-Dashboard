// Waarschuwingen voor de app (build 80, uit tools/verloop/waarschuwingen.js): robosoft/ress/waarschuwingen, retained. Gaat ook door als RESS uit staat (aan: false),
// zodat de app weet dat er dan niet gecontroleerd wordt. Bij elke wijziging, na elke controle, na een herstart en anders elke 5 minuten.
// Het aantal en de tekst in robosoft/ress/status (waarschuwingen, waarschuwingTekst) blijven wat ze waren: de meldingen van vandaag.
const nu = Date.now(), W = global.get("ress_waarschuwingen") || null, RESS = global.get("ress_hoofdschakelaar");
if (!RESS || !(W || RESS.aan === false)) return null;   // vlak na een herstart: eerst het geheugen laten inlezen, anders lijkt alles opgelost
const aan = RESS.aan !== false, items = (W && W.items || []).slice(0, 20), merk = JSON.stringify([aan, W && W.controleTs, items]);
if (merk === context.get("merk") && nu - (context.get("ts") || 0) < 297000) return null;
context.set("merk", merk); context.set("ts", nu);
node.status({ fill: "green", shape: "dot", text: `${items.filter(x => !x.eind).length} open, ${items.length} in totaal` });
return { topic: "robosoft/ress/waarschuwingen", retain: true, payload: JSON.stringify({ v: 1, ts: nu, controleTs: W ? W.controleTs : null, aan, items }) };
