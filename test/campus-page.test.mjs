import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const at = (p) => new URL("../public/campus/" + p, import.meta.url), html = await readFile(at("index.html"), "utf8");

test("everything in the campus store is really there, and every print file is big enough to print", async () => {
  const files = [...html.matchAll(/<li><a href="([\w-]+\.(?:png|jpg|pdf))" download>/g)].map((m) => m[1]); assert.equal(files.length, 8);
  for (const [, f] of html.matchAll(/(?:src|href)="([\w-]+\.\w+)"/g)) assert.ok((await readFile(at(f))).length > 500, f);
  for (const f of files.filter((f) => f.endsWith(".png"))) { const b = await readFile(at(f)); assert.equal(b.readUInt32BE(16), 3600); assert.equal(b.readUInt32BE(20), 3120); assert.equal(b[25], 6, f + " needs a see-through background"); }
  assert.equal((await readFile(at("flyer.pdf"))).subarray(0, 5).toString(), "%PDF-");
});
test("nothing's for sale, there's no coin, and it says what the university is", () => {
  assert.match(html, /Nothing’s for sale/); assert.doesNotMatch(html, /[1-9A-HJ-NP-Za-km-z]{43,44}(?![\w+/=])|\bbuy\b|\$[A-Z]{3,}|\$\d/); assert.match(html, /not an accredited school/); assert.match(html, /not affiliated with Nouns DAO/); assert.doesNotMatch(html, /<script/);
});
test("it's on the links page", async () => { assert.match(await readFile(new URL("../public/links/index.html", import.meta.url), "utf8"), /href="\.\.\/campus\/"/); });
