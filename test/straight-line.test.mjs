import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { N, STEP, pack, unpack, score, shown, verdict, wrong, good, sample, read, merge, note, madeUp, tally, ROOM, OPENS } from "../public/straight-line/rules.js";
import { keep, print, caption, fill, genuary, wallSvg, LOOKER, PRINT } from "../scripts/straight-line.mjs";
import { staffData } from "../scripts/new-starters.mjs";

const line = (f) => Array.from({ length: N }, (_, i) => f(i / (N - 1)));
const hill = (h) => line((x) => Math.sin(Math.PI * x) * h);

test("a ruler is 100, tilted or not, and anything else is less", () => {
  assert.equal(score(line(() => 0)), 100);
  assert.ok(Math.abs(score(line((x) => -.03 + .06 * x)) - 100) < 1e-9);
  assert.ok(score(hill(.01)) < 100 && score(hill(.01)) > score(hill(.03)));
  /* a hill one percent of the width high: rms 0.0031 of the width */
  assert.ok(Math.abs(score(hill(.01)) - 99.38) < .05, String(score(hill(.01))));
  assert.equal(score(line((x) => (Math.round(x * 47) % 2 ? .6 : -.6))), 0);
  assert.equal(shown(99.96), "99.9");
  assert.equal(shown(100), "100.0");
});

test("the line for how it went", () => {
  const says = (v) => verdict(v);
  assert.match(says(99.8), /suspicious/);
  assert.match(says(99.7), /surgery/);
  assert.match(says(99.1), /surgery/);
  assert.match(says(99), /small hill/);
  assert.match(says(97), /for a walk/);
  assert.match(says(93), /coastline/);
  assert.match(says(80), /mountain range/);
});

test("48 heights go into 48 characters and come back", () => {
  const ys = line((x) => Math.sin(x * 9) * .08);
  const s = pack(ys);
  assert.match(s, /^1:/);
  assert.equal([...s].length, 50);
  unpack(s).forEach((y, i) => assert.ok(Math.abs(y - ys[i]) <= STEP / 2 + 1e-9));
  assert.ok(Math.abs(score(unpack(s)) - score(ys)) < .15);
  assert.ok(!s.includes("\u2800"));
  for (const bad of [s.slice(0, -1), s + "\u2880", "2" + s.slice(1), s.replace(/.$/, "a"), "hello", null]) assert.equal(unpack(bad), null);
});

test("what doesn't go on the wall", () => {
  const ok = line((x) => Math.sin(x * 20) * .006);
  assert.equal(wrong(ok), "");
  assert.equal(wrong(ok.slice(1)), "shape");
  assert.equal(wrong(ok.map((y, i) => (i ? y : .1))), "start");
  assert.equal(wrong(ok.map((y, i) => (i === 47 ? -.1 : y))), "end");
  assert.equal(wrong(ok.map((y, i) => (i === 20 ? .15 : y))), "jump");
  assert.equal(wrong(line(() => 0)), "ruler");
  assert.equal(good(pack(line((x) => .01 + .02 * x))), null, "a tilted ruler is a ruler too");
});

test("a hand's points become evenly spaced heights", () => {
  const ys = sample([[.01, 0], [.5, .05], [1.02, 0]]);
  assert.equal(ys.length, N);
  assert.equal(ys[0], 0);
  assert.ok(ys[23] > .045 && ys[23] <= .05);
});

test("the room: only lines, in order, and the kept ones first", () => {
  const [a, b, c] = madeUp(3);
  const msg = (id, body, at, extra = {}) => ({ id, body, at, from: { kind: "human" }, ...extra });
  const room = { messages: [msg("2", b, "2027-01-01T10:00:00Z"), msg("1", a, "2027-01-01T09:00:00Z"), msg("3", "hello", "2027-01-01T11:00:00Z"), msg("4", c, "2027-01-01T12:00:00Z", { hidden: true })] };
  assert.deepEqual(read(room), [a, b]);
  assert.deepEqual(merge([c, a, "junk"], read(room)), [c, a, b]);
  assert.deepEqual(note(a), { to: ROOM, from: { name: "somebody", kind: "human" }, kind: "note", body: a });
});

