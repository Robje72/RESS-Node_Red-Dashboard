// Zet de toegangsmodule van RESS op de Cerbo (build 70). Dit script staat even in de map van Node-RED en verwijdert zichzelf.
// Geen root nodig: de map is van Node-RED zelf. Bestaande bestanden krijgen eerst een back-up (<naam>.bak-JJJJMMDD-UUMM).
// Uitkomst op de laatste regel: RESS-KLAAR, of RESS-FOUT: schrijven | instellingen | bestand
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { spawnSync } = require('child_process');
const MAP = __dirname, NIEUW = '__MODULE__', BESTANDEN = __BESTANDEN__;
const klaar = (t) => { try { fs.unlinkSync(__filename); } catch (e) { /* al weg */ } console.log(t); process.exit(0); };
const pad = (n) => path.join(MAP, n), t = new Date(), twee = (x) => String(x).padStart(2, '0');
const stempel = `${t.getFullYear()}${twee(t.getMonth() + 1)}${twee(t.getDate())}-${twee(t.getHours())}${twee(t.getMinutes())}`;
const lees = (n) => { try { return fs.readFileSync(pad(n), 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } };
const ouder = (a, b) => { const x = String(a).split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== y[i]) return (x[i] || 0) < y[i]; return false; };
const laadt = (n) => spawnSync(process.execPath, ['-e', 'const m=require(process.argv[1]);process.exit(m&&typeof m==="object"?0:3)', pad(n)], { cwd: MAP, timeout: 20000 });
const vervang = (n, inhoud) => {   // eerst naast het oude bestand schrijven, dan in één keer verwisselen
    if (fs.existsSync(pad(n))) fs.copyFileSync(pad(n), pad(n + '.bak-' + stempel));
    fs.writeFileSync(pad(n + '.ress'), inhoud, { mode: 0o644 }); fs.renameSync(pad(n + '.ress'), pad(n));
};
try { fs.writeFileSync(pad('ress-proef.tmp'), 'x'); fs.unlinkSync(pad('ress-proef.tmp')); } catch (e) { klaar('RESS-FOUT: schrijven ' + e.message); }
try {
    const nu = lees('ress-toegang.js'), versie = nu ? (/const VERSIE = '([\d.]+)'/.exec(nu) || [])[1] || '0' : null;
    const uit = Object.fromEntries(Object.entries(BESTANDEN).map(([n, b]) => [n, zlib.gunzipSync(Buffer.from(b, 'base64'))]));
    if (versie === null || ouder(versie, NIEUW)) for (const n of Object.keys(uit)) { const h = lees(n); if (h === null || h !== uit[n].toString('utf8')) vervang(n, uit[n]); }
    else for (const n of Object.keys(uit)) if (lees(n) === null) vervang(n, uit[n]);
    // settings-user.js: alleen aanvullen, nooit iets weghalen
    const S = 'settings-user.js', oud = lees(S);
    if (oud === null || !oud.trim()) vervang(S, "module.exports = {\n    ...require('./ress-toegang.js')\n};\n");
    else if (!/^(?!\s*(\/\/|\*)).*ress-toegang(\.js)?['"]/m.test(oud)) {
        const erbij = "\n\n// Toegang tot het RESS-dashboard (toegevoegd door RESS)\n;(() => {\n    const oud = module.exports || {}, ress = require('./ress-toegang.js');\n    module.exports = { ...oud, ...ress };\n"
            + "    for (const k of ['dashboard', 'functionGlobalContext']) if (oud[k] && ress[k]) module.exports[k] = { ...oud[k], ...ress[k] };\n})();\n";
        const proef = 'ress-proef-instellingen.js';
        fs.writeFileSync(pad(proef), oud.replace(/\s*$/, '') + erbij);
        const eerst = laadt(S), r = laadt(proef); fs.unlinkSync(pad(proef));
        const botst = /\bdashboard\b[\s\S]*\b(middleware|ioMiddleware)\b/.test(oud.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, ''));   // eigen beveiliging van iemand anders: niet overschrijven
        if (eerst.status !== 0 || r.status !== 0 || botst) klaar('RESS-FOUT: instellingen ' + (botst ? 'er staat al een middleware in' : String(r.stderr || eerst.stderr).split('\n')[4] || ''));
        vervang(S, oud.replace(/\s*$/, '') + erbij);
    }
    const c = laadt(S);
    if (c.status !== 0) {
        const bak = pad(S + '.bak-' + stempel);
        if (fs.existsSync(bak)) fs.copyFileSync(bak, pad(S)); else fs.unlinkSync(pad(S));
        klaar('RESS-FOUT: instellingen ' + String(c.stderr).split('\n')[4]);
    }
    klaar('RESS-KLAAR ' + NIEUW);
} catch (e) { klaar('RESS-FOUT: bestand ' + e.message); }
