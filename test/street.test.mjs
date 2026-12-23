import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const read = (p) => readFile(new URL("../" + p, import.meta.url), "utf8");

test("the front page ends on the street, eight places, and the lights are on here", async () => {
  const html = await read("src/index.template.html"), nav = html.slice(html.indexOf('class="same-street"'), html.indexOf("</nav>", html.indexOf('class="same-street"'))), art = await read("public/street/street.svg");
  const ids = [...nav.matchAll(/street\.svg#([a-z]+)"/g)].map((m) => m[1]);
  assert.equal(ids.length, 8); assert.equal(new Set(ids).size, 8); for (const id of ids) assert.ok(art.includes(`<symbol id="${id}"`), id);
  assert.equal((nav.match(/ss-here/g) || []).length, 1); assert.match(nav, /ss-here"[^>]*><svg[^>]*><use href="[^"]*#officenoun"/);
  for (const m of nav.matchAll(/<li><a href="([^"]+)"/g)) assert.match(m[1], /^https:\/\/[^?#]+\/$/);
  assert.match(nav, /\{\{ASSET_PREFIX\}\}\/network\//); assert.doesNotMatch(art, /<script|javascript:|https?:\/\/(?!www\.w3\.org)/i);
});
