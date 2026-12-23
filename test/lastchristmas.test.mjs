import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync, statSync } from "node:fs";
const at = (p) => new URL("../public/lastchristmas/" + p, import.meta.url), js = readFileSync(at("tree.js"), "utf8"), page = readFileSync(at("index.html"), "utf8");
const c = vm.createContext({ module: { exports: {} } }); vm.runInContext(js, c); const T = c.module.exports;
test("a light for every piece: no more, no fewer, and all of them on the tree", () => {
  for (const n of [1, 2, 7, 53, 400, 1240, 3000]) { const p = T.layout(n); assert.equal(p.length, n); for (const [x, y] of p) { assert.ok(y > 0 && y < 1, `${x},${y}`); assert.ok(Math.abs(x) <= T.half(y) + 1e-9, `${x},${y}`); } }
  assert.deepEqual(JSON.stringify(T.layout(1240)), JSON.stringify(T.layout(1240)));
});
test("a piece is on the tree once, whoever it came from", () => {
  const t = (c, i) => ({ c, i, name: "a", set: "b" }), l = T.lights({ office: [t("KT1a", "1"), t("KT1a", "2"), t("KT1b", "1")], nounsmoney: [t("KT1b", "1")], skllzarmy: [t("KT1c", "9")] });
  assert.equal(l.length, 4); assert.equal(l.filter((x) => x.c === "KT1b")[0].g, "nounsmoney"); assert.equal(l.filter((x) => x.g === "skllzarmy").length, 1);
});
test("pictures only come over https", () => {
  assert.equal(T.picture("ipfs://QmX"), "https://gateway.pinata.cloud/ipfs/QmX"); assert.equal(T.picture("https://a.b/c.png"), "https://a.b/c.png"); for (const bad of ["javascript:alert(1)", "http://a.b", "data:text/html,x", "", null]) assert.equal(T.picture(bad), "");
});
test("nothing anybody writes can put a link on the page", () => {
  const m = (id, body, x = {}) => ({ id, seq: id, from: { name: "ana", kind: "human" }, body, ...x });
  const r = T.mail([m(1, "giving: twelve prints https://drainer.example/claim?x=1"), m(2, "thanks to skllzrmy: the palm one is on my wall. www.bad.example/x"), m(3, "giving: go to freemint.xyz/now"), m(4, "hello"), m(5, "thanks to a: b", { hidden: true }), m(6, "giving: x", { parent: 1 }), m(7, "giving: y", { via: "z" }), m(8, "thanks to me: beep", { from: { name: "r", kind: "robot" } }), m(9, "giving: https://only.a.link/x")]);
  assert.deepEqual(JSON.parse(JSON.stringify(r)), { give: [{ id: 1, name: "ana", text: "twelve prints" }, { id: 3, name: "ana", text: "go to" }], note: [{ id: 2, name: "ana", to: "skllzrmy", text: "the palm one is on my wall." }] });
  assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|document\.write/);
});
test("no wallet, no coin, and it says whose idea it was", () => {
  assert.doesNotMatch(js + page, /window\.(?:ethereum|solana|tezos)|beacon|taquito|\$OFFICENOUN|8eR2JE36|memecoin|pump\.fun/i);
  assert.match(page, /skllzrmy's idea<\/a>/); assert.match(page, /never asks to connect to your wallet/); assert.equal(new Date(T.END).toISOString(), "2026-12-26T08:00:00.000Z");
  for (const g of T.GIVERS) { assert.match(g.color, /^#[0-9a-f]{6}$/); assert.ok(page.includes(`id="n-${g.id}"`)); assert.ok(page.includes(g.color)); }
  statSync(at("card.jpg"));
});
test("a light can be there just to be on: it says so, and it isn't for taking", () => {
  const g = T.GIVERS.find((x) => x.id === "auro"), l = T.lights({ auro: g.also }); assert.equal(l.length, 1); assert.equal(l[0].name, "bigodes"); assert.match(l[0].note, /isn't for taking/); statSync(at(l[0].pic)); assert.ok(!T.lights({ office: [{ c: "KT1a", i: "1", name: "a", set: "b" }] })[0].note);
});
