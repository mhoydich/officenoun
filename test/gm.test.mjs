import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { HOME, THINGS, VIEWS, MOONS, credit, time, clock, viewFor, moonFor, clean, link, open, first, google, ics, post } from "../public/gm/things.js";

const dir = new URL("../public/gm/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), page = text("index.html"), at = (y, m, d, h = 0, n = 0) => new Date(y, m - 1, d, h, n);

test("he goes by their clock", () => {
  for (const [h, want] of [[0, "night"], [3, "night"], [4, "night"], [5, "morning"], [7, "morning"], [11, "morning"], [12, "late"], [17, "late"], [20, "late"], [21, "night"], [23, "night"]]) assert.equal(time(at(2027, 1, 1, h, 59)), want, h);
  assert.equal(clock(at(2027, 1, 1, 3, 5)), "3:05"); assert.equal(clock(at(2027, 1, 1, 0, 12)), "12:12"); assert.equal(clock(at(2027, 1, 1, 14, 14)), "2:14");
});

test("seventeen sunrises before any of them comes round again", () => {
  assert.equal(VIEWS.length, 17); for (const n of ["", "mike", "トモヤ", "Zoë"]) { const got = Array.from({ length: 17 }, (_, i) => viewFor(at(2027, 1, 1 + i, 7), n).id); assert.equal(new Set(got).size, 17, n); assert.equal(viewFor(at(2027, 1, 18, 7), n).id, got[0]); assert.equal(viewFor(at(2027, 1, 1, 5), n).id, viewFor(at(2027, 1, 1, 23), n).id, "one a day"); }
  assert.equal(new Set(Array.from({ length: 3 }, (_, i) => moonFor(at(2027, 1, 1 + i)).id)).size, 3);
  for (const v of [...VIEWS, ...MOONS]) { assert.match(v.url, /^https:\/\/www\.(nga\.gov\/artworks|metmuseum\.org\/art\/collection\/search)\/\d+$/); const y = Number((v.year.match(/\d{4}/) || [0])[0]); assert.ok(y < 1931, v.title); assert.ok(credit(v).includes(v.by)); const s = statSync(new URL(`views/${v.id}.webp`, dir)).size; assert.ok(s > 8000 && s < 160000, `${v.id} ${s}`); }
  assert.deepEqual(readdirSync(new URL("views/", dir)).sort(), [...VIEWS, ...MOONS].map((v) => `${v.id}.webp`).sort());
});

test("a link carries who it's for, and it's all after the #", () => {
  for (const o of [{ name: "Mom", thing: "coffee", from: "" }, { name: "トモヤ", thing: "plant", from: "the office" }, { name: "Zoë O’Neil", thing: "dog", from: "J. & K." }, { name: "", thing: "toast", from: "" }, { name: "", thing: "coffee", from: "Kenzo" }]) { const u = link(o); assert.ok(u.startsWith(HOME + "#"), u); assert.equal(u.indexOf("?"), -1); assert.deepEqual(open(new URL(u).hash), o); }
  assert.equal(link({ name: "mike", thing: "coffee" }), "https://officenoun.xyz/gm/#mike"); assert.deepEqual(open("#mike"), { name: "mike", thing: "coffee", from: "" }); assert.equal(open(""), null); assert.equal(open("#"), null); assert.deepEqual(open("#mike~rocket~%E0%A4%A"), { name: "mike", thing: "coffee", from: "" });
  for (const bad of ["see example.com", "me@example.com", "$COIN", "<b>"]) assert.doesNotMatch(clean(bad), /example|COIN|</); assert.equal([...clean("x".repeat(80))].length, 24); assert.equal(clean("a~b"), "ab");
  assert.ok(decodeURIComponent(post({ name: "mom", thing: "dog", from: "" })).includes("good morning, mom"));
});

test("every morning, in their own calendar", () => {
  const thu = at(2026, 12, 31, 8, 30), fri = at(2027, 1, 1, 7, 0); assert.equal(+first(thu, "07:00", "week"), +at(2027, 1, 1, 7)); assert.equal(+first(thu, "09:15", "week"), +at(2026, 12, 31, 9, 15)); assert.equal(+first(fri, "07:00", "week"), +at(2027, 1, 4, 7), "monday, not saturday"); assert.equal(+first(fri, "07:00", "every"), +at(2027, 1, 2, 7)); assert.equal(+first(thu, "nonsense", "every"), +at(2027, 1, 1, 7));
  const o = { name: "mike", thing: "dog", from: "Kana" }, g = new URL(google(o, thu, "07:00", "week", "America/Los_Angeles")); assert.equal(g.hostname, "calendar.google.com"); assert.equal(g.searchParams.get("dates"), "20270101T070000/20270101T070500"); assert.equal(g.searchParams.get("recur"), "RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR"); assert.equal(g.searchParams.get("ctz"), "America/Los_Angeles"); assert.equal(g.searchParams.get("location"), link(o));
  const f = ics(o, thu, "06:45", "every"); assert.match(f, /DTSTART:20270101T064500\r\n/); assert.match(f, /RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR,SA,SU/); assert.match(f, /TRIGGER:PT0M/); for (const l of f.split("\r\n")) assert.ok(Buffer.byteLength(l) <= 75, l);
});

test("what's on the sill", () => {
  assert.equal(Object.keys(THINGS).length, 10); for (const [k, t] of Object.entries(THINGS)) { assert.ok(t.say.length <= 40 && t.say === t.say.toLowerCase(), k); assert.equal(new Set(t.art.map((r) => r.length)).size, 1, `${k}: every row the same width`); for (const r of t.art) for (const c of r) assert.ok(c === "." || t.pal[c], `${k} ${c}`); }
});

test("the page", () => {
  assert.equal(page.match(/<h1/g).length, 1); assert.doesNotMatch(page + text("gm.js") + text("things.js"), /—|–|<script>|style="|onclick|OFFICENOUN\b|\bmouse\b/); for (const s of ["send somebody a good morning.", "never see them", "nothing to sign up for", "public domain", "not part of Nouns DAO"]) assert.ok(page.includes(s), s);
  const css = text("gm.css"); assert.match(css, /overflow-x:clip/); assert.match(css, /prefers-reduced-motion/); assert.doesNotMatch(text("gm.js"), /fetch\(|localStorage|innerHTML/);
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "cast.js", "gm.css", "gm.js", "index.html", "room.js", "sound.js", "things.js", "views"]); assert.match(readFileSync(new URL("../scripts/build.mjs", import.meta.url), "utf8"), /"gm"/, "nothing sits on top of the curtains");
});
