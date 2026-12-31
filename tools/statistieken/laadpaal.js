// ---- laadpaal: begin (build 74, uit tools/statistieken/laadpaal.js, geplaatst met tools/statistieken/bouw.py) ----
// Wat de auto volgens een GESTARTE planning nog laadt, per kwartier vanaf nu: { wh: Map(begin kwartier -> Wh), inzet: Set, tekst }.
//   Slim laden: ev_plan.kwartieren zolang ev_sessie loopt. Laadtimer (ev_timer, 7.0): van start tot stop x de laadstroom; laadt hij al, dan het gemeten vermogen.
//   Stop: alleen als de auto nu laadt. Auto vol, timer klaar of overgeslagen, of RESS uit: niets. Een keuze die nog niet gestart is telt niet mee.
const LAADPAAL = (g, nu) => {
    const Q = 900000, KW_PER_A = 0.69, wh = new Map(), inzet = new Set(), uit = { wh, inzet, tekst: "" };
    const getal = (x) => (x === null || x === undefined || x === "" || !Number.isFinite(Number(x))) ? null : Number(x);
    const RESS = g("ress_hoofdschakelaar"); if (RESS && RESS.aan === false) return uit;
    const lp = g("ev_laadpaal"), vers = lp && nu - Number(lp.ts) < 600000 ? lp : {}, status = getal(vers.status), los = status === 0 ? "Laadpaal: gepland, de auto is nog niet aangesloten" : "";
    const plan = g("ev_plan"), T = g("ev_timer");
    if (g("ev_sessie")) {
        if (plan && plan.actief && Array.isArray(plan.kwartieren)) plan.kwartieren.forEach(k => {
            const rest = Math.min(Q, k.ts + Q - nu); if (rest <= 0) return;
            const e = Math.min(getal(k.kwh) !== null ? k.kwh * 1000 : Infinity, k.w / 4 * rest / Q); if (e > 0) { wh.set(k.ts, e); if (k.inzet) inzet.add(k.ts); }
        });
        if (wh.size) uit.tekst = los;
        return uit;
    }
    if (!T || !T.aan || nu - Number(T.ts) > 600000 || status === 3) return uit;
    const laadt = status === 2; let van = Number(T.van) || 0, tot = Number(T.tot) || 0;
    if (T.alleenStop || T.gestart) { if (T.alleenStop && !laadt) return uit; van = nu; }
    else if (van < nu) { if (T.schuift) tot += nu - van; van = nu; }   // wacht op de auto: begin en eind schuiven mee
    const kw = laadt && getal(vers.w) > 500 ? vers.w / 1000 : (getal(vers.a) ?? 16) * KW_PER_A;
    // Is er een auto met een doel gekozen, dan nooit meer dan nog nodig is
    const I = g("ev_instellingen") || {}, auto = (I.autos || []).find(a => a.id === I.gekozen), av = getal(I.aanvang);
    let over = auto && av !== null ? Math.max(0, auto.cap * ((av >= 75 ? 100 : getal(I.doel) ?? 100) - av) / 100 / (1 - Math.min(0.3, Math.max(0, (getal(auto.verlies) ?? 10) / 100))) - (laadt ? getal(vers.sessie) || 0 : 0)) * 1000 : Infinity;
    for (let ts = Math.floor(van / Q) * Q; ts < tot && over > 0.5; ts += Q) {
        const e = Math.min(over, kw * 1000 * (Math.min(tot, ts + Q) - Math.max(van, ts)) / 3600000); if (e > 0) { wh.set(ts, e); over -= e; }
    }
    if (wh.size) uit.tekst = los || (over === Infinity ? "Laadpaal: gepland tot de stoptijd, is de auto eerder vol dan wordt het minder" : "");
    return uit;
};
// ---- laadpaal: einde ----
