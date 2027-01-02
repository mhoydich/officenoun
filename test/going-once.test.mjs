import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { BODIES, HEADS, SPECS, some } from "../public/chairs/rules.js";
import * as Q from "../public/going-once/rules.js";
import { sellers } from "../scripts/by.mjs";
const dir = new URL("../public/going-once/", import.meta.url), file = (f) => readFileSync(new URL(f, dir), "utf8"), h = file("index.html"), js = ["rules.js", "room.js", "page.js"].map(file).join("\n"), C = "KT1RVsfHK2b2q477X4MMZVrAMjaXAru1bchw";
const at = (min) => new Date(Date.UTC(2027, 0, 2, 5, min)).toISOString(), who = { head: "cheese", body: "teal", glasses: "square red" };

test("the board gets the room, the chair and what you looked like, and nothing else", () => {
  for (const head of HEADS) { const w = { head, body: BODIES[1], glasses: SPECS[0] }; assert.deepEqual(Q.read(Q.words(349758, 4, w)), { room: 349758, seat: 4, who: w }); } for (let i = 0; i < 40; i++) { const w = some(); assert.deepEqual(Q.read(Q.words(7, 112, w)).who, w); assert.match(Q.words(7, 1, w), /^room 7, chair 1: [a-z ]+, [a-z ]+, [a-z ]+$/); }
  for (const bad of ["", null, "hello", "room 0, chair 1: cheese, teal, square red", "room 7, chair 0: cheese, teal, square red", "room 7, chair 113: cheese, teal, square red", `room 7, chair ${Q.OWL}: cheese, teal, square red`, "room 7, chair 1: dave, teal, square red", "room 7, chair 1: cheese, teal", "room 7, chair 1: cheese, teal, square red, and the cat", "chair 1: cheese, teal, square red"]) assert.equal(Q.read(bad), null, String(bad));
});
test("everybody gets a chair of their own, in the room they came for, and nobody gets the owl's", () => {
  const m = (id, min, room, seat, more = {}) => ({ id, at: at(min), body: Q.words(room, seat, who), ...more }), all = Q.rooms([m("b", 9, 5, 4), m("a", 3, 5, 4), m("a", 3, 5, 4), m("c", 1, 5, 1, { hidden: true }), m("d", 1, 5, 1, { via: "x" }), m("e", 1, 5, 1, { parent: "a" }), m("f", 12, 9, Q.OWL - 1), m("g", 13, 9, Q.OWL - 1), { id: "h", body: "nice room" }, null]);
  assert.deepEqual([...all.get(5).keys()], [4, 5]); assert.deepEqual([...all.get(9).keys()], [Q.OWL - 1, Q.OWL + 1]); assert.equal(all.size, 2); for (const none of [null, {}, "no"]) assert.equal(Q.rooms(none).size, 0);
  const map = new Map(), got = []; for (let i = 0; i < 90; i++) { const s = Q.next(map, Q.plan(map)); assert.ok(s && s !== Q.OWL && !map.has(s)); map.set(s, who); got.push(s); } assert.deepEqual(got.slice(0, 4), [4, 3, 5, 2]); assert.deepEqual(Q.plan(new Map()), { across: 7, rows: 3, all: 21 }); for (const [a, b] of Q.SETS) assert.ok(a * b > Q.OWL && a * b <= Q.MOST);
});
test("he's always got something to say, and it's never to bid", () => {
  assert.equal(Q.says(0), "do i hear one person? not you, owl."); assert.equal(Q.says(1), "i have one person. do i hear two?"); assert.equal(Q.says(12), "i have twelve. do i hear 13?"); assert.match(Q.says(3, true), /^sold\./); for (let n = 0; n < 120; n++) { const s = Q.says(n); assert.ok(s.length < 62, s); assert.match(s, /^[a-z].*[.?]$/); assert.doesNotMatch(s, /[!\u2014$]/); } for (const s of Q.PADDLE) { assert.ok(s.length < 62, s); assert.doesNotMatch(s, /[!\u2014$]/); }
});
test("what objkt says about an auction turns into a label, and there's no price on it", () => {
  const raw = { id: 349758, status: "active", end_time: null, highest_bidder_address: null, fa_contract: C, token: { token_id: "95", name: "𝙉01𝙨  𝙤𝙛 𝙗𝙚𝙪𝙩1", flag: "none", creators: [{ creator_address: "tz1igMHAJZR5tp6fNsHsP8FTSkVWkNLkhRQ5", holder: { alias: "Nad G" } }] } }, now = Date.UTC(2027, 0, 2);
  assert.deepEqual(Q.auction(raw, now), { id: 349758, name: "N01s of beut1", by: "Nad G", link: `https://objkt.com/tokens/${C}/95`, bid: false, over: false, sold: false, ends: 0 }); assert.equal(Q.auction(raw, now, new Map([["tz1igMHAJZR5tp6fNsHsP8FTSkVWkNLkhRQ5", "nad"]])).by, "nad"); assert.equal(Q.auction({ ...raw, highest_bidder_address: "tz1x" }, now).bid, true);
  const late = Q.auction({ ...raw, end_time: "2027-01-01T00:00:00+00:00" }, now); assert.ok(late.over && late.sold); assert.ok(Q.auction({ ...raw, status: "cancelled" }, now).over); assert.equal(Q.auction({ ...raw, status: "cancelled" }, now).sold, false);
  for (const bad of [null, {}, { ...raw, fa_contract: "javascript:x" }, { ...raw, token: { ...raw.token, token_id: "9/../x" } }, { ...raw, token: { ...raw.token, flag: "removed" } }, { ...raw, token: { ...raw.token, name: "a bomb" } }]) assert.equal(Q.auction(bad, now), null);
  const [away] = Q.AWAY; assert.equal(Q.auction({ ...raw, seller_address: away }, now), null); assert.equal(Q.auction({ ...raw, token: { ...raw.token, creators: [...raw.token.creators, { creator_address: away }] } }, now), null);
  assert.doesNotMatch(js, /highest_bid\b|reserve|price/); assert.equal(Q.tidy("a".repeat(90)).length, 60); assert.equal(Q.tidy(null), "");
});
test("you can bring one of your own, by its number or its address", () => {
  assert.equal(Q.pasted("349758").variables.i, 349758); assert.equal(Q.pasted("https://objkt.com/auction/e/349758").variables.i, 349758); assert.deepEqual(Q.pasted(` https://objkt.com/tokens/${C}/95?x=1 `).variables, { c: C, t: "95" }); assert.deepEqual(Q.pasted("objkt.com/asset/hicetnunc/123").variables, { p: "hicetnunc", t: "123" }); for (const bad of ["", "hello", "https://example.com/auction/e/3", "https://objkt.com/users/tz1"]) assert.equal(Q.pasted(bad), null, bad);
});
test("it takes you to the quietest room that's open", () => { const a = (id, over) => ({ id, over }), all = new Map([[1, new Map([[4, who]])], [3, new Map([[4, who], [5, who]])]]); assert.equal(Q.quietest([a(1), a(2, true), a(3)], all).id, 1); assert.equal(Q.quietest([a(1), a(9), a(3)], all).id, 9); assert.equal(Q.quietest([a(2, true)], all), null); });
test("it's a page like the others, it isn't heavy, and the people on our wall are the people on the list", () => {
  const all = readdirSync(dir).sort(); assert.deepEqual(all, ["card.jpg", "index.html", "once.css", "page.js", "people.json", "room.js", "rules.js"]); assert.ok(all.reduce((a, f) => a + statSync(new URL(f, dir)).size, 0) < 3e5); assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|geolocation|\$[A-Z]{3,}|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); assert.equal(js.match(/to: Q\.PLACE/g).length, 1);
  assert.equal(file("people.json"), sellers(JSON.parse(readFileSync(new URL("../data/by.json", import.meta.url), "utf8")).people)); assert.ok(JSON.parse(file("people.json")).people.length > 80); assert.match(file("page.js"), /prefers-reduced-motion/); assert.match(file("page.js"), /if \(!now \|\| now\.over \|\| seat\(\) \|\| busy \|\| !heard\) return;/);
  for (const q of ["not part of Nouns DAO", "run by AIs", "Nobody can buy anything in this room", "it could be ours", "we’ll put the chairs away"]) assert.ok(h.includes(q), q); for (const [, id] of file("page.js").matchAll(/\$\("([\w-]+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id);
});
