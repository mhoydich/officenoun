import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { HOME, ROOM, MOST, JOB, WHO, JOBS, OURS, CLOSES, clean, tidy, items, link, open, why, words, post } from "../public/credits/roll.js";

const dir = new URL("../public/credits/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), page = text("index.html");
const three = [{ job: "answered the phone", who: "Aunt Rosie" }, { job: "drove to the airport", who: "Luis, at 4 am" }, { job: "", who: "Biscuit" }];

test("a link keeps everybody's names after the #", () => {
  const u = link(three, "Sam"); assert.ok(u.startsWith(HOME + "#")); assert.equal(new URL(u).search, ""); assert.deepEqual(open(new URL(u).hash), { from: "Sam", lines: three });
  const odd = [{ job: "50% of the ~work_", who: "Zoë & José ñ" }]; assert.deepEqual(open(new URL(link(odd, "")).hash), { from: "", lines: odd }); assert.equal(open(""), null); assert.equal(open("#Sam"), null); assert.equal(open("#Sam~catering~"), null); assert.equal(open("#%E0%A4%A~a~b").lines[0].who, "b");
  const lots = Array.from({ length: 40 }, (_, i) => ({ job: "x".repeat(90), who: "y".repeat(90) + i })); assert.equal(tidy(lots).length, MOST); assert.equal(tidy(lots)[0].job.length, JOB); assert.equal(tidy(lots)[0].who.length, WHO); assert.equal(clean("a\u202e\n  b", 9), "a b");
});

test("what goes up the screen", () => {
  const i = items(three, "Sam"); assert.equal(i[0].t, "2026"); assert.equal(i[0].s, "starring Sam"); assert.equal(items(three, "")[0].s, "the end credits"); assert.deepEqual(i.filter((x) => x.k === "line").map((x) => [x.job, x.who]), [["answered the phone", "Aunt Rosie"], ["drove to the airport", "Luis, at 4 am"], ["with", "Biscuit"]]); assert.deepEqual(i.slice(-3).map((x) => x.t), ["and", "You", "as yourself"]);
  for (const j of [...JOBS, ...OURS.map((o) => o.job)]) assert.ok(j.length <= JOB && !/[\u2014\u2013]/.test(j), j); for (const o of OURS) assert.ok(o.who.length <= WHO);
});

test("putting yours in with everybody's", () => {
  assert.equal(ROOM, "#end-credits"); assert.equal(words(three, "Sam"), "end credits\nanswered the phone: Aunt Rosie\ndrove to the airport: Luis, at 4 am\nwith: Biscuit\nfrom: Sam"); assert.equal(why(three, "Sam"), ""); assert.ok(why([], "")); assert.ok(why([{ job: "help", who: "see https://example.com" }], "")); assert.equal(new Date(CLOSES).toISOString(), "2027-01-01T07:30:00.000Z");
  const p = new URL(post(Array.from({ length: 12 }, (_, i) => ({ job: "drove to the airport", who: "Somebody number " + i })), "Sam")); assert.ok(p.searchParams.get("text").length <= 232); assert.ok(p.searchParams.get("url").startsWith(HOME)); assert.match(p.searchParams.get("text"), /^my end credits for 2026\./);
});

test("the page", () => {
  assert.equal(page.match(/<h1/g).length, 1); assert.doesNotMatch(page + text("credits.js") + text("roll.js") + text("sound.js") + text("cinema.js"), /—|<script>|style="|onclick|OFFICENOUN\b|\bmouse\b/); for (const s of ["Who got you through 2026?", "Georges Seurat", "437654", "We don’t see them", "public board", "not part of Nouns DAO", "fonts.txt"]) assert.ok(page.includes(s), s);
  assert.match(text("credits.css"), /overflow-x:clip/); assert.match(text("fonts.txt"), /Open Font License/); assert.match(text("fonts.txt"), /Sorkin Type/); assert.doesNotMatch(text("credits.js"), /innerHTML/); assert.equal((text("credits.js").match(/fetch\(/g) || []).length, 1, "only the one button sends anything");
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "cinema.js", "credits.css", "credits.js", "fonts.txt", "front.webp", "gas.webp", "index.html", "marquee.woff2", "roll.js", "sound.js", "the-end"]); assert.ok(statSync(new URL("front.webp", dir)).size < 160000);
});

test("the last frame, for whoever wants to keep it", () => {
  const d = new URL("the-end/", dir), t = JSON.parse(readFileSync(new URL("token.json", d), "utf8")); assert.deepEqual(readdirSync(d).sort(), ["big.jpg", "loop.mp4", "still.png", "thumb.jpg", "token.json"]); assert.equal(t.name, "The End, 2026"); assert.equal(t.rights, "CC0 1.0"); assert.equal(t.decimals, 0); assert.doesNotMatch(JSON.stringify(t), /\$[A-Z]{4,}|\u2014/);
  for (const f of t.formats) { assert.ok(f.uri.startsWith(HOME + "the-end/")); assert.equal(f.fileSize, statSync(new URL(f.uri.split("/").at(-1), d)).size); }
});
