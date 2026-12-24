import test from "node:test";
import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
const read = (p) => readFile(new URL("../public/" + p, import.meta.url), "utf8"), here = (p) => access(new URL(p, import.meta.url)).then(() => true, () => false);

test("the link tree: twenty-four on the tree, the same twenty-four in the list, and every one is a real page", async () => {
  const html = await read("tree/index.html"), [top, list] = [html.slice(0, html.indexOf('class="under"')), html.slice(html.indexOf('class="list"'))];
  const on = [...top.matchAll(/<a href="\/([\w-]+)\/" data-i="\d+" aria-label="([^"]+)"/g)].map((m) => m[1]), under = [...list.matchAll(/<li><a href="\/([\w-]+)\/">/g)].map((m) => m[1]);
  assert.equal(on.length, 24); assert.deepEqual([...on].sort(), [...under].sort()); assert.equal(new Set(on).size, 24);
  for (const p of on) assert.ok(await here(`../public/${p}/index.html`) || await here(`../src/${p}.template.html`), p + " isn't a page");
});
test("the frog's films say how they're made, and go to the shelf they're on", async () => {
  const html = await read("tree/index.html"), films = [...html.matchAll(/href="https:\/\/pointcast\.xyz\/pray\/films\/#f-[\w-]+"><img src="([\w-]+\.webp)" alt=""/g)]; assert.equal(films.length, 5);
  for (const [, f] of films) assert.ok(await here("../public/tree/" + f), f); assert.match(html, /with AI and code/); assert.match(html, /He isn't a doctor/);
});
test("there's no coin on the tree, and nothing on it asks for anything", async () => {
  const html = await read("tree/index.html"), js = await read("tree/tree.js"); assert.doesNotMatch(html, /[1-9A-HJ-NP-Za-km-z]{43,44}(?![\w+/=])|\bbuy\b|\$[A-Z]{3,}/); assert.match(html, /not affiliated with Nouns DAO/);
  assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|localStorage|cookie|fetch\(/); assert.match(await read("links/index.html"), /href="\.\.\/tree\/"/);
});
