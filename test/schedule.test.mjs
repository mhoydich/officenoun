import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import newest from "../live-lib/reel.js";
import reels from "../live-lib/reels/index.js";
import schedule from "../live-lib/schedule.js";
import { START, DAY, plan, shift } from "../live-lib/channel.js";
import { OPEN, when, onTrip, guide, nowPlaying } from "../live-lib/programme.js";
import { onRequest } from "../functions/live/s/[name].js";

const file = async (v, i) => new Uint8Array(await readFile(new URL(`../public/live/r${v}/${String(i).padStart(3, "0")}.ts`, import.meta.url)));
const pidOf = (b, o) => ((b[o + 1] & 31) << 8) | b[o + 2];
const pts = (b, want) => { const out = []; for (let o = 0; o < b.length; o += 188) { if (pidOf(b, o) !== want || !(b[o + 1] & 0x40)) continue; let p = o + 4; if ((b[o + 3] >> 4) & 2) p += 1 + b[p]; if (b[p + 7] >> 6) out.push(((b[p + 9] >> 1) & 7) * 2 ** 30 + ((b[p + 10] << 7) | (b[p + 11] >> 1)) * 2 ** 15 + ((b[p + 12] << 7) | (b[p + 13] >> 1))); } return out; };
const ccs = (b, want) => { const out = []; for (let o = 0; o < b.length; o += 188) if (pidOf(b, o) === want && (b[o + 3] >> 4) & 1) out.push(b[o + 3] & 15); return out; };
const trip = (date, hhmm) => Math.ceil((when(date, hhmm) - START) / 360);
const on = (date, hhmm, list) => onTrip(trip(date, hhmm), list, reels).reel.v;

/* one piece as the channel would send it */
async function sent(seq, list) {
  const t = onTrip(Math.floor(seq / 60), list, reels), p = plan(seq, t.reel);
  return shift(await file(t.reel.v, p.piece), p.ticks, 1, { cc: t.cc });
}
async function seamless(seq, list) {
  const end = await sent(seq - 1, list), begin = await sent(seq, list);
  for (const [pid, step] of [[256, 3000], [257, null]]) {
    const gap = pts(begin, pid)[0] - pts(end, pid).at(-1);
    if (step) assert.equal(gap, step); else assert.ok(gap > 0 && gap < 90000 * .4, "audio gap " + gap);
    assert.equal(ccs(begin, pid)[0], (ccs(end, pid).at(-1) + 1) % 16, "counter on " + pid);
  }
}

test("every reel's facts match its files, and all are cut alike", async () => {
  for (const reel of Object.values(reels)) {
    if (reel.v === OPEN) { assert.ok(Object.values(reel.cc).every((n) => n === 0)); assert.deepEqual([reel.T, reel.seg, reel.n], [360, 6, 60]); continue; } /* the morning show isn't a film. test/open-live.test.mjs has its own */
    const count = {};
    for (let i = 0; i < reel.n; i++) { const b = await file(reel.v, i); for (let o = 0; o < b.length; o += 188) if ((b[o + 3] >> 4) & 1) count[pidOf(b, o)] = (count[pidOf(b, o)] || 0) + 1; }
    assert.deepEqual(count, reel.cc, "reel " + reel.v); assert.deepEqual([reel.T, reel.seg, reel.n], [360, 6, 60]);
  }
  assert.equal(newest, reels[Math.max(...Object.keys(reels).map(Number).filter((n) => n !== OPEN))]);
});

test("the schedule as written is good", () => {
  for (const s of schedule) {
    assert.match(s.at, /^([01]\d|2[0-3]):[0-5]\d$/);
    assert.ok(reels[s.reel], "no reel " + s.reel);
    assert.ok(!(s.from && s.on), "choose one start date or one special date");
    if (s.on || s.from) assert.match(s.on || s.from, /^\d{4}-\d\d-\d\d$/);
  }
  assert.ok(schedule.some((s) => s.at === "00:00" && !s.on && !s.from));
});

test("a recurring slot leaves earlier days alone and yields to a special for just one day", () => {
  const list = [
    { at: "00:00", reel: 9 }, { at: "06:00", reel: 124, from: "2026-12-31" },
    { at: "20:00", reel: 9, from: "2026-12-31" }, { at: "13:00", reel: 5, on: "2027-01-01" },
  ];
  assert.equal(on("2026-12-30", "12:00", list), 9);
  assert.equal(on("2026-12-31", "06:00", list), 124);
  assert.equal(on("2027-01-01", "12:54", list), 124);
  assert.equal(on("2027-01-01", "20:00", list), 5);
  assert.equal(on("2027-01-02", "00:00", list), 9);
  assert.equal(on("2027-01-02", "06:00", list), 124);
});

