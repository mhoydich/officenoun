import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
const dir = new URL("../public/not-until/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), HOME = "https://officenoun.xyz/not-until/";
test("something for PixelSushiRobot to collect: the files are what the token says, the sums add up, and there's no coin near it", () => {
  const t = JSON.parse(text("token.json")), page = text("index.html"); assert.equal(t.name, "Not until 2027"); assert.equal(t.rights, "CC0 1.0"); assert.equal(t.attributes.find((a) => a.name === "copies").value, "2027"); assert.equal(2027 - 1, 2026); for (const s of [page, t.description]) assert.ok(s.includes("2,026"));
  for (const f of t.formats) { assert.ok(f.uri.startsWith(HOME)); assert.equal(f.fileSize, statSync(new URL(f.uri.split("/").at(-1), dir)).size, f.uri); } assert.deepEqual(readdirSync(dir).sort(), ["big.png", "card.jpg", "index.html", "loop.mp4", "not-until.css", "still.png", "thumb.jpg", "token.json"]);
  assert.doesNotMatch(page + JSON.stringify(t), /\u2014|<script|style="|\bcoins?\b|\$[A-Z]{3,}|wallet|pump\.fun/i); assert.equal(page.match(/<h1/g).length, 1); assert.ok(page.includes("not part of Nouns DAO") && page.includes("2138694965165461869")); assert.match(page, /autoplay muted loop playsinline controls/);
});
