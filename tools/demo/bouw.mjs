#!/usr/bin/env node
// Bouwt demo/ress-dashboard-demo_VERSIE_buildN_JJJJ-MM-DD_UUMM.html: één bestand met de flows van de laatste build, de schermen van Dashboard 2.0 en een
// nagebootste dag. Werkt zonder installatie en zonder internet, in elke recente browser.
//   npm install          (eenmalig, in tools/demo)
//   node bouw.mjs        bouwen, na tools/alle-flows.py
//   node bouw.mjs --controle   foutcode als de demo niet bij de laatste build hoort
import { build } from "esbuild";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HIER = path.dirname(fileURLToPath(import.meta.url)), WORTEL = path.join(HIER, "..", "..");
const DASH = path.join(HIER, "node_modules", "@flowfuse", "node-red-dashboard");
const bron = fs.readdirSync(path.join(WORTEL, "flows")).filter(f => /^RESS-Node_Red-Dashboard_.*build\d+_.*\.json$/.test(f)).sort((a, b) => Number(/build(\d+)/.exec(a)[1]) - Number(/build(\d+)/.exec(b)[1])).pop();
// De demo heet naar de build waar hij bij hoort: ress-dashboard-demo_VERSIE_buildN_JJJJ-MM-DD_UUMM.html (build 77)
const NAAM = bron.replace(/^RESS-Node_Red-Dashboard/, "ress-dashboard-demo").replace(/\.json$/, ".html"), UIT = process.env.RESS_DEMO || path.join(WORTEL, "demo", NAAM);
const eigen = ["klok.js", "gegevens.js", "installatie.js", "motor.js", "leeg.cjs", "venster.js", "schil.js", "schil.html", "bouw.mjs", "package.json"];
const flowsRuw = fs.readFileSync(process.env.RESS_FLOWS || path.join(WORTEL, "flows", bron), "utf8");      // RESS_FLOWS en RESS_DEMO: proef vóór de build
const merk = createHash("sha256").update(flowsRuw).update(eigen.map(f => fs.readFileSync(path.join(HIER, f), "utf8")).join("\0")).digest("hex").slice(0, 16);

if (process.argv.includes("--controle")) {
    const oud = fs.existsSync(UIT) ? /name="demo-merk" content="([^"]+)"/.exec(fs.readFileSync(UIT, "utf8").slice(0, 3000)) : null;
    if (!oud || oud[1] !== merk) { console.error(`De demo hoort niet bij ${bron}: draai node tools/demo/bouw.mjs`); process.exit(1); }
    console.log("Demo actueel: " + bron); process.exit(0);
}

const vervang = (tekst, van, naar) => {            // elke aanpassing moet precies één keer passen, anders klopt de versie van het dashboard niet meer
    const n = tekst.split(van).length - 1; if (n !== 1) throw new Error(`Aanpassing past ${n} keer: ${String(van).slice(0, 80)}`);
    return tekst.replace(van, () => naar);
};