test("the daily guide keeps daytime shows and art in separate hours through New Year and both Pacific clock changes", () => {
  const regular = schedule.filter((s) => !s.on);
  for (const date of ["2026-12-31", "2027-01-01", "2027-01-02", "2027-03-14", "2027-11-07"]) {
    const g = guide(when(date, "00:00"), regular, reels);
    assert.equal(g.length, 142, date);
    assert.equal(g[0].title, reels[9].title);
    const start = when(date, "06:00");
    for (let i = 0; i < 140; i++) {
      assert.equal(Date.parse(g[i + 1].at) / 1000, start + i * 360);
      assert.equal(g[i + 1].title, reels[[124, 125, 127][i % 3]].title); /* the list, the street, the roll call */
    }
    assert.equal(Date.parse(g.at(-1).at) / 1000, when(date, "20:00"));
    assert.equal(g.at(-1).title, reels[9].title);
  }
});

test("the picture, sound and counters continue across the first recurring day", async () => {
  const date = "2026-12-31", regular = schedule.filter((s) => !s.on);
  for (const [time, v] of [["05:54", 9], ["06:00", 124], ["06:06", 125], ["19:54", 125], ["20:00", 9]]) {
    assert.equal(on(date, time, regular), v, time);
    await seamless(trip(date, time) * 60, regular);
  }
});

test("one reel all day counts exactly as trips x one reel", () => {
  const t = onTrip(240 * 3 + 17, [{ at: "00:00", reel: 6 }], reels);
  for (const pid in t.cc) assert.equal(t.cc[pid], reels[6].cc[pid] * 17);
});

test("changing reels is invisible, both ways, late in a day of changes", async () => {
  const list = [{ at: "00:00", reel: 6 }, { at: "06:00", reel: 5 }, { at: "09:00", reel: 6 }, { at: "11:00", reel: 5 }];
  for (const h of ["06:00", "09:00", "11:00"]) { const k = trip("2026-12-23", h); assert.notEqual(onTrip(k - 1, list, reels).reel.v, onTrip(k, list, reels).reel.v); await seamless(k * 60, list); }
});

test("the closed-form count is the same as adding up every trip", () => {
  const list = [{ at: "00:00", reel: 6 }, { at: "06:05", reel: 5 }, { at: "22:00", reel: 6 }, { at: "02:00", reel: 5 }];
  const first = 240 * 5, sum = {};
  for (let k = first; k < first + 240; k++) { const t = onTrip(k, list, reels); assert.deepEqual(t.cc, k === first ? {} : sum, "trip " + k); for (const pid in t.reel.cc) sum[pid] = (sum[pid] || 0) + t.reel.cc[pid]; }
});

test("a dated line is for that day only, and a slot starts on a whole trip", () => {
  const list = [{ at: "00:00", reel: 6 }, { at: "18:05", reel: 5, on: "2026-12-24" }];
  assert.equal(on("2026-12-24", "18:00", list), 6); assert.equal(on("2026-12-24", "18:06", list), 5); assert.equal(on("2026-12-24", "23:54", list), 5);
  assert.equal(on("2026-12-25", "00:00", list), 6); assert.equal(on("2026-12-23", "19:00", list), 6); assert.equal(on("2026-12-25", "19:00", list), 6);
});

test("the slots keep Pacific time in winter and in summer", () => {
  assert.equal(new Date(when("2026-12-23", "06:00") * 1000).toISOString(), "2026-12-23T14:00:00.000Z");
  assert.equal(new Date(when("2027-07-01", "06:00") * 1000).toISOString(), "2027-07-01T13:00:00.000Z");
  const list = [{ at: "00:00", reel: 6 }, { at: "06:00", reel: 5 }];
  for (const date of ["2027-03-13", "2027-03-14", "2027-07-01", "2027-11-07", "2027-11-08"]) { assert.equal(on(date, "05:54", list), 6, date); assert.equal(on(date, "06:00", list), 5, date); }
});

test("adding or changing a future slot moves nothing already sent", () => {
  const before = [{ at: "00:00", reel: 6 }, { at: "06:00", reel: 5 }], now = trip("2026-12-23", "12:00");
  const afters = [[...before, { at: "15:00", reel: 6 }], [...before, { at: "20:00", reel: 6, on: "2026-12-23" }], [...before, { at: "08:00", reel: 6, on: "2026-12-24" }]];
  for (const after of afters) for (let k = trip("2026-12-23", "04:00"); k <= now; k++) assert.deepEqual(onTrip(k, after, reels), onTrip(k, before, reels));
});

test("the guide lists the next day, with repeats merged", () => {
  const list = [{ at: "00:00", reel: 6 }, { at: "03:00", reel: 6 }, { at: "06:00", reel: 5 }, { at: "09:00", reel: 5 }, { at: "18:00", reel: 6 }];
  const g = guide(when("2026-12-23", "07:00"), list, reels);
  assert.deepEqual(g.map((x) => x.local), ["6:00 am", "6:00 pm", "6:00 am"]);
  assert.equal(g[0].at, "2026-12-23T14:00:00.000Z"); assert.equal(g[2].at, "2026-12-24T14:00:00.000Z"); assert.equal(g[0].lang, "en"); assert.ok(g[0].title);
  assert.equal(guide(when("2026-12-23", "07:00"), [{ at: "00:00", reel: 6 }], reels).length, 1);
});

