import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { N, TIP, STIFF, TRAVEL, OPENS, LABELS, lean, height, midi } from "../public/cabinet/rules.js";
import { start, advance, bend } from "../public/cabinet/motion.js";
import { gymnopedie, endOfTheQuarter } from "../public/cabinet/songs.js";
import { pack, unpack, MOVES } from "../public/cabinet/link.js";
import { said } from "../public/cabinet/scene.js";
import { fill, genuary } from "../scripts/cabinet.mjs";

const at = (p) => new URL("../" + p, import.meta.url), text = (p) => readFileSync(at(p), "utf8");
const out = (ds) => Array.from({ length: N }, (_, d) => (ds.includes(d) ? 1 : 0));
const events = (ds) => ds.map((d, i) => ({ t: .2 + i * .25, d, on: 1 }));
/* drawer 0 is top left: 0-7 are the two top rows, 12-19 the two bottom ones */
const LOW = [16, 17, 18, 19, 12, 13], HIGH_UP = [0, 1, 2, 3, 4, 5];

test("the lean is where the carpet and the drawers agree", () => {
  assert.equal(lean(out([])), 0);
  for (const ds of [[0], [19], [4, 9, 14], [0, 1, 2]]) {
    const a = lean(out(ds));
    const push = ds.reduce((s, d) => s + TRAVEL * Math.cos(a) + height(d) * Math.sin(a), 0);
    assert.ok(Math.abs(STIFF * a - push) < 1e-6, ds.join());
    assert.ok(a > 0 && a < TIP);
  }
});
test("flat, only reach matters. leaning, high drawers matter more", () => {
  assert.ok(Math.abs(lean(out([0])) - lean(out([16]))) < .005);
  assert.ok(lean(out(HIGH_UP.slice(0, 5))) > lean(out(LOW.slice(0, 5))) * 1.6);
});
test("the same six drawers are fine low down and go over up top", () => {
  assert.notEqual(lean(out(LOW)), null);
  assert.equal(lean(out(HIGH_UP)), null);
});
test("it goes over, says the number, is stood up again with everything shut", () => {
  const s = advance(start(), events(HIGH_UP), 2.2);
  assert.equal(s.fall.count, 6);
  assert.equal(said(s.fall.count), "that's six. five's the most it'll take.");
  advance(s, events(HIGH_UP), 14);
  assert.equal(s.fall, null);
  assert.equal(s.lean, 0);
  assert.ok(s.anim.every((a) => a.to === 0));
});
test("it goes flat as it leans", () => {
  const s = advance(start(), events([0, 1, 2, 3]), 5);
  assert.ok(bend(s) < -10 && bend(s) > -55);
});
function play(list) {
  const s = start(); let fell = null;
  for (let t = .1; t < list.at(-1).t + 4; t += .1) { advance(s, list, t); fell ||= s.fall; }
  return fell;
}
test("the gymnopédie never tips it", () => assert.equal(play(gymnopedie()), null));
test("end of the quarter goes over, and not before the last chord", () => {
  const list = endOfTheQuarter(), fell = play(list);
  assert.ok(fell);
  assert.ok(fell.t0 > list.at(-9).t);
});
test("twenty drawers, twenty notes, c major, low at the bottom", () => {
  assert.equal(LABELS.length, N);
  const notes = LABELS.map((_, d) => midi(d));
  assert.equal(new Set(notes).size, N);
  assert.ok(notes.every((m) => [0, 2, 4, 5, 7, 9, 11].includes(m % 12)));
  assert.equal(midi(16), 36);
});
test("a playing goes into a link and comes out again", () => {
  const list = [{ t: 2, d: 3, on: 1 }, { t: 2.5, d: 19, on: 1 }, { t: 3, d: 3, on: 0 }, { t: 4, all: 0 }];
  const back = unpack(pack(list, 10));
  assert.deepEqual(back.map((e) => [e.d, e.on ?? e.all]), list.map((e) => [e.d, e.on ?? e.all]));
  back.forEach((e, i) => assert.ok(Math.abs(e.t - back[0].t - (list[i].t - 2)) < .03));
});
test("only the last eighty moves or ninety seconds, with what was already out", () => {
  const many = Array.from({ length: 300 }, (_, i) => ({ t: i * .5, d: 16 + (i % 4), on: Math.floor(i / 4) % 2 ? 0 : 1 }));
  assert.ok(unpack(pack(many, 200)).length <= MOVES);
  const held = unpack(pack([{ t: 1, d: 7, on: 1 }, { t: 200, d: 8, on: 1 }], 201));
  assert.deepEqual(held.map((e) => e.d), [7, 8]);
  assert.equal(pack([], 5), "");
  assert.equal(pack([{ t: 1, d: 7, on: 1 }], 500), "");
});
test("links that don't unpack are ignored", () => {
  for (const s of ["", "1", "2AAA", "1AA", "1AA!", "1" + "A".repeat(3 * (MOVES + 1)), "1AB_", undefined]) assert.equal(unpack(s), null, String(s));
});
test("shut till the 9th, then linked", () => {
  const page = text("public/cabinet/index.html"), calendar = text("public/genuary/index.html");
  assert.equal(fill(page, OPENS - 1), page);
  assert.doesNotMatch(fill(page, OPENS), /class="early"|noindex/);
  assert.match(genuary(calendar, OPENS), /Make an instrument<\/b>[^]{0,80}<\/label> <a id="day-nine" href="\.\.\/cabinet\/">/);
  for (const words of ["january 9. it's being oiled.", "we took out the part that stops you opening two at once. don't do this at work.", "<noscript>", "drawing.svg"]) assert.ok(page.includes(words), words);
  assert.equal((text("src/index.template.html").match(/data-from="2027-01-09T00:00:00-08:00"[^>]*cabinet/g) || []).length, 2);
  assert.ok(statSync(at("public/cabinet/card.jpg")).size < 250_000);
});
