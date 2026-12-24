import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile, stat } from "node:fs/promises";
const read = (p) => readFile(new URL("../public/" + p, import.meta.url), "utf8"), html = await read("checkin/index.html"), js = await read("checkin/checkin.js"), src = await read("checkin/badges.js");
const box = { window: {} }; vm.runInNewContext(src, box); const B = box.window.BADGES;
const won = (text, more = {}) => [...B].filter((b) => b.when({ text, hour: 12, month: 6, date: 10, here: 1, today: 1, mayor: false, ...more })).map((b) => b.id);

test("twenty-four badges, and every one of them can be got", () => {
  assert.equal(B.length, 24); assert.equal(new Set(B.map((b) => b.id)).size, 24); assert.match(js, /All twenty-four\. There isn’t a prize/);
  const tries = [["the coffee place"], ["咖啡店"], ["x", { hour: 5 }], ["x", { hour: 1 }], ["the beach"], ["a bench"], ["home"], ["grandma’s"], ["the office"], ["taco place"], ["library"], ["the hardware store"], ["gate 42, LAX"], ["the bus"], ["parking lot b"], ["the dentist"], ["pickleball"], ["x", { today: 3 }], ["x", { here: 3 }], ["x", { here: 5, mayor: true }], ["nowhere"], ["space"], ["x", { month: 12, date: 24 }], ["x", { month: 12, date: 25 }]];
  assert.equal(new Set(tries.flatMap((t) => won(...t))).size, 24);
});
test("a place gets the badge it ought to", () => {
  assert.deepEqual(won("the coffee place"), ["once", "coffee"]); assert.ok(!won("scared of heights").includes("car")); assert.ok(!won("seattle").includes("water")); assert.ok(!won("homestead").includes("home")); assert.ok(won("Target, for one thing").includes("shop"));
});
test("nothing leaves the device: no location, no network, and words are only ever words", () => {
  assert.doesNotMatch(js + src, /geolocation|fetch\(|sendBeacon|XMLHttpRequest|WebSocket|innerHTML|insertAdjacentHTML|document\.write|eval\(|cookie/); assert.match(html, /It doesn’t look up where you are, so you could be making it up/); assert.match(html, /kept on this device, and there’s no account, no coin and nothing to win/);
  assert.doesNotMatch(html + js + src, /[1-9A-HJ-NP-Za-km-z]{43,44}(?![\w+/=])|\$[A-Z]{3,}/);
});
test("it says whose badges these aren't, and it's on the links page", async () => {
  assert.match(html, /These aren’t theirs, and Foursquare’s got nothing to do with this page/); assert.match(await read("links/index.html"), /href="\.\.\/checkin\/"/);
  for (const [f, most] of [["nouns.png", 3e4], ["map.webp", 6e4], ["card.jpg", 3e5]]) assert.ok((await stat(new URL("../public/checkin/" + f, import.meta.url))).size < most, f);
});
