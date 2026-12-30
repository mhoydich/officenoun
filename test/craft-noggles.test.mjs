import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, statSync } from "node:fs";
import { Script } from "node:vm";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const exists = (p) => existsSync(new URL("../" + p, import.meta.url));
const sizeOf = (p) => statSync(new URL("../" + p, import.meta.url)).size;

test("Craftbox Noggles page carries all 24 Noggles stamps, 6 stages, and printable assets", () => {
  const html = read("public/stamps/noggles/index.html");
  assert.match(html, /Craftbox Noggles/);
  assert.match(html, /og:image" content="https:\/\/officenoun\.xyz\/stamps\/noggles\/card\.jpg"/);
  assert.doesNotMatch(html, /sackboy|sack-boy|sack-froggo|sack-noun/i);
  assert.doesNotMatch(html, /office-presence\.js|pointcast\.xyz\/visits\.js/);

  const match = html.match(/const CFG = (\{[\s\S]*?\});/);
  assert.ok(match, "embedded CFG object present");
  const cfg = JSON.parse(match[1]);

  assert.equal(cfg.stickers.length, 24);
  assert.equal(cfg.stages.length, 6);
  assert.equal(cfg.spriteUrl, "stickers.webp");
  assert.ok(exists("public/stamps/noggles/stickers.webp"));
  assert.ok(exists("public/stamps/noggles/card.jpg"));
  assert.ok(exists("public/stamps/noggles/sheet.jpg"));
  assert.ok(exists("public/stamps/noggles/kit.pdf"));
  assert.ok(sizeOf("public/stamps/noggles/kit.pdf") > 500_000);

  const ids = new Set(cfg.stickers.map((s) => s.id));
  assert.equal(ids.size, 24);
  for (const st of cfg.stages) {
    assert.ok(exists("public/stamps/noggles/" + st.src), `missing stage ${st.src}`);
    assert.ok(ids.has(st.switchTarget), `unknown switch target ${st.switchTarget}`);
    for (const item of st.starter) {
      assert.ok(ids.has(item.id), `unknown starter Noggles ${item.id}`);
    }
  }

  // Script parses cleanly as valid JS
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1);
  new Script(scripts[0][1]);
});

test("Craftbox Noggles is linked from the stamp pad, passport album, welcome desk, and search", () => {
  assert.match(read("public/stamps/index.html"), /\.\.\/stamps\/noggles\//);
  assert.match(read("public/stamps/passport/index.html"), /\.\.\/noggles\//);
  assert.match(read("public/welcome/index.html"), /\/stamps\/noggles\//);
  const search = JSON.parse(read("data/search.json"));
  assert.ok(search.pages["stamps/noggles/"]);
  assert.match(read("scripts/build.mjs"), /"stamps\/noggles"/);
});
