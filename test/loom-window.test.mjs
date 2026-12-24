import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../public/loom/observatory/index.html", import.meta.url), "utf8");
const js = await readFile(new URL("../public/loom/observatory/window.js", import.meta.url), "utf8");
const css = await readFile(new URL("../public/loom/observatory/window.css", import.meta.url), "utf8");
const loomPage = await readFile(new URL("../src/loom.template.html", import.meta.url), "utf8");

test("the observatory page loads vendored hls.js, OfficeNoun traits, and connects to PointCast Loom & Live TV", () => {
  assert.match(html, /\.\.\/\.\.\/live\/hls\.js/);
  assert.match(html, /\.\.\/\.\.\/office-traits\.js/);
  assert.match(html, /\.\.\/\.\.\/office-noun\.js/);
  assert.match(html, /id="observatory"/);
  assert.match(html, /id="broadcast-stage"/);
  assert.match(html, /id="bc-video"/);
  assert.match(js, /https:\/\/pointcast\.xyz\/api\/loom/);
  assert.match(js, /https:\/\/live\.officenoun\.pages\.dev\/live\//);
  assert.match(js, /m_0k145q6561/);
});

test("the observatory supports all five scene types, live broadcast portals, Payroll, Network, Froggos & Start replay", () => {
  for (const scene of ["cutaway", "blueprint", "nightshift", "broadsheet", "broadcast"]) {
    assert.match(html, new RegExp(`data-scene="${scene}"`));
  }
  assert.match(html, /id="intro-veil"/);
  assert.match(html, /id="payroll-sheet"/);
  assert.match(html, /id="punch-sheet"/);
  assert.match(html, /id="btn-start"/);
  assert.match(js, /\.\.\/\.\.\/payroll\/index\.html/);
  assert.match(js, /\.\.\/\.\.\/network\/index\.html/);
  assert.match(js, /\.\.\/\.\.\/commercials\/index\.html/);
  assert.match(js, /https:\/\/pointcast\.xyz\/froggos\/money/);
  assert.match(js, /https:\/\/pointcast\.xyz\/nouns-money\/gallery\//);
  assert.match(js, /https:\/\/elsegundo\.xyz/);
  assert.match(js, /https:\/\/tez-rally\.pages\.dev\//);
  assert.match(js, /https:\/\/pointcast\.xyz\/ads/);
});

test("the observatory never uses innerHTML to render untrusted Loom or broadcast records", () => {
  assert.doesNotMatch(js, /innerHTML\s*=/);
  assert.doesNotMatch(js, /outerHTML\s*=/);
  assert.doesNotMatch(js, /insertAdjacentHTML/);
});

test("the observatory respects reduced motion, mobile portrait layout, and is linked from /loom/", () => {
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /@media \(max-width: 640px\)/);
  assert.match(loomPage, /href="\.\/window\/"/);
});

const night = Object.fromEntries(await Promise.all(["index.html", "window.js", "window.css"].map(async (f) => [f, await readFile(new URL(`../public/loom/window/${f}`, import.meta.url), "utf8")])));

test("the night shift shows who punched in, and says so when it can't tell", () => {
  assert.match(night["window.js"], /https:\/\/pointcast\.xyz\/api\/front-desk/);
  assert.match(night["window.js"], /%23officenoun-crew/);
  assert.match(night["window.js"], /nobody's in tonight\./);
  assert.match(night["window.js"], /front desk is unreachable/);
  assert.match(night["index.html"], /\.\.\/observatory\//);
  assert.match(night["index.html"], /not affiliated with Nouns DAO/);
});

test("the night shift treats names and notes as text, and stops moving if you ask it to", () => {
  assert.doesNotMatch(night["window.js"], /innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
  assert.match(night["window.css"], /prefers-reduced-motion/);
});
