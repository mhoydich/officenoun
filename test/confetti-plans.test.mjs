import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
const at = (p) => new URL(`../public/confetti/2027/${p}`, import.meta.url), h = readFileSync(at("index.html"), "utf8");

test("the page about Confetti in 2027 says what it is, and keeps the coin in its place", () => {
  for (const f of ["building.png", "card.jpg", "page.css"]) assert.ok(existsSync(at(f)), f);
  assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h, /\u2014|<script|style="/);
  for (const s of ["We made it, we hold some, some of the trades are ours, we paid DexScreener for a boost, and it promises nothing", "This page isn’t a plan for the coin", "over 18", "不面向中国大陆居民", "not part of Nouns DAO"]) assert.ok(h.includes(s), s);
});

test("the days are the right days", () => {
  const day = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
  for (const d of ["2027-02-09", "2027-02-14", "2027-12-31"]) assert.ok(h.includes(`<time datetime="${d}">${day(d)}</time>`), d);
});
