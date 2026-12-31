// Maakt de README en de installatie-instructies als PDF, voor de oplevering bij elke build (Robert, 31-12-2026): Nederlands en Engels, met het buildnummer in
// de naam en de taalcode in hoofdletters aan het eind, net als bij de app: README_VERSIE_buildN_JJJJ-MM-DD_UUMM-NL.pdf
//   cd tools/demo && npm install && cd ../.. && node tools/pdf.mjs DOELMAP [nl en]
// De PDF's horen niet in de repo. Vraagt playwright (Chromium) en marked (staat in tools/demo).
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { fileURLToPath, pathToFileURL } from "node:url";
const HIER = path.dirname(fileURLToPath(import.meta.url)), WORTEL = path.dirname(HIER), nodig = createRequire(path.join(HIER, "demo", "package.json"));
const { marked } = nodig("marked"); let speel; try { speel = nodig("playwright"); } catch { speel = createRequire(import.meta.url)("playwright"); }
const [doel, ...gekozen] = process.argv.slice(2); if (!doel) throw new Error("Geef een doelmap");
const bron = fs.readdirSync(path.join(WORTEL, "flows")).find(f => /^RESS-Node_Red-Dashboard_.*build\d+_.*\.json$/.test(f)), staart = /^RESS-Node_Red-Dashboard_(.+)\.json$/.exec(bron)[1];
const VERSIE = fs.readFileSync(path.join(HIER, "versie.txt"), "utf8").trim(), titel = `${VERSIE} · Build ${/build(\d+)/.exec(staart)[1]}`;
const GH = "https://github.com/robje72/RESS-Node_Red-Dashboard/blob/main/";
const b = await speel.chromium.launch();
for (const taal of gekozen.length ? gekozen : ["nl", "en"]) for (const soort of ["README", "INSTALL"]) {
    const md = fs.readFileSync(path.join(WORTEL, taal === "en" ? `${soort}.md` : `${soort}.${taal}.md`), "utf8").replace(/^\[English\].*\n|^\*\*English\*\*.*\n/, "");
    const gebruikt = {}, r = new marked.Renderer(), kaal = h => h.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
    r.heading = (t, n) => { let s = kaal(t).trim().toLowerCase().replace(/[^\p{L}\p{N}\p{M}_\- ]/gu, "").replace(/ /g, "-"); const k = gebruikt[s] = (gebruikt[s] ?? -1) + 1; return `<h${n} id="${k ? s + "-" + k : s}">${t}</h${n}>\n`; };   // dezelfde ankers als GitHub
    let html = marked.parse(md, { renderer: r, gfm: true });
    html = html.replace(/href="(?!https?:|#|mailto:)([^"]+)"/g, (_, h) => `href="${GH}${h}"`);
    html = html.replace(/<img src="(?!https?:)([^"]+)"/g, (_, s) => `<img src="${pathToFileURL(path.join(WORTEL, s))}"`);
    html = html.replace(/<table>([\s\S]*?)<\/table>/g, (t) => { const n = (/<tr>[\s\S]*?<\/tr>/.exec(t)[0].match(/<th/g) || []).length; return t.replace("<table>", `<table class="k${n}">`); });
    const pag = `<!doctype html><html lang="${taal}"><head><meta charset="utf-8"><title>Victron RESS, ${soort}, ${titel}</title><style>
body{font:10pt/1.45 "Liberation Sans",Arial,sans-serif;color:#1c2128;margin:0}h1{font-size:20pt;margin:0 0 8pt}h2{font-size:15pt;margin:18pt 0 6pt;border-bottom:1px solid #c9d1d9;padding-bottom:3pt}h3{font-size:12pt;margin:14pt 0 4pt}h4{font-size:10.5pt;margin:10pt 0 3pt}
h1,h2,h3,h4{break-after:avoid}p,ul,ol{margin:0 0 6pt}li{margin:2pt 0}a{color:#0b5cad;text-decoration:none}img{display:block;max-width:100%;max-height:235mm;margin:6pt auto;break-inside:avoid;border-radius:3px}
table{border-collapse:collapse;width:100%;margin:4pt 0 9pt;font-size:8.5pt;line-height:1.35}thead{display:table-header-group}tr{break-inside:avoid}th,td{border:1px solid #c9d1d9;padding:3pt 5pt;text-align:left;vertical-align:top;overflow-wrap:break-word}th{background:#eef2f6}td:first-child:not(:last-child){min-width:34pt;overflow-wrap:break-word}.k4 td,.k5 td,.k6 td{word-break:normal}
code{font:8.5pt "Liberation Mono",monospace;background:#f1f3f5;border-radius:2px;padding:0 2pt;overflow-wrap:anywhere}td code{overflow-wrap:break-word;font-size:7.5pt}pre{background:#f1f3f5;padding:6pt;border-radius:3px;white-space:pre-wrap;font-size:8pt;break-inside:avoid}pre code{background:none;padding:0;font-size:8pt}blockquote{margin:0 0 8pt;padding:4pt 9pt;border-left:3px solid #5b9bf5;background:#f3f7fd}blockquote p{margin:2pt 0}</style></head><body>${html}</body></html>`;
    const tmp = path.join(doel, `.${soort}-${taal}.html`), uit = path.join(doel, `${soort}_${staart}-${taal.toUpperCase()}.pdf`); fs.writeFileSync(tmp, pag);
    const p = await b.newPage(); await p.goto(pathToFileURL(tmp).href, { waitUntil: "load" });
    await p.setViewportSize({ width: 688, height: 1000 }); const mis = await p.evaluate(() => ({ breed: [...document.querySelectorAll("table")].filter(t => t.getBoundingClientRect().right > innerWidth + 2).map(t => t.textContent.trim().slice(0, 60)), beeld: [...document.images].filter(i => !i.naturalWidth).map(i => i.src), anker: [...document.querySelectorAll('a[href^="#"]')].map(a => decodeURIComponent(a.getAttribute("href").slice(1))).filter(i => !document.getElementById(i)) }));
    // verkleinen: een afbeelding is op papier hooguit 180 mm breed
    await p.evaluate(async () => { for (const i of document.images) { const c = document.createElement("canvas"), s = Math.min(1, 1800 / i.naturalWidth); c.width = i.naturalWidth * s; c.height = i.naturalHeight * s; const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; try { x.drawImage(i, 0, 0, c.width, c.height); i.src = c.toDataURL("image/jpeg", .88); await i.decode(); } catch (e) { } } });
    await p.pdf({ path: uit, format: "A4", margin: { top: "14mm", bottom: "15mm", left: "14mm", right: "14mm" }, printBackground: true, displayHeaderFooter: true, headerTemplate: "<span></span>", outline: true, tagged: true,
        footerTemplate: `<div style="font:7pt Arial;color:#667;width:100%;padding:0 14mm;display:flex;justify-content:space-between"><span>Victron RESS · ${titel}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>` });
    await p.close(); fs.unlinkSync(tmp);
    console.log(`${path.basename(uit)}: ${(fs.statSync(uit).size / 1048576).toFixed(1)} MB`, mis.breed.length || mis.beeld.length || mis.anker.length ? "LET OP " + JSON.stringify(mis) : "");
}
await b.close();
