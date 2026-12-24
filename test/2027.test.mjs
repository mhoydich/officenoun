import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as R from "../public/2027/rules.js";

const json = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const world = json("../public/2027/world.json"), words = json("../public/2027/words.json");
const at = (s) => Date.parse(s);

test("2027: all thirty-seven midnights, a second before, on it and after", () => {
  assert.equal(world.zones.length, 37);
  world.zones.forEach((z, i) => {
    const t = at(z.at);
    assert.equal(t, Date.UTC(2027, 0, 1) - z.offset * R.HOUR, z.places[0]);
    assert.equal(R.now(t - 1000, world).happened, i, `before ${z.places[0]}`);
    for (const x of [t, t + 1000]) { const s = R.now(x, world); assert.equal(s.happened, i + 1); assert.equal(s.last, z); assert.equal(s.share, z.sofar); assert.equal(s.next, world.zones[i + 1] || null); }
  });
  for (const [when, place] of [["2026-12-31T10:15:00Z", "the chatham islands"], ["2026-12-31T18:15:00Z", "kathmandu"], ["2026-12-31T18:30:00Z", "delhi"], ["2027-01-01T09:30:00Z", "the marquesas"]]) assert.equal(R.now(at(when), world).last.places[0], place);
  const start = R.now(at("2026-12-23T00:00:00Z"), world), end = R.now(at("2027-01-01T11:00:00Z"), world);
  assert.ok(start.nobody && !start.everybody && start.last === null);
  assert.ok(end.everybody && end.next === null);
  assert.ok(!R.now(at("2027-01-01T10:59:59Z"), world).everybody);
});
test("2027: the big word", () => {
  const word = (w) => R.big(R.now(at(w), world));
  assert.deepEqual(word("2026-12-27T00:00:00Z"), { word: "nobody" });
  assert.deepEqual(word("2026-12-31T10:00:00Z"), { word: "afew" });
  assert.deepEqual(word("2026-12-31T13:00:00Z"), { percent: 0.3 });
  assert.deepEqual(word("2026-12-31T16:05:00Z"), { percent: 23 });
  assert.deepEqual(word("2026-12-31T18:31:00Z"), { percent: 50 });
  assert.deepEqual(word("2027-01-01T08:00:01Z"), { percent: 99.9 });
  assert.deepEqual(word("2027-01-01T10:30:00Z"), { percent: 99.9 }, "not everybody yet");
  assert.deepEqual(word("2027-01-01T11:00:00Z"), { word: "everybody" });
});
test("2027: how long, at every edge", () => {
  const { MINUTE: m, HOUR: h, DAY: d } = R, is = (ms, en, two) => assert.equal(R.howLong(ms, "en", two), en, String(ms));
  is(-5, "1 second"); is(0, "1 second"); is(999, "1 second"); is(1000, "1 second"); is(1999, "1 second"); is(2000, "2 seconds");
  is(40000, "40 seconds"); is(m - 1, "59 seconds"); is(m, "1 minute"); is(2 * m - 1, "1 minute"); is(12 * m, "12 minutes"); is(h - 1, "59 minutes");
  is(h, "1 hour"); is(2 * h - 1, "1 hour"); is(7 * h, "7 hours"); is(d - 1, "23 hours"); is(d, "1 day"); is(2 * d - 1, "1 day"); is(8 * d + h, "8 days");
  is(7 * d + 3 * h + 5 * m, "7 days, 3 hours", true); is(7 * d + 59 * m, "7 days", true); is(h + m, "1 hour, 1 minute", true); is(m + 1000, "1 minute, 1 second", true); is(5000, "5 seconds", true);
  for (const lang of ["en", "zh"]) for (const [one, many, ms] of [["day", "days", d], ["hour", "hours", h], ["minute", "minutes", m], ["second", "seconds", 1000]]) {
    assert.equal(R.howLong(ms, lang), words[lang][one]); assert.equal(R.howLong(ms * 3, lang), words[lang][many].replace("{n}", 3));
  }
  assert.equal(R.howLong(d + h, "zh", true), "1天" + words.zh.and + "1小时");
});
test("2027: the square for a browser's zone", () => {
  assert.deepEqual(R.spotOf("Asia/Kolkata", 5.5, world), R.spotOf("Asia/Calcutta", 5.5, world));
  assert.equal(R.spotOf("America/Los_Angeles", -8, world).town, "los angeles");
  for (const [old, name] of Object.entries(world.old)) if (world.spots[name]) assert.deepEqual(R.spotOf(old, 0, world), R.spotOf(name, 0, world), old);
  for (const z of world.zones) {
    const s = R.spotOf("Mars/Olympus", z.offset, world);
    assert.equal(s.offset, z.offset, z.places[0]); assert.ok(world.rows[s.row], z.places[0]);
  }
  assert.equal(R.spotOf("constructor", 9, world).offset, 9);
  assert.equal(R.spotOf(undefined, undefined, world).offset, 0);
  assert.equal(R.spotOf("Nowhere/Atall", 4.25, world).offset % 0.5, 0);
});
test("2027: the squares, and which way they light", () => {
  assert.ok(world.rows.length === 89 && world.rows.every((r) => r.length === 240));
  for (const r of world.rows) for (const c of r) assert.ok(R.zoneOf(c) >= -1 && R.zoneOf(c) < 37, c);
  let n = 0;
  world.zones.forEach((z, i) => { const cells = R.sweep(world, i); assert.ok(cells.length, z.places[0]); n += cells.length; });
  assert.equal(n, world.rows.join("").replace(/\./g, "").length);
  const china = R.sweep(world, world.zones.findIndex((z) => z.offset === 8));
  assert.ok(china[0][0] > china.at(-1)[0], "east first");
});
test("2027: every line is in both languages, and the copies are the originals", () => {
  assert.deepEqual(Object.keys(words.en), Object.keys(words.zh));
  for (const z of world.zones) for (const p of z.places) assert.ok(words.places_zh[p], p);
});
