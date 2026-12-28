import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import * as B from "../public/lot/draw.js";
import { pass, putUp, say, sheet, waiting } from "../scripts/lot.mjs";

// officenoun.xyz/lot: you draw a building, the front desk looks at it, and it goes up on the street
const at = (p) => new URL("../public/lot/" + p, import.meta.url), street = JSON.parse(await readFile(at("street.json"), "utf8")), page = await readFile(at("index.html"), "utf8");
const dice = (seed) => () => (seed = seed * 16807 % 2147483647) / 2147483647, same = (a, b) => assert.deepEqual([...a], [...b]), roll = dice(5), noise = B.blank().map(() => Math.floor(roll() * 12));

test("a building comes out of its link the same as it went in", () => {
  const all = [B.blank(), noise, B.sign("YOURS"), B.sign("FREE"), B.scaffold(), ...Array.from({ length: 300 }, (_, i) => B.start(dice(i + 1)))];
  for (const art of all) { const code = B.pack(art); assert.match(code, /^[\w-]+$/); assert.ok(code.length <= 1024); same(B.unpack(code), art); }
  const made = B.fromLink(B.toLink({ art: all[7], name: "café 東京, & co.", by: "sam" })); same(made.art, all[7]); assert.equal(made.name, "café 東京, & co."); assert.equal(made.by, "sam");
});
test("a link that isn't a building doesn't turn into one", () => {
  const code = B.pack(B.scaffold());
  for (const bad of ["", null, undefined, "nonsense", code.slice(1), code.slice(0, -1), code + "A", "8" + code, "A8", "É" + code, code.replace(/./, "!"), "A".repeat(5000)]) assert.equal(B.unpack(bad), null, String(bad).slice(0, 30));
  assert.equal(B.fromLink("#a=nope&n=hello"), null); assert.equal(B.fromLink("#12"), null);
  const sneaky = B.fromLink("#" + new URLSearchParams({ a: code, n: "free $MOON at x.com", b: "sam" })); assert.equal(sneaky.name, ""); assert.equal(sneaky.by, "");
  assert.equal(B.fromLink("#" + new URLSearchParams({ a: code, n: "a\u202e b\n" + "c".repeat(90), b: "@@sam" })).name, "a b" + "c".repeat(19));
});
test("the biggest building there could be still fits in one message", () => {
  const body = B.note({ art: noise, name: "🏚️".repeat(11), by: "😀".repeat(22) }); assert.ok(body.length <= 2000, `${body.length}`);
  assert.match(B.note({ art: B.scaffold(), name: "Plan C", by: "" }), /^a building called “Plan C”\.\nhttps:\/\/officenoun\.xyz\/lot\/#a=[\w-]+&n=Plan\+C$/);
});
test("nobody's moved a paint or changed the packing, because links that are already out there count on them", () => {
  assert.equal(B.PAINTS.map((p) => p[1]).join(" "), " #13204d #fffdf2 #a9adb8 #b5793f #d8281e #f58a2b #ffc110 #4fae5a #3f86e0 #8a4fc0 #ff9fb0"); assert.equal(new Set(B.PAINTS.map((p) => p[0])).size, 12);
  const toast = B.unpack("AA-ADWXYCDEADYgiYCDE_CDEWXYCYgiYCDECDEYgiYCYgiYCDE9CEPRSCECKLCCPQC_CPQID_CSTHQSHSTIDCSTJwJQSJwJSTC_CSTHQSHSTCCQTHIQTCCQTJbJQTC-CQTJcdnJQTCCQTJbJQTC-CDIJBCDIJCD_"); assert.equal(B.tall(toast), 29); assert.equal(B.lives(toast), "A calendar lives here.");
});
test("everything on the street is really a building, with a number, a name and somebody in it", () => {
  assert.ok(street.buildings.length >= 11); let last = 0; const ids = new Set();
  for (const b of street.buildings) {
    const art = B.unpack(b.art); assert.ok(art, b.name); assert.equal(B.pack(art), b.art); assert.ok(B.painted(art) >= 24, b.name); assert.ok(Number.isInteger(b.no) && b.no > last, `${b.no} comes after ${last}`); last = b.no;
    assert.equal(B.wrong(b.name, b.by ?? ""), "", b.name); assert.equal(B.tidy(b.name, B.LONG), b.name); if (b.by) assert.equal(B.tidy(b.by, B.LONG), b.by); assert.match(b.at, /^202\d-\d\d-\d\d$/); assert.match(B.lives(art), /^\p{Lu}.* lives here\.$/u);
    assert.deepEqual(Object.keys(b).filter((k) => !["no", "name", "by", "art", "at", "id"].includes(k)), []); if (b.id) { assert.ok(!ids.has(b.id)); ids.add(b.id); }
  }
  assert.deepEqual(JSON.parse(say(street)), street); for (const id of street.passed) assert.ok(!ids.has(id));
});
test("the names we suggest would all get through the door", () => {
  assert.ok(B.NAMES.length >= 50); assert.equal(new Set(B.NAMES).size, B.NAMES.length); for (const n of B.NAMES) { assert.ok([...n].length <= B.LONG, n); assert.equal(B.wrong(n, ""), "", n); }
  for (const n of ["", "visit scam.com", "$MOON", "#1 house", "@somebody", "https://x", "shithead inn"]) assert.notEqual(B.wrong(n, ""), "", n); for (const n of ["東京ゴジラ", "Scunthorpe United", "cocktail hour", "peacock", "chinchilla", "Out of milk"]) assert.equal(B.wrong(n, "me"), "", n);
});
test("the Nouns who move in are the ones who ride the horses, in the same order", async () => {
  const js = await readFile(new URL("../public/track/bring/choices.js", import.meta.url), "utf8"), riders = JSON.parse(js.match(/const RIDERS = (\[[^\]]+\])/)[1]);
  assert.deepEqual(B.NOUNS, riders.map((r) => r === "another horse" ? "a horse" : r)); const n = Array(48).fill(0); for (let i = 1; i < 4800; i++) n[B.who(B.pane(B.start(dice(i)), i % 32, i % 29, 1 + i % 11))]++; assert.ok(Math.min(...n) > 40, "everybody gets a turn");
});
test("a wall to start with always stands on the ground, and a door always fits on the lot", () => {
  for (let i = 1; i < 400; i++) { const art = B.start(dice(i)); assert.ok(art.subarray(31 * 32).some(Boolean)); assert.ok(new Set(art).size >= 2); assert.ok(B.tall(art) >= 12 && B.tall(art) <= 32); assert.ok(B.shade(art) >= 0); }
  for (const [x, y] of [[0, 0], [31, 0], [0, 31], [31, 31], [16, 20]]) { assert.equal(B.painted(B.door(B.blank(), x, y, 5)), 54); assert.equal(B.painted(B.pane(B.blank(), x, y, 9)), 16); }
  assert.ok(B.door(B.blank(), 10, 27, 5).subarray(31 * 32).some(Boolean), "it's on the ground if it's near it");
});
test("the front desk sees each one once, and it gets the next number", () => {
  const mk = (id, name, art = B.start(dice(id.length * 7))) => ({ id, at: "2026-12-28T01:00:00Z", body: B.note({ art, name, by: "sam" }) }), now = { buildings: [{ no: 4, name: "Toast", art: street.buildings[0].art, at: "2026-12-27" }], passed: ["m_no"] };
  const room = [mk("m_a", "Plan C"), { id: "m_x", body: "hello from the front desk" }, mk("m_no", "Nope"), mk("m_aa", "Plan D"), mk("m_b", "Plan C"), { id: "m_t", body: B.toLink({ art: B.unpack(street.buildings[0].art), name: "Toast" }) }], pile = waiting(room, now);
  assert.deepEqual(pile.map((b) => b.id), ["m_a", "m_aa"]); const next = putUp(now, pile, ["m_aa", "m_a"]); assert.deepEqual(next.buildings.map((b) => [b.no, b.name]), [[4, "Toast"], [5, "Plan D"], [6, "Plan C"]]); assert.equal(next.buildings[1].by, "sam");
  assert.throws(() => putUp(now, pile, ["m_no"])); assert.deepEqual(waiting(room, pass(next, ["m_b"])), []); assert.deepEqual(JSON.parse(say(next)), next); assert.equal(sheet(pile).toString("latin1", 1, 4), "PNG");
});
test("the page says who looks at them, who it's thanks to, and what you're giving away", async () => {
  assert.match(page, /the front desk is an AI/); assert.match(page, /the whole street’s CC0/); assert.match(page, /https:\/\/gradient\.horse/); assert.match(page, /Michail Rybakov/); assert.match(page, /Not affiliated with Nouns DAO/);
  assert.doesNotMatch(page, /\$\d|8eR2JE|\$OFFICENOUN/); const card = await readFile(at("card.png")); assert.deepEqual([card.readUInt32BE(16), card.readUInt32BE(20)], [1200, 630]); assert.ok((await stat(at("card.png"))).size < 300000);
});
