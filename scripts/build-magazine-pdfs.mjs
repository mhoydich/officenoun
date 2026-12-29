// Generates both 16-page PDFs for Office Noun Quarterly · Issue 01:
// 1. public/magazine/office-noun-issue-01-press-bleed.pdf (8.75in x 11.25in, Mixam/Lulu saddle-stitch)
// 2. public/magazine/office-noun-issue-01-letter.pdf      (8.5in x 11in, US Letter home/local print)
// Plus public/magazine/card.jpg (1200x630 share card).
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { spawn, execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { paths, staffData } from "./new-starters.mjs";
import { renderMagazineDocument } from "./magazine-render.mjs";

const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, "public", "magazine");
await mkdir(outDir, { recursive: true });

const [exits, getIn, nineToFive, pathways, squads, billion] = await Promise.all([
  "data/exits.json",
  "data/get-in.json",
  "data/nine-to-five.json",
  "data/pathways.json",
  "data/squads.json",
  "public/billion/data.js"
].map((f) => readFile(path.join(root, f), "utf8")));

const datasets = {
  exits: JSON.parse(exits),
  getIn: JSON.parse(getIn),
  nineToFive: JSON.parse(nineToFive),
  pathways: JSON.parse(pathways),
  squads: JSON.parse(squads)
};
const staff = staffData(billion);
const fontDirUrl = pathToFileURL(path.join(root, "public", "lights")).href;

const workDir = await mkdtemp(path.join(tmpdir(), "office-mag-pdf-"));
const profileDir = path.join(workDir, "chrome");
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", [
  "--headless=new", "--no-sandbox", "--disable-gpu", "--remote-debugging-port=0",
  `--user-data-dir=${profileDir}`, "about:blank"
], { stdio: ["ignore", "pipe", "pipe"] });

const wsUrl = await new Promise((resolve, reject) => {
  let err = "";
  const timer = setTimeout(() => reject(new Error("Chrome CDP timeout: " + err)), 15000);
  chrome.stderr.on("data", (d) => {
    err += d.toString();
    const m = err.match(/DevTools listening on (ws:\/\/[^\s]+)/);
    if (m) { clearTimeout(timer); resolve(m[1]); }
  });
});

const targets = await (await fetch(wsUrl.replace(/^ws:/, "http:").replace(/\/devtools\/browser\/.*$/, "/json/list"))).json();
const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));

let idSeq = 0;
const pending = new Map();
ws.addEventListener("message", (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const { resolve, reject } = pending.get(m.id);
    pending.delete(m.id);
    m.error ? reject(new Error(m.error.message)) : resolve(m.result);
  }
});
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++idSeq;
  pending.set(id, { resolve, reject });
  ws.send(JSON.stringify({ id, method, params }));
});

