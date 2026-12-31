import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { START, at, plan } from "../live-lib/channel.js";
import { letters } from "../live-lib/floor/paint.js";
import { schedule as floor } from "../live-lib/floor.js";
import { BOX, SAME, piece as cut } from "../live-lib/open/film.js";
import { OFF } from "../live-lib/open/hours.js";
import { JOBS } from "../live-lib/open/jobs.js";
import { FILMS } from "../live-lib/open/race.js";
import { ROUND, WORK, before, field, into, live, pad, raceAt, round, show } from "../live-lib/open/live.js";
import { FIRST, FRAME, PICTURE, PIECE, frames, from, wrap } from "../live-lib/open/ts.js";
import { OPEN, guide, nowPlaying, onTrip, when } from "../live-lib/programme.js";
import reels from "../live-lib/reels/index.js";
import schedule from "../live-lib/schedule.js";

const file = (p) => new Uint8Array(readFileSync(new URL("../public/live/" + p, import.meta.url))), glyphs = file("r124/glyphs.bin"), L = letters(glyphs.buffer.slice(glyphs.byteOffset, glyphs.byteOffset + glyphs.length));
const NINE = when("2027-01-04", "09:00"), on = (date, t) => onTrip(Math.floor((when(date, t) - START) / 360), schedule, reels), trip = (secs) => plan(at(secs, { seg: 6 }), { seg: 6, n: 60, T: 360 }).piece;
/* what's in a finished piece: how many packets each stream has, whether the counters run on, and when each picture and bit of sound is */
function look(b) {
  const n = {}, times = { 256: [], 257: [] }; let last = {}; assert.equal(b.length % 188, 0);
  for (let o = 0; o < b.length; o += 188) {
    assert.equal(b[o], 0x47); const pid = ((b[o + 1] & 31) << 8) | b[o + 2], c = b[o + 3] & 15; assert.equal(c, ((last[pid] ?? -1) + 1) & 15, `${pid} skipped at ${o}`); last[pid] = c; n[pid] = (n[pid] || 0) + 1;
    if (b[o + 1] & 0x40 && times[pid]) { const p = o + 4 + (b[o + 3] & 32 ? 1 + b[o + 4] : 0); assert.deepEqual([...b.subarray(p, p + 3)], [0, 0, 1]); times[pid].push(((b[p + 9] >> 1) & 7) * 2 ** 30 + ((b[p + 10] << 7) | (b[p + 11] >> 1)) * 2 ** 15 + ((b[p + 12] << 7) | (b[p + 13] >> 1))); }
  }
  return { n, times };
}
const N = (min, name, kind, body) => ({ id: "m_" + min + name, seq: min * 10, at: new Date((NINE + min * 60) * 1000).toISOString(), from: { name, kind }, body, parent: null, via: null, hidden: false });
const ROOM = [N(0, "ana", "human", "in inbox"), N(1, "clerk", "agent", "!in admin"), N(2, "sam", "human", "!in my tax return"), N(26, "mo", "human", "in a song")];

test("a piece comes out even, whatever's in it, so the counters are back where they started", () => {
  const some = (n, s) => { const b = new Uint8Array(n); b[0] = s; return b; }, bit = (n) => { const b = new Uint8Array(n); b[0] = 0xff; b[1] = 0xf1; b[3] = 0x80 | (n >> 11); b[4] = (n >> 3) & 255; b[5] = ((n & 7) << 5) | 31; b[6] = 0xfc; return b; };
  for (const [p, size, quiet] of [[0, 900, 260], [7, 21, 9], [59, 40000, 700], [33, 183, 13]]) {
    const pictures = Array.from({ length: 180 }, (_, i) => [some(6, i), some(size + ((i * 37) % 90), i)]), sound = Array.from({ length: from(p + 1) - from(p) }, (_, i) => bit(quiet + (i % 7))), out = wrap(pictures, sound, p), { n, times } = look(out);
    for (const pid of [0, 4096, 256, 257]) assert.equal(n[pid] % 16, 0, `${pid} in ${p}`); assert.deepEqual(Object.keys(n).map(Number).sort((a, b) => a - b), [0, 256, 257, 4096]);
    assert.deepEqual(times[256], Array.from({ length: 180 }, (_, i) => FIRST + p * PIECE + i * PICTURE)); assert.equal(times[257][0], FIRST + from(p) * FRAME); assert.ok(times[257].every((t) => (t - FIRST) % FRAME === 0 && t < FIRST + (p + 1) * PIECE));
  }
  assert.equal(from(60), 16875, "six minutes is a whole number of bits of sound");
});

