// Laadgrafiek (build 75, uit tools/laadgrafiek/opnemen.js): het vermogen van de laadpaal tijdens het laden, gemiddeld per 10 seconden. Elke 5 s bekeken.
// Hooguit 15 minuten in het geheugen, dan een regel erbij in laden_JJJJ-MM.jsonl (alleen toevoegen, dus weinig schrijven). Valt de stroom weg, dan is hooguit dat laatste kwartier weg.
// Regel: { d: dag van de start, s: start, t: begin van dit stuk, w: [W per 10 s], a: [[index, ingestelde A]], f: [[index, "l" laden | "p" pauze | "d" doorladen]], e: 1 bij het einde }
// Uitgang 1: toevoegen aan het bestand. Opruimen op de Cerbo doet de toegangsmodule (build 78).
const DIR = "/data/home/nodered/.node-red/ress-statistieken", STAP = 10000, AAN_W = 100;
const nu = Date.now(), TZ = global.get("ess_tijdzone") || "Europe/Amsterdam", dagVan = (ts) => new Date(ts).toLocaleDateString("sv-SE", { timeZone: TZ });
const uit = [null, null];
const klaar = () => uit[0] || uit[1] ? uit : null;
const E = global.get("ev_laadpaal"), vers = E && nu - Number(E.ts) < 120000, W = vers ? Math.max(0, Number(E.w) || 0) : null, status = vers && E.status !== null && E.status !== undefined ? Number(E.status) : null;
const T = global.get("ev_timer"), door = global.get("ev_doorladen"), bezig = !!global.get("ev_sessie") || !!(T && T.aan && T.gestart && nu - Number(T.ts) < 300000);
let S = flow.get("laadgrafiek") || null;
if (!S) {
    if (W === null || W <= AAN_W) return klaar();
    S = { s: Math.floor(nu / STAP) * STAP, deel: null, vak: null, leeg: null };
    S.d = dagVan(S.s); context.set("deel1", true);
}
const schrijf = (einde) => {
    const D = S.deel; S.deel = null;
    if (D && einde) while (D.w.length && !(D.w[D.w.length - 1] > AAN_W)) D.w.pop();   // de stilte na het laden hoort er niet bij
    const leeg = !D || !D.w.some(x => x > AAN_W);
    if (leeg && !einde) return;   // een kwartier pauze kost niets
    const r = { d: S.d, s: S.s, t: leeg ? Math.floor(nu / STAP) * STAP : D.t, w: leeg ? [] : D.w, a: leeg ? [] : D.a.filter(x => x[0] < D.w.length), f: leeg ? [] : D.f.filter(x => x[0] < D.w.length) };
    if (einde) r.e = 1;
    uit[0] = { filename: `${DIR}/laden_${S.d.slice(0, 7)}.jsonl`, payload: "\n" + JSON.stringify(r) };   // begint met een nieuwe regel: een half geschreven regel raakt de volgende niet
};
const sluitVak = () => {
    const V = S.vak; if (!V) return;
    const Q = Math.floor(V.t / 900000);
    if (S.deel && (Math.floor(S.deel.t / 900000) !== Q || V.t < S.deel.t + S.deel.w.length * STAP)) schrijf(false);
    if (!S.deel) S.deel = { t: V.t, w: [], a: [], f: [], aNu: null, fNu: null };
    const D = S.deel, i = (V.t - D.t) / STAP;
    // Rekende Node-RED net zwaar en is er hooguit een minuut niet gekeken, dan het gemiddelde van ervoor en erna; langer is niets gemeten
    const w = V.n ? Math.round(V.som / V.n) : null, vorig = D.w[D.w.length - 1], vul = i - D.w.length <= 6 && w !== null && vorig !== null && vorig !== undefined ? Math.round((w + vorig) / 2) : null;
    while (D.w.length < i) D.w.push(vul);
    D.w.push(w);
    if (V.a !== null && V.a !== D.aNu) { D.a.push([i, V.a]); D.aNu = V.a; }
    if (V.f !== D.fNu) { D.f.push([i, V.f]); D.fNu = V.f; }
    S.vak = null;
};
const t = Math.floor(nu / STAP) * STAP;
if (S.vak && S.vak.t !== t) sluitVak();
S.vak = S.vak || { t, som: 0, n: 0 };
if (W !== null) { S.vak.som += W; S.vak.n++; }
S.vak.a = vers && Number(E.a) > 0 ? Number(E.a) : null;
S.vak.f = door && nu - Number(door.ts) < 120000 ? "d" : W !== null && W <= AAN_W ? "p" : "l";
S.leeg = W !== null && W > AAN_W ? null : S.leeg || nu;
if (S.leeg && ((status === 0 && nu - S.leeg >= 30000) || (!bezig && nu - S.leeg >= 600000))) { sluitVak(); schrijf(true); S = null; }
flow.set("laadgrafiek", S);
node.status(S ? { fill: "blue", shape: "dot", text: `neemt op sinds ${new Date(S.s).toLocaleTimeString("nl-NL", { timeZone: TZ, hour: "2-digit", minute: "2-digit" })}` } : { fill: "grey", shape: "ring", text: "auto laadt niet" });
return klaar();
