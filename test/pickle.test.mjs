import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const at = (p) => new URL(`../${p}`, import.meta.url);
const html = readFileSync(at("public/pickle/index.html"), "utf8");

test("the pickle's other chair: its picture and its letters are its own files", () => {
  assert.match(html, /<link rel="canonical" href="https:\/\/officenoun\.xyz\/pickle\/">/);
  const card = html.match(/property="og:image" content="https:\/\/officenoun\.xyz\/pickle\/([^"]+)"/)?.[1];
  assert.ok(card && existsSync(at(`public/pickle/${card}`)), card);
  const letters = [...html.matchAll(/url\((fonts\/[^)]+)\)/g)].map((m) => m[1]);
  assert.ok(letters.length);
  for (const f of letters) assert.ok(existsSync(at(`public/pickle/${f}`)), f);
});

test("it runs its own script and nobody else's", () => {
  assert.doesNotMatch(html, /<script[^>]+src=|<iframe|fonts\.g(?:oogleapis|static)\.com/);
  assert.match(readFileSync(at("scripts/build.mjs"), "utf8"), /const UNSEEN = new Set\([^)]*"pickle"/s);
});
