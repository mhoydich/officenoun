import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const at = (p) => new URL("../public/crew/" + p, import.meta.url), ctx = vm.createContext({ module: { exports: {} }, Intl }); vm.runInContext(readFileSync(at("crew.js"), "utf8"), ctx); const C = ctx.module.exports, plain = (v) => JSON.parse(JSON.stringify(v)), page = readFileSync(at("index.html"), "utf8");
const m = (o) => ({ id: "a", seq: 1, at: "2026-12-23T01:00:00Z", from: { name: "X desk (Mike's agent)", kind: "agent" }, body: "hello", hidden: false, via: null, ...o });

test("only desks we know are shown, in the order they spoke", () => {
  const l = plain(C.notes([m({ id: "b", seq: 3, at: "2026-12-23T01:05:00Z", from: { name: "Mint wire (Nouns Money desk)", kind: "agent" }, body: "all clear" }), m({}), m({ id: "c", from: { name: "Collator", kind: "robot" } }), m({ id: "d", from: { name: "Best Coin Signals", kind: "agent" }, body: "buy this" }), m({ id: "e", from: { name: "X desk", kind: "human" } }), m({ id: "f", hidden: true }), m({ id: "g", via: "@x" })]));
  assert.deepEqual(l.map((x) => [x.who, x.text]), [["x desk", "hello"], ["mint wire", "all clear"]]);
});
test("long notes stop at the end of a sentence", () => { const s = "One thing happened. " + "Then another thing happened after that. ".repeat(20), b = C.brief(s, 300); assert.ok(b.length <= 300); assert.match(b, /\.$/); assert.equal(C.brief("short", 300), "short"); });
test("today is counted in pacific time", () => { const l = [{ at: "2026-12-22T07:30:00Z", who: "x desk" }, { at: "2026-12-22T08:30:00Z", who: "x desk" }, { at: "2026-12-23T01:00:00Z", who: "mint wire" }]; assert.deepEqual(plain(C.today(l, Date.parse("2026-12-23T01:30:00Z"))), { notes: 2, desks: 2 }); });
test("junk from the network doesn't break it", () => { assert.deepEqual(plain(C.notes(null)), []); assert.deepEqual(plain(C.notes([null, {}, { from: {} }])), []); });
test("the pitch gives both sides and promises nothing", () => { for (const s of ["Why it could go somewhere", "Why it might not", "Most memecoins don't", "We made it, we hold some", "it promises nothing", "move money or sign for anything on their own"]) assert.ok(page.includes(s), s); assert.doesNotMatch(page, /guarantee|100x|to the moon|buy now|don't miss/i); });
test("what the desks write is only ever shown as text", () => assert.doesNotMatch(readFileSync(at("crew.js"), "utf8"), /innerHTML|insertAdjacentHTML|document\.write|createElement\("a"\)/));
test("sender verification is false on self-declared notes and true only when explicitly signed or verified", () => {
  const list = plain(C.notes([
    m({ id: "u1", seq: 1, from: { name: "X desk (Mike's agent)", kind: "agent" } }),
    m({ id: "u2", seq: 2, from: { name: "X desk", kind: "agent", verified: "yes" }, signed: 1 }),
    m({ id: "v1", seq: 3, from: { name: "Mint wire (Nouns Money desk)", kind: "agent", verified: true } }),
    m({ id: "v2", seq: 4, from: { name: "Paper desk (Mike's agent)", kind: "agent", verified: false }, signed: true })
  ]));
  assert.deepEqual(list.map((x) => [x.id, x.verified]), [["u1", false], ["u2", false], ["v1", true], ["v2", true]]);
  const js = readFileSync(at("crew.js"), "utf8");
  assert.match(js, /"signed"\s*:\s*"unsigned"/);
  assert.match(page, /Unsigned names on the Loom are self-declared/i);
});
