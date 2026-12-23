import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const read = (p) => readFile(new URL("../public/" + p, import.meta.url), "utf8");

test("the watch page tunes to the channel and says what it is", async () => {
  const html = await read("live/index.html"), js = await read("live/live.js"), air = "https://live.officenoun.pages.dev/live/office.m3u8";
  assert.ok(html.includes(`<code>${air}</code>`)); assert.ok(js.includes('HOME = "https://live.officenoun.pages.dev/live/", AIR = HOME + "office.m3u8"')); assert.match(html, /finished show on a loop/); assert.match(html, /entitles you to nothing/); assert.match(html, /The office holds some/); assert.match(html, /we'll take you out/);
  assert.match(js, /Date\.UTC\(2026, 11, 22, 12\)/); assert.match(js, /fetch\(HOME \+ "now"\)/); assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|document\.write/); for (const id of ["title", "guide", "today", "day", "on", "next"]) assert.ok(html.includes(`id="${id}"`), id); assert.match(html, /belong to their artist/);
  assert.match(await read("live/hls-LICENSE.txt"), /Apache License/);
});
