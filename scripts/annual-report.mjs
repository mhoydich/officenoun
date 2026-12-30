// /annual-report/. Puts new drawings in, and bakes the words into the page at build time.
//   node scripts/annual-report.mjs --from DIR
// DIR holds 01.png to 10.png and, when annual.py writes it, annual-report.json. Needs ImageMagick (`convert`) for this step only.
import { execFileSync } from "node:child_process";
import { copyFile, readFile, rm, stat, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const OUT_ON = Date.parse("2026-12-30T00:00:00-08:00"), COUNT = 10, LIMIT = 120_000;
export const two = (n) => String(n).padStart(2, "0");

/* the words, checked. { year, pages: [{ title, shows?, list?: [..], text?: [..] }] } */
export function check(d) {
  const strings = (a) => a === undefined || (Array.isArray(a) && a.every((s) => typeof s === "string" && s));
  if (!d || !Array.isArray(d.pages) || d.pages.length !== COUNT) throw new Error(`annual-report.json wants ${COUNT} pages`);
  d.pages.forEach((p, i) => { if (typeof p.title !== "string" || !p.title || !strings(p.text) || !strings(p.list) || (p.shows !== undefined && typeof p.shows !== "string")) throw new Error(`annual-report.json: page ${i + 1} isn't the right shape`); });
  return d;
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export function sheets(data, colors) {
  return check(data).pages.map((p, i) => {
    const n = i + 1, f = two(n);
    return `<article class="sheet" id="${n}" data-bg="${colors[i]}" style="--bg:${colors[i]}" aria-labelledby="h${n}">
<picture><source type="image/webp" srcset="${f}.webp"><img src="${f}.jpg" width="1080" height="1350" alt="page ${n}, drawn. its words follow." loading="lazy" decoding="async"></picture>
<p class="acts"><span class="no">${n} of ${COUNT}</span><a class="save" href="${f}.jpg" download="office-noun-annual-report-${f}.jpg">save this page</a><button type="button" class="tell">tell somebody</button></p>
<div class="words"><h2 id="h${n}">${esc(p.title)}</h2>${p.shows ? `<p class="shows">the picture: ${esc(p.shows)}</p>` : ""}${p.list ? `<ol>${p.list.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>` : ""}${(p.text || []).map((s) => `<p>${esc(s)}</p>`).join("")}</div>
</article>`;
  }).join("\n");
}

export function fill(page, data, colors, now = Date.now()) {
  let html = page.replace("<!--pages-->", () => sheets(data, colors));
  // Keep the printed report tied to its own count, even as the site grows.
  const day = data.measured?.split(" ")[0];
  if (day) {
    const stamp = new Date(day + "T00:00:00Z");
    if (!Number.isFinite(+stamp) || stamp.toISOString().slice(0, 10) !== day) throw new Error("bad annual report date");
    const label = stamp.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).toLowerCase();
    html = html.replace("<!--measured-->", ' <time datetime="' + day + '">counted ' + label + '</time>');
  }
  /* before the day: at the printer's, and not for the lists */
  if (now >= OUT_ON) html = html.replace('<html lang="en" class="early">', '<html lang="en">').replace('<meta name="robots" content="noindex">\n', "")
    .replace('loading="lazy"', 'loading="eager"');
  return html;
}

export async function buildAnnualReport(root, distDir, now = Date.now()) {
  const file = path.join(distDir, "annual-report/index.html");
  const data = JSON.parse(await readFile(path.join(root, "data/annual-report.json"), "utf8"));
  const colors = JSON.parse(await readFile(path.join(root, "public/annual-report/colors.json"), "utf8"));
  await writeFile(file, fill(await readFile(file, "utf8"), data, colors, now));
}

const magick = (...args) => execFileSync("convert", args, { encoding: "utf8" });
/* the best quality that comes in under the limit */
async function under(from, to, extra) {
  for (let q = 92; q >= 40; q -= 4) { magick(from, "-strip", ...extra, "-quality", String(q), to); if ((await stat(to)).size < LIMIT) return q; }
  throw new Error(`${to} won't go under ${LIMIT} bytes`);
}

export async function redraw(from, out = path.join(ROOT, "public/annual-report"), dataFile = path.join(ROOT, "data/annual-report.json")) {
  const pngs = Array.from({ length: COUNT }, (_, i) => path.join(from, two(i + 1) + ".png"));
  for (const p of pngs) if (!existsSync(p)) throw new Error("missing " + p);
  const words = path.join(from, "annual-report.json"), has = existsSync(words);
  if (has) check(JSON.parse(await readFile(words, "utf8")));
  const colors = [];
  for (const [i, png] of pngs.entries()) {
    const f = path.join(out, two(i + 1));
    await under(png, f + ".webp", ["-resize", "1080x1350!", "-define", "webp:use-sharp-yuv=true"]);
    await under(png, f + ".jpg", ["-resize", "1080x1350!", "-sampling-factor", "4:4:4", "-interlace", "Plane"]);
    /* the page's own colour is whatever's in its corner */
    colors.push("#" + magick(png, "-format", "%[hex:p{6,6}]", "info:").trim().slice(0, 6).toLowerCase());
  }
  await writeFile(path.join(out, "colors.json"), JSON.stringify(colors) + "\n");
  /* the card is cut out of the cover: its title, its line, its squares and what they mean, and our handle. no type set here */
  const cut = (geo, ...more) => ["(", pngs[0], "-crop", geo, "+repage", ...more, ")"], card = path.join(out, "card.jpg");
  magick("-size", "1200x630", "xc:" + colors[0],
    ...cut("920x160+50+50", "-resize", "590x"), "-geometry", "+32+178", "-composite",
    ...cut("990x50+62+210", "-fuzz", "8%", "-trim", "+repage", "-resize", "566x"), "-geometry", "+46+306", "-composite",
    ...cut("929x713+72+330", "-resize", "520x"), "-geometry", "+640+100", "-composite",
    ...cut("930x60+68+1148", "-fuzz", "8%", "-trim", "+repage", "-resize", "x26"), "-geometry", "+640+522", "-composite",
    ...cut("210x44+66+1268"), "-geometry", "+46+560", "-composite",
    "-strip", "-sampling-factor", "4:4:4", "-quality", "90", card);
  if (has) await copyFile(words, dataFile);
  return { colors, words: has };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf("--from");
  if (i < 0 || !process.argv[i + 1]) { console.error("usage: node scripts/annual-report.mjs --from DIR"); process.exit(2); }
  const r = await redraw(path.resolve(process.argv[i + 1]));
  console.log(`ten pages and the card are in. ${r.words ? "words taken from annual-report.json." : "no annual-report.json there, so the words are unchanged."}`);
}
