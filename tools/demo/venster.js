// Draait in het venster met het dashboard: vervangt adresbalk, server en toegangsmodule. De schermen zelf zijn onveranderd.
(() => {
    const ouder = window.parent.__schil, EchteDate = window.Date;
    // Opslag kan geblokkeerd zijn als het bestand rechtstreeks geopend wordt
    for (const naam of ["localStorage", "sessionStorage"]) {
        try { window[naam].getItem("x"); } catch (e) {
            const m = new Map();
            Object.defineProperty(window, naam, { configurable: true, value: { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, get length() { return m.size; } } });
        }
    }
    // De templates zien de klok van de demo; Vue en Vuetify houden de echte (zij krijgen EchteDate mee in schil.js)
    window.__EchteDate = EchteDate;
    window.Date = class extends EchteDate { constructor(...a) { if (a.length) super(...a); else super(ouder.nu()); } static now() { return ouder.nu(); } };

    const luisteraars = new Map();
    const socket = {
        id: "demo", connected: false,
        on(n, f) { if (!luisteraars.has(n)) luisteraars.set(n, new Set()); luisteraars.get(n).add(f); return socket; },
        once(n, f) { const g = (...a) => { socket.off(n, g); f(...a); }; g.bron = f; return socket.on(n, g); },
        off(n, f) { if (n === undefined) luisteraars.clear(); else if (!f) luisteraars.delete(n); else { const s = luisteraars.get(n); if (s) for (const g of [...s]) if (g === f || g.bron === f) s.delete(g); } return socket; },
        emit(n, ...a) { ouder.stuur({ soort: "socket", naam: n, a: JSON.parse(JSON.stringify(a)) }); return socket; },
        connect() { return socket; }, disconnect() { return socket; }, close() { return socket; }, hasListeners: n => luisteraars.has(n), io: { on() {}, off() {}, engine: {} },
    };
    socket.removeListener = socket.off; socket.removeAllListeners = socket.off; socket.addEventListener = socket.on; socket.open = socket.connect; socket.listeners = n => [...(luisteraars.get(n) || [])];
    const binnen = (n, a) => { const s = luisteraars.get(n); if (s) for (const f of [...s]) f(...a); };
    window.__demo = {
        binnen,
        verbinding() { setTimeout(() => { socket.connected = true; binnen("connect", []); ouder.stuur({ soort: "verbind" }); }, 0); return socket; },
        opzet: async () => ({ ok: true, status: 200, url: (location.origin === "null" ? "file://" : location.origin) + "/dashboard/_setup", json: async () => ({ RED: { httpAdminRoot: "/", httpNodeRoot: "/" }, socketio: { path: "/dashboard/socket.io" } }) }),
        // Adressen in het geheugen: een los bestand heeft geen adresbalk per pagina
        geschiedenis() {
            let i = 0; const lijst = [{ l: "/dashboard/ess", s: {} }], f = new Set();
            const ga = (d) => { const van = lijst[i].l, j = Math.min(lijst.length - 1, Math.max(0, i + d)); if (j === i) return; i = j; f.forEach(x => x(lijst[i].l, van, { delta: d, direction: d > 0 ? "forward" : "back", type: "pop" })); };
            return { base: "", get location() { return lijst[i].l; }, get state() { return lijst[i].s; }, push(l, s) { lijst.splice(++i, lijst.length, { l, s: Object.assign({ position: i }, s) }); }, replace(l, s) { lijst[i] = { l, s: Object.assign({ position: i }, s) }; }, go: ga, listen(x) { f.add(x); return () => f.delete(x); }, createHref: l => "#" + l, destroy() { f.clear(); } };
        },
        set naar(adres) { ouder.startscherm(String(adres)); },
    };
    window.ressHerlaad = () => ouder.herlaad();
    const echteFetch = window.fetch;
    window.fetch = async (adres, opties) => {
        const m = /__toegang(\/[a-z-]*)/.exec(String(adres)); if (!m) return echteFetch(adres, opties);
        const d = ouder.toegang(m[1], opties && opties.body ? JSON.parse(opties.body) : null);
        return new Response(JSON.stringify(d), { status: d.status403 ? 403 : 200, headers: { "Content-Type": "application/json" } });
    };
    window.addEventListener("beforeunload", (e) => e.stopImmediatePropagation(), true);
})();
