// Verversen (build 68): laat gegevens naar het scherm door op het tempo van Instellingen > 8. Verversen. Het verzamelen, meten en
// sturen loopt gewoon door; alleen het versturen naar de browser wordt beperkt. Gemaakt met tools/verversen/bouw.py.
// - Een antwoord op een knop of formulier (geen "tik" als _msgid) gaat altijd meteen door.
// - Na een klik op de pagina 8 seconden lang alles, zodat een knop meteen zichtbaar effect heeft.
// - Bij het openen van de pagina gaan de laatste gegevens meteen mee.
const PAGINA = "__PAGINA__", RIJ = "__RIJ__", STD = __STD__, VELDEN = __VELDEN__;
const RESS = global.get("ress_hoofdschakelaar"); if (RESS && RESS.aan === false) return null;   // RESS uit: de pagina's tonen alleen die melding (build 69)
const nu = Date.now(), inst = global.get("verversen") || {}, sec = Number((inst.scherm || {})[RIJ]) || STD;
const open = global.get("ress_open");   // uit 5.0; ontbreekt die, dan altijd versturen
const klop = msg.topic === "ress-ververs", geopend = klop && (msg.pagina === PAGINA || msg.pagina === "*");   // "*": een scherm laadt alle pagina's vooraf (build 70)
let m = msg;
// Tellen hoe vaak er iets komt: sommige pagina's sturen alleen bij een wijziging. "klop" komt elke 5 s.
const tel = context.get("tel") || { k: 0, n: 0 };
if (klop && !geopend) tel.k++; else if (!klop && String(msg._msgid || "").startsWith("tik")) tel.n++;
context.set("tel", tel);
if (!klop) {
    if (VELDEN && msg.payload && typeof msg.payload === "object") m = Object.assign({}, msg, { payload: Object.fromEntries(VELDEN.map(k => [k, msg.payload[k]])) });
    if (!String(msg._msgid || "").startsWith("tik")) { context.set("laatste", null); context.set("wacht", false); context.set("ts", nu); return m; }
    context.set("laatste", m); context.set("wacht", true);
} else {
    m = context.get("laatste");
    if (!m || (!geopend && !context.get("wacht"))) return null;
}
if (!geopend) {
    if (inst.alleenOpen !== false && open && !open.alles && !open.paginas.includes(PAGINA)) return null;
    const vers = open && (open.vers || {})[PAGINA] > nu;
    if (!vers && nu - (context.get("ts") || 0) < sec * 1000 - 1500) return null;
}
context.set("ts", nu); context.set("wacht", false);
// Gemiddelde grootte (b) en het deel van de verversingen dat echt iets oplevert (deel), voor het verwachte dataverbruik in kolom 8
// De eerste berichten na een herstart kunnen nog bijna leeg zijn: de eerste 10 allemaal meten, en groter telt meteen mee.
const keer = (context.get("keer") || 0) + 1;
if (keer <= 10) context.set("keer", keer);
if (keer <= 10 || tel.k >= 24) {
    const deel = tel.k >= 12 ? Math.min(1, tel.n / (tel.k * 5 / Math.min(sec, STD))) : null;
    if (tel.k >= 24) context.set("tel", { k: 0, n: 0 });
    const maat = global.get("verversen_maat") || {}, rij = maat[RIJ] = maat[RIJ] || {}, b = JSON.stringify(m.payload === undefined ? null : m.payload).length + 120;
    const o = rij[node.id] || { b, deel: null }, gem = (x, y) => y === null ? x : x === null ? y : x * 0.8 + y * 0.2;
    rij[node.id] = { b: Math.round(b > o.b ? b : gem(o.b, b)), n: Math.min(10, keer), deel: deel === null ? o.deel : Math.round(gem(o.deel, deel) * 1000) / 1000 };
    global.set("verversen_maat", maat);
}
return Object.assign({}, m);
