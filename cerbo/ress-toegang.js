'use strict';
/*
 * RESS Toegang  (RoboSoftNL 2026 ©)
 *
 * Toegangscontrole voor het Node-RED Dashboard 2.0 op de Cerbo GX, op de server:
 *  - accounts (Beheerder / Gebruiker / Gast) met pincode (alleen als hash bewaard), max 10;
 *    Gebruiker (build 56): bedienen, maar niet Instellingen; Gast: alleen kijken;
 *  - Toegang aanvragen op het startscherm (build 56): een beheerder keurt goed of wijst af, op het dashboard of in de app;
 *  - inloggen en eigen pincode wijzigen vanuit de app via MQTT (tabblad 6.0, build 56);
 *  - Authenticator-code niet opnieuw nodig binnen 1 uur na de laatste activiteit in dezelfde browser (build 58);
 *  - 1.2.2: herkomstcontrole via Sec-Fetch-Site (werkt achter de nginx-proxy van de Cerbo en Tailscale);
 *  - 1.2.3: de app kan de Authenticator-code apart laten controleren, vóór de pincode (alleenCode); het bewijs geldt 5 minuten;
 *  - 1.2.4: het buildnummer van de flows onderin het startscherm (zetBuild, gezet door tabblad 0 vanaf build 64);
 *  - 1.2.5: 'Ander account' op elk invulscherm, ook als het dashboard vergrendeld is (de vergrendelde sessie wordt dan afgemeld).
 *  - 1.4.0: Pincode vergeten: met geboortedatum en controlevraag meteen een nieuwe pincode kiezen (samen als één hash bewaard); weet je ze niet
 *    meer, dan krijgen de beheerders een melding en maken ze een tijdelijke pincode; eerste keer inloggen = eigen pincode kiezen;
 *  - 1.2.8: backups op de Cerbo (hooguit 5) en op USB-stick of SD-kaart, elke nacht een kopie van de geschiedenis naar de SD-kaart, de SD-kaart
 *    controleren en afmelden, en een deel van de app in een backup;
 *  - 1.2.7: importeren vanaf het inlogscherm (na het inloggen als Beheerder) en vanuit de app zolang er nog geen Beheerder is; bij het openen
 *    van een bestand ook de verschillen in account en Toegang.
 *  - 1.2.6: eerste Beheerder vanuit de pop-up van de eerste installatie (/eerste); instellingen exporteren en importeren, versleuteld met de
 *    pincode van de Beheerder; schermbestanden vooraf laden op het startscherm; Demo bekijken (ress-dashboard-demo.html naast dit bestand);
 *  - Authenticator (TOTP, RFC 6238) voor beheerders, max 5 gekoppelde codes;
 *  - sessie blijft geldig zolang het dashboard open is, tot 1 uur daarna (cookie HttpOnly);
 *  - vergrendelen (knop in het zijmenu of automatisch na 5-60 min zonder activiteit): alleen de pincode
 *    ontgrendelt; na 1 uur vergrendeld ook de Authenticator-code (build 55);
 *  - gasten kunnen kijken: de server gooit hun bediening (widget-acties) weg.
 *
 * Installatie (zie INSTALL.md, hoofdstuk 6): dit bestand en ress-toegang-qrcode.js naar /data/home/nodered/.node-red/
 * en in /data/home/nodered/.node-red/settings-user.js:
 *
 *     module.exports = { ...require('./ress-toegang.js') }        // bestaande regels (credentialSecret) laten staan
 *
 * De gegevens staan in ress-toegang.json naast dit bestand (nooit in git zetten).
 * De flows (tabblad 0. Toegang, Instellingen > 5. Toegang, 6.0) praten met global.get("ressToegang").
 * Zolang de hoofdschakelaar (tabblad 0. Toegang) uit staat, verandert er niets aan het dashboard.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { EventEmitter } = require('events');
const zlib = require('zlib'), gzip = require('util').promisify(zlib.gzip), gunzip = require('util').promisify(zlib.gunzip);

const VERSIE = '1.5.1';
const BESTAND = process.env.RESS_TOEGANG_BESTAND || path.join(__dirname, 'ress-toegang.json');
const BASIS = (process.env.RESS_TOEGANG_BASIS || '/dashboard').replace(/\/$/, '');
const API = BASIS + '/__toegang';
const COOKIE = 'ress_sessie';
const CODE_COOKIE = 'ress_code';           // bewijs van een goede Authenticator-code in deze browser (build 58)
const SESSIE_MS = 60 * 60 * 1000;          // 1 uur na het laatste contact met de browser
const CODE_NA_MS = 60 * 60 * 1000;         // langer vergrendeld = ook de Authenticator-code
const MAX_SLOT_MS = 12 * 60 * 60 * 1000;   // langer vergrendeld = sessie weg, opnieuw inloggen
const VERGRENDEL_KEUZES = [5, 10, 15, 30, 60, 0];   // minuten, 0 = nooit
const ROLLEN = ['beheerder', 'gebruiker', 'gast'];
const ROLNAAM = { beheerder: 'Beheerder', gebruiker: 'Gebruiker', gast: 'Gast' };
const MAX_AANVRAGEN = 3;                   // open aanvragen tegelijk
const AANVRAAG_PAUZE_MS = 10 * 60 * 1000;  // 1 aanvraag per 10 minuten per apparaat
const VOORLOPIG_MS = 5 * 60 * 1000;        // tussen Authenticator-code en pincode
const MAX_ACCOUNTS = 10;
const MAX_TOTP = 5;
const MAX_FOUT = 5;                        // 5 keer fout ...
const BLOK_MS = 15 * 60 * 1000;            // ... = 15 minuten geblokkeerd (per account)
const HERSTEL_FOUT = 3;                    // 3 keer fout bij de herstelgegevens ...
const HERSTEL_BLOK_MS = 60 * 60 * 1000;    // ... = een uur wachten, het gewone inloggen blijft werken
const DAG_MS = 24 * 60 * 60 * 1000;        // geldigheid van een melding en van een tijdelijke pincode
const OPGEPAKT_MS = 15 * 60 * 1000;        // zo lang zien andere beheerders een opgepakte melding niet
const VRAGEN = 5;
const BEDIENING = new Set(['widget-action', 'widget-change', 'widget-send']);
const UITGIFTE = 'RoboSoftNL RESS';

let qrcode = null;
try { qrcode = require('./ress-toegang-qrcode.js'); } catch (e) { qrcode = null; }

const gebeurtenis = new EventEmitter();
gebeurtenis.setMaxListeners(50);

// ---------------------------------------------------------------- opslag
function standaard() {
    return { versie: 1, lezers: {}, vins: {}, hoofd: false, pincode: false, auth: false, gast: true, aanvragen: false, vergrendelMin: 15, accounts: [], totp: [] };
}
function laad() {
    try {
        const d = JSON.parse(fs.readFileSync(BESTAND, 'utf8'));
        const c = Object.assign(standaard(), d);
        if (!Array.isArray(c.accounts)) c.accounts = [];
        if (!Array.isArray(c.totp)) c.totp = [];
        for (const k of ['lezers', 'vins']) if (!c[k] || typeof c[k] !== 'object' || Array.isArray(c[k])) c[k] = {};
        if (!VERGRENDEL_KEUZES.includes(c.vergrendelMin)) c.vergrendelMin = 15;
        return c;
    } catch (e) {
        return standaard();
    }
}
let cfg = laad();
function bewaar() {
    const tmp = BESTAND + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(cfg, null, 1), { mode: 0o600 });
    fs.renameSync(tmp, BESTAND);
}
function gewijzigd(soort, melding, niveau) {
    try { bewaar(); } catch (e) { gebeurtenis.emit('melding', { niveau: 'fout', tekst: 'Toegang: opslaan mislukt (' + e.message + ')' }); }
    gebeurtenis.emit('wijziging', { soort });
    if (melding) gebeurtenis.emit('melding', { niveau: niveau || 'info', tekst: melding });
}

// ---------------------------------------------------------------- hulpjes
const nu = () => Date.now();
const nieuwId = () => crypto.randomBytes(6).toString('hex');
function hashPin(pin, zout) { return crypto.scryptSync(String(pin), zout, 32).toString('hex'); }
function pinGoed(acc, pin) {
    if (!acc.pin || !acc.pin.h) return false;
    const a = Buffer.from(hashPin(pin, acc.pin.s), 'hex');
    const b = Buffer.from(acc.pin.h, 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function zetPin(acc, pin) { const s = crypto.randomBytes(16).toString('hex'); acc.pin = { s, h: hashPin(pin, s) }; if (acc.id) acc.pinTs = nu(); }
// Pincode vergeten: geboortedatum en antwoord samen in één hash, nergens leesbaar. Hoofdletters, spaties, leestekens en accenten tellen niet.
const plat = t => String(t || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
function geldigeDatum(d) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d || '')); if (!m) return false;
    const t = new Date(Date.UTC(+m[1], m[2] - 1, +m[3]));
    return +m[1] >= 1900 && t.getUTCMonth() === m[2] - 1 && t.getUTCDate() === +m[3] && t.getTime() < nu();
}
const herstelTekst = (o) => String(o.datum || '') + '|' + plat(o.antwoord);
const geldigePin = p => typeof p === 'string' && /^\d{4,8}$/.test(p);

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function b32enc(buf) {
    let bits = 0, waarde = 0, uit = '';
    for (const b of buf) {
        waarde = (waarde << 8) | b; bits += 8;
        while (bits >= 5) { uit += B32[(waarde >>> (bits - 5)) & 31]; bits -= 5; }
    }
    if (bits > 0) uit += B32[(waarde << (5 - bits)) & 31];
    return uit;
}
function b32dec(s) {
    let bits = 0, waarde = 0; const uit = [];
    for (const ch of String(s).toUpperCase().replace(/[^A-Z2-7]/g, '')) {
        waarde = (waarde << 5) | B32.indexOf(ch); bits += 5;
        if (bits >= 8) { uit.push((waarde >>> (bits - 8)) & 255); bits -= 8; }
    }
    return Buffer.from(uit);
}
function hotp(sleutel, teller) {
    const b = Buffer.alloc(8);
    b.writeUInt32BE(Math.floor(teller / 0x100000000), 0);
    b.writeUInt32BE(teller >>> 0, 4);
    const h = crypto.createHmac('sha1', sleutel).update(b).digest();
    const o = h[19] & 15;
    const c = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
    return String(c % 1000000).padStart(6, '0');
}
function totpGoed(geheim, code) {
    code = String(code || '').replace(/\D/g, '');
    if (code.length !== 6) return false;
    const sleutel = b32dec(geheim);
    const t = Math.floor(nu() / 30000);
    return [-1, 0, 1].some(d => hotp(sleutel, t + d) === code);
}
function otpUri(t) {
    const label = encodeURIComponent('RESS dashboard') + ':' + encodeURIComponent(t.benaming || ('QR code ' + t.id));
    return 'otpauth://totp/' + label + '?secret=' + t.geheim + '&issuer=' + encodeURIComponent(UITGIFTE) + '&algorithm=SHA1&digits=6&period=30';
}
function qrSvg(tekst) {
    if (!qrcode) return null;
    try { const q = qrcode(0, 'M'); q.addData(tekst); q.make(); return q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); }
    catch (e) { return null; }
}
const actieveBeheerders = (lijst) => (lijst || cfg.accounts).filter(a => a.actief && a.rol === 'beheerder').length;
const gekoppeld = () => cfg.totp.filter(t => t.actief).length;
const zoek = id => cfg.accounts.find(a => a.id === id);
function geblokkeerdMin(acc) { const r = (acc.blokTot || 0) - nu(); return r > 0 ? Math.ceil(r / 60000) : 0; }
function fout(acc) {
    acc.fouten = (acc.fouten || 0) + 1;
    if (acc.fouten >= MAX_FOUT) {
        acc.fouten = 0; acc.blokTot = nu() + BLOK_MS;
        gewijzigd('accounts', `Toegang: account "${acc.naam}" 15 minuten geblokkeerd na ${MAX_FOUT} foute pogingen`, 'waarschuwing');
    } else {
        try { bewaar(); } catch (e) { /* stil */ }
    }
}

