import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
const page = readFileSync(new URL("../public/moon/index.html", import.meta.url), "utf8");

test("the moon has 85 pieces and says who they are for", () => {
  assert.match(page, /ours has room for 85/);
  assert.match(page, /cum = \[0, 1, 8, 21, 39, 61, 85\]/);
  assert.match(page, /no coin, no wallet, no sign-up/);
});
test("the coin is explained plainly and nothing is promised", () => {
  assert.match(page, /the office made it, holds some, and has been trading it in tiny amounts/);
  assert.match(page, /it promises nothing/);
  assert.doesNotMatch(page, /guaranteed|to the moon|100x|don.t miss/i);
});
test("the posts sit beside the page, so either desk can attach them", () => {
  for (const f of ["moon-1-room-for-85.jpg", "moon-2-film.mp4", "moon-3-right-now.jpg"]) assert.ok(statSync(new URL("../public/moon/posts/" + f, import.meta.url)).size > 1000);
});
test("the full moon is the one the almanac has", () => assert.match(page, /Date\.UTC\(2026,11,24,1,28\)/));
