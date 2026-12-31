import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { BOARD, YEARS, bump, land, pace, result, ring, say, share } from "../public/kick/rules.js";

const dir = new URL("../public/kick/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), mid = (i) => BOARD.x + i * (BOARD.w + BOARD.gap) + BOARD.w / 2, y = BOARD.y + BOARD.h / 2;

test("where the ring is, is where the ball goes", () => {
  for (let i = 0; i < 4; i++) assert.deepEqual(land(mid(i), y), { on: "number", i }); assert.equal(land(4, y).on, "car"); assert.equal(land(175, y).side, 1); assert.equal(land(mid(1), 118).on, "under"); const w = land(mid(3), 50); assert.equal(w.on, "window"); assert.ok(w.n >= 0 && w.n < 18);
  assert.equal(bump("2026", 3), "2027"); assert.equal(bump("2026", 0), "3026"); assert.equal(bump("2029", 3), "2020"); const seen = new Set(); for (let t = 0; t < 40; t += .02) { const o = ring(t, 2), h = land(o.x, o.y); assert.ok(o.x > 0 && o.x < 180 && o.y > 50 && o.y < 120); seen.add(h.on === "number" ? `number ${h.i}` : h.on); } for (const k of ["number 0", "number 1", "number 2", "number 3", "window", "car", "under"]) assert.ok(seen.has(k), k);
});

test("the last number takes a bit of timing, and it never gets silly", () => {
  for (const k of [0, 3, 30]) { let on = 0, n = 0, run = 0, best = 0; for (let t = 0; t < 120; t += .01) { const o = ring(t, k), h = land(o.x, o.y), ok = h.on === "number" && h.i === 3; n++; if (ok) { on++; run += .01; best = Math.max(best, run); } else run = 0; } assert.ok(on / n > .06 && on / n < .2, String(on / n)); assert.ok(best > .11, `long enough to hit: ${best}`); } assert.equal(pace(99), 1.35);
});

test("every wrong year has something to say, and so does everything else", () => {
  assert.deepEqual(Object.keys(YEARS).sort(), ["2036", "2126", "3026"]); for (const [yr, l] of Object.entries(YEARS)) for (const s of l) { assert.ok(s.startsWith(`${yr}. `) && s.length <= 70, s); assert.doesNotMatch(s, /[\u2014!]/); }
  for (let k = 1; k < 30; k++) for (const h of [{ on: "window" }, { on: "car" }, { on: "under" }, { on: "post" }, { on: "number", i: 0 }, { on: "number", i: 1 }, { on: "number", i: 2 }, { on: "number", i: 3 }]) assert.match(say(h, { kicks: k, windows: Math.min(k, 18) }), /^[a-z0-9].*\.$/);
  assert.equal(result({ kicks: 1, windows: 0, went: [] }).head, "one kick. who are you?"); assert.match(result({ kicks: 6, windows: 1, went: ["2036", "2036", "3026"] }).more, /^one window, which he’s sweeping up now\. you went by way of 2036 and 3026\.$/); assert.equal(share({ kicks: 4, windows: 2, went: ["2036"] }), "i kicked 2026 into 2027. it took 4 kicks and 2 windows, by way of 2036."); assert.ok(share({ kicks: 99, windows: 18, went: ["2036", "2126", "3026"] }).length < 200);
});

test("the page's plain, quiet until you touch it, and has nothing to sell", () => {
  const page = text("index.html"), js = ["play.js", "draw.js", "sound.js", "rules.js"].map(text).join("\n"); assert.equal(page.match(/<h1/g).length, 1); assert.doesNotMatch(page + js, /\u2014|<script>|style="|onclick|innerHTML/); assert.doesNotMatch(page + js, /\$OFFICENOUN|\bcoin\b|wallet|pump\.fun/i); assert.match(page, /isn’t part of Nouns DAO/); assert.match(page, /role="status"/); assert.match(js, /prefers-reduced-motion/); assert.match(js, /export function wake/);
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "draw.js", "index.html", "kick.css", "play.js", "rules.js", "sound.js"]);
});
