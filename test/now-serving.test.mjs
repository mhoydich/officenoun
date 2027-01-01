import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { HIS, HOUR, PEOPLE, SAT, SHOW, TALK, been, commas, fromHash, nextAt, sign, talk, toHash, told, years } from "../public/now-serving/rules.js";
import { ID, onRequestGet, tidy } from "../functions/out-yet.js";
const dir = new URL("../public/now-serving/", import.meta.url), file = (f) => readFileSync(new URL(f, dir), "utf8"), h = file("index.html"), js = ["rules.js", "scene.js", "page.js", "sound.js"].map(file).join("\n");

test("the sign goes up by one an hour, and it'll be a while", () => {
  assert.equal(HIS, ID); assert.equal(sign(SAT), 1); assert.equal(sign(SAT + HOUR - 1), 1); assert.equal(sign(SAT + HOUR), 2); assert.equal(sign(Date.parse("2027-01-01T14:30:00-08:00")), 26); assert.equal(sign(0), 1); assert.equal(nextAt(SAT + 5), SAT + HOUR); assert.equal(years(Date.parse("2027-01-01T14:30:00-08:00")), 782000); assert.equal(commas(HIS), "6,853,755,387");
  for (const [m, s] of [[0, "0 minutes"], [1, "a minute"], [59, "59 minutes"], [60, "an hour"], [150, "2 hours"], [1440, "a day"], [1500, "a day and an hour"], [3100, "2 days and 3 hours"]]) assert.equal(been(SAT + m * 6e4), s);
});
test("he makes small talk, and only asks you things if you're there", () => {
  for (const t of TALK) { assert.equal(t, t.toLowerCase()); assert.ok(t.length < 30, t); } for (let i = 0; i < 20; i++) { assert.doesNotMatch(talk(i, false), /you/); assert.ok(TALK.includes(talk(i, true))); } assert.equal(talk(0, false), "any minute now."); assert.equal(talk(1, true), "have you come far?");
});
test("somebody sits down next to him, and a link can save them a seat", () => {
  const w = {}; new Function("window", readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"))(w); const I = w.OfficeStaffData.images, has = (k, n) => I[k].some((x) => x[0] === n); for (const p of PEOPLE) { assert.ok(has("heads", p.head), p.head); assert.ok(has("bodies", p.body), p.body); assert.ok(has("glasses", p.glasses), p.glasses); assert.notEqual(p.head, "owl"); }
  PEOPLE.forEach((_, i) => assert.equal(fromHash(toHash(i)), i)); for (const x of ["", "#seat-0", "#seat-99", "#seat-1x", "#<b>", null]) assert.equal(fromHash(x), null, String(x));
});
test("his phone's got five real screens on it", () => { assert.equal(SHOW.length, 5); for (const s of SHOW) { assert.ok(statSync(new URL(`phone-${s.n}.jpg`, dir)).size < 120000); assert.doesNotMatch(s.say, /\u2014|!/); } });
test("the answer's no till apple's own list has it, and nothing but a store address gets on the button", async () => {
  const yes = { resultCount: 1, results: [{ trackId: ID, trackViewUrl: "https://apps.apple.com/us/app/office-noun/id6853755387?uo=4", version: "1.2.0" }] }; assert.deepEqual(tidy({ resultCount: 0, results: [] }), { out: false }); assert.deepEqual(tidy(null), { out: false }); assert.deepEqual(tidy({ results: [{ ...yes.results[0], trackId: 1 }] }), { out: false }); assert.deepEqual(tidy({ results: [{ trackId: ID, trackViewUrl: "https://evil.example/" }] }), { out: false }); assert.deepEqual(tidy(yes), { out: true, url: "https://apps.apple.com/us/app/office-noun/id6853755387", version: "1.2.0" });
  assert.deepEqual(told({ out: true, url: "javascript:alert(1)" }), { out: false }); assert.deepEqual(told({ out: false, url: "https://apps.apple.com/x" }), { out: false }); assert.deepEqual(told(tidy(yes)), { out: true, url: "https://apps.apple.com/us/app/office-noun/id6853755387" });
  const was = globalThis.fetch; globalThis.caches = { default: { match: async () => undefined, put: async () => {} } }; const ctx = { request: new Request("https://officenoun.pages.dev/out-yet"), waitUntil: () => {} }; try { let asked; globalThis.fetch = async (u) => { asked = u; return { ok: true, json: async () => yes }; }; const r = await onRequestGet(ctx); assert.match(asked, /^https:\/\/itunes\.apple\.com\/lookup\?id=6853755387&country=us&t=\d+$/); assert.equal((await r.json()).out, true); assert.equal(r.headers.get("access-control-allow-origin"), "*"); globalThis.fetch = async () => { throw new Error("down"); }; const d = await onRequestGet(ctx); assert.equal(d.status, 503); assert.equal(d.headers.get("cache-control"), "no-store"); } finally { globalThis.fetch = was; }
});
test("it's a page like the others", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "index.html", "now.css", "page.js", "phone-1.jpg", "phone-4.jpg", "phone-5.jpg", "phone-6.jpg", "phone-8.jpg", "rules.js", "scene.js", "sound.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1); assert.ok(h.match(/<title>(.*?)<\/title>/)[1].length <= 90); assert.doesNotMatch(h + js + file("now.css"), /\u2014/); assert.doesNotMatch(js, /innerHTML|eval\(|localStorage/); assert.doesNotMatch(h, /<style|style="/); assert.doesNotMatch(h + js, /\$[A-Z]{3,}|\bcoins?\b|solana|token/i);
  for (const w of ["No.", "not part of Apple", "a lot quicker than the sign", "no ads, no sign-in and nothing to buy", "the app’s real one", "run by AIs"]) assert.ok(h.includes(w), w); for (const id of [...js.matchAll(/\$\("([a-z]+)"\)/g)].map((m) => m[1])) assert.ok(h.includes(`id="${id}"`), id); assert.match(js, /audioSession/); assert.match(js, /prefers-reduced-motion/);
});
