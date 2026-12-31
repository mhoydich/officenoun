import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import * as D from "../public/y2k/days.js";
import { can, wide, wrap } from "../public/y2k/hand.js";
import { plan, under, where } from "../public/y2k/wall.js";
import { DOODLE } from "../public/y2k/doodles.js";

const read = (f) => readFileSync(new URL(`../public/y2k/${f}`, import.meta.url), "utf8"), page = read("index.html"), code = read("y2k.js");
const LAST = D.nth(2027, 12, 31);

test("the first mark is january 1, 2000, and genuary 2 is day 9,864", () => {
  assert.equal(D.nth(2000, 1, 1), 1);
  assert.equal(D.nth(1999, 12, 31), 0);
  /* a second way: 27 years of 365, seven leap days (2000 to 2024), and two days of 2027 */
  assert.equal(27 * 365 + 7 + 2, 9864);
  assert.equal(D.nth(2027, 1, 2), 9864);
  assert.equal(D.group(9864), "9,864");
  for (let n = 1; n <= LAST; n++) { const t = D.date(n); assert.equal(D.nth(t.y, t.m, t.d), n); }
  assert.equal(D.today(new Date(1998, 4, 4)), 1, "nobody's down there before he goes down");
  assert.equal(D.said(1), "january 1, 2000");
});

test("everything on the wall is a real day, in order, in his own hand", () => {
  let before = 0;
  for (const w of D.WALL) {
    assert.ok(w.n > before, `${w.on} comes after the one before`); before = w.n;
    const t = D.date(w.n); assert.equal(`${t.y}-${String(t.m).padStart(2, "0")}-${String(t.d).padStart(2, "0")}`, w.on);
    assert.ok(can(w.text), `he can write: ${w.text}`); assert.equal(w.text, w.text.toLowerCase()); assert.ok(w.text.length <= 60, w.text);
  }
  for (const [on, what] of Object.entries(D.DREW)) { assert.ok(DOODLE[what], what); assert.ok(D.WALL.some((w) => w.on === on), on); }
});

test("he wrote something short every single day, and he'd write the same again", () => {
  let beans = 0;
  for (let n = 1; n <= LAST; n++) { const s = D.diary(n); assert.ok(s && s.length <= 60 && can(s), `day ${n}: ${s}`); assert.equal(D.diary(n), s); if (/beans/.test(s)) beans++; }
  assert.ok(beans / LAST > .08, "it's mostly beans");
  assert.equal(D.diary(D.nth(2005, 3, 4)), "it was my watch.");
  assert.equal(D.diary(D.nth(2003, 12, 25)), "merry christmas."); assert.equal(D.diary(D.nth(2010, 12, 25)), "merry christmas, doris.");
  for (let n = D.nth(2026, 8, 25); n <= LAST; n++) assert.ok(!/walked over|heard a door/.test(D.diary(n)), "nobody upstairs has had feet since august");
});

test("every day has one mark, wherever it's drawn", () => {
  for (const width of [320, 390, 1280]) for (let y = 2000; y <= 2027; y++) {
    const pl = plan(y, LAST, width, width > 700 ? 32 : 27, width > 700 ? 29 : 24), [a, b] = D.span(y, LAST), seen = new Map();
    for (const it of pl.items) { if (it.days) for (const n of it.days) seen.set(n, (seen.get(n) || 0) + 1); if (it.kind === "roman") seen.set(it.n, (seen.get(it.n) || 0) + 1); if (it.kind === "note") assert.ok(it.x >= 0 && it.x < width, `${y} at ${width}`); }
    assert.equal(seen.size, b - a + 1, `${y} at ${width}`); assert.ok([...seen.values()].every((k) => k === 1), `${y} at ${width}: one each`);
    const n = a + 40, it = where(pl, n); assert.ok(it, `day ${n} is on the wall`);
    for (const q of pl.items) if (q.x !== undefined && q.w) assert.ok(q.x + q.w <= width + 1, `${y} at ${width}: nothing off the side`);
  }
  const pl = plan(2003, LAST, 390, 27, 24), it = pl.items.find((q) => q.kind === "five" && q.days.length === 5);
  assert.ok(it.days.includes(under(pl, it.x + it.w / 2, it.y + it.h / 2)), "touching a mark finds its day");
});

test("long things he says get folded, not cut", () => {
  for (const w of D.WALL) for (const line of wrap(w.text, 80, 900)) assert.ok(wide(line) * 80 / 9 <= 900 || !line.includes(" "), line);
});

test("he always says something back", () => {
  for (const s of ["phones got flat", "it's fine", "x", "犬", ""]) assert.ok(D.HUH.includes(D.huh(s)));
  for (const s of D.HUH) assert.ok(s === s.toLowerCase() && s.length <= 40);
});

test("the page: a picture to share, one room to write to, and nothing to sell", () => {
  assert.match(page, /<title>He’s still down there · Office Noun<\/title>/);
  assert.match(page, /og:image" content="https:\/\/officenoun\.xyz\/y2k\/card\.jpg"/);
  assert.ok(statSync(new URL("../public/y2k/card.jpg", import.meta.url)).size < 300_000);
  for (const f of ["index.html", "y2k.js", "days.js", "card.js"]) assert.doesNotMatch(read(f), /\$OFFICE|pump\.|solana|\bbuy\b|token|\bmint(ed|ing)?\b(?!:|")/i, f);
  const hosts = new Set([...`${page}${code}`.matchAll(/https:\/\/([a-z0-9.-]+)/g)].map((m) => m[1]));
  assert.deepEqual([...hosts].sort(), ["findahelpline.com", "nouns.wtf", "officenoun.xyz", "pointcast.xyz"]);
  assert.match(page, /leave out anything private/); assert.match(page, /maxlength="70"/); assert.match(code, /MOST = 70/); assert.match(code, /ROOM = "#y2k"/);
});

test("a note that isn't a joke gets a person, not a chalk mark", () => {
  const src = /const HEAVY = (\/.*\/i);/.exec(code)[1], heavy = new RegExp(src.slice(1, -2), "i");
  for (const s of ["i want to die", "thinking about suicide", "I want to end it all", "don't want to wake up", "死にたい"]) assert.ok(heavy.test(s), s);
  for (const s of ["phones got flat", "the dog died in 2004, he was good", "we end it with a song", "doris would love wifi"]) assert.ok(!heavy.test(s), s);
  assert.match(code, /tel:988/); assert.ok(code.indexOf("HEAVY.test(w)) return say") < code.indexOf("fetch(API, {"), "nothing's sent before that's checked");
});
