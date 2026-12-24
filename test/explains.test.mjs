import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { check, renderExplains } from "../scripts/explains.mjs";
import { plain } from "../public/explains/explains.js";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const data = JSON.parse(read("../data/explains.json"));
const template = read("../src/explains.template.html");
const html = renderExplains(template, data);
const size = (file) => statSync(new URL(`../public/explains/${file}`, import.meta.url)).size;
const ADDRESS = /[1-9A-HJ-NP-Za-km-z]{32,}|0x[0-9a-fA-F]{40}/;

test("every sheet has its files, its anchor, its question and its words", () => {
  for (const s of check(data)) {
    for (const file of s.parts ? s.parts.map((_, i) => `${s.slug}-${i + 1}`) : [s.slug]) {
      assert.ok(size(`${file}.webp`) < 6e5 && size(`${file}-s.webp`) < 2e5, file);
      assert.ok(html.includes(`href="${file}.webp"`) && html.includes(`src="${file}-s.webp"`), file);
    }
    assert.equal(html.split(`id="${s.slug}"`).length, 2, s.slug);
    assert.ok(html.includes(`<a href="#${s.slug}">`), `${s.slug} is in the how do i list`);
  }
  assert.equal(data.sheets.find((s) => s.slug === "bubble-map").parts.length, 10);
});

test("the words are two to five sentences, with no em dash and no coin address", () => {
  const sentences = (t) => t.split(/(?<=[.?!])\s+/).length;
  for (const s of data.sheets) {
    assert.ok(sentences(s.text) >= 2 && sentences(s.text) <= 5, `${s.slug}: ${sentences(s.text)}`);
    for (const words of [s.title, s.ask, s.text, ...(s.parts ?? [])]) assert.doesNotMatch(words, new RegExp(`\u2014|${ADDRESS.source}`), s.slug);
  }
  assert.doesNotMatch(html, new RegExp(`\u2014|${ADDRESS.source}`));
  assert.match(html, /we made a coin, we use it as the example, we hold some, it promises nothing, and none of this is advice\./);
});

test("another sheet is one more entry", () => {
  const more = { sheets: [...data.sheets, { slug: "new-one", no: 99, title: "a <new> one", ask: "what’s new?", text: "One. Two." }] };
  const page = renderExplains(template, more);
  assert.ok(page.includes('id="new-one"') && page.includes("a &lt;new&gt; one") && page.includes('<a href="#new-one">'));
  assert.throws(() => check({ sheets: [...data.sheets, data.sheets[0]] }), /explains/);
});

test("the pages that should point here do, and the card is there", () => {
  for (const p of ["links", "phantom", "wallet"]) assert.match(read(`../public/${p}/index.html`), /href="\.\.\/explains\/"/);
  assert.ok(size("card.jpg") < 3e5);
});

test("an ordinary click opens big, others are left to the browser", () => {
  assert.ok(plain({ button: 0 }));
  for (const e of [{ button: 1 }, { button: 0, metaKey: true }, { button: 0, ctrlKey: true }]) assert.ok(!plain(e));
});
