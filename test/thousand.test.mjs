import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { renderThousand, check } from "../scripts/thousand.mjs";

const at = (p) => new URL("../" + p, import.meta.url), text = (p) => readFile(at(p), "utf8");
const [template, data, js] = [await text("src/thousand.template.html"), JSON.parse(await text("data/thousand.json")), await text("public/thousand/thousand.js")];
const html = renderThousand(template, data);

test("the coin report is finished", async () => {
  assert.doesNotMatch(html, /PLACEHOLDER|\{\{/);
  assert.equal((html.match(/<i style="--x/g) || []).length, 17);
  for (const f of ["card.jpg", "stills.webp", "nouns.webp", "crowd.json", "thousand.css", "thousand.js"]) await access(at("public/thousand/" + f));
  assert.throws(() => check({ ...data, graduates: [1, 2] }));
});

test("every number has somewhere it came from", () => {
  const notes = new Set([...html.matchAll(/href="#s(\d+)"/g)].map((m) => m[1])), sources = new Set([...html.matchAll(/<li id="s(\d+)"/g)].map((m) => m[1]));
  for (const n of notes) assert.ok(sources.has(n), "source " + n);
  for (const m of html.matchAll(/<li id="s\d+">(.*?)<\/li>/gs)) assert.match(m[1], /https:\/\//);
});

test("it says whose coin it is, and promises nothing", () => {
  assert.match(html, /we hold some of it/); assert.match(html, /nobody paid us to write this/); assert.match(html, /isn’t advice, and the coin promises nothing/);
  assert.match(html, /some of the trading that day was us/);
  assert.doesNotMatch(html, /\b(moon|100x|get in early|don’t miss)\b/i); assert.doesNotMatch(js, /innerHTML/);
});