// ---------------------------------------------------------------- backup van de instellingen maken en importeren (1.2.6)
// Het bestand is versleuteld (AES-256-GCM) met een sleutel uit de pincode van de Beheerder: scrypt over de pincode, vooruit en achteruit achter
// elkaar. Vast zout, zodat dezelfde pincode op elke Cerbo dezelfde sleutel geeft. De sleutel ontstaat bij het inloggen en staat alleen in het
// geheugen bij de sessie: nooit in een bestand, een melding of de browser.
const EXPORT_ZOUT = 'RESS-export-v1';
function exportSleutel(pin) {
    pin = String(pin);
    return new Promise((ok, nok) => crypto.scrypt(pin + [...pin].reverse().join(''), EXPORT_ZOUT, 32, { N: 16384, r: 8, p: 1 }, (e, k) => e ? nok(e) : ok(k)));
}
const sleutelBij = async (s, pin, rol) => { try { s.sleutel = rol === 'beheerder' && geldigePin(String(pin || '')) ? await exportSleutel(pin) : s.sleutel || null; } catch (e) { s.sleutel = null; } };
function versleutel(obj, sleutel) {
    const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', sleutel, iv);
    const d = Buffer.concat([c.update(Buffer.from(JSON.stringify(obj), 'utf8')), c.final()]);
    return { ress: 'instellingen', v: 1, build, gemaakt: new Date().toISOString(), iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64'), data: d.toString('base64') };
}
function ontsleutel(b, sleutel) {
    try {
        const d = crypto.createDecipheriv('aes-256-gcm', sleutel, Buffer.from(String(b.iv), 'base64'), { authTagLength: 16 });
        d.setAuthTag(Buffer.from(String(b.tag), 'base64'));
        return JSON.parse(Buffer.concat([d.update(Buffer.from(String(b.data), 'base64')), d.final()]).toString('utf8'));
    } catch (e) { return null; }
}
let flows = {};                   // { exporteer(), controleer(instellingen), neemOver(instellingen) }, gezet door tabblad 5.0
let importFout = { n: 0, tot: 0 };
const klaarGezet = new Map();     // token -> { data, tot, van }: een gecontroleerd bestand dat op Overnemen wacht (10 minuten)
function maakBackup(sleutel, acc, app) {
    if (typeof flows.exporteer !== 'function') return { ok: false, fout: 'De flows zijn nog niet klaar. Probeer het zo opnieuw.' };
    // Deel van de app (1.2.8): al door de app versleuteld, RESS bewaart het ongewijzigd
    if (app != null && (typeof app === 'function' || JSON.stringify(app).length > MAX_APP)) return { ok: false, code: 'velden', fout: 'Het deel van de app is te groot voor de backup.' };
    const inhoud = { instellingen: flows.exporteer(), toegang: {
        account: { naam: acc.naam, rol: 'beheerder', pin: Object.assign({}, acc.pin) },
        totp: cfg.totp.filter(t => t.actief).map(t => ({ benaming: t.benaming || '', geheim: t.geheim, gemaakt: t.gemaakt })),
        schakelaars: { pincode: !!cfg.pincode, auth: !!cfg.auth, gast: !!cfg.gast, aanvragen: !!cfg.aanvragen, vergrendelMin: cfg.vergrendelMin } } };
    gebeurtenis.emit('melding', { niveau: 'info', tekst: `Backup van de instellingen gemaakt door "${acc.naam}"` });
    return { ok: true, bestand: Object.assign(versleutel(inhoud, sleutel), app != null ? { app } : {}) };
}
async function exporteer(sleutel, acc) {
    const r = maakBackup(sleutel, acc);
    return r.ok ? { ok: true, naam: backupNaam(r.bestand, 1), bestand: r.bestand } : r;
}
// Bestand openen: eerst de sleutels van de sessie, anders de ingevulde pincode. 5 keer fout = 15 minuten wachten.
async function openBestand(b, sleutels, pin, van) {
    if (!b || b.ress !== 'instellingen' || !b.iv || !b.tag || !b.data) return { ok: false, fout: 'Dit is geen backup van RESS.' };
    if (Number(b.v) > 1) return { ok: false, fout: 'Dit bestand komt van een nieuwere versie van RESS. Werk eerst RESS bij.' };
    let d = null;
    for (const k of sleutels) if (k && !d) d = ontsleutel(b, k);
    if (!d && pin) {
        if (importFout.tot > nu()) return { ok: false, code: 'geblokkeerd', min: Math.ceil((importFout.tot - nu()) / 60000), fout: `Te vaak een onjuiste pincode. Wacht nog ${Math.ceil((importFout.tot - nu()) / 60000)} min.` };
        if (geldigePin(String(pin))) d = ontsleutel(b, await exportSleutel(pin));
        if (!d) {
            importFout.n++;
            if (importFout.n >= MAX_FOUT) { importFout = { n: 0, tot: nu() + BLOK_MS }; return { ok: false, code: 'geblokkeerd', min: 15, fout: 'Te vaak een onjuiste pincode. Wacht nog 15 min.' }; }
            return { ok: false, code: 'pincode', fout: 'De pincode past niet bij dit bestand.', over: MAX_FOUT - importFout.n };
        }
        importFout.n = 0;
    }
    if (!d) return { ok: false, code: 'pincode', fout: null };
    if (!d.instellingen || typeof d.instellingen !== 'object' || typeof flows.controleer !== 'function') return { ok: false, fout: 'Dit bestand is niet te lezen.' };
    const r = flows.controleer(d.instellingen, { app: van === 'app' });
    if (r.fouten && r.fouten.length) return { ok: false, code: 'ongeldig', fout: 'Er is niets overgenomen. ' + r.fouten.join(' | ') };
    const a = (d.toegang || {}).account, eigen = a && a.naam ? cfg.accounts.find(x => x.naam.toLowerCase() === String(a.naam).trim().toLowerCase()) : null, tok = crypto.randomBytes(16).toString('hex');
    for (const [t, x] of [...klaarGezet]) if (x.tot < nu()) klaarGezet.delete(t);
    klaarGezet.set(tok, { data: d, tot: nu() + 10 * 60000, van });
    return { ok: true, token: tok, gemaakt: b.gemaakt || null, build: b.build || '', regels: r.regels, overgeslagen: r.overgeslagen || [], app: b.app === undefined ? null : b.app,
        account: a && a.naam ? { naam: a.naam, bestaat: cfg.accounts.some(x => x.naam.toLowerCase() === String(a.naam).toLowerCase()), codes: ((d.toegang || {}).totp || []).length, regels: toegangVerschil(d.toegang, eigen) } : null };
}
// Wat er bij het account en Toegang wijzigt als het account meegaat (1.2.7), voor de lijst met verschillen
function toegangVerschil(t, eigen) {
    const a = t.account, w = t.schakelaars || {}, uit = [], aan = b => b ? 'aan' : 'uit', rol = r => ({ beheerder: 'Beheerder', gebruiker: 'Gebruiker' }[r] || 'Gast');
    if (!eigen) uit.push({ l: 'Account van de Beheerder', nu: '-', w: String(a.naam).trim().slice(0, 20) });
    else {
        if (eigen.rol !== 'beheerder' || !eigen.actief) uit.push({ l: 'Account van de Beheerder', nu: rol(eigen.rol), w: 'Beheerder' });
        if (!a.pin || !eigen.pin || eigen.pin.h !== a.pin.h) uit.push({ l: 'Pincode van de Beheerder', nu: '••••', w: 'uit het bestand' });
    }
    const nieuw = (Array.isArray(t.totp) ? t.totp : []).filter(x => x && !cfg.totp.some(y => y.geheim === x.geheim)).length;
    if (nieuw) uit.push({ l: 'Authenticator-codes', nu: String(cfg.totp.length), w: String(Math.min(MAX_TOTP, cfg.totp.length + nieuw)) });
    if ((w.pincode === true || w.auth === true) && !cfg.pincode) uit.push({ l: 'Pincode vragen', nu: 'uit', w: 'aan' });
    if (typeof w.gast === 'boolean' && w.gast !== !!cfg.gast) uit.push({ l: 'Gastaccounts toestaan', nu: aan(cfg.gast), w: aan(w.gast) });
    if (typeof w.aanvragen === 'boolean' && w.aanvragen !== !!cfg.aanvragen) uit.push({ l: 'Toegang aanvragen', nu: aan(cfg.aanvragen), w: aan(w.aanvragen) });
    const min = v => v ? v + ' min' : 'Nooit';
    if (VERGRENDEL_KEUZES.includes(w.vergrendelMin) && w.vergrendelMin !== cfg.vergrendelMin) uit.push({ l: 'Automatisch vergrendelen na', nu: min(cfg.vergrendelMin), w: min(w.vergrendelMin) });
    return uit;
}
function neemOver(tok, metAccount, van, door) {
    const k = klaarGezet.get(String(tok || ''));
    if (!k || k.tot < nu() || k.van !== van) return { ok: false, fout: 'Kies het bestand opnieuw.' };
    klaarGezet.delete(String(tok));
    const r = flows.neemOver(k.data.instellingen, { app: van === 'app' });
    if (!r || !r.ok) return { ok: false, fout: (r && r.fout) || 'Overnemen is niet gelukt. Er is niets gewijzigd.' };
    const t = k.data.toegang || {}, a = t.account;
    let account = null;
    const geldig = a && typeof a.naam === 'string' && a.naam.trim() && a.naam.trim().length <= 20 && a.pin && /^[0-9a-f]{64}$/.test(String(a.pin.h)) && /^[0-9a-f]{8,64}$/.test(String(a.pin.s));
    if (geldig && metAccount) {
        const oud = cfg.accounts.find(x => x.naam.toLowerCase() === a.naam.trim().toLowerCase());
        if (oud) { oud.pin = { s: a.pin.s, h: a.pin.h }; oud.pinTs = nu(); delete oud.nieuwPin; herstelKlaar(oud); oud.rol = 'beheerder'; oud.actief = true; delete oud.aangevraagd; delete oud.toelichting; account = oud; }
        else if (cfg.accounts.length < MAX_ACCOUNTS) { account = { id: nieuwId(), naam: a.naam.trim(), rol: 'beheerder', actief: true, laatst: null, fouten: 0, blokTot: 0, pin: { s: a.pin.s, h: a.pin.h } }; cfg.accounts.push(account); }
        for (const x of Array.isArray(t.totp) ? t.totp : []) {
            if (cfg.totp.length >= MAX_TOTP || !/^[A-Z2-7]{16,64}$/.test(String(x.geheim)) || cfg.totp.some(y => y.geheim === x.geheim)) continue;
            cfg.totp.push({ id: nieuwId(), benaming: String(x.benaming || '').slice(0, 40), geheim: x.geheim, gemaakt: Number(x.gemaakt) || nu(), actief: true, gekoppeld: nu() });
        }
        const w = t.schakelaars || {};
        if (typeof w.gast === 'boolean') cfg.gast = w.gast;
        if (typeof w.aanvragen === 'boolean') cfg.aanvragen = w.aanvragen;
        if (VERGRENDEL_KEUZES.includes(w.vergrendelMin)) cfg.vergrendelMin = w.vergrendelMin;
        if (w.pincode === true || w.auth === true) cfg.pincode = true;
        if (w.auth === true && gekoppeld()) cfg.auth = true;
    }
    gewijzigd('alles', `Instellingen geïmporteerd${door ? ' (' + door + ')' : ''}`);
    return { ok: true, account: account ? { id: account.id, naam: account.naam } : null, aantal: r.aantal || 0 };
}
// De beheerder bij een pincode, voor exporteren zonder sessiesleutel (Toegang of Pincode vragen uit) en vanuit de app
function beheerderBijPin(pin, o) {
    const l = cfg.accounts.filter(a => a.actief && a.rol === 'beheerder' && (!o || !(o.id || o.naam) || a === zoekAccount(o)));
    if (!l.length) return { fout: 'Er is geen actieve Beheerder.' };
    const vrij = l.filter(a => !geblokkeerdMin(a));
    if (!vrij.length) return { fout: `Geblokkeerd, probeer het over ${geblokkeerdMin(l[0])} min opnieuw`, code: 'geblokkeerd' };
    const acc = vrij.find(a => pinGoed(a, pin));
    if (acc) { acc.fouten = 0; return { acc }; }
    vrij.forEach(fout);
    return { fout: 'Pincode onjuist', code: 'pincode' };
}
const GEEN_BEHEERDER = { ok: false, code: 'beheerder', fout: 'Vul de naam en pincode van een Beheerder in.' };   // telt niet als onjuiste pincode
async function appExport(o) {
    if (!(o || {}).pincode && actieveBeheerders()) return GEEN_BEHEERDER;
    const b = beheerderBijPin(String((o || {}).pincode || ''), o);
    return b.acc ? exporteer(await exportSleutel(o.pincode), b.acc) : { ok: false, code: b.code || 'geweigerd', fout: b.fout };
}
// Kwam de eerste Beheerder uit het bestand, dan gaan Toegang en Pincode vragen meteen aan
function eersteAan(r) {
    if (r.ok && actieveBeheerders()) { cfg.hoofd = true; cfg.pincode = true; gewijzigd('schakelaars', 'Toegang: aangezet bij de eerste installatie'); setTimeout(opruimen, 3000).unref(); }
    return r;
}
async function appImport(o) {
    o = o || {};
    if (o.backup && !o.token) {   // een backup van de Cerbo, stick of kaart in plaats van een bestand (1.2.8)
        if (!o.pincode && actieveBeheerders()) return GEEN_BEHEERDER;
        const r = await opslag.doe('ophalen', { plek: String(o.backup.plek || ''), naam: String(o.backup.naam || '') });
        if (!r.ok) return r;
        o = Object.assign({}, o, { bestand: r.bestand });
    }
    if (!actieveBeheerders()) {   // eerste installatie (1.2.7): net als op het dashboard zonder Beheerder, met de pincode van het bestand
        if (!o.token) return openBestand(o.bestand, [], o.bestandPincode, 'app');
        return eersteAan(neemOver(o.token, true, 'app', 'app'));
    }
    if (!o.pincode) return GEEN_BEHEERDER;
    const b = beheerderBijPin(String(o.pincode || ''), o);
    if (!b.acc) return { ok: false, code: b.code || 'geweigerd', fout: b.fout };
    if (o.token) return neemOver(o.token, o.metAccount === true, 'app', 'app, ' + b.acc.naam);
    return openBestand(o.bestand, [await exportSleutel(o.pincode)], o.bestandPincode, 'app');
}

// Backups en SD-kaart vanuit de app (1.2.8). Altijd met een Beheerder; alleen de lijst mag ook tijdens de eerste installatie.
const APP_OPSLAG = { backups: 'lijst', backupMaken: 'maken', backupOphalen: 'ophalen', backupToevoegen: 'toevoegen', backupKopieren: 'kopieren', backupWissen: 'wissen',
    kaartVergeten: 'kaartVergeten', kaartGezien: 'kaartGezien', kaartAfmelden: 'kaartAfmelden', kaartGebruiken: 'kaartGebruiken', geschiedenisTerug: 'geschiedenisTerug', logDagen: 'logDagen', logDag: 'logDag' };
async function appOpslag(actie, o) {
    o = o || {}; const doen = Object.prototype.hasOwnProperty.call(APP_OPSLAG, actie) ? APP_OPSLAG[actie] : null;
    if (!doen) return { ok: false, code: 'onbekend', fout: 'Onbekende opdracht: ' + actie };
    let acc = null;
    if (actieveBeheerders() || doen !== 'lijst') {
        if (!o.pincode || !actieveBeheerders()) return GEEN_BEHEERDER;
        const b = beheerderBijPin(String(o.pincode), o); if (!b.acc) return { ok: false, code: b.code || 'geweigerd', fout: b.fout };
        acc = b.acc;
    }
    return opslag.doe(doen, { plek: o.plek, naam: o.naamBackup, namen: o.namen, van: o.van, naar: o.naar, bestand: o.bestand, dag: o.dag, alles: o.alles, deel: o.deel === undefined ? 1 : o.deel, door: acc ? (doen === 'maken' ? acc.naam : 'app, ' + acc.naam) : null,
        maker: doen === 'maken' ? async () => maakBackup(await exportSleutel(o.pincode), acc, o.app) : null });
}

// ---------------------------------------------------------------- backups, SD-kaart en kopie van de geschiedenis (1.2.8)
// Backups staan versleuteld op de Cerbo (hooguit 5) en op een USB-stick of SD-kaart, daar alleen in de eigen map ress-backups/. RESS raakt niets anders op de kaart aan,
// houdt geen bestanden open en schrijft altijd eerst een tijdelijk bestand dat daarna de echte naam krijgt. Elke nacht gaat een kopie van de geschiedenis naar de SD-kaart;
// de Cerbo blijft de bron. Na afmelden schrijft RESS niets meer naar de kaart tot "SD-kaart weer gebruiken".
const MAX_BACKUPS = 5, MAX_BESTAND = 1500000, MAX_APP = 64 * 1024, EIGEN_MAP = 'ress-backups';
const NAAM_OK = /^ress-(backup|instellingen)[A-Za-z0-9_() .-]{1,90}\.json$/i;
const GX_UITWERPEN = 'Settings > VRM > microSD / USB > Eject';
let tijdzone;                     // die van RESS (Instellingen), gezet door tabblad 3.0; tot dan die van de Cerbo
function geldigeBackup(b) {
    const b64 = (x, min) => typeof x === 'string' && x.length >= min && /^[A-Za-z0-9+/]+=*$/.test(x);
    if (!b || typeof b !== 'object' || b.ress !== 'instellingen' || !b64(b.iv, 16) || !b64(b.tag, 22) || !b64(b.data, 4) || !Number.isFinite(Date.parse(b.gemaakt))) return 'Dit is geen backup van RESS.';
    if (!(Number(b.v) >= 1)) return 'Dit is geen backup van RESS.';
    return Number(b.v) > 1 ? 'Dit bestand komt van een nieuwere versie van RESS. Werk eerst RESS bij.' : null;
}
const backupId = b => b.iv + '.' + b.tag;
// RESS-Backup_VERSIE_buildN_JJJJ-MM-DD_UUMM.json (1.5.1); een backup van voor build 78 heeft geen versienaam. De oude naam ress-backup_… blijft herkend.
function backupNaam(b, n) {
    const vn = ((/^(.*?)\s*·\s*Build \d+/.exec(String(b.build || '')) || [])[1] || '').replace(/[^A-Za-z0-9.]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30);
    const nr = (/Build (\d+)/.exec(String(b.build || '')) || [])[1] || '0', t = new Date(b.gemaakt).toLocaleString('sv-SE', { timeZone: tijdzone });
    return `RESS-Backup_${vn ? vn + '_' : ''}build${nr}_${t.slice(0, 10)}_${t.slice(11, 13)}${t.slice(14, 16)}${n > 1 ? '-' + n : ''}.json`;
}
function maakOpslag(o) {
    o = o || {};
    const fsp = fs.promises, tijd = o.nu || Date.now, map = o.map || path.join(path.dirname(BESTAND), EIGEN_MAP), statMap = o.statMap || path.join(path.dirname(BESTAND), 'ress-statistieken');
    const MOUNTS = o.mounts || process.env.RESS_MOUNTS || '/proc/mounts', BLOK = o.blok || process.env.RESS_BLOK || '/sys/block', meld = o.meld || (() => {}), TIK = o.tik || 1000;
    const statfs = o.statfs || (p => fsp.statfs(p)), schijfFout = o.schijfFout || null;   // schijfFout: alleen voor de proeven
    const STAAT = path.join(map, 'opslag.json');
    let st = null, flow = {}, stand = null, vorige = null, rij = Promise.resolve(), bezig = 0, mislukt = false, volg = null, volgnr = 0;
    const begin = tijd();

    const lees = p => fsp.readFile(p, 'utf8');
    async function schrijf(doel, tekst) {
        const tmp = `${doel}.${process.pid}-${++volgnr}.tmp`;
        try {
            if (schijfFout) schijfFout(doel);
            const h = await fsp.open(tmp, 'w', 0o600);
            try { await h.writeFile(tekst); await h.sync(); } finally { await h.close(); }
            await fsp.rename(tmp, doel);
        } catch (e) { await fsp.unlink(tmp).catch(() => {}); throw e; }
    }
    // Eén ding tegelijk: afmelden wacht zo vanzelf tot een lopende schrijfactie klaar is
    const omsteBeurt = f => { const r = rij.then(f, f); rij = r.catch(() => {}); return r; };
    async function staat() {
        if (st) return st;
        try { st = JSON.parse(await lees(STAAT)); } catch (e) { st = null; }
        if (!st || typeof st !== 'object') st = {};
        st.door = st.door || {}; st.afgemeld = Array.isArray(st.afgemeld) ? st.afgemeld : [];
        return st;
    }
    async function bewaarStaat() {
        const ids = Object.keys(st.door); ids.slice(0, Math.max(0, ids.length - 100)).forEach(k => delete st.door[k]);
        await fsp.mkdir(map, { recursive: true, mode: 0o700 });
        await schrijf(STAAT, JSON.stringify(st));
    }

    // Aangekoppelde kaarten en sticks: alles onder /run/media (of /media) dat niet op dezelfde schijf staat als het systeem
    async function media() {
        let t = ''; try { t = await lees(MOUNTS); } catch (e) { return []; }
        const echt = s => s.replace(/\\([0-7]{3})/g, (_, x) => String.fromCharCode(parseInt(x, 8)));
        const schijf = d => { const b = path.basename(d); return /^mmcblk/.test(b) ? b.replace(/p\d+$/, '') : b.replace(/\d+$/, ''); };
        const m = t.split('\n').filter(Boolean).map(r => { const k = r.split(' '); return { dev: k[0], pad: echt(k[1] || ''), fs: k[2] || '', opties: (k[3] || '').split(',') }; });
        const intern = new Set(m.filter(x => x.pad === '/' || x.pad === '/data').map(x => schijf(x.dev))), uit = [];
        for (const x of m) {
            const d = schijf(x.dev); if (!(o.mediaPad || /^(\/run)?\/media\//).test(x.pad) || intern.has(d)) continue;
            let soort = 'usb';
            if (/^mmcblk/.test(d)) { const s = await lees(path.join(BLOK, d, 'device/type')).catch(() => 'SD'); if (s.trim() === 'MMC') continue; soort = 'sd'; }
            if (uit.some(y => y.pad === x.pad)) continue;
            uit.push({ plek: path.basename(x.dev), dev: x.dev, soort, pad: x.pad, fs: x.fs, alleenLezen: x.opties.includes('ro'), map: path.join(x.pad, EIGEN_MAP) });
        }
        for (const x of uit) { const n = uit.filter(y => y.soort === x.soort).length; x.naam = (x.soort === 'sd' ? 'SD-kaart' : 'USB-stick') + (n > 1 ? ` (${x.plek})` : ''); }
        return uit;
    }
    const nogErin = async m => (await media()).some(x => x.pad === m.pad && x.dev === m.dev);
    const fout = (code, tekst, extra) => Object.assign({ ok: false, code, fout: tekst }, extra);
    const WEG = m => fout('media', `${m && m.soort === 'sd' ? 'De SD-kaart' : m ? 'De USB-stick' : 'De stick of kaart'} is er niet meer.`);
    const schrijfFout = (e, m) => {
        if (!m) return e.code === 'ENOSPC' ? fout('mislukt', 'Er is geen ruimte meer op de Cerbo.') : fout('mislukt', 'Schrijven op de Cerbo is niet gelukt.');
        const d = m.soort === 'sd' ? 'de SD-kaart' : 'de USB-stick';
        return e.code === 'ENOSPC' ? fout('media', `Er is geen ruimte meer op ${d}.`) : ['ENOENT', 'ENODEV', 'ENXIO'].includes(e.code) ? WEG(m) : fout('media', `RESS kan niet schrijven op ${d}.`);
    };
    async function ruimte(p) {
        try { const s = await statfs(p); if (!(s.blocks > 0)) throw new Error('leeg'); const mb = x => Math.round(x * s.bsize / 104857.6) / 10; return { totaalMb: mb(s.blocks), vrijMb: mb(s.bavail), pct: Math.min(100, Math.max(0, Math.round((1 - s.bavail / s.blocks) * 100))) }; }
        catch (e) { return { totaalMb: null, vrijMb: null, pct: null }; }
    }
    // Mag RESS hier schrijven? Proberen is de enige zekere manier. null = ja, anders 'lezen', 'schrijven', 'rechten' of 'vol'
    async function proef(m) {
        try { await fsp.readdir(m.pad); } catch (e) { return 'lezen'; }
        if (m.alleenLezen) return 'schrijven';
        const p = path.join(m.map, '.ress-proef');
        try {
            await fsp.mkdir(m.map, { recursive: true }); await schrijf(p, 'RESS ' + tijd());
            if (!(await lees(p)).startsWith('RESS ')) return 'lezen';
            await fsp.unlink(p); return null;
        } catch (e) { return e.code === 'ENOSPC' ? 'vol' : ['EACCES', 'EPERM'].includes(e.code) ? 'rechten' : 'schrijven'; }
    }
    const proeven = new Map();
    async function magSchrijven(m, vers) {
        const k = m.dev + '|' + m.pad, v = proeven.get(k); if (!vers && v && tijd() - v.ts < 60000) return v.r;
        const r = await proef(m); proeven.set(k, { ts: tijd(), r }); return r;
    }
    const kaartJson = async m => { try { const j = JSON.parse(await lees(path.join(m.map, 'kaart.json'))); return { nr: typeof j.nummer === 'string' && /^[0-9a-f]{12}$/.test(j.nummer) ? j.nummer : null }; } catch (e) { return { nr: null, fout: !(e instanceof SyntaxError) && e.code !== 'ENOENT' }; } };
    async function isAfgemeld(m) { if (m.soort !== 'sd') return false; const s = await staat(), { nr } = await kaartJson(m); return nr ? s.afgemeld.includes(nr) : !!(s.kaart && s.kaart.afgemeld && !s.kaart.nummer); }

    // ---- lijst van backups ----
    const koppen = new Map();
    async function lijst(p) {
        let namen = []; try { namen = (await fsp.readdir(p)).filter(n => NAAM_OK.test(n)); } catch (e) { if (e.code !== 'ENOENT') throw e; }
        const s = await staat(), uit = [];
        for (const n of namen.sort().reverse().slice(0, 60)) {
            try {
                const vol = path.join(p, n), i = await fsp.stat(vol), k = vol + '|' + i.size + '|' + i.mtimeMs;
                if (i.size > MAX_BESTAND) continue;
                let kop = koppen.get(k);
                if (!kop) {
                    let b = null; try { b = JSON.parse(await lees(vol)); } catch (e) { /* geen backup */ }
                    kop = !b || geldigeBackup(b) ? { weg: true } : { id: backupId(b), gemaakt: new Date(b.gemaakt).toISOString(), build: String(b.build || '').slice(0, 60) };
                    if (koppen.size > 200) koppen.clear(); koppen.set(k, kop);
                }
                if (!kop.weg) uit.push({ id: kop.id, naam: n, gemaakt: kop.gemaakt, build: kop.build, door: s.door[kop.id] || null });
            } catch (e) { /* net gewist */ }
        }
        return uit.sort((a, b) => Date.parse(b.gemaakt) - Date.parse(a.gemaakt));
    }
    const kaal = l => l.map(({ id, ...x }) => x);
    async function plekken() {
        const uit = [Object.assign({ plek: 'cerbo', soort: 'cerbo', naam: 'Cerbo' }, await ruimte(path.dirname(map)), { schrijfbaar: true, reden: null, backups: kaal(await lijst(map).catch(() => [])) })];
        for (const m of await media()) {
            const af = await isAfgemeld(m), p = af ? 'afgemeld' : await magSchrijven(m), r = await ruimte(m.pad);
            uit.push(Object.assign({ plek: m.plek, soort: m.soort, naam: m.naam }, r, { schrijfbaar: !p, reden: af ? 'De SD-kaart is afgemeld.' : p === 'vol' ? 'Er is geen ruimte meer.' : p === 'lezen' ? 'Niet te lezen.' : p ? 'RESS mag hier niet schrijven.' : null, backups: af || p === 'lezen' ? [] : kaal(await lijst(m.map).catch(() => [])) }));
        }
        uit.forEach(x => delete x.pct);
        return uit;
    }
    async function zoekPlek(id, schrijven) {
        if (id === 'cerbo') return { map };
        const m = (await media()).find(x => x.plek === String(id || ''));
        if (!m) return { f: /^(sd[a-z]+|mmcblk)\d/.test(String(id || '')) ? WEG() : fout('ongeldig', 'Deze plek is niet bekend.') };
        if (await isAfgemeld(m)) return { f: fout('media', 'De SD-kaart is afgemeld. Kies eerst SD-kaart weer gebruiken.') };
        if (schrijven) { const p = await magSchrijven(m, true); if (p) return { f: p === 'vol' ? schrijfFout({ code: 'ENOSPC' }, m) : fout('media', `RESS kan niet schrijven op ${m.soort === 'sd' ? 'de SD-kaart' : 'de USB-stick'}.`) }; }
        return { map: m.map, m };
    }
    async function zet(p, b) {   // bestand onder een vrije eigen naam schrijven en teruglezen
        await fsp.mkdir(p.map, p.m ? { recursive: true } : { recursive: true, mode: 0o700 });
        if (p.m && !await nogErin(p.m)) throw Object.assign(new Error('weg'), { code: 'ENODEV' });
        const er = new Set(await fsp.readdir(p.map)); let n = 1; while (er.has(backupNaam(b, n))) n++;
        const naam = backupNaam(b, n), tekst = JSON.stringify(b), vol = path.join(p.map, naam);
        await schrijf(vol, tekst);
        if (await lees(vol) !== tekst) { await fsp.unlink(vol).catch(() => {}); throw Object.assign(new Error('teruglezen'), { code: 'EIO' }); }
        return naam;
    }
    const met = async r => Object.assign({ ok: true, max: MAX_BACKUPS }, r, { plekken: await plekken() });
    const namenVan = o => (Array.isArray(o.namen) ? o.namen : [o.naam]).map(String).slice(0, 60);
    async function pak(p, naam) {
        const l = await lijst(p.map), x = l.find(y => y.naam === String(naam)); if (!x) return null;
        try { return JSON.parse(await lees(path.join(p.map, x.naam))); } catch (e) { return null; }
    }
    const GEEN = fout('ongeldig', 'Deze backup staat er niet meer.'), VOL = vrij => fout('vol', vrij ? `Er is nog plaats voor ${vrij} op de Cerbo.` : `Er staan al ${MAX_BACKUPS} backups op de Cerbo.`, { vrij });
    const acties = {
        async lijst() { return met(); },
        async kaart() { await staat(); return { ok: true, sdKaart: kaart() }; },
        // maker(app) geeft { ok, bestand }; de Beheerder is dan al gecontroleerd
        async maken(o) {
            const p = await zoekPlek(o.plek, true); if (p.f) return p.f;
            if (!p.m && (await lijst(map)).length >= MAX_BACKUPS) return VOL(0);
            const r = await o.maker(); if (!r.ok) return r;
            if (JSON.stringify(r.bestand).length > MAX_BESTAND) return fout('velden', 'De backup is te groot.');
            let naam; try { naam = await zet(p, r.bestand); } catch (e) { return schrijfFout(e, p.m); }
            const s = await staat(); if (o.door) { s.door[backupId(r.bestand)] = String(o.door).slice(0, 20); await bewaarStaat().catch(() => {}); }
            return met({ naam });
        },
        async ophalen(o) { const p = await zoekPlek(o.plek); if (p.f) return p.f; const b = await pak(p, o.naam); return b ? { ok: true, naam: backupNaam(b, 1), bestand: b } : GEEN; },
        async toevoegen(o) {
            const f = geldigeBackup(o.bestand); if (f) return fout('ongeldig', f);
            const b = {}; for (const k of ['ress', 'v', 'build', 'gemaakt', 'iv', 'tag', 'data', 'app']) if (o.bestand[k] !== undefined) b[k] = o.bestand[k];
            if (JSON.stringify(b).length > MAX_BESTAND || (b.app != null && JSON.stringify(b.app).length > MAX_APP)) return fout('ongeldig', 'Dit bestand is te groot voor een backup van RESS.');
            const l = await lijst(map), al = l.find(x => x.id === backupId(b)); if (al) return met({ naam: al.naam, overgeslagen: true });
            if (l.length >= MAX_BACKUPS) return VOL(0);
            try { return met({ naam: await zet({ map }, b), overgeslagen: false }); } catch (e) { return schrijfFout(e); }
        },
        async kopieren(o) {
            if ((o.van === 'cerbo') === (o.naar === 'cerbo')) return fout('ongeldig', 'Kopiëren kan van de Cerbo naar een stick of kaart, of andersom.');
            const van = await zoekPlek(o.van), naar = van.f ? van : await zoekPlek(o.naar, true); if (naar.f) return naar.f;
            const er = new Map((await lijst(naar.map)).map(x => [x.id, x.naam])), gekopieerd = [], overgeslagen = [], doen = [];
            for (const n of namenVan(o)) { const b = await pak(van, n); if (!b) return GEEN; if (er.has(backupId(b))) overgeslagen.push(n); else doen.push([n, b]); }
            if (!naar.m && er.size + doen.length > MAX_BACKUPS) return VOL(Math.max(0, MAX_BACKUPS - er.size));
            try { for (const [n, b] of doen) { await zet(naar, b); gekopieerd.push(n); } } catch (e) { return Object.assign(schrijfFout(e, naar.m), { gekopieerd, overgeslagen }); }
            return met({ gekopieerd, overgeslagen });
        },
        async wissen(o) {
            const p = await zoekPlek(o.plek, o.plek !== 'cerbo'); if (p.f) return p.f;
            const l = await lijst(p.map), namen = namenVan(o); if (!namen.length || namen.some(n => !l.some(x => x.naam === n))) return GEEN;
            try { for (const n of namen) await fsp.unlink(path.join(p.map, n)); } catch (e) { return schrijfFout(e, p.m); }
            return met({ gewist: namen.length });
        },
        async kaartVergeten() { const s = await staat(); if (s.kaart && s.kaart.afgemeld) return fout('ongeldig', 'De SD-kaart is afgemeld.'); s.kaart = null; stand = null; vorige = null; await bewaarStaat(); meld('info', 'SD-kaart: RESS gebruikt de kaart niet meer'); return { ok: true, sdKaart: kaart() }; },
        async kaartGezien() { const s = await staat(); if (!s.kaart || !stand) return fout('media', 'Er is geen SD-kaart.'); s.kaart.gezien = niveau(); await bewaarStaat(); return { ok: true, sdKaart: kaart() }; },
        async kaartAfmelden(o) {
            const m = (await media()).find(x => x.soort === 'sd'); if (!m) return fout('media', 'Er zit geen SD-kaart in de Cerbo.');
            await logSchrijf(m).catch(() => {});   // eerst het logboek afmaken
            const s = await staat(), { nr } = await kaartJson(m);
            s.kaart = s.kaart && s.kaart.nummer === nr ? s.kaart : { nummer: nr }; s.kaart.afgemeld = true;
            if (nr && !s.afgemeld.includes(nr)) s.afgemeld = s.afgemeld.concat(nr).slice(-20);
            try { await bewaarStaat(); } catch (e) { return schrijfFout(e); }
            stand = { aanwezig: true, schrijfbaar: false, magEruit: false, bezig: true }; mislukt = false; vorige = null;
            meld('info', `SD-kaart afmelden${o.door ? ' (' + o.door + ')' : ''}`);
            uitwerpen(m);
            return { ok: true, sdKaart: kaart() };
        },
        async kaartGebruiken() {
            const s = await staat(), m = (await media()).find(x => x.soort === 'sd');
            if (volg) return fout('bezig', 'RESS is de kaart nog aan het afmelden.');
            if (!m) return fout('media', 'De Cerbo ziet de SD-kaart niet. Haal de kaart eruit en plaats hem opnieuw, of herstart de Cerbo.');
            const { nr } = await kaartJson(m); s.afgemeld = s.afgemeld.filter(x => x !== nr); if (s.kaart) delete s.kaart.afgemeld; mislukt = false; proeven.clear();
            await bewaarStaat(); await controle();
            return { ok: true, sdKaart: kaart() };
        },
        async geschiedenisTerug() {
            const m = (await media()).find(x => x.soort === 'sd');
            if (!m || await isAfgemeld(m)) return fout('media', m ? 'De SD-kaart is afgemeld. Kies eerst SD-kaart weer gebruiken.' : 'Er zit geen SD-kaart in de Cerbo.');
            if (typeof flow.neemGeschiedenis !== 'function') return fout('mislukt', 'De flows zijn nog niet klaar. Probeer het zo opnieuw.');
            let n = []; try { n = (await fsp.readdir(path.join(m.map, 'statistieken'))).filter(x => STAT.test(x)).sort(); } catch (e) { if (e.code !== 'ENOENT') return fout('media', 'RESS kan de SD-kaart niet lezen.'); }
            if (!n.length) return fout('media', 'Er staat nog geen kopie van de geschiedenis op de SD-kaart.');
            const uit = { kwartieren: 0, dagen: 0, onleesbaar: 0 };
            const cerboGrens = flow.terugMaanden > 0 ? maandMin(dagVan(tijd()), flow.terugMaanden) : '';
            for (const x of n) {
                if (maandVan(x) < cerboGrens) continue;   // anders gaat het meteen weer weg; het blijft op de kaart staan
                if (REGELS.test(x)) {   // laadgrafieken: alleen de regels die op de Cerbo ontbreken
                    let t; try { t = await lees(path.join(m.map, 'statistieken', x)); } catch (e) { if (!await nogErin(m)) return WEG(m); uit.onleesbaar++; continue; }
                    let hier = ''; try { hier = await lees(path.join(statMap, x)); } catch (e) { /* nog niet op de Cerbo */ }
                    const heeft = new Set(hier.split('\n')), over = t.split('\n').filter(y => y && !heeft.has(y));
                    if (over.length) try { await fsp.mkdir(statMap, { recursive: true }); await schrijf(path.join(statMap, x), over.join('\n') + '\n' + hier); } catch (e) { return fout('mislukt', 'RESS kan de geschiedenis niet op de Cerbo zetten.'); }
                    continue;
                }
                let j; try { j = JSON.parse(await lees(path.join(m.map, 'statistieken', x))); } catch (e) { if (!await nogErin(m)) return WEG(m); uit.onleesbaar++; continue; }
                const r = flow.neemGeschiedenis(x.slice(0, -5), j) || {}; if (r.fout) return fout(r.code || 'mislukt', r.fout);
                uit.kwartieren += r.kwartieren || 0; uit.dagen += r.dagen || 0;
                await new Promise(r => setTimeout(r, 30));   // andere berichten tussendoor laten
            }
            if (typeof flow.klaarGeschiedenis === 'function') flow.klaarGeschiedenis(uit);
            return Object.assign({ ok: true }, uit);
        },
    };

    // ---- SD-kaart: stand, kopie, afmelden ----
    const STAT = /^(\d{4}-\d{2}|dagen_\d{4})\.json$|^laden_\d{4}-\d{2}\.jsonl$/, REGELS = /\.jsonl$/;   // laden_: de laadgrafieken, regel voor regel (1.3.0)
    const niveau = () => !stand ? 0 : stand.probleem === 'vol' ? 100 : (stand.pct || 0) >= 90 ? 90 : 75;
    const gb = mb => (mb >= 1000 ? (mb / 1000).toFixed(1) + ' GB' : Math.round(mb) + ' MB').replace('.', ',');
    const wanneer = ts => ts ? new Date(ts).toLocaleString('nl-NL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: tijdzone }).replace(',', '') : '';
    function kaart() {
        const s = st || {}, k = s.kaart; if (!stand) return null;
        const getal = x => x == null ? null : x, HULP = 'de stappen staan in de installatie-instructies, hoofdstuk 8.';
        if (stand.ongeschikt) return { nummer: null, aanwezig: true, schrijfbaar: false, totaalMb: getal(stand.totaalMb), vrijMb: getal(stand.vrijMb), pct: getal(stand.pct), kopieTs: null, eigenMb: null, kopieMb: null, logboek: { aan: false, van: null, tot: null, mb: null }, probleem: null, sinds: null, gezien: false, stand: 'ongeschikt', magEruit: false, reden: stand.ongeschikt,
            tekst: stand.ongeschikt === 'rechten' ? 'RESS mag niet op deze SD-kaart schrijven. ' + (stand.fat ? 'Op een kaart met FAT of exFAT kan alleen de Cerbo zelf schrijven. Formatteer de kaart eenmalig als ext4: ' : 'Geef RESS een eigen map op de kaart: ') + HULP
                : stand.ongeschikt === 'lezen' ? 'RESS kan deze SD-kaart niet lezen. Plaats een andere kaart.' : stand.ongeschikt === 'vol' ? 'Deze SD-kaart is vol. Maak ruimte of plaats een andere kaart.' : 'RESS kan niet schrijven op deze SD-kaart. Controleer of hij niet op slot staat, of plaats een andere kaart.' };
        if (!k) return null;
        const p = k.afgemeld ? null : stand.probleem || null, kopie = k.kopieTs ? `De laatste kopie van je geschiedenis is van ${wanneer(k.kopieTs)}.` : 'Er is nog geen kopie van je geschiedenis gemaakt.';
        const T = { weg: `RESS vindt de SD-kaart niet meer. ${kopie} Op de Cerbo zelf is niets verloren gegaan. Controleer of de kaart goed in de Cerbo zit.`, lezen: `RESS kan de SD-kaart niet lezen. ${kopie} Op de Cerbo zelf is niets verloren gegaan.`,
            schrijven: `RESS kan niet schrijven op de SD-kaart. ${kopie} Op de Cerbo zelf is niets verloren gegaan.`, vol: `De SD-kaart is vol. ${kopie} Op de Cerbo gaat alles gewoon door.`, vol75: `De SD-kaart is voor ${stand.pct}% vol. Nog ${gb(stand.vrijMb || 0)} van ${gb(stand.totaalMb || 0)} vrij.` };
        return { nummer: k.nummer || null, aanwezig: !!stand.aanwezig, schrijfbaar: !!stand.schrijfbaar, totaalMb: getal(stand.totaalMb), vrijMb: getal(stand.vrijMb), pct: getal(stand.pct),
            kopieTs: k.kopieTs || null, eigenMb: k.eigenMb == null && !maat ? null : Math.round(((k.eigenMb || 0) + (maat ? maat.b / 1048576 : 0)) * 10) / 10, kopieMb: k.kopieMb == null ? null : k.kopieMb, logboek: logStand(), oudste: perMaand && perMaand.length ? perMaand[0][0] : null, bijnaVol: prognose(), probleem: p, sinds: p ? k.sinds || null : null, gezien: !!p && /^vol/.test(p) && (k.gezien || 0) >= niveau(),
            stand: k.afgemeld ? (stand.bezig ? 'afmelden' : 'afgemeld') : 'gebruik', magEruit: !!k.afgemeld && !!stand.magEruit, reden: null,
            tekst: k.afgemeld ? (stand.bezig ? 'RESS is de kaart aan het afmelden. Haal hem er nog niet uit.' : stand.magEruit ? 'Je mag de kaart eruit halen.' : mislukt ? `Afmelden is niet gelukt. Haal de kaart er nog niet uit. Doe het op de GX: ${GX_UITWERPEN}.` : 'De Cerbo gebruikt de kaart weer. Meld hem opnieuw af voordat je hem eruit haalt.') : p ? T[p] : null };
    }
    function uitwerpen(m) {
        let gevraagd = false; try { gevraagd = typeof flow.uitwerpen === 'function' && flow.uitwerpen() !== false; } catch (e) { /* hieronder */ }
        const tot = tijd() + (gevraagd ? 60000 : 0); clearInterval(volg);
        volg = setInterval(async () => {
            const weg = !await nogErin(m); if (!weg && tijd() < tot) return;
            clearInterval(volg); volg = null; if (!stand || !st.kaart || !st.kaart.afgemeld) return;
            stand.bezig = false; stand.magEruit = weg; stand.aanwezig = !weg; mislukt = !weg;
            meld(weg ? 'info' : 'waarschuwing', weg ? 'SD-kaart afgemeld: je mag de kaart eruit halen' : 'SD-kaart: afmelden is niet gelukt');
        }, TIK); if (volg.unref) volg.unref();
    }
    async function controle() {
        if (volg) return;
        const s = await staat(), m = (await media()).find(x => x.soort === 'sd'); kaartPad = m ? m.map : null; let bewaren = false, p = null, r = { totaalMb: null, vrijMb: null, pct: null };
        if (m) {
            const { nr, fout: nietLeesbaar } = await kaartJson(m);
            if (nr ? s.afgemeld.includes(nr) : s.kaart && s.kaart.afgemeld && !s.kaart.nummer) {
                if (!s.kaart || s.kaart.nummer !== nr) { s.kaart = { nummer: nr, afgemeld: true }; await bewaarStaat().catch(() => {}); }
                stand = Object.assign({ aanwezig: true, schrijfbaar: false, magEruit: false }, await ruimte(m.pad)); vorige = null; return;
            }
            p = nietLeesbaar ? 'lezen' : await magSchrijven(m, true); r = await ruimte(m.pad); if (p === 'rechten' && nr) p = 'schrijven';
            // Een kaart waarop RESS nog nooit heeft geschreven is geen probleem, alleen niet te gebruiken: geen pop-up, wel de reden bij Instellingen
            if (p && (s.kaart ? !nr && !(s.kaart.nummer && p === 'lezen') : !(nr && p === 'vol'))) {
                const zeker = p === 'rechten' || vorige === p, bekend = s.kaart && s.kaart.nummer;
                vorige = p; if (bekend && !zeker) return;
                stand = Object.assign({ aanwezig: true, schrijfbaar: false, ongeschikt: p, fat: !/^ext/.test(m.fs) }, r);
                if (zeker && s.ongeschikt !== p) { s.ongeschikt = p; meld('waarschuwing', 'SD-kaart: ' + kaart().tekst.split('. ')[0]); bewaren = true; }
                if (s.kaart) { s.kaart = null; bewaren = true; }
                if (bewaren) await bewaarStaat().catch(() => {});
                return;
            }
            if (!p || p === 'vol') {
                let nummer = nr;
                if (!nr && !p) { nummer = crypto.randomBytes(6).toString('hex'); try { await schrijf(path.join(m.map, 'kaart.json'), JSON.stringify({ ress: 'kaart', nummer, sinds: new Date(tijd()).toISOString() })); } catch (e) { p = e.code === 'ENOSPC' ? 'vol' : 'schrijven'; nummer = null; } }
                if (nummer && (!s.kaart || s.kaart.nummer !== nummer)) { s.kaart = { nummer }; stand = null; vorige = null; maat = null; perMaand = null; bewaren = true; meld('info', 'SD-kaart in gebruik genomen: elke nacht een kopie van de geschiedenis, en het logboek'); }
                if (s.ongeschikt) { delete s.ongeschikt; bewaren = true; }
                if (!p && s.kaart && s.kaart.kopieVol) p = 'vol';
                if (!p && r.pct !== null && r.pct >= 75) p = 'vol75';
                if (r.pct !== null && r.pct < 70 && s.kaart && s.kaart.gezien) { delete s.kaart.gezien; bewaren = true; }
            }
        } else if (s.kaart && s.kaart.afgemeld) { stand = { aanwezig: false, schrijfbaar: false, magEruit: true }; mislukt = false; return; }
        else if (s.kaart) p = 'weg';
        if (!s.kaart) { stand = null; if (bewaren) await bewaarStaat().catch(() => {}); if (gekeken) await cerboLaden(); return; }
        // Pas melden als het twee keer achter elkaar zo is, en niet in de eerste 5 minuten na een start
        const oud = stand && stand.probleem, zeker = !!p && (p === oud || (/^vol/.test(p) && /^vol/.test(oud)) || (vorige === p && tijd() - begin > 300000));
        vorige = p;
        stand = Object.assign({ aanwezig: !!m, schrijfbaar: !!m && !['lezen', 'schrijven'].includes(p), probleem: zeker ? p : null }, r);
        if (stand.probleem ? stand.probleem !== s.kaart.gemeld : !p && s.kaart.gemeld) {
            if (stand.probleem) { s.kaart.sinds = tijd(); s.kaart.gemeld = stand.probleem; if (!/^vol/.test(stand.probleem)) delete s.kaart.gezien; meld('waarschuwing', 'SD-kaart: ' + kaart().tekst.split('. ')[0].replace(/\.$/, '')); }
            else { delete s.kaart.gemeld; delete s.kaart.sinds; meld('info', 'SD-kaart: het probleem is voorbij'); }
            bewaren = true;
        }
        if (bewaren) await bewaarStaat().catch(() => {});
        if (m && (!p || /^vol/.test(p))) { await kopie(m); try { await logSchrijf(m); await logOpruimen(m); await kaartWissen(m); } catch (e) { /* de volgende ronde opnieuw */ } }
    }
    // Hoeveel er in een kwartier of dag is ingevuld: staat op de kaart meer dan op de Cerbo (herstart, lege Cerbo, dagen uit VRM), dan blijft dat van de kaart staan
    const vol = x => x === null || x === undefined ? 0 : typeof x === 'object' ? Object.values(x).reduce((a, y) => a + vol(y), 0) : 1;
    // Bewaartermijn van alles op de kaart (1.5.0). null = nog niet bekend of Onbeperkt: dan is er geen grens. Zolang de flows de keuze niet hebben gegeven wist RESS niets.
    const maandMin = (dag, n) => { const [j, m] = dag.split('-').map(Number), x = j * 12 + m - 1 - n; return Math.floor(x / 12) + '-' + String(x % 12 + 1).padStart(2, '0'); };
    const termijn = () => [1, 2, 5, 0].includes(flow.logJaren) ? flow.logJaren : null;
    const kaartGrens = () => termijn() ? maandMin(dagVan(tijd()), termijn() * 12) : '';
    // Kopie van de geschiedenis: elke nacht na 02:00, en meteen bij een nieuwe kaart. Wat al op de kaart staat en op de Cerbo ontbreekt, blijft op de kaart staan.
    async function kopie(m) {
        const s = await staat(), k = s.kaart, d = new Date(tijd()), z = tijdzone, dag = d.toLocaleDateString('sv-SE', { timeZone: z }), uur = Number(d.toLocaleTimeString('nl-NL', { timeZone: z, hour: '2-digit', hour12: false }).slice(0, 2)) % 24;
        if (!k || !k.nummer || k.afgemeld || (k.kopieTs && (k.kopieDag === dag || uur < 2)) || (k.kopieVol && tijd() - k.poging < 6 * 3600000 && !(stand && stand.vrijMb > 5))) return;
        k.poging = tijd();
        let namen = []; try { namen = (await fsp.readdir(statMap)).filter(x => STAT.test(x)).sort(); } catch (e) { return; }
        if (!namen.length) return;
        const doel = path.join(m.map, 'statistieken'), gedaan = k.bestanden || {}, grens = kaartGrens(), zeker = async (p, x) => { await schrijf(p, x); if (await lees(p) !== x) throw Object.assign(new Error('teruglezen'), { code: 'EIO' }); };
        try {
            if (!await nogErin(m)) return;
            await fsp.mkdir(doel, { recursive: true });
            for (const n of namen) {
                if (maandVan(n) < grens) continue;   // op de kaart al gewist
                const i = await fsp.stat(path.join(statMap, n)), merk = i.size + '|' + Math.round(i.mtimeMs), hier = path.join(doel, n);
                let oud = null; try { oud = await lees(hier); } catch (e) { if (e.code !== 'ENOENT') throw e; }
                if (oud !== null && gedaan[n] === merk) continue;
                if (REGELS.test(n)) {   // regels die op de Cerbo ontbreken blijven op de kaart staan
                    let t = await lees(path.join(statMap, n)); const heeft = new Set(t.split('\n')), over = (oud || '').split('\n').filter(x => x && !heeft.has(x));
                    if (over.length) t = over.join('\n') + '\n' + t;
                    if (t !== oud) await zeker(hier, t);
                    gedaan[n] = merk; await new Promise(r => setTimeout(r, 30)); continue;
                }
                let tekst = await lees(path.join(statMap, n)), nieuw; try { nieuw = JSON.parse(tekst); } catch (e) { continue; }   // een kapot bestand nooit over een goede kopie heen
                if (oud !== null) {
                    let o2 = null; try { o2 = JSON.parse(oud); } catch (e) { await fsp.rename(hier, hier + '.kapot'); }   // een kapotte kopie blijft bewaard, naast de nieuwe
                    const houd = o2 ? Object.keys(o2).filter(x => !(x in nieuw) || vol(o2[x]) > vol(nieuw[x])) : [];
                    if (houd.length) { for (const x of Object.keys(nieuw)) if (!houd.includes(x)) o2[x] = nieuw[x]; tekst = JSON.stringify(o2); }
                }
                if (tekst !== oud) await zeker(hier, tekst);
                gedaan[n] = merk;
                await new Promise(r => setTimeout(r, 30));
            }
            let b = 0, kb = 0; for (const p of [m.map, doel]) for (const n of await fsp.readdir(p)) { const i = await fsp.stat(path.join(p, n)); if (i.isFile()) { b += i.size; if (p === doel) kb += i.size; } }
            k.eigenMb = Math.round(b / 104857.6) / 10; k.kopieMb = Math.round(kb / 104857.6) / 10; k.kopieTs = tijd(); k.kopieDag = dag; k.bestanden = gedaan; delete k.kopieVol;
            await cerboLaden();
        } catch (e) { if (e.code === 'ENOSPC') k.kopieVol = true; k.bestanden = gedaan; }
        await bewaarStaat().catch(() => {});
    }
    const maandVan = n => { const x = /^(?:laden_)?(\d{4}-\d{2})\.jsonl?$/.exec(n); return x ? x[1] : '9999'; };
    // Staat dit bestand van de Cerbo zoals het nu is op de kaart? Zonder kaart in gebruik geldt alleen de termijn van de Cerbo. Tabblad 3.0 vraagt dit voordat er op de Cerbo iets weggaat.
    function opKaart(n) {
        const k = st && st.kaart; if (!gekeken) return false;
        if (!k || !k.nummer || k.afgemeld || (stand && stand.ongeschikt) || maandVan(n) < kaartGrens()) return true;
        if (!stand || !stand.aanwezig || (stand.probleem && !/^vol75/.test(stand.probleem)) || !k.kopieTs || tijd() - k.kopieTs > 2 * 86400000) return false;
        try { const i = fs.statSync(path.join(statMap, n)); return (k.bestanden || {})[n] === i.size + '|' + Math.round(i.mtimeMs); } catch (e) { return e.code === 'ENOENT'; }
    }
    // Laadgrafieken op de Cerbo volgen dezelfde termijn als de rest van de geschiedenis daar
    async function cerboLaden() {
        if (!(flow.terugMaanden > 0)) return; const grens = maandMin(dagVan(tijd()), flow.terugMaanden);
        for (const n of await fsp.readdir(statMap).catch(() => [])) if (REGELS.test(n) && STAT.test(n) && maandVan(n) < grens && opKaart(n)) await fsp.unlink(path.join(statMap, n)).catch(() => {});
    }
    // ---- logboek op de SD-kaart (1.2.9): ress-backups/logboek/JJJJ/JJJJ-MM-DD.jsonl, de dag erna ingepakt (.gz) ----
    // Regels wachten in het geheugen (hooguit 1 MB) en gaan elk kwartier in één keer naar de kaart, bij een fout of start meteen. Er blijft niets open en
    // niemand wacht erop. Zonder kaart of na afmelden is er geen logboek; is de kaart even weg, dan gaat het verder zodra hij terug is.
    const LOGMAP = 'logboek', MAX_BUFFER = o.maxBuffer || 1048576, LOG_DEEL = 60000, DAG_OK = /^\d{4}-\d{2}-\d{2}$/;
    let buffer = [], bytes = 0, kwijt = 0, maat = null, logKwartier = 0, logOpgeruimd = null, gekeken = false;
    const dagVan = ts => new Date(ts).toLocaleDateString('sv-SE', { timeZone: tijdzone });
    const logAan = () => !!(st && st.kaart && !st.kaart.afgemeld && !(stand && stand.ongeschikt));
    // Nooit namen van accounts of toestellen in het logboek: de rol zegt genoeg
    function zonderNamen(t) {
        const wissel = (n, w) => { if (typeof n === 'string' && n.trim().length > 1 && t.includes(n)) t = t.split(n).join(w); };
        for (const a of (cfg && cfg.accounts) || []) wissel(a.naam, a.rol === 'beheerder' ? 'Beheerder' : a.rol === 'gast' ? 'Gast' : 'Gebruiker');
        for (const x of (cfg && cfg.totp) || []) wissel(x.benaming, 'Authenticator');
        return t;
    }
    function log(regel, meteen) {
        if (gekeken && !logAan()) return false;   // geen kaart, afgemeld of niet te gebruiken
        let t; try { t = JSON.stringify(regel, (k, v) => typeof v === 'string' ? zonderNamen(v) : v); } catch (e) { return false; }
        if (t.length > 200000) return false;
        const b = Buffer.byteLength(t) + 1; buffer.push({ ts: Number(regel.t) || tijd(), t, b }); bytes += b;
        while (bytes > MAX_BUFFER) { bytes -= buffer.shift().b; kwijt++; }
        const kw = Math.floor(tijd() / 900000); if (!logKwartier) logKwartier = kw;
        if (meteen || kw !== logKwartier) { logKwartier = kw; omsteBeurt(() => logSchrijf()).catch(() => {}); }
        return true;
    }
    const logPad = (m, dag) => path.join(m.map, LOGMAP, dag.slice(0, 4), dag + '.jsonl');
    async function logSchrijf(m) {
        if (!buffer.length || !logAan()) { if (gekeken && !logAan()) { buffer = []; bytes = 0; } return; }
        m = m || (await media()).find(x => x.soort === 'sd'); if (!m || m.alleenLezen || !st.kaart.nummer || (await kaartJson(m)).nr !== st.kaart.nummer) return;
        const nu_ = buffer; buffer = []; bytes = 0;
        const per = new Map(); if (kwijt) { nu_.unshift({ ts: nu_[0].ts, t: JSON.stringify({ t: nu_[0].ts, s: 'melding', niveau: 'waarschuwing', bron: 'Logboek', tekst: kwijt + ' regels ontbreken: de SD-kaart was te lang weg' }), b: 0 }); kwijt = 0; }
        for (const x of nu_) { const d = dagVan(x.ts); if (!per.has(d)) per.set(d, []); per.get(d).push(x); }
        for (const [d, l] of per) {
            try {
                const p = logPad(m, d), tekst = l.map(x => x.t).join('\n') + '\n';
                if (schijfFout) schijfFout(p);
                await fsp.mkdir(path.dirname(p), { recursive: true });
                const h = await fsp.open(p, 'a+', 0o600);
                try {   // na stroomuitval kan de laatste regel half zijn: dan eerst een nieuwe regel
                    const { size } = await h.stat(); let los = false;
                    if (size) { const b = Buffer.alloc(1); await h.read(b, 0, 1, size - 1); los = b[0] !== 10; }
                    await h.appendFile((los ? '\n' : '') + tekst); await h.datasync();
                } finally { await h.close(); }
                if (maat) { maat.b += Buffer.byteLength(tekst); if (!maat.van || d < maat.van) maat.van = d; if (!maat.tot || d > maat.tot) maat.tot = d; }
                per.delete(d);
            } catch (e) { break; }
        }
        const rest = [].concat(...per.values()); if (rest.length) { buffer = rest.concat(buffer); bytes = buffer.reduce((a, x) => a + x.b, 0); }
    }
    // Alle dagen op de kaart: Map dag -> { b, gz, los }
    async function logLijst(m) {
        const uit = new Map(), basis = path.join(m.map, LOGMAP); let jaren = [];
        try { jaren = (await fsp.readdir(basis)).filter(x => /^\d{4}$/.test(x)); } catch (e) { if (e.code !== 'ENOENT') throw e; }
        for (const j of jaren) for (const n of await fsp.readdir(path.join(basis, j))) {
            const x = /^(\d{4}-\d{2}-\d{2})\.jsonl(\.gz)?$/.exec(n); if (!x) continue;
            const i = await fsp.stat(path.join(basis, j, n)).catch(() => null); if (!i || !i.isFile()) continue;
            const d = uit.get(x[1]) || { b: 0 }; d.b += i.size; d[x[2] ? 'gz' : 'los'] = true; uit.set(x[1], d);
        }
        return new Map([...uit.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1));
    }
    const meet = l => { const d = [...l.keys()]; maat = { b: [...l.values()].reduce((a, x) => a + x.b, 0), van: d[0] || null, tot: d.at(-1) || null, gzB: [...l.values()].reduce((a, x) => a + (x.gz && !x.los ? x.b : 0), 0), gzD: [...l.values()].filter(x => x.gz && !x.los).length }; };
    async function logLees(m, dag) {
        let t = ''; const p = logPad(m, dag);
        try { t = (await gunzip(await fsp.readFile(p + '.gz'))).toString('utf8'); } catch (e) { if (e.code !== 'ENOENT' && !/^Z_/.test(e.code || '')) throw e; }
        try { const x = await lees(p); t += (t && !t.endsWith('\n') ? '\n' : '') + x; } catch (e) { if (e.code !== 'ENOENT') throw e; }
        return t;
    }
    // Elke nacht: gisteren en ouder inpakken. Alleen in logboek/.
    async function logOpruimen(m, alles) {
        const vandaag = dagVan(tijd()), uur = Number(new Date(tijd()).toLocaleTimeString('nl-NL', { timeZone: tijdzone, hour: '2-digit', hour12: false }).slice(0, 2)) % 24;
        if (!maat) meet(await logLijst(m));
        if (!alles && (logOpgeruimd === vandaag || uur < 2)) return;
        const l = await logLijst(m);
        for (const [d, x] of [...l]) {
            if (d >= vandaag) continue;
            if (x.los) {
                const t = await logLees(m, d), z = await gzip(Buffer.from(t)), p = logPad(m, d);
                await fsp.writeFile(p + '.tmp', z, { mode: 0o600 }); if ((await gunzip(await fsp.readFile(p + '.tmp'))).length !== Buffer.byteLength(t)) { await fsp.unlink(p + '.tmp').catch(() => {}); continue; }
                await fsp.rename(p + '.tmp', p + '.gz'); await fsp.unlink(p);
                await new Promise(r => setTimeout(r, 30));
            }
        }
        meet(await logLijst(m)); logOpgeruimd = vandaag; perMaand = null;
    }

    // ---- bewaren op de SD-kaart (1.5.0, 31-12-2026): "alleen wissen als de periode of opslag bereikt is, nooit eerder". Dit is de enige plek waar RESS op de kaart iets
    // van de geschiedenis, de laadgrafieken, het logboek of de metingen van de auto wist: steeds de hele oudste maand. Wat er op de Cerbo gebeurt telt hier niet mee.
    // Periode: hooguit een maand per nacht, zodat een klok die even fout staat niet alles weghaalt. Opslag: boven 90% gebruikt, en alleen als wissen ook echt genoeg oplevert
    // (staat de kaart vol met andere bestanden, dan wist RESS niets). De laatste 12 maanden blijven altijd staan. Backups van de instellingen raakt dit nooit aan.
    const GRENS_PCT = 90, HOUD = 12; let perMaand = null, gewistOp = null, kaartPad = null;
    async function maandLijst(m) {
        const uit = new Map(), bij = (mnd, p, b, s) => { const x = uit.get(mnd) || { b: 0, s: 0, p: [] }; x.b += b; if (s) x.s += b; x.p.push(p); uit.set(mnd, x); };
        for (const [map_, re] of [['statistieken', /^(?:laden_)?(\d{4}-\d{2})\.jsonl?$/], ['auto', /^(\d{4}-\d{2})\.jsonl$/]]) {
            let l = []; try { l = await fsp.readdir(path.join(m.map, map_)); } catch (e) { if (e.code !== 'ENOENT') throw e; }
            for (const n of l) { const x = re.exec(n); if (!x) continue; const p = path.join(m.map, map_, n), i = await fsp.stat(p).catch(() => null); if (i && i.isFile()) bij(x[1], p, i.size, true); }
        }
        for (const [d, x] of await logLijst(m)) for (const [e, er] of [['', x.los], ['.gz', x.gz]]) if (er) bij(d.slice(0, 7), logPad(m, d) + e, x.b / ((x.los ? 1 : 0) + (x.gz ? 1 : 0)));
        return new Map([...uit.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1));
    }
    async function wisMaand(m, mnd, x) {
        for (const p of x.p) await fsp.unlink(p).catch(() => {});
        const p = path.join(m.map, 'statistieken', `dagen_${mnd.slice(0, 4)}.json`);   // dagcijfers staan per jaar bij elkaar
        try { const o2 = JSON.parse(await lees(p)), rest = Object.fromEntries(Object.entries(o2).filter(([d]) => d.slice(0, 7) > mnd)); if (!Object.keys(rest).length) await fsp.unlink(p); else if (Object.keys(rest).length < Object.keys(o2).length) await schrijf(p, JSON.stringify(rest)); } catch (e) { /* geen dagcijfers van dat jaar */ }
    }
    async function kaartWissen(m) {
        const vandaag = dagVan(tijd()), uur = Number(new Date(tijd()).toLocaleTimeString('nl-NL', { timeZone: tijdzone, hour: '2-digit', hour12: false }).slice(0, 2)) % 24;
        let r = await ruimte(m.pad); const krap = r.pct !== null && r.pct > GRENS_PCT;
        if (perMaand && (gewistOp === vandaag || uur < 2) && !krap) return;
        const l = await maandLijst(m), grens = kaartGrens(), naam = x => new Date(x + '-15T12:00:00Z').toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' }), eerste = [...l.keys()][0];
        if (gewistOp !== vandaag && uur >= 2) {
            gewistOp = vandaag;
            if (eerste && grens && eerste < grens) { await wisMaand(m, eerste, l.get(eerste)); l.delete(eerste); meld('info', `SD-kaart: ${naam(eerste)} is ouder dan ${termijn()} jaar en is van de kaart gewist`); }
        }
        if (krap && termijn() !== null) {
            const mag = [...l].filter(([x]) => x < maandMin(vandaag, HOUD - 1)), nodig = (r.pct - GRENS_PCT) / 100 * r.totaalMb * 1048576, kan = mag.reduce((a, [, x]) => a + x.b, 0), weg = [];
            if (kan >= nodig) for (const [x, v] of mag) { if (r.pct === null || r.pct <= GRENS_PCT) break; await wisMaand(m, x, v); l.delete(x); weg.push(x); r = await ruimte(m.pad); }
            if (weg.length) meld('waarschuwing', `SD-kaart bijna vol: ${weg.length === 1 ? naam(weg[0]) + ' is' : naam(weg[0]) + ' tot en met ' + naam(weg.at(-1)) + ' zijn'} van de kaart gewist`);
        }
        perMaand = [...l].map(([x, v]) => [x, v.b, v.s || 0]); meet(await logLijst(m));
    }
    // Wanneer is de kaart bijna vol? Gemeten groei per maand: het logboek (gemiddelde per dag, vanaf 7 dagen) plus de geschiedenis (gemiddelde van hooguit 12 volle maanden).
    // { soort: 'datum', maand } | 'lang' (meer dan 20 jaar) | 'termijn' (de termijn is eerder) | 'nu' | 'onbekend'
    function prognose() {
        if (!perMaand || !perMaand.length || !stand || !(stand.totaalMb > 0) || stand.vrijMb === null) return { soort: 'onbekend' };
        const nu = dagVan(tijd()), mnd = nu.slice(0, 7), over = (stand.totaalMb * GRENS_PCT / 100 - (stand.totaalMb - stand.vrijMb)) * 1048576;
        if (over <= 0) return { soort: 'nu' };
        if (!maat || maat.gzD < 7) return { soort: 'onbekend' };
        const heel = perMaand.filter(([x, , g]) => x < mnd && g).slice(-12), deze = perMaand.find(([x]) => x === mnd);
        const groei = maat.gzB / maat.gzD * 30.4 + (heel.length ? heel.reduce((s, x) => s + x[2], 0) / heel.length : deze ? deze[2] / Number(nu.slice(8)) * 30.4 : 0);
        if (!(groei > 0)) return { soort: 'onbekend' };
        const duur = over / groei, j = termijn(); if (j && maandMin(nu, -Math.ceil(duur)) > maandMin(perMaand[0][0] + '-01', -(j * 12 + 1))) return { soort: 'termijn' };
        return duur > 240 ? { soort: 'lang' } : { soort: 'datum', maand: maandMin(nu, -Math.floor(duur)) };
    }
    const logStand = () => { const mb = maat ? Math.round(maat.b / 104857.6) / 10 : null; return { aan: logAan() && !!(stand && stand.aanwezig && stand.schrijfbaar), van: maat ? maat.van : null, tot: maat ? maat.tot : null, mb }; };
    async function logKaart(o) {
        const m = (await media()).find(x => x.soort === 'sd'); if (!m) return { f: fout('media', 'Er zit geen SD-kaart in de Cerbo.') };
        if (await isAfgemeld(m)) return { f: fout('media', 'De SD-kaart is afgemeld. Kies eerst SD-kaart weer gebruiken.') };
        await logSchrijf(m); return { m };
    }
    acties.logDagen = async () => {
        const { m, f } = await logKaart(); if (f) return f;
        try { const l = await logLijst(m); meet(l); return { ok: true, dagen: [...l].map(([dag, x]) => ({ dag, kb: Math.max(1, Math.round(x.b / 1024)) })) }; } catch (e) { return fout('media', 'RESS kan de SD-kaart niet lezen.'); }
    };
    // Eén dag. Zonder alles: true zonder de metingen per minuut, voor de tijdlijn. Met deel (de app): stukken van hooguit 64 kB, geteld vanaf 1.
    acties.logDag = async o => {
        const dag = String(o.dag || ''); if (!DAG_OK.test(dag)) return fout('ongeldig', 'Deze dag is niet bekend.');
        const { m, f } = await logKaart(); if (f) return f;
        let t; try { t = await logLees(m, dag); } catch (e) { return fout('media', 'RESS kan de SD-kaart niet lezen.'); }
        if (!t) return fout('ongeldig', 'Van deze dag is er geen logboek.');
        const l = t.split('\n').filter(x => x.startsWith('{') && x.endsWith('}') && (o.alles === true || !x.includes('"s":"minuut"')));   // een halve regel overslaan
        if (o.deel === undefined || o.deel === null) return { ok: true, dag, tekst: l.join('\n') + '\n' };
        const delen = ['']; for (const x of l) { if (Buffer.byteLength(delen.at(-1)) + Buffer.byteLength(x) > LOG_DEEL && delen.at(-1)) delen.push(''); delen[delen.length - 1] += x + '\n'; }
        const n = Math.max(1, Math.floor(Number(o.deel)) || 1); return n > delen.length ? fout('ongeldig', 'Dit deel is er niet.') : { ok: true, dag, deel: n, delen: delen.length, tekst: delen[n - 1] };
    };

    // ---- metingen van de auto op de SD-kaart (1.5.0): ress-backups/auto/JJJJ-MM.jsonl. Alleen vaste velden, zonder kenmerk of VIN; zonder kaart vervallen ze. ----
    let autoRij = [];
    function meting(regel) {
        if (gekeken && !logAan()) return false;
        let t; try { t = JSON.stringify(regel); } catch (e) { return false; } if (t.length > 4000) return false;
        autoRij = autoRij.concat({ ts: Number(regel.ts) || tijd(), t }).slice(-2000);
        omsteBeurt(() => autoSchrijf()).catch(() => {}); return true;
    }
    async function autoSchrijf() {
        if (!autoRij.length || !logAan()) return;
        const m = (await media()).find(x => x.soort === 'sd'); if (!m || m.alleenLezen || !st.kaart.nummer || (await kaartJson(m)).nr !== st.kaart.nummer) return;
        const l = autoRij; autoRij = [];
        const per = new Map(); for (const x of l) { const d = dagVan(x.ts).slice(0, 7); per.set(d, (per.get(d) || []).concat(x)); }
        for (const [d, r] of per) {
            try {
                const p = path.join(m.map, 'auto', d + '.jsonl'); if (schijfFout) schijfFout(p); await fsp.mkdir(path.dirname(p), { recursive: true });
                const h = await fsp.open(p, 'a+', 0o600);
                try { const { size } = await h.stat(); let los = false; if (size) { const b = Buffer.alloc(1); await h.read(b, 0, 1, size - 1); los = b[0] !== 10; } await h.appendFile((los ? '\n' : '') + r.map(x => x.t).join('\n') + '\n'); await h.datasync(); } finally { await h.close(); }
            } catch (e) { autoRij = r.concat(autoRij); }
        }
    }

    const veilig = () => omsteBeurt(async () => { await controle(); gekeken = true; await autoSchrijf(); }).catch(() => {});
    let klokken = [];
    return {
        start() { klokken = [setTimeout(veilig, 15000), setInterval(veilig, 300000)]; klokken.forEach(k => k.unref()); },
        stop() { klokken.forEach(k => { clearTimeout(k); clearInterval(k); }); clearInterval(volg); },
        controle: veilig, kaart, opKaart, kaartMap: () => st && st.kaart && !st.kaart.afgemeld && stand && stand.aanwezig && !stand.ongeschikt ? kaartPad : null, max: MAX_BACKUPS, meting, metingNu: () => omsteBeurt(() => autoSchrijf()).catch(() => {}), log, logNu: () => omsteBeurt(() => logSchrijf()).catch(() => {}), logOpruimen: () => omsteBeurt(async () => { const m = (await media()).find(x => x.soort === 'sd'); if (m) { await logOpruimen(m, true); await kaartWissen(m); } }),
        zetFlow(f) {
            flow = f || {}; if (flow.tijdzone) { try { new Date().toLocaleString('sv-SE', { timeZone: flow.tijdzone }); tijdzone = flow.tijdzone; } catch (e) { /* onbekende tijdzone */ } }
            if (!klokken.length) this.start();
            return true;
        },
        async doe(actie, o) {
            if (!Object.prototype.hasOwnProperty.call(acties, actie)) return fout('onbekend', 'Onbekende actie');
            if (bezig >= 20) return fout('bezig', 'De Cerbo is nog bezig. Probeer het zo opnieuw.');
            bezig++;
            try { return await omsteBeurt(() => acties[actie](o || {})); } catch (e) { return fout('mislukt', 'Dit is niet gelukt. Probeer het opnieuw.'); } finally { bezig--; }
        },
    };
}
const opslag = maakOpslag({ meld: (niveau, tekst) => gebeurtenis.emit('melding', { niveau, tekst }) });

// Eerste installatie: de eerste Beheerder maken. Alleen zolang er nog geen actieve beheerder is. Zet Pincode vragen en Toegang meteen aan.
async function eerste(b, req, res) {
    if (actieveBeheerders()) return json(res, 200, { ok: false, fout: 'Er is al een Beheerder. Log in om verder te gaan.' });
    const r = opdracht({ actie: 'nieuw', naam: b.naam, rol: 'beheerder', pincode: String(b.pincode || '') }, 'eerste installatie');
    if (!r.ok) return json(res, 200, { ok: false, fout: r.fout });
    cfg.pincode = true; cfg.hoofd = true; delete zoek(r.id).nieuwPin;   // koos zelf al een pincode
    gewijzigd('schakelaars', 'Toegang: aangezet bij de eerste installatie');
    await maakSessie(req, res, zoek(r.id), String(b.pincode));
    setTimeout(opruimen, 1500).unref();
    return json(res, 200, { ok: true });
}
async function maakSessie(req, res, acc, pin) {
    const tok = crypto.randomBytes(32).toString('hex');
    const s = { id: acc.id, naam: acc.naam, rol: acc.rol, laatst: nu(), actief: nu(), vergrendeld: null, sockets: new Set(), codeTok: codeBewijs(req, acc.id), sleutel: null };
    sessies.set(tok, s);
    raakCode(s);
    await sleutelBij(s, pin, acc.rol);
    zetCookie(req, res, tok);
}

// ---------------------------------------------------------------- sessies
const sessies = new Map();     // token -> { id, naam, rol, laatst, actief, vergrendeld, sockets:Set }
const voorlopig = new Map();   // token -> { id, tot }
const alleSockets = new Set();
let kijkWidgets = new Set();   // widgets die gasten wel mogen gebruiken (taal, statistiekperiode), gezet door tabblad 0

// Vergrendelen kan alleen met toegang en pincode aan (anders is er niets om mee te ontgrendelen)
const slotMogelijk = () => !!(cfg.hoofd && cfg.pincode);
function vergrendel(s, moment) {
    if (!s || s.vergrendeld || !slotMogelijk()) return false;
    s.vergrendeld = moment || nu();
    for (const sock of s.sockets) { try { sock.disconnect(true); } catch (e) { /* al weg */ } }
    s.sockets.clear();
    return true;
}
function slotControle(s) {
    // Automatisch vergrendelen: te lang geen activiteit (ook als het dashboard onzichtbaar was of de computer sliep)
    if (!s || s.vergrendeld || !slotMogelijk() || !cfg.vergrendelMin) return;
    const grens = cfg.vergrendelMin * 60000;
    if (nu() - (s.actief || s.laatst) > grens) vergrendel(s, (s.actief || s.laatst) + grens);
}
function codeNodig(s) {
    if (!(s && s.vergrendeld && cfg.auth && s.rol === 'beheerder')) return false;
    const b = s.codeTok && codeBewijzen.get(s.codeTok);
    return b && b.id === s.id ? nu() - b.actief > CODE_NA_MS : nu() - s.vergrendeld > CODE_NA_MS;
}
function sessieGeldig(s) {
    if (!s) return false;
    if (s.vergrendeld && !slotMogelijk()) s.vergrendeld = null;      // pincode of toegang uitgezet: slot vervalt
    if (s.vergrendeld ? nu() - s.vergrendeld > MAX_SLOT_MS : nu() - s.laatst > SESSIE_MS) return false;
    const acc = zoek(s.id);
    if (!acc || !acc.actief) return false;
    if (acc.rol === 'gast' && !cfg.gast) return false;
    s.rol = acc.rol; s.naam = acc.naam;
    return true;
}
function leesCookies(kop) {
    const uit = {};
    String(kop || '').split(';').forEach(d => { const i = d.indexOf('='); if (i > 0) uit[d.slice(0, i).trim()] = decodeURIComponent(d.slice(i + 1).trim()); });
    return uit;
}
function sessieVan(req) {
    const tok = leesCookies(req.headers && req.headers.cookie)[COOKIE];
    const s = tok && sessies.get(tok);
    if (s && !sessieGeldig(s)) { beeindig(tok); return null; }
    return s ? Object.assign(s, { tok }) : null;
}
// Bewijs van een goede Authenticator-code, per browser (cookie ress_code) en account. Geldig tot 1 uur na de
// laatste activiteit van dat account in die browser; daarna (of in een andere browser) weer de code.
const codeBewijzen = new Map();   // token -> { id, actief }
function codeBewijs(req, id) {
    const tok = leesCookies(req && req.headers && req.headers.cookie)[CODE_COOKIE];
    const b = tok && codeBewijzen.get(tok);
    return b && b.id === id && nu() - b.actief < CODE_NA_MS ? tok : null;
}
function raakCode(s) {
    const b = s && s.codeTok && codeBewijzen.get(s.codeTok);
    if (b && b.id === s.id && !s.vergrendeld) b.actief = Math.max(b.actief, s.actief || 0);
}
const vergeetCode = id => { for (const [t, b] of [...codeBewijzen]) if (b.id === id) codeBewijzen.delete(t); };
function beeindig(tok) {
    const s = sessies.get(tok);
    if (!s) return;
    sessies.delete(tok);
    for (const sock of s.sockets) { try { sock.disconnect(true); } catch (e) { /* al weg */ } }
}
function beeindigWaar(f) { for (const [tok, s] of [...sessies]) if (f(s)) beeindig(tok); }
function opruimen() {
    for (const [tok, s] of [...sessies]) { if (!sessieGeldig(s)) beeindig(tok); else slotControle(s); }
    for (const [tok, v] of [...voorlopig]) if (v.tot < nu()) voorlopig.delete(tok);
    for (const [tok, b] of [...codeBewijzen]) if (nu() - b.actief > CODE_NA_MS) codeBewijzen.delete(tok);
    let weg = false;
    for (const a of cfg.accounts) {
        if (a.vergeten && nu() - a.vergeten.ts >= DAG_MS) { delete a.vergeten; weg = true; }
        if (a.tijdelijk && a.tijdelijk.tot <= nu()) { delete a.tijdelijk; weg = true; }
    }
    if (weg) gewijzigd('accounts');
    if (cfg.hoofd) {
        for (const sock of [...alleSockets]) {
            const s = sessies.get(sock.ressTok);
            if (!s || s.vergrendeld) { try { sock.disconnect(true); } catch (e) { /* al weg */ } }
        }
    }
}
setInterval(opruimen, 60000).unref();

// ---------------------------------------------------------------- pincode vergeten en eerste keer inloggen (build 76)
const instelTokens = new Map();     // token -> { id, soort, pin, tot }: mag nu een pincode en/of herstelgegevens kiezen (5 minuten)
const laatsteHulp = new Map();      // apparaat -> tijd
const tijdelijkGeldig = acc => !!(acc.tijdelijk && acc.tijdelijk.tot > nu());
const tijdelijkGoed = (acc, pin) => tijdelijkGeldig(acc) && pinGoed({ pin: acc.tijdelijk }, String(pin || ''));
const opgepakt = v => !!(v.op && nu() - v.op.ts < OPGEPAKT_MS);
const vergeetOpen = acc => !!(acc.vergeten && nu() - acc.vergeten.ts < DAG_MS && acc.actief && !acc.aangevraagd);
const andereBeheerder = acc => cfg.accounts.some(a => a.id !== acc.id && a.actief && a.rol === 'beheerder');
function herstelKlaar(acc) { delete acc.vergeten; delete acc.tijdelijk; if (acc.herstel) { const h = acc.herstel; acc.herstel = { v: h.v, s: h.s, h: h.h }; } }
// Hoe iemand een vergeten pincode herstelt: 'zelf' (herstelgegevens), 'beheerder' (tijdelijke pincode) of 'nodered' (geen andere weg)
function herstelWeg(acc) {
    const h = acc.herstel, metCode = acc.rol === 'beheerder';
    if (h && !h.dicht && (!metCode || (cfg.auth && gekoppeld()))) return 'zelf';
    return !metCode || andereBeheerder(acc) ? 'beheerder' : 'nodered';
}
function vergeten(id) {
    const acc = zoek(String(id || ''));
    if (!acc || !acc.actief || acc.aangevraagd || (acc.rol === 'gast' && !cfg.gast)) return { ok: false, fout: 'account' };
    const weg = herstelWeg(acc), h = acc.herstel || {};
    return { ok: true, weg, vraag: weg === 'zelf' ? h.v : null, code: weg === 'zelf' && acc.rol === 'beheerder', min: weg === 'zelf' && h.tot > nu() ? Math.ceil((h.tot - nu()) / 60000) : 0,
        hulp: acc.rol !== 'beheerder' || andereBeheerder(acc), open: vergeetOpen(acc) };
}
function instelBegin(acc, soort, pin) {
    for (const [t, x] of [...instelTokens]) if (x.tot < nu() || x.id === acc.id) instelTokens.delete(t);
    const token = crypto.randomBytes(24).toString('hex'), herstel = soort === 'tijdelijk' || (soort !== 'vergeten' && !acc.herstel);
    instelTokens.set(token, { id: acc.id, soort, pin: String(pin || ''), herstel, oud: acc.pin.h, tot: nu() + VOORLOPIG_MS });
    return { token, soort, pincode: soort !== 'bestaand', herstel, later: soort === 'bestaand', magLeeg: herstel && acc.rol === 'gast' };
}
// Wat er na een goede pincode nog moet: eerste keer = eigen pincode kiezen; een bestaand account zonder herstelgegevens wordt erom gevraagd
const instelSoort = acc => acc.nieuwPin ? 'eerste' : !acc.herstel && acc.rol !== 'gast' ? 'bestaand' : null;
// codeOk: de aanroeper heeft de Authenticator-code net gecontroleerd (alleen nodig bij een beheerder)
function herstellen(o, codeOk) {
    const w = vergeten(o.id);
    if (!w.ok) return w;
    if (w.weg !== 'zelf') return { ok: false, fout: 'dicht', weg: w.weg };
    if (w.min) return { ok: false, fout: 'wacht', min: w.min };
    if (w.code && !codeOk) return { ok: false, fout: 'code-opnieuw' };
    const acc = zoek(String(o.id)), h = acc.herstel;
    if (!pinGoed({ pin: h }, herstelTekst(o))) {
        h.n = (h.n || 0) + 1;
        if (h.n >= HERSTEL_FOUT) {
            const weer = h.vorige && nu() - h.vorige < DAG_MS;
            h.n = 0; h.vorige = nu(); h.tot = nu() + HERSTEL_BLOK_MS; if (weer) h.dicht = true;
            gewijzigd('accounts', `Toegang: ${HERSTEL_FOUT} keer verkeerde herstelgegevens bij "${acc.naam}"${weer ? '. Alleen een beheerder kan nog een nieuwe pincode geven' : ', een uur geblokkeerd'}`, 'waarschuwing');
            return weer ? { ok: false, fout: 'dicht', weg: herstelWeg(acc) } : { ok: false, fout: 'wacht', min: 60 };
        }
        try { bewaar(); } catch (e) { /* stil */ }
        return { ok: false, fout: 'herstel', over: HERSTEL_FOUT - h.n };
    }
    h.n = 0;
    return Object.assign({ ok: true }, instelBegin(acc, 'vergeten'));
}
// Nieuwe pincode en/of herstelgegevens vastleggen. Geeft het account en de pincode terug, de aanroeper logt in.
function instellen(o) {
    const k = instelTokens.get(String(o.token || '')), acc = k && k.tot > nu() ? zoek(k.id) : null;
    if (!acc || !acc.actief || acc.pin.h !== k.oud || (k.soort === 'tijdelijk' && !tijdelijkGeldig(acc))) { instelTokens.delete(String(o.token || '')); return { ok: false, fout: 'verlopen' }; }
    const moetPin = k.soort !== 'bestaand';
    if (k.soort === 'bestaand' && o.later === true) { instelTokens.delete(String(o.token)); return { ok: true, acc, pin: k.pin }; }
    const pin = String(o.pincode || ''), leeg = !o.datum && !plat(o.antwoord);
    if (moetPin && !geldigePin(pin)) return { ok: false, fout: 'pin' };
    if (moetPin && k.pin && pin === k.pin) return { ok: false, fout: 'zelfde' };
    const metHerstel = k.herstel && !(leeg && acc.rol === 'gast');
    if (metHerstel) {
        if (!geldigeDatum(o.datum)) return { ok: false, fout: 'datum' };
        if (!Number.isInteger(o.vraag) || o.vraag < 1 || o.vraag > VRAGEN) return { ok: false, fout: 'vraag' };
        if (plat(o.antwoord).length < 2) return { ok: false, fout: 'antwoord' };
    }
    instelTokens.delete(String(o.token));
    if (moetPin) { zetPin(acc, pin); acc.fouten = 0; acc.blokTot = 0; delete acc.nieuwPin; beeindigWaar(s => s.id === acc.id); vergeetCode(acc.id); }
    herstelKlaar(acc);
    if (metHerstel) { const t = {}; zetPin(t, herstelTekst(o)); acc.herstel = { v: o.vraag, s: t.pin.s, h: t.pin.h }; }
    gewijzigd('accounts', k.soort === 'vergeten' ? `Toegang: "${acc.naam}" was de pincode vergeten en heeft met de herstelgegevens een nieuwe gekozen`
        : moetPin ? `Toegang: "${acc.naam}" heeft een eigen pincode gekozen` : `Toegang: "${acc.naam}" heeft herstelgegevens ingevuld`, k.soort === 'vergeten' ? 'waarschuwing' : 'info');
    return { ok: true, acc, pin: moetPin ? pin : k.pin };
}
// Herstelgegevens ook vergeten: alle beheerders krijgen een melding
function hulp(id, apparaat) {
    const w = vergeten(id);
    if (!w.ok) return w;
    if (!w.hulp) return { ok: false, fout: 'nodered' };
    if (w.open) return { ok: true };
    if (cfg.accounts.filter(vergeetOpen).length >= MAX_AANVRAGEN) return { ok: false, fout: 'vol' };
    const vorige = laatsteHulp.get(apparaat) || 0;
    if (nu() - vorige < AANVRAAG_PAUZE_MS) return { ok: false, fout: 'wacht', min: Math.ceil((AANVRAAG_PAUZE_MS - (nu() - vorige)) / 60000) };
    laatsteHulp.set(apparaat, nu());
    const acc = zoek(String(id)); acc.vergeten = { ts: nu() };
    gewijzigd('accounts', `Toegang: "${acc.naam}" is de pincode vergeten. Maak een tijdelijke pincode in Instellingen > 5. Toegang > Accounts of in de app`, 'waarschuwing');
    return { ok: true };
}
const vergetenLijst = () => cfg.accounts.filter(vergeetOpen).map(a => ({ id: a.id, naam: a.naam, rol: a.rol, sinds: a.vergeten.ts, tot: a.vergeten.ts + DAG_MS, opgepaktDoor: opgepakt(a.vergeten) ? a.vergeten.op.naam : null }));
// Wat een beheerder in de pop-up en de balk ziet: niet het eigen account en niet wat een ander net oppakt
const vergetenVoor = s => cfg.accounts.filter(a => vergeetOpen(a) && a.id !== s.id && !(opgepakt(a.vergeten) && a.vergeten.op.id !== s.id)).map(a => ({ id: a.id, naam: a.naam, sinds: a.vergeten.ts, tot: a.vergeten.ts + DAG_MS }));

// ---------------------------------------------------------------- beheer (dashboard, app en flows gebruiken dezelfde regels)
function lijst() {
    return cfg.accounts.filter(a => !a.aangevraagd).map(a => ({
        id: a.id, naam: a.naam, rol: a.rol, actief: !!a.actief, laatst: a.laatst || null, geblokkeerdMin: geblokkeerdMin(a),
        pinTs: a.pinTs || null, herstel: !!a.herstel, tijdelijkTot: tijdelijkGeldig(a) ? a.tijdelijk.tot : null,
    }));
}
function aanvragenLijst() {
    return cfg.accounts.filter(a => a.aangevraagd).map(a => ({ id: a.id, naam: a.naam, toelichting: a.toelichting || '', aangevraagd: a.aangevraagd }));
}
function status() {
    return {
        geinstalleerd: true, versie: VERSIE, hoofd: !!cfg.hoofd, pincode: !!cfg.pincode, auth: !!cfg.auth, gast: !!cfg.gast,
        accounts: cfg.accounts.filter(a => !a.aangevraagd).length, beheerders: cfg.accounts.filter(a => a.rol === 'beheerder').length,
        actieveBeheerders: actieveBeheerders(), gasten: cfg.accounts.filter(a => a.rol === 'gast' && !a.aangevraagd).length,
        gebruikers: cfg.accounts.filter(a => a.rol === 'gebruiker' && !a.aangevraagd).length,
        inactieveGasten: cfg.accounts.filter(a => a.rol === 'gast' && !a.actief && !a.aangevraagd).length,
        aanvragen: !!cfg.aanvragen, openAanvragen: cfg.accounts.filter(a => a.aangevraagd).length, openVergeten: cfg.accounts.filter(vergeetOpen).length,
        authenticators: gekoppeld(), qrCodes: cfg.totp.length, sessies: [...sessies.values()].filter(sessieGeldig).length,
        qrBeschikbaar: !!qrcode, max: { accounts: MAX_ACCOUNTS, totp: MAX_TOTP },
        vergrendelMin: cfg.vergrendelMin, vergrendelKeuzes: VERGRENDEL_KEUZES,
        vergrendeld: [...sessies.values()].filter(x => sessieGeldig(x) && x.vergrendeld).length,
    };
}
const SCHAKELAARS = { hoofd: 'Toegang (hoofdschakelaar)', pincode: 'Pincode vragen', auth: 'Authenticator', gast: 'Gastaccounts toestaan', aanvragen: 'Toegang aanvragen toestaan' };
function zet(naam, waarde, door) {
    if (!(naam in SCHAKELAARS)) return { ok: false, fout: 'Onbekende schakelaar' };
    waarde = waarde === true || waarde === 'true' || waarde === 1 || waarde === 'aan';
    if (waarde && naam === 'hoofd' && !actieveBeheerders()) return { ok: false, fout: 'Maak eerst in Instellingen > 5. Toegang > Accounts een actieve beheerder aan' };
    if (waarde && naam === 'pincode' && !actieveBeheerders()) return { ok: false, fout: 'Maak eerst een actieve beheerder aan' };
    if (waarde && naam === 'auth' && !gekoppeld()) return { ok: false, fout: 'Koppel eerst een Authenticator (Authenticator bijwerken)' };
    if (!waarde && naam === 'pincode' && cfg.auth) return { ok: false, fout: 'Zet eerst de Authenticator uit' };
    if (cfg[naam] === waarde) return { ok: true, status: status() };
    cfg[naam] = waarde;
    if (naam === 'auth' && waarde) cfg.pincode = true;
    if (naam === 'gast' && !waarde) beeindigWaar(s => s.rol === 'gast');
    if (naam === 'hoofd' && waarde) setImmediate(opruimen);
    gewijzigd('schakelaars', `Toegang: ${SCHAKELAARS[naam]} ${waarde ? 'aan' : 'uit'}${door ? ' (' + door + ')' : ''}`);
    return { ok: true, status: status() };
}
function zetVergrendelMin(min, door) {
    min = Number(min);
    if (!VERGRENDEL_KEUZES.includes(min)) return { ok: false, fout: 'Kies 5, 10, 15, 30 of 60 minuten, of nooit' };
    if (cfg.vergrendelMin === min) return { ok: true, status: status() };
    cfg.vergrendelMin = min;
    gewijzigd('schakelaars', `Toegang: automatisch vergrendelen ${min ? 'na ' + min + ' min' : 'nooit'}${door ? ' (' + door + ')' : ''}`);
    return { ok: true, status: status() };
}
function opdracht(o, door, wie) {   // wie: id van de beheerder die het doet (null = Node-RED of Toegang uit)
    o = o || {};
    const actie = String(o.actie || '');
    const naamOk = n => typeof n === 'string' && n.trim().length >= 1 && n.trim().length <= 20;
    const rolOk = r => ROLLEN.includes(r);
    const dubbel = (n, id) => cfg.accounts.some(a => a.id !== id && a.naam.toLowerCase() === n.trim().toLowerCase());
    const voorAantal = actieveBeheerders();
    const kopie = cfg.accounts.map(a => Object.assign({}, a));
    let acc = o.id ? kopie.find(a => a.id === o.id) : null;
    let tekst, eenmalig = null;
    if (actie === 'nieuw') {
        if (kopie.length >= MAX_ACCOUNTS) return { ok: false, fout: `Maximaal ${MAX_ACCOUNTS} accounts` };
        if (!naamOk(o.naam)) return { ok: false, fout: 'Vul een naam in (maximaal 20 tekens)' };
        if (dubbel(o.naam)) return { ok: false, fout: 'Deze naam bestaat al' };
        if (!rolOk(o.rol)) return { ok: false, fout: 'Kies Beheerder, Gebruiker of Gast' };
        if (!geldigePin(o.pincode)) return { ok: false, fout: 'De pincode moet uit 4 tot 8 cijfers bestaan' };
        acc = { id: nieuwId(), naam: o.naam.trim(), rol: o.rol, actief: o.actief !== false, laatst: null, fouten: 0, blokTot: 0, nieuwPin: true };   // eerste keer inloggen: eigen pincode kiezen
        zetPin(acc, o.pincode);
        kopie.push(acc);
        tekst = `Toegang: account "${acc.naam}" (${acc.rol}) aangemaakt`;
    } else if (actie === 'wijzig' || actie === 'actief') {
        if (!acc) return { ok: false, fout: 'Account niet gevonden' };
        if (acc.aangevraagd) return { ok: false, fout: 'Dit is een aanvraag: keur hem eerst goed of wijs hem af' };
        if (actie === 'wijzig') {
            if (o.naam !== undefined) {
                if (!naamOk(o.naam)) return { ok: false, fout: 'Vul een naam in (maximaal 20 tekens)' };
                if (dubbel(o.naam, acc.id)) return { ok: false, fout: 'Deze naam bestaat al' };
                acc.naam = o.naam.trim();
            }
            if (o.rol !== undefined) { if (!rolOk(o.rol)) return { ok: false, fout: 'Kies Beheerder, Gebruiker of Gast' }; acc.rol = o.rol; }
            if (o.pincode !== undefined && o.pincode !== '' && o.pincode !== null) {
                if (!geldigePin(o.pincode)) return { ok: false, fout: 'De pincode moet uit 4 tot 8 cijfers bestaan' };
                zetPin(acc, o.pincode); acc.fouten = 0; acc.blokTot = 0; herstelKlaar(acc);
            }
        }
        if (o.actief !== undefined) acc.actief = o.actief === true || o.actief === 'true';
        if (o.deblokkeer) { acc.fouten = 0; acc.blokTot = 0; }
        tekst = `Toegang: account "${acc.naam}" gewijzigd`;
    } else if (actie === 'verwijder') {
        if (!acc) return { ok: false, fout: 'Account niet gevonden' };
        kopie.splice(kopie.indexOf(acc), 1);
        tekst = `Toegang: account "${acc.naam}" verwijderd`;
    } else if (actie === 'goedkeuren') {
        if (!acc || !acc.aangevraagd) return { ok: false, fout: 'Aanvraag niet gevonden' };
        const rol = o.rol || 'gast';
        if (!rolOk(rol)) return { ok: false, fout: 'Kies Beheerder, Gebruiker of Gast' };
        acc.rol = rol; acc.actief = true; delete acc.aangevraagd; delete acc.toelichting;
        tekst = `Toegang: aanvraag van "${acc.naam}" goedgekeurd als ${ROLNAAM[rol]}`;
    } else if (actie === 'afwijzen') {
        if (!acc || !acc.aangevraagd) return { ok: false, fout: 'Aanvraag niet gevonden' };
        kopie.splice(kopie.indexOf(acc), 1);
        tekst = `Toegang: aanvraag van "${acc.naam}" afgewezen`;
    } else if (actie === 'oppakken' || actie === 'vergetenAfwijzen') {
        if (!acc || !vergeetOpen(acc)) return { ok: false, fout: 'Deze melding is al afgehandeld of verlopen' };
        if (wie && wie === acc.id) return { ok: false, fout: 'Dit moet een andere beheerder doen' };
        if (actie === 'oppakken' && opgepakt(acc.vergeten) && acc.vergeten.op.id !== (wie || null)) return { ok: false, fout: `${acc.vergeten.op.naam} is hier al mee bezig` };
        if (actie === 'oppakken') acc.vergeten = { ts: acc.vergeten.ts, op: { id: wie || null, naam: wie && zoek(wie) ? zoek(wie).naam : 'Node-RED', ts: nu() } };
        else delete acc.vergeten;
        tekst = actie === 'oppakken' ? null : `Toegang: melding pincode vergeten van "${acc.naam}" afgewezen`;
    } else if (actie === 'tijdelijk') {
        if (!acc || !acc.actief || acc.aangevraagd) return { ok: false, fout: 'Kies een actief account' };
        if (wie && wie === acc.id) return { ok: false, fout: 'Dit moet een andere beheerder doen' };
        eenmalig = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
        const t = {}; zetPin(t, eenmalig);
        acc.tijdelijk = { s: t.pin.s, h: t.pin.h, tot: nu() + DAG_MS }; acc.fouten = 0; acc.blokTot = 0; delete acc.vergeten;
        tekst = `Toegang: tijdelijke pincode gemaakt voor "${acc.naam}"`;
    } else {
        return { ok: false, fout: 'Onbekende opdracht (nieuw, wijzig, actief, verwijder, goedkeuren, afwijzen, oppakken, vergetenAfwijzen of tijdelijk)' };
    }
    if (voorAantal > 0 && actieveBeheerders(kopie) === 0) return { ok: false, fout: 'Er moet minstens één actieve beheerder zijn' };
    const oud = acc && zoek(acc.id);
    const pinGewijzigd = oud && acc.pin !== oud.pin;
    cfg.accounts = kopie;
    // Sessies van dit account opnieuw laten inloggen bij verwijderen, uitzetten, andere rol of nieuwe pincode
    if (oud && (actie === 'verwijder' || !acc.actief || acc.rol !== oud.rol || pinGewijzigd)) { beeindigWaar(s => s.id === acc.id); vergeetCode(acc.id); }
    if (cfg.hoofd && !actieveBeheerders()) cfg.hoofd = false;   // vangnet, kan door de regel hierboven niet voorkomen
    gewijzigd('accounts', tekst && tekst + (door ? ' (' + door + ')' : ''));
    const uit = { ok: true, id: acc.id, accounts: lijst(), aanvragen: aanvragenLijst(), vergeten: vergetenLijst(), status: status() };
    return eenmalig ? Object.assign(uit, { tijdelijk: { pincode: eenmalig, naam: acc.naam, tot: acc.tijdelijk.tot } }) : uit;   // alleen in dit ene antwoord
}

// ---------------------------------------------------------------- Toegang aanvragen (startscherm)
const laatsteAanvraag = new Map();   // apparaat (ip) -> tijd
function aanvraag(b, apparaat) {
    b = b || {};
    if (!cfg.hoofd || !cfg.aanvragen) return { ok: false, fout: 'uit' };
    const naam = String(b.naam || '').trim();
    const pin = String(b.pincode || '');
    const toel = String(b.toelichting || '').trim().slice(0, 100);
    if (!naam || naam.length > 20) return { ok: false, fout: 'naam' };
    if (cfg.accounts.some(a => a.naam.toLowerCase() === naam.toLowerCase())) return { ok: false, fout: 'bestaat' };
    if (!geldigePin(pin)) return { ok: false, fout: 'pin' };
    if (cfg.accounts.filter(a => a.aangevraagd).length >= MAX_AANVRAGEN) return { ok: false, fout: 'vol' };
    if (cfg.accounts.length >= MAX_ACCOUNTS) return { ok: false, fout: 'vol' };
    const vorige = laatsteAanvraag.get(apparaat) || 0;
    if (nu() - vorige < AANVRAAG_PAUZE_MS) return { ok: false, fout: 'wacht', min: Math.ceil((AANVRAAG_PAUZE_MS - (nu() - vorige)) / 60000) };
    laatsteAanvraag.set(apparaat, nu());
    const acc = { id: nieuwId(), naam, rol: 'gast', actief: false, laatst: null, fouten: 0, blokTot: 0, aangevraagd: nu(), toelichting: toel };
    zetPin(acc, pin);
    cfg.accounts.push(acc);
    gewijzigd('accounts', `Toegang: nieuwe aanvraag van "${naam}"${toel ? ' (' + toel + ')' : ''}. Keur goed of wijs af in Instellingen > 5. Toegang > Accounts of in de app`, 'waarschuwing');
    return { ok: true };
}

// ---------------------------------------------------------------- inloggen en eigen pincode vanuit de app (MQTT, tabblad 6.0)
function zoekAccount(o) {
    o = o || {};
    if (o.id) return zoek(String(o.id));
    const n = String(o.naam || '').trim().toLowerCase();
    return n ? cfg.accounts.find(a => a.naam.toLowerCase() === n) : null;
}
function appInloggen(o, apparaat) {
    o = o || {};
    const acc = zoekAccount(o);
    if (!acc || !acc.actief || acc.aangevraagd || (acc.rol === 'gast' && !cfg.gast)) return { ok: false, fout: 'Onbekend of inactief account' };
    if (geblokkeerdMin(acc)) return { ok: false, fout: `Account geblokkeerd, nog ${geblokkeerdMin(acc)} min`, geblokkeerdMin: geblokkeerdMin(acc) };
    const metCode = !!(cfg.auth && acc.rol === 'beheerder');
    // Eerder goedgekeurde code (alleenCode) van dit account: de code hoeft dan bij de pincode niet meer geldig te zijn.
    const v = metCode && !o.alleenCode && o.bewijs ? voorlopig.get(String(o.bewijs)) : null;
    const bewezen = !!(v && v.id === acc.id && v.tot >= nu());
    if (metCode && !bewezen && !cfg.totp.some(t => t.actief && totpGoed(t.geheim, String(o.code || '')))) {
        fout(acc);
        return { ok: false, fout: 'Authenticator-code onjuist', code: true, geblokkeerdMin: geblokkeerdMin(acc), over: MAX_FOUT - (acc.fouten || 0) };
    }
    // Alleen de code controleren: nog niet ingelogd, geen pincode gecontroleerd en geen poging geteld.
    if (o.alleenCode) {
        if (!metCode) return { ok: true, id: acc.id, code: false, alleenCode: true };
        const tok = crypto.randomBytes(24).toString('hex');
        voorlopig.set(tok, { id: acc.id, tot: nu() + VOORLOPIG_MS });
        return { ok: true, id: acc.id, code: true, alleenCode: true, bewijs: tok };
    }
    const tijdelijk = !pinGoed(acc, String(o.pincode || '')) && tijdelijkGoed(acc, o.pincode);
    if (tijdelijk) {   // tijdelijke pincode: eerst een eigen pincode kiezen
        acc.fouten = 0; if (o.bewijs) voorlopig.delete(String(o.bewijs));
        return { ok: false, fout: 'Dit is een tijdelijke pincode. Kies eerst een eigen pincode op het inlogscherm van het dashboard.', id: acc.id, instellen: Object.assign(instelBegin(acc, 'tijdelijk', o.pincode), { vragen: VRAGEN_NL }) };
    }
    if (!pinGoed(acc, String(o.pincode || ''))) {
        fout(acc);
        return { ok: false, fout: 'Pincode onjuist', geblokkeerdMin: geblokkeerdMin(acc), over: MAX_FOUT - (acc.fouten || 0) };
    }
    if (o.bewijs) voorlopig.delete(String(o.bewijs));
    acc.fouten = 0; acc.laatst = nu(); herstelKlaar(acc);
    const soort = instelSoort(acc);
    gewijzigd('accounts', `Toegang: "${acc.naam}" ingelogd in de app${apparaat ? ' (' + String(apparaat).slice(0, 40) + ')' : ''}`);
    return { ok: true, id: acc.id, naam: acc.naam, rol: acc.rol, code: metCode, instellen: soort ? Object.assign(instelBegin(acc, soort, o.pincode), { vragen: VRAGEN_NL }) : null };
}
// Pincode vergeten vanuit de app. stap: vraag | controleren | kiezen | hulp. Zelfde regels en grenzen als het startscherm.
const VRAGEN_NL = ["Wat was de naam van je eerste huisdier?", "In welke straat woonde je als kind?", "Wat was je eerste auto of brommer?", "Hoe heette je favoriete leraar of lerares?", "Waar ging je eerste vakantie zonder ouders naartoe?"].map((tekst, i) => ({ id: i + 1, tekst }));   // voor de app
function appHerstel(o, apparaat) {
    o = o || {};
    if (o.stap === 'kiezen') { const r = instellen(o); return r.ok ? { ok: true, id: r.acc.id, naam: r.acc.naam } : Object.assign(r, { tekst: HERSTEL_TEKST[r.fout] || null }); }
    const acc = zoekAccount(o), id = acc && acc.id; let r;
    if (o.stap === 'vraag') { r = vergeten(id); if (r.ok) r.vragen = VRAGEN_NL; }
    else if (o.stap === 'hulp') r = hulp(id, 'app:' + String(apparaat || '').slice(0, 40));
    else if (o.stap === 'controleren') {
        let codeOk = false;
        const w = vergeten(id);
        if (w.ok && w.code && !w.min) {
            const c = appInloggen({ id, code: o.code, alleenCode: true });
            if (!c.ok) return { ok: false, fout: c.geblokkeerdMin ? 'geblokkeerd' : 'code', min: c.geblokkeerdMin || 0, tekst: c.fout };
            voorlopig.delete(c.bewijs); codeOk = true;
        }
        r = herstellen({ id, datum: o.datum, antwoord: o.antwoord }, codeOk);
    } else return { ok: false, fout: 'stap', tekst: 'Onbekende stap' };
    return Object.assign({ id: id || null }, r, r.ok ? {} : { tekst: (HERSTEL_TEKST[r.fout] || 'Niet gelukt').replace('{m}', r.min) });
}
const HERSTEL_TEKST = { account: 'Onbekend of inactief account', dicht: 'Dit kan nu alleen via een beheerder', wacht: 'Wacht nog {m} min', herstel: 'Geboortedatum of antwoord klopt niet', verlopen: 'Dit duurde te lang. Begin opnieuw.',
    pin: 'De pincode moet uit 4 tot 8 cijfers bestaan', zelfde: 'Kies een andere pincode dan die je kreeg', datum: 'Vul je geboortedatum in', vraag: 'Kies een controlevraag', antwoord: 'Vul een antwoord in van minstens 2 tekens',
    vol: 'Er staan al te veel meldingen open', nodered: 'Er is geen andere beheerder. Zet in Node-RED, tabblad 0. Toegang, Toegang UIT en geef daarna bij Accounts een nieuwe pincode.', 'code-opnieuw': 'Vul de Authenticator-code opnieuw in' };
function eigenPincode(o, apparaat) {
    o = o || {};
    const acc = zoekAccount(o);
    if (!acc || !acc.actief || acc.aangevraagd) return { ok: false, fout: 'Onbekend of inactief account' };
    if (geblokkeerdMin(acc)) return { ok: false, fout: `Account geblokkeerd, nog ${geblokkeerdMin(acc)} min`, geblokkeerdMin: geblokkeerdMin(acc) };
    if (!pinGoed(acc, String(o.oud || ''))) {
        fout(acc);
        return { ok: false, fout: 'Huidige pincode onjuist', geblokkeerdMin: geblokkeerdMin(acc), over: MAX_FOUT - (acc.fouten || 0) };
    }
    const nieuw = String(o.nieuw || '');
    if (!geldigePin(nieuw)) return { ok: false, fout: 'De pincode moet uit 4 tot 8 cijfers bestaan' };
    zetPin(acc, nieuw); acc.fouten = 0; delete acc.nieuwPin; herstelKlaar(acc);
    beeindigWaar(s => s.id === acc.id);   // dashboard-sessies van dit account opnieuw laten inloggen
    vergeetCode(acc.id);
    gewijzigd('accounts', `Toegang: "${acc.naam}" heeft de eigen pincode gewijzigd${apparaat ? ' (' + String(apparaat).slice(0, 40) + ')' : ''}`);
    return { ok: true, id: acc.id };
}
function controleerBeheerder(naam, pin) {
    const acc = cfg.accounts.find(a => a.actief && a.rol === 'beheerder' && a.naam.toLowerCase() === String(naam || '').trim().toLowerCase());
    if (!acc) return { ok: false, fout: 'Onbekende beheerder' };
    if (geblokkeerdMin(acc)) return { ok: false, fout: `Account geblokkeerd, nog ${geblokkeerdMin(acc)} min` };
    if (!pinGoed(acc, pin)) { fout(acc); return { ok: false, fout: 'Pincode onjuist' }; }
    acc.fouten = 0;
    return { ok: true, id: acc.id, naam: acc.naam };
}

// Authenticator
function totpLijst(metQr) {
    return cfg.totp.map((t, i) => ({
        id: t.id, nr: i + 1, benaming: t.benaming || '', gemaakt: t.gemaakt, actief: !!t.actief,
        qr: metQr && !t.actief ? qrSvg(otpUri(t)) : null,
        sleutel: metQr && !t.actief ? t.geheim.replace(/(.{4})/g, '$1 ').trim() : null,
    }));
}
function totpNieuw(benaming) {
    if (cfg.totp.length >= MAX_TOTP) return { ok: false, fout: `Maximaal ${MAX_TOTP} QR-codes` };
    const t = { id: nieuwId(), benaming: String(benaming || '').slice(0, 40), geheim: b32enc(crypto.randomBytes(20)), gemaakt: nu(), actief: false };
    cfg.totp.push(t);
    gewijzigd('totp');
    return { ok: true, id: t.id };
}
function totpKoppel(id, code) {
    const t = cfg.totp.find(x => x.id === id);
    if (!t) return { ok: false, fout: 'QR-code niet gevonden' };
    if (t.actief) return { ok: true };
    if (!totpGoed(t.geheim, code)) return { ok: false, fout: 'Code klopt niet, probeer de nieuwste code' };
    t.actief = true; t.gekoppeld = nu();
    gewijzigd('totp', `Toegang: Authenticator "${t.benaming || ('QR code ' + (cfg.totp.indexOf(t) + 1))}" gekoppeld`);
    return { ok: true };
}
function totpBenaming(id, benaming) {
    const t = cfg.totp.find(x => x.id === id);
    if (!t) return { ok: false, fout: 'QR-code niet gevonden' };
    t.benaming = String(benaming || '').slice(0, 40);
    gewijzigd('totp');
    return { ok: true };
}
function totpVerwijder(id) {
    const i = cfg.totp.findIndex(x => x.id === id);
    if (i < 0) return { ok: false, fout: 'QR-code niet gevonden' };
    const t = cfg.totp[i];
    if (t.actief && cfg.auth && gekoppeld() === 1) return { ok: false, fout: 'Dit is de laatste gekoppelde Authenticator: zet eerst "Authenticator inschakelen" uit' };
    cfg.totp.splice(i, 1);
    gewijzigd('totp', t.actief ? `Toegang: Authenticator "${t.benaming || ('QR code ' + (i + 1))}" verwijderd` : null);
    return { ok: true };
}

// ---------------------------------------------------------------- HTTP
function json(res, code, obj) {
    res.statusCode = code;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(obj));
}
function leesBody(req, max) {
    return new Promise((ok) => {
        if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return ok(req.body);
        let d = '';
        req.on('data', c => { d += c; if (d.length > (max || 20000)) { d = ''; req.destroy(); } });
        req.on('end', () => { try { ok(JSON.parse(d || '{}')); } catch (e) { ok({}); } });
        req.on('error', () => ok({}));
    });
}
function zelfdeHerkomst(req) {
    // POST alleen als JSON en vanaf dezelfde host (geen formulier vanaf een andere site)
    if (!/application\/json/.test(String(req.headers['content-type'] || ''))) return false;
    // De browser zegt zelf of het verzoek van dezelfde site komt (Sec-Fetch-Site, niet na te maken door een pagina).
    // Dat werkt ook achter de nginx-proxy van de Cerbo (https, poort 1881) of Tailscale, waar Host niet gelijk is aan Origin.
    const sfs = String(req.headers['sec-fetch-site'] || '');
    if (sfs) return sfs === 'same-origin';
    const herkomst = req.headers.origin;
    if (!herkomst) return true;
    // Vergelijk alleen de hostnaam (zonder poort) met Host of X-Forwarded-Host: achter een proxy, Tailscale of een
    // andere poort wijkt de poort vaak af. Het sessiecookie is SameSite=Strict, dus een andere site stuurt het toch niet mee.
    const naam = h => { try { return h ? new URL('http://' + String(h).split(',')[0].trim()).hostname : ''; } catch (e) { return ''; } };
    try {
        const van = new URL(herkomst).hostname;
        return !!van && (van === naam(req.headers.host) || van === naam(req.headers['x-forwarded-host']));
    } catch (e) { return false; }
}
function zetCookie(req, res, tok, naam, maxAge) {
    const veilig = req.secure || /https/i.test(String(req.headers['x-forwarded-proto'] || '')) ? '; Secure' : '';
    res.setHeader('Set-Cookie', `${naam || COOKIE}=${tok ? encodeURIComponent(tok) : ''}; Path=/; HttpOnly; SameSite=Strict${veilig}${tok ? (maxAge ? '; Max-Age=' + maxAge : '') : '; Max-Age=0'}`);
}
function veiligTerug(t) {
    t = String(t || '');
    return t.startsWith(BASIS + '/') && !t.startsWith('//') && !/[\\\r\n]/.test(t) && !t.startsWith(API) ? t : BASIS + '/';
}
const magBeheren = s => !cfg.hoofd || (s && !s.vergrendeld && s.rol === 'beheerder');
let beheerWidgets = new Set();   // widgets van Instellingen: alleen beheerders mogen ze bedienen (gezet door tabblad 0)
function ikInfo(s) {
    return {
        geinstalleerd: true, toegang: !!cfg.hoofd, ingelogd: !!s,
        naam: s ? s.naam : null, rol: s ? s.rol : null,
        vergrendeld: !!(s && s.vergrendeld), slot: slotMogelijk(), vergrendelMin: cfg.vergrendelMin,
        alleenKijken: !!(cfg.hoofd && s && s.rol === 'gast'), geenInstellingen: !!(cfg.hoofd && s && s.rol !== 'beheerder'),
        kijkWidgets: [...kijkWidgets],
        vergeten: cfg.hoofd && s && !s.vergrendeld && s.rol === 'beheerder' ? vergetenVoor(s) : [],   // pop-up en balk (1.4.0)
    };
}

async function api(req, res, deel) {
    const s = sessieVan(req);
    const get = req.method === 'GET' || req.method === 'HEAD';
    if (!get && !zelfdeHerkomst(req)) return json(res, 403, { ok: false, fout: 'Geweigerd' });

    if (get && deel === '/login') {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        return res.end(LOGIN_HTML.replace('__API__', API).replace('__BASIS__', BASIS));
    }
    if (get && deel === '/ik') {
        // De browser meldt hier elke 10 s hoe lang geleden er geklikt/getypt/bewogen is (?stil=seconden).
        // Onzichtbaar dashboard = geen activiteit. Het contact zelf houdt de sessie open.
        if (s && !s.vergrendeld) {
            s.laatst = nu();
            const stil = Number(new URL(req.originalUrl || req.url, 'http://x').searchParams.get('stil'));
            if (isFinite(stil) && stil >= 0) s.actief = Math.max(s.actief || 0, nu() - stil * 1000);
            raakCode(s);
            slotControle(s);
        }
        return json(res, 200, ikInfo(s));
    }
    if (get && deel === '/start') {
        const zichtbaar = cfg.accounts.filter(a => a.actief && !a.aangevraagd && (a.rol !== 'gast' || cfg.gast));
        const slot = s && s.vergrendeld ? { id: s.id, naam: s.naam, rol: s.rol, code: codeNodig(s), geblokkeerdMin: geblokkeerdMin(zoek(s.id) || {}) } : null;
        return json(res, 200, {
            toegang: !!cfg.hoofd, pincode: !!cfg.pincode, auth: !!cfg.auth, taal: taal, build: build, vergrendeld: slot, demo: heeftDemo(), bestanden: schermbestanden(),
            importeren: !!cfg.hoofd && typeof flows.exporteer === 'function' && !!actieveBeheerders() && !cfg.accounts.some(a => a.rol === 'beheerder' && a.laatst),   // tot een Beheerder een keer heeft ingelogd (1.2.7)
            vergeten: true, aanvragen: !!(cfg.aanvragen && cfg.accounts.filter(a => a.aangevraagd).length < MAX_AANVRAGEN && cfg.accounts.length < MAX_ACCOUNTS),
            accounts: zichtbaar.map(a => ({ id: a.id, naam: a.naam, rol: a.rol, geblokkeerdMin: geblokkeerdMin(a), codeOver: !!(cfg.auth && a.rol === 'beheerder' && codeBewijs(req, a.id)) })),
        });
    }
    if (!get && deel === '/code') {
        const b = await leesBody(req);
        const acc = zoek(b.id);
        if (!cfg.hoofd || !acc || !acc.actief || acc.rol !== 'beheerder') return json(res, 400, { ok: false, fout: 'Kies opnieuw een account' });
        if (geblokkeerdMin(acc)) return json(res, 200, { ok: false, fout: 'geblokkeerd', min: geblokkeerdMin(acc) });
        const goed = cfg.totp.some(t => t.actief && totpGoed(t.geheim, b.code));
        if (!goed) { fout(acc); return json(res, 200, { ok: false, fout: geblokkeerdMin(acc) ? 'geblokkeerd' : 'code', min: geblokkeerdMin(acc) }); }
        const tok = crypto.randomBytes(24).toString('hex');
        voorlopig.set(tok, { id: acc.id, tot: nu() + VOORLOPIG_MS });
        const bewijs = crypto.randomBytes(24).toString('hex');
        codeBewijzen.set(bewijs, { id: acc.id, actief: nu() });
        zetCookie(req, res, bewijs, CODE_COOKIE, 12 * 3600);
        return json(res, 200, { ok: true, voorlopig: tok });
    }
    if (!get && deel === '/inloggen') {
        const b = await leesBody(req);
        const acc = zoek(b.id);
        if (!cfg.hoofd) return json(res, 200, { ok: true, naar: veiligTerug(b.terug) });
        if (!acc || !acc.actief || acc.aangevraagd || (acc.rol === 'gast' && !cfg.gast)) return json(res, 400, { ok: false, fout: 'Kies opnieuw een account' });
        if (geblokkeerdMin(acc)) return json(res, 200, { ok: false, fout: 'geblokkeerd', min: geblokkeerdMin(acc) });
        if (cfg.auth && acc.rol === 'beheerder') {
            const v = voorlopig.get(b.voorlopig);
            if ((!v || v.id !== acc.id || v.tot < nu()) && !codeBewijs(req, acc.id)) return json(res, 200, { ok: false, fout: 'code-opnieuw' });
        }
        if (cfg.pincode && !pinGoed(acc, b.pin) && tijdelijkGoed(acc, b.pin)) { voorlopig.delete(b.voorlopig); return json(res, 200, Object.assign({ ok: false, fout: 'instellen' }, instelBegin(acc, 'tijdelijk', b.pin))); }
        if (cfg.pincode && !pinGoed(acc, b.pin)) {
            fout(acc);
            return json(res, 200, { ok: false, fout: geblokkeerdMin(acc) ? 'geblokkeerd' : 'pin', min: geblokkeerdMin(acc), over: MAX_FOUT - (acc.fouten || 0) });
        }
        voorlopig.delete(b.voorlopig);
        const soort = cfg.pincode ? instelSoort(acc) : null;
        if (soort) { acc.fouten = 0; return json(res, 200, Object.assign({ ok: false, fout: 'instellen' }, instelBegin(acc, soort, b.pin))); }
        if (cfg.pincode) herstelKlaar(acc);
        acc.fouten = 0; acc.laatst = nu();
        if (s) beeindig(s.tok);
        await maakSessie(req, res, acc, cfg.pincode ? b.pin : '');
        gewijzigd('accounts');
        return json(res, 200, { ok: true, naar: veiligTerug(b.terug) });
    }
    if (!get && deel === '/aanvragen') {
        const apparaat = String((req.socket && req.socket.remoteAddress) || req.ip || '?');
        return json(res, 200, aanvraag(await leesBody(req), apparaat));
    }
    if (!get && ['/vergeten', '/herstellen', '/hulp', '/instellen'].includes(deel)) {   // pincode vergeten (1.4.0)
        const b = await leesBody(req);
        if (!cfg.hoofd || !cfg.pincode) return json(res, 200, { ok: false, fout: 'uit' });
        if (deel === '/vergeten') return json(res, 200, vergeten(b.id));
        if (deel === '/hulp') return json(res, 200, hulp(b.id, String((req.socket && req.socket.remoteAddress) || req.ip || '?')));
        if (deel === '/herstellen') {
            // Bij een beheerder altijd een verse Authenticator-code; het bewijs in de browser van eerder telt hier niet
            const v = voorlopig.get(b.voorlopig), r = herstellen(b, !!(v && v.id === b.id && v.tot > nu()));
            if (r.ok) voorlopig.delete(b.voorlopig);
            return json(res, 200, r);
        }
        const r = instellen(b);
        if (!r.ok) return json(res, 200, r);
        if (r.acc.rol === 'gast' && !cfg.gast) return json(res, 200, { ok: false, fout: 'verlopen' });
        r.acc.laatst = nu();
        const oude = sessieVan(req); if (oude) beeindig(oude.tok);
        await maakSessie(req, res, r.acc, r.pin);
        gewijzigd('accounts');
        return json(res, 200, { ok: true, naar: veiligTerug(b.terug) });
    }
    if (!get && deel === '/vergrendelen') {
        if (!s) return json(res, 200, { ok: false, fout: 'Niet ingelogd', naar: API + '/login' });
        if (!vergrendel(s) && !s.vergrendeld) return json(res, 200, { ok: false, fout: 'Vergrendelen kan alleen met Toegang en Pincode vragen aan' });
        return json(res, 200, { ok: true, naar: API + '/login?terug=' + encodeURIComponent(veiligTerug((await leesBody(req)).terug)) });
    }
    if (!get && deel === '/ontgrendelen') {
        const b = await leesBody(req);
        if (!s || !s.vergrendeld) return json(res, 200, { ok: !!s, fout: s ? undefined : 'Kies opnieuw een account', naar: veiligTerug(b.terug) });
        const acc = zoek(s.id);
        if (!acc || !acc.actief) { beeindig(s.tok); return json(res, 400, { ok: false, fout: 'Kies opnieuw een account' }); }
        if (geblokkeerdMin(acc)) return json(res, 200, { ok: false, fout: 'geblokkeerd', min: geblokkeerdMin(acc) });
        if (codeNodig(s)) {
            const v = voorlopig.get(b.voorlopig);
            if (!v || v.id !== acc.id || v.tot < nu()) return json(res, 200, { ok: false, fout: 'code-opnieuw' });
        }
        if (!pinGoed(acc, b.pin) && tijdelijkGoed(acc, b.pin)) { voorlopig.delete(b.voorlopig); return json(res, 200, Object.assign({ ok: false, fout: 'instellen' }, instelBegin(acc, 'tijdelijk', b.pin))); }
        if (!pinGoed(acc, b.pin)) {
            fout(acc);
            return json(res, 200, { ok: false, fout: geblokkeerdMin(acc) ? 'geblokkeerd' : 'pin', min: geblokkeerdMin(acc), over: MAX_FOUT - (acc.fouten || 0) });
        }
        voorlopig.delete(b.voorlopig);
        acc.fouten = 0; acc.laatst = nu();
        s.vergrendeld = null; s.laatst = nu(); s.actief = nu();
        const nieuwBewijs = codeBewijs(req, acc.id);
        if (nieuwBewijs) s.codeTok = nieuwBewijs;
        raakCode(s);
        await sleutelBij(s, b.pin, acc.rol);
        gewijzigd('accounts');
        return json(res, 200, { ok: true, naar: veiligTerug(b.terug) });
    }
    if (!get && deel === '/uitloggen') {
        if (s) beeindig(s.tok);
        zetCookie(req, res, null);
        return json(res, 200, { ok: true, naar: API + '/login' });
    }
    if (!get && deel === '/eerste') return eerste(await leesBody(req), req, res);
    if (!get && (deel === '/exporteren' || deel === '/importeren' || deel === '/overnemen')) {
        // Zonder Beheerder (eerste installatie) mag importeren ook; daarna alleen een beheerder.
        if (!magBeheren(s)) return json(res, 403, { ok: false, fout: 'Alleen voor beheerders' });
        const b = await leesBody(req, 2000000), van = s ? s.tok : 'dashboard';
        if (s) { s.laatst = nu(); s.actief = nu(); }
        if (deel === '/exporteren') {
            const eigen = s && s.sleutel ? zoek(s.id) : null;
            if (eigen) return json(res, 200, await exporteer(s.sleutel, eigen));
            if (!b.pincode) return json(res, 200, { ok: false, code: 'pincode', fout: null });
            const x = beheerderBijPin(String(b.pincode), s ? { id: s.id } : null);
            if (!x.acc) return json(res, 200, { ok: false, code: x.code || 'geweigerd', fout: x.fout });
            const k = await exportSleutel(b.pincode);
            if (s) s.sleutel = k;
            return json(res, 200, await exporteer(k, x.acc));
        }
        if (deel === '/importeren') return json(res, 200, await openBestand(b.bestand, [s && s.sleutel], b.pincode, van));
        const eerder = actieveBeheerders(), r = neemOver(b.token, b.metAccount === true || !eerder, van, s ? 'dashboard, ' + s.naam : 'dashboard');
        return json(res, 200, eerder ? r : eersteAan(r));
    }
    if (!get && deel === '/backups') {   // backups en SD-kaart (1.2.8); zonder Beheerder alleen kijken en openen
        const b = await leesBody(req, 2000000), eerder = actieveBeheerders();
        if (!magBeheren(s) || (!eerder && !['lijst', 'openen'].includes(b.actie))) return json(res, 403, { ok: false, fout: 'Alleen voor beheerders' });
        if (s) { s.laatst = nu(); s.actief = nu(); }
        if (b.actie === 'openen') {
            const r = await opslag.doe('ophalen', { plek: b.plek, naam: b.naam });
            return json(res, 200, r.ok ? await openBestand(r.bestand, [s && s.sleutel], b.pincode, s ? s.tok : 'dashboard') : r);
        }
        let sleutel = null, acc = null;
        if (b.actie === 'maken') {
            acc = s && s.sleutel ? zoek(s.id) : null; sleutel = acc ? s.sleutel : null;
            if (!acc) {
                if (!b.pincode) return json(res, 200, { ok: false, code: 'pincode', fout: null });
                const x = beheerderBijPin(String(b.pincode), s ? { id: s.id } : null); if (!x.acc) return json(res, 200, { ok: false, code: x.code || 'geweigerd', fout: x.fout });
                acc = x.acc; sleutel = await exportSleutel(b.pincode); if (s) s.sleutel = sleutel;
            }
        }
        return json(res, 200, await opslag.doe(b.actie, { plek: b.plek, naam: b.naam, namen: b.namen, van: b.van, naar: b.naar, bestand: b.bestand, door: acc ? acc.naam : s ? s.naam : 'dashboard', dag: b.dag, alles: b.alles, maker: async () => maakBackup(sleutel, acc) }));
    }
    if (deel === '/beheer') {
        if (!magBeheren(s)) return json(res, 403, { ok: false, fout: 'Alleen voor beheerders' });
        if (s) s.laatst = nu();
        const door = s ? 'dashboard, ' + s.naam : 'dashboard';
        if (get) return json(res, 200, { ok: true, status: status(), accounts: lijst(), aanvragen: aanvragenLijst(), vergeten: vergetenLijst(), totp: totpLijst(true), ik: ikInfo(s) });
        const b = await leesBody(req);
        let r;
        switch (b.actie) {
            case 'vergrendelMin': r = zetVergrendelMin(b.waarde, door); break;
            case 'zet': r = b.naam === 'hoofd' ? { ok: false, fout: 'De hoofdschakelaar staat in Node-RED, tabblad 0. Toegang' } : zet(b.naam, b.waarde, door); break;
            case 'account': r = opdracht(b.opdracht, door, s ? s.id : null); break;
            case 'totpNieuw': r = totpNieuw(b.benaming); break;
            case 'totpKoppel': r = totpKoppel(b.id, b.code); break;
            case 'totpBenaming': r = totpBenaming(b.id, b.benaming); break;
            case 'totpVerwijder': r = totpVerwijder(b.id); break;
            case 'lezerSleutel': r = lezerSleutel(b); break;   // staat alleen in dit antwoord, aan het scherm dat erom vroeg
            case 'lezerWeg': r = lezerWeg(b); break;
            case 'vins': r = { ok: true, vins: vinLijst() }; break;   // alleen naar het scherm dat het vraagt
            case 'vinKeuze': r = vinKeuze(b); break;
            default: r = { ok: false, fout: 'Onbekende actie' };
        }
        return json(res, 200, Object.assign({}, r, { status: status(), accounts: lijst(), aanvragen: aanvragenLijst(), vergeten: vergetenLijst(), totp: totpLijst(true), ik: ikInfo(sessieVan(req)) }));
    }
    return json(res, 404, { ok: false, fout: 'Onbekend' });
}

// Demo bekijken: alleen dit ene bestand, met verzonnen gegevens. Ontbreekt het, dan is er geen link.
const DEMO = path.join(__dirname, 'ress-dashboard-demo.html');
const heeftDemo = () => { try { return fs.statSync(DEMO).isFile(); } catch (e) { return false; } };
function demo(res) {
    if (!heeftDemo()) return json(res, 404, { ok: false, fout: 'De demo staat niet op deze Cerbo' });
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    // Geen enkele verbinding naar buiten: de demo kan niets opvragen bij of sturen naar het echte dashboard. Een sandbox kan niet, want de
    // demo toont zijn schermen in een eigen frame en moet daar bij kunnen.
    res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; worker-src blob:; connect-src data: blob:; frame-src 'self' blob:; form-action 'none'; base-uri 'none'; frame-ancestors 'none'");
    fs.createReadStream(DEMO).on('error', () => { try { res.end(); } catch (e) { /* al dicht */ } }).pipe(res);
}
// Welke schermbestanden het dashboard nodig heeft (uit de startpagina van Dashboard 2.0), voor het vooraf laden op het startscherm
let assets = null;
function schermbestanden() {
    if (assets) return assets;
    const plek = [process.env.RESS_TOEGANG_DIST].filter(Boolean);
    try { plek.push(path.join(path.dirname(require.resolve('@flowfuse/node-red-dashboard/package.json', { paths: [__dirname, process.cwd()] })), 'dist')); } catch (e) { /* niet gevonden */ }
    for (const d of plek) {
        try {
            const h = fs.readFileSync(path.join(d, 'index.html'), 'utf8');
            assets = [...new Set([...h.matchAll(/(?:src|href)="(?:\.?\/)?((?:dashboard\/)?assets\/[^"]+\.(?:js|css))"/g)].map(m => BASIS + '/' + m[1].replace(/^dashboard\//, '')))];
            return assets;
        } catch (e) { /* volgende plek */ }
    }
    return [];
}

function middleware(req, res, next) {
    const url = req.originalUrl || req.url || '';
    const pad = url.split('?')[0];
    if (pad === API || pad.startsWith(API + '/')) {
        api(req, res, pad.slice(API.length)).catch(e => json(res, 500, { ok: false, fout: e.message }));
        return;
    }
    if (pad === BASIS + '/__demo' && (req.method === 'GET' || req.method === 'HEAD')) return demo(res);
    if (!cfg.hoofd) return next();
    // De schermbestanden (js, css, lettertypes) zijn openbaar en zonder gegevens: het startscherm laadt ze alvast.
    if ((req.method === 'GET' || req.method === 'HEAD') && pad.startsWith(BASIS + '/assets/') && !/\.\.|%2e/i.test(pad)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        return next();
    }
    const s = sessieVan(req);
    if (s) slotControle(s);
    if (s && !s.vergrendeld) { s.laatst = nu(); return next(); }
    const html = /text\/html/.test(String(req.headers.accept || ''));
    if ((req.method === 'GET' || req.method === 'HEAD') && html) {
        res.statusCode = 302;
        res.setHeader('Location', API + '/login?terug=' + encodeURIComponent(url));
        res.setHeader('Cache-Control', 'no-store');
        return res.end();
    }
    return json(res, 401, { ok: false, fout: s ? 'Vergrendeld' : 'Niet ingelogd' });
}

// ---------------------------------------------------------------- socket.io
function ioMiddleware(socket, next) {
    // Zelfde controle als Dashboard 2.0 zonder eigen ioMiddleware: geen directe websocket, geen andere herkomst
    const conn = socket.client && socket.client.conn;
    if (conn && conn.request && String(conn.request.url || '').indexOf('transport=websocket') !== -1) { conn.close(); return; }
    if (socket.handshake.xdomain !== false) { socket.disconnect(true); return; }

    const tok = leesCookies(socket.handshake.headers.cookie)[COOKIE];
    socket.ressTok = tok;
    const s = tok && sessies.get(tok);
    if (cfg.hoofd && s) slotControle(s);
    if (cfg.hoofd && (!sessieGeldig(s) || s.vergrendeld)) return next(new Error('ress-toegang: niet ingelogd of vergrendeld'));
    if (s) s.sockets.add(socket);
    alleSockets.add(socket);
    socket.on('disconnect', () => { alleSockets.delete(socket); const x = sessies.get(tok); if (x) x.sockets.delete(socket); });

    socket.use((pakket, verder) => {
        if (!cfg.hoofd) return verder();
        const x = sessies.get(socket.ressTok);
        if (sessieGeldig(x)) slotControle(x);
        if (!sessieGeldig(x) || x.vergrendeld) { setImmediate(() => socket.disconnect(true)); return; }
        x.laatst = nu();
        if (BEDIENING.has(pakket[0])) { x.actief = nu(); raakCode(x); }
        if (BEDIENING.has(pakket[0])) {
            const w = String(pakket[1]);
            if (x.rol === 'gast' && !kijkWidgets.has(w)) return;                    // gast: alleen kijken, stil weggooien
            if (x.rol === 'gebruiker' && beheerWidgets.has(w)) return;             // gebruiker: geen Instellingen
        }
        verder();
    });
    next();
}

// ---------------------------------------------------------------- lezers op een ESP32 (1.5.0): sleutel, handtekening en VIN
// Per lezer een eigen sleutel (nu "oprit" voor de auto, later ook een RFID-lezer). De sleutel staat alleen in dit bestand op de Cerbo en komt een keer in beeld, bij het maken;
// Node-RED krijgt hem nooit, alleen het antwoord of een handtekening klopt. Het VIN staat ook alleen hier: naar buiten gaan de laatste 4 tekens.
const LEZER_OK = /^[a-z0-9-]{1,24}$/, AUTO_OK = /^[A-Za-z0-9_-]{1,40}$/, MAX_LEZERS = 4;
const eigen = (o, k) => Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined;
const hmac = (sleutel, tekst) => crypto.createHmac('sha256', sleutel).update(tekst, 'utf8').digest('hex');
const zelfde = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
function lezerSleutel(o) {
    const naam = String((o && o.lezer) || 'oprit'), er = eigen(cfg.lezers, naam);
    if (!LEZER_OK.test(naam)) return { ok: false, code: 'ongeldig', fout: 'Deze naam kan niet. Gebruik kleine letters, cijfers en streepjes.' };
    if (er && o.vervang !== true) return { ok: false, code: 'bestaat', fout: 'Er is al een sleutel. Met een nieuwe sleutel moet je alle dongles opnieuw koppelen.' };
    if (!er && Object.keys(cfg.lezers).length >= MAX_LEZERS) return { ok: false, code: 'vol', fout: 'Er zijn al 4 lezers.' };
    const oud = cfg.lezers, sleutel = crypto.randomBytes(32).toString('hex');
    cfg.lezers = Object.assign({}, oud, { [naam]: { sleutel, gemaakt: Math.max(nu(), er ? er.gemaakt + 1 : 0) } });
    try { bewaar(); } catch (e) { cfg.lezers = oud; return { ok: false, code: 'opslaan', fout: 'De sleutel kon niet worden bewaard.' }; }
    gebeurtenis.emit('wijziging', { soort: 'lezer', lezer: naam });
    return { ok: true, lezer: naam, sleutel };
}
function lezerWeg(o) {
    const naam = String((o && o.lezer) || ''); if (!eigen(cfg.lezers, naam)) return { ok: false, code: 'onbekend', fout: 'Deze lezer is er niet.' };
    delete cfg.lezers[naam]; gewijzigd('lezer'); return { ok: true };
}
const lezersStand = () => Object.fromEntries(Object.entries(cfg.lezers).map(([n, l]) => [n, { gemaakt: l.gemaakt }]));
// Klopt de handtekening? null: deze lezer is er niet
function lezerKlopt(naam, tekst, mac) { const l = eigen(cfg.lezers, String(naam)); return l ? zelfde(hmac(l.sleutel, String(tekst)), mac) : null; }
// Een bericht van RESS aan de lezer: hier komen id, tijd en handtekening erbij. Alleen deze twee soorten, zodat hier niets anders te ondertekenen is.
function lezerBericht(naam, soort, inhoud, vast) {
    const l = eigen(cfg.lezers, String(naam)); if (!l) return null;
    const id = (vast && vast.id) || crypto.randomBytes(8).toString('hex'), ts = (vast && vast.ts) || nu();
    if (soort === 'aangesloten') { const auto = inhoud === null ? null : String(inhoud); return { v: 1, id, ts, auto, mac: hmac(l.sleutel, `1|${id}|${ts}|${auto}`) }; }
    if (soort === 'dongles') {
        const d = inhoud.map(x => ({ auto: String(x.auto), type: String(x.type), accuWh: Math.round(x.accuWh) })).sort((a, b) => a.auto < b.auto ? -1 : 1).slice(0, 8);
        return { v: 1, id, ts, dongles: d, mac: hmac(l.sleutel, `1|${id}|${ts}|dongles|` + d.map(x => `${x.auto}:${x.type}:${x.accuWh}`).join(';')) };
    }
    return null;
}
// VIN van de auto: komt versleuteld van de lezer (AES-256-GCM, iv 12 + VIN 17 + controle 16 bytes), alleen bij het koppelen. Er gaat nooit een VIN naar Node-RED, MQTT of een
// bestand buiten dit ene; het scherm haalt het hier op. Een ander VIN dan er al staat wacht op bevestiging. Sleutels: profiel-id, of "d:" + kenmerk zolang de dongle nog niet gekoppeld is.
function vinOpen(naam, geheim) {
    const l = eigen(cfg.lezers, String(naam)); if (!l || typeof geheim !== 'string' || !/^[0-9a-f]{90}$/.test(geheim)) return null;
    try {
        const b = Buffer.from(geheim, 'hex'), d = crypto.createDecipheriv('aes-256-gcm', crypto.createHmac('sha256', l.sleutel).update('vin-sleutel').digest(), b.subarray(0, 12), { authTagLength: 16 });
        d.setAuthTag(b.subarray(29)); const vin = Buffer.concat([d.update(b.subarray(12, 29)), d.final()]).toString('latin1');
        return /^[A-HJ-NPR-Z0-9]{17}$/.test(vin) ? vin : null;
    } catch (e) { return null; }
}
const vinRest = () => { const l = Object.keys(cfg.vins).filter(k => k.startsWith('d:')); for (const k of l.slice(0, Math.max(0, l.length - 8))) delete cfg.vins[k]; };
function vinPlaats(k, vin) {   // 'nieuw', 'zelfde' of 'anders' (wacht op bevestiging)
    const er = eigen(cfg.vins, k), n = er && er.vin && er.vin !== vin ? { vin: er.vin, wacht: vin, ts: nu() } : { vin, ts: nu() };
    const uit = n.wacht ? 'anders' : er && er.vin ? 'zelfde' : 'nieuw'; if (uit !== 'zelfde' || er.wacht) { cfg.vins[k] = n; vinRest(); gewijzigd('vin'); } return uit;
}
// Bericht identiteit: null als het niet te openen is of geen VIN bevat. De handtekening is dan al gecontroleerd (lezerKlopt).
function vinOntvang(naam, wie, geheim) { const v = vinOpen(naam, geheim), k = String(wie); return v && (AUTO_OK.test(k) || /^d:[0-9a-f]{32}$/.test(k)) ? vinPlaats(k, v) : null; }
const vinStaat = auto => { const v = eigen(cfg.vins, String(auto)); return v ? (v.wacht ? 'anders' : 'bekend') : null; };
// Koppelen: het VIN dat bij de dongle gemeld is gaat naar het profiel. proef: alleen zeggen wat er zou gebeuren
function vinKoppel(kenmerk, auto, proef) {
    const k = 'd:' + kenmerk, v = eigen(cfg.vins, k), er = eigen(cfg.vins, String(auto)); if (!v || !AUTO_OK.test(String(auto))) return null;
    if (proef) return er && er.vin !== v.vin ? 'anders' : 'goed';
    delete cfg.vins[k]; cfg.vins[auto] = { vin: v.vin, ts: nu() }; gewijzigd('vin'); return 'goed';   // het verschil is bij het koppelen al bevestigd
}
function vinKeuze(o) {
    const a = String((o && o.auto) || ''), v = eigen(cfg.vins, a); if (!v || !v.wacht) return { ok: false, code: 'onbekend', fout: 'Er wacht geen ander VIN.' };
    cfg.vins[a] = { vin: o.vervang === true ? v.wacht : v.vin, ts: nu() }; gewijzigd('vin'); return { ok: true, vins: vinLijst() };
}
const vinLijst = () => Object.fromEntries(Object.entries(cfg.vins).filter(([k]) => !k.startsWith('d:')).map(([k, v]) => [k, { vin: v.vin, wacht: v.wacht || null }]));

// ---------------------------------------------------------------- taal van het startscherm (gezet door tabblad 0)
let taal = 'nl';
let build = '';   // buildnummer van de flows, onderin het startscherm (1.2.4, gezet door tabblad 0)

const gedeeld = {
    versie: VERSIE, bestand: BESTAND,
    status, zet, zetVergrendelMin, lijst, aanvragen: aanvragenLijst, opdracht, controleerBeheerder, appInloggen, eigenPincode, vergeten: vergetenLijst, appHerstel,
    totp: () => totpLijst(false), totpNieuw, totpKoppel, totpBenaming, totpVerwijder,
    kijkWidgets: ids => { kijkWidgets = new Set((ids || []).map(String)); return [...kijkWidgets]; },
    beheerWidgets: ids => { beheerWidgets = new Set((ids || []).map(String)); return beheerWidgets.size; },
    zetTaal: t => { if (/^[a-z]{2}$/.test(String(t || ''))) taal = t; return taal; },
    zetFlows: f => { flows = f || {}; return true; }, appExport, appImport, appOpslag,
    opslag: { doe: (a, o) => opslag.doe(a, o), kaart: () => opslag.kaart(), zetFlow: f => opslag.zetFlow(f), controle: () => opslag.controle(), log: (r, nu) => opslag.log(r, nu), logNu: () => opslag.logNu(), max: MAX_BACKUPS },
    zetBuild: b => { build = String(b || '').replace(/[<>&"']/g, '').slice(0, 60); return build; },
    lezers: { stand: lezersStand, klopt: lezerKlopt, bericht: lezerBericht, vinOntvang, vinStaat, vinKoppel, vinWeg: a => { if (eigen(cfg.vins, String(a))) { delete cfg.vins[a]; gewijzigd('vin'); } }, meting: r => opslag.meting(r) },
    rollen: ROLLEN.slice(),
    rolVan: id => { for (const x of sessies.values()) for (const k of x.sockets) if (k.id === id) return x.rol; return null; },   // voor het logboek: alleen de rol
    sessies: () => [...sessies.values()].filter(sessieGeldig).map(s => ({ naam: s.naam, rol: s.rol, vergrendeld: !!s.vergrendeld, sockets: s.sockets.size })),
    herlaad: () => { cfg = laad(); gebeurtenis.emit('wijziging', { soort: 'alles' }); return status(); },
    on: (e, f) => gebeurtenis.on(e, f),
    off: (e, f) => gebeurtenis.off(e, f),
    _test: { maakOpslag, hotp, b32dec, b32enc, exportSleutel, versleutel, ontsleutel },
};

// ---------------------------------------------------------------- startscherm
const LOGIN_HTML = `<!DOCTYPE html>
<html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>RESS dashboard</title>
<style>
*{box-sizing:border-box}html,body{margin:0;height:100%}
body{background:#121212;font-family:Roboto,Arial,sans-serif;color:#e8e8e8;display:flex;align-items:center;justify-content:center;padding:16px}
.k{width:360px;max-width:100%;background:#1e1e1e;border:1px solid #333;border-radius:14px;padding:28px 24px;display:flex;flex-direction:column;align-items:center;gap:14px;min-height:480px}
h1{font-size:24px;font-weight:500;margin:4px 0 0}.sub{font-size:14px;color:#aaa;text-align:center;margin:0}
.tegel{width:100%;display:flex;align-items:center;gap:12px;padding:10px 14px;border:1px solid #444;border-radius:10px;background:transparent;color:inherit;font-size:17px;cursor:pointer;text-align:left}
.tegel:hover,.tegel:focus{border-color:#2196f3;outline:none}.tegel[disabled]{opacity:.45;cursor:default}
.av{width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;color:#111;flex:none}
.av.b{background:#64b5f6}.av.g{background:#cbd5e1}.av.u{background:#81c784}.av.groot{width:64px;height:64px;font-size:26px}
.nm{flex:1}.rb{font-size:12px;border-radius:99px;padding:2px 9px;border:1px solid}.rb.b{border-color:#2196f3;color:#64b5f6}.rb.g{border-color:#9ca3af;color:#cbd5e1}.rb.u{border-color:#4caf50;color:#81c784}
.veld.tekst input{letter-spacing:normal;font-size:16px}.ok{color:#81c784;font-size:15px;text-align:center;line-height:1.45}
.veld{width:100%;position:relative;border:1px solid #666;border-radius:4px;padding:14px 44px 10px 12px}
.veld label{position:absolute;top:-8px;left:10px;background:#1e1e1e;padding:0 4px;font-size:11px;color:#bbb}
.veld input{width:100%;background:transparent;border:0;color:#e8e8e8;font-size:20px;letter-spacing:6px;outline:none}
.oog{position:absolute;right:10px;top:12px;background:none;border:0;color:#bbb;cursor:pointer;padding:2px}
.knop{width:100%;padding:12px;border-radius:999px;border:0;text-align:center;font-size:16px;font-weight:500;background:#e8e8e8;color:#121212;cursor:pointer}
.knop[disabled]{opacity:.5}.link{background:none;border:0;color:#9ca3af;font-size:14px;cursor:pointer;margin-top:auto}
.fout{color:#f44336;font-size:13px;text-align:center;min-height:18px}.voet{margin-top:auto;font-size:13px;color:#888}.voet.onder{margin-top:0}
.link.nieuw{color:#64b5f6;margin-top:0}.veld select{width:100%;background:#1e1e1e;border:0;color:#e8e8e8;font-size:16px;font-family:inherit;outline:none;padding:0}.veld.keus{padding-right:10px}.veld input[type=date]{color-scheme:dark;letter-spacing:normal;font-size:16px;font-family:inherit}
.vraag{font-size:17px;text-align:center;margin:0;color:#fff}h1{text-align:center}.leeg{font-size:14px;color:#aaa;text-align:center}
.slot{font-size:13px;color:#64b5f6;border:1px solid #2196f3;border-radius:99px;padding:3px 12px}
</style></head><body><div class="k" id="k"></div>
<script>
(function(){
var API='__API__', BASIS='__BASIS__';
var terug=new URLSearchParams(location.search).get('terug')||BASIS+'/';
var T={
 nl:{kies:'Kies je account',beh:'Beheerder',gast:'Gast',pin:'Pincode',vulpin:'Vul je pincode in.',inl:'Inloggen',ander:'Ander account',code:'Code uit Authenticator',bev:'Bevestigen',
     authuitleg:'Open je Authenticator-app en vul de 6-cijferige code in van "RESS dashboard".',fpin:'Pincode onjuist',fcode:'Code onjuist, probeer de nieuwste code',blok:'Geblokkeerd, probeer het over {m} min opnieuw',
     slot:'Dashboard vergrendeld',ontgr:'Ontgrendelen',slotpin:'Vul je pincode in om verder te gaan.',slotcode:'Langer dan een uur vergrendeld. Vul eerst de code uit je Authenticator in.',
     geb:"Gebruiker",aanvr:"Toegang aanvragen",auitleg:"Vraag een account aan. Een beheerder keurt je aanvraag goed of wijst hem af.",anaam:"Naam",pin2:"Pincode herhalen",toel:"Toelichting (optioneel)",verst:"Versturen",terugk:"Terug",averstuurd:"Je aanvraag is verstuurd. Een beheerder moet hem goedkeuren.",fnaam:"Vul een naam in (maximaal 20 tekens)",fbestaat:"Deze naam bestaat al",fpinr:"De pincode moet uit 4 tot 8 cijfers bestaan",fgelijk:"De pincodes zijn niet gelijk",fvol:"Er kunnen nu geen aanvragen meer bij",fwacht:"Wacht nog {m} min voor een nieuwe aanvraag",
     regel:'5 keer fout = 15 minuten geblokkeerd',geen:'Er zijn geen actieve accounts.',uit:'Toegang staat uit.',naar:'Naar het dashboard',demo:'Demo bekijken',over:'nog {n} pogingen',imp:'Een backup importeren',impu:'Log eerst in als Beheerder. Daarna kies je de backup.'},
 en:{kies:'Choose your account',beh:'Administrator',gast:'Guest',pin:'PIN',vulpin:'Enter your PIN.',inl:'Log in',ander:'Other account',code:'Authenticator code',bev:'Confirm',
     authuitleg:'Open your Authenticator app and enter the 6-digit code for "RESS dashboard".',fpin:'Wrong PIN',fcode:'Wrong code, try the newest code',blok:'Blocked, try again in {m} min',
     slot:'Dashboard locked',ontgr:'Unlock',slotpin:'Enter your PIN to continue.',slotcode:'Locked for more than an hour. First enter the code from your Authenticator.',
     geb:"User",aanvr:"Request access",auitleg:"Request an account. An administrator approves or rejects your request.",anaam:"Name",pin2:"Repeat PIN",toel:"Note (optional)",verst:"Send",terugk:"Back",averstuurd:"Your request has been sent. An administrator has to approve it.",fnaam:"Enter a name (max 20 characters)",fbestaat:"This name already exists",fpinr:"The PIN must be 4 to 8 digits",fgelijk:"The PINs do not match",fvol:"No more requests can be added right now",fwacht:"Wait {m} more min before a new request",
     regel:'5 wrong attempts = blocked for 15 minutes',geen:'There are no active accounts.',uit:'Access control is off.',naar:'Go to the dashboard',demo:'View demo',over:'{n} attempts left',imp:'Import a backup',impu:'First log in as Administrator. Then choose the backup.'},
 de:{kies:'Konto wählen',beh:'Administrator',gast:'Gast',pin:'PIN',vulpin:'Gib deine PIN ein.',inl:'Anmelden',ander:'Anderes Konto',code:'Code aus dem Authenticator',bev:'Bestätigen',
     authuitleg:'Öffne deine Authenticator-App und gib den 6-stelligen Code von "RESS dashboard" ein.',fpin:'PIN falsch',fcode:'Code falsch, versuche den neuesten Code',blok:'Gesperrt, versuche es in {m} Min. erneut',
     slot:'Dashboard gesperrt',ontgr:'Entsperren',slotpin:'Gib deine PIN ein, um fortzufahren.',slotcode:'Länger als eine Stunde gesperrt. Gib zuerst den Code aus deinem Authenticator ein.',
     geb:"Benutzer",aanvr:"Zugang beantragen",auitleg:"Beantrage ein Konto. Ein Administrator genehmigt oder lehnt deinen Antrag ab.",anaam:"Name",pin2:"PIN wiederholen",toel:"Bemerkung (optional)",verst:"Senden",terugk:"Zurück",averstuurd:"Dein Antrag wurde gesendet. Ein Administrator muss ihn genehmigen.",fnaam:"Gib einen Namen ein (max. 20 Zeichen)",fbestaat:"Dieser Name existiert bereits",fpinr:"Die PIN muss aus 4 bis 8 Ziffern bestehen",fgelijk:"Die PINs stimmen nicht überein",fvol:"Zurzeit sind keine weiteren Anträge möglich",fwacht:"Warte noch {m} Min. vor einem neuen Antrag",
     regel:'5 Fehlversuche = 15 Minuten gesperrt',geen:'Es gibt keine aktiven Konten.',uit:'Zugang ist aus.',naar:'Zum Dashboard',demo:'Demo ansehen',over:'noch {n} Versuche',imp:'Ein Backup importieren',impu:'Melde dich zuerst als Administrator an. Danach wählst du das Backup.'},
 fr:{kies:'Choisissez votre compte',beh:'Administrateur',gast:'Invité',pin:'Code PIN',vulpin:'Saisissez votre code PIN.',inl:'Se connecter',ander:'Autre compte',code:'Code Authenticator',bev:'Confirmer',
     authuitleg:'Ouvrez votre application Authenticator et saisissez le code à 6 chiffres de "RESS dashboard".',fpin:'Code PIN incorrect',fcode:'Code incorrect, essayez le code le plus récent',blok:'Bloqué, réessayez dans {m} min',
     slot:'Tableau de bord verrouillé',ontgr:'Déverrouiller',slotpin:'Saisissez votre code PIN pour continuer.',slotcode:"Verrouillé depuis plus d'une heure. Saisissez d'abord le code de votre Authenticator.",
     geb:"Utilisateur",aanvr:"Demander l'accès",auitleg:"Demandez un compte. Un administrateur approuve ou refuse votre demande.",anaam:"Nom",pin2:"Répéter le code PIN",toel:"Remarque (facultatif)",verst:"Envoyer",terugk:"Retour",averstuurd:"Votre demande a été envoyée. Un administrateur doit l’approuver.",fnaam:"Saisissez un nom (20 caractères max.)",fbestaat:"Ce nom existe déjà",fpinr:"Le code PIN doit comporter 4 à 8 chiffres",fgelijk:"Les codes PIN ne correspondent pas",fvol:"Aucune demande supplémentaire possible pour le moment",fwacht:"Attendez encore {m} min avant une nouvelle demande",
     regel:'5 erreurs = bloqué 15 minutes',geen:'Aucun compte actif.',uit:"Le contrôle d'accès est désactivé.",naar:'Vers le tableau de bord',demo:'Voir la démo',over:'encore {n} essais',imp:'Importer une sauvegarde',impu:"Connectez-vous d'abord comme Administrateur. Choisissez ensuite la sauvegarde."},
 es:{kies:'Elige tu cuenta',beh:'Administrador',gast:'Invitado',pin:'PIN',vulpin:'Introduce tu PIN.',inl:'Iniciar sesión',ander:'Otra cuenta',code:'Código del Authenticator',bev:'Confirmar',
     authuitleg:'Abre tu app Authenticator e introduce el código de 6 cifras de "RESS dashboard".',fpin:'PIN incorrecto',fcode:'Código incorrecto, prueba el más reciente',blok:'Bloqueado, inténtalo de nuevo en {m} min',
     slot:'Panel bloqueado',ontgr:'Desbloquear',slotpin:'Introduce tu PIN para continuar.',slotcode:'Bloqueado durante más de una hora. Introduce primero el código de tu Authenticator.',
     geb:"Usuario",aanvr:"Solicitar acceso",auitleg:"Solicita una cuenta. Un administrador aprueba o rechaza tu solicitud.",anaam:"Nombre",pin2:"Repetir PIN",toel:"Comentario (opcional)",verst:"Enviar",terugk:"Volver",averstuurd:"Tu solicitud ha sido enviada. Un administrador debe aprobarla.",fnaam:"Introduce un nombre (máx. 20 caracteres)",fbestaat:"Este nombre ya existe",fpinr:"El PIN debe tener de 4 a 8 cifras",fgelijk:"Los PIN no coinciden",fvol:"Ahora no se pueden añadir más solicitudes",fwacht:"Espera {m} min más antes de una nueva solicitud",
     regel:'5 errores = bloqueado 15 minutos',geen:'No hay cuentas activas.',uit:'El control de acceso está desactivado.',naar:'Ir al panel',demo:'Ver demo',over:'quedan {n} intentos',imp:'Importar una copia de seguridad',impu:'Inicia sesión primero como Administrador. Después eliges la copia.'}
};
var V={"nl":{"verg":"Pincode vergeten?","vergk":"Pincode vergeten","vergu":"Vul je geboortedatum in en beantwoord je controlevraag. Daarna kies je meteen een nieuwe pincode.","gebd":"Geboortedatum","vrg":"Controlevraag","antw":"Antwoord","verder":"Verder","regel3":"3 keer fout = een uur niet opnieuw proberen","wn":"Ik weet het niet meer","fherst":"Geboortedatum of antwoord klopt niet","fwacht3":"Te vaak fout. Probeer het over {m} min opnieuw","nieuwk":"Kies een nieuwe pincode","klopt":"Je gegevens kloppen.","npin":"Nieuwe pincode","opsl":"Opslaan en inloggen","oudv":"Je oude pincode vervalt. Op andere apparaten moet je opnieuw inloggen.","welk":"Welkom, {n}","eersteu":"Kies je eigen pincode. Je geboortedatum en controlevraag heb je nodig als je de pincode vergeet.","tijdu":"Je bent er met een tijdelijke pincode. Kies nu een eigen pincode en een controlevraag.","bestk":"Voor als je je pincode vergeet","bestu":"Vul je geboortedatum in en kies een controlevraag. Dan kun je later zelf een nieuwe pincode kiezen. Niemand kan je antwoorden lezen.","gastu":"Geboortedatum en controlevraag mag je leeg laten.","later":"Later","hgev":"Beheerder gevraagd","hok":"De beheerders krijgen een melding.","huit":"Je krijgt van een beheerder een tijdelijke pincode. Log daarmee in. Daarna kies je een eigen pincode en een nieuwe controlevraag.","ninl":"Naar inloggen","hvraag":"Een beheerder kan je een tijdelijke pincode geven. Zal RESS de beheerders een melding sturen?","hstuur":"Melding sturen","nodu":"Er is geen andere beheerder die je kan helpen. Zet in Node-RED, tabblad 0. Toegang, \\u003cb>Toegang UIT\\u003c/b>. Open daarna het dashboard en geef je account bij \\u003ci>Instellingen > 5. Toegang > Accounts\\u003c/i> een nieuwe pincode. Zet Toegang daarna weer AAN.","fdatum":"Vul je geboortedatum in","fantw":"Vul een antwoord in van minstens 2 tekens","fzelfde":"Kies een andere pincode dan die je kreeg","fverl":"Dit duurde te lang. Begin opnieuw.","vragen":["Wat was de naam van je eerste huisdier?","In welke straat woonde je als kind?","Wat was je eerste auto of brommer?","Hoe heette je favoriete leraar of lerares?","Waar ging je eerste vakantie zonder ouders naartoe?"]},"en":{"verg":"Forgot your PIN?","vergk":"Forgot PIN","vergu":"Enter your date of birth and answer your security question. Then you choose a new PIN right away.","gebd":"Date of birth","vrg":"Security question","antw":"Answer","verder":"Continue","regel3":"3 wrong attempts = wait an hour before trying again","wn":"I don't remember","fherst":"Date of birth or answer is not correct","fwacht3":"Too many wrong attempts. Try again in {m} min","nieuwk":"Choose a new PIN","klopt":"Your details are correct.","npin":"New PIN","opsl":"Save and log in","oudv":"Your old PIN no longer works. On other devices you have to log in again.","welk":"Welcome, {n}","eersteu":"Choose your own PIN. You need your date of birth and security question if you forget the PIN.","tijdu":"You logged in with a temporary PIN. Now choose your own PIN and a security question.","bestk":"In case you forget your PIN","bestu":"Enter your date of birth and choose a security question. Then you can choose a new PIN yourself later. Nobody can read your answers.","gastu":"You may leave the date of birth and security question empty.","later":"Later","hgev":"Administrator asked","hok":"The administrators get a notification.","huit":"An administrator gives you a temporary PIN. Log in with it. Then you choose your own PIN and a new security question.","ninl":"Go to log in","hvraag":"An administrator can give you a temporary PIN. Shall RESS notify the administrators?","hstuur":"Send notification","nodu":"There is no other administrator who can help you. In Node-RED, tab 0. Toegang, click \\u003cb>Toegang UIT\\u003c/b>. Then open the dashboard and give your account a new PIN under \\u003ci>Settings > 5. Access > Accounts\\u003c/i>. After that, click Toegang AAN.","fdatum":"Enter your date of birth","fantw":"Enter an answer of at least 2 characters","fzelfde":"Choose a different PIN from the one you were given","fverl":"This took too long. Start again.","vragen":["What was the name of your first pet?","Which street did you live in as a child?","What was your first car or moped?","What was the name of your favourite teacher?","Where did you go on your first holiday without your parents?"]},"de":{"verg":"PIN vergessen?","vergk":"PIN vergessen","vergu":"Gib dein Geburtsdatum ein und beantworte deine Sicherheitsfrage. Danach wählst du sofort eine neue PIN.","gebd":"Geburtsdatum","vrg":"Sicherheitsfrage","antw":"Antwort","verder":"Weiter","regel3":"3 Fehlversuche = eine Stunde warten","wn":"Ich weiß es nicht mehr","fherst":"Geburtsdatum oder Antwort stimmt nicht","fwacht3":"Zu viele Fehlversuche. Versuche es in {m} Min. erneut","nieuwk":"Wähle eine neue PIN","klopt":"Deine Angaben stimmen.","npin":"Neue PIN","opsl":"Speichern und anmelden","oudv":"Deine alte PIN gilt nicht mehr. Auf anderen Geräten musst du dich neu anmelden.","welk":"Willkommen, {n}","eersteu":"Wähle deine eigene PIN. Geburtsdatum und Sicherheitsfrage brauchst du, wenn du die PIN vergisst.","tijdu":"Du hast dich mit einer vorläufigen PIN angemeldet. Wähle jetzt eine eigene PIN und eine Sicherheitsfrage.","bestk":"Falls du deine PIN vergisst","bestu":"Gib dein Geburtsdatum ein und wähle eine Sicherheitsfrage. Dann kannst du später selbst eine neue PIN wählen. Niemand kann deine Antworten lesen.","gastu":"Geburtsdatum und Sicherheitsfrage darfst du leer lassen.","later":"Später","hgev":"Administrator gefragt","hok":"Die Administratoren erhalten eine Meldung.","huit":"Du bekommst von einem Administrator eine vorläufige PIN. Melde dich damit an. Danach wählst du eine eigene PIN und eine neue Sicherheitsfrage.","ninl":"Zur Anmeldung","hvraag":"Ein Administrator kann dir eine vorläufige PIN geben. Soll RESS den Administratoren eine Meldung senden?","hstuur":"Meldung senden","nodu":"Es gibt keinen anderen Administrator, der dir helfen kann. Klicke in Node-RED, Tab 0. Toegang, auf \\u003cb>Toegang UIT\\u003c/b>. Öffne danach das Dashboard und gib deinem Konto unter \\u003ci>Einstellungen > 5. Zugang > Konten\\u003c/i> eine neue PIN. Klicke danach auf Toegang AAN.","fdatum":"Gib dein Geburtsdatum ein","fantw":"Gib eine Antwort mit mindestens 2 Zeichen ein","fzelfde":"Wähle eine andere PIN als die, die du bekommen hast","fverl":"Das hat zu lange gedauert. Beginne von vorn.","vragen":["Wie hieß dein erstes Haustier?","In welcher Straße hast du als Kind gewohnt?","Was war dein erstes Auto oder Moped?","Wie hieß deine Lieblingslehrkraft?","Wohin ging dein erster Urlaub ohne Eltern?"]},"fr":{"verg":"Code PIN oublié ?","vergk":"Code PIN oublié","vergu":"Saisissez votre date de naissance et répondez à votre question de sécurité. Vous choisissez ensuite tout de suite un nouveau code PIN.","gebd":"Date de naissance","vrg":"Question de sécurité","antw":"Réponse","verder":"Continuer","regel3":"3 erreurs = une heure d'attente","wn":"Je ne m'en souviens plus","fherst":"La date de naissance ou la réponse est incorrecte","fwacht3":"Trop d'erreurs. Réessayez dans {m} min","nieuwk":"Choisissez un nouveau code PIN","klopt":"Vos données sont correctes.","npin":"Nouveau code PIN","opsl":"Enregistrer et se connecter","oudv":"Votre ancien code PIN n'est plus valable. Sur les autres appareils, vous devez vous reconnecter.","welk":"Bienvenue, {n}","eersteu":"Choisissez votre propre code PIN. Votre date de naissance et la question de sécurité servent si vous oubliez le code PIN.","tijdu":"Vous avez utilisé un code PIN provisoire. Choisissez maintenant votre propre code PIN et une question de sécurité.","bestk":"En cas d'oubli de votre code PIN","bestu":"Saisissez votre date de naissance et choisissez une question de sécurité. Vous pourrez ainsi choisir vous-même un nouveau code PIN plus tard. Personne ne peut lire vos réponses.","gastu":"Vous pouvez laisser vides la date de naissance et la question de sécurité.","later":"Plus tard","hgev":"Administrateur prévenu","hok":"Les administrateurs reçoivent une notification.","huit":"Un administrateur vous donne un code PIN provisoire. Connectez-vous avec ce code. Vous choisissez ensuite votre propre code PIN et une nouvelle question de sécurité.","ninl":"Vers la connexion","hvraag":"Un administrateur peut vous donner un code PIN provisoire. RESS doit-il prévenir les administrateurs ?","hstuur":"Envoyer la notification","nodu":"Aucun autre administrateur ne peut vous aider. Dans Node-RED, onglet 0. Toegang, cliquez sur \\u003cb>Toegang UIT\\u003c/b>. Ouvrez ensuite le tableau de bord et donnez un nouveau code PIN à votre compte dans \\u003ci>Paramètres > 5. Accès > Comptes\\u003c/i>. Cliquez ensuite sur Toegang AAN.","fdatum":"Saisissez votre date de naissance","fantw":"Saisissez une réponse d'au moins 2 caractères","fzelfde":"Choisissez un autre code PIN que celui que vous avez reçu","fverl":"Cela a pris trop de temps. Recommencez.","vragen":["Quel était le nom de votre premier animal ?","Dans quelle rue habitiez-vous enfant ?","Quelle était votre première voiture ou mobylette ?","Comment s'appelait votre professeur préféré ?","Où avez-vous passé vos premières vacances sans vos parents ?"]},"es":{"verg":"¿Has olvidado tu PIN?","vergk":"PIN olvidado","vergu":"Introduce tu fecha de nacimiento y responde a tu pregunta de seguridad. Después eliges enseguida un PIN nuevo.","gebd":"Fecha de nacimiento","vrg":"Pregunta de seguridad","antw":"Respuesta","verder":"Continuar","regel3":"3 errores = una hora de espera","wn":"Ya no me acuerdo","fherst":"La fecha de nacimiento o la respuesta no es correcta","fwacht3":"Demasiados errores. Inténtalo de nuevo en {m} min","nieuwk":"Elige un PIN nuevo","klopt":"Tus datos son correctos.","npin":"PIN nuevo","opsl":"Guardar e iniciar sesión","oudv":"Tu PIN anterior deja de valer. En otros dispositivos tendrás que iniciar sesión de nuevo.","welk":"Hola, {n}","eersteu":"Elige tu propio PIN. Necesitarás tu fecha de nacimiento y la pregunta de seguridad si olvidas el PIN.","tijdu":"Has entrado con un PIN provisional. Elige ahora tu propio PIN y una pregunta de seguridad.","bestk":"Por si olvidas tu PIN","bestu":"Introduce tu fecha de nacimiento y elige una pregunta de seguridad. Así podrás elegir tú mismo un PIN nuevo más adelante. Nadie puede leer tus respuestas.","gastu":"Puedes dejar vacías la fecha de nacimiento y la pregunta de seguridad.","later":"Más tarde","hgev":"Administrador avisado","hok":"Los administradores reciben un aviso.","huit":"Un administrador te dará un PIN provisional. Inicia sesión con él. Después eliges tu propio PIN y una nueva pregunta de seguridad.","ninl":"Ir a iniciar sesión","hvraag":"Un administrador puede darte un PIN provisional. ¿Quieres que RESS avise a los administradores?","hstuur":"Enviar aviso","nodu":"No hay otro administrador que pueda ayudarte. En Node-RED, pestaña 0. Toegang, haz clic en \\u003cb>Toegang UIT\\u003c/b>. Después abre el panel y da a tu cuenta un PIN nuevo en \\u003ci>Ajustes > 5. Acceso > Cuentas\\u003c/i>. Luego haz clic en Toegang AAN.","fdatum":"Introduce tu fecha de nacimiento","fantw":"Introduce una respuesta de al menos 2 caracteres","fzelfde":"Elige un PIN distinto del que te dieron","fverl":"Ha tardado demasiado. Empieza de nuevo.","vragen":["¿Cómo se llamaba tu primera mascota?","¿En qué calle vivías de niño?","¿Cuál fue tu primer coche o ciclomotor?","¿Cómo se llamaba tu profesor favorito?","¿Adónde fuiste en tus primeras vacaciones sin tus padres?"]}};
for(var tl in V)for(var tk in V[tl])T[tl][tk]=V[tl][tk];
var t=T.nl, st=null, acc=null, voorlopig=null, slot=null, k=document.getElementById('k');
function e(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function post(p,b){return fetch(API+p,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify(b)}).then(function(r){return r.json()})}
function rk(r){return r==='beheerder'?'b':(r==='gebruiker'?'u':'g')}
function rb(r){return '<span class="rb '+rk(r)+'">'+(r==='beheerder'?t.beh:(r==='gebruiker'?t.geb:t.gast))+'</span>'}
function av(a,groot){return '<span class="av '+rk(a.rol)+(groot?' groot':'')+'">'+e(a.naam.charAt(0).toUpperCase())+'</span>'}
function blokTekst(m){return t.blok.replace('{m}',m)}
function bld(){return st&&st.build?' · '+e(st.build):''}
var importeren=false,herstel=null;
function start(){
 herstel=null; importeren=false;merk(false);
 fetch(API+'/start',{credentials:'same-origin',cache:'no-store'}).then(function(r){return r.json()}).then(function(d){
  st=d; t=T[d.taal]||T.nl; document.documentElement.lang=d.taal||'nl';
  if(d.toegang&&d.vergrendeld){slot=d.vergrendeld;acc=slot;voorlopig=null;vooraf(d.bestanden);
   return scherm(slot.code?'code':'pin',slot.geblokkeerdMin?blokTekst(slot.geblokkeerdMin):'')}
  slot=null;
  if(!d.toegang){k.innerHTML='<h1>RESS dashboard</h1><p class="sub">'+t.uit+'</p><button class="knop" id="n">'+t.naar+'</button>';document.getElementById('n').onclick=function(){location.href=terug};return}
  var h='<h1>RESS dashboard</h1><p class="sub">'+t.kies+'</p>';
  if(!d.accounts.length)h+='<p class="leeg">'+t.geen+'</p>';
  d.accounts.forEach(function(a,i){h+='<button class="tegel" data-i="'+i+'">'+av(a)+'<span class="nm">'+e(a.naam)+'</span>'+rb(a.rol)+'</button>'});
  if(d.aanvragen)h+='<button class="link" id="aanvr" style="margin-top:4px">'+t.aanvr+'</button>';
  if(d.importeren)h+='<button class="link" id="imp" style="margin-top:4px">'+t.imp+'</button>';
  if(d.demo)h+='<a class="link" href="'+BASIS+'/__demo" target="_blank" rel="noopener" style="margin-top:4px;text-decoration:none">'+t.demo+'</a>';
  h+='<div class="voet">RoboSoftNL 2026 ©'+bld()+'</div>';
  k.innerHTML=h;
  vooraf(d.bestanden);
  if(d.importeren)document.getElementById('imp').onclick=importScherm;
  if(d.aanvragen)document.getElementById('aanvr').onclick=function(){aanvragen()};
  k.querySelectorAll('.tegel').forEach(function(b){b.onclick=function(){kies(d.accounts[+b.dataset.i])}});
  var eerste=k.querySelector('.tegel'); if(eerste)eerste.focus();
 }).catch(function(){k.innerHTML='<h1>RESS dashboard</h1><p class="fout">Geen verbinding</p>'});
}
// Het dashboard alvast laden terwijl het startscherm open staat: alleen de schermbestanden, geen gegevens (die komen pas na het inloggen)
function vooraf(l){(l||[]).forEach(function(u){if(document.querySelector('link[href="'+u+'"]'))return;var x=document.createElement('link');x.rel=/\\.css$/.test(u)?'prefetch':'modulepreload';if(x.rel==='prefetch')x.as='style';x.href=u;document.head.appendChild(x)})}
// Importeren (1.2.7): eerst inloggen als Beheerder; het dashboard opent daarna het importscherm (sessionStorage van dit tabblad)
function merk(aan){try{if(aan)sessionStorage.setItem('ress-import','1');else sessionStorage.removeItem('ress-import')}catch(x){}}
function importScherm(){
 var l=st.accounts.filter(function(a){return a.rol==='beheerder'}); importeren=true;
 k.innerHTML='<h1>'+t.imp+'</h1><p class="sub">'+t.impu+'</p>'+l.map(function(a,i){return '<button class="tegel" data-i="'+i+'">'+av(a)+'<span class="nm">'+e(a.naam)+'</span>'+rb(a.rol)+'</button>'}).join('')+'<button class="link" id="terug">'+t.terugk+'</button>';
 document.getElementById('terug').onclick=start;
 k.querySelectorAll('.tegel').forEach(function(b){b.onclick=function(){kies(l[+b.dataset.i])}});
 var eerste=k.querySelector('.tegel'); if(eerste)eerste.focus();
}
function kies(a){acc=a;voorlopig=null;
 if(st.auth&&a.rol==='beheerder'&&!a.codeOver)return scherm('code');
 if(st.pincode)return scherm('pin');
 inloggen('');
}
function scherm(soort,melding){
 var code=soort==='code';
 k.innerHTML=(slot?'<div class="slot">&#128274; '+t.slot+'</div>':'')+av(acc,true)+'<h1>'+e(acc.naam)+'</h1><p class="sub">'+(slot?(code?t.slotcode:t.slotpin):(code?t.authuitleg:t.vulpin))+'</p>'+
  '<div class="veld"><label>'+(code?t.code:t.pin)+'</label><input id="in" type="password" inputmode="numeric" autocomplete="'+(code?'one-time-code':'current-password')+'" maxlength="'+(code?6:8)+'">'+
  '<button class="oog" id="oog" type="button" aria-label="Toon">&#128065;</button></div>'+
  '<button class="knop" id="ok">'+(code?t.bev:(slot?t.ontgr:t.inl))+'</button><div class="fout" id="f">'+(melding||'')+'</div><div class="sub" style="font-size:12px">'+t.regel+'</div>'+(!code&&st.pincode&&st.vergeten?'<button class="link nieuw" id="verg">'+t.verg+'</button>':'')+
  '<button class="link" id="terug">'+t.ander+'</button>'+(slot?'<div class="voet onder">RoboSoftNL 2026 ©'+bld()+'</div>':'');
 var inp=document.getElementById('in'); inp.focus();
 document.getElementById('oog').onclick=function(){inp.type=inp.type==='password'?'text':'password';inp.focus()};
 document.getElementById('terug').onclick=slot?anderAccount:start;
 if(document.getElementById('verg'))document.getElementById('verg').onclick=vergeten;
 var ga=function(){var w=inp.value.replace(/\\D/g,''); if(!w)return; document.getElementById('ok').disabled=true;
  if(code){post('/code',{id:acc.id,code:w}).then(function(r){
    if(r.ok&&herstel){voorlopig=r.voorlopig;return vraagScherm()}
    if(r.ok){voorlopig=r.voorlopig; if(st.pincode||slot)scherm('pin'); else inloggen('');}
    else scherm('code',r.fout==='geblokkeerd'?blokTekst(r.min):t.fcode)})}
  else inloggen(w)};
 document.getElementById('ok').onclick=ga;
 inp.onkeydown=function(ev){if(ev.key==='Enter')ga(); if(ev.key==='Escape'&&!slot)start()};
}
// Vergrendeld: eerst de sessie op de Cerbo afmelden, daarna de accountkeuze. Inloggen gaat dan met alle gewone controles.
function anderAccount(){
 var b=document.getElementById('terug'); b.disabled=true;
 post('/uitloggen',{}).then(start).catch(function(){b.disabled=false;document.getElementById('f').textContent='Geen verbinding'});
}
function veld(id,label,type,extra){return '<div class="veld'+(type==='text'?' tekst':'')+'"><label>'+label+'</label><input id="'+id+'" type="'+type+'" '+(extra||'')+'>'+(type==='password'?'<button class="oog" type="button" data-v="'+id+'" aria-label="Toon">&#128065;</button>':'')+'</div>'}
function aanvragen(melding){
 k.innerHTML='<h1>'+t.aanvr+'</h1><p class="sub">'+t.auitleg+'</p>'+
  veld('an',t.anaam,'text','maxlength="20" autocomplete="off"')+
  veld('ap',t.pin,'password','inputmode="numeric" maxlength="8" autocomplete="new-password"')+
  veld('ap2',t.pin2,'password','inputmode="numeric" maxlength="8" autocomplete="new-password"')+
  veld('at',t.toel,'text','maxlength="100" autocomplete="off"')+
  '<button class="knop" id="av">'+t.verst+'</button><div class="fout" id="f">'+(melding||'')+'</div><button class="link" id="terug">'+t.terugk+'</button>';
 k.querySelectorAll('.oog').forEach(function(b){b.onclick=function(){var i=document.getElementById(b.dataset.v);i.type=i.type==='password'?'text':'password';i.focus()}});
 document.getElementById('terug').onclick=start;
 var n=document.getElementById('an'); n.focus();
 var fout=function(x){document.getElementById('f').textContent=x;document.getElementById('av').disabled=false};
 var stuur=function(){
  var naam=n.value.trim(),p1=document.getElementById('ap').value,p2=document.getElementById('ap2').value,toel=document.getElementById('at').value.trim();
  if(!naam||naam.length>20)return fout(t.fnaam);
  if(!/^\\d{4,8}$/.test(p1))return fout(t.fpinr);
  if(p1!==p2)return fout(t.fgelijk);
  document.getElementById('av').disabled=true;
  post('/aanvragen',{naam:naam,pincode:p1,toelichting:toel}).then(function(r){
   if(r.ok){k.innerHTML='<h1>'+t.aanvr+'</h1><p class="ok">&#10003; '+t.averstuurd+'</p><button class="knop" id="terug">'+t.terugk+'</button><div class="voet">RoboSoftNL 2026 ©'+bld()+'</div>';document.getElementById('terug').onclick=start;return}
   fout({naam:t.fnaam,bestaat:t.fbestaat,pin:t.fpinr,vol:t.fvol,wacht:t.fwacht.replace('{m}',r.min)}[r.fout]||t.uit);
  }).catch(function(){fout('Geen verbinding')});
 };
 document.getElementById('av').onclick=stuur;
 k.querySelectorAll('input').forEach(function(i){i.onkeydown=function(ev){if(ev.key==='Enter')stuur(); if(ev.key==='Escape')start()}});
}
// Pincode vergeten (1.4.0): herstelgegevens invullen, of de beheerders een melding sturen
function kop(){return av(acc,true)+'<h1>'}
function terugNaarPin(){herstel=null;voorlopig=null;if(slot)return start();kies(acc)}
function vergeten(){
 post('/vergeten',{id:acc.id}).then(function(r){
  if(!r.ok)return start();
  herstel=r;
  if(r.weg!=='zelf')return hulpScherm();
  if(r.code)return scherm('code');
  vraagScherm();
 }).catch(function(){var f=document.getElementById('f');if(f)f.textContent='Geen verbinding'});
}
function ogen(){k.querySelectorAll('.oog').forEach(function(b){b.onclick=function(){var i=document.getElementById(b.dataset.v);i.type=i.type==='password'?'text':'password';i.focus()}})}
function enter(f,terug){k.querySelectorAll('input').forEach(function(i){i.onkeydown=function(ev){if(ev.key==='Enter')f(); if(ev.key==='Escape')terug()}})}
function vandaag(){return new Date().toISOString().slice(0,10)}
function vraagScherm(melding){
 var dicht=herstel.min>0; if(dicht&&!melding)melding=t.fwacht3.replace('{m}',herstel.min);
 k.innerHTML=kop()+t.vergk+'</h1><p class="sub">'+t.vergu+'</p>'+
  (dicht?'':veld('hd',t.gebd,'date','max="'+vandaag()+'" min="1900-01-01" autocomplete="off"')+'<p class="vraag">'+t.vragen[herstel.vraag-1]+'</p>'+veld('ha',t.antw,'text','maxlength="60" autocomplete="off" autocapitalize="off"')+'<button class="knop" id="ok">'+t.verder+'</button>')+
  '<div class="fout" id="f">'+(melding||'')+'</div><div class="sub" style="font-size:12px">'+t.regel3+'</div>'+
  (herstel.hulp?'<button class="link nieuw" id="wn">'+t.wn+'</button>':'')+'<button class="link" id="terug">'+t.terugk+'</button>';
 document.getElementById('terug').onclick=terugNaarPin;
 if(herstel.hulp)document.getElementById('wn').onclick=stuurHulp;
 if(dicht)return;
 var d=document.getElementById('hd'),a=document.getElementById('ha'),knop=document.getElementById('ok');d.focus();
 var ga=function(){
  if(!d.value||!a.value.trim()){document.getElementById('f').textContent=!d.value?t.fdatum:t.fantw;return}
  knop.disabled=true;
  post('/herstellen',{id:acc.id,datum:d.value,antwoord:a.value,voorlopig:voorlopig}).then(function(r){
   if(r.ok)return kiesScherm(r);
   if(r.fout==='code-opnieuw')return scherm('code');
   if(r.fout==='dicht'){herstel.weg=r.weg;return hulpScherm()}
   if(r.fout==='wacht'){herstel.min=r.min;return vraagScherm()}
   if(r.fout==='herstel'){knop.disabled=false;a.value='';a.focus();document.getElementById('f').textContent=t.fherst+' ('+t.over.replace('{n}',r.over)+')';return}
   start();
  }).catch(function(){knop.disabled=false;document.getElementById('f').textContent='Geen verbinding'})};
 knop.onclick=ga;enter(ga,terugNaarPin);
}
function hulpScherm(){
 var nr=herstel.weg==='nodered';
 k.innerHTML=kop()+t.vergk+'</h1><p class="sub" style="font-size:15px;line-height:1.45">'+(nr?t.nodu:t.hvraag)+'</p>'+(nr?'':'<button class="knop" id="ok">'+t.hstuur+'</button>')+'<div class="fout" id="f"></div><button class="link" id="terug">'+t.terugk+'</button>';
 document.getElementById('terug').onclick=terugNaarPin;
 if(!nr)document.getElementById('ok').onclick=stuurHulp;
}
function stuurHulp(){
 this.disabled=true;var b=this;
 post('/hulp',{id:acc.id}).then(function(r){
  if(!r.ok){if(r.fout==='nodered'){herstel.weg='nodered';return hulpScherm()}b.disabled=false;document.getElementById('f').textContent=r.fout==='vol'?t.fvol:r.fout==='wacht'?t.fwacht.replace('{m}',r.min):t.geen;return}
  k.innerHTML=kop()+t.hgev+'</h1><p class="ok">&#10003; '+t.hok+'</p><p class="sub">'+t.huit+'</p><button class="knop" id="ok">'+t.ninl+'</button>';
  document.getElementById('ok').onclick=terugNaarPin;
 }).catch(function(){b.disabled=false;document.getElementById('f').textContent='Geen verbinding'});
}
// Eigen pincode en/of herstelgegevens kiezen: na de controlevraag, met een tijdelijke pincode, bij de eerste keer en bij een bestaand account
function kiesScherm(o){
 var uit={vergeten:'<p class="ok" style="margin:0">&#10003; '+t.klopt+'</p>',tijdelijk:'<p class="sub">'+t.tijdu+'</p>',eerste:'<p class="sub">'+t.eersteu+'</p>',bestaand:'<p class="sub">'+t.bestu+'</p>'}[o.soort];
 k.innerHTML=kop()+(o.soort==='eerste'?t.welk.replace('{n}',e(acc.naam)):o.soort==='bestaand'?t.bestk:t.nieuwk)+'</h1>'+uit+
  (o.pincode?veld('kp',t.npin,'password','inputmode="numeric" maxlength="8" autocomplete="new-password"')+veld('kp2',t.pin2,'password','inputmode="numeric" maxlength="8" autocomplete="new-password"'):'')+
  (o.herstel?veld('kd',t.gebd,'date','max="'+vandaag()+'" min="1900-01-01" autocomplete="off"')+'<div class="veld tekst keus"><label>'+t.vrg+'</label><select id="kv">'+t.vragen.map(function(v,i){return '<option value="'+(i+1)+'">'+v+'</option>'}).join('')+'</select></div>'+veld('ka',t.antw,'text','maxlength="60" autocomplete="off" autocapitalize="off"'):'')+
  (o.magLeeg?'<div class="sub" style="font-size:12px">'+t.gastu+'</div>':'')+
  '<button class="knop" id="ok">'+t.opsl+'</button><div class="fout" id="f"></div>'+(o.soort==='vergeten'?'<div class="sub" style="font-size:12px">'+t.oudv+'</div>':'')+
  '<button class="link" id="terug">'+(o.later?t.later:t.terugk)+'</button>';
 ogen();
 var w=function(id){var x=document.getElementById(id);return x?x.value:''},knop=document.getElementById('ok');
 var fout=function(x){document.getElementById('f').textContent=x;knop.disabled=false};
 var stuur=function(b){b.token=o.token;b.terug=terug;knop.disabled=true;
  post('/instellen',b).then(function(r){
   if(r.ok){merk(importeren);try{sessionStorage.removeItem('ress-kaart-later');sessionStorage.removeItem('ress-vakken')}catch(x){}location.replace(r.naar);return}
   fout({pin:t.fpinr,zelfde:t.fzelfde,datum:t.fdatum,antwoord:t.fantw}[r.fout]||t.fverl);
   if(r.fout==='verlopen')setTimeout(start,2500);
  }).catch(function(){fout('Geen verbinding')})};
 var ga=function(){
  if(o.pincode){if(!/^\\d{4,8}$/.test(w('kp')))return fout(t.fpinr); if(w('kp')!==w('kp2'))return fout(t.fgelijk)}
  if(o.herstel&&!(o.magLeeg&&!w('kd')&&!w('ka').trim())){if(!w('kd'))return fout(t.fdatum); if(w('ka').trim().length<2)return fout(t.fantw)}
  stuur({pincode:w('kp'),datum:w('kd'),vraag:Number(w('kv'))||0,antwoord:w('ka')})};
 knop.onclick=ga;
 var weg=o.later?function(){stuur({later:true})}:start;
 document.getElementById('terug').onclick=weg;enter(ga,weg);
 var eerste=k.querySelector('input'); if(eerste)eerste.focus();
}
function inloggen(pin){
 post(slot?'/ontgrendelen':'/inloggen',{id:acc.id,pin:pin,voorlopig:voorlopig,terug:terug}).then(function(r){
  if(r.ok){merk(importeren);try{sessionStorage.removeItem('ress-kaart-later');sessionStorage.removeItem('ress-vakken')}catch(e){}location.replace(r.naar);return}
  if(r.fout==='code-opnieuw')return scherm('code');
  if(r.fout==='instellen')return kiesScherm(r);
  if(r.fout==='geblokkeerd')return scherm(st.pincode?'pin':'code',blokTekst(r.min));
  if(r.fout==='pin')return scherm('pin',t.fpin+(r.over>0&&r.over<5?' ('+t.over.replace('{n}',r.over)+')':''));
  start();
 });
}
start();
})();
</script></body></html>`;

module.exports = {
    dashboard: { middleware, ioMiddleware },
    functionGlobalContext: { ressToegang: gedeeld },
};
