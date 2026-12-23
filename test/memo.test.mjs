import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
const at = (p) => new URL("../public/" + p, import.meta.url), read = (p) => readFile(at(p), "utf8");

test("the memo page prints the address with its plain warning, and it can be left off", async () => {
  const html = await read("memo/index.html"), js = await read("memo/memo.js");
  assert.match(js, /8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu/); assert.match(js, /a memecoin, it promises nothing\. no airdrop, no claim page\./); assert.match(html, /could lose all/); assert.match(html, /id="addr" checked/); assert.match(html, /If you own some and you post about it, say that you do/);
  assert.doesNotMatch(js, /fetch\(|XMLHttpRequest|sendBeacon|innerHTML|localStorage/); await access(at("memo/card.jpg"));
});
test("every ready-made memo has a to, a re and three short points", async () => {
  const js = await read("memo/memo.js"), ideas = JSON.parse(js.slice(js.indexOf("[", js.indexOf("var IDEAS")), js.indexOf("];", js.indexOf("var IDEAS")) + 1));
  assert.ok(ideas.length >= 10); for (const m of ideas) { assert.equal(m.length, 5); assert.ok(m[0].length <= 40 && m[1].length <= 40); for (const p of m.slice(2)) assert.ok(p.length <= 90); }
  assert.equal(new Set(ideas.map((m) => m[0] + m[1])).size, ideas.length);
});
