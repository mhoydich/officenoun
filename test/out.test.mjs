import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { SIGNS } from "../public/out/signs.js";
import { monday, real, said, tidy, words } from "../public/out/words.js";

const at = (p) => new URL("../public/out/" + p, import.meta.url), read = (p) => readFileSync(at(p), "utf8");

test("twenty signs, each with its pictures, its painter's page and a line", () => {
  assert.equal(SIGNS.length, 20); assert.equal(new Set(SIGNS.map((s) => s.id)).size, 20);
  for (const s of SIGNS) {
    assert.ok(existsSync(at(`signs/${s.id}.webp`)) && existsSync(at(`signs/small/${s.id}.webp`)), s.id);
    assert.match(s.nga, /^\d+-[a-z0-9-]+$/); assert.match(s.when, /19[34]\d/); assert.match(s.big, /^[a-z ]+\.$/); assert.ok(s.tile.length <= 24, s.tile);
    assert.match(s.line, /^I’(m|ve) .+\.$/); assert.ok(!/['"]/.test(s.line + s.title), s.id); assert.ok(s.shows);
  }
});

test("the date it starts on is the next monday that isn't in the holidays", () => {
  const on = (d) => monday(new Date(d + "T12:00:00"));
  assert.equal(on("2026-12-30"), "2027-01-04"); assert.equal(on("2026-12-21"), "2027-01-04"); assert.equal(on("2027-01-04"), "2027-01-11"); assert.equal(on("2027-07-09"), "2027-07-12"); assert.equal(on("2028-12-28"), "2029-01-08");
  assert.equal(said("2027-01-04"), "Monday, January 4"); assert.equal(real("2027-02-30"), null); assert.equal(said("soon"), "");
});

test("the email reads right whatever they leave out", () => {
  const sign = SIGNS[0], full = words({ sign, date: "2027-01-04", name: " Gary ", ask: "Pam." }), bare = words({ sign });
  assert.equal(full.subject, "Out of office until Monday, January 4"); assert.ok(full.body.endsWith("I’m back on Monday, January 4. If it can’t wait, ask Pam.\n\nGary")); assert.equal(full.short, "gone fishing. back monday, january 4.");
  assert.equal(bare.subject, "Out of office for now"); assert.ok(bare.body.endsWith("I’ll write when I am.")); assert.equal(bare.short, "gone fishing. back when i’m back.");
  for (const s of SIGNS) for (const w of Object.values(words({ sign: s, date: "2027-01-04", ask: "Pam!" }))) assert.ok(!/\.\.|  |undefined|null/.test(w), w);
  assert.equal(tidy("a\u202eb\n\nc" + "x".repeat(99), 8), "a b cxxx");
});

test("what you type stays on the page, and nobody's selling anything", () => {
  const js = read("out.js") + read("words.js") + read("signs.js"), html = read("index.html");
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|innerHTML|localStorage/.test(js)); assert.match(js, /replaceState\(null, "", `#\$\{s\.id\}`\)/);
  assert.ok(!/\$[A-Z]{3,}|pump\.fun|coin/i.test(html + js)); assert.match(html, /<link rel="canonical" href="https:\/\/officenoun\.xyz\/out\/">/); assert.ok(existsSync(at("card.jpg")) && existsSync(at("paper.webp")));
});