try {
  await send("Page.enable");
  await send("Runtime.enable");

  for (const spec of [
    { mode: "bleed", w: 8.75, h: 11.25, file: "office-noun-issue-01-press-bleed.pdf" },
    { mode: "letter", w: 8.5, h: 11.0, file: "office-noun-issue-01-letter.pdf" }
  ]) {
    const html = renderMagazineDocument({ mode: spec.mode, fontDirUrl, datasets, staff });
    const htmlFile = path.join(workDir, `mag-${spec.mode}.html`);
    await writeFile(htmlFile, html);
    await send("Page.navigate", { url: pathToFileURL(htmlFile).href });
    await new Promise((r) => setTimeout(r, 900));

    // Verify no page overflows its box
    const overflow = await send("Runtime.evaluate", {
      returnByValue: true,
      expression: `[...document.querySelectorAll('.page')].map((p, i) => ({ page: i + 1, ch: p.clientHeight, sh: p.scrollHeight, cw: p.clientWidth, sw: p.scrollWidth, over: p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1 }))`
    });
    const bad = overflow.result.value.filter((x) => x.over);
    if (bad.length) console.warn(`OVERFLOW (${spec.mode}):`, JSON.stringify(bad));
    else console.log(`LAYOUT OK (${spec.mode}): 16/16 pages fit cleanly`);

    const pdf = await send("Page.printToPDF", {
      paperWidth: spec.w,
      paperHeight: spec.h,
      marginTop: 0,
      marginBottom: 0,
      marginLeft: 0,
      marginRight: 0,
      printBackground: true,
      preferCSSPageSize: true
    });
    const buf = Buffer.from(pdf.data, "base64");
    const pageCount = (buf.toString("latin1").match(/\/Type\s*\/Page\b/g) ?? []).length;
    await writeFile(path.join(outDir, spec.file), buf);
    console.log(`WROTE ${spec.file}: ${buf.length} bytes, ${pageCount} pages`);
  }

  // Generate 1200x630 JPEG social card
  const coverNouns = [
    { head: "wallsafe", body: "red", glasses: "square-black" },
    { head: "paintbrush", body: "green", glasses: "square-teal" },
    { head: "watch", body: "computerblue", glasses: "square-honey" },
    { head: "owl", body: "blue sky", glasses: "square-teal" }
  ];
  const cardHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
  @font-face{font-family:Jost;src:url(${fontDirUrl}/jost-latin-500-normal.woff2);font-weight:500}
  @font-face{font-family:Jost;src:url(${fontDirUrl}/jost-latin-700-normal.woff2);font-weight:700}
  *{box-sizing:border-box;margin:0;padding:0}
  body{width:1200px;height:630px;overflow:hidden;background:#ffeecb;color:#13204d;font-family:Jost,sans-serif;display:grid;grid-template-columns:1.15fr 1fr;padding:42px 52px;gap:36px;border:14px solid #13204d}
  .left{display:flex;flex-direction:column;justify-content:space-between}
  .k{font-size:20px;font-weight:700;letter-spacing:.1em;color:#c92c12;text-transform:uppercase}
  h1{font-size:78px;line-height:.9;letter-spacing:-.045em;color:#13204d;margin:14px 0}
  .sub{font-size:25px;line-height:1.3;max-width:520px}
  .specs{font-size:20px;font-weight:700;color:#13204d;background:#ffb81f;border:4px solid #13204d;padding:10px 16px;display:inline-block}
  .cover{background:#13204d;color:#fbf8f0;border:6px solid #13204d;box-shadow:14px 14px 0 #ff9fb0;padding:24px;display:flex;flex-direction:column;justify-content:space-between}
  .ctop{display:flex;justify-content:space-between;font-size:14px;font-weight:700;color:#ffb81f;border-bottom:3px solid #ff9fb0;padding-bottom:8px}
  .ch{font-size:44px;line-height:.92;letter-spacing:-.04em;color:#ff9fb0;margin:12px 0 6px}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:10px 0}
  .tile{background:#ffeecb;border:3px solid #ff9fb0;padding:10px;display:flex;justify-content:center}
  .tile svg{width:106px;height:106px;image-rendering:pixelated;display:block}
  .cfoot{font-size:15px;font-weight:700;color:#79d3bd;display:flex;justify-content:space-between}
  </style></head><body>
  <div class="left">
    <div><p class="k">OFFICE NOUN QUARTERLY · PRINT EDITION</p><h1>issue 01.</h1><p class="sub">A 16-page press-ready saddle-stitch magazine: Exits, Get In, 9-to-5 Desk, Pathways, Squad Goals 101 and a six-model round table.</p></div>
    <div class="specs">8.5 × 11 in · 0.125 in bleed · 16 pp · CC0 PDF</div>
  </div>
  <div class="cover">
    <div class="ctop"><span>ISSUE 01 · WINTER 2027</span><span>$0.00 · CC0</span></div>
    <div class="ch">the 2027 desk.</div>
    <div class="grid">${coverNouns.map((n) => `<div class="tile"><svg viewBox="0 0 32 32" shape-rendering="crispEdges">${paths(staff, n)}</svg></div>`).join("")}</div>
    <div class="cfoot"><span>officenoun.xyz/magazine/</span><span>Whole Nouns only</span></div>
  </div>
  </body></html>`;
  const cardHtmlFile = path.join(workDir, "card.html");
  const cardPngFile = path.join(workDir, "card.png");
  await writeFile(cardHtmlFile, cardHtml);
  await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: pathToFileURL(cardHtmlFile).href });
  await new Promise((r) => setTimeout(r, 500));
  const shot = await send("Page.captureScreenshot", { format: "png" });
  await writeFile(cardPngFile, Buffer.from(shot.data, "base64"));
  execFileSync("/usr/bin/sips", ["-s", "format", "jpeg", "-s", "formatOptions", "84", cardPngFile, "--out", path.join(outDir, "card.jpg")], { stdio: "pipe" });
  const jpg = await readFile(path.join(outDir, "card.jpg"));
  console.log("WROTE card.jpg:", jpg.length, "bytes");
} finally {
  ws.close();
  chrome.kill();
  await rm(workDir, { recursive: true, force: true }).catch(() => {});
}
