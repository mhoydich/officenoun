import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { build } from "../scripts/noun-kits.mjs";
import { contrast, corner, kit } from "../public/kit/nouns/derive.js";

const here = name => new URL(`../public/kit/nouns/${name}`, import.meta.url);
const { files, kits, traits } = await build();
const page = await readFile(here("index.html"), "utf8"), parts = await readFile(here("noun-parts.css"), "utf8"), js = await readFile(here("page.js"), "utf8"), derive = await readFile(here("derive.js"), "utf8");
const mix = (a, b, n) => [0, 2, 4].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * n + parseInt(b.slice(i, i + 2), 16) * (1 - n)).toString(16).padStart(2, "0")).join("");

test("there are 250 kits, and the files on disk are the ones the script makes", async () => {
  assert.equal(kits.length, 250);
  assert.equal(new Set(kits.map(k => k.id)).size, 250);
  for (const [name, body] of Object.entries(files)) assert.ok(Buffer.from(body).equals(await readFile(here(name))), `${name} is out of date. run node scripts/noun-kits.mjs`);
});

test("every body and every pair of glasses gets worn, and the page says so", () => {
  const worn = part => new Set(kits.map(k => k.wears[part])), official = part => traits[part].map(x => x[0]).filter(n => !n.startsWith("office-"));
  assert.deepEqual([...worn("body")].sort(), official("body").sort());
  assert.deepEqual([...worn("glasses")].sort(), official("glasses").sort());
  assert.equal(official("head").length, 254);
  assert.match(page, /250 of the 254 official heads are here, with all 30 bodies and all 23 pairs of glasses/);
  assert.equal(worn("body").size, 30); assert.equal(worn("glasses").size, 23);
  const outfits = (traits.head.length - 4) * traits.body.length * traits.accessory.length * traits.glasses.length;
  assert.ok(outfits > 29.5e6 && outfits < 31.5e6, `${outfits} outfits. the page says about 30 million`);
});

test("everything with words on it can be read, in light and in dark", () => {
  const bad = [], ask = (k, m, what, a, b, min) => { const c = contrast(a, b); if (c < min) bad.push(`${k.id} ${m}: ${what} is ${c.toFixed(2)}, under ${min}`); };
  for (const k of kits) for (const m of ["light", "dark"]) {
    const t = k[m];
    for (const on of ["bg", "gray", "card"]) {
      ask(k, m, `ink on ${on}`, t.ink, t[on], 7);
      for (const c of ["muted", "link", "warm", "ok", "warn", "bad"]) ask(k, m, `${c} on ${on}`, t[c], t[on], 4.5);
      for (const c of ["soft", "edge"]) ask(k, m, `${c} on ${on}`, t[c], t[on], 3);
    }
    for (const c of ["main", "second", "third"]) ask(k, m, `words on ${c}`, t[`on-${c}`], t[c], 4.5);
    for (const c of ["ok", "warn", "bad"]) { ask(k, m, `words on the ${c} tag`, t.card, t[c], 4.5); ask(k, m, `ink on a ${c} note`, t.ink, mix(t[c], t.card, .12), 4.5); }
    for (const n of [.2, .3]) ask(k, m, `ink on a quiet button (${n})`, t.ink, mix(t.main, t.card, n), 4.5);
  }
  assert.deepEqual(bad, []);
});

test("the corners come off the head: a laptop's are square, an egg's aren't", () => {
  const head = Object.fromEntries(traits.head);
  assert.deepEqual(corner(head.laptop), [0, 0, 0, 0, 0, 0]);
  assert.deepEqual(corner(head.egg), [4, 3, 2, 1, 1, 0]);
  for (const k of kits) { assert.equal(k.corner.length, 6); k.corner.forEach((v, i) => { assert.ok(v >= 0 && v <= 6, k.id); if (i) assert.ok(v <= k.corner[i - 1], `${k.id} goes back in`); }); }
});

test("a kit is the same however often you make it, and any outfit makes one", () => {
  const part = p => traits[p];
  for (let i = 0; i < 400; i++) {
    const wear = { head: part("head")[i * 7 % part("head").length][1], body: part("body")[i * 5 % part("body").length][1], accessory: part("accessory")[i * 11 % part("accessory").length][1], glasses: part("glasses")[i * 3 % part("glasses").length][1] };
    const k = kit(wear, traits.palette); assert.deepEqual(k, kit(wear, traits.palette));
    for (const m of [k.light, k.dark]) { for (const v of Object.values(m)) assert.match(v, /^[0-9a-f]{6}$/); for (const c of ["main", "second", "third"]) assert.ok(contrast(m[`on-${c}`], m[c]) >= 4.5); assert.ok(contrast(m.ink, m.bg) >= 7); }
  }
});

test("the stylesheets only touch .ou, and need nothing from anywhere else", () => {
  const rules = parts.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})+\s*\}/g, "").replace(/@media[^{]+\{/g, "").split("}").map(b => b.split("{")[0].trim()).filter(Boolean);
  for (const r of rules) assert.match(r, /^\.ou\b/, r);
  assert.doesNotMatch(parts, /url\(|@import|https?:\/\/(?!officenoun\.xyz)/);
  for (const [name, body] of Object.entries(files)) if (name.endsWith(".css")) { assert.doesNotMatch(body.replace(/\/\*[\s\S]*?\*\//, ""), /https?:/); assert.ok(body.length < 3600, `${name} is ${body.length}`); }
  assert.doesNotMatch(derive, /fetch\(|document|window|localStorage/);
});

test("the page shows twenty parts, says it's CC0, and doesn't mention a coin", () => {
  for (let n = 1; n <= 20; n++) assert.match(page, new RegExp(`class="no">${n} · `));
  assert.match(page, /CC0/); assert.match(page, /aren't affiliated with Nouns DAO/);
  assert.doesNotMatch(page + js, /\$OFFICE|solana|pump\.fun|ticker/i);
  assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML/);
  const listed = page.match(/var ids = "([^"]+)"/)[1].split(" ");
  assert.deepEqual(listed, kits.map(k => k.id), "the list at the top of the page is out of date");
});
