// Externe apparaten voor de app (build 78). Bericht robosoft/ress/apparaten (retained): los van de ruwe berichten op robosoft/apparaat/#, die de app niet nodig heeft.
// Opdrachten robosoft/ress/apparaten/cmd: koppel, ontkoppel, naam en opslaan, alleen voor een Beheerder met naam en pincode; de toegangsmodule controleert dat hier, wat de app ook toont.
// "id" is het nummer van de opdracht, het apparaat heet "apparaat". Uitgangen: 1 naar de app, 2 instellingen bewaren.
const nu = Date.now();
const bericht = (uit) => {
    const { tijd, gemaakt, ...auto } = uit.auto, zonder = ({ tijd, ...x }) => x;
    return { v: 1, apparaten: uit.apparaten.map(zonder), nieuw: uit.nieuw, auto: Object.assign(auto, { autos: uit.auto.autos.map(zonder) }) };
};
// Bij een wijziging, en anders elke 5 minuten; hoe vaak het echt gaat bepaalt de open pagina (naar-app.js)
const stuur = (uit, meteen) => {
    const b = bericht(uit), s = JSON.stringify(b);
    if (!meteen && s === context.get("laatst") && nu - (context.get("ts") || 0) < 297000) return null;
    context.set("laatst", s); context.set("ts", nu);
    return { topic: "robosoft/ress/apparaten", retain: true, payload: JSON.stringify(Object.assign(b, { ts: nu })) };
};
if (!msg.app) { const m = stuur(ESP32({}, true).uit, false); return m ? [m, null] : null; }

const p = msg.payload || {}, T = global.get("ressToegang"), nee = (code, fout) => [{ app: msg.app, antwoord: { ok: false, code, fout } }, null];
if (!["koppel", "ontkoppel", "naam", "opslaan"].includes(p.actie)) return nee("onbekend", "Onbekende opdracht.");
if (T && T.status().actieveBeheerders > 0) {   // zonder toegangsmodule of Beheerder is ook het dashboard open
    const b = p.beheerder || {}, r = b.naam && b.pincode ? T.controleerBeheerder(b.naam, String(b.pincode)) : { ok: false, fout: "Vul de naam en pincode van een Beheerder in." };
    if (!r.ok) return nee(/geblokkeerd/i.test(r.fout) ? "geblokkeerd" : /pincode onjuist/i.test(r.fout) ? "pincode" : "beheerder", r.fout);
}
const r = ESP32({ actie: p.actie, id: p.apparaat, naam: p.naam, velden: { geldigUur: p.geldigUur } }, true);
return [[{ app: msg.app, antwoord: { ok: r.ok === true, code: r.ok ? null : "velden", fout: r.ok ? null : r.tekst, tekst: r.ok ? r.tekst : null } }, ...(r.ok ? [stuur(r.uit, true)] : [])], r.ok ? { actie: "opslaan", payload: true } : null];
