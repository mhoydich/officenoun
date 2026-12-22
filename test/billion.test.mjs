import test from "node:test";
import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import vm from "node:vm";
const read = (p) => readFile(new URL("../public/" + p, import.meta.url), "utf8");
vm.runInThisContext("globalThis.window=globalThis"); vm.runInThisContext(await read("billion/data.js")); vm.runInThisContext(await read("billion/staff.js"));
const S = globalThis.OfficeStaff;

test("the first and last of a billion have files, and nobody outside does", async () => {
  for (const n of [1, 86, 527331209, 1e9]) { const f = await S.file(n); assert.ok(f.desk && f.known && f.seen && f.note); assert.deepEqual(await S.file(n), f); assert.equal(S.pixels(n).length, 4096); }
  for (const n of [0, 1e9 + 1, 1.5, NaN, "7"]) await assert.rejects(S.file(n), /no such employee/);
});

test("ten thousand spread across the billion are all whole Nouns", () => {
  for (let i = 0; i < 10000; i++) {
    const n = 1 + Math.floor(i * (1e9 / 10000)), t = S.traits(n); assert.equal(t.parts.filter(Boolean).length, 4); if (i % 50) continue;
    let filled = 0; const p = S.pixels(n); for (let k = 3; k < p.length; k += 4) filled += p[k] ? 1 : 0; assert.ok(filled > 150, String(n));
  }
});

test("the same person as the payroll wall and the shared file pages", async () => {
  const wall = await read("payroll/index.html");
  const m = /const NOUN_DATA = (\{.*?\});\n/s.exec(wall); const d = JSON.parse(m[1]);
  const strip = (x) => x.filename.replace(/^(head|body|accessory|glasses)-/, "").replace(/-/g, " ").toLowerCase();
  assert.deepEqual(globalThis.OfficeStaffData.images.heads.map((h) => h[0]), d.images.heads.map(strip));
  for (const n of [1, 86, 353, 500]) { const f = await S.file(n), page = await read(`payroll/file/${n}/index.html`); assert.ok(page.includes(`desk: ${f.desk}. known for ${f.known}. last seen ${f.seen}.`), String(n)); await access(new URL(`../public/payroll/file/${n}/card.png`, import.meta.url)); }
});

test("the page says employees not dollars, and keeps clear of price", async () => {
  const html = await read("billion/index.html"); assert.match(html, /employees, not dollars/); assert.match(html, /promises nothing/);
  assert.doesNotMatch(html, /\bbuy\b|market cap|\$\d/i); assert.doesNotMatch(await read("billion/billion.js"), /innerHTML|fetch\(/);
});
