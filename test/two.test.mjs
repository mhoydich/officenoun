import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { createHash } from "node:crypto";
import { readFile, access } from "node:fs/promises";
const at = (p) => new URL("../public/" + p, import.meta.url), read = (p) => readFile(at(p), "utf8");
const load = async () => { const c = vm.createContext({ module: { exports: {} }, encodeURIComponent, decodeURIComponent }); vm.runInContext(await read("two/two.js"), c); return c.module.exports; };

test("a name gets the same Noun here as in the show's credits", async () => {
  const { picks } = await load(), c = vm.createContext({}); c.window = c; vm.runInContext(await read("billion/data.js"), c); const m = c.OfficeStaffData.images, sizes = [m.bodies, m.accessories, m.heads, m.glasses].map((k) => k.length);
  const want = { mike: [5, 141, 101, 21], cupseyy: [10, 87, 20, 6], officenoun: [15, 108, 44, 13], ana: [25, 17, 181, 16] };
  for (const [name, parts] of Object.entries(want)) assert.deepEqual([...picks(createHash("sha256").update(name).digest().readUInt32BE(0), sizes)], parts, name);
  assert.equal(m.heads.filter((h) => h[0] === "void").length, 1); assert.match(await read("two/two.js"), /\[0\] === "void"\) p\[2\] = \(p\[2\] \+ 1\)/);
});
test("the link carries the chain and nothing else can ride along in it", async () => {
  const t = await load(), u = t.link(4, "J. R. <b>Ewing</b>", "ana.b");
  assert.ok(u.startsWith("https://officenoun.xyz/two/#4.")); const back = t.read(u.slice(u.indexOf("#"))); assert.equal(back.round, 4); assert.equal(back.name, "ana.b"); assert.ok(!/[<>"]/.test(back.from)); assert.ok(back.from.startsWith("J. R."));
  assert.deepEqual({ ...t.read("") }, { round: 1, from: "", name: "" }); assert.deepEqual({ ...t.read("#0.x.y") }, { round: 1, from: "", name: "" }); assert.deepEqual({ ...t.read("#%E0%A4%A.x") }, { round: 1, from: "", name: "" }); assert.equal(t.read("#3.%E0%A4%A.sam").from, ""); assert.equal(t.plain("@Mike "), "Mike"); assert.equal(t.clean("x".repeat(80)).length, 24);
});
test("telling people is kept apart from the coin and from any prize", async () => {
  const html = await read("two/index.html"), js = await read("two/two.js");
  assert.match(html, /nothing to do with the coin/); assert.match(html, /no prize for telling people/); assert.match(html, /aren't sent to us/); assert.doesNotMatch(html + js, /8eR2JE36|\$OFFICENOUN|pump\.fun/); assert.doesNotMatch(js, /fetch\(|XMLHttpRequest|sendBeacon|innerHTML/);
  for (const f of ["tell-two.mp4", "poster.jpg", "card.jpg", "wall.png", "two.css"]) await access(at("two/" + f));
});
