// Bewaart wat de omvormers (vebus) zelf meten, voor de leersessie: spanning, stroom en vermogen aan de accukant (+ = laden) en het
// vermogen aan de netkant (ingang min uitgang, + = in de accu). Bron: tools/accugezondheid/omvormers.js.
const m = /^N\/[^/]+\/vebus\/([^/]+)\/(.+)$/.exec(String(msg.topic || ""));
if (!m) return null;
const v = msg.payload && typeof msg.payload === "object" ? msg.payload.value : null;
const nu = Date.now(), alle = context.get("alle") || {}, x = alle[m[1]] = alle[m[1]] || {};
x[m[2]] = typeof v === "number" && Number.isFinite(v) ? v : null; x.ts = nu;
context.set("alle", alle);
// Meestal één vebus-apparaat (ook bij drie fasen); staan er meer, dan optellen
const vers = Object.values(alle).filter(y => nu - y.ts < 120000);
const som = (k) => { const l = vers.map(y => y[k]).filter(z => z !== null && z !== undefined); return l.length ? l.reduce((a, b) => a + b, 0) : null; };
const spanning = vers.map(y => y["Dc/0/Voltage"]).filter(z => z), a = som("Dc/0/Current"), uit = som("Ac/Out/P"), inn = som("Ac/ActiveIn/P");
const u = spanning.length ? spanning.reduce((p, q) => p + q, 0) / spanning.length : null, w = som("Dc/0/Power");
global.set("omvormer_meting", { ts: nu, acTs: nu, v: u, a, w: w !== null ? w : u !== null && a !== null ? u * a : null, ac: inn === null ? null : inn - (uit || 0) });
node.status({ fill: "green", shape: "dot", text: u === null ? "wacht op gegevens" : `${u.toFixed(1)} V, ${Math.round(a || 0)} A` });
return null;