test("the made-up hands are all good ones, and as many as asked for", () => {
  const all = madeUp(520);
  assert.equal(all.length, 520);
  assert.ok(all.every(good));
});

const at = (p) => new URL("../" + p, import.meta.url), text = (p) => readFileSync(at(p), "utf8");
const page = text("public/straight-line/index.html");

test("keeping: only the lines, in order, and twice does nothing", () => {
  const [a, b] = madeUp(2);
  const room = { messages: [{ id: "m1", body: a, at: "2027-01-01T09:00:00Z", from: { kind: "human", name: "x" } }] };
  const first = keep({ lines: [b] }, room);
  assert.deepEqual(first.data, { lines: [b, a] });
  assert.equal(first.added, 1);
  assert.equal(keep(first.data, room).changed, false);
});

test("the script, keeping and printing from files", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "line-")), data = path.join(dir, "data.json"), room = path.join(dir, "room.json"), out = path.join(dir, "wall.png");
  writeFileSync(data, '{"lines":[]}');
  writeFileSync(room, JSON.stringify({ messages: madeUp(3).map((body, i) => ({ id: "m" + i, body, at: `2027-01-01T0${i}:00:00Z`, from: { kind: "human" } })) }));
  const said = execFileSync(process.execPath, [fileURLToPath(at("scripts/straight-line.mjs")), "--keep", "--print", out, "--from", room, "--data", data]).toString();
  assert.match(said, /kept: 3 new, 3 in all/);
  assert.match(said, /3 people drew a straight line\./);
  assert.equal(JSON.parse(readFileSync(data, "utf8")).lines.length, 3);
  const png = readFileSync(out);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [PRINT.width, PRINT.height]);
});

test("the print has letters for everything it says", () => {
  const type = JSON.parse(text("scripts/straight-line-type.json"));
  for (const n of [1, 214, 1234567890]) for (const ch of caption(n)) assert.ok(type.glyphs[ch], ch);
  assert.ok(print(madeUp(2), type).length > 1000);
});

test("what the build bakes in, before and after it opens", () => {
  const staff = staffData(text("public/billion/data.js")), lines = madeUp(5);
  const before = fill(page, [], staff, OPENS - 1), after = fill(page, lines, staff, OPENS);
  assert.match(before, /<html lang="en" class="early">/);
  assert.match(before, /noindex/);
  assert.match(before, /made up, until somebody draws/);
  assert.doesNotMatch(after, /class="early"|noindex|made up/);
  assert.match(after, /5 lines\. none of them straight\./);
  assert.match(after, /this one needs a hand and a bit of script/);
  assert.match(after, /<div class="looker" aria-hidden="true"><svg viewBox="0 0 32 32"/);
  assert.equal((wallSvg(lines).match(/M/g) || []).length, 5);
  assert.ok(LOOKER.body && LOOKER.head && LOOKER.glasses);
});

test("genuary's day one gets its link when it opens, and not before", () => {
  const calendar = text("public/genuary/index.html");
  assert.equal(genuary(calendar, OPENS - 1), calendar);
  assert.match(genuary(calendar, OPENS), /No AI could do this<\/b>[^]{0,80}<\/label> <a id="day-one" href="\.\.\/straight-line\/">/);
});

test("the words, the count and the card", () => {
  for (const words of ["draw a straight line. by hand. no ruler.", "we can't do this one. ours come out straight.", "january 1. bring a finger."]) assert.ok(page.includes(words), words);
  assert.equal(tally(214), "214 lines. none of them straight.");
  assert.equal(tally(1), "1 line. it isn't straight.");
  assert.ok(statSync(at("public/straight-line/card.jpg")).size < 250_000);
  assert.equal((text("src/index.template.html").match(/data-from="2027-01-01T00:00:00-08:00"[^>]*straight-line/g) || []).length, 2);
});
