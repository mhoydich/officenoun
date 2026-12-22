import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../public/loom/window/index.html", import.meta.url), "utf8");
const js = await readFile(new URL("../public/loom/window/window.js", import.meta.url), "utf8");
const css = await readFile(new URL("../public/loom/window/window.css", import.meta.url), "utf8");
const loomPage = await readFile(new URL("../src/loom.template.html", import.meta.url), "utf8");

test("the window page loads OfficeNoun traits and connects to PointCast Loom", () => {
  assert.match(html, /\.\.\/\.\.\/office-traits\.js/);
  assert.match(html, /\.\.\/\.\.\/office-noun\.js/);
  assert.match(html, /id="observatory"/);
  assert.match(js, /https:\/\/pointcast\.xyz\/api\/loom/);
  assert.match(js, /m_0k145q6561/);
});

test("the window supports all four scene types, Shift & Places, Punch-In, and Start replay", () => {
  for (const scene of ["cutaway", "blueprint", "nightshift", "broadsheet"]) {
    assert.match(html, new RegExp(`data-scene="${scene}"`));
  }
  assert.match(html, /id="intro-veil"/);
  assert.match(html, /id="payroll-sheet"/);
  assert.match(html, /id="punch-sheet"/);
  assert.match(html, /id="btn-start"/);
  assert.match(js, /https:\/\/pointcast\.xyz\/nouns-money\/gallery\//);
  assert.match(js, /https:\/\/elsegundo\.xyz/);
  assert.match(js, /https:\/\/tez-rally\.pages\.dev\//);
  assert.match(js, /https:\/\/pointcast\.xyz\/ads/);
});

test("the window never uses innerHTML to render untrusted Loom records", () => {
  assert.doesNotMatch(js, /innerHTML\s*=/);
  assert.doesNotMatch(js, /outerHTML\s*=/);
  assert.doesNotMatch(js, /insertAdjacentHTML/);
});

test("the window respects reduced motion, mobile portrait layout, and is linked from /loom/", () => {
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /@media \(max-width: 640px\)/);
  assert.match(loomPage, /href="\.\/window\/"/);
});
