import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import * as D from "../public/day/core.js";
const at = (p) => new URL("../public/day/" + p, import.meta.url), read = (p) => readFile(at(p), "utf8"), sha = (s) => createHash("sha256").update(s).digest("hex").slice(0, 16);

test("the reels hold what they held on opening day, because every shared link counts from them", () => {
  assert.equal(sha(JSON.stringify([D.WHO, D.WHERE, D.WHAT])), "51fe7c90f40c04d6"); assert.equal(D.COUNT, 115200);
  assert.equal(D.sentence(D.pull(1)), "the shark was on the roof and learned everybody's name.");
  let perfect = 0; for (let n = 1; n <= D.COUNT; n++) perfect += D.pull(n).perfect; assert.equal(perfect, D.COUNT / 16);
});
test("this copy matches the one in mhoydich/pointcast, which draws the same page for Tumblr", async () => {
  /* change them together: functions/_lib/office-day there, public/day here */
  assert.equal(sha((await read("core.js")) + (await read("staff.js")) + (await read("letters.js"))), "8d604acbc26f10b1");
});
test("tumblr gets the picture, the words, the tags and the way back", () => {
  const q = new URL(D.tumblr(D.pull(41748), D.date("2026-12-22"))).searchParams;
  assert.equal(q.get("content"), "https://pointcast.xyz/og/day/2026-12-22-41748.png"); assert.match(q.get("caption"), /^tuesday, december 22, 2026\.\nthe calendar was on hold and remembered a birthday\./);
  assert.equal(q.get("canonicalUrl"), "https://officenoun.xyz/day/?on=2026-12-22&no=41748"); assert.ok(q.get("tags").split(",").includes("a day at the office"));
});
test("nothing is stored, nothing is typed in, and the only place it talks to is the Loom, when asked", async () => {
  const js = await read("day.js"), html = await read("index.html");
  assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|document\.write|localStorage|sessionStorage|sendBeacon|eval\(/); assert.doesNotMatch(html, /<input|<textarea|style="/);
  assert.equal(js.match(/fetch\(/g).length, 2); assert.equal(js.match(/method: 'POST'/g).length, 1); assert.match(js, /\$\('hang'\)\.addEventListener/); assert.match(html, /aria-pressed="false">sound off/);
  assert.match(html, /nothing to bet, nothing to win and no coin in it/);
});
test("there is a loop for every day of the week, light enough for a post", async () => {
  for (const day of ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]) { const f = await readFile(at(day + ".gif")); assert.equal(f.subarray(0, 6).toString(), "GIF89a"); assert.equal(f.readUInt16LE(6), 540); assert.ok(f.length < 400000, day); }
  assert.ok((await stat(at("card.png"))).size < 200000);
});
