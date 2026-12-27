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
  const none = { round: 1, from: "", name: "", other: "", about: "" }; assert.deepEqual({ ...t.read("") }, none); assert.deepEqual({ ...t.read("#0.x.y") }, none); assert.deepEqual({ ...t.read("#%E0%A4%A.x") }, none);
  assert.deepEqual({ ...t.read("#2.mike.ann.bob.drum") }, { round: 2, from: "mike", name: "ann", other: "bob", about: "drum" }); assert.equal(t.read("#2.mike.ann.bob.nonsense").about, ""); assert.deepEqual({ ...t.read("#2.mike.ann") }, { round: 2, from: "mike", name: "ann", other: "", about: "" }); assert.equal(t.read("#3.%E0%A4%A.sam").from, ""); assert.equal(t.plain("@Mike "), "Mike"); assert.equal(t.clean("x".repeat(80)).length, 24);
});
test("an @ or a pasted profile is somebody on X, and anything else is a name", async () => {
  const t = await load(); for (const x of ["@ann_nnng", "https://x.com/ann_nnng", "x.com/ann_nnng/status/123?s=20", "https://mobile.twitter.com/@ann_nnng", " @ann_nnng "]) assert.equal(t.handle(x), "ann_nnng", x);
  for (const x of ["ann", "", "@", "@way_too_long_for_a_handle", "ann@example.com", "https://x.com/home", "https://x.com/i/broadcasts/1", "https://evil.example/x.com/ann", "@ann bob"]) assert.equal(t.handle(x), "", x);
});
test("the post tags both people, names one stop on the network, and carries the chain", async () => {
  const t = await load(), p = t.post(1, "mike", "@ann", "https://x.com/bob", "drum");
  assert.equal(p, "telling two people: @ann and @bob.\n\none drum, for the whole internet. hit it and everybody hears.\n\nhttps://pointcast.xyz/two/2.mike.ann.bob.drum");
  assert.match(t.post(3, "", "ann", "@bob", "network"), /^telling two people: ann and @bob\./); assert.ok(t.post(3, "", "ann", "@bob", "network").endsWith("pointcast.xyz/two/4..ann.bob.network")); assert.match(t.post(1, "", "", "", "network"), /@______ and @______/);
  const one = t.post(1, "paraxenod", "", "@officenoun", "band"); assert.match(one, /^telling @officenoun\. one seat left\./); assert.ok(one.endsWith("https://officenoun.xyz/two/#2.paraxenod.officenoun..band"), one); assert.equal(t.read(one.split("#")[1]).name, "officenoun"); assert.equal(t.read(one.split("#")[1]).other, "");
  assert.equal(t.read("#2.mike.ann.bob.map").about, "network"); assert.ok(t.link(2, "mike", "Dr. O'Neil (ret)").endsWith("Dr%2E%20O%27Neil%20%28ret%29"));
  assert.equal(new Set(t.STOPS.map((s) => s[0])).size, t.STOPS.length);
  for (const [k, , line, href] of t.STOPS) { assert.match(k, /^[a-z]+$/); assert.match(href, /^https:\/\/(officenoun|pointcast|elsegundo|nounsmoney)\.xyz\//); assert.ok(!/coin|token|\$/.test(line), line); const n = t.post(29, "x".repeat(24), "@" + "a".repeat(15), "@" + "b".repeat(15), k); assert.ok(n.replace(/https:\S+/, "x".repeat(23)).length <= 280, k); }
});
test("telling people is kept apart from the coin and from any prize", async () => {
  const html = await read("two/index.html"), js = await read("two/two.js");
  assert.match(html, /nothing to do with the coin/); assert.match(html, /no prize for telling people/); assert.match(html, /our server draws that picture from the names\. We don't keep a list/); assert.doesNotMatch(html + js, /8eR2JE36|\$OFFICENOUN|pump\.fun/); assert.doesNotMatch(js, /fetch\(|XMLHttpRequest|sendBeacon|innerHTML/);
  for (const f of ["tell-two.mp4", "poster.jpg", "card.jpg", "wall.png", "two.css"]) await access(at("two/" + f));
});
