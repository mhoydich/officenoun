import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import reels from "../lib/reels.js";
import { N, SEG, START, T, at, onNow, plan, playlist, shift } from "../lib/walls.js";
import { LEAD, PER, cuts, isKey, list, minute, tidy } from "../lib/youtube.js";
const FILMS = process.env.FILMS || "public/film", have = existsSync(`${FILMS}/${reels[0].v}/000.ts`);
const get = (seq) => { const p = plan(seq, reels); return shift(new Uint8Array(readFileSync(`${FILMS}/${p.reel.v}/${String(p.piece).padStart(3, "0")}.ts`)), p.ticks, p.cc); };
const probe = (bufs, what) => { const d = mkdtempSync(tmpdir() + "/w-"); writeFileSync(d + "/x.ts", Buffer.concat(bufs)); return execFileSync("ffprobe", ["-v", "error", "-select_streams", what, "-show_entries", "packet=pts,flags", "-of", "csv=p=0", d + "/x.ts"], { maxBuffer: 1 << 28 }).toString().trim().split("\n").map((l) => l.split(",")); };
const joins = (bufs) => { const last = {}; let bad = 0; for (const b of bufs) for (let o = 0; o < b.length; o += 188) { const pid = ((b[o + 1] & 31) << 8) | b[o + 2], c = b[o + 3] & 15; if ((b[o + 3] >> 4) & 1) { if (pid in last && c !== (last[pid] + 1) % 16) bad++; last[pid] = c; } } return bad; };

test("the list always has ten pieces, one after the other", () => {
  const now = START + 5e5, l = playlist(now).split("\n"), seqs = l.filter((x) => x.startsWith("walls/")).map((x) => parseInt(x.slice(6)));
  assert.equal(seqs.length, 10); seqs.forEach((s, i) => i && assert.equal(s, seqs[i - 1] + 1)); assert.equal(seqs.at(-1), at(now)); assert.ok(l.includes("#EXT-X-MEDIA-SEQUENCE:" + seqs[0]));
});
test("the reels take turns and then start again", () => {
  const order = Array.from({ length: reels.length * 2 }, (_, i) => plan(i * N + 3, reels).reel.v); assert.deepEqual(order.slice(0, reels.length), reels.map((r) => r.v)); assert.deepEqual(order.slice(reels.length), order.slice(0, reels.length));
});
test("nothing jumps where one reel becomes the next, or where the show starts over", { skip: !have }, () => {
  for (const seq of [N * 40 - 1, N * reels.length * 7 - 1, N * 265] /* the last one is where a video clock runs out and starts again, after 26 and a half hours */) {
    const b = [get(seq), get(seq + 1), get(seq + 2)]; assert.equal(joins(b), 0);
    const v = probe(b, "v:0").map((x) => +x[0]), a = probe(b, "a:0").map((x) => +x[0]);
    v.forEach((p, i) => i && assert.equal((p - v[i - 1] + 2 ** 33) % 2 ** 33, 3000)); a.forEach((p, i) => i && assert.ok(Math.abs(((p - a[i - 1] + 2 ** 33) % 2 ** 33) - 1920) <= 1, "sound " + i + " " + (p - a[i - 1])));
    assert.equal(v.length, 2700);
  }
});
test("youtube gets every second of it once, in order, a minute early", { skip: !have }, async () => {
  const base = at(START + 900000), t0 = START + base * SEG - LEAD, sent = [], lists = []; let clock;
  for (let m = 0; m < 4; m++) {
    clock = t0 + m * 60 + [0, 7, 1, 0][m];
    const r = await minute(t0 + m * 60, { base, load: async (n) => get(n), now: () => clock, sleep: async (ms) => { clock += ms / 1000; }, send: async (f, b) => { clock += 0.1; f.endsWith(".ts") ? sent.push([f, b.slice(), clock]) : lists.push(b); return 200; } });
    assert.deepEqual(r.said, []);
  }
  assert.equal(sent.length, 4 * 2 * PER); sent.forEach(([f], i) => assert.ok(f.endsWith("-" + i + ".ts"), f));
  const all = sent.map((x) => x[1]); assert.equal(joins(all), 0);
  const v = probe(all, "v:0"); assert.equal(v.length, 240 * 30); v.forEach((p, i) => i && assert.equal((p[0] - v[i - 1][0] + 2 ** 33) % 2 ** 33, 3000));
  for (const b of all.slice(0, 20)) { const p = probe([b], "v:0"); assert.match(p[0][1], /K/); assert.equal(((b[1] & 31) << 8) | b[2], 0); }
  sent.forEach(([, , at], i) => { const due = START + base * SEG + Math.floor(i / PER) * SEG + (i % PER) * 4; assert.ok(due - at > 45 && due - at <= LEAD, "file " + i + " was " + (due - at) + " s early"); });
  lists.forEach((l, i) => { const n = l.split("\n").filter((x) => x.endsWith(".ts")); assert.ok(n.length >= 1 && n.length <= 3); assert.ok(n.at(-1).endsWith("-" + i + ".ts")); });
});
test("it stops for the minute if youtube says no, and carries on past a piece that won't load", async () => {
  const base = at(START + 900000), t = START + base * SEG - LEAD, still = { base, now: () => t, sleep: async () => {} }; let n = 0;
  const no = await minute(t, { ...still, load: async () => (have ? get(base) : null), send: async () => (n++, 401) }); if (have) { assert.equal(no.stopped, true); assert.equal(n, 2); }
  const gap = await minute(t, { ...still, load: async () => null, send: async () => 200 }); assert.equal(gap.said.length, 2);
});
test("the key is tidied, and nothing odd gets through", () => {
  assert.equal(tidy(" https://a.upload.youtube.com/http_upload_hls?cid=abcd-efgh-ijkl-mnop-qrst&copy=0&file= \n"), "abcd-efgh-ijkl-mnop-qrst"); assert.ok(isKey("abcd-efgh-ijkl-mnop-qrst")); assert.ok(!isKey("abc&cid=1")); assert.ok(!isKey(undefined));
});
test("what's on now matches the film", () => {
  const show = [0, 1].map((r) => Array.from({ length: 16 }, (_, k) => r * 100 + k)), z = START + T * 2 * 9;
  assert.equal(onNow(z + 3, show).now, null); assert.equal(onNow(z + 3, show).next, 0); assert.equal(onNow(z + 8.1, show).now, 0); assert.equal(onNow(z + 30.1, show).now, 1); assert.equal(onNow(z + 359, show).now, 15); assert.equal(onNow(z + 359, show).next, 100); assert.equal(onNow(z + T + 9, show).now, 100); assert.equal(onNow(z + 2 * T - 1, show).next, 0);
});
