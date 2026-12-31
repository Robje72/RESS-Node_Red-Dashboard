// Nagebootste klok van de demo. Moet als eerste geladen worden: de flows en de dashboard-nodes lezen Date hier vandaan.
const EchteDate = globalThis.Date;
export const klok = { nu: EchteDate.now(), echt: EchteDate };

class DemoDate extends EchteDate {
    constructor(...a) { if (a.length) super(...a); else super(klok.nu); }
    static now() { return klok.nu; }
}

// toLocale...String met een tijdzone maakt elke keer een nieuwe Intl.DateTimeFormat (traag). De flows doen dat honderden keren
// per stap, daarom hier met een geheugen per taal en opties.
const formaten = new Map();
const formaat = (soort, taal, opties) => {
    const k = soort + "|" + taal + "|" + JSON.stringify(opties || null);
    let f = formaten.get(k);
    if (!f) {
        const o = Object.assign({}, opties);
        const datum = ["weekday", "year", "month", "day", "dateStyle"].some(x => o[x] !== undefined);
        const tijd = ["hour", "minute", "second", "dayPeriod", "fractionalSecondDigits", "timeStyle"].some(x => o[x] !== undefined);
        if (soort !== "tijd" && !(soort === "beide" ? datum || tijd : datum)) Object.assign(o, { year: "numeric", month: "numeric", day: "numeric" });
        if (soort !== "datum" && !(soort === "beide" ? datum || tijd : tijd)) Object.assign(o, { hour: "numeric", minute: "numeric", second: "numeric" });
        formaten.set(k, f = new Intl.DateTimeFormat(taal, o));
    }
    return f;
};
const maak = (soort) => function (taal, opties) { return Number.isNaN(this.getTime()) ? "Invalid Date" : formaat(soort, taal, opties).format(this); };
EchteDate.prototype.toLocaleDateString = maak("datum");
EchteDate.prototype.toLocaleTimeString = maak("tijd");
EchteDate.prototype.toLocaleString = maak("beide");

const getallen = new Map();
Number.prototype.toLocaleString = function (taal, opties) {
    const k = taal + "|" + JSON.stringify(opties || null); let f = getallen.get(k);
    if (!f) getallen.set(k, f = new Intl.NumberFormat(taal, opties));
    return f.format(this);
};

globalThis.Date = DemoDate;