test("/live/now speaks for the reel that is on, and knows what follows it", () => {
  const list = [{ at: "00:00", reel: 6 }, { at: "06:00", reel: 5 }], n = nowPlaying(when("2026-12-23", "06:00") - 5, list, reels);
  assert.equal(n.v, 6); assert.equal(n.now.name, "good night"); assert.equal(n.next.name, reels[5].chapters[0].name); assert.equal(n.nextIn, 5);
  for (const key of ["v", "T", "chapters", "at", "now", "next", "nextIn", "title", "lang", "guide"]) assert.ok(key in n, key);
});

test("the piece function sends what the schedule says, and will not send the future", async () => {
  const kept = new Map(); globalThis.caches = { default: { match: async (k) => kept.get(k.url)?.clone(), put: async (k, r) => kept.set(k.url, r) } };
  const env = { ASSETS: { fetch: async (u) => new Response(await readFile(new URL("../public" + u.pathname, import.meta.url))) } };
  const real = Date.now; Date.now = () => (START + DAY + 3600) * 1000;
  try {
    const get = (seq) => onRequest({ request: new Request("https://x.test/live/s/" + seq + ".ts"), env, params: { name: seq + ".ts" }, waitUntil: () => {} });
    const seq = (DAY + 3600) / 6 - 1, res = await get(seq); assert.equal(res.status, 200);
    assert.deepEqual(new Uint8Array(await res.arrayBuffer()), await sent(seq, schedule));
    assert.equal((await get(seq + 1)).status, 404);
  } finally { Date.now = real; delete globalThis.caches; }
});

test("new year's eve: every place comes on at its own midnight, once, with the six minutes before it", async () => {
  const air = JSON.parse(await readFile(new URL("../renderer/y27/air.json", import.meta.url), "utf8")), here = (iso) => [iso.slice(0, 10), iso.slice(11, 16)];
  assert.equal(air.length, 38);
  for (const a of air) {
    const [date, at] = here(a.start); assert.equal(on(date, at, schedule), a.reel, a.place); if (a.reel === 44) continue;
    assert.equal(when(date, at) + (reels[a.reel].chapters[1]?.at || 0), Date.UTC(2027, 0, 1) / 1000 - a.offset * 3600, a.place + "'s midnight");
    const before = onTrip(trip(date, at) - 1, schedule, reels).reel.v; if (reels[a.reel].chapters.length === 1) assert.equal(before, 44, "before " + a.place); else assert.notEqual(before, 44, a.place + " brings its own");
  }
  const day = Array.from({ length: 480 }, (_, i) => onTrip(trip("2026-12-31", "00:00") + i, schedule, reels).reel.v);
  for (let n = 45; n <= 81; n++) assert.equal(day.filter((v) => v === n).length, 1, "reel " + n);
  assert.equal(day.filter((v) => v === 44).length, 34);
  assert.equal(on("2026-12-31", "01:48", schedule), 9); assert.equal(on("2027-01-01", "03:06", schedule), 9); assert.equal(on("2027-01-02", "02:00", schedule), 9); assert.equal(on("2027-01-02", "12:00", schedule), schedule.find((l) => l.from && l.at === "12:00").reel);
  /* the coin and other people's pictures still never share an hour */
  for (let h = 0; h < 48; h++) { const hour = day.slice(h * 10, h * 10 + 10); assert.ok(!(hour.includes(9) && (hour.includes(124) || hour.includes(125))), "hour " + h); }
});

test("new year's day is the couch and the roll call until two, and the coin's show waits till then", () => {
  const first = trip("2027-01-01", "06:00"), day = Array.from({ length: 140 }, (_, i) => onTrip(first + i, schedule, reels).reel.v);
  day.forEach((v, i) => assert.equal(v, i < 80 ? [128, 129, 127][i % 3] : [124, 128, 125, 129][(i - 80) % 4], "trip " + i));
  for (const date of ["2027-01-02", "2027-01-03"]) { assert.equal(on(date, "06:06", schedule), 130); assert.equal(on(date, "06:18", schedule), 131); assert.equal(on(date, "20:00", schedule), 9); }
  for (const v of [128, 129, 130, 131]) { const c = reels[v].chapters; assert.equal(c[0].at, 0); assert.ok(c.every((x, i) => !i || x.at > c[i - 1].at)); assert.ok(c.at(-1).at < 360); assert.ok(c.every((x) => x.name && x.line)); }
  assert.equal(reels[128].chapters.length + reels[129].chapters.length, 33); /* thirty films, two hellos and a goodnight */
  assert.equal(reels[130].chapters.length + reels[131].chapters.length, 35); /* the weekend: thirty-two films, two hellos and a seat */
});