test("every bit of the sound's there, and there's the right amount in each piece", () => {
  for (let i = 0; i < 300; i += 1) assert.equal(frames(file(`open/s-${pad(i)}.aac`)).length, from(i + 1) - from(i), "piece " + i);
});

test("the film's whole: two hundred and fifty pieces, each with its box to write in twice", () => {
  const list = [{ seat: 1, name: "ana", job: "inbox", staff: false, done: false }];
  for (const k of [0, 1, 77, 162, 249]) { const { n, times } = look(show({ L, film: file(`open/r-${pad(k)}.bin`), sound: file(`open/s-${pad(k)}.aac`), list }, NINE + k * 6, trip(NINE + k * 6))); assert.equal(times[256].length, 180); assert.ok(n[256] > 1500, "the desks are in it"); }
  assert.throws(() => file("open/r-250.bin")); assert.deepEqual([BOX.n * 16, BOX.rows * 16], [640, 336]);
});

test("it's on from nine to eleven on the days it says, and the rest of the day is left alone", () => {
  for (const [d, t, yes] of [["2027-01-01", "09:30", 0], ["2027-01-04", "08:54", 0], ["2027-01-04", "09:00", 1], ["2027-01-04", "10:54", 1], ["2027-01-04", "11:00", 0], ["2027-01-08", "09:00", 1], ["2027-01-09", "09:30", 0], ["2027-01-10", "09:30", 0], ["2027-01-18", "09:30", 0], ["2027-07-06", "09:00", 1], ["2027-07-06", "10:54", 1], ["2027-07-06", "11:00", 0], ["2027-11-26", "09:30", 0]]) assert.equal(on(d, t).reel.v === OPEN, !!yes, d + " " + t);
  assert.ok(OFF["2027-01-18"]); const plain = [...schedule]; /* the same timetable without the show */
  for (const t of ["00:00", "05:54", "08:54", "11:00", "11:06", "13:00", "19:54", "20:00"]) assert.equal(on("2027-01-04", t).reel.v, onTrip(Math.floor((when("2027-01-04", t) - START) / 360), plain, reels).reel.v, t);
  for (let i = 0; i < 240 * 7; i += 1) assert.notEqual(onTrip(Math.floor((NINE - START) / 360) + i, floor, reels).reel.v, OPEN, "never on the channel with the coin");
});

test("the counters run straight through it", () => {
  const a = on("2027-01-04", "09:00").cc, b = on("2027-01-04", "10:54").cc, c = on("2027-01-04", "11:00").cc; assert.deepEqual(b, a); assert.deepEqual(c, a); assert.ok(a[256] > 0);
  const said = nowPlaying(NINE + 60, schedule, reels), race = nowPlaying(NINE + WORK + 60, schedule, reels); assert.equal(said.title, "the office is open"); assert.equal(said.now.name, "the office is open"); assert.equal(race.now.name, "the horses");
  assert.ok(guide(NINE - 3600, schedule, reels).some((g) => g.local === "9:00 am" && g.title === "the office is open"));
});

