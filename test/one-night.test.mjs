import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { KT, PIECES, FOURTH, LAST, stage, read, tally } from "../public/one-night/rules.js";
const at = new URL("../public/one-night/", import.meta.url), text = (f) => readFileSync(new URL(f, at), "utf8");
const NO = /\u2014|innerHTML|style="|\bcoins?\b|\$[A-Z]{3,}|wallet|pump\.fun|\bbuy\b/i;

test("three pieces, and each token's files are really there and really that size", () => {
  assert.deepEqual(readdirSync(at).sort(), ["app.js", "before", "card.jpg", "index.html", "midnight", "morning", "night.css", "rules.js", "scene.js", "swept"]);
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
  assert.equal(new Date(LAST).toLocaleString("en-US", { timeZone: "America/Los_Angeles", dateStyle: "short", timeStyle: "short" }).replace(/\s/g, " "), "1/31/27, 12:00 PM");
});

test("it can tell an address from a name from neither", () => {
  const a = "tz1ghSu5zo6Z3W2n3z9fBBw9sCX9KF7Uc9xx"; assert.deepEqual(read(` ${a} `), { address: a }); assert.deepEqual(read("KansasDAO.tez"), { name: "kansasdao.tez" }); assert.deepEqual(read("@somebody"), { name: "somebody.tez" }); assert.deepEqual(read("a.b.tez"), { name: "a.b.tez" });
  for (const x of ["", "  ", "!!", "two words", a.slice(0, -1), "https://example.com", null]) assert.equal(read(x), null, String(x));
});

test("the fourth one's files are there, and it's who the page says it is", () => {
  const t = JSON.parse(text("swept/token.json")), home = "https://officenoun.xyz/one-night/swept/"; assert.equal(t.name, FOURTH); assert.equal(t.rights, "CC0 1.0"); assert.doesNotMatch(JSON.stringify(t), NO); assert.match(t.description, /whoever’s got the other three/); assert.doesNotMatch(t.description, /that day/);
  for (const f of t.formats) { assert.ok(f.uri.startsWith(home)); assert.equal(f.fileSize, statSync(new URL("swept/" + f.uri.split("/").at(-1), at)).size, f.uri); } for (const u of [t.artifactUri, t.displayUri, t.thumbnailUri]) assert.ok(t.formats.some((f) => f.uri === u), u);
  assert.match(text("app.js"), /FOURTH\) last = t\.tokenId/); assert.match(text("index.html"), /every day at noon, Pacific, till January 31/);
});

test("it says what you've got and what you still need", () => {
  const before = LAST - 1, all = [true, true, true];
  assert.match(tally(all, all, before), /all three\. We look every day at noon/); assert.match(tally(all, all, LAST), /stopped sending/); assert.equal(tally(all, all, before, true), "That’s all four. He’s very pleased.");
  assert.equal(tally([true, false, true], all, before), "That’s two of the three. You still need this one: Midnight."); assert.equal(tally([false, false, false], all, before), "None of the three are in there yet. You still need these: 11:59, Midnight and The morning after."); assert.match(tally([true, false, false], all, LAST), /still free, but we stopped/);
});
