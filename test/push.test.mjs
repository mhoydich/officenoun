import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import reels from "../live-lib/window/reels-youtube.js";
import ours from "../live-lib/window/reels.js";
import schedule, { END } from "../live-lib/window/schedule.js";
import { START, at } from "../live-lib/channel.js";
import { when } from "../live-lib/programme.js";
import { DOOR, LEAD, PER, choose, cuts, fileName, isKey, list, push } from "../live-lib/push.js";
const unit = Object.values(reels)[0], file = (v, p) => new Uint8Array(readFileSync(new URL("../public/live/wy/" + v + "/" + String(p).padStart(3, "0") + ".ts", import.meta.url)));
const pid = (b, o) => ((b[o + 1] & 31) << 8) | b[o + 2];

/* a pretend youtube with a pretend clock */
function door(answers = () => 200) {
  const w = { clock: 0, sent: [], waits: 0 };
  w.args = { schedule, reels, load: async (v, p) => file(v, p), now: () => w.clock, sleep: async (ms) => { w.clock += ms / 1000; w.waits++; }, send: async (name, body) => { w.sent.push({ name, at: w.clock, body: typeof body === "string" ? body : body.slice() }); return answers(name, w.sent.length); } };
  return w;
}
test("every reel can be cut into eight, each starting with its tables and a keyframe, and none over five seconds", () => {
  for (const v of Object.keys(reels)) for (const p of [0, 5, 11]) {
    const b = file(v, p), c = cuts(b); assert.equal(c.length, PER, v + p); assert.equal(c.reduce((a, x) => a + x.lasts, 0), 30);
    for (const x of c) {
      assert.ok(x.lasts <= 4 && (x.to - x.from) % 188 === 0); assert.equal(pid(b, x.from), 0); assert.equal(pid(b, x.from + 188), 4096); const o = x.from + 376; assert.equal(pid(b, o), 256);
      assert.ok(b[o + 1] & 64 && b[o + 3] & 32 && b[o + 5] & 64, v + " doesn't start on a keyframe");
    }
    assert.equal(c.at(-1).to, b.length);
  }
});
test("youtube gets its own copy of every reel, the one with a link where the coin's address is", () => {
  assert.deepEqual(Object.keys(reels).sort(), Object.keys(ours).sort()); for (const k of Object.keys(ours)) { const { cc: a, ...x } = ours[k], { cc: b, ...y } = reels[k]; assert.deepEqual(y, x); assert.deepEqual([b[0], b[17], b[4096]], [a[0], a[17], a[4096]]); }
  const f = readFileSync(new URL("../functions/live/push.js", import.meta.url), "utf8"); assert.match(f, /window\/reels-youtube\.js/); assert.match(f, /"\/live\/wy\/" \+ v/); assert.doesNotMatch(f, /\/live\/w\/|8eR2JE/);
});
test("it's sent at the pace it's watched, twenty seconds early, each file and then the list with it on", async () => {
  const w = door(), n = at(when("2026-12-24", "16:48"), unit); w.clock = START + n * 30 - LEAD;
  const r = await push({ n, base: n, ...w.args }); assert.equal(r.ok, true); assert.equal(r.next, n + 1); assert.equal(r.from, 0); assert.equal(w.sent.length, 16);
  const v = w.sent.filter((s) => s.name.endsWith(".ts")), l = w.sent.filter((s) => s.name === "window.m3u8"); assert.equal(v.length, 8); assert.equal(new Set(v.map((s) => s.name)).size, 8);
  v.forEach((s, i) => assert.equal(s.at, START + n * 30 + i * 4 - LEAD)); assert.match(l[0].body, /MEDIA-SEQUENCE:0\n#EXTINF:4\.000,\nw\w+-0\.ts\n$/);
  assert.match(l[7].body, /MEDIA-SEQUENCE:5\n(#EXTINF:4\.000,\n\S+\n){2}#EXTINF:2\.000,\nw\w+-7\.ts\n$/); for (const s of l) assert.ok(s.body.includes("TARGETDURATION:4") && (s.body.match(/EXTINF/g).length <= 3));
});
test("a late start doesn't wait, a slow door gets one more knock, and a wrong key stops it at once", async () => {
  const n = at(when("2026-12-24", "18:00"), unit); let w = door(); w.clock = START + n * 30 + 25; assert.equal((await push({ n, base: n - 4, from: 32, ...w.args })).ok, true); assert.equal(w.sent[1].body.includes("MEDIA-SEQUENCE:32"), true);
  w = door((name, k) => (k === 1 ? 503 : 200)); w.clock = START + n * 30 - LEAD; let r = await push({ n, base: n, ...w.args }); assert.equal(r.ok, true); assert.equal(w.sent[0].name, w.sent[1].name);
  w = door(() => 401); w.clock = START + n * 30 - LEAD; r = await push({ n, base: n, ...w.args }); assert.equal(r.ok, false); assert.equal(w.sent.length, 2); assert.equal(r.next, undefined);
});
test("after a gap the list starts again from what was really sent", () => {
  assert.match(list(100, 80, 80), /MEDIA-SEQUENCE:80\n#EXTINF:4\.000,\n\S+-80\.ts\n$/); assert.match(list(100, 90, 80), /MEDIA-SEQUENCE:88\n/); assert.equal(fileName(100, 90), "w2s-90.ts");
});
test("it only sends what's on now", () => {
  const t = when("2026-12-24", "17:00"), due = at(t + LEAD, unit); assert.equal(choose(due + 1, t, unit), due + 1); assert.equal(choose(due - 40, t, unit), due); assert.equal(choose(undefined, t, unit), due); assert.equal(choose(due + 9, t, unit), due);
});
test("the key comes with whoever calls, and it's never kept, printed or put in an answer", () => {
  const f = readFileSync(new URL("../functions/live/push.js", import.meta.url), "utf8"); assert.doesNotMatch(f, /console\.|caches|put\(|env\.(?!ASSETS)/); const code = f.replace(/\/\*[\s\S]*?\*\//g, "").replace(/"[^"]*"/g, '""'); assert.equal((code.match(/\bkey\b/g) || []).length, 3, "the key turns up somewhere new");
  assert.ok(isKey("abcd-efgh-1234-5678-9xyz") && !isKey("short") && !isKey("a b".repeat(9)) && !isKey(null) && !isKey("x".repeat(15) + "/../")); assert.ok(DOOR.startsWith("https://a.upload.youtube.com/")); assert.match(f, /START \+ n \* unit\.seg >= END/); assert.equal(END, when("2026-12-26", "00:00"));
});
test("put back together, sunset plays straight through", { timeout: 60000 }, async (t) => {
  if (spawnSync("ffprobe", ["-version"]).status !== 0) return t.skip("no ffprobe here");
  const w = door(), n0 = at(when("2026-12-24", "16:47"), unit) + 1, dir = mkdtempSync(join(tmpdir(), "push-")); let from; w.clock = START + n0 * 30 - LEAD;
  for (let n = n0; n < n0 + 6; n++) from = (await push({ n, base: n0, from, ...w.args })).from; /* three minutes, across a change of reel */
  const all = w.sent.filter((s) => s.name.endsWith(".ts")); assert.equal(all.length, 48); for (const s of all) writeFileSync(join(dir, s.name), s.body);
  writeFileSync(join(dir, "all.m3u8"), "#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:4\n#EXT-X-MEDIA-SEQUENCE:0\n" + all.map((s, i) => "#EXTINF:" + (i % 8 === 7 ? "2" : "4") + ".000,\n" + s.name).join("\n") + "\n#EXT-X-ENDLIST\n");
  for (const [kind, step, most] of [["v:0", 1 / 30, 180 * 30], ["a:0", 1024 / 48000, 180 * 48000 / 1024]]) {
    const p = spawnSync("ffprobe", ["-v", "error", "-allowed_extensions", "ALL", "-select_streams", kind, "-show_entries", "packet=pts_time", "-of", "csv=p=0", join(dir, "all.m3u8")], { encoding: "utf8", maxBuffer: 5e7 });
    const x = p.stdout.trim().split("\n").map(parseFloat); assert.ok(Math.abs(x.length - most) <= 2, kind + " has " + x.length); let worst = 0; for (let i = 1; i < x.length; i++) worst = Math.max(worst, Math.abs(x[i] - x[i - 1] - step)); assert.ok(worst < 0.002, kind + " jumps by " + worst);
  }
});