test("eight horses, one for each desk, and the empty ones run under a job nobody's picked", () => {
  const list = [{ seat: 2, job: "taxes" }, { seat: 5, job: "code" }, { seat: 9, job: "inbox" }], f = field(list, 812); assert.deepEqual(f, field(list, 812)); assert.notDeepEqual(f.map((x) => x.job), field(list, 813).map((x) => x.job));
  assert.equal(f.length, 8); assert.deepEqual([f[1].job, f[4].job], ["taxes", "code"]); assert.ok(!f[1].nobody && f[0].nobody); assert.equal(new Set(f.map((x) => x.job)).size, 8); assert.ok(f.every((x) => JOBS.includes(x.job)));
  assert.equal(before({ messages: ROOM }, NINE + WORK).messages.length, 3, "somebody who sits down during the race isn't in it");
});

test("the race is the track's own, and its number's the track's own", () => {
  assert.equal(into(NINE), 0); assert.equal(into(NINE + WORK), WORK); assert.equal(ROUND - WORK, 300);
  const n = raceAt(NINE + WORK); assert.equal(raceAt(NINE + ROUND - 1), n); const track = readFileSync(new URL("../live-lib/open/race.js", import.meta.url), "utf8"); assert.match(track, /EVERY = 300000/);
  assert.equal(new Date((Date.UTC(2026, 11, 24, 22) + (n - 1) * 300000)).toISOString(), "2027-01-04T17:25:00.000Z"); assert.equal(Math.floor(((round(n) - 1) * 3 + 1692803367) - (NINE + WORK)) - 113 < 3, true);
  assert.equal(cut(0, null), "all-000.bin"); assert.equal(cut(SAME, 4), "4-019.bin"); assert.equal(cut(299, 8), "8-049.bin");
});

test("it goes out whoever answers and whoever doesn't, and never says who won before it knows", async () => {
  const store = new Map(), was = { fetch: globalThis.fetch, now: Date.now }; globalThis.caches = { default: { match: async (r) => (store.has(r.url) ? new Response(store.get(r.url)) : undefined), put: async (r, v) => { store.set(r.url, await v.text()); } } };
  const asked = [], env = { ASSETS: { fetch: async (u) => { const p = new URL(u).pathname.replace("/live/", ""); asked.push(p); return new Response(file(p)); } } }, go = async (secs, clock = secs + 8) => { Date.now = () => (NINE + clock) * 1000; return live(env, "https://live.officenoun.pages.dev/live/s/1.ts", NINE + secs, trip(NINE + secs), (p) => p); };
  try {
    globalThis.fetch = async () => { throw new Error("nobody's home"); }; let g = await go(600); assert.equal(g.ok, false); assert.equal(look(g.body).times[256].length, 180, "an empty office still has a picture");
    globalThis.fetch = async (u) => { if (String(u).includes("loom")) return Response.json({ messages: ROOM, ops: [] }); const r = Number(/public\/(\d+)$/.exec(String(u))[1]); return Response.json({ round: r, randomness: FILMS[4].hex }); };
    g = await go(1200); assert.equal(g.ok, true); asked.length = 0; g = await go(WORK + 108); assert.equal(g.ok, true); assert.ok(asked.includes("race/all-018.bin")); assert.ok([...store.keys()].every((k) => !/_n\d/.test(k)), "it hasn't asked yet");
    g = await go(WORK + 114); assert.equal(g.ok, true); assert.match(asked.at(-2) + asked.at(-1), /race\/[1-8]-019\.bin/); const n = asked.find((p) => /^race\/[1-8]-/.test(p))[5]; asked.length = 0; await go(WORK + 294); assert.ok(asked.includes(`race/${n}-049.bin`), "the same one wins all the way through");
    globalThis.fetch = async () => { throw new Error("nobody's home"); }; store.clear(); g = await go(ROUND + WORK + 120); assert.equal(g.ok, false); assert.equal(g.why, "nobody would say who won"); assert.equal(look(g.body).times[256].length, 180);
  } finally { globalThis.fetch = was.fetch; Date.now = was.now; delete globalThis.caches; }
});
