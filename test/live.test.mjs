import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const read = (p) => readFile(new URL("../public/" + p, import.meta.url), "utf8");

test("the watch page tunes to the channel and says what it is", async () => {
  const html = await read("live/index.html"), js = await read("live/live.js"), air = "https://live.officenoun.pages.dev/live/office.m3u8";
  assert.ok(html.includes(`<code>${air}</code>`)); assert.ok(js.includes(air)); assert.match(html, /finished show on a loop/); assert.match(html, /entitles you to nothing/); assert.match(html, /The office holds some/); assert.match(html, /we'll take you out/);
  assert.match(js, /Date\.UTC\(2026, 11, 22, 12\)/); const at = [...js.matchAll(/\[(\d+), "(?:the |upstairs|after)/g)].map((m) => Number(m[1])); assert.deepEqual(at, [0, 24, 96, 144, 228, 288, 324]);
  assert.match(await read("live/hls-LICENSE.txt"), /Apache License/);
});
