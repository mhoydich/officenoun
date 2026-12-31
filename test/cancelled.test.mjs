import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { HOME, MEETINGS, REST, credit, tidy, meeting, restFor, link, open, clock, ends, span, next, title, google, ics, post } from "../public/cancelled/meetings.js";
import { CREW } from "../public/last-meeting/agenda.js";

const dir = new URL("../public/cancelled/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), page = text("index.html"), at = (y, m, d, h = 0, n = 0) => new Date(y, m - 1, d, h, n);

test("twelve meetings, and every one of them's off", () => {
  assert.equal(MEETINGS.length, 12); assert.equal(new Set(MEETINGS.map((m) => m.id)).size, 12);
  for (const m of MEETINGS) { assert.ok(m.what.length <= 28 && m.why.length <= 34, m.id); assert.equal(m.who.length, 3); assert.equal(new Set(m.who).size, 3); for (const w of m.who) assert.ok(CREW[w], w); assert.doesNotMatch(m.what + m.why, /[\u2014\u2013]/); }
});

test("a link says which one, and when", () => {
  for (const o of [{ m: "alignment", day: 4, at: "15:00", weekly: false }, { m: "low-hanging-fruit", day: 1, at: "09:30", weekly: true }]) { const u = link(o); assert.ok(u.startsWith(HOME + "#")); assert.deepEqual(open(new URL(u).hash), o); }
  assert.equal(link({ m: "alignment", day: 4, at: "15:00" }), "https://officenoun.xyz/cancelled/#alignment~4~1500"); assert.equal(open(""), null); assert.equal(open("#hello~4~1500"), null); assert.deepEqual(open("#alignment~9~9999"), { m: "alignment", day: 4, at: "15:00", weekly: false }); assert.deepEqual(tidy({}), { m: "alignment", day: 4, at: "15:00", weekly: false });
});

test("the half hour lands on the right day, at the right time", () => {
  const thu = at(2026, 12, 31, 8, 20), o = { m: "alignment", day: 4, at: "15:00", weekly: false }; assert.equal(+next(o, thu), +at(2026, 12, 31, 15)); assert.equal(+next(o, at(2026, 12, 31, 15, 0)), +at(2027, 1, 7, 15), "not one that's already started"); assert.equal(+next({ ...o, day: 1 }, thu), +at(2027, 1, 4, 15));
  assert.equal(clock("15:00"), "3:00"); assert.equal(clock("00:30"), "12:30"); assert.equal(ends("15:00"), "15:30"); assert.equal(ends("23:45"), "00:15"); assert.equal(span({ at: "11:45" }), "11:45 to 12:15 pm");
  const g = new URL(google(o, REST[0], thu, "America/New_York")); assert.equal(g.searchParams.get("text"), "Cancelled: alignment"); assert.equal(g.searchParams.get("dates"), "20261231T150000/20261231T153000"); assert.equal(g.searchParams.get("trp"), "true"); assert.equal(g.searchParams.get("recur"), null); assert.match(g.searchParams.get("details"), /until 3:30\./);
  assert.equal(new URL(google({ ...o, day: 5, weekly: true }, REST[0], thu)).searchParams.get("recur"), "RRULE:FREQ=WEEKLY;BYDAY=FR");
  const f = ics({ ...o, weekly: true }, REST[1], thu); assert.match(f, /SUMMARY:Cancelled: alignment\r\n/); assert.match(f, /DTSTART:20261231T150000\r\nDTEND:20261231T153000\r\nRRULE:FREQ=WEEKLY;BYDAY=TH/); assert.match(f, /TRANSP:OPAQUE/, "it shows as busy"); assert.doesNotMatch(f, /STATUS:CANCELLED|METHOD:CANCEL/, "that would take it out again"); for (const l of f.split("\r\n")) assert.ok(Buffer.byteLength(l) <= 75, l);
  assert.equal(title({ m: "all-hands" }), "Cancelled: all hands"); assert.ok(decodeURIComponent(post(o)).includes("cancelled a meeting with you"));
});

test("people who are good at it", () => {
  assert.equal(REST.length, 10); for (const r of REST) { assert.match(r.url, /^https:\/\/www\.(nga\.gov\/artworks|metmuseum\.org\/art\/collection\/search)\/\d+$/); assert.ok(Number(r.year.match(/\d{4}/)[0]) < 1931); assert.ok(credit(r).includes(r.by)); const s = statSync(new URL(`pics/${r.id}.webp`, dir)).size; assert.ok(s > 20000 && s < 160000, `${r.id} ${s}`); }
  assert.deepEqual(readdirSync(new URL("pics/", dir)).sort(), REST.map((r) => r.id + ".webp").sort()); assert.equal(restFor({ m: "alignment" }).id, "sargent"); assert.notEqual(restFor({ m: "alignment" }, 1).id, "sargent"); assert.equal(meeting({ m: "nope" }).id, "alignment");
});

test("the page", () => {
  assert.equal(page.match(/<h1/g).length, 1); assert.doesNotMatch(page + text("cancelled.js") + text("meetings.js"), /—|<script>|style="|onclick|OFFICENOUN\b|\bmouse\b/); for (const s of ["already cancelled", "nobody can book over it", "nothing to sign in to", "public domain", "not part of Nouns DAO"]) assert.ok(page.includes(s), s);
  const css = text("cancelled.css"); assert.match(css, /overflow-x:clip/); assert.match(css, /prefers-reduced-motion/); assert.doesNotMatch(text("cancelled.js"), /fetch\(|localStorage|innerHTML/); assert.deepEqual(readdirSync(dir).sort(), ["cancelled.css", "cancelled.js", "card.jpg", "index.html", "meetings.js", "pics"]);
});
