import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { CREW, MOST } from "../public/confetti/crew/crew.js";
import { COIN } from "../public/confetti/coin.js";
const dir = new URL("../public/confetti/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), parts = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8");
test("twenty-five of them, no two the same, and every one's made of real parts", () => {
  assert.equal(CREW.length, 25); assert.equal(MOST, 1e9); for (const k of ["head", "at", "s", "job"]) assert.equal(new Set(CREW.map((m) => m[k])).size, 25, k);
  for (const m of CREW) { for (const p of [m.head, m.body, m.glasses]) assert.ok(parts.includes(`["${p}",`), p); assert.match(m.at, /^\d{1,2}:(00|15|30|45)$/); assert.match(m.wall, /^#[0-9a-f]{6}$/); assert.ok(m.h.length >= 2 && m.h.length <= 3 && m.hot < m.h.length); assert.doesNotMatch([...m.h, m.s, m.job].join(" "), /[!\u2014$]|\bcoins?\b|\bbuy\b/i); }
  assert.equal(Math.floor(1e9 / 86400 / 365.25), 31); assert.equal((Date.UTC(1886, 10, 14) - Date.UTC(1886, 9, 28)) / 864e5, 17);
});
test("the three short links go where they say, and say whose coin it is first", () => {
  const to = { pump: `https://pump.fun/coin/${COIN}`, fomo: `https://fomo.family/tokens/solana/${COIN}`, dex: "https://dexscreener.com/solana/89FU9mjs3eqo5yxcdAxkpPhjv8R3vFaW77zasM9kVWN6" };
  for (const [k, u] of Object.entries(to)) { const h = text(`${k}/index.html`); assert.ok(h.includes(`href="${u}"`), k); assert.match(h, /We made it, we hold some of it, and it promises nothing/); assert.match(h, /不面向中国大陆居民/); assert.match(h, /name="robots" content="noindex"/); assert.doesNotMatch(h, /\u2014|<script>|style="|!(?!doctype)/i); assert.deepEqual(readdirSync(new URL(`${k}/`, dir)), ["index.html"]); } assert.match(text("go.js"), /away\(/);
});
test("the page: one heading, nothing inline, and the coin gets one plain sentence", () => {
  const h = text("crew/index.html"), js = ["page.js", "scenes.js", "crew.js", "kit.js"].map((f) => text("crew/" + f)).join("\n"); assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|<script>|style="|innerHTML/); assert.ok(h.includes("not part of Nouns DAO") && h.includes("it promises nothing")); assert.equal(h.match(/\bcoin\b/g).length, 1); assert.match(js, /prefers-reduced-motion/); assert.deepEqual(readdirSync(new URL("crew/", dir)).sort(), ["card.jpg", "crew.css", "crew.js", "index.html", "kit.js", "page.js", "scenes.js"]);
});
