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

test("the daily rally is inside the main landmark and works without the canvas", () => {
  const blocks = [...html.matchAll(/<main\b[^>]*>([\s\S]*?)<\/main>/g)];
  assert.equal(blocks.length, 1);
  const body = blocks[0][1];
  assert.match(body, /<h1>[^<]+<\/h1>/);
  assert.match(body, /<a class="go" href="https:\/\/elsegundo\.xyz\/pickle\/">[^<]*daily rally<\/a>/);
  assert.match(html, /<noscript><style>\.stage\{display:none\}/);
  assert.match(html, /:focus-visible\{[^}]*var\(--ink\)[^}]*var\(--ball\)/);
});

test("the coin's address is the one that was checked, with the plain facts next to it", () => {
  const box = html.slice(html.indexOf('<section class="coin"'), html.indexOf("<footer>")), A = "2LH6YMKNmjxba6BM6sAMXXhbz6Q4n5cZEcGpnBvDiGqC";
  assert.deepEqual([...new Set(html.match(/[1-9A-HJ-NP-Za-km-z]{43,44}pump|\b2LH6[1-9A-HJ-NP-Za-km-z]{36,40}\b/g))], [A]);
  assert.ok(box.includes(`<code id="address">${A}</code>`)); assert.ok(box.includes(`https://pump.fun/coin/${A}`)); assert.match(box, /<dt>network<\/dt><dd>solana<\/dd>/);
  for (const s of ["we made it, we hold some, and it promises nothing", "you can lose everything you put in", "over 18", "the uk or in mainland china", "we're not telling you to get any", "two lots of fees"]) assert.ok(box.includes(s), s);
  assert.doesNotMatch(box, /\u2014|\b(moon|profits?|returns?|earn|guarantee\w*|don.t miss|hurry|early|cheap)\b|100x|!/i);
});
