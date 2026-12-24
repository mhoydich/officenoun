import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const read = (p) => readFile(new URL("../public/" + p, import.meta.url), "utf8"), html = await read("paper-chain/index.html"), js = await read("paper-chain/chain.js");

test("the paper chain only ever writes words as text, and keeps nothing about anybody", () => {
  assert.doesNotMatch(js, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|localStorage|sessionStorage|cookie/); assert.match(js, /textContent/);
  assert.deepEqual([...new Set([...js.matchAll(/https:\/\/[\w./-]+/g)].map((m) => m[0]))], ["https://pointcast.xyz/api/paper-chain"]);
});
test("it says it's public, that there's no coin, and which thread it carries on from", () => {
  assert.match(html, /It’s public and you can’t take it back/); assert.match(html, /There’s no coin, no wallet and nothing to win/); assert.match(html, /officenoun\/status\/2136163678621712429/); assert.match(html, /[Nn]ot affiliated with Nouns DAO/);
  assert.doesNotMatch(html + js, /[1-9A-HJ-NP-Za-km-z]{43,44}(?![\w+/=])|\$[A-Z]{3,}/);
});
test("the strips we've turned round are a list of numbers, and the page is on the links page", async () => {
  const f = JSON.parse(await read("paper-chain/hidden.json")); assert.ok(Array.isArray(f.hidden) && f.hidden.every((n) => Number.isInteger(n) && n > 0)); assert.match(await read("links/index.html"), /href="\.\.\/paper-chain\/"/);
});
