import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";

const page = await readFile(new URL("../public/slots/index.html", import.meta.url), "utf8");
const script = await readFile(new URL("../public/slots/app.js", import.meta.url), "utf8");
const css = await readFile(new URL("../public/slots/styles.css", import.meta.url), "utf8");

test("breakroom slots page ships three playable CC0 machines with honest zero-wager framing", () => {
  assert.match(page, /The Breakroom Mint/);
  assert.match(page, /Series 2027 Note Press/);
  assert.match(page, /Loom Desk Roulette/);
  assert.match(page, /zero cash value/i);
  assert.match(page, /no wagers/i);
  assert.match(page, /moves nothing/i);
});

test("every whole Noun SVG and Series 2027 WebP plate exists on disk", async () => {
  const assets = [
    "nouns/office-noun.svg",
    "nouns/mint-noun.svg",
    "nouns/purple-rain-noun.svg",
    "nouns/googol-noun.svg",
    "nouns/pacific-bloom-noun.svg",
    "nouns/gift-07-noun.svg",
    "notes/purple-rain.webp",
    "notes/googol.webp"
  ];
  for (const rel of assets) {
    await access(new URL(`../public/slots/${rel}`, import.meta.url));
  }
});

test("script uses safe DOM construction (no innerHTML) and never sends or signs transactions", () => {
  assert.doesNotMatch(script, /innerHTML|insertAdjacentHTML|document\.write/);
  assert.doesNotMatch(script, /signAndSendTransaction|sendTransaction|signTransaction/);
  assert.match(script, /https:\/\/pointcast\.xyz\/api\/loom/);
  assert.match(script, /https:\/\/x\.com\/intent\/tweet/);
});

test("styles respect Office Noun tokens and crisp pixel rendering", () => {
  assert.match(css, /--desk-top/);
  assert.match(css, /image-rendering:\s*pixelated/);
});
