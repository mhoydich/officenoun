import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const y = await readFile(new URL("../.github/workflows/youtube.yml", import.meta.url), "utf8");

test("the stream key comes out of the repo's secrets, goes to our own server and is never printed", () => {
  assert.equal((y.match(/secrets\./g) || []).length, 1); assert.match(y, /KEY: \$\{\{ secrets\.YOUTUBE_LIVE_KEY \}\}/);
  const uses = y.split("\n").filter((l) => /\$KEY\b/.test(l)); assert.equal(uses.length, 2); assert.match(uses[0], /-n "\$KEY"/); assert.match(uses[1], /-H "x-live-key: \$KEY" "https:\/\/live\.officenoun\.pages\.dev\/live\/push\?/);
  assert.doesNotMatch(y, /set -x|echo "?\$KEY|printenv|\benv$/m); assert.doesNotMatch(y, /pull_request|schedule:|on: push/);
});
test("what's typed in is checked before it's used, and only one of these runs at a time", () => {
  assert.match(y, /"\$MINUTES" =~ \^\[0-9\]\{1,3\}\$/); assert.match(y, /"\$BASE" =~ \^\[0-9\]\{0,9\}\$/); assert.match(y, /group: youtube\n\s+cancel-in-progress: false/); assert.doesNotMatch(y.split("run: |")[1], /\$\{\{/);
});
