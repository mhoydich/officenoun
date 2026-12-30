import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, statSync } from "node:fs";
import { Script } from "node:vm";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const exists = (p) => existsSync(new URL("../" + p, import.meta.url));
const sizeOf = (p) => statSync(new URL("../" + p, import.meta.url)).size;

test("Squish Press 2.0 carries all 48 Taba & mochi squishies, dual sprites, audio-visual engine, and print assets", () => {
  const html = read("public/stamps/squishies/index.html");
  assert.match(html, /Squish Press/);
  assert.match(html, /og:image" content="https:\/\/officenoun\.xyz\/stamps\/squishies\/card\.jpg"/);
  assert.doesNotMatch(html, /noggles|sackboy|sack-boy/i);
  assert.doesNotMatch(html, /office-presence\.js|pointcast\.xyz\/visits\.js/);

  const match = html.match(/const CFG = (\{[\s\S]*?\});/);
  assert.ok(match, "embedded CFG object present");
  const cfg = JSON.parse(match[1]);

  assert.equal(cfg.squishies.length, 48);
  assert.deepEqual(cfg.spriteUrls, ["./squishies.webp", "./squishies-2.webp"]);
  assert.ok(exists("public/stamps/squishies/squishies.webp"));
  assert.ok(exists("public/stamps/squishies/squishies-2.webp"));
  assert.ok(exists("public/stamps/squishies/card.jpg"));
  assert.ok(exists("public/stamps/squishies/sheet.jpg"));
  assert.ok(exists("public/stamps/squishies/kit.pdf"));
  assert.ok(sizeOf("public/stamps/squishies/kit.pdf") > 500_000);

  const ids = new Set(cfg.squishies.map((s) => s.id));
  assert.equal(ids.size, 48);
  const cats = new Set(cfg.squishies.map((s) => s.category));
  assert.equal(cats.size, 8);

  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1);
  new Script(scripts[0][1]);
});

test("Squish Press is linked from the stamp pad, passport album, welcome desk, and search", () => {
  assert.match(read("public/stamps/index.html"), /\.\.\/stamps\/squishies\//);
  assert.match(read("public/stamps/passport/index.html"), /\.\.\/squishies\//);
  assert.match(read("public/welcome/index.html"), /\/stamps\/squishies\//);
  const search = JSON.parse(read("data/search.json"));
  assert.ok(search.pages["stamps/squishies/"]);
  assert.match(read("scripts/build.mjs"), /"stamps\/squishies"/);
});
