// Wekelijks vol laden: instelling en uitleg bij Instellingen > 4 (build 74, uit tools/balans/instellen.js). Gedeeld door 4.0 (scherm) en 6.0 (app).
// Opslaan: { actie: "opslaan", velden: { aan, dag (0 = zondag .. 6 = zaterdag), maxDagen (7..14) } }. Geeft { uit, ok, tekst }: ok is null zonder opdracht.
const BALANS = (p, APP) => {
    const nu = Date.now(), TZ = global.get("ess_tijdzone") || "Europe/Amsterdam";
    const taal = APP ? "nl" : (global.get("ui_taal") || "nl"), woord = (global.get("ui_vertalingen") || {})[taal] || {};
    const tr = (t, v) => Object.entries(v || {}).reduce((a, [k, x]) => a.split("{" + k + "}").join(x), woord[t] || t);
    const DAGEN = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"];
    let melding = null, ok = null;
    if (p.actie === "opslaan") {
        const v = p.velden || {}, oud = global.get("victron_blok_instellingen") || {}, dag = v.dag === null || v.dag === undefined || v.dag === "" ? null : Number(v.dag), md = Number(v.maxDagen ?? 14);
        if (typeof v.aan !== "boolean") melding = { fout: true, tekst: tr("Niet opgeslagen.") };
        else if (v.aan && !(Number.isInteger(dag) && dag >= 0 && dag <= 6)) melding = { fout: true, tekst: tr("Kies eerst een dag van de week.") };
        else if (!(Number.isInteger(md) && md >= 7 && md <= 14)) melding = { fout: true, tekst: tr("De uiterste termijn is 7 tot en met 14 dagen.") };
        else {
            const st = Object.assign({}, global.get("balans") || {});
            if (v.aan && oud.balansAan !== true) st.sinds = nu;
            if (oud.balansAan !== v.aan || oud.balansDag !== dag || oud.balansMaxDagen !== md) Object.assign(st, { gekozen: null, volTs: null, kosten: null, door: null });
            global.set("balans", st);
            global.set("victron_blok_instellingen", Object.assign({}, oud, { balansAan: v.aan, balansDag: dag, balansMaxDagen: md }));
            melding = { fout: false, tekst: tr("Opgeslagen.") };
        }
        ok = !melding.fout;
    }
    const vi = global.get("victron_blok_instellingen") || {}, st = global.get("balans") || {};
    const datum = (x) => new Date(typeof x === "string" ? x + "T12:00:00Z" : x).toLocaleDateString(taal, { timeZone: TZ, weekday: "long", day: "numeric", month: "long" });
    const tijd = (x) => new Date(x).toLocaleTimeString("nl-NL", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });
    const euro = (x) => "€ " + Number(x).toFixed(2).replace(".", taal === "en" ? "." : ",");
    const iso = (x) => new Date(x).toLocaleDateString("sv-SE", { timeZone: TZ });
    const aan = vi.balansAan === true, dag = Number.isInteger(vi.balansDag) ? vi.balansDag : null, maxDagen = Math.min(14, Math.max(7, Number(vi.balansMaxDagen) || 14));
    const uiterste = aan ? iso((Number(st.laatsteVol) || Number(st.sinds) || nu) + maxDagen * 86400000) : null;
    const regels = [];
    regels.push(st.laatsteVol ? tr("Laatst echt vol: {d} om {t}", { d: datum(st.laatsteVol), t: tijd(st.laatsteVol) }) + (st.vol && st.vol.mV !== null && st.vol.mV !== undefined ? ", " + tr("celverschil {m} mV", { m: st.vol.mV }) : "") + "." : tr("RESS heeft nog niet gemeten dat de accu echt vol was."));
    let verwacht = null;
    if (aan && dag !== null) {
        if (st.door) {
            const d = { d: datum(st.door.dag || st.door.van), v: datum(st.door.van), k: st.door.kosten != null ? euro(st.door.kosten) : "" };
            regels.push(tr("Doorgeschoven van {v}.", d) + " " + (st.door.reden === "duur" ? tr("Vol laden kost op {d} ongeveer {k} extra en er staat geen laadsessie gepland.", d) : st.door.reden === "leersessie" ? tr("Op {d} was er een leersessie van de accu.", d)
                : st.door.reden === "tijd" ? tr("Op {d} was er niet genoeg tijd om de accu vol te laden.", d) : tr("Op {d} is het niet gelukt om de accu vol te laden.", d)));
        }
        if (st.gekozen) {
            verwacht = st.gekozen;
            regels.push((st.volTs ? tr("Nu verwacht: {d}, vol rond {t}", { d: datum(st.gekozen), t: tijd(st.volTs) }) : tr("Nu verwacht: {d}", { d: datum(st.gekozen) })) + (st.kosten != null ? ", " + tr("ongeveer {k} extra", { k: euro(st.kosten) }) : "") + ".");
        } else if (st.door) regels.push(tr("Nu verwacht: de eerstvolgende geschikte dag, uiterlijk {u}.", { u: datum(uiterste) }));
        else {
            let t = nu; const klaarNa = st.laatsteVol ? iso(Number(st.laatsteVol) + 4 * 86400000) : "";
            for (let i = 0; i < 15; i++, t += 86400000) { const x = iso(t); if ((new Date(x + "T12:00:00Z").getUTCDay() === dag && x > klaarNa) || x >= uiterste) { verwacht = x; break; } }
            if (verwacht) regels.push(tr("Volgende keer: {d}. De tijd volgt als de prijzen van die dag bekend zijn.", { d: datum(verwacht) }));
        }
    } else regels.push(tr("Staat uit."));
    const uit = { type: "balans", aan, dag, dagNaam: dag === null ? null : DAGEN[dag], maxDagen, laatsteVol: Number(st.laatsteVol) || null, celverschilMv: st.vol ? st.vol.mV ?? null : null, uiterste, verwacht, volTs: st.volTs || null, kosten: st.kosten ?? null, doorgeschoven: st.door || null, regels };
    return { uit, ok, tekst: melding ? melding.tekst : "", melding };
};
