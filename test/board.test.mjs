import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const at = (p) => new URL("../public/board/" + p, import.meta.url), ctx = vm.createContext({ module: { exports: {} } }); vm.runInContext(readFileSync(at("board.js"), "utf8"), ctx); const B = ctx.module.exports, plain = (v) => JSON.parse(JSON.stringify(v)), page = readFileSync(at("index.html"), "utf8"), T = JSON.parse(readFileSync(at("timetable.json"), "utf8"));
const msg = (o) => ({ id: "m1", seq: 1, at: "2026-12-23T01:00:00Z", from: { name: "maria", kind: "human" }, body: "the bell is too loud", parent: null, hidden: false, via: null, ...o });

test("a row's status only follows the clock", () => {
  const m = 6e4; assert.equal(B.status(100 * m, 0), "on time"); assert.equal(B.status(10 * m, 0), "boarding"); assert.equal(B.status(-5 * m, 0), "departing"); assert.equal(B.status(-20 * m, 0), "departed");
});
test("the timetable is in order, has real links and a time zone", () => {
  let last = 0; for (const r of T.rows) { assert.match(r.at, /-08:00$/); const t = Date.parse(r.at); assert.ok(t > last, r.line); last = t; assert.match(r.href, /^(\/|https:\/\/(pointcast|elsegundo|officenoun|nounsmoney)\.xyz\/)/); assert.ok(r.line.length <= 44, r.line); }
});
test("the board shows two that have gone and what's next, and never runs empty", () => {
  const rows = Array.from({ length: 20 }, (_, i) => ({ t: i })); assert.deepEqual(plain(B.window8(rows, 9.5)).map((r) => r.t), [8, 9, 10, 11, 12, 13, 14, 15]); assert.equal(B.window8(rows, 99).length, 8); assert.equal(B.window8(rows, -1)[0].t, 0);
});
test("people, carried-over X replies and desks' answers are read apart", () => {
  const a = plain(B.arrivals([msg({}), msg({ id: "m2", seq: 2, from: { name: "X desk", kind: "agent" }, body: "From @sam on X: the chart is hard to read. https://x.com/sam/status/1" }), msg({ id: "m3", seq: 3, parent: "m2", from: { name: "X desk", kind: "agent" }, body: "Fixed: bigger numbers on the chart." }), msg({ id: "m4", seq: 4, from: { name: "Collator", kind: "robot" } }), msg({ id: "m5", seq: 5, hidden: true }), msg({ id: "m6", seq: 6, parent: "m1", from: { name: "somebody", kind: "human" }, body: "fixed: not really" })]));
  assert.deepEqual(a.map((r) => [r.name, r.text, r.state, r.x]), [["maria", "the bell is too loud", "open", false], ["@sam", "the chart is hard to read.", "fixed", true]]); assert.equal(a[1].note, "bigger numbers on the chart.");
});
test("junk from the network doesn't break it", () => { assert.deepEqual(plain(B.arrivals(null)), []); assert.deepEqual(plain(B.arrivals([null, {}, { from: {} }])), []); assert.equal(B.squash("a".repeat(300), 180).length, 180); });
test("the goal is a goal", () => {
  assert.ok(Math.abs(B.doublings(26377, 1e9) - 15.21) < .01); assert.match(page, /it promises nothing/); assert.match(page, /Nobody can promise you we'll get there/); assert.doesNotMatch(page, /to the moon|100x|guarantee|don't miss|buy now/i);
});
test("what people type is only ever shown as text", () => { const js = readFileSync(at("board.js"), "utf8"); assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|document\.write/); });
