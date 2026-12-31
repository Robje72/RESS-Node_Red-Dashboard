// Berichten van 3.0, 7.0 en 9.0 naar de app. Met msg.app is het een antwoord op een opdracht (niet retained); het krijgt id en ts mee
// en wordt bewaard, zodat een dubbel bezorgde opdracht hetzelfde antwoord krijgt zonder nog eens uitgevoerd te worden.
// Zonder msg.app zijn het gegevens (laden, accugezondheid, verwachting): die gaan op het tempo van de open pagina (build 69), na een opdracht meteen.
const nu = Date.now();
if (!msg.app) {
    const RESS = global.get("ress_hoofdschakelaar"); if (RESS && RESS.aan === false) { context.set("wacht", {}); return null; }
    const w = context.get("wacht") || {}, ts = context.get("ts") || {}, uit = [], maat = global.get("verversen_maat") || {};
    const klok = msg.topic === "tick" || msg.topic === "open";
    if (!klok) {
        if (!msg.topic || msg.payload === undefined) return null;
        const k = String(msg.topic).split("/").pop();
        w[k] = { topic: msg.topic, payload: msg.payload, retain: msg.retain === true };
        // Hoe vaak er per uur iets nieuws is, voor het verwachte verbruik in kolom 8
        const t = context.get("teller") || {}, o = t[k] = t[k] || { van: nu, n: 0 }; o.n++;
        const m = maat["app_" + k] = maat["app_" + k] || {}, b = String(msg.payload).length + String(msg.topic).length + 6;
        m.app = Math.round(m.app === undefined ? b : m.app * 0.9 + b * 0.1);
        if (nu - o.van > 1200000) { m.uur = Math.round(o.n * 3600000 / (nu - o.van)); t[k] = { van: nu, n: 0 }; }
        context.set("teller", t); global.set("verversen_maat", maat);
    }
    const bij = msg.topic === "open" ? APPTEMPO.van(msg.pagina) : [];
    for (const [k, m] of Object.entries(w)) {
        const vlot = (context.get("vlot") || {})[k] > nu;
        if (vlot || bij.includes(k) || nu - (ts[k] || 0) >= APPTEMPO.sec(k) * 1000 - 2500) { uit.push(m); ts[k] = nu; delete w[k]; }
    }
    context.set("wacht", w); context.set("ts", ts);
    return uit.length ? [uit] : null;
}
const a = msg.app, tekst = JSON.stringify(Object.assign({ v: 1, id: a.id, ok: false, code: null, fout: null }, msg.antwoord || {}, { ts: nu }));
const gezien = flow.get("app_ids") || [], e = gezien.find(x => x.sleutel === a.sleutel);
if (e) { if (tekst.length < 4000) e.antwoord = tekst; else e.groot = true; flow.set("app_ids", gezien); }   // grote antwoorden zijn alleen gegevens: opnieuw maken kan geen kwaad
// Na een opdracht 10 s lang alles van dat onderdeel meteen doorlaten
const deel = /\/(laden|accugezondheid|apparaten)\/antwoord$/.exec(String(a.topic));
if (deel) context.set("vlot", Object.assign(context.get("vlot") || {}, { [deel[1]]: nu + 10000 }));
const r = msg.antwoord || {};
node.status({ fill: r.ok ? "green" : "yellow", shape: "dot", text: `${new Date().toLocaleTimeString("nl-NL")} ${r.ok ? "ok" : r.code + ": " + r.fout}`.slice(0, 70) });
return { topic: a.topic, payload: tekst, retain: false };
