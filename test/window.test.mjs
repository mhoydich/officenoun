import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import reels from "../live-lib/window/reels.js";
import schedule, { END } from "../live-lib/window/schedule.js";
import { START, at, plan, playlist, shift } from "../live-lib/channel.js";
import { onTrip, when } from "../live-lib/programme.js";
const unit = Object.values(reels)[0], on = (date, t) => onTrip(Math.floor((when(date, t) - START) / unit.T), schedule, reels).reel.v;
test("everything on the window's timetable exists, twelve pieces each, small enough to host", () => {
  for (const v of new Set(schedule.map((s) => s.reel))) {
    assert.ok(reels[v], v + " is on the timetable and hasn't been made"); const dir = new URL("../public/live/w/" + v + "/", import.meta.url), f = readdirSync(dir); assert.equal(f.length, 12, v);
    for (const x of f) assert.ok(statSync(new URL(x, dir)).size < 25_000_000, v + "/" + x);
  }
});
test("what's on the card on the wall is when it happens", () => {
  const [th, fr] = ["2026-12-24", "2026-12-25"];
  for (const [d, t, v] of [[th, "16:49", "set2"], [th, "17:12", "cows"], [th, "20:00", "carolA"], [th, "23:53", "sleigh"], [fr, "00:00", "midnight"], [fr, "08:30", "box"], [fr, "12:00", "water"], [fr, "16:50", "set2"], [fr, "17:12", "cows"], [fr, "23:54", "off"]]) assert.equal(on(d, t), v, d + " " + t);
  assert.equal(when("2026-12-26", "00:00"), END);
});
test("one reel runs into the next: no jump in the clock or the counters", () => {
  const t0 = Math.floor((when("2026-12-24", "16:36") - START) / unit.T); let end = {}, cc = {};
  for (let trip = t0; trip < t0 + 5; trip++) for (const piece of [0, 11]) {
    const seq = trip * unit.n + piece, o = onTrip(trip, schedule, reels), p = plan(seq, unit), b = shift(new Uint8Array(readFileSync(new URL("../public/live/w/" + o.reel.v + "/" + String(p.piece).padStart(3, "0") + ".ts", import.meta.url))), p.ticks, 1, { cc: o.cc }), seen = {}, pts = {};
    for (let i = 0; i < b.length; i += 188) {
      const pid = ((b[i + 1] & 31) << 8) | b[i + 2]; if (!((b[i + 3] >> 4) & 1)) continue; const c = b[i + 3] & 15; if (!(pid in seen) && piece === 0 && pid in cc) assert.equal(c, (cc[pid] + 1) & 15, o.reel.v + " counter " + pid); seen[pid] = c;
      let q = i + 4; if ((b[i + 3] >> 4) & 2) q += 1 + b[q]; if (b[i + 1] & 64 && pid > 31 && b[q + 2] === 1 && b[q + 7] >> 6) { const v = ((b[q + 9] >> 1) & 7) * 2 ** 30 + ((b[q + 10] << 7) | (b[q + 11] >> 1)) * 2 ** 15 + ((b[q + 12] << 7) | (b[q + 13] >> 1)); pts[pid] ??= [v, v]; pts[pid][1] = Math.max(pts[pid][1], v); if (v < pts[pid][0]) pts[pid][0] = v; }
    }
    if (piece === 0) for (const pid in pts) if (end[pid]) { const gap = (pts[pid][0] - end[pid]) / 90; assert.ok(gap > 0 && gap < 140, o.reel.v + " stream " + pid + " gap " + gap + " ms"); }
    if (piece === 11) { cc = seen; end = Object.fromEntries(Object.entries(pts).map(([k, v]) => [k, v[1]])); }
  }
});
test("the list runs a little ahead, so a player that starts three back sees the real time", () => {
  const now = when("2026-12-24", "17:12") + 7, text = playlist(now + 105, unit), first = Number(/SEQUENCE:(\d+)/.exec(text)[1]), start = START + (first + 10 - 3) * 30;
  assert.ok(Math.abs(start - now) <= 30, String(start - now)); assert.match(text, /TARGETDURATION:30/);
});
test("nothing from the desks, the lamps or the sky is on a channel with a coin address on it", () => {
  const src = ["shows.py", "art.py", "song.py"].map((f) => readFileSync(new URL("../renderer/window/" + f, import.meta.url), "utf8")).join("\n"); for (const w of ["/desks", "/lamp", "/sky", "billion", "leave a lamp", "buy ", "moon"]) assert.ok(!src.toLowerCase().includes(w), w);
});
