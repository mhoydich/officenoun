import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { COUNT, LIMIT, OUT_ON, check, fill, redraw, sheets, two } from "../scripts/annual-report.mjs";

const at = (p) => new URL("../public/annual-report/" + p, import.meta.url), read = (p) => readFileSync(at(p), "utf8");
const data = JSON.parse(readFileSync(new URL("../data/annual-report.json", import.meta.url), "utf8")), colors = JSON.parse(read("colors.json")), page = read("index.html");

test("ten pages, their words and their colours", () => {
  check(data); assert.equal(colors.length, COUNT); colors.forEach((c) => assert.match(c, /^#[0-9a-f]{6}$/));
  assert.throws(() => check({ pages: data.pages.slice(1) })); assert.throws(() => check({ pages: data.pages.map((p) => ({ ...p, title: "" })) }));
});

test("ten pictures twice over, each under the limit", () => {
  for (let n = 1; n <= COUNT; n++) for (const ext of ["webp", "jpg"]) assert.ok(statSync(at(`${two(n)}.${ext}`)).size < LIMIT, `${n}.${ext}`);
  assert.ok(statSync(at("card.jpg")).size < 250_000);
});

test("every page has an address, a picture, its words, and the two things to do", () => {
  const html = sheets(data, colors);
  for (let n = 1; n <= COUNT; n++) for (const s of [`id="${n}"`, `${two(n)}.webp`, `src="${two(n)}.jpg"`, `${n} of ${COUNT}`, `download="office-noun-annual-report-${two(n)}.jpg"`]) assert.ok(html.includes(s), s);
  assert.equal((html.match(/save this page/g) || []).length, COUNT); assert.equal((html.match(/tell somebody/g) || []).length, COUNT);
  assert.ok(html.includes("the printer. it knows."));
  assert.ok(sheets({ pages: data.pages.map((p) => ({ ...p, title: "<b>&" })) }, colors).includes("&lt;b&gt;&amp;"));
});

test("the date on the report follows the figures, independent of release day", () => {
  const render = (measured) => fill(page, { ...data, measured }, colors, OUT_ON);
  assert.ok(render("2026-12-23 19:32 PT").includes('<time datetime="2026-12-23">counted dec 23</time>'));
  assert.ok(render("2026-12-29 23:59 PT").includes("counted dec 29"));
  assert.ok(!render(undefined).includes("<time "));
  assert.throws(() => render("2026-02-30 14:00 PT"), /bad annual report date/);
});

test("at the printer's until december 30", () => {
  const before = fill(page, data, colors, OUT_ON - 1), after = fill(page, data, colors, OUT_ON);
  assert.equal(OUT_ON, Date.parse("2026-12-30T08:00:00Z"));
  assert.ok(before.includes('class="early"') && before.includes('content="noindex"'));
  assert.ok(!after.includes('class="early"') && !after.includes("noindex"));
  assert.ok(before.includes("it's at the printer's. <span>december 30.</span>"));
  assert.equal((after.match(/loading="eager"/g) || []).length, 1); assert.ok(!before.includes('loading="eager"'));
  assert.ok(page.includes('"2026-12-30T00:00:00-08:00"') && page.includes("proof=1"));
  const home = readFileSync(new URL("../src/index.template.html", import.meta.url), "utf8");
  assert.equal((home.match(/data-from="2026-12-30T00:00:00-08:00"[^>]*annual-report/g) || []).length, 2);
  assert.ok(!/—/.test(page + read("reader.js")));
});

const has = (() => { try { execFileSync("convert", ["-version"]); return true; } catch { return false; } })();
test("new drawings go in with one command", { skip: !has && "no ImageMagick here" }, async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "report-")), out = mkdtempSync(path.join(tmpdir(), "report-out-"));
  try {
    for (let n = 1; n <= COUNT; n++) execFileSync("convert", [new URL(`../public/annual-report/${two(n)}.jpg`, import.meta.url).pathname, path.join(dir, two(n) + ".png")]);
    const words = { year: 2026, pages: data.pages.map((p) => ({ title: p.title })) }, file = path.join(out, "words.json");
    writeFileSync(path.join(dir, "annual-report.json"), JSON.stringify(words));
    const r = await redraw(dir, out, file);
    assert.equal(r.words, true); assert.equal(r.colors.length, COUNT); assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), words);
    assert.ok(statSync(path.join(out, "10.webp")).size < LIMIT && statSync(path.join(out, "card.jpg")).size < 250_000);
  } finally { rmSync(dir, { recursive: true, force: true }); rmSync(out, { recursive: true, force: true }); }
});
