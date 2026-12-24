import { execFileSync } from "node:child_process";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const y = await readFile(new URL("../.github/workflows/youtube.yml", import.meta.url), "utf8");

test("the stream key comes out of the repo's secrets, goes to our own server and is never printed", () => {
  assert.equal((y.match(/secrets\./g) || []).length, 1); assert.match(y, /KEY: \$\{\{ secrets\.YOUTUBE_LIVE_KEY \}\}/);
  const uses = y.split("\n").filter((l) => /\$KEY\b/.test(l)); assert.equal(uses.length, 3); assert.match(uses[0], /-n "\$KEY"/); assert.match(uses[1], /^\s*KEY=\$\(tr -d .+ \| sed -E .+\)$/); assert.match(uses[2], /-H "x-live-key: \$KEY" "https:\/\/live\.officenoun\.pages\.dev\/live\/push\?/);
  assert.doesNotMatch(y, /set -x|echo "?\$KEY|printenv|\benv$/m); assert.doesNotMatch(y, /pull_request|schedule:|on: push/);
});
test("the key on its own and the whole address with the key in it come to the same thing", () => {
  const line = y.split("\n").find((l) => /^\s*KEY=\$\(tr/.test(l)).trim(), key = "abcd-efgh-ijkl-mnop-qrst";
  for (const pasted of [key, ` ${key}\n`, `https://a.upload.youtube.com/http_upload_hls?cid=${key}&copy=0&file=`, `https://a.upload.youtube.com/http_upload_hls?copy=0&cid=${key}`]) assert.equal(execFileSync("bash", ["-c", `${line}; printf %s "$KEY"`], { env: { ...process.env, KEY: pasted } }).toString(), key);
});
test("what's typed in is checked before it's used, and only one of these runs at a time", () => {
  assert.match(y, /"\$MINUTES" =~ \^\[0-9\]\{1,3\}\$/); assert.match(y, /"\$BASE" =~ \^\[0-9\]\{0,9\}\$/); assert.match(y, /group: youtube\n\s+cancel-in-progress: false/); assert.doesNotMatch(y.split("run: |")[1], /\$\{\{/);
});
test("twitch gets the copy with no coin address on it, and nobody gets to read the key", async () => {
  const w = await readFile(new URL("../.github/workflows/twitch.yml", import.meta.url), "utf8"); assert.match(w, /live\/plain\.m3u8/); assert.doesNotMatch(w, /window\.m3u8/); assert.match(w, /secrets\.TWITCH_STREAM_KEY/); assert.match(w, /group: twitch\n\s+cancel-in-progress: false/);
  assert.doesNotMatch(w, /echo[^\n]*\$KEY|set -x/); assert.match(w, /sed -u "s#\$KEY#\(the key\)#g"/); assert.match(w, /-c copy/); assert.doesNotMatch(w, /schedule:|push:/);
});
