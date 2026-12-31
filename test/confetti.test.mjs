import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { HOME, ROOM, MOST, LINES, words, total, wave, across, next, wait, post, n } from "../public/confetti/tally.js";

const dir = new URL("../public/confetti/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), page = text("index.html"), world = JSON.parse(readFileSync(new URL("../public/2027/world.json", import.meta.url), "utf8"));
const m = (id, body, kind = "human") => ({ id, body, from: { kind } });

test("he counts what people leave, and nobody can leave more than a sackful", () => {
  assert.equal(words(156), "confetti: 156\n" + HOME); assert.equal(words(9e9), `confetti: ${MOST}\n${HOME}`); assert.equal(words(0), "confetti: 1\n" + HOME);
  assert.deepEqual(total([m("a", words(100)), m("b", words(26)), m("b", words(26)), m("c", "confetti: 999999"), m("d", "hello"), m("e", words(50), "agent"), null]), { sum: 126, who: 2 }); assert.deepEqual(total(undefined), { sum: 0, who: 0 }); assert.equal(ROOM, "#confetti-street");
});

test("where it lands goes down the line, and nothing else", () => {
  assert.equal(wave(0), "c00"); assert.equal(wave(.537), "c53"); assert.equal(wave(7), "c99"); assert.equal(across("c53"), .535); for (const e of ["", "c5", "c123", "aye", null]) assert.equal(across(e), null);
});

test("the next midnight comes from the office's own list", () => {
  const z = next(world, Date.UTC(2026, 11, 31, 23, 59)); assert.equal(z.at, Date.UTC(2027, 0, 1)); assert.ok(z.place.length > 2); assert.equal(next(world, Date.UTC(2027, 0, 2)), null); assert.equal(wait(1000), "in a minute"); assert.equal(wait(43 * 60000), "in 43 minutes"); assert.equal(wait(61 * 60000), "in 1 hour and 1 minute"); assert.equal(wait(120 * 60000), "in 2 hours");
  assert.equal(n(1234567), "1,234,567"); assert.ok(decodeURIComponent(post(1)).includes("i threw 1 bit of confetti")); for (const l of LINES) assert.ok(l.length < 34 && !/[\u2014\u2013]/.test(l), l);
});

test("the page", () => {
  const js = ["confetti.js", "street.js", "line.js", "sound.js", "tally.js"].map(text).join("\n"); assert.equal(page.match(/<h1/g).length, 1); assert.doesNotMatch(page + js, /—|<script>|style="|onclick|\bmouse\b/); for (const s of ["Toulouse-Lautrec", "1894", "334252", "187 New York sanitation workers", "say thanks", "not part of Nouns DAO"]) assert.ok(page.includes(s), s);
  assert.match(text("confetti.css"), /overflow-x:clip/); assert.match(js, /prefers-reduced-motion/); assert.doesNotMatch(js, /innerHTML/); assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "confetti.css", "confetti.js", "index.html", "line.js", "poster.webp", "sound.js", "street.js", "tally.js"]); assert.ok(statSync(new URL("poster.webp", dir)).size < 165000);
});
