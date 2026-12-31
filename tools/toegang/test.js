// Proeven van Pincode vergeten (build 76): echte toegangsmodule, echte HTTP-verzoeken, verzonnen accounts. Draaien: node tools/toegang/test.js
const os = require('os'), fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const map = fs.mkdtempSync(path.join(os.tmpdir(), 'ress-tg-')), BESTAND = path.join(map, 'ress-toegang.json');
process.env.RESS_TOEGANG_BESTAND = BESTAND;
const echt = Date.now; let extra = 0; Date.now = () => echt() + extra;
const UUR = 3600000, m = require('../../cerbo/ress-toegang.js'), T = m.functionGlobalContext.ressToegang, meldingen = [];
T.on('melding', x => meldingen.push(x.tekst));
let poort = 0, ip = 1;
function vraag(pad, body, koek) {   // elk "apparaat" een eigen lokaal adres
    return new Promise((ok, nok) => {
        const r = http.request({ host: '127.0.0.1', port: poort, localAddress: '127.0.0.' + ip, path: '/dashboard/__toegang' + pad, method: body ? 'POST' : 'GET', headers: Object.assign({ 'Content-Type': 'application/json' }, koek ? { Cookie: koek } : {}) }, a => {
            let d = ''; a.on('data', x => { d += x; }); a.on('end', () => { let j = null; try { j = JSON.parse(d); } catch (e) { /* html */ } ok({ code: a.statusCode, j, koek: (a.headers['set-cookie'] || []).map(x => x.split(';')[0]).filter(x => /^ress_sessie=./.test(x))[0], tekst: d }); });
        }); r.on('error', nok); if (body) r.write(JSON.stringify(body)); r.end();
    });
}
const sid = n => T.lijst().find(a => a.naam === n).id, inloggen = (n, pin, voorlopig) => vraag('/inloggen', { id: sid(n), pin, voorlopig }).then(x => Object.assign(x.j, { koek: x.koek }));
const GOED = { datum: '1988-03-14', vraag: 1, antwoord: 'Bello' };
const kies = (token, o) => vraag('/instellen', Object.assign({ token }, o)).then(x => Object.assign(x.j, { koek: x.koek }));
let gedaan = 0; const proef = async (naam, f) => { try { await f(); gedaan++; } catch (e) { console.log('FOUT', naam, '\n', e.message, (e.stack.match(/test\.js:\d+/g) || []).slice(0, 2).join(' ')); process.exitCode = 1; } };

