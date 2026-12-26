import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const read = (p) => readFile(new URL("../public/" + p, import.meta.url), "utf8");

test("watch-page editorial disclosures, channel address and safe DOM contract", async () => {
  const html = await read("live/index.html"), js = await read("live/live.js"), air = "https://live.officenoun.pages.dev/live/office.m3u8";
  assert.ok(html.includes(`<code>${air}</code>`)); assert.match(html, /finished show on a loop/); assert.match(html, /entitles you to nothing/); assert.match(html, /The office holds some/); assert.match(html, /we'll take you out/);
  assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|document\.write/); for (const id of ["title", "guide", "today", "day", "on", "next"]) assert.ok(html.includes(`id="${id}"`), id); assert.match(html, /belong to their artist/);
  assert.match(await read("live/hls-LICENSE.txt"), /Apache License/);
});
