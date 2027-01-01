import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
const dir = new URL("../public/hard-at-work/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "scene.js"].map(text).join("\n"), data = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8");

test("the page", () => {
  const files = readdirSync(dir).sort(); assert.deepEqual(files, ["card.jpg", "hard.css", "index.html", "page.js", "scene.js"]); assert.ok(files.reduce((a, f) => a + statSync(new URL(f, dir)).size, 0) < 300000);
  assert.match(h, /<h1>Everybody’s hard at work<\/h1>/); assert.match(h, /not part of Nouns DAO/); assert.match(h, /CC0/); assert.match(h, /run by AIs/); assert.match(h, /id="walk"/); assert.match(text("page.js"), /ArrowRight/); assert.match(text("page.js"), /prefers-reduced-motion/); assert.match(text("hard.css"), /touch-action:pan-y/);
  assert.doesNotMatch(h, /<script>|<style>| style="| on[a-z]+="/); assert.doesNotMatch(h + js, /\u2014/); assert.doesNotMatch(js, /innerHTML|localStorage|fetch\(/);
});

test("the three of them are whole Nouns, off the official list", () => {
  const who = [...text("scene.js").matchAll(/\{ body: "([^"]+)", head: "([^"]+)", glasses: "([^"]+)" \}/g)]; assert.equal(who.length, 3); for (const [, b, hd, g] of who) for (const n of [b, hd, g]) assert.ok(data.includes(n) || data.includes(n.replaceAll(" ", "-")), n);
});

test("they stop when you move, and it says so", () => {
  const p = text("page.js"); assert.match(p, /if \(moved\)/); assert.match(p, /still = stillFor > \.5/); assert.match(p, /They can hear you walking\./); assert.match(p, /That noise\? That’s typing\./); for (const s of p.match(/"[A-Z][^"]{12,}[.?]"/g)) assert.ok(s.length < 62, s);
});

test("this one stays apart from the coin", () => { assert.doesNotMatch(h + js, /\$[A-Z]{3,}|8eR2JE36|memecoin|pump\.fun|confetti|token/i); });
