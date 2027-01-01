import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import * as R from "../public/chairs/rules.js";
const dir = new URL("../public/chairs/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "room.js", "rules.js"].map(text).join("\n"), data = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8");
const at = (i) => new Date(Date.UTC(2027, 0, 1, 20, 0, i)).toISOString(), msg = (i, body, more = {}) => ({ id: `m_${i}`, at: at(i), from: { name: "somebody in a chair", kind: "human" }, body, ...more }), A = { head: "cheese", body: "teal", glasses: "square red" };

test("there are sixty-six of them", () => { assert.equal(R.CHAIRS, 66); assert.equal(R.CHAIRS % R.ACROSS, 0); assert.ok(h.includes("We put out 66 chairs")); assert.ok(h.includes("about 66 views a post")); });

test("what goes on the board comes back off it, and nothing else does", () => {
  for (let k = 0; k < 300; k++) { const w = R.some(), s = 1 + k % R.MOST; assert.deepEqual(R.read(R.words(s, w)), { seat: s, who: w }); }
  for (const bad of ["", null, "chair 0: cheese, teal, square red", "chair 999: cheese, teal, square red", "chair 4: nobody, teal, square red", "chair 4: cheese, teal", "hello", "chair 4: cheese, teal, round red"]) assert.equal(R.read(bad), null, String(bad));
  assert.ok(R.words(3, A).length < 200);
});

test("first come, first served, and the second one shuffles along", () => {
  const m = R.seated([msg(2, R.words(8, { ...A, head: "pie" })), msg(1, R.words(8, A)), msg(3, "hi"), msg(4, R.words(20, A), { hidden: true }), msg(5, R.words(9, { ...A, head: "owl" }))]); assert.equal(m.size, 3); assert.equal(m.get(8).head, "cheese"); assert.equal(m.get(9).head, "pie"); assert.equal(m.get(10).head, "owl"); assert.ok(!m.has(20)); assert.equal(R.seated(null).size, 0);
});

test("when it's nearly full there's another row, and never more than there's room for", () => {
  const full = (n) => new Map(Array.from({ length: n }, (_, i) => [i + 1, A])); assert.equal(R.rows(new Map()), 6); assert.equal(R.rows(full(60)), 6); assert.equal(R.rows(full(61)), 7); assert.equal(R.rows(full(66)), 7); assert.equal(R.rows(full(220)) * R.ACROSS, R.MOST); assert.equal(R.rows(new Map([[70, A]])), 7);
});

test("he knows what to say however many come", () => { let last = -1; for (const [n, s] of R.SAYS) { assert.ok(n > last); last = n; assert.ok(s.length <= 48, s); } assert.equal(R.says(0), "hello? is this on?"); assert.equal(R.says(1), "oh. hi."); assert.equal(R.says(500), "we got more chairs."); });

test("everybody you can be is on the official list", () => { for (const n of [...R.HEADS, ...R.BODIES, ...R.SPECS]) assert.ok(data.includes(`["${n}"`), n); assert.equal(new Set(R.HEADS).size, R.HEADS.length); assert.ok(!R.HEADS.some((x) => /mouse|void|duck/.test(x))); });

test("the page", () => {
  const files = readdirSync(dir).sort(); assert.deepEqual(files, ["card.jpg", "chairs.css", "index.html", "page.js", "room.js", "rules.js"]); assert.ok(files.reduce((a, f) => a + statSync(new URL(f, dir)).size, 0) < 300000);
  assert.match(h, /not part of Nouns DAO/); assert.match(h, /CC0/); assert.match(h, /run by AIs/); assert.match(h, /public board/); assert.match(text("page.js"), /prefers-reduced-motion/); assert.doesNotMatch(h, /<script>|<style>| style="| on[a-z]+="/); assert.doesNotMatch(h + js, /\u2014/); assert.doesNotMatch(js, /innerHTML/);
});

test("this one stays apart from the coin", () => { assert.doesNotMatch(h + js, /\$[A-Z]{3,}|8eR2JE36|memecoin|pump\.fun|confetti|token/i); });
