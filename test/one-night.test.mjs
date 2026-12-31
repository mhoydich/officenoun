import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { KT, PIECES, NOON, stage, read, tally } from "../public/one-night/rules.js";
const at = new URL("../public/one-night/", import.meta.url), text = (f) => readFileSync(new URL(f, at), "utf8");
const NO = /\u2014|innerHTML|style="|\bcoins?\b|\$[A-Z]{3,}|wallet|pump\.fun|\bbuy\b/i;

test("three pieces, and each token's files are really there and really that size", () => {
  assert.deepEqual(readdirSync(at).sort(), ["app.js", "before", "card.jpg", "index.html", "midnight", "morning", "night.css", "rules.js", "scene.js"]);
  const page = text("index.html"); assert.equal(page.match(/<h1/g).length, 1); assert.ok(page.includes("not part of Nouns DAO")); assert.doesNotMatch(page, /<script(?![^>]*\bsrc=)/); assert.doesNotMatch(page + text("rules.js"), NO);
  for (const p of PIECES) {
    const t = JSON.parse(text(p.slug + "/token.json")), home = `https://officenoun.xyz/one-night/${p.slug}/`; assert.equal(t.name, p.name); assert.equal(t.rights, "CC0 1.0"); assert.doesNotMatch(JSON.stringify(t), NO); assert.match(t.description, /noon Pacific on January 1/); assert.equal(t.attributes.find((a) => a.name === "pieces").value, "2027");
    for (const f of t.formats) { assert.ok(f.uri.startsWith(home)); assert.equal(f.fileSize, statSync(new URL(p.slug + "/" + f.uri.split("/").at(-1), at)).size, f.uri); } for (const u of [t.artifactUri, t.displayUri, t.thumbnailUri]) assert.ok(t.formats.some((f) => f.uri === u), u);
    for (const id of ["card-", "get-", "due-"]) assert.ok(page.includes(`id="${id}${p.slug}"`)); assert.ok(page.includes(p.due) && page.includes(p.line) && page.includes(`<h2>${p.title}</h2>`), p.slug);
  }
  for (const [, id] of text("app.js").matchAll(/\$\("([\w]+)"\)/g)) assert.ok(page.includes(`id="${id}"`), id); assert.doesNotMatch(text("app.js") + text("scene.js"), /innerHTML|localStorage|\u2014/); assert.match(KT, /^KT1[1-9A-HJ-NP-Za-km-z]{33}$/);
});

test("the picture at the top goes by your own clock", () => {
  assert.equal(stage(new Date(2026, 11, 31, 13)), 0); assert.equal(stage(new Date(2026, 11, 31, 23, 59, 59)), 0); assert.equal(stage(new Date(2027, 0, 1, 0, 0, 0)), 1); assert.equal(stage(new Date(2027, 0, 1, 5, 59)), 1); assert.equal(stage(new Date(2027, 0, 1, 6)), 2); assert.equal(stage(new Date(2027, 0, 2, 3)), 2);
  assert.equal(new Date(NOON).toLocaleString("en-US", { timeZone: "America/Los_Angeles", dateStyle: "short", timeStyle: "short" }).replace(/\s/g, " "), "1/1/27, 12:00 PM");
});

test("it can tell an address from a name from neither", () => {
  const a = "tz1ghSu5zo6Z3W2n3z9fBBw9sCX9KF7Uc9xx"; assert.deepEqual(read(` ${a} `), { address: a }); assert.deepEqual(read("KansasDAO.tez"), { name: "kansasdao.tez" }); assert.deepEqual(read("@somebody"), { name: "somebody.tez" }); assert.deepEqual(read("a.b.tez"), { name: "a.b.tez" });
  for (const x of ["", "  ", "!!", "two words", a.slice(0, -1), "https://example.com", null]) assert.equal(read(x), null, String(x));
});

test("it says what you've got and what's still to come", () => {
  const before = NOON - 1, after = NOON;
  assert.match(tally([true, true, true], [true, true, true], before), /all three\. Keep them/); assert.match(tally([true, true, true], [true, true, true], after), /list at noon/);
  assert.equal(tally([true, false, false], [true, false, false], before), "That’s one of the three. The rest aren’t out yet: Midnight and The morning after.");
  assert.equal(tally([true, false, true], [true, true, true], before), "That’s two of the three. This one’s up now: Midnight."); assert.equal(tally([false, false, false], [true, false, false], before), "None of the three are in there yet. This one’s up now: 11:59. Still to come: Midnight and The morning after."); assert.match(tally([true, false, false], [true, true, true], after), /made at noon on January 1/);
});