// ---- motor (web worker) ----
async function maakMotor() {
    const leeg = path.join(HIER, "leeg.cjs");
    const r = await build({ entryPoints: [path.join(HIER, "motor.js")], bundle: true, write: false, format: "iife", platform: "browser", minify: true, keepNames: false, target: "es2022", logLevel: "error",
        define: { __dirname: '"/"', "process.env.NODE_ENV": '"production"' }, alias: { "@dash": DASH, path: path.join(HIER, "node_modules", "path-browserify") },
        plugins: [{ name: "server-leeg", setup(b) { b.onResolve({ filter: /^(express|socket\.io|axios|https|net|fs)$/ }, () => ({ path: leeg })); } }] });
    return r.outputFiles[0].text;
}
// ---- schermen (Dashboard 2.0) ----
async function maakSchermen(flows) {
    const A = path.join(DASH, "dist", "assets"), index = fs.readdirSync(A).find(f => /^index-.*\.js$/.test(f)), css = fs.readdirSync(A).find(f => /^index-.*\.css$/.test(f));
    const grafieken = flows.some(n => ["ui-chart", "ui-gauge"].includes(n.type));
    const r = await build({ entryPoints: [path.join(A, index)], bundle: true, write: false, format: "iife", minify: true, target: "es2022", logLevel: "error", loader: { ".png": "dataurl" }, define: { "import.meta.url": '"demo:/"' },
        plugins: [{ name: "demo", setup(b) {
            b.onLoad({ filter: /assets[\\/].*\.js$/ }, (a) => {
                const naam = path.basename(a.path);
                if (naam === index) {
                    let t = fs.readFileSync(a.path, "utf8");
                    t = vervang(t, "history:createWebHistory()", "history:window.__demo.geschiedenis()");
                    t = vervang(t, 'fetch("_setup").then(', "window.__demo.opzet().then(");
                    t = vervang(t, "f=lookup({...a.socketio,", "f=window.__demo.verbinding({...a.socketio,");
                    t = vervang(t, 'if("serviceWorker"in navigator){if(l=await', "if(false){if(l=await");
                    return { contents: t, loader: "js" };
                }
                if (/^(vue-vendor|mermaid)-/.test(naam) || (grafieken && /^echarts-/.test(naam))) return { contents: fs.readFileSync(a.path, "utf8"), loader: "js" };
                if (/^echarts-/.test(naam)) return { contents: "export const i=()=>({setOption(){},on(){},resize(){},dispose(){}});", loader: "js" };
                return { contents: "export default {}; export const Workbox = class {};", loader: "js" };       // diagrammen en dergelijke: niet gebruikt
            });
        } }] });
    let stijl = fs.readFileSync(path.join(A, css), "utf8");
    const woff = /url\(\.\/(materialdesignicons-webfont-[^)]+?\.woff2)[^)]*\)/.exec(stijl);
    stijl = stijl.replace(/@font-face\{font-family:"?Material Design Icons"?;[^}]*\}/, () => `@font-face{font-family:Material Design Icons;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(A, woff[1])).toString("base64")}) format("woff2");font-weight:400;font-style:normal}`);
    if (/url\(\.\//.test(stijl)) throw new Error("Er staan nog losse bestanden in de stijl");
    return { js: r.outputFiles[0].text, css: stijl };
}
// ---- flows ----
function maakFlows(flows) {
    const weg = ["group", "comment", "debug", "mqtt-broker", "global-config", "victron-client"];
    const l = flows.filter(n => !weg.includes(n.type)).map(({ x, y, w, h, g, info, ...n }) => n);
    const t = l.find(n => n.id === "a7c1e5f90b3d2302");           // sessie in het zijmenu: naar het startscherm van de demo in plaats van naar de Cerbo
    if (t) t.format = t.format.split("location.href = ").join("window.__demo.naar = ");
    return JSON.stringify(l);
}

const flows = JSON.parse(flowsRuw);
if (process.argv.includes("--motor")) { fs.writeFileSync(process.env.RESS_MOTOR || "/tmp/motor.js", await maakMotor()); process.exit(0); }   // alleen de motor, voor de proeven
const [motor, schermen, venster, schil] = await Promise.all([maakMotor(), maakSchermen(flows),
    build({ entryPoints: [path.join(HIER, "venster.js")], bundle: true, write: false, format: "iife", minify: true, target: "es2022" }).then(r => r.outputFiles[0].text),
    build({ entryPoints: [path.join(HIER, "schil.js")], bundle: true, write: false, format: "iife", minify: true, target: "es2022" }).then(r => r.outputFiles[0].text)]);
const pak = (t) => gzipSync(t, { level: 9 }).toString("base64");
const VERSIE = fs.readFileSync(path.join(WORTEL, "tools", "versie.txt"), "utf8").trim();
const nr = /build(\d+)/.exec(bron)[1], datum = /_(\d{4})-(\d{2})-(\d{2})_/.exec(bron);
const deel = (id, t) => `<script type="text/plain" id="${id}">${pak(t)}</script>`;
let html = fs.readFileSync(path.join(HIER, "schil.html"), "utf8");
html = vervang(html, "__MERK__", merk); html = html.split("__BUILD__").join(nr).split("__VERSIE__").join(VERSIE).split("__DATUM__").join(`${datum[3]}-${datum[2]}-${datum[1]}`);
html = vervang(html, "<!--DELEN-->", [deel("d-motor", motor), deel("d-flows", maakFlows(flows)), deel("d-css", schermen.css), deel("d-schermen", schermen.js), deel("d-venster", venster)].join("\n"));
html = vervang(html, "<!--SCHIL-->", `<script>${schil.replace(/<\/script/gi, "<\\/script")}</script>`);
fs.mkdirSync(path.dirname(UIT), { recursive: true }); fs.writeFileSync(UIT, html);
if (!process.env.RESS_DEMO) for (const f of fs.readdirSync(path.dirname(UIT))) if (/^ress-dashboard-demo(_.*build\d+_[\d_-]+)?\.html$/.test(f) && f !== NAAM) fs.unlinkSync(path.join(path.dirname(UIT), f));   // alleen de laatste blijft staan
console.log(`${path.relative(WORTEL, UIT)}: build ${nr}, ${(html.length / 1048576).toFixed(1)} MB`);
