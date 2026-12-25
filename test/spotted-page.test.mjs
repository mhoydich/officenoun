import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile } from "node:fs/promises";
const read = (p) => readFile(new URL(`../public/${p}`, import.meta.url), "utf8");
const [html, js, qr] = await Promise.all(["spotted/index.html", "spotted/spotted.js", "spotted/qr.js"].map(read));

test("words are only ever words, nothing's kept, and nobody's asked where they are", () => {
  assert.doesNotMatch(js, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|cookie|localStorage|sessionStorage|geolocation/);
  assert.deepEqual([...js.matchAll(/https?:\/\/[^"`\s]+/g)].map((m) => m[0]), ["https://pointcast.xyz/api/spotted", "https://officenoun.xyz/spotted/", "http://www.w3.org/2000/svg"]);
  assert.match(html, /Only put it up where you’re allowed to/); assert.match(html, /Not affiliated with Nouns DAO\./); assert.match(html, /nothing to win/);
  assert.doesNotMatch(html, /[1-9A-HJ-NP-Za-km-z]{43,44}|pump\.fun|memecoin/);
});
test("the qr maker still has its licence on it", () => { assert.match(qr, /Copyright \(c\) 2009 Kazuhiko Arase/); assert.match(qr, /MIT license/); });
test("every number has a whole noun, and always the same one", async () => {
  const box = vm.createContext({ Intl }); vm.runInContext("globalThis.window = globalThis", box); for (const f of ["office-traits.js", "office-noun.js"]) vm.runInContext(await read(f), box);
  for (const n of [1, 2, 12, 999, 123456, 999999999]) { const a = box.OfficeNoun.forDay(1000 + n), b = box.OfficeNoun.forDay(1000 + n); assert.equal(a.grid.length, 32); assert.ok(a.grid.flat().filter(Boolean).length > 200); assert.equal(JSON.stringify(a.grid), JSON.stringify(b.grid)); assert.ok(a.description); }
});
