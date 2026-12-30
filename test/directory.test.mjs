import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { check, isSolana, isTezos, renderDirectory } from "../scripts/directory.mjs";
import { copy } from "../public/directory/copy.js";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const data = JSON.parse(read("../data/directory.json"));
const template = read("../src/directory.template.html");
const html = renderDirectory(template, data);
const OFFICIAL = [
  "8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu", "As8u7KjSeu2SismVWfz5R9bKWmSim9qWSr9o5MxHitMB",
  "3W51GaYhGyKVNR5zZrHYRr2FWQedj82mz5fvTVpKVLzF", "DWcwrJcuFCdW3154P46gEi6RFnBUaxE5eYmeB5uGCbtc",
  "kBpnoiScwCiR8Bjk4GL5R9ydqH8PuAivwPXqdj5p1mf", "818bDpuFt2UJmh94r7LUyMAXF5hdygZDXCxMUYQQErW8",
  "E332qbgjF4ZJPu8ZqVNrRs4vjUS5jexkQMbSuVDUDjJp", "KT1QUWUbYFM7f47ZyUtXjxJVUv7GmeboUA6p"
];
const one = (extra) => ({ listings: [{ name: "a person", does: "mends chairs", since: "2026-12-24", ...extra }] });

test("the official addresses are these eight, in this order, and no others", () => {
  assert.deepEqual([...template.matchAll(/<code id="n-[\w-]+">([^<]+)<\/code>/g)].map((m) => m[1]), OFFICIAL);
  OFFICIAL.forEach((a) => assert.ok(a.startsWith("KT1") ? isTezos(a) : isSolana(a), a));
  assert.match(html, /if somebody gives you a different address for one of the coins below, it isn’t that coin\./);
  assert.equal(html.split("coins are memecoins. we made them, we hold some, they promise nothing.").length, 2);
});

test("the office's departments are listed, sorted, under their letters, and their pages exist", () => {
  check(data);
  const names = [...html.matchAll(/class="who"><b>(?:<a [^>]*>)?([^<]+)/g)].map((m) => m[1]);
  assert.deepEqual(names, data.listings.map((l) => l.name).sort((a, b) => a.localeCompare(b, "en")));
  for (const [, letter, list] of html.matchAll(/<h3 id="l-\w+">(\w)<\/h3><ul>([\s\S]*?)<\/ul>/g))
    for (const [, name] of list.matchAll(/<b>(?:<a [^>]*>)?([^<]+)/g)) assert.equal(name[0], letter);
  for (const [, id] of html.matchAll(/<nav class="thumbs"[^>]*>.*?<\/nav>/g).next().value[0].matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes(`id="${id}"`), id);
  for (const l of data.listings) {
    assert.ok(l.link.startsWith("https://officenoun.xyz/"), `${l.name}: only the office's own pages to start with`);
    const at = l.link.slice("https://officenoun.xyz/".length);
    // the front page and the receipts are made by the build
    if (at && at !== "receipts/") assert.ok(existsSync(new URL(`../public/${at}index.html`, import.meta.url)), at);
  }
});

test("a listing has to be a name, a line, and things that are what they say", () => {
  check(one({ link: "https://example.com/", solana: OFFICIAL[0], tezos: OFFICIAL[7] }));
  for (const bad of [
    { name: "" }, { name: "@somebody" }, { name: "two\nlines" }, { name: "turned\u202eround" }, { does: "one\nand two" }, { does: "x".repeat(81) },
    { link: "http://example.com/" }, { link: "javascript:alert(1)" }, { link: "https://a.example@b.example/" },
    { solana: "0x" + "a".repeat(40) }, { solana: "1".repeat(44) }, { solana: OFFICIAL[0].slice(0, 31) },
    { tezos: OFFICIAL[7].slice(0, -1) + "q" }, { tezos: "tz1" + "a".repeat(33) }, { tezos: OFFICIAL[0] },
    { since: "today" }, { phone: "555" }
  ]) assert.throws(() => check(one(bad)), /directory/, JSON.stringify(bad));
  assert.throws(() => check({ listings: [...one({}).listings, ...one({ name: "A Person" }).listings] }), /twice/);
});

test("what people write is printed as text, and their addresses can be copied", () => {
  const page = renderDirectory(template, one({ name: "a <b> & son", does: 'says "hello" <script>', solana: OFFICIAL[0] }));
  assert.ok(page.includes("a &lt;b&gt; &amp; son") && page.includes("says &quot;hello&quot; &lt;script&gt;"));
  assert.ok(page.includes(`<code id="l0-solana">${OFFICIAL[0]}</code>`) && page.includes('data-copy="l0-solana"'));
});

test("works without javascript, keeps to itself, and the form is a post on x", () => {
  assert.equal(html.match(/<script/g).length, 1);
  for (const b of html.match(/<button[^>]*>/g)) assert.match(b, / hidden>/);
  const link = html.match(/href="(https:\/\/x\.com\/intent\/post\?text=[^"]+)"/)[1];
  assert.equal(new URL(link).searchParams.get("text"), "@officenoun list me: [name], [what you do]");
  const css = read("../public/directory/directory.css");
  assert.doesNotMatch(css, /url\(\s*["']?https?:/);
  assert.match(css, /prefers-reduced-motion/);
  assert.doesNotMatch(html + css + read("../data/directory.json"), /\u2014|document\.cookie|googletagmanager/);
  assert.doesNotMatch(html.replace(/<!doctype html>/, "").replace(/<[^>]*>/g, " "), /[!#\p{Extended_Pictographic}]/u);
  for (const [, src] of html.matchAll(/src="(noun-[^"]+)"/g)) assert.ok(existsSync(new URL(`../public/directory/${src}`, import.meta.url)), src);
  assert.ok(statSync(new URL("../public/directory/card.jpg", import.meta.url)).size < 3e5);
  assert.match(read("../public/links/index.html"), /href="\.\.\/directory\/"/);
});

test("copy takes the address, or leaves it selected", async () => {
  let got = "", selected = null;
  const range = { selectNodeContents(n) { this.node = n; } };
  const node = { textContent: OFFICIAL[0], ownerDocument: { createRange: () => range, defaultView: { getSelection: () => ({ removeAllRanges() {}, addRange(r) { selected = r.node; } }) } } };
  assert.equal(await copy(node, { writeText: async (v) => { got = v; } }), "copied");
  assert.equal(got, OFFICIAL[0]);
  assert.equal(await copy(node, undefined), "selected");
  assert.equal(selected, node);
});
