import {assertSourceRoute} from './generated-routes.mjs';
import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
const at = (p) => new URL("../public/" + p, import.meta.url), read = (p) => readFile(at(p), "utf8");

test("every floor leads somewhere and the coin is said plainly", async () => {
  const html = await read("upstairs/index.html"), floors = [...html.matchAll(/<li class="f(\w)"[^>]*><a href="([^"]+)">/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(floors.map((f) => f[0]), ["6", "5", "4", "3", "2", "1", "L"]);
  for (const [n, href] of floors) if (n !== "L") assert.match(href, /^https:\/\/(nounsmoney\.xyz|elsegundo\.xyz|pointcast\.xyz)\//);
  assert.match(html, /entitles you to nothing/); assert.match(html, /could lose all/); assert.match(html, /The office holds some/); assert.match(html, /no claim page for it, and we never message first/); assert.match(html, /8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu/);
  for (const m of html.matchAll(/href="\/([a-z0-9-]+)\/"/g)) assertSourceRoute("/" + m[1] + "/");
  for (const f of ["poster.png", "card.jpg", "upstairs.css", "upstairs.js"]) await access(at("upstairs/" + f));
});
