import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import * as R from "../public/swing/rules.js";
import { renderSwing } from "../scripts/swing.mjs";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const H = 3600, S = R.START;
// [time, close, volume], by hand. five quiet hours at 600, then 1200 in the hour before.
const before = [
  [S - 6 * H, 2, 600], [S - 5 * H, 2, 600], [S - 4 * H, 2, 600], [S - 3 * H, 2, 600], [S - 2 * H, 2, 600],
  [S - H, 2, 700], [S - 300, 2, 500] // the second is the five minutes the ad fell in
];
const at = (taken, after = []) => R.count({ taken, candles: [...before, ...after] });

test("the five minutes the ad fell in count as before, and so does its closing price", () => {
  assert.equal(R.START, 1798058400); assert.ok(R.AD > S - 300 && R.AD < S);
  const c = at(S + H, [[S, 1.5, 3000]]);
  assert.equal(c.since, 3000);
  assert.equal(c.hourBefore, 1200); assert.equal(c.sixAverage, 700);
  assert.equal(c.extraHour, 1800); assert.equal(c.extraSix, 2300);
  assert.equal(c.strict, 1800); assert.equal(c.stricter, "hour");
  assert.equal(c.earned, 1800 * 0.009);
  assert.equal(c.priceChange, -25);
  assert.equal(c.hourAfter, 3000);
});
test("a gap counts as nothing traded, and extra goes below zero", () => {
  const c = at(S + 3 * H, [[S, 2, 100], [S + 2 * H, 2.2, 200]]); // nothing in the second hour
  assert.equal(c.since, 300);
  assert.equal(c.extraHour, 300 - 3600); assert.equal(c.extraSix, 300 - 2100);
  assert.equal(c.strict, -3300);
  assert.equal(c.position, 0);
  assert.equal(c.bars[7].volume, 0); assert.equal(c.bars[7].state, "done"); assert.equal(c.bars[9].state, "ahead");
  const v = R.view({ taken: S + 3 * H, candles: [...before, [S, 2, 100]] });
  assert.match(v.text.earned, /^\u2212\$\d+\.\d\d$/); assert.match(v.text.plain, /less trading.*below zero/);
});
test("twelve hours: the last five minutes aren't counted, then it says which way it went", () => {
  assert.equal(R.STOP, 1798101300); assert.ok(R.STOP < R.END && R.STOP + 300 > R.END);
  const after = [[S, 2, 20000], [R.STOP - 300, 3, 10], [R.STOP, 9, 1e6], [R.STOP + 600, 9, 1e6]];
  const c = at(R.END + H, after);
  assert.equal(c.since, 20010); assert.equal(c.hours, (R.STOP - S) / H);
  assert.equal(c.priceChange, 50);
  assert.equal(c.over, true); assert.equal(c.bars.length, 18); assert.ok(c.bars.every((b) => b.state === "done"));
  assert.equal(R.view({ taken: R.END + H, candles: [...before, ...after] }).text.verdict, "it didn't ring.");
  assert.equal(R.view({ taken: R.END, candles: [...before, [S, 2, 40000]] }).text.verdict, "that's the bell.");
  // numbers taken before the end never give a final verdict, however late they're read
  const stale = R.view({ taken: S + H, candles: before }, R.END + H);
  assert.equal(stale.text.verdict, "the twelve hours are up."); assert.equal(stale.over, false);
  assert.equal(at(R.END - 1).over, false);
});
test("before 12:40 there is nothing to compare, and money never rounds up to the bell", () => {
  const c = at(R.AD);
  assert.equal(c.hours, 0); assert.equal(c.strict, 0); assert.equal(c.hourAfter, null);
  assert.equal(R.cents(98.999), "$98.99"); assert.equal(R.money(-0.4), "$0");
});
test("a bad or short answer is refused", () => {
  const body = (ohlcv_list) => ({ data: { attributes: { ohlcv_list } } });
  for (const b of [null, {}, body([]), body([[S, 1, 1, 1, 1, 5]]), body("no")]) assert.equal(R.parse(b, S), null);
  const d = R.parse(body([[S, 1, 1, 1, 3, 5.555], [S - 7 * H, 1, 1, 1, 2, 1], ["x", 1, 1, 1, 1, 1]]), S + 10.5);
  assert.deepEqual(d, { taken: S + 10, candles: [[S - 7 * H, 2, 1], [S, 3, 5.56]] });
});
test("the page reads without javascript, names us, and the snapshot renders", () => {
  const data = JSON.parse(read("../data/swing.json"));
  const html = renderSwing(read("../src/swing.template.html"), data);
  assert.doesNotMatch(html, /\{\{/);
  for (const s of ["we made", "we hold", "promises nothing", "$99 a swing.", "about $11,000", "$2,340", "$7,929", "0.70", "0.82", "about 21 cents", "how we counted", R.view(data).text.earned, "8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu"]) assert.ok(html.includes(s), s);
  assert.doesNotMatch(html + read("../public/swing/rules.js"), /\u2014|\binvest\b|\/bubbles/i);
  assert.doesNotMatch(read("../public/swing/swing.js"), /innerHTML|insertAdjacentHTML/);
  assert.ok(statSync(new URL("../public/swing/card.jpg", import.meta.url)).size < 250e3);
  assert.match(read("../src/index.template.html"), /\/swing\/">\$99 a swing/);
});
