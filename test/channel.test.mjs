import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import reel from "../live-lib/reel.js";
import r6 from "../live-lib/reels/r6.js";
import { START, DAY, WINDOW, at, plan, playlist, onNow, shift } from "../live-lib/channel.js";
const piece = async (i) => new Uint8Array(await readFile(new URL(`../public/live/r${reel.v}/${String(i).padStart(3, "0")}.ts`, import.meta.url)));
const pts = (b, want) => { const out = []; for (let o = 0; o < b.length; o += 188) { const pid = ((b[o + 1] & 31) << 8) | b[o + 2]; if (pid !== want || !(b[o + 1] & 0x40)) continue; let p = o + 4; if ((b[o + 3] >> 4) & 2) p += 1 + b[p]; if (b[p + 7] >> 6) out.push(((b[p + 9] >> 1) & 7) * 2 ** 30 + ((b[p + 10] << 7) | (b[p + 11] >> 1)) * 2 ** 15 + ((b[p + 12] << 7) | (b[p + 13] >> 1))); } return out; };
const ccs = (b, want) => { const out = []; for (let o = 0; o < b.length; o += 188) if ((((b[o + 1] & 31) << 8) | b[o + 2]) === want && (b[o + 3] >> 4) & 1) out.push(b[o + 3] & 15); return out; };

test("the playlist is live: ten finished pieces, moving forward, never one from the future", () => {
  const now = START + 40000.5, p = playlist(now, reel); assert.equal((p.match(/#EXTINF/g) || []).length, WINDOW); assert.ok(!/ENDLIST/.test(p));
  const names = [...p.matchAll(/s\/(\d+)\.ts/g)].map((m) => Number(m[1])); assert.equal(names.at(-1), Math.floor(40000.5 / 6) - 1); assert.ok((names.at(-1) + 1) * 6 <= 40000.5);
  assert.match(playlist(now + 6, reel), new RegExp("MEDIA-SEQUENCE:" + (names[0] + 1) + "\n")); assert.equal(DAY % reel.T, 0);
});

test("the seam between one trip and the next is invisible", async () => {
  const end = await piece(59), begin = await piece(0), a = plan(60 * 7 + 59, reel), b = plan(60 * 8, reel); shift(end, a.ticks, a.trip, reel); shift(begin, b.ticks, b.trip, reel);
  for (const [pid, step] of [[256, 3000], [257, null]]) { const x = pts(end, pid), y = pts(begin, pid), gap = Math.min(...y) - Math.max(...x); /* in the order they are shown, which isn't always the order they are sent */ if (step) assert.equal(gap, step); else assert.ok(gap > 0 && gap < 90000 * .4, "audio gap " + gap); assert.equal(ccs(begin, pid)[0], (ccs(end, pid).at(-1) + 1) % 16); }
});

test("a new office day starts clean at 4 am Pacific, and the day's last timestamps still fit", () => {
  const first = DAY / reel.seg, p = playlist(START + DAY + 30.1, reel); assert.ok(plan(first, reel).first); assert.equal(plan(first, reel).ticks, 0); assert.match(p, /#EXT-X-DISCONTINUITY\n#EXT-X-PROGRAM-DATE-TIME:2026-12-23T12:00:00.000Z/); assert.ok(plan(first - 1, reel).ticks + 400 * 90000 < 2 ** 33);
  assert.equal(new Date(START * 1000).toISOString(), "2026-12-22T12:00:00.000Z"); assert.equal(at(START + 12, reel), 2);
});

test("the guide knows what is on", () => { assert.equal(onNow(START + 360 * 5 + 100, r6).now.name, "the label"); assert.equal(onNow(START + 359, r6).next.name, "the holiday special"); assert.equal(Math.round(onNow(START + 359, r6).nextIn), 1); });
