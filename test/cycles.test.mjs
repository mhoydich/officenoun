import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
const dir = new URL("../public/600-cycles/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), HOME = "https://officenoun.xyz/600-cycles/";
test("the piece for MB: the files are what the token says they are, and there's no coin near it", () => {
  const t = JSON.parse(text("token.json")), page = text("index.html"); assert.equal(t.name, "600 cycles later"); assert.equal(t.rights, "CC0 1.0"); assert.equal(1460 - 188, 1272); assert.ok(t.description.includes("1,272")); assert.equal(t.attributes.find((a) => a.name === "copies").value, "600");
  for (const f of t.formats) { assert.ok(f.uri.startsWith(HOME)); assert.equal(f.fileSize, statSync(new URL(f.uri.split("/").at(-1), dir)).size); } assert.deepEqual(readdirSync(dir).sort(), ["big.png", "card.jpg", "cycles.css", "index.html", "loop.mp4", "still.png", "thumb.jpg", "token.json"]);
  assert.doesNotMatch(page + JSON.stringify(t), /\u2014|<script|style="|\bcoins?\b|\$[A-Z]{3,}|wallet|pump\.fun/i); assert.equal(page.match(/<h1/g).length, 1); assert.ok(page.includes("not part of Nouns DAO") && page.includes("1215025392190394368")); assert.match(page, /autoplay muted loop playsinline controls/);
});
