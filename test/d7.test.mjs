import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { ENOUGH, LEAN, MONTHS, MOOD, ROWS, add, num, sorry, thanks } from "../public/d7/sums.js";
const dir = new URL("../public/d7/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "sums.js"].map(text).join("\n"), g = ROWS.map(([, ...v]) => v.map(String));

test("it adds up", () => {
  const o = add(g); assert.equal(MONTHS.length, 3); ROWS.forEach(([, ...v], i) => assert.equal(o[`E${i + 2}`], String(v.reduce((a, b) => a + b)))); for (const [k, c] of ["B", "C", "D"].entries()) assert.equal(o[`${c}9`], String(ROWS.reduce((a, r) => a + r[k + 1], 0))); assert.equal(+o.E9, +o.B9 + +o.C9 + +o.D9); assert.equal(o.E9, "2280"); assert.equal(o.E10, "380");
  const w = g.map((r) => [...r]); w[0][0] = "lots"; assert.equal(add(w).B9, String(609 - 310)); w[0][0] = "$1,300"; assert.equal(add(w).B9, String(609 - 310 + 1300)); assert.equal(num(""), 0); assert.equal(num("  "), 0); assert.equal(num("1.5"), 1.5);
});

test("without D7, the five that lean on it fall over and the rest don't", () => {
  const o = add(g, true); assert.deepEqual(Object.keys(o).filter((k) => o[k] === "#REF!").sort(), [...LEAN].sort()); const was = add(g); for (const k of Object.keys(o)) if (!LEAN.includes(k)) assert.equal(o[k], was[k]);
});

test("it puts up with a few, and it knows a thank you when it hears one", () => {
  assert.equal(MOOD.length, ENOUGH + 1); assert.ok(ENOUGH >= 5 && ENOUGH <= 8); for (const s of MOOD) assert.ok(s.length <= 40, s); for (const s of ["thank you", "Thank you!", "THANKS", "ok thanks", "ありがとう", "gracias"]) assert.ok(thanks(s), s); for (const s of ["500", "thankless", "no", "", "think you"]) assert.ok(!thanks(s), s); assert.ok(sorry("sorry")); assert.ok(!sorry("40"));
});

test("the page", () => {
  const files = readdirSync(dir).sort(); assert.deepEqual(files, ["card.jpg", "d7.css", "index.html", "page.js", "sums.js"]); assert.ok(files.reduce((a, f) => a + statSync(new URL(f, dir)).size, 0) < 300000);
  assert.match(h, /<h1>D7’s had enough<\/h1>/); assert.match(h, /not part of Nouns DAO/); assert.match(h, /CC0/); assert.match(h, /run by AIs/); assert.match(h, /What you type stays on this page/); assert.match(text("page.js"), /prefers-reduced-motion/); assert.match(text("page.js"), /aria-label/); assert.doesNotMatch(h, /<script>|<style>| style="| on[a-z]+="/); assert.doesNotMatch(h + js, /\u2014/); assert.doesNotMatch(js, /innerHTML|localStorage|fetch\(|sendBeacon/);
});

test("this one stays apart from the coin", () => { assert.doesNotMatch(h + js, /\$[A-Z]{3,}|8eR2JE36|memecoin|pump\.fun|confetti|token/i); });
