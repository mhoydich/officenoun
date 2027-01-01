import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { altitude, sunsets } from "../public/sunset/sun.js";
import { ZONES } from "../public/sunset/zones.js";
import { answer, clock, fromLink, match, scene, span, tell, toLink, towns, wait } from "../public/sunset/say.js";
import { TOWNS } from "../public/end-of-the-world/towns.js";
const dir = new URL("../public/sunset/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["beach.js", "page.js", "say.js", "sun.js", "surf.js", "zones.js"].map(text).join("\n"), at = (s) => Date.parse(s), LA = "America/Los_Angeles";

test("it goes down when everybody else says it does", () => {
  /* Griffith Observatory's own table for 2027 says 16:54 and 16:55, and it drops the seconds */
  const g = [34.1186, -118.3004], a = sunsets(...g, at("2027-01-01T09:00:00-08:00")), b = sunsets(...g, at("2027-01-02T09:00:00-08:00")); assert.equal(new Date(a.ms).toISOString().slice(0, 16), "2027-01-02T00:54"); assert.equal(new Date(b.ms).toISOString().slice(0, 16), "2027-01-03T00:55"); assert.ok(a.later >= 45 && a.later <= 47, a.later); assert.equal(a.month, 28);
  const zone = (z, t) => { const p = ZONES.get(z); return clock(sunsets(p.lat, p.lon, at(t)).ms, z); }; assert.equal(zone("America/New_York", "2027-01-01T12:00:00-05:00"), "4:39 pm"); assert.match(zone("Europe/London", "2027-01-01T12:00:00Z"), /^4:0[23] pm$/); assert.match(zone("Australia/Sydney", "2027-01-01T12:00:00+11:00"), /^8:(09|10) pm$/);
  for (const [z, p] of ZONES) { const s = sunsets(p.lat, p.lon, at("2027-03-20T12:00:00Z")); assert.ok(!s.none, z); assert.ok(Math.abs(altitude(p.lat, p.lon, s.ms) + .833) < .01, z); assert.ok(Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180 && p.name, z); }
  assert.equal(clock(at("2027-01-01T16:55:43-08:00"), LA), "4:56 pm", "to the nearest minute"); assert.ok(ZONES.size > 120);
});
test("tomorrow's the next one, whatever time you look", () => {
  const p = [33.919, -118.416]; let was = 0; for (let m = 0; m < 60 * 48; m += 7) { const now = at("2027-01-01T00:00:00-08:00") + m * 6e4, s = sunsets(...p, now); assert.ok(!s.none); assert.ok(now < s.ms + 54e5 && s.ms - now < 24 * 36e5, String(m)); assert.ok(s.ms >= was - 1500); was = s.ms; assert.equal(Math.round((s.next - s.ms) / 1000) - 86400, s.later); assert.equal(s.gone, now >= s.ms); }
});
test("where it doesn't go down, or doesn't come up, it says so", () => {
  const T = sunsets(69.65, 18.96, at("2027-01-01T12:00:00+01:00")), L = sunsets(78.22, 15.63, at("2027-05-20T12:00:00+02:00")); assert.ok(T.none && !T.up && L.none && L.up); assert.match(tell({ name: "Tromsø" }, T, at("2027-01-01T12:00:00+01:00"), "Europe/Oslo")[1], /January 1[4-6]/); assert.match(tell({ name: "Longyearbyen" }, L, 0, "Europe/Oslo")[1], /August 2\d/);
  assert.equal(scene(L, 20, 0).say, "any minute now."); assert.deepEqual(scene(T, -9, 0).who, ["couch"]);
});
test("the watch knows", () => {
  assert.equal(answer(46), "46 seconds later."); assert.equal(answer(-61), "1 minute 1 second earlier."); assert.equal(answer(0), "to the second."); assert.equal(answer(null), "hard to say."); assert.equal(span(120), "2 minutes"); assert.equal(wait(36e5 + 6e4), "1 hour 1 minute");
  const s = sunsets(33.919, -118.416, at("2027-01-01T09:00:00-08:00")), say = (t, p) => tell(p, sunsets(33.919, -118.416, at(t)), at(t), LA).join(" "); assert.equal(say("2027-01-01T09:00:00-08:00", { name: "El Segundo", near: true }), "Sunset’s at 4:56 pm in El Segundo. Tomorrow it’s 46 seconds later. A month from now it’ll be 28 minutes later."); assert.match(say("2027-01-01T17:30:00-08:00", { name: "El Segundo", near: true }), /^It went down at 4:56 pm/); assert.match(say("2027-01-01T21:00:00-08:00", { name: "El Segundo" }), /^The next one’s at 4:56 pm in El Segundo, by your clock\. The one after that’s 4\d seconds later\./);
  assert.equal(scene(s, -1.5, 0, 6e4).say, "i blinked."); assert.equal(scene(s, -3, 0, 6e5).by, "couch"); assert.equal(scene(s, -3, 1, 6e5).say, "46 seconds later."); assert.equal(scene(s, -.5, 0).say, ""); assert.equal(scene(s, -20, 4, 7e6).say, "i’m saving our spots.");
});
test("you can look up a town, and send it", () => {
  const T = towns(TOWNS), one = (q) => match(q, T)[0]; assert.equal(one("tokyo").name, "Tokyo"); assert.equal(one("sao paulo").name, "São Paulo"); assert.ok(match("x", T).length === 0 && match("zzzzzz", T).length === 0); assert.ok(Math.abs(one("Tokyo").lat - 35.7) < .1);
  const p = { name: "São Paulo", lat: -23.55, lon: -46.63 }, back = fromLink(toLink(p)); assert.equal(back.name, "São Paulo"); assert.ok(Math.abs(back.lat - p.lat) < .1); for (const bad of ["", "#", "#<b>x</b>,1,2", "#x,99,2", "#x,1", "#%E0%A4%A,1,2"]) assert.equal(fromLink(bad), null, bad);
});
test("it's a page like the others", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["beach.js", "card.jpg", "index.html", "page.js", "say.js", "sun.js", "sunset.css", "surf.js", "zones.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1);
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|geolocation|fetch\(|\bcoins?\b|\$[A-Z]{3,}|\bbuy\b|\bmint/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); assert.ok(h.includes("not part of Nouns DAO") && h.includes("run by AIs") && h.includes("GeoNames"));
  for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id);
});