http.createServer((q, r) => m.dashboard.middleware(q, r, () => r.end('open'))).listen(0, '0.0.0.0', async function () {
    poort = this.address().port;
    const eerste = await vraag('/eerste', { naam: 'Alex', pincode: '1111' }), alex = eerste.koek;
    const beheer = (o, k) => vraag('/beheer', { actie: 'account', opdracht: o }, k || alex).then(x => x.j);
    await beheer({ actie: 'nieuw', naam: 'Sam', rol: 'gebruiker', pincode: '2222' }); await beheer({ actie: 'nieuw', naam: 'Visitor', rol: 'gast', pincode: '3333' });

    await proef('eerste keer: eigen pincode en herstelgegevens verplicht', async () => {
        const r = await inloggen('Sam', '2222'); assert.equal(r.fout, 'instellen'); assert.equal(r.soort, 'eerste'); assert.ok(!r.koek && r.pincode && r.herstel && !r.later);
        assert.equal((await kies(r.token, { later: true })).fout, 'pin');
        assert.equal((await kies(r.token, { pincode: '2222', ...GOED })).fout, 'zelfde');
        for (const d of ['', '1988-02-31', '2999-01-01', '14-03-1988', '1800-01-01']) assert.equal((await kies(r.token, { pincode: '4444', ...GOED, datum: d })).fout, 'datum');
        assert.equal((await kies(r.token, { pincode: '4444', ...GOED, vraag: 6 })).fout, 'vraag'); assert.equal((await kies(r.token, { pincode: '4444', ...GOED, antwoord: ' a. ' })).fout, 'antwoord');
        const k = await kies(r.token, { pincode: '4444', ...GOED }); assert.ok(k.ok && k.koek);
        assert.equal((await kies(r.token, { pincode: '5555', ...GOED })).fout, 'verlopen', 'token een keer');
        assert.equal((await inloggen('Sam', '2222')).fout, 'pin'); assert.ok((await inloggen('Sam', '4444')).ok);
    });
    await proef('afstemming met de app: pinTs, vragen, oudere app', async () => {
        const v = T.appHerstel({ stap: 'vraag', id: sid('Sam') }, 'x'); assert.equal(v.vragen.length, 5); assert.equal(v.vragen[0].id, 1); assert.equal(typeof v.code, 'boolean');
        const g = T.appInloggen({ id: sid('Alex'), pincode: '1111' }, 'x'); assert.ok(g.ok, 'zonder herstelgegevens blijft de app binnenkomen'); assert.ok(g.instellen.later && g.instellen.vragen.length === 5);
        assert.ok((await beheer({ actie: 'nieuw', naam: 'Kim', rol: 'gebruiker', pincode: '9999' })).ok); const n = T.appInloggen({ id: sid('Kim'), pincode: '9999' }, 'x'); assert.ok(n.ok && n.instellen.soort === 'eerste');
        const pt = () => T.lijst().find(a => a.naam === 'Kim').pinTs, voor = pt(); assert.ok(voor > 0); extra += 5000;
        await beheer({ actie: 'wijzig', id: sid('Kim'), pincode: '9998' }); assert.ok(pt() > voor); const na = pt(); extra += 5000;
        const t = await beheer({ actie: 'tijdelijk', id: sid('Kim') }); assert.equal(pt(), na, 'tijdelijke pincode wijzigt pinTs niet'); const a = T.appInloggen({ id: sid('Kim'), pincode: t.tijdelijk.pincode }, 'x'); assert.ok(!a.ok && /tijdelijke pincode/.test(a.fout));
        assert.ok(!T.eigenPincode({ id: sid('Kim'), oud: t.tijdelijk.pincode, nieuw: '8888' }).ok, 'tijdelijke pincode is geen gewone pincode'); await beheer({ actie: 'verwijder', id: sid('Kim') });
    });
    await proef('berichten van en naar de app (functies van 6.0)', async () => {
        const lees = f => fs.readFileSync(path.join(__dirname, '../app-koppeling', f), 'utf8');
        const draai = (f, topic, payload) => { const uit = []; const r = new Function('global', 'flow', 'context', 'node', 'msg', 'DICHT', lees(f))({ get: k => k === 'ressToegang' ? T : k === 'ress_hoofdschakelaar' ? { aan: true } : undefined, set() { } }, { get() { }, set() { } }, { get() { }, set() { } }, { status() { }, warn() { }, send: x => uit.push(x) }, { topic, payload }, null); return [r, ...uit].flat(3).filter(Boolean); };
        const H = p => draai('herstel.js', 'robosoft/ress/accounts/herstel', Object.assign({ ref: 'r1', apparaat: 'Telefoon' }, p))[0];
        const v = H({ stap: 'vraag', naam: 'Sam' }); assert.ok(v.payload.ok && v.retain === false && v.payload.ref === 'r1' && v.payload.weg === 'zelf');
        assert.equal(H({ stap: 'onzin' }).payload.fout, 'stap'); assert.ok(H({ stap: 'controleren', naam: 'Sam', datum: '1988-03-14', antwoord: 'nee' }).payload.tekst);
        const c = H({ stap: 'controleren', naam: 'Sam', datum: '1988-03-14', antwoord: 'bello' }); assert.ok(c.payload.token);
        assert.ok(H({ stap: 'kiezen', token: c.payload.token, pincode: '4444' }).payload.ok || H({ stap: 'kiezen', token: c.payload.token, pincode: '4446' }).payload.ok);
        const h = H({ stap: 'hulp', naam: 'Sam' }); assert.ok(h.payload.ok, JSON.stringify(h.payload));
        const l = draai('accounts-lijst.js', '', {})[0]; assert.equal(l.payload.vergeten.length, 1); assert.ok(l.payload.herstel); assert.ok(!/bello|1988|"vraag"|token/i.test(JSON.stringify(l.payload)), 'niets geheims in de lijst');
        const O = o => draai('accounts.js', 'robosoft/ress/accounts/opdracht', Object.assign({ beheerder: { naam: 'Alex', pincode: '1111' }, ref: 'r2' }, o)).find(x => /antwoord/.test(x.topic));
        const t = O({ actie: 'tijdelijk', id: sid('Sam') }); assert.ok(t.payload.ok && /^\d{6}$/.test(t.payload.tijdelijk.pincode) && !t.retain, JSON.stringify(t.payload));
        assert.ok(!O({ actie: 'tijdelijk', id: sid('Alex') }).payload.ok, 'niet voor jezelf');
        const i = draai('app-inloggen.js', 'robosoft/ress/accounts/inloggen', { naam: 'Sam', pincode: t.payload.tijdelijk.pincode })[0]; assert.ok(!i.payload.ok && i.payload.instellen.token && i.payload.code === false);
        assert.ok((await inloggen('Sam', '4444')).ok || (await inloggen('Sam', '4446')).ok);
    });
    await proef('niets leesbaar bewaard of getoond', async () => {
        const b = fs.readFileSync(BESTAND, 'utf8') + JSON.stringify(meldingen) + JSON.stringify((await vraag('/beheer', null, alex)).j) + JSON.stringify(T.lijst()) + JSON.stringify((await vraag('/start')).j);
        for (const x of ['Bello', 'bello', '1988', '4444']) assert.ok(!b.includes(x), x);
    });
    await proef('gast: eigen pincode, herstelgegevens mogen leeg; daarna alleen via een beheerder', async () => {
        const r = await inloggen('Visitor', '3333'); assert.ok(r.magLeeg);
        assert.equal((await kies(r.token, { pincode: '6666', datum: '1990-01-01' })).fout, 'vraag', 'half ingevuld mag niet');
        assert.ok((await kies(r.token, { pincode: '6666' })).ok); assert.ok((await inloggen('Visitor', '6666')).ok);
        assert.equal((await vraag('/vergeten', { id: sid('Visitor') })).j.weg, 'beheerder');
    });
    await proef('goed antwoord: direct een nieuwe pincode, oude en andere sessies weg, melding', async () => {
        const oud = (await inloggen('Sam', '4444')).koek; assert.ok((await vraag('/ik', null, oud)).j.ingelogd);
        const v = (await vraag('/vergeten', { id: sid('Sam') })).j; assert.deepEqual([v.weg, v.vraag, v.code, v.min], ['zelf', 1, false, 0]);
        const f = (await vraag('/herstellen', { id: sid('Sam'), datum: '1988-03-15', antwoord: 'Bello' })).j; assert.deepEqual([f.fout, f.over], ['herstel', 2]);
        const f2 = (await vraag('/herstellen', { id: sid('Sam'), datum: '1988-03-14', antwoord: 'Fikkie' })).j; assert.deepEqual([f2.fout, f2.over], ['herstel', 1], 'zelfde melding bij datum en antwoord');
        const r = (await vraag('/herstellen', { id: sid('Sam'), datum: '1988-03-14', antwoord: '  BÉLLO! ' })).j; assert.ok(r.ok && !r.herstel);
        assert.ok((await inloggen('Sam', '4444')).ok, 'oude blijft tot de nieuwe gekozen is');
        const k = await kies(r.token, { pincode: '7777' }); assert.ok(k.ok && k.koek);
        assert.equal((await vraag('/ik', null, oud)).j.ingelogd, false); assert.equal((await inloggen('Sam', '4444')).fout, 'pin'); assert.ok((await inloggen('Sam', '7777')).ok);
        assert.ok(meldingen.some(x => /"Sam" was de pincode vergeten/.test(x))); assert.ok(!meldingen.some(x => /7777|Bello/i.test(x)));
    });
    const mis = () => vraag('/herstellen', { id: sid('Sam'), datum: '1970-01-01', antwoord: 'gok' }).then(x => x.j);
    await proef('raden: 3 keer = een uur, daarna nog eens 3 = alleen via een beheerder; gewoon inloggen blijft werken', async () => {
        await mis(); await mis(); assert.equal((await mis()).fout, 'wacht');
        assert.equal((await vraag('/herstellen', { id: sid('Sam'), ...GOED })).j.fout, 'wacht', 'ook het goede antwoord wacht');
        assert.equal(T.lijst().find(a => a.naam === 'Sam').geblokkeerdMin, 0);
        extra += UUR + 1000; await mis(); await mis(); const d = await mis(); assert.deepEqual([d.fout, d.weg], ['dicht', 'beheerder']);
        extra += 30 * UUR; assert.equal((await vraag('/herstellen', { id: sid('Sam'), ...GOED })).j.fout, 'dicht', 'verloopt niet vanzelf');
        assert.ok((await inloggen('Sam', '7777')).ok); assert.equal((await vraag('/vergeten', { id: sid('Sam') })).j.weg, 'zelf', 'goed ingelogd = weer open');
    });
    let alex2;
    await proef('bestaand account zonder herstelgegevens: vragen, maar Later mag', async () => {
        const r = await inloggen('Alex', '1111'); assert.equal(r.soort, 'bestaand'); assert.ok(r.later && !r.pincode);
        const k = await kies(r.token, { later: true }); assert.ok(k.ok && k.koek); alex2 = k.koek;
        assert.equal((await inloggen('Alex', '1111')).fout, 'instellen', 'volgende keer weer');
    });
    await proef('enige beheerder zonder Authenticator: alleen via Node-RED', async () => {
        assert.equal((await vraag('/vergeten', { id: sid('Alex') })).j.weg, 'nodered'); assert.equal((await vraag('/hulp', { id: sid('Alex') })).j.fout, 'nodered');
        assert.equal((await vraag('/herstellen', { id: sid('Alex'), ...GOED })).j.fout, 'dicht');
    });
    await beheer({ actie: 'nieuw', naam: 'Kim', rol: 'beheerder', pincode: '8888' }, alex2);
    const kim = (await kies((await inloggen('Kim', '8888')).token, { pincode: '9999', ...GOED, antwoord: 'Tom' })).koek;
    const ziet = k => vraag('/ik', null, k).then(x => x.j.vergeten.map(y => y.naam));
    let tijdelijk;
    await proef('melding: alle beheerders, oppakken, na 15 minuten terug, geen gebruikers', async () => {
        ip = 2; assert.ok((await vraag('/hulp', { id: sid('Sam') })).j.ok); assert.ok((await vraag('/hulp', { id: sid('Sam') })).j.ok, 'nog eens = dezelfde melding');
        assert.equal((await vraag('/hulp', { id: sid('Visitor') })).j.fout, 'wacht', 'een per 10 minuten per apparaat');
        assert.deepEqual([await ziet(alex2), await ziet(kim)], [['Sam'], ['Sam']]);
        const sam = (await inloggen('Visitor', '6666')).koek; assert.deepEqual(await ziet(sam), []);
        assert.ok((await beheer({ actie: 'oppakken', id: sid('Sam') }, kim)).ok); assert.deepEqual([await ziet(alex2), await ziet(kim)], [[], ['Sam']]);
        assert.match((await beheer({ actie: 'oppakken', id: sid('Sam') }, alex2)).fout, /Kim is hier al mee bezig/);
        extra += 16 * 60000; assert.deepEqual(await ziet(alex2), ['Sam']);
        assert.equal((await vraag('/beheer', { actie: 'account', opdracht: { actie: 'tijdelijk', id: sid('Sam') } }, sam)).code, 403, 'alleen beheerders');
    });
    await proef('tijdelijke pincode: eenmalig getoond, oude blijft, eigen pincode en nieuwe vraag verplicht, 24 uur', async () => {
        const r = await beheer({ actie: 'tijdelijk', id: sid('Sam') }, kim); tijdelijk = r.tijdelijk.pincode; assert.match(tijdelijk, /^\d{6}$/);
        assert.ok(!fs.readFileSync(BESTAND, 'utf8').includes(tijdelijk) && !meldingen.some(x => x.includes(tijdelijk))); assert.deepEqual(await ziet(alex2), []);
        assert.ok(!JSON.stringify((await vraag('/beheer', null, kim)).j).includes(tijdelijk));
        const i = await inloggen('Sam', tijdelijk); assert.deepEqual([i.fout, i.soort, i.herstel, !!i.koek], ['instellen', 'tijdelijk', true, false]);
        assert.equal((await kies(i.token, { pincode: tijdelijk, ...GOED })).fout, 'zelfde'); assert.equal((await kies(i.token, { pincode: '1212' })).fout, 'datum');
        assert.ok((await kies(i.token, { pincode: '1212', ...GOED, vraag: 3, antwoord: 'Puch' })).ok);
        assert.equal((await inloggen('Sam', tijdelijk)).fout, 'pin', 'een keer'); assert.equal((await vraag('/vergeten', { id: sid('Sam') })).j.vraag, 3);
        const t2 = (await beheer({ actie: 'tijdelijk', id: sid('Sam') }, kim)).tijdelijk.pincode; extra += 24 * UUR + 1000; assert.equal((await inloggen('Sam', t2)).fout, 'pin', 'verlopen'); assert.ok((await inloggen('Sam', '1212')).ok);
    });
    const kim2 = (await inloggen('Kim', '9999')).koek;
    await proef('eigen account mag niet, melding verloopt na 24 uur, afwijzen', async () => {
        assert.match((await beheer({ actie: 'tijdelijk', id: sid('Kim') }, kim2)).fout, /andere beheerder/);
        ip = 3; await vraag('/hulp', { id: sid('Kim') }); assert.deepEqual(await ziet(kim2), [], 'niet over jezelf');
        assert.match((await beheer({ actie: 'oppakken', id: sid('Kim') }, kim2)).fout, /andere beheerder/);
        ip = 4; await vraag('/hulp', { id: sid('Sam') }); assert.ok((await beheer({ actie: 'vergetenAfwijzen', id: sid('Sam') }, kim2)).ok); assert.deepEqual(await ziet(kim2), []);
        ip = 5; await vraag('/hulp', { id: sid('Visitor') }); assert.deepEqual(await ziet(kim2), ['Visitor']); assert.equal(T.vergeten().length, 2);
        extra += 24 * UUR + 1000; assert.equal(T.vergeten().length, 0);
    });
    await proef('beheerder met echt gekoppelde Authenticator: zelf, maar alleen met een verse code', async () => {
        assert.equal((await vraag('/vergeten', { id: sid('Kim') })).j.weg, 'beheerder', 'Authenticator uit');
        const t = T.totpNieuw('proef'), id = T.totp().slice(-1)[0].id; const geheim = JSON.parse(fs.readFileSync(BESTAND)).totp[0].geheim;
        const code = () => T._test.hotp(T._test.b32dec(geheim), Math.floor(Date.now() / 30000));
        assert.ok(!T.zet('auth', true).ok, 'niet gekoppeld'); assert.ok(T.totpKoppel(id, code()).ok); assert.equal((await vraag('/vergeten', { id: sid('Kim') })).j.weg, 'beheerder', 'gekoppeld maar uit');
        assert.ok(T.zet('auth', true).ok); const v = (await vraag('/vergeten', { id: sid('Kim') })).j; assert.deepEqual([v.weg, v.code], ['zelf', true]);
        const g = { id: sid('Kim'), ...GOED, antwoord: 'tom' };
        assert.equal((await vraag('/herstellen', g)).j.fout, 'code-opnieuw'); assert.equal((await vraag('/herstellen', { ...g, voorlopig: 'x' })).j.fout, 'code-opnieuw');
        assert.equal((await vraag('/code', { id: sid('Kim'), code: '000000' })).j.ok, false);
        const c1 = (await vraag('/code', { id: sid('Alex'), code: code() })).j.voorlopig; assert.equal((await vraag('/herstellen', { ...g, voorlopig: c1 })).j.fout, 'code-opnieuw', 'code van een ander account');
        const c = (await vraag('/code', { id: sid('Kim'), code: code() })).j.voorlopig, r = (await vraag('/herstellen', { ...g, voorlopig: c })).j; assert.ok(r.ok);
        assert.ok((await kies(r.token, { pincode: '2323' })).ok); assert.equal((await inloggen('Kim', '2323')).fout, 'code-opnieuw', 'inloggen blijft de code vragen');
        T._code = code;
    });
    await proef('app: zelfde weg en grenzen', async () => {
        let r = T.appHerstel({ stap: 'vraag', naam: 'sam' }); assert.deepEqual([r.weg, r.vraag], ['zelf', 3]);
        r = T.appHerstel({ stap: 'controleren', naam: 'Sam', datum: '1988-03-14', antwoord: 'puch' }); assert.ok(r.ok); assert.ok(!r.acc);
        r = T.appHerstel({ stap: 'kiezen', token: r.token, pincode: '3434' }); assert.ok(r.ok && !r.acc && !r.pin); assert.ok(T.appInloggen({ naam: 'Sam', pincode: '3434' }).ok);
        r = T.appHerstel({ stap: 'controleren', naam: 'Kim', datum: '1988-03-14', antwoord: 'tom', code: '000000' }); assert.equal(r.fout, 'code');
        r = T.appHerstel({ stap: 'controleren', naam: 'Kim', datum: '1988-03-14', antwoord: 'tom', code: T._code() }); assert.ok(r.ok);
        r = T.appHerstel({ stap: 'controleren', naam: 'Sam', datum: '1988-03-14', antwoord: 'mis' }); assert.deepEqual([r.fout, r.over], ['herstel', 2]); assert.match(r.tekst, /klopt niet/);
        assert.equal(T.appHerstel({ stap: 'vraag', naam: 'niemand' }).fout, 'account'); assert.equal(T.appHerstel({ stap: 'wat', naam: 'Sam' }).fout, 'stap');
        const t = T.opdracht({ actie: 'tijdelijk', id: sid('Sam') }, 'app, Kim', sid('Kim')).tijdelijk.pincode, i = T.appInloggen({ naam: 'Sam', pincode: t }); assert.ok(!i.ok && i.instellen.token);
        assert.ok(T.appHerstel({ stap: 'kiezen', token: i.instellen.token, pincode: '4545', ...GOED }).ok);
        T.opdracht({ actie: 'nieuw', naam: 'Nova', rol: 'gebruiker', pincode: '5656' }, 'app'); const n = T.appInloggen({ naam: 'Nova', pincode: '5656' }); assert.ok(n.ok && n.instellen.soort === 'eerste', 'oude app blijft werken');
    });
    await proef('vergrendeld dashboard: ook Pincode vergeten; Toegang uit: overal dicht; noodweg via Node-RED', async () => {
        T.zet('auth', false); const k = (await inloggen('Sam', '4545')).koek; await vraag('/vergrendelen', {}, k); assert.ok((await vraag('/start', null, k)).j.vergrendeld);
        const r = (await vraag('/herstellen', { id: sid('Sam'), ...GOED }, k)).j, n = await vraag('/instellen', { token: r.token, pincode: '6767' }, k); assert.ok(n.j.ok && n.koek); assert.equal((await vraag('/ik', null, n.koek)).j.vergrendeld, false);
        T.zet('hoofd', false); for (const p of ['/vergeten', '/herstellen', '/hulp', '/instellen']) assert.equal((await vraag(p, { id: sid('Sam') })).j.fout, 'uit');
        assert.ok((await vraag('/beheer', { actie: 'account', opdracht: { actie: 'wijzig', id: sid('Alex'), pincode: '9898' } })).j.ok); T.zet('hoofd', true); assert.equal((await inloggen('Alex', '9898')).soort, 'bestaand');
    });
    await proef('startscherm is geldig in vijf talen', async () => {
        const h = (await vraag('/login')).tekst, js = h.match(/<script>([\s\S]*)<\/script>/)[1]; new Function(js);
        const v = JSON.parse(js.match(/var V=(\{.*\});\n/)[1].replace(/\\u003c/g, '<')); assert.deepEqual(Object.keys(v), ['nl', 'en', 'de', 'fr', 'es']); for (const t of Object.values(v)) assert.equal(t.vragen.length, 5);
    });
    console.log(process.exitCode ? 'niet goed' : `alles goed (${gedaan} proeven)`); fs.rmSync(map, { recursive: true, force: true }); process.exit();
});
