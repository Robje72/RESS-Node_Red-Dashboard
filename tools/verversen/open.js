// Houdt bij welke pagina's op een scherm open staan (build 68), voor "Alleen de open pagina verversen" in Instellingen > 8. Verversen.
// Elke browser meldt zijn pagina zelf (template "Meld de open pagina"), bij wisselen, weer zichtbaar worden en verbinden.
// Een browser die nog niets gemeld heeft telt als "alles open": dan wordt er te veel verstuurd, nooit te weinig.
// Resultaat in global ress_open { alles, paginas: [], vers: { pagina: tot wanneer alles door mag }, schermen }
// Uitgangen: 1 naar de poorten  2 vraag aan de browsers om zich te melden
const PAGINAS = ["ess", "tijdlijn", "laadpaal", "jkbms", "accugezondheid", "statistieken", "instellingen"];
const nu = Date.now(), id = msg._client && msg._client.socketId, p = msg.payload;
let clients = context.get("clients") || {}, geopend = null, vraag = null, alleVooraf = false;
const vers = Object.fromEntries(Object.entries((global.get("ress_open") || {}).vers || {}).filter(x => x[1] > nu));
if (msg.topic === "start") {   // na een herstart of deploy: opnieuw laten melden, tot dan alles open
    clients = {}; context.set("start", nu); vraag = { payload: { meld: nu } };
} else if (p === "connect" || p === "lost") {
    if (!id) context.set("zonderId", true);
    else if (p === "lost") delete clients[id];
    else if (clients[id] === undefined) clients[id] = null;
} else if (msg.topic === "ress-open" && p && typeof p === "object") {
    if (!id) context.set("zonderId", true);
    else {
        const nieuw = p.zichtbaar && PAGINAS.includes(p.pagina) ? p.pagina : "", vorig = clients[id];
        clients[id] = nieuw;
        if (nieuw && nieuw !== vorig) geopend = nieuw;
        if (nieuw && p.klik) vers[nieuw] = nu + 8000;
    }
} else if (msg.topic === "ress-vooraf") {   // een scherm laadt alle pagina's vooraf (build 70): de poorten geven hun laatste gegevens door
    if (nu - (context.get("vooraf") || 0) < 5000) return null;
    context.set("vooraf", nu); alleVooraf = true;
} else if (msg.topic !== "klop") return null;   // andere meldingen van het dashboard ($pageview en dergelijke)
context.set("clients", clients);
const alle = Object.values(clients), alles = Boolean(context.get("zonderId")) || alle.includes(null) || nu - (context.get("start") || 0) < 30000;
const paginas = [...new Set(alle.filter(Boolean))];
global.set("ress_open", { alles, paginas, vers, schermen: alle.length });
node.status({ fill: paginas.length || alles ? "green" : "grey", shape: "dot", text: `${alle.length} ${alle.length === 1 ? "scherm" : "schermen"} · ${alles ? "alles open" : paginas.join(", ") || "geen pagina open"}` });
return [alleVooraf ? { topic: "ress-ververs", pagina: "*" } : msg.topic === "klop" || geopend ? { topic: "ress-ververs", pagina: geopend } : null, vraag];
