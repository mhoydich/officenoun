import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import * as B from "../public/fishbowl/bowl.js";
import { make, keyOf, parse } from "../public/printer/cards.js";
const at = (p) => new URL("../public/" + p, import.meta.url), read = (p) => readFileSync(at(p), "utf8"), page = read("fishbowl/index.html") + read("fishbowl/fishbowl.js") + read("fishbowl/bowl.js");
const msg = (name, i, more = {}) => ({ seq: i, id: "m" + i, at: new Date(B.noon(23) - 36e5 + i * 1000).toISOString(), from: { name, kind: "human" }, body: "card: https://pointcast.xyz/printer/" + keyOf(make({ name })), ...more });
test("nine noons, Pacific time, and it knows which is next", () => {
  assert.equal(new Date(B.noon(23)).toISOString(), "2026-12-23T20:00:00.000Z"); assert.equal(B.DAYS.length, 9); assert.equal(B.DAYNAME(23), "Wednesday"); assert.equal(B.DAYNAME(31), "Thursday");
  assert.equal(B.nextDay(B.noon(23) - 1), 23); assert.equal(B.nextDay(B.noon(23)), 24); assert.equal(B.lastDay(B.noon(23) - 1), 0); assert.equal(B.lastDay(B.noon(31) + 9e9), 31); assert.equal(B.nextDay(B.noon(31)), 0);
  assert.equal(B.until(15 * 36e5 + 35 * 6e4), "15 hours and 35 minutes"); assert.equal(B.until(36e5), "1 hour"); assert.equal(B.until(10), "1 minute");
});
test("one card each, the first one counts, and only cards go in", () => {
  const c = B.read([msg("Ana", 2), msg("@ana", 3), msg("Bo", 1), msg("Mint wire", 4), msg("Zed", 5, { hidden: true }), msg("Kim", 6, { via: "x" }), msg("Lee", 7, { parent: "m1" }), msg("Robot", 8, { from: { name: "Robot", kind: "robot" } }), msg("Gone", 9, { body: "" }), msg("Hi", 10, { body: "hello there" }), msg("Out", 11)], ["m11"]);
  assert.deepEqual(c.map((x) => x.card.name), ["Bo", "Ana"]); assert.deepEqual(B.read(null), []);
});
test("a card's in once it's dropped, and out once it's been pulled", () => {
  const c = B.read([msg("Bo", 1), msg("Ana", 2), msg("Late", 9999)]), key = c[0].key; assert.equal(B.inBowl(c, B.noon(23), 23).length, 2); assert.equal(B.inBowl(c, B.noon(24), 24).length, 3);
  const pulled = [{ day: 23, key }]; assert.equal(B.inBowl(c, B.noon(23), 23, pulled).length, 2, "the day it came out, it was still in"); assert.deepEqual(B.inBowl(c, B.noon(24), 24, pulled).map((x) => x.card.name), ["Ana", "Late"]);
});
test("the noon sum: same block, same card, and every card has a turn", async () => {
  const h = "BMcLSxR68iJesG3ksBwbpcfRZNJdYiJaWEBtAktvDUsbvViw3xG", a = await B.pick(h, 9); assert.deepEqual(a, await B.pick(h, 9)); assert.equal(a.number % 9, a.left); assert.equal(a.card, a.left || 9); assert.ok(Number.isSafeInteger(a.number)); assert.equal((await B.pick(h, 0)).card, 0); assert.equal((await B.pick(h, 1)).card, 1);
  const n = new Array(6).fill(0); for (let i = 0; i < 3000; i++) n[(await B.pick("block" + i, 5)).card]++; assert.equal(n[0], 0); for (const k of n.slice(1)) assert.ok(k > 500 && k < 700, String(n));
});
test("no phone numbers or email addresses in a public bowl", () => {
  for (const t of ["310 555 0142", "call (310) 555-0142", "+1 310.555.0142"]) assert.equal(B.tooPrivate(t), "phone number", t); assert.equal(B.tooPrivate("rosa@example.com"), "email address"); for (const t of ["@rosa", "officenoun.xyz", "ext. 5207", "Bo 2000", "", "agent 47", "x.com/a1234567"]) assert.equal(B.tooPrivate(t), "", t);
});
test("every card rests inside the glass, however many there are, and nothing typed becomes markup", () => {
  for (let i = 0; i < 200; i++) { const [x, y, r] = B.place(i); assert.ok(Math.hypot(x - 400, y - 412) < 340, `${i}: ${x} ${y}`); assert.ok(Math.abs(r) <= 31); }
  const s = B.bowl([...B.STAFF, make({ name: "<script>alert(1)</script>" })].map((card) => ({ card, art: "" }))); assert.doesNotMatch(s, /<script|NaN|undefined/); assert.match(s, /win a drawing\./); assert.equal(B.STAFF.length, 12); for (const c of B.STAFF) assert.deepEqual(make(parse(keyOf(c))), c);
});
test("what's written down after noon is whole", () => { for (const p of B.PULLED) { assert.ok(B.DAYS.includes(p.day)); assert.ok(parse(p.key)); assert.ok(p.alt && p.alt.length > 20); statSync(at("fishbowl/" + p.art)); } assert.equal(new Set(B.PULLED.map((p) => p.day)).size, B.PULLED.length); });
test("no coin and nothing to buy, and the printer knows the way", () => {
  assert.doesNotMatch(page, /\$OFFICENOUN|8eR2JE36|memecoin|pump\.fun/i); assert.match(page, /There's nothing to buy/); assert.match(page, /staff can't win/); assert.match(page, /not affiliated with Nouns DAO/); assert.match(page, /no phone numbers/); assert.match(read("printer/printer.js"), /\.\.\/fishbowl\/#/); statSync(at("fishbowl/card.jpg"));
});
