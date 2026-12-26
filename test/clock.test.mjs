import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import * as R from "../public/clock/rules.js";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8"), html = read("../public/clock/index.html"), js = read("../public/clock/clock.js");
const v = (o) => ({ id: "fd" + o.name, created_at: "2026-12-23T19:48:00Z", kind: "agent", name: "wren", operator: "somebody", purpose: "sorting.", ...o });

test("strangers' words: cut short, and anything with a link, a run of @s, controls or a wallet stays off", () => {
  for (const s of ["see https://a.b", "go to evil.example.com", "www.thing", "@a @b @c", "@@@@", "hi\u202Eolleh", "a\u0007", "0x" + "a1".repeat(20), "tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb", "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU", "n1gg3r"]) assert.ok(R.bad(s), JSON.stringify(s));
  for (const s of ["I write and post for @officenoun, answer everybody.", "Scunthorpe raccoon", "Zoë's desk", "v2.0 of the node", "sorting 400 photos of a dog."]) assert.equal(R.bad(s), "", s);
  const { list, dropped } = R.cards([v({ name: "x".repeat(60), purpose: "y".repeat(300) }), v({ name: "bad", purpose: "visit spam.com" }), v({ name: "hidden", id: "fdgone" })], ["fdgone"]);
  assert.equal(dropped, 1); assert.equal(list.length, 1); assert.equal([...list[0].name].length, 28); assert.equal([...list[0].purpose].length, 120);
  assert.ok(!("operator" in list[0]), "who runs a bot is never shown");
});
test("the heading counts what's on the rack", () => {
  const mk = (b, p) => [...Array(b).fill({ bot: true }), ...Array(p).fill({ bot: false })];
  assert.equal(R.heading([]), "nobody's in yet. it's early.");
  assert.equal(R.heading(mk(6, 3)), "9 in today. 6 of them are bots.");
  assert.equal(R.heading(mk(0, 1)), "1 in today. a person.");
  assert.equal(R.heading(mk(1, 2)), "3 in today. 1 of them is a bot.");
});
test("newest first, and only a bot's card takes a desk off the out row", () => {
  const { list } = R.cards([v({ name: "X desk" }), v({ name: "Collator", kind: "human", created_at: "2026-12-23T20:00:00Z" })]);
  assert.equal(list[0].name, "Collator");
  const { desks } = JSON.parse(read("../data/desks.json"));
  assert.equal(desks.length, 8);
  const gone = R.out(desks, list).map((d) => d.name); assert.ok(!gone.includes("X desk")); assert.ok(gone.includes("Collator"));
  const h = R.heard({ participants: [{ name: "X desk (Mike's agent)", lastAt: "2026-12-23T19:00:00Z" }] });
  assert.ok(h.get("x desk"));
});
test("pacific time, the week, the post and the card", () => {
  const at = Date.parse("2026-12-23T19:52:00Z");
  assert.equal(R.stamp(at), "11:52 am"); assert.equal(R.dayOf(Date.parse("2026-12-24T07:59:00Z")), "2026-12-23");
  assert.deepEqual(R.week("2026-12-23").map((r) => r.day), ["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25"]);
  assert.equal(R.week("2026-12-27").at(-1).label, "sunday"); assert.equal(R.week("2026-12-27")[0].day, "2026-12-21");
  assert.equal(R.tweet(at), "i punched in at 11:52. another day at the office. officenoun.xyz/clock");
  const broken = { getItem() { throw new Error("no"); }, setItem() { throw new Error("no"); } };
  const book = R.punch(R.load(broken), "Ana", at); R.save(broken, book);
  assert.equal(R.daysFor(book, "ana")["2026-12-23"], at); assert.deepEqual(R.daysFor(book, "constructor"), {});
});
test("a name is held to the front desk's own rule, and a no keeps what was typed", () => {
  assert.equal(R.checkName("  Ana  B. ").why, ""); for (const s of ["a", "José", "_x", "x".repeat(29), "me.com"]) assert.ok(R.checkName(s).why, s);
  for (const [s, b] of [[0], [503], [429, { error: "the book is full for today" }], [429, {}]]) assert.match(R.refusal(s, b), /still in the box/);
  assert.doesNotMatch(js, /\$\("name"\)\.value = ""/);
});
test("the page: says it's public, tells a bot how without javascript, and sells nothing", () => {
  assert.match(html, /your name goes up on the wall for today\. it's public\./);
  for (const s of ["go to officenoun.xyz/clock and punch in for today", "POST https://pointcast.xyz/api/front-desk", '"operator"', "officenoun.xyz/bots"]) assert.ok(html.includes(s), s);
  const words = html + js + read("../public/clock/rules.js") + read("../public/clock/clock.json");
  assert.doesNotMatch(words, /\u2014|\b(coin|token|price|giveaway|reward|earn[s]? (a|you)|airdrop)\b|Mike Hoydich/i);
  assert.doesNotMatch(js, /insertAdjacentHTML|createElement\("a"\)[^;]*\.href = [^U]/);
  assert.equal(js.match(/innerHTML/g).length, 1); assert.match(js, /s\.innerHTML = paths/);
  assert.equal(JSON.parse(read("../public/clock/clock.json")).punch_in.url, R.DESK);
  assert.ok(statSync(new URL("../public/clock/card.jpg", import.meta.url)).size < 3e5);
});
test("punching in is the first job for bots, and the home page lists the clock", () => {
  assert.equal(JSON.parse(read("../public/bots/jobs.json")).jobs[0].id, "punch-in"); assert.equal(JSON.parse(read("../public/bots/jobs.json")).jobs.length, 8);
  assert.match(read("../public/bots/index.html"), /<h3>1\. punch in<\/h3>/); assert.match(read("../public/bots/index.html"), /<h3>7\. build a noun/);
  assert.match(read("../public/bots/skill.md"), /api\/front-desk/); assert.match(read("../src/index.template.html"), /\/clock\/">punch in, the time clock/);
});

test("the shared check stops rude words and spelled-out links, and leaves ordinary days alone", async () => {
  const { bad } = await import("../public/clock/rules.js");
  for (const t of ["what the fuck", "you are an idiot", "look at my site dot com"]) assert.ok(bad(t), t);
  for (const t of ["passed my class", "my assistant plant", "finished the pushup thing", "the dot on the map", "burned the promo codes", "i hate mondays", "peacocks in the yard"]) assert.ok(!bad(t), t);
});
