import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import * as O from "../public/outside/outside.js";
const at = (p) => new URL("../public/" + p, import.meta.url), text = (p) => readFileSync(at(p), "utf8"), html = text("outside/index.html"), page = html + text("outside/desk.js") + text("outside/outside.js") + text("outside/view.js"), w = {}; new Function("window", text("billion/data.js"))(w); const D = w.OfficeStaffData, day = (m, d, y = 2026) => new Date(y, m - 1, d, 12);
test("every small thing says why, and where we read it", () => {
  assert.equal(O.THINGS.length, 13); assert.match(html, /All thirteen/); assert.match(html, /The fourteenth's yours/); assert.equal(new Set(O.THINGS.map((t) => t.key)).size, 13);
  for (const t of O.THINGS) { assert.match(t.key, /^[a-z]+$/); assert.ok(t.say.length < 48 && /\.$/.test(t.say), t.say); assert.ok(t.why.length > 60 && t.why.length < 230, t.key); assert.match(t.src[1], /^https:\/\//, t.key); if (t.go) assert.match(t.go[1], /^https:\/\//); assert.ok(O.words(t).length < 200); assert.equal(O.byKey("#" + t.key), t); }
  assert.equal(O.byKey("#nothing"), null); assert.equal(O.byKey(), null);
});
test("one comes up each day, and the seasonal ones know when to go home", () => {
  assert.equal(O.today(day(12, 23)).key, "count"); assert.equal(O.today(day(12, 25)).key, "leftovers"); assert.equal(O.today(day(12, 26)).key, "phone"); assert.equal(O.today(day(1, 6, 2027)).key, "tree"); assert.equal(O.today(day(3, 9, 2027)), O.today(new Date(2027, 2, 9, 23, 59)));
  const seen = new Set(); for (let i = 0; i < 400; i++) { const d = new Date(2027, 0, 1 + i, 12), t = O.today(d); assert.ok(t && O.open(t, d), String(d)); seen.add(t.key); } assert.equal(seen.size, 13, "they all get a turn");
  const count = O.byKey("count"); assert.ok(O.open(count, day(1, 5))); assert.ok(!O.open(count, day(1, 6))); assert.ok(!O.open(count, day(7, 1))); assert.ok(O.open(count, day(12, 14)));
  let t = O.today(day(7, 1)); for (let i = 0; i < 20; i++) { t = O.after(t, day(7, 1)); assert.ok(O.open(t, day(7, 1))); }
});
test("the numbers to call are the ones on the official pages", () => {
  assert.equal(O.HELP.length, 6); const all = JSON.stringify(O.HELP); for (const n of ["800-424-8802", "tel:+18004248802", "866-767-6114", "tel:+18667676114", "911", "112", "150 feet"]) assert.ok(all.includes(n), n); assert.match(all, /Don't give it food or water/); assert.match(all, /Don't push it back in/); for (const h of O.HELP) { assert.ok(h.links.length); for (const [, u] of h.links) assert.match(u, /^(https:\/\/|tel:\+1\d{10}$)/); }
  assert.match(html, /call the emergency number first/); assert.ok(html.indexOf('id="wrong"') < html.indexOf('id="all"'), "help comes before the list");
});
test("whoever's at the window is a whole Noun, and everybody sees the same one", () => {
  for (const h of [...O.CALLERS.day, ...O.CALLERS.night, ...O.THINGS.map((t) => t.head)]) { const g = O.noun(D, h, "red"); assert.equal(g.length, 32); assert.ok(g.flat().filter(Boolean).length > 300, h); assert.ok(g[31].filter(Boolean).length >= 10, "stands on the floor: " + h); assert.equal(g[13][13], "000000", "glasses on: " + h); }
  for (const c of [...O.COATS, ...O.THINGS.map((t) => t.body)]) assert.ok(O.noun(D, "fox", c)); for (let i = 0; i < 200; i++) { const a = O.caller(i * 24000 + 5, 22), b = O.caller(i * 24000 + 23000, 22); assert.equal(a.head, b.head); assert.ok(O.CALLERS.night.includes(a.head)); assert.ok(O.COATS.includes(a.coat)); assert.ok(b.at > a.at); }
  assert.equal(O.called("owl"), "an owl"); assert.equal(O.called("horse deepfried"), "a horse"); assert.equal(O.part(23), "night"); assert.equal(O.part(12), "day"); assert.ok(O.WEATHER.includes(O.season(day(4, 1)))); assert.equal(O.season(day(1, 3)), "snow"); assert.notEqual(O.season(day(1, 3), "Australia/Sydney"), "snow"); const f = O.moonAge(new Date("2026-12-24T01:28:00Z")); assert.ok(Math.abs(f - .5) < .02, "full on the 23rd: " + f);
});
test("the wall only takes notes, newest first, and nothing typed becomes markup", () => {
  const m = (seq, say, more = {}) => ({ seq, id: "m" + seq, from: { name: "ann", kind: "human" }, body: `a small thing: ${say}\n${O.HOME}`, ...more });
  const r = O.read([m(1, "walk"), m(2, "WALK"), m(3, "sweep <b>up</b>"), m(4, "x", { hidden: true }), m(5, "bot", { from: { name: "b", kind: "robot" } }), m(6, "gone"), m(7, "reply", { parent: "m1" }), { seq: 8, id: "m8", from: { name: "a", kind: "human" }, body: "hello" }], ["m6"]); assert.deepEqual(r.map((x) => x.say), ["sweep bup/b", "WALK"]); assert.deepEqual(O.read(null), []); assert.doesNotMatch(text("outside/desk.js"), /innerHTML = `[^`]*\$\{(w|say|who)\b/);
});
test("no coin, nothing to buy, and the door's signposted", () => {
  assert.doesNotMatch(page, /\$OFFICENOUN|8eR2JE36|memecoin|pump\.fun|wallet/i); assert.match(html, /nothing to buy/); assert.match(html, /not affiliated with Nouns DAO/); assert.ok(statSync(at("outside/card.jpg")).size < 4e5);
  assert.match(readFileSync(new URL("../src/index.template.html", import.meta.url), "utf8"), /\/outside\//); assert.match(text("upstairs/index.html"), /href="\/outside\/"/);
});
